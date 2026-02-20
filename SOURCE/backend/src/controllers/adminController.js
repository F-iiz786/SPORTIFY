const User = require('../models/User')
const Product = require('../models/Product')
const Order = require('../models/Order')
const Report = require('../models/Report')
const ExchangeOffer = require('../models/ExchangeOffer')
const Review = require('../models/Review')
const ExchangeProduct = require('../models/ExchangeProduct')
const { ok, created, error } = require('../utils/response')
const fs = require('fs')
const path = require('path')
const stats = async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      pendingSellerVerifications,
      pendingProductVerifications,
      totalReports
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isVerified: true }), // Active users are verified users
      User.countDocuments({ role: 'seller', verificationStatus: 'pending' }),
      Product.countDocuments({ status: 'pending' }),
      Report.countDocuments().catch(() => 0) // Reports count, default to 0 on error
    ])
    
    // Calculate stats matching frontend expectations
    const statsData = {
      activeUsers: activeUsers || totalUsers, // Use active users, fallback to total
      pendingVerifications: (pendingSellerVerifications || 0) + (pendingProductVerifications || 0),
      newReports: totalReports || 0,
      aiFlags: pendingProductVerifications || 0 // Products pending verification (AI flags)
    }
    
    console.log('📊 Admin Stats:', statsData)
    ok(res, statsData)
  } catch (e) {
    console.error('Admin stats error:', e)
    // Return default values on error
    ok(res, {
      activeUsers: 0,
      pendingVerifications: 0,
      newReports: 0,
      aiFlags: 0
    })
  }
}
const sellers = async (req, res) => {
  const { status } = req.query
  const q = { role: 'seller' }
  if (status) q.verificationStatus = status
  const list = await User.find(q).lean()
  ok(res, { sellers: list })
}
const getSeller = async (req, res) => {
  const user = await User.findById(req.params.id).lean()
  if (!user) return error(res, 404, 'Not found')
  ok(res, { seller: user })
}
const products = async (req, res) => {
  const { status } = req.query
  const q = {}
  if (status) q.status = status
  const list = await Product.find(q)
    .populate('sellerId', 'fullName email')
    .lean()
  ok(res, { products: list })
}
const getProduct = async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate('sellerId', 'fullName email')
    .lean()
  if (!product) return error(res, 404, 'Not found')
  ok(res, { product })
}
const approveProduct = async (req, res) => {
  const p = await Product.findByIdAndUpdate(req.params.id, { status: 'approved' }, { new: true }).lean()
  if (!p) return error(res, 404, 'Not found')
  ok(res, { product: p })
}
const rejectProduct = async (req, res) => {
  const p = await Product.findByIdAndUpdate(req.params.id, { status: 'rejected' }, { new: true }).lean()
  if (!p) return error(res, 404, 'Not found')
  ok(res, { product: p })
}
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id)
    if (!product) return error(res, 404, 'Not found')
    ok(res, { message: 'Product deleted successfully' })
  } catch (e) {
    console.error('Delete product error:', e)
    error(res, 500, 'Failed to delete product')
  }
}
const users = async (req, res) => {
  const { role, status } = req.query
  const q = {}
  if (role) q.role = role
  if (status) q.verificationStatus = status
  const list = await User.find(q).lean()
  ok(res, { users: list })
}
const getUser = async (req, res) => {
  const user = await User.findById(req.params.id).lean()
  if (!user) return error(res, 404, 'Not found')
  ok(res, { user })
}
const approveUser = async (req, res) => {
  try {
    const userId = req.params.id
    const user = await User.findById(userId)
    if (!user) return error(res, 404, 'Not found')
    
    // If approving a seller, assign registration number if they don't have one
    // Registration numbers are only assigned when sellers are approved
    if (user.role === 'seller' && !user.registrationNumber) {
      const { generateRegistrationNumber } = require('./authController')
      user.registrationNumber = await generateRegistrationNumber()
      console.log(`✅ Assigned registration number ${user.registrationNumber} to approved seller: ${user.email}`)
    }
    
    // Update user with approval status and registration number
    user.isVerified = true
    user.verificationStatus = 'approved'
    await user.save()
    
    const updatedUser = await User.findById(userId).lean()
    ok(res, { user: updatedUser })
  } catch (e) {
    console.error('Approve user error:', e)
    error(res, 500, 'Failed to approve user')
  }
}
const rejectUser = async (req, res) => {
  const u = await User.findByIdAndUpdate(req.params.id, { isVerified: false, verificationStatus: 'rejected' }, { new: true }).lean()
  if (!u) return error(res, 404, 'Not found')
  ok(res, { user: u })
}
const deleteUser = async (req, res) => {
  try {
    const userId = req.params.id
    
    // Prevent admin from deleting themselves
    if (String(userId) === String(req.user.id)) {
      return error(res, 400, 'Cannot delete your own account')
    }
    
    const user = await User.findById(userId)
    if (!user) return error(res, 404, 'Not found')
    
    // Prevent deleting admin users
    if (user.role === 'admin') {
      return error(res, 403, 'Cannot delete admin users')
    }
    
    // If deleting a seller, delete all their products first
    let deletedProductsCount = 0
    if (user.role === 'seller') {
      const deleteResult = await Product.deleteMany({ sellerId: userId })
      deletedProductsCount = deleteResult.deletedCount
      console.log(`🗑️ Deleted ${deletedProductsCount} products belonging to seller ${userId}`)
      
      // Log the registration number that will be freed
      if (user.registrationNumber) {
        console.log(`🗑️ Deleting seller with registration number: ${user.registrationNumber} - This number will be available for reuse`)
      }
    }
    
    // Delete the user (registration number is automatically freed when user is deleted)
    await User.findByIdAndDelete(userId)
    
    ok(res, { 
      message: 'User deleted successfully',
      freedRegistrationNumber: user.role === 'seller' && user.registrationNumber ? user.registrationNumber : null,
      deletedProductsCount: deletedProductsCount
    })
  } catch (e) {
    console.error('Delete user error:', e)
    error(res, 500, 'Failed to delete user')
  }
}
const analytics = async (req, res) => {
  try {
    const { period = 'monthly' } = req.query
    
    // Get overview stats
    const [
      totalUsers,
      totalSellers,
      totalCustomers,
      totalOrders,
      totalProducts,
      activeProducts,
      pendingProducts,
      totalRevenue,
      allOrders,
      processingOrders,
      shippedOrders,
      deliveredOrders
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'seller' }),
      User.countDocuments({ role: 'customer' }),
      Order.countDocuments(),
      Product.countDocuments({ status: 'approved' }),
      Product.countDocuments({ status: 'approved', stock: { $gt: 0 } }),
      Product.countDocuments({ status: 'pending' }),
      Order.aggregate([{ $group: { _id: null, sum: { $sum: '$total' } } }]).then(r => r[0]?.sum || 0).catch(() => 0),
      Order.countDocuments(), // All orders
      Order.countDocuments({ status: 'processing' }),
      Order.countDocuments({ status: 'shipped' }),
      Order.countDocuments({ status: 'delivered' })
    ])

    // Calculate average order value
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0

    // Get revenue trends
    const revenueTrends = await getRevenueTrends(period)
    
    // Get user growth trends
    const userGrowthTrends = await getUserGrowthTrends(period)
    
    // Get category performance
    const categoryPerformance = await getCategoryPerformance()
    
    // Get top sellers
    const topSellers = await getTopSellers()
    
    // Get user engagement
    const userEngagement = await getUserEngagement()

    const analyticsData = {
      overview: {
        totalRevenue: totalRevenue || 0,
        totalUsers: totalUsers || 0,
        totalOrders: totalOrders || 0,
        totalProducts: totalProducts || 0,
        activeProducts: activeProducts || 0,
        pendingVerifications: pendingProducts || 0,
        totalSellers: totalSellers || 0,
        totalCustomers: totalCustomers || 0,
        averageOrderValue: avgOrderValue || 0,
        monthlyGrowth: {
          revenue: 0,
          users: 0,
          orders: 0,
          products: 0
        }
      },
      revenue: revenueTrends,
      userGrowth: userGrowthTrends,
      categoryPerformance: categoryPerformance,
      topSellers: topSellers,
      userEngagement: userEngagement,
      orderStatus: {
        all: allOrders || 0,
        processing: processingOrders || 0,
        shipped: shippedOrders || 0,
        delivered: deliveredOrders || 0
      }
    }

    ok(res, analyticsData)
  } catch (e) {
    console.error('Analytics error:', e)
    error(res, 500, 'Failed to fetch analytics')
  }
}

