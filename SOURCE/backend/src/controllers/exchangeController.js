const ExchangeProduct = require('../models/ExchangeProduct')
const ExchangeOffer = require('../models/ExchangeOffer')
const { ok, created, error } = require('../utils/response')
const { filesToImages } = require('../utils/upload')
const addProduct = async (req, res) => {
  const data = req.body
  const images = filesToImages('exchange', req.files || [])
  
  console.log('Creating exchange product with data:', {
    title: data.title,
    location: data.location,
    donationType: data.donationType,
    charityId: data.charityId
  })
  
  // Process charityId - ensure it's a valid ObjectId or null
  let charityId = null
  if (data.charityId && data.charityId.trim() !== '') {
    try {
      // Validate it's a valid ObjectId format
      const mongoose = require('mongoose')
      if (mongoose.Types.ObjectId.isValid(data.charityId)) {
        charityId = data.charityId
      }
    } catch (e) {
      console.warn('Invalid charityId format:', data.charityId)
    }
  }
  
  const doc = await ExchangeProduct.create({
    userId: req.user.id,
    title: data.title,
    description: data.description,
    sportType: data.sportType,
    condition: data.condition,
    price: Number(data.price) || 0,
    images,
    location: data.location || null,
    email: data.email || null,
    contactNumber: data.contactNumber || null,
    availableForDirectExchange: data.availableForDirectExchange === 'true' || data.availableForDirectExchange === true,
    exchangeType: data.exchangeType || 'marketplace',
    donationType: data.donationType || null,
    charityId: charityId,
    charityName: data.charityName || null
  })
  
  console.log('Created exchange product:', {
    donationType: doc.donationType,
    charityId: doc.charityId,
    charityName: doc.charityName,
    _id: doc._id,
    title: doc.title,
    location: doc.location
  })
  
  created(res, { product: doc })
}
const myProducts = async (req, res) => {
  const { status } = req.query
  const q = { userId: req.user.id }
  if (status) q.status = status
  const list = await ExchangeProduct.find(q).sort({ createdAt: -1 }).lean()
  ok(res, { products: list })
}
const directList = async (req, res) => {
  const { sportType } = req.query
  const q = { 
    status: 'available',
    availableForDirectExchange: true
  }
  if (sportType) q.sportType = sportType
  const list = await ExchangeProduct.find(q).sort({ createdAt: -1 }).lean()
  ok(res, { items: list })
}
const marketplace = async (req, res) => {
  const { sportType, page = 1, limit = 20, donationType } = req.query
  const q = { 
    status: 'available'
  }
  
  // Build exchangeType filter
  const exchangeTypeFilter = {
    $or: [
      { exchangeType: 'marketplace' },
      { exchangeType: { $exists: false } },
      { exchangeType: null }
    ]
  }
  
  if (sportType) q.sportType = sportType
  
  // Filter by donationType if provided
  if (donationType) {
    // If donationType is 'charity', only show items WITHOUT a selected charity (charityId is null)
    // This is because items with a selected charity are already committed to that specific charity
    // and should not appear in the general donation pool for public requests
    if (donationType === 'charity') {
      q.$and = [
        exchangeTypeFilter,
        {
          donationType: 'charity',
          // Only include items where charityId is null or doesn't exist
          // Note: charityId is ObjectId type, so we can't check for empty string
          $or: [
            { charityId: null },
            { charityId: { $exists: false } }
          ]
        }
      ]
      console.log('Filtering for charity donations WITHOUT selected charity (charityId is null or does not exist)')
    } else {
      q.donationType = donationType
      q.$and = [exchangeTypeFilter]
    }
  } else {
    // If donationType is not specified, exclude donation items (only show exchange items)
    q.$and = [
      exchangeTypeFilter,
      {
        $or: [
          { donationType: { $exists: false } },
          { donationType: null }
        ]
      }
    ]
  }
  
  const skip = (Number(page) - 1) * Number(limit)
  
  // Log the query for debugging
  if (donationType === 'charity') {
    console.log('Marketplace query for charity donations (no charity selected):', JSON.stringify(q, null, 2))
  }
  
  const [products, total] = await Promise.all([
    ExchangeProduct.find(q).populate('userId', 'fullName email phoneNumber address').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
    ExchangeProduct.countDocuments(q)
  ])
  
  // Additional safety check: filter out any items with charityId that might have slipped through
  // charityId is ObjectId type, so we only need to check for null/undefined/existence
  const filteredProducts = donationType === 'charity' 
    ? products.filter(p => {
        // Check if charityId exists and is not null (ObjectId type, not string)
        const hasCharity = p.charityId != null && p.charityId !== undefined
        if (hasCharity) {
          console.warn('⚠️ Backend: Filtered out product with charityId:', {
            productId: p._id,
            title: p.title,
            charityId: p.charityId,
            charityName: p.charityName
          })
        }
        return !hasCharity
      })
    : products
  
  // Format location for each product - prefer product.location, fallback to user address
  const formattedProducts = filteredProducts.map(product => {
    // If product has location field, use it
    if (product.location && product.location.trim()) {
      // Location already set, keep it
    } else if (product.userId && product.userId.address) {
      // Fallback to user address if product location not set
      const addr = product.userId.address
      const locationParts = []
      if (addr.city) locationParts.push(addr.city)
      if (addr.state) locationParts.push(addr.state)
      product.location = locationParts.length > 0 ? locationParts.join(', ') : null
    } else {
      product.location = null
    }
    
    console.log('Product location formatting:', {
      productId: product._id,
      productTitle: product.title,
      productLocation: product.location,
      userId: product.userId?._id,
      userAddress: product.userId?.address
    })
    
    return product
  })
  
  ok(res, { items: formattedProducts, pagination: { page: Number(page), pages: Math.ceil(total / Number(limit)), total } })
}
const makeOffer = async (req, res) => {
  const { offeredProductId, requestedProductId, message, exchangeType } = req.body
  const requested = await ExchangeProduct.findById(requestedProductId).lean()
  if (!requested) return error(res, 404, 'Requested product not found')
  const offer = await ExchangeOffer.create({
    offeredProductId,
    requestedProductId,
    senderId: req.user.id,
    receiverId: requested.userId,
    message,
    exchangeType
  })
  created(res, { offer })
}
const listOffers = async (req, res) => {
  const { type = 'received' } = req.query
  const q = type === 'sent' ? { senderId: req.user.id } : { receiverId: req.user.id }
  const offers = await ExchangeOffer.find(q).sort({ createdAt: -1 }).lean()
  ok(res, { offers })
}
const getOffer = async (req, res) => {
  const offer = await ExchangeOffer.findById(req.params.id).lean()
  if (!offer) return error(res, 404, 'Not found')
  ok(res, { offer })
}
const respondOffer = async (req, res) => {
  const { action } = req.body
  const status = action === 'accept' ? 'accepted' : action === 'reject' ? 'rejected' : 'pending'
  const offer = await ExchangeOffer.findByIdAndUpdate(req.params.id, { status, respondedAt: new Date() }, { new: true }).lean()
  if (!offer) return error(res, 404, 'Not found')
  ok(res, { offer })
}

