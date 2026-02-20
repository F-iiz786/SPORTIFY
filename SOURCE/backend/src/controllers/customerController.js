const User = require('../models/User')
const Product = require('../models/Product')
const Order = require('../models/Order')
const Notification = require('../models/Notification')
const Wishlist = require('../models/Wishlist')
const { ok } = require('../utils/response')
const fs = require('fs')
const path = require('path')
const env = require('../config/env')

// Helper function to ensure finalPrice is correctly calculated
const ensureFinalPrice = (product) => {
  if (!product || !product.price) return product
  
  const discountValue = product.discount?.value || 0
  const expectedFinalPrice = discountValue > 0 
    ? Math.round((product.price * (1 - discountValue / 100)) * 100) / 100
    : product.price
  
  // If finalPrice is missing or incorrect, recalculate it
  if (!product.finalPrice || Math.abs(product.finalPrice - expectedFinalPrice) > 0.01) {
    product.finalPrice = expectedFinalPrice
  }
  
  return product
}

// Helper function to process an array of products
const ensureFinalPrices = (products) => {
  if (!Array.isArray(products)) return products
  return products.map(ensureFinalPrice)
}
const profile = async (req, res) => {
  const user = await User.findById(req.user.id).lean()
  ok(res, { user })
}
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
    if (!user) return res.status(404).json({ success: false, error: 'User not found' })
    
    // Handle password change if password fields are provided
    if (req.body.currentPassword && req.body.newPassword) {
      // Verify current password
      const isPasswordValid = await user.comparePassword(req.body.currentPassword)
      if (!isPasswordValid) {
        return res.status(400).json({ success: false, error: 'Current password is incorrect' })
      }
      
      // Validate new password
      if (req.body.newPassword.length < 8) {
        return res.status(400).json({ success: false, error: 'New password must be at least 8 characters long' })
      }
      
      // Update password (will be hashed by pre-save hook)
      user.password = req.body.newPassword
      // Mark password as modified to trigger hashing
      user.markModified('password')
      
      // Remove password fields from req.body so they don't get set as regular fields
      delete req.body.currentPassword
      delete req.body.newPassword
      delete req.body.confirmPassword
    }
    
    // Update other profile fields
    Object.keys(req.body).forEach(key => {
      // Skip password fields
      if (key !== 'password' && key !== 'currentPassword' && key !== 'newPassword' && key !== 'confirmPassword') {
        if (req.body[key] !== undefined && req.body[key] !== null) {
          user[key] = req.body[key]
        }
      }
    })
    
    // Save user (this will trigger password hashing if password was modified)
    await user.save()
    
    // Return user without password
    const userObj = user.toObject()
    delete userObj.password
    ok(res, { user: userObj })
  } catch (error) {
    console.error('Update profile error:', error)
    res.status(500).json({ success: false, error: error.message || 'Failed to update profile' })
  }
}
const dashboard = async (req, res) => {
  const [ordersCount, notificationsUnread] = await Promise.all([
    Order.countDocuments({ userId: req.user.id }),
    Notification.countDocuments({ userId: req.user.id, read: false })
  ])
  ok(res, { stats: { ordersCount, notificationsUnread } })
}
const verifyStatus = async (req, res) => {
  const user = await User.findById(req.user.id).lean()
  ok(res, { verificationStatus: user.verificationStatus, isVerified: !!user.isVerified })
}
const favorites = async (req, res) => {
  const list = await Wishlist.findOne({ userId: req.user.id }).lean()
  const products = list ? await Product.find({ _id: { $in: list.productIds } }).lean() : []
  ok(res, { favorites: products })
}
const browseProducts = async (req, res) => {
  const { category, brand, minPrice, maxPrice, condition, search, page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = req.query
  const q = { status: 'approved' }
  if (category) q.category = category
  if (brand) q.brand = brand
  if (condition) q.condition = condition
  
  // Exclude ended auctions from product listings
  const auctionFilter = {
    $or: [
      { 'auction.isAuction': { $ne: true } }, // Not an auction
      { 'auction.isAuction': true, 'auction.status': { $ne: 'ended' } }, // Active auction
      { 'auction.isAuction': true, 'auction.endTime': { $gte: new Date() } } // Auction hasn't ended yet
    ]
  }
  
  // Add search functionality - search in productTitle, description, brand, and category
  if (search && search.trim()) {
    const searchFilter = {
      $or: [
        { productTitle: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } },
        { brand: { $regex: search.trim(), $options: 'i' } },
        { category: { $regex: search.trim(), $options: 'i' } }
      ]
    }
    // Combine auction filter and search filter with $and
    q.$and = [auctionFilter, searchFilter]
  } else {
    // Just apply auction filter
    Object.assign(q, auctionFilter)
  }
  
  // Filter by price - use finalPrice if exists, otherwise use price
  // Use $expr to compute effective price (finalPrice ?? price) and filter on that
  if (minPrice || maxPrice) {
    const exprConditions = []
    
    if (minPrice) {
      exprConditions.push({
        $gte: [{ $ifNull: ['$finalPrice', '$price'] }, Number(minPrice)]
      })
    }
    if (maxPrice) {
      exprConditions.push({
        $lte: [{ $ifNull: ['$finalPrice', '$price'] }, Number(maxPrice)]
      })
    }
    
    if (exprConditions.length > 0) {
      const priceExpr = exprConditions.length === 1 ? exprConditions[0] : { $and: exprConditions }
      
      // If we have both search/auction filters and price filters, combine them with $and
      if (q.$and) {
        q.$and.push({ $expr: priceExpr })
      } else if (q.$or) {
        q.$and = [
          { $or: q.$or },
          { $expr: priceExpr }
        ]
        delete q.$or
      } else {
        q.$expr = priceExpr
      }
    }
  }
  
  const skip = (Number(page) - 1) * Number(limit)
  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 }
  const [products, total] = await Promise.all([
    Product.find(q).sort(sort).skip(skip).limit(Number(limit)).lean(),
    Product.countDocuments(q)
  ])
  ok(res, { products: ensureFinalPrices(products), pagination: { page: Number(page), pages: Math.ceil(total / Number(limit)), total } })
}
const getProduct = async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, status: 'approved' }).lean()
  if (!product) return res.status(404).json({ success: false, error: 'Not found' })
  ok(res, { product: ensureFinalPrice(product) })
}
const recommendations = async (req, res) => {
  const { limit = 4 } = req.query
  const products = await Product.find({ status: 'approved' }).sort({ createdAt: -1 }).limit(Number(limit) * 2).lean()
  const valid = products.filter(p => {
    // Exclude ended auctions from recommendations
    if (p.auction?.isAuction === true) {
      // If auction status is 'ended', exclude it
      if (p.auction.status === 'ended') return false
      // If endTime has passed, exclude it
      if (p.auction.endTime && new Date(p.auction.endTime) < new Date()) return false
    }
    
    // Check for valid image
    if (!Array.isArray(p.productImages) || p.productImages.length === 0) return false
    const img = p.productImages[0]
    if (img.url) return true
    if (!img.path) return false
    const rel = img.path.startsWith('/uploads/') ? img.path.replace(/^\/uploads\//, '') : img.path.replace(/^uploads\//, '')
    const filePath = path.join(process.cwd(), env.uploadDir, rel)
    try {
      return fs.existsSync(filePath)
    } catch {
      return false
    }
  }).slice(0, Number(limit))
  ok(res, { products: ensureFinalPrices(valid) })
}
const getTopContributors = async (req, res) => {
  try {
    const CommunityPost = require('../models/CommunityPost')
    
    // Aggregate posts by author to get post counts
    const postCounts = await CommunityPost.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$authorId', postCount: { $sum: 1 } } },
      { $sort: { postCount: -1 } },
      { $limit: 10 }
    ])
    
    // Get user details for top contributors
    const userIds = postCounts.map(pc => pc._id)
    const users = await User.find({ _id: { $in: userIds } })
      .select('fullName email')
      .lean()
    
    // Create a map of userId to postCount
    const postCountMap = {}
    postCounts.forEach(pc => {
      postCountMap[String(pc._id)] = pc.postCount
    })
    
    // Combine user data with post counts
    const contributors = users.map(user => ({
      _id: user._id,
      name: user.fullName || user.email || 'User',
      email: user.email,
      postCount: postCountMap[String(user._id)] || 0
    }))
    
    // Sort by post count (descending) and limit to top 5
    const topContributors = contributors
      .sort((a, b) => b.postCount - a.postCount)
      .slice(0, 5)
    
    ok(res, { contributors: topContributors })
  } catch (error) {
    console.error('Error fetching top contributors:', error)
    ok(res, { contributors: [] })
  }
}