// Helper function to get revenue trends - OPTIMIZED with aggregation
const getRevenueTrends = async (period) => {
  try {
    if (period === 'daily') {
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - 13)
      startDate.setHours(0, 0, 0, 0)
      
      const dailyStats = await Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate },
            status: { $nin: ['cancelled'] }
          }
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$total' },
            orders: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ])
      
      // Fill in missing days with zeros
      const last14Days = []
      for (let i = 13; i >= 0; i--) {
        const date = new Date()
        date.setDate(date.getDate() - i)
        const dateStr = date.toISOString().split('T')[0]
        const stat = dailyStats.find(s => s._id === dateStr)
        last14Days.push({
          date: dateStr,
          revenue: stat?.revenue || 0,
          orders: stat?.orders || 0
        })
      }
      return { daily: last14Days, monthly: [] }
    } else {
      const startDate = new Date()
      startDate.setMonth(startDate.getMonth() - 11)
      startDate.setDate(1)
      startDate.setHours(0, 0, 0, 0)
      
      const monthlyStats = await Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate },
            status: { $ne: 'cancelled' }
          }
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            revenue: { $sum: '$total' },
            orders: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ])
      
      // Fill in missing months with zeros
      const last12Months = []
      for (let i = 11; i >= 0; i--) {
        const date = new Date()
        date.setMonth(date.getMonth() - i)
        const monthStr = date.toISOString().slice(0, 7)
        const stat = monthlyStats.find(s => s._id === monthStr)
        last12Months.push({
          month: monthStr,
          revenue: stat?.revenue || 0,
          orders: stat?.orders || 0
        })
      }
      return { monthly: last12Months, daily: [] }
    }
  } catch (e) {
    console.error('Error getting revenue trends:', e)
    return { monthly: [], daily: [] }
  }
}

