const DonationRequest = require('../models/DonationRequest')
const ExchangeProduct = require('../models/ExchangeProduct')
const Notification = require('../models/Notification')
const { ok, created, error } = require('../utils/response')

// Create a new donation request
const createRequest = async (req, res) => {
  try {
    const { productId, receiverDetails, description } = req.body
    const receiverId = req.user?.id || req.userId

    if (!receiverId) {
      return error(res, 401, 'User authentication required. Please log in.')
    }

    if (!productId || !receiverDetails || !description) {
      return error(res, 400, 'Missing required fields')
    }

    // Validate receiver details
    const { fullName, email, phoneNumber, address } = receiverDetails
    if (!fullName || !email || !phoneNumber || !address) {
      return error(res, 400, 'All receiver details are required')
    }

    // Check if product exists and is available
    const product = await ExchangeProduct.findById(productId)
      .populate('userId', 'fullName email')
    
    if (!product) {
      return error(res, 404, 'Product not found')
    }

    if (product.status !== 'available') {
      return error(res, 400, 'Product is no longer available')
    }

    if (product.donationType !== 'charity') {
      return error(res, 400, 'This product is not available for donation requests')
    }

    // Get donor ID (handle both populated and non-populated cases)
    const donorId = product.userId?._id || product.userId || product.userId
    
    if (!donorId) {
      return error(res, 400, 'Product donor information is missing')
    }

    // Check if user already has a pending request for this product
    const existingRequest = await DonationRequest.findOne({
      productId,
      receiverId,
      status: 'pending'
    })

    if (existingRequest) {
      return error(res, 400, 'You already have a pending request for this product')
    }

    // Prevent requesting your own donation
    if (String(donorId) === String(receiverId)) {
      return error(res, 400, 'You cannot request your own donation')
    }

    // Create the request
    const request = new DonationRequest({
      productId,
      donorId: donorId,
      receiverId,
      receiverDetails: {
        fullName,
        email,
        phoneNumber,
        address
      },
      description
    })

    await request.save()

    // Populate for response
    await request.populate('productId', 'title images')
    await request.populate('receiverId', 'fullName email')

    // Create notification for donor
    await Notification.create({
      userId: donorId,
      type: 'donation-request',
      title: 'New Donation Request',
      body: `${receiverDetails.fullName} has requested your donation: ${product.title}`,
      data: {
        requestId: request._id,
        productId: product._id,
        productTitle: product.title,
        receiverName: receiverDetails.fullName,
        relatedEntityType: 'donation-request',
        relatedEntityId: request._id
      },
      read: false
    })

    created(res, { request })
  } catch (e) {
    console.error('Create donation request error:', e)
    console.error('Error details:', {
      message: e.message,
      code: e.code,
      name: e.name,
      stack: e.stack
    })
    if (e.code === 11000) {
      return error(res, 400, 'You already have a pending request for this product')
    }
    if (e.name === 'ValidationError') {
      return error(res, 400, `Validation error: ${e.message}`)
    }
    error(res, 500, `Failed to create donation request: ${e.message || 'Unknown error'}`)
  }
}

// Get requests for a donor (inbox)
const getDonorRequests = async (req, res) => {
  try {
    const donorId = req.user?.id || req.userId
    const { status, page = 1, limit = 20 } = req.query

    const query = { donorId }
    if (status) {
      query.status = status
    }

    const requests = await DonationRequest.find(query)
      .populate('productId', 'title images status donationType')
      .populate('receiverId', 'fullName email phoneNumber address')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .lean()

    const total = await DonationRequest.countDocuments(query)

    ok(res, {
      requests,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    })
  } catch (e) {
    console.error('Get donor requests error:', e)
    error(res, 500, 'Failed to fetch donation requests')
  }
}

// Get requests made by a receiver
const getReceiverRequests = async (req, res) => {
  try {
    const receiverId = req.user?.id || req.userId
    const { status, page = 1, limit = 20 } = req.query

    const query = { receiverId }
    if (status) {
      query.status = status
    }

    const requests = await DonationRequest.find(query)
      .populate('productId', 'title images status donationType')
      .populate('donorId', 'fullName email phoneNumber address')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .lean()

    const total = await DonationRequest.countDocuments(query)

    ok(res, {
      requests,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    })
  } catch (e) {
    console.error('Get receiver requests error:', e)
    error(res, 500, 'Failed to fetch donation requests')
  }
}