const confirmSwap = async (req, res) => {
  const { conversationId, yourItemId, theirItemId } = req.body
  
  try {
    console.log('Confirm swap request:', { conversationId, yourItemId, theirItemId, userId: req.user.id })
    
    // Verify both items exist
    const yourItem = await ExchangeProduct.findById(yourItemId).lean()
    const theirItem = await ExchangeProduct.findById(theirItemId).lean()
    
    if (!yourItem) {
      console.error('Your item not found:', yourItemId)
      return error(res, 404, 'Your item not found')
    }
    if (!theirItem) {
      console.error('Their item not found:', theirItemId)
      return error(res, 404, 'Their item not found')
    }
    
    // Verify ownership
    if (String(yourItem.userId) !== String(req.user.id)) {
      console.error('Ownership verification failed:', { yourItemUserId: yourItem.userId, reqUserId: req.user.id })
      return error(res, 403, 'You do not own this item')
    }
    
    // Verify items are available (not already removed/exchanged)
    // Only check if status is explicitly 'removed' - allow 'exchanged' in case of edge cases
    if (yourItem.status === 'removed') {
      return error(res, 400, 'Your item is no longer available for swapping')
    }
    if (theirItem.status === 'removed') {
      // Instead of failing, just log a warning and proceed if the item exists
      // This handles cases where the item might have been marked as removed but still exists
      console.warn('Their item status is removed, but proceeding with swap:', theirItemId)
    }
    
    // Find the ExchangeOffer that matches these products
    const offer = await ExchangeOffer.findOne({
      $or: [
        { offeredProductId: yourItemId, requestedProductId: theirItemId },
        { offeredProductId: theirItemId, requestedProductId: yourItemId }
      ],
      status: 'accepted'
    })
    
    // Update both products to 'removed' status and mark offer as completed
    await Promise.all([
      ExchangeProduct.findByIdAndUpdate(yourItemId, { status: 'removed' }),
      ExchangeProduct.findByIdAndUpdate(theirItemId, { status: 'removed' }),
      offer ? ExchangeOffer.findByIdAndUpdate(offer._id, { status: 'completed', respondedAt: new Date() }) : Promise.resolve()
    ])
    
    console.log('Swap confirmed successfully')
    ok(res, { 
      success: true, 
      message: 'Swap confirmed successfully',
      yourItem: yourItem.title,
      theirItem: theirItem.title,
      offerId: offer?._id
    })
  } catch (err) {
    console.error('Error confirming swap:', err)
    error(res, 500, err.message || 'Failed to confirm swap')
  }
}

const declineSwap = async (req, res) => {
  const { conversationId } = req.body
  
  try {
    // Just return success - the conversation will be deleted separately
    ok(res, { 
      success: true, 
      message: 'Swap declined successfully'
    })
  } catch (err) {
    console.error('Error declining swap:', err)
    error(res, 500, 'Failed to decline swap')
  }
}

// Get single exchange/donation product by ID
const getProductById = async (req, res) => {
  try {
    const { id } = req.params
    
    const product = await ExchangeProduct.findById(id)
      .populate('userId', 'fullName email phoneNumber address')
      .populate('charityId', 'name description imageUrl')
      .lean()
    
    if (!product) {
      return error(res, 404, 'Product not found')
    }
    
    // Format location if needed
    if (!product.location && product.userId?.address) {
      const addr = product.userId.address
      const locationParts = []
      if (addr.city) locationParts.push(addr.city)
      if (addr.state) locationParts.push(addr.state)
      product.location = locationParts.length > 0 ? locationParts.join(', ') : null
    }
    
    ok(res, { product })
  } catch (e) {
    console.error('Get product by ID error:', e)
    error(res, 500, 'Failed to fetch product')
  }
}

module.exports = { addProduct, myProducts, directList, marketplace, makeOffer, listOffers, getOffer, respondOffer, confirmSwap, declineSwap, getProductById }