const deleteAccount = async (req, res) => {
  try {
    const userId = req.user.id
    const user = await User.findById(userId)
    
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' })
    }
    
    // Prevent deleting admin accounts
    if (user.role === 'admin') {
      return res.status(403).json({ success: false, error: 'Admin accounts cannot be deleted through this endpoint' })
    }
    
    // Import all models that might reference the user
    const Order = require('../models/Order')
    const Review = require('../models/Review')
    const Notification = require('../models/Notification')
    const Wishlist = require('../models/Wishlist')
    const Cart = require('../models/Cart')
    const Conversation = require('../models/Conversation')
    const Message = require('../models/Message')
    const Bid = require('../models/Bid')
    const CommunityPost = require('../models/CommunityPost')
    const CommunityReply = require('../models/CommunityReply')
    const ExchangeOffer = require('../models/ExchangeOffer')
    const ExchangeProduct = require('../models/ExchangeProduct')
    const DonationRequest = require('../models/DonationRequest')
    
    // Delete all related data in parallel for better performance
    await Promise.all([
      // Delete orders where user is the customer
      Order.deleteMany({ userId: userId }),
      
      // Delete reviews by this user
      Review.deleteMany({ userId: userId }),
      
      // Delete notifications for this user
      Notification.deleteMany({ userId: userId }),
      
      // Delete wishlist
      Wishlist.deleteOne({ userId: userId }),
      
      // Delete cart
      Cart.deleteOne({ userId: userId }),
      
      // Delete bids by this user
      Bid.deleteMany({ bidderId: userId }),
      
      // Delete community posts by this user
      CommunityPost.deleteMany({ authorId: userId }),
      
      // Delete community replies by this user
      CommunityReply.deleteMany({ authorId: userId }),
      
      // Delete exchange offers where user is the offerer
      ExchangeOffer.deleteMany({ offererId: userId }),
      
      // Delete exchange products owned by this user
      ExchangeProduct.deleteMany({ ownerId: userId }),
      
      // Delete donation requests by this user
      DonationRequest.deleteMany({ requesterId: userId }),
    ])
    
    // Handle conversations - delete messages first, then conversations where user is a participant
    const userConversations = await Conversation.find({ participants: userId })
    const conversationIds = userConversations.map(conv => conv._id)
    
    await Promise.all([
      // Delete all messages in conversations where user participated
      Message.deleteMany({ conversationId: { $in: conversationIds } }),
      
      // Delete conversations where user is a participant
      Conversation.deleteMany({ participants: userId }),
    ])
    
    // Finally, delete the user account itself
    await User.findByIdAndDelete(userId)
    
    console.log(`✅ Account deleted successfully: ${user.email} (ID: ${userId})`)
    
    ok(res, { 
      success: true, 
      message: 'Account and all related data have been permanently deleted' 
    })
  } catch (error) {
    console.error('Delete account error:', error)
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Failed to delete account' 
    })
  }
}

module.exports = { profile, updateProfile, dashboard, verifyStatus, favorites, browseProducts, getProduct, recommendations, getTopContributors, deleteAccount }