// Accept a donation request
const acceptRequest = async (req, res) => {
  try {
    const { id } = req.params
    const donorId = req.user?.id || req.userId

    if (!id) {
      return error(res, 400, 'Request ID is required')
    }

    const request = await DonationRequest.findById(id)
      .populate('productId')
      .populate('receiverId', 'fullName email')
      .populate('donorId', 'fullName email')

    if (!request) {
      return error(res, 404, 'Request not found')
    }

    if (String(request.donorId._id) !== String(donorId)) {
      return error(res, 403, 'You are not authorized to accept this request')
    }

    if (request.status !== 'pending') {
      return error(res, 400, `Request is already ${request.status}`)
    }

    // Check if product is still available
    if (request.productId.status !== 'available') {
      return error(res, 400, 'Product is no longer available')
    }

    // Update request status
    request.status = 'accepted'
    request.acceptedAt = new Date()
    await request.save()

    // Update product status
    request.productId.status = 'removed' // Mark as donated/removed
    await request.productId.save()

    // Decline all other pending requests for this product
    await DonationRequest.updateMany(
      {
        productId: request.productId._id,
        _id: { $ne: request._id },
        status: 'pending'
      },
      {
        status: 'declined',
        declinedAt: new Date()
      }
    )

    // Create notification for receiver
    await Notification.create({
      userId: request.receiverId._id,
      type: 'donation-accepted',
      title: 'Donation Request Accepted!',
      body: `${request.donorId.fullName} has accepted your request for ${request.productId.title}. You will receive the product.`,
      data: {
        requestId: request._id,
        productId: request.productId._id,
        productTitle: request.productId.title,
        donorName: request.donorId.fullName,
        donorEmail: request.donorId.email,
        relatedEntityType: 'donation-request',
        relatedEntityId: request._id
      },
      read: false
    })

    // Populate for response
    await request.populate('productId', 'title images')
    await request.populate('receiverId', 'fullName email')

    ok(res, { request, message: 'Request accepted successfully' })
  } catch (e) {
    console.error('Accept donation request error:', e)
    error(res, 500, 'Failed to accept donation request')
  }
}

// Decline a donation request
const declineRequest = async (req, res) => {
  try {
    const { id } = req.params
    const donorId = req.user?.id || req.userId

    if (!id) {
      return error(res, 400, 'Request ID is required')
    }

    const request = await DonationRequest.findById(id)
      .populate('receiverId', 'fullName email')

    if (!request) {
      return error(res, 404, 'Request not found')
    }

    if (String(request.donorId) !== String(donorId)) {
      return error(res, 403, 'You are not authorized to decline this request')
    }

    if (request.status !== 'pending') {
      return error(res, 400, `Request is already ${request.status}`)
    }

    // Update request status
    request.status = 'declined'
    request.declinedAt = new Date()
    await request.save()

    // Create notification for receiver
    await Notification.create({
      userId: request.receiverId._id,
      type: 'donation-declined',
      title: 'Donation Request Declined',
      body: `Your request for the donation has been declined.`,
      data: {
        requestId: request._id,
        productId: request.productId,
        relatedEntityType: 'donation-request',
        relatedEntityId: request._id
      },
      read: false
    })

    ok(res, { request, message: 'Request declined successfully' })
  } catch (e) {
    console.error('Decline donation request error:', e)
    error(res, 500, 'Failed to decline donation request')
  }
}

// Get single request details
const getRequestById = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user?.id || req.userId

    if (!id) {
      return error(res, 400, 'Request ID is required')
    }

    const request = await DonationRequest.findById(id)
      .populate('productId', 'title images description sportType condition status donationType')
      .populate('donorId', 'fullName email phoneNumber address')
      .populate('receiverId', 'fullName email phoneNumber address')

    if (!request) {
      return error(res, 404, 'Request not found')
    }

    // Check if user is authorized (donor or receiver)
    const isDonor = String(request.donorId._id) === String(userId)
    const isReceiver = String(request.receiverId._id) === String(userId)

    if (!isDonor && !isReceiver) {
      return error(res, 403, 'You are not authorized to view this request')
    }

    ok(res, { request })
  } catch (e) {
    console.error('Get request by ID error:', e)
    error(res, 500, 'Failed to fetch request')
  }
}

module.exports = {
  createRequest,
  getDonorRequests,
  getReceiverRequests,
  acceptRequest,
  declineRequest,
  getRequestById
}