// Helper function to get user growth trends - OPTIMIZED with aggregation
const getUserGrowthTrends = async (period) => {
  try {
    if (period === 'daily') {
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - 13)
      startDate.setHours(0, 0, 0, 0)
      
      const dailyStats = await User.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate }
          }
        },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              role: '$role'
            },
            count: { $sum: 1 }
          }
        },
        {
          $group: {
            _id: '$_id.date',
            newUsers: { $sum: '$count' },
            newSellers: {
              $sum: {
                $cond: [{ $eq: ['$_id.role', 'seller'] }, '$count', 0]
              }
            },
            newCustomers: {
              $sum: {
                $cond: [{ $eq: ['$_id.role', 'customer'] }, '$count', 0]
              }
            }
          }
        },
        { $sort: { _id: 1 } }
      ])
      
      // Fill in missing days with zeros
      const last14Days = []
      for (let i = 13; i >= 0; i--) {
        const date = new Date()
        date.setDate(date.getDate() - i)
        const dateStr = date.toISOString().split('T')[0]
        const stat = dailyStats.find(s => s._id === dateStr)
        last14Days.push({
          date: dateStr,
          newUsers: stat?.newUsers || 0,
          newSellers: stat?.newSellers || 0,
          newCustomers: stat?.newCustomers || 0
        })
      }
      return { daily: last14Days, monthly: [] }
    } else {
      const startDate = new Date()
      startDate.setMonth(startDate.getMonth() - 11)
      startDate.setDate(1)
      startDate.setHours(0, 0, 0, 0)
      
      const monthlyStats = await User.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate }
          }
        },
        {
          $group: {
            _id: {
              month: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
              role: '$role'
            },
            count: { $sum: 1 }
          }
        },
        {
          $group: {
            _id: '$_id.month',
            newUsers: { $sum: '$count' },
            newSellers: {
              $sum: {
                $cond: [{ $eq: ['$_id.role', 'seller'] }, '$count', 0]
              }
            },
            newCustomers: {
              $sum: {
                $cond: [{ $eq: ['$_id.role', 'customer'] }, '$count', 0]
              }
            }
          }
        },
        { $sort: { _id: 1 } }
      ])
      
      // Fill in missing months with zeros
      const last12Months = []
      for (let i = 11; i >= 0; i--) {
        const date = new Date()
        date.setMonth(date.getMonth() - i)
        const monthStr = date.toISOString().slice(0, 7)
        const stat = monthlyStats.find(s => s._id === monthStr)
        last12Months.push({
          month: monthStr,
          newUsers: stat?.newUsers || 0,
          newSellers: stat?.newSellers || 0,
          newCustomers: stat?.newCustomers || 0
        })
      }
      return { monthly: last12Months, daily: [] }
    }
  } catch (e) {
    console.error('Error getting user growth trends:', e)
    return { monthly: [], daily: [] }
  }
}

