const Review = require('../models/Review')
const Product = require('../models/Product')
const User = require('../models/User')
const { ok, created, error } = require('../utils/response')
const { filesToImages } = require('../utils/upload')
const submit = async (req, res) => {
  const { productId, rating, comment, orderId } = req.body
  const images = filesToImages('reviews', req.files || [])
  const review = await Review.create({ productId, userId: req.user.id, rating: Number(rating), comment, images, orderId })
  const agg = await Review.aggregate([
    { $match: { productId: review.productId } },
    { $group: { _id: '$productId', avg: { $avg: '$rating' }, count: { $sum: 1 } } }
  ])
  const stats = agg[0] || { avg: 0, count: 0 }
  await Product.findByIdAndUpdate(productId, { averageRating: stats.avg, reviewCount: stats.count })
  created(res, { review })
}
const productReviews = async (req, res) => {
  const { page = 1, limit = 20 } = req.query
  const skip = (Number(page) - 1) * Number(limit)
  const [reviews, total] = await Promise.all([
    Review.find({ productId: req.params.productId }).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
    Review.countDocuments({ productId: req.params.productId })
  ])
  ok(res, { reviews, pagination: { page: Number(page), pages: Math.ceil(total / Number(limit)), total } })
}
const sellerReviews = async (req, res) => {
  const products = await Product.find({ sellerId: req.user.id }).select('_id').lean()
  const productIds = products.map(p => p._id)
  const reviews = await Review.find({ productId: { $in: productIds } }).sort({ createdAt: -1 }).lean()
  ok(res, { reviews })
}
const adminReviews = async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query
    const q = {}
    if (status && status !== 'all') q.status = status
    const skip = (Number(page) - 1) * Number(limit)
    const [reviews, total] = await Promise.all([
      Review.find(q)
        .populate('userId', 'fullName email')
        .populate({
          path: 'productId',
          select: 'productTitle brand category sellerId productImages warnings',
          populate: {
            path: 'sellerId',
            select: 'fullName email warnings'
          }
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Review.countDocuments(q)
    ])
    
    // Transform reviews to match frontend expectations
    const transformedReviews = reviews.map(review => ({
      ...review,
      customer: review.userId ? {
        name: review.userId.fullName,
        email: review.userId.email
      } : null,
      product: review.productId ? {
        _id: review.productId._id,
        title: review.productId.productTitle,
        images: review.productId.productImages || [],
        warnings: review.productId.warnings || 0,
        seller: review.productId.sellerId ? {
          _id: review.productId.sellerId._id,
          name: review.productId.sellerId.fullName,
          email: review.productId.sellerId.email,
          warnings: review.productId.sellerId.warnings || 0
        } : null
      } : null
    }))
    
    ok(res, { reviews: transformedReviews, pagination: { page: Number(page), pages: Math.ceil(total / Number(limit)), total } })
  } catch (e) {
    console.error('Admin reviews error:', e)
    error(res, 500, 'Failed to fetch reviews')
  }
}

const approveReview = async (req, res) => {
  try {
    const review = await Review.findByIdAndUpdate(req.params.id, { status: 'approved' }, { new: true }).lean()
    if (!review) return error(res, 404, 'Review not found')
    
    // Recalculate product rating
    await updateProductRating(review.productId)
    
    ok(res, { review, message: 'Review approved successfully' })
  } catch (e) {
    console.error('Approve review error:', e)
    error(res, 500, 'Failed to approve review')
  }
}

const rejectReview = async (req, res) => {
  try {
    const review = await Review.findByIdAndUpdate(req.params.id, { status: 'rejected' }, { new: true }).lean()
    if (!review) return error(res, 404, 'Review not found')
    
    // Recalculate product rating (excluding rejected reviews)
    await updateProductRating(review.productId)
    
    ok(res, { review, message: 'Review rejected successfully' })
  } catch (e) {
    console.error('Reject review error:', e)
    error(res, 500, 'Failed to reject review')
  }
}

const deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id).lean()
    if (!review) return error(res, 404, 'Review not found')
    
    const productId = review.productId
    await Review.findByIdAndDelete(req.params.id)
    
    // Recalculate product rating
    await updateProductRating(productId)
    
    ok(res, { message: 'Review deleted successfully' })
  } catch (e) {
    console.error('Delete review error:', e)
    error(res, 500, 'Failed to delete review')
  }
}

// Helper function to update product rating
const updateProductRating = async (productId) => {
  try {
    const agg = await Review.aggregate([
      { $match: { productId, status: 'approved' } },
      { $group: { _id: '$productId', avg: { $avg: '$rating' }, count: { $sum: 1 } } }
    ])
    const stats = agg[0] || { avg: 0, count: 0 }
    await Product.findByIdAndUpdate(productId, { 
      averageRating: Number(stats.avg.toFixed(2)), 
      reviewCount: stats.count 
    })
  } catch (e) {
    console.error('Update product rating error:', e)
  }
}

module.exports = { submit, productReviews, sellerReviews, adminReviews, approveReview, rejectReview, deleteReview }