// Helper function to get category performance
const getCategoryPerformance = async () => {
  try {
    const categoryStats = await Order.aggregate([
      { $unwind: '$items' },
      { $lookup: { from: 'products', localField: 'items.productId', foreignField: '_id', as: 'product' } },
      { $unwind: '$product' },
      { $group: {
        _id: '$product.category',
        revenue: { $sum: '$items.price' },
        orders: { $sum: 1 }
      }},
      { $sort: { revenue: -1 } },
      { $limit: 10 }
    ])
    
    return categoryStats.map(stat => ({
      category: stat._id || 'Uncategorized',
      revenue: stat.revenue || 0,
      orders: stat.orders || 0,
      growth: 0
    }))
  } catch (e) {
    console.error('Error getting category performance:', e)
    return []
  }
}

// Helper function to get top sellers
const getTopSellers = async () => {
  try {
    const sellerStats = await Order.aggregate([
      { $group: {
        _id: '$sellerId',
        revenue: { $sum: '$total' },
        orders: { $sum: 1 }
      }},
      { $sort: { revenue: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'seller' } },
      { $unwind: '$seller' },
      { $lookup: { from: 'products', localField: '_id', foreignField: 'sellerId', as: 'products' } }
    ])
    
    return sellerStats.map(stat => ({
      sellerName: stat.seller?.fullName || 'Unknown',
      revenue: stat.revenue || 0,
      orders: stat.orders || 0,
      products: stat.products?.length || 0,
      growth: 0
    }))
  } catch (e) {
    console.error('Error getting top sellers:', e)
    return []
  }
}

// Helper function to get user engagement
const getUserEngagement = async () => {
  try {
    const now = new Date()
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    
    const [dailyActive, weeklyActive, totalOrders, completedOrders] = await Promise.all([
      User.countDocuments({ updatedAt: { $gte: last24Hours } }).catch(() => 0),
      User.countDocuments({ updatedAt: { $gte: last7Days } }).catch(() => 0),
      Order.countDocuments(),
      Order.countDocuments({ status: 'delivered' })
    ])
    
    const conversionRate = totalOrders > 0 ? ((completedOrders / totalOrders) * 100).toFixed(1) : 0
    const retentionRate = 0
    
    return {
      dailyActiveUsers: dailyActive || 0,
      weeklyActiveUsers: weeklyActive || 0,
      conversionRate: parseFloat(conversionRate) || 0,
      retentionRate: parseFloat(retentionRate) || 0
    }
  } catch (e) {
    console.error('Error getting user engagement:', e)
    return {
      dailyActiveUsers: 0,
      weeklyActiveUsers: 0,
      conversionRate: 0,
      retentionRate: 0
    }
  }
}
const exportAnalytics = async (req, res) => {
  const { period = 'monthly', format = 'pdf' } = req.query
  const filePath = path.join(process.cwd(), 'uploads', `analytics-${period}.${format}`)
  fs.writeFileSync(filePath, 'analytics')
  const buffer = fs.readFileSync(filePath)
  res.setHeader('Content-Type', 'application/octet-stream')
  res.send(buffer)
}
const createReport = async (req, res) => {
  const { period = 'monthly', format = 'pdf' } = req.body
  const r = await Report.create({ period, format, stats: {}, filePath: null })
  created(res, { report: r })
}
const getReports = async (req, res) => {
  const reports = await Report.find().sort({ createdAt: -1 }).lean()
  ok(res, { reports })
}
const downloadReport = async (req, res) => {
  const report = await Report.findById(req.params.id).lean()
  if (!report) return error(res, 404, 'Not found')
  const buffer = Buffer.from(JSON.stringify(report))
  res.setHeader('Content-Type', 'application/octet-stream')
  res.send(buffer)
}
const exchangeOffers = async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query
    const q = {}
    // Filter by status if provided
    if (status && status !== 'all') {
      if (status === 'completed' || status === 'swapped') {
        q.status = { $in: ['completed', 'swapped'] }
      } else {
        q.status = status
      }
    }
    // Otherwise show all offers (including completed/swapped)
    console.log('🔍 Admin Exchange Offers Query:', JSON.stringify(q, null, 2))
    const skip = (Number(page) - 1) * Number(limit)
    const [offers, total] = await Promise.all([
      ExchangeOffer.find(q)
        .populate('senderId', 'fullName email role')
        .populate('receiverId', 'fullName email role')
        .populate('offeredProductId', 'title description sportType condition images status')
        .populate('requestedProductId', 'title description sportType condition images status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      ExchangeOffer.countDocuments(q)
    ])
    
    console.log(`📦 Found ${offers.length} exchange offers (total: ${total})`)
    
    // Transform offers and mark as completed if products are removed (for backward compatibility)
    const transformedOffers = offers.map(offer => {
      const isCompleted = offer.status === 'completed' || offer.status === 'swapped' ||
        (offer.status === 'accepted' && 
         offer.offeredProductId?.status === 'removed' && 
         offer.requestedProductId?.status === 'removed')
      
      // Update status if it's a completed swap but not marked as such
      if (isCompleted && offer.status !== 'completed' && offer.status !== 'swapped') {
        offer.status = 'completed'
        // Optionally update in database (async, don't wait)
        ExchangeOffer.findByIdAndUpdate(offer._id, { status: 'completed' }).catch(() => {})
      }
      
      return {
        ...offer,
        fromUserId: offer.senderId,
        toUserId: offer.receiverId
      }
    })
    
    console.log(`✅ Returning ${transformedOffers.length} transformed offers`)
    ok(res, { offers: transformedOffers, pagination: { page: Number(page), pages: Math.ceil(total / Number(limit)), total } })
  } catch (e) {
    console.error('Admin exchange offers error:', e)
    error(res, 500, 'Failed to fetch exchange offers')
  }
}

// Warning system for sellers
const warnSeller = async (req, res) => {
  try {
    const { sellerId } = req.params
    const { reason, reviewId, productId } = req.body
    const MAX_WARNINGS = 3 // Auto-delete after 3 warnings
    
    const seller = await User.findById(sellerId)
    if (!seller) return error(res, 404, 'Seller not found')
    if (seller.role !== 'seller') return error(res, 400, 'User is not a seller')
    
    // Add warning
    const newWarning = {
      reason: reason || 'Bad review or product quality issue',
      reviewId: reviewId || null,
      productId: productId || null,
      adminId: req.user.id,
      createdAt: new Date()
    }
    
    seller.warnings = (seller.warnings || 0) + 1
    seller.warningHistory = seller.warningHistory || []
    seller.warningHistory.push(newWarning)
    
    // Auto-delete if warnings exceed threshold
    if (seller.warnings >= MAX_WARNINGS) {
      // Delete all seller's products
      await Product.deleteMany({ sellerId: seller._id })
      // Delete seller account
      await User.findByIdAndDelete(sellerId)
      ok(res, { 
        message: `Seller has reached ${MAX_WARNINGS} warnings and has been automatically deleted`,
        deleted: true,
        warnings: seller.warnings
      })
    } else {
      await seller.save()
      ok(res, { 
        message: `Warning issued. Seller now has ${seller.warnings}/${MAX_WARNINGS} warnings`,
        seller: seller.toObject(),
        warnings: seller.warnings
      })
    }
  } catch (e) {
    console.error('Warn seller error:', e)
    error(res, 500, 'Failed to warn seller')
  }
}

// Warning system for products
const warnProduct = async (req, res) => {
  try {
    const { productId } = req.params
    const { reason, reviewId } = req.body
    const MAX_WARNINGS = 4 // Auto-delete after 4 warnings
    
    const product = await Product.findById(productId)
    if (!product) return error(res, 404, 'Product not found')
    
    // Add warning
    const newWarning = {
      reason: reason || 'Bad review or quality issue',
      reviewId: reviewId || null,
      adminId: req.user.id,
      createdAt: new Date()
    }
    
    product.warnings = (product.warnings || 0) + 1
    product.warningHistory = product.warningHistory || []
    product.warningHistory.push(newWarning)
    
    // Auto-delete if warnings exceed threshold
    if (product.warnings >= MAX_WARNINGS) {
      await Product.findByIdAndDelete(productId)
      ok(res, { 
        message: `Product has reached ${MAX_WARNINGS} warnings and has been automatically deleted`,
        deleted: true,
        warnings: product.warnings
      })
    } else {
      await product.save()
      ok(res, { 
        message: `Warning issued. Product now has ${product.warnings}/${MAX_WARNINGS} warnings`,
        product: product.toObject(),
        warnings: product.warnings
      })
    }
  } catch (e) {
    console.error('Warn product error:', e)
    error(res, 500, 'Failed to warn product')
  }
}

// Store Images Management
const StoreImage = require('../models/StoreImage')
const { storeImageUpload } = require('../utils/upload')
const { filesToImages } = require('../utils/upload')

const getStoreImages = async (req, res) => {
  try {
    const images = await StoreImage.find().populate('uploadedBy', 'fullName email').lean()
    ok(res, { images })
  } catch (e) {
    console.error('Error getting store images:', e)
    error(res, 500, 'Failed to fetch store images')
  }
}

const uploadStoreImage = async (req, res) => {
  try {
    const { sectionId } = req.body
    const file = req.file

    if (!file) {
      return error(res, 400, 'No media file provided')
    }

    if (!sectionId) {
      return error(res, 400, 'Section ID is required')
    }

    // Validate sectionId
    const validSections = ['hero', 'login', 'signup', 'admin-login', 'live-auctions', 'vr-experience', 'swap-products', 'live-events', 'charity', 'donation-hero']
    if (!validSections.includes(sectionId)) {
      return error(res, 400, 'Invalid section ID')
    }

    // Detect media type
    const isVideo = file.mimetype && file.mimetype.startsWith('video/')
    const mediaType = isVideo ? 'video' : 'image'

    // Get media URL - Cloudinary returns path with full URL, local returns filename
    // Cloudinary file structure: { path: 'https://res.cloudinary.com/...', secure_url: 'https://...', url: 'http://...' }
    // Local file structure: { filename: 'image.jpg', path: 'uploads/store-images/image.jpg' }
    let mediaUrl
    
    if (file.secure_url) {
      // Cloudinary secure URL (HTTPS)
      mediaUrl = file.secure_url
    } else if (file.url) {
      // Cloudinary regular URL
      mediaUrl = file.url
    } else if (file.path) {
      // Check if path is already a full URL (Cloudinary) or a relative path (local)
      if (file.path.startsWith('http://') || file.path.startsWith('https://')) {
        mediaUrl = file.path
      } else {
        // Local storage - construct proper path
        mediaUrl = file.path.startsWith('/') ? file.path : `/uploads/store-images/${file.filename || file.path}`
      }
    } else {
      // Fallback
      mediaUrl = `/uploads/store-images/${file.filename}`
    }
    
    console.log('File upload details:', {
      mimetype: file.mimetype,
      mediaType,
      hasSecureUrl: !!file.secure_url,
      hasUrl: !!file.url,
      path: file.path,
      filename: file.filename,
      finalMediaUrl: mediaUrl
    })

    // Check if media already exists for this section
    let storeImage = await StoreImage.findOne({ sectionId })

    if (storeImage) {
      // Update existing media
      if (isVideo) {
        storeImage.videoUrl = mediaUrl
        storeImage.imageUrl = null // Clear image if video is uploaded
      } else {
        storeImage.imageUrl = mediaUrl
        storeImage.videoUrl = null // Clear video if image is uploaded
      }
      storeImage.mediaType = mediaType
      storeImage.uploadedBy = req.user.id
      storeImage.uploadedAt = new Date()
      await storeImage.save()
    } else {
      // Create new media
      const newMedia = {
        sectionId,
        mediaType,
        uploadedBy: req.user.id
      }
      if (isVideo) {
        newMedia.videoUrl = mediaUrl
      } else {
        newMedia.imageUrl = mediaUrl
      }
      storeImage = await StoreImage.create(newMedia)
    }

    const populatedImage = await StoreImage.findById(storeImage._id).populate('uploadedBy', 'fullName email').lean()
    ok(res, { 
      image: populatedImage, 
      message: `${mediaType === 'video' ? 'Video' : 'Image'} uploaded successfully` 
    })
  } catch (e) {
    console.error('Error uploading store media:', e)
    error(res, 500, 'Failed to upload store media')
  }
}

const deleteStoreImage = async (req, res) => {
  try {
    const { sectionId } = req.params

    const storeImage = await StoreImage.findOne({ sectionId })
    if (!storeImage) {
      return error(res, 404, 'Store image not found')
    }

    await StoreImage.deleteOne({ sectionId })
    ok(res, { message: 'Store image deleted successfully' })
  } catch (e) {
    console.error('Error deleting store image:', e)
    error(res, 500, 'Failed to delete store image')
  }
}

// Get all donation products (admin only)
const getDonations = async (req, res) => {
  try {
    const { charityFilter, status, page = 1, limit = 50 } = req.query
    const q = { donationType: 'charity' }
    
    // Filter by charity selection: 'with', 'without', or 'all'
    if (charityFilter === 'with') {
      // Items with a selected charity
      q.charityId = { $ne: null, $exists: true }
    } else if (charityFilter === 'without') {
      // Items without a selected charity
      q.$or = [
        { charityId: null },
        { charityId: { $exists: false } }
      ]
    }
    // If 'all', no additional filter
    
    // Filter by status if provided
    if (status && status !== 'all') {
      q.status = status
    }
    
    const skip = (Number(page) - 1) * Number(limit)
    const [donations, total] = await Promise.all([
      ExchangeProduct.find(q)
        .populate('userId', 'fullName email phoneNumber address')
        .populate('charityId', 'name description imageUrl')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      ExchangeProduct.countDocuments(q)
    ])
    
    // Log first donation for debugging
    if (donations.length > 0) {
      console.log('Sample donation charity data:', {
        donationId: donations[0]._id,
        charityId: donations[0].charityId,
        charityIdType: typeof donations[0].charityId,
        charityName: donations[0].charityName,
        hasCharityIdName: donations[0].charityId?.name
      })
    }
    
    ok(res, { donations, total, page: Number(page), limit: Number(limit) })
  } catch (e) {
    console.error('Get donations error:', e)
    error(res, 500, 'Failed to fetch donations')
  }
}

// Delete donation product (admin only)
const deleteDonation = async (req, res) => {
  try {
    const { id } = req.params
    const donation = await ExchangeProduct.findById(id)
    
    if (!donation) {
      return error(res, 404, 'Donation not found')
    }
    
    if (donation.donationType !== 'charity') {
      return error(res, 400, 'This is not a donation product')
    }
    
    await ExchangeProduct.findByIdAndDelete(id)
    
    ok(res, { message: 'Donation deleted successfully', donation: { _id: donation._id, title: donation.title } })
  } catch (e) {
    console.error('Delete donation error:', e)
    error(res, 500, 'Failed to delete donation')
  }
}

module.exports = { 
  stats, sellers, getSeller, products, getProduct, approveProduct, rejectProduct, deleteProduct, 
  users, getUser, approveUser, rejectUser, deleteUser, analytics, exportAnalytics, createReport, 
  getReports, downloadReport, exchangeOffers, warnSeller, warnProduct,
  getStoreImages, uploadStoreImage, deleteStoreImage,
  getDonations, deleteDonation
}
