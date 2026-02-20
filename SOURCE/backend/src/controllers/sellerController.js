const User = require('../models/User')
const Order = require('../models/Order')
const Product = require('../models/Product')
const Review = require('../models/Review')
const { ok, error } = require('../utils/response')
const profile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).lean()
    ok(res, { seller: user })
  } catch (e) {
    res.status(503).json({ success: false, error: 'Service unavailable' })
  }
}
const updateProfile = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.user.id, req.body, { new: true }).lean()
    ok(res, { seller: user })
  } catch (e) {
    res.status(503).json({ success: false, error: 'Service unavailable' })
  }
}
const dashboard = async (req, res) => {
  try {
    const sellerId = req.user.id
    
    // Convert sellerId to ObjectId for consistent matching
    const mongoose = require('mongoose')
    let sellerIdObj = sellerId
    if (sellerId && typeof sellerId === 'string') {
      try {
        sellerIdObj = new mongoose.Types.ObjectId(sellerId)
      } catch (e) {
        console.error('Invalid sellerId format in dashboard:', sellerId)
        sellerIdObj = sellerId // Fallback to original
      }
    }
    
    const now = new Date()
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0)

    // Registration numbers are only assigned when sellers are approved by admin
    // Don't auto-assign here - sellers must be approved first
    
    // Get seller as plain object for response
    const seller = await User.findById(sellerId).lean()
    
    const [
      productsAll,
      productsActive,
      productsRecent,
      pendingOrdersCount,
      salesTotalAll,
      salesThisMonthAgg,
      salesLastMonthAgg,
      allOrdersForDebug,
    ] = await Promise.all([
      Product.find({ sellerId: sellerIdObj }).lean(),
      Product.countDocuments({ sellerId: sellerIdObj, status: 'approved' }),
      Product.find({ sellerId: sellerIdObj }).sort({ createdAt: -1 }).limit(8).lean(),
      Order.countDocuments({ sellerId: sellerIdObj, status: { $in: ['pending', 'processing'] } }),
      // Only count paid, shipped, or delivered orders in total sales (exclude placed and cancelled)
      Order.aggregate([
        { $match: { sellerId: sellerIdObj, status: { $in: ['paid', 'shipped', 'delivered'] } } },
        { $group: { _id: null, sum: { $sum: '$total' } } }
      ]),
      Order.aggregate([
        { $match: { sellerId: sellerIdObj, status: { $in: ['paid', 'shipped', 'delivered'] }, createdAt: { $gte: startOfThisMonth } } },
        { $group: { _id: null, sum: { $sum: '$total' } } }
      ]),
      Order.aggregate([
        { $match: { sellerId: sellerIdObj, status: { $in: ['paid', 'shipped', 'delivered'] }, createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } } },
        { $group: { _id: null, sum: { $sum: '$total' } } }
      ]),
      // Debug: Get all orders for this seller to see what we have
      Order.find({ sellerId: sellerIdObj }).select('_id sellerId total status createdAt').lean(),
    ])

    // Log for debugging
    console.log('Dashboard stats calculation:', {
      sellerId: sellerId?.toString ? sellerId.toString() : sellerId,
      totalOrders: allOrdersForDebug.length,
      paidOrders: allOrdersForDebug.filter(o => ['paid', 'shipped', 'delivered'].includes(o.status)).length,
      ordersBreakdown: allOrdersForDebug.map(o => ({
        id: o._id.toString(),
        status: o.status,
        total: o.total,
        sellerId: o.sellerId?.toString ? o.sellerId.toString() : o.sellerId
      }))
    })

    const salesTotal = salesTotalAll[0]?.sum || 0
    const monthlyRevenue = salesThisMonthAgg[0]?.sum || 0
    const lastMonthRevenue = salesLastMonthAgg[0]?.sum || 0
    const monthlyRevenueChange = lastMonthRevenue > 0
      ? Number((((monthlyRevenue - lastMonthRevenue) / lastMonthRevenue) * 100).toFixed(1))
      : 0

    // Average rating across reviews for this seller's products
    let customerRating = 0
    let customerRatingChange = 0
    try {
      const productIds = productsAll.map(p => p._id)
      if (productIds.length > 0) {
        const [reviewsAll, reviewsThisMonth] = await Promise.all([
          Review.aggregate([
            { $match: { productId: { $in: productIds }, status: 'approved' } },
            { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }
          ]),
          Review.aggregate([
            { $match: { productId: { $in: productIds }, status: 'approved', createdAt: { $gte: startOfThisMonth } } },
            { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }
          ]),
        ])
        customerRating = Number((reviewsAll[0]?.avg || 0).toFixed(1))
        const lastMonthReviews = await Review.aggregate([
          { $match: { productId: { $in: productIds }, status: 'approved', createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } } },
          { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }
        ])
        const thisAvg = reviewsThisMonth[0]?.avg || 0
        const lastAvg = lastMonthReviews[0]?.avg || 0
        customerRatingChange = lastAvg > 0 ? Number((((thisAvg - lastAvg) / lastAvg) * 100).toFixed(1)) : 0
      }
    } catch {}

    const stats = {
      totalSales: Number(salesTotal.toFixed(2)),
      totalSalesChange: 0,
      activeListings: productsActive,
      activeListingsChange: 0,
      customerRating: Number(customerRating.toFixed(1)),
      customerRatingChange,
      monthlyRevenue: Number(monthlyRevenue.toFixed(2)),
      monthlyRevenueChange,
      totalProducts: productsAll.length,
      totalProductsChange: 0,
      pendingOrders: pendingOrdersCount,
      pendingOrdersChange: String(pendingOrdersCount),
    }

    const recentProducts = productsRecent.map(p => ({
      id: p._id,
      name: p.productTitle || p.title || 'Product',
      status: p.status || 'pending',
      date: p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A',
    }))

    // Convert seller to plain object if needed
    const sellerData = seller.toObject ? seller.toObject() : seller

    ok(res, { stats, seller: sellerData, recentProducts })
  } catch (e) {
    console.error('Dashboard error:', e)
    res.status(503).json({ success: false, error: 'Service unavailable' })
  }
}

// Dedicated endpoint to get total sales for a seller
const getTotalSales = async (req, res) => {
  try {
    const sellerId = req.user.id
    
    // Convert sellerId to ObjectId for proper matching
    const mongoose = require('mongoose')
    let sellerIdObj = sellerId
    if (sellerId && typeof sellerId === 'string') {
      try {
        sellerIdObj = new mongoose.Types.ObjectId(sellerId)
      } catch (e) {
        console.error('Invalid sellerId format in getTotalSales:', sellerId)
      }
    }
    
    // Get all orders for this seller for debugging
    const allOrders = await Order.find({ sellerId: sellerIdObj }).select('_id sellerId total status createdAt').lean()
    
    // Get total sales from paid, shipped, or delivered orders
    const salesResult = await Order.aggregate([
      { $match: { sellerId: sellerIdObj, status: { $in: ['paid', 'shipped', 'delivered'] } } },
      { $group: { _id: null, totalSales: { $sum: '$total' }, orderCount: { $sum: 1 } } }
    ])
    
    const totalSales = salesResult[0]?.totalSales || 0
    const orderCount = salesResult[0]?.orderCount || 0
    
    console.log('=== TOTAL SALES API DEBUG ===')
    console.log('Total sales API called:', {
      sellerId: sellerId?.toString ? sellerId.toString() : sellerId,
      sellerIdObj: sellerIdObj?.toString ? sellerIdObj.toString() : sellerIdObj,
      totalSales,
      orderCount,
      allOrdersCount: allOrders.length,
      paidOrders: allOrders.filter(o => ['paid', 'shipped', 'delivered'].includes(o.status)).length,
      orders: allOrders.map(o => ({
        id: o._id.toString(),
        sellerId: o.sellerId ? o.sellerId.toString() : 'null',
        total: o.total,
        status: o.status
      }))
    })
    console.log('=== END TOTAL SALES DEBUG ===')
    
    ok(res, { totalSales: Number(totalSales.toFixed(2)), orderCount })
  } catch (e) {
    console.error('Get total sales error:', e)
    error(res, 500, 'Failed to fetch total sales')
  }
}

// Dedicated endpoint to get pending orders count for a seller
const getPendingOrders = async (req, res) => {
  try {
    const sellerId = req.user.id
    
    // Convert sellerId to ObjectId for proper matching
    const mongoose = require('mongoose')
    let sellerIdObj = sellerId
    if (sellerId && typeof sellerId === 'string') {
      try {
        sellerIdObj = new mongoose.Types.ObjectId(sellerId)
      } catch (e) {
        console.error('Invalid sellerId format in getPendingOrders:', sellerId)
      }
    }
    
    // Count pending and processing orders
    const pendingCount = await Order.countDocuments({ 
      sellerId: sellerIdObj, 
      status: { $in: ['pending', 'processing', 'placed'] } 
    })
    
    ok(res, { pendingOrders: pendingCount })
  } catch (e) {
    console.error('Get pending orders error:', e)
    error(res, 500, 'Failed to fetch pending orders')
  }
}
const analytics = async (req, res) => {
  try {
    const sellerId = req.user.id
    const mongoose = require('mongoose')
    
    // Convert sellerId to ObjectId for consistent matching
    let sellerIdObj = sellerId
    if (sellerId && typeof sellerId === 'string') {
      try {
        sellerIdObj = new mongoose.Types.ObjectId(sellerId)
      } catch (e) {
        console.error('Invalid sellerId format in analytics:', sellerId)
        sellerIdObj = sellerId
      }
    }

    const now = new Date()
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0)
    const startOfThisPeriod = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
    const startOfPreviousPeriod = new Date(startOfThisPeriod.getTime() - 30 * 24 * 60 * 60 * 1000) // 30 days before that

    // Match orders for this seller with paid/shipped/delivered status
    const orderMatch = {
      sellerId: sellerIdObj,
      status: { $in: ['paid', 'shipped', 'delivered'] }
    }

    // Total Sales (all time)
    const totalSalesResult = await Order.aggregate([
      { $match: orderMatch },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ])
    const totalSales = totalSalesResult[0]?.total || 0

    // Total Orders (all time)
    const totalOrdersResult = await Order.aggregate([
      { $match: orderMatch },
      { $group: { _id: null, count: { $sum: 1 } } }
    ])
    const totalOrders = totalOrdersResult[0]?.count || 0

    // Average Order Value
    const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0

    // Sales Growth (current period vs previous period)
    const currentPeriodSales = await Order.aggregate([
      { $match: { ...orderMatch, createdAt: { $gte: startOfThisPeriod } } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ])
    const previousPeriodSales = await Order.aggregate([
      { $match: { ...orderMatch, createdAt: { $gte: startOfPreviousPeriod, $lt: startOfThisPeriod } } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ])
    const currentSales = currentPeriodSales[0]?.total || 0
    const previousSales = previousPeriodSales[0]?.total || 0
    const salesGrowth = previousSales > 0 ? ((currentSales - previousSales) / previousSales) * 100 : 0

    // Orders Growth
    const currentPeriodOrders = await Order.aggregate([
      { $match: { ...orderMatch, createdAt: { $gte: startOfThisPeriod } } },
      { $group: { _id: null, count: { $sum: 1 } } }
    ])
    const previousPeriodOrders = await Order.aggregate([
      { $match: { ...orderMatch, createdAt: { $gte: startOfPreviousPeriod, $lt: startOfThisPeriod } } },
      { $group: { _id: null, count: { $sum: 1 } } }
    ])
    const currentOrdersCount = currentPeriodOrders[0]?.count || 0
    const previousOrdersCount = previousPeriodOrders[0]?.count || 0
    const ordersGrowth = previousOrdersCount > 0 ? ((currentOrdersCount - previousOrdersCount) / previousOrdersCount) * 100 : 0

    // Average Order Value Growth
    const currentAvgOrderValue = currentOrdersCount > 0 ? currentSales / currentOrdersCount : 0
    const previousAvgOrderValue = previousOrdersCount > 0 ? previousSales / previousOrdersCount : 0
    const avgOrderValueGrowth = previousAvgOrderValue > 0 ? ((currentAvgOrderValue - previousAvgOrderValue) / previousAvgOrderValue) * 100 : 0

    // Category-wise analytics
    // Get all orders with populated product information
    const ordersWithProducts = await Order.aggregate([
      { $match: orderMatch },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.productId',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$product.category',
          sales: { $sum: { $multiply: ['$items.quantity', '$items.price'] } },
          orders: { $addToSet: '$_id' },
          orderCount: { $sum: 1 }
        }
      },
      { $project: { category: '$_id', sales: 1, orders: 1, orderCount: { $size: '$orders' } } }
    ])

    // Get monthly data for each category (last 6 months)
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1)
    
    const categoryMonthlyData = await Order.aggregate([
      { $match: { ...orderMatch, createdAt: { $gte: sixMonthsAgo } } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.productId',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: {
            category: '$product.category',
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          sales: { $sum: { $multiply: ['$items.quantity', '$items.price'] } }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ])

    // Process category data
    const categories = []
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

    for (const catData of ordersWithProducts) {
      if (!catData.category) continue

      const categoryName = catData.category
      const categorySales = catData.sales || 0
      const categoryOrders = catData.orderCount || 0

      // Calculate growth for this category (current month vs last month)
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)

      const thisMonthCategorySales = await Order.aggregate([
        { $match: { ...orderMatch, createdAt: { $gte: thisMonthStart } } },
        { $unwind: '$items' },
        {
          $lookup: {
            from: 'products',
            localField: 'items.productId',
            foreignField: '_id',
            as: 'product'
          }
        },
        { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
        { $match: { 'product.category': categoryName } },
        { $group: { _id: null, total: { $sum: { $multiply: ['$items.quantity', '$items.price'] } } } }
      ])

      const lastMonthCategorySales = await Order.aggregate([
        { $match: { ...orderMatch, createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd } } },
        { $unwind: '$items' },
        {
          $lookup: {
            from: 'products',
            localField: 'items.productId',
            foreignField: '_id',
            as: 'product'
          }
        },
        { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
        { $match: { 'product.category': categoryName } },
        { $group: { _id: null, total: { $sum: { $multiply: ['$items.quantity', '$items.price'] } } } }
      ])

      const thisMonthSales = thisMonthCategorySales[0]?.total || 0
      const lastMonthSales = lastMonthCategorySales[0]?.total || 0
      const categoryGrowth = lastMonthSales > 0 ? ((thisMonthSales - lastMonthSales) / lastMonthSales) * 100 : 0

      // Get monthly data for this category
      const monthlyData = []
      for (let i = 5; i >= 0; i--) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0)
        const monthKey = `${monthDate.getFullYear()}-${monthDate.getMonth() + 1}`
        
        const monthData = categoryMonthlyData.find(
          d => d._id.category === categoryName && 
               d._id.year === monthDate.getFullYear() && 
               d._id.month === monthDate.getMonth() + 1
        )
        
        monthlyData.push({
          month: monthNames[monthDate.getMonth()],
          value: monthData?.sales || 0
        })
      }

      // Get top products in this category (as subcategories)
      const topProducts = await Order.aggregate([
        { $match: orderMatch },
        { $unwind: '$items' },
        {
          $lookup: {
            from: 'products',
            localField: 'items.productId',
            foreignField: '_id',
            as: 'product'
          }
        },
        { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
        { $match: { 'product.category': categoryName } },
        {
          $group: {
            _id: '$product.productTitle',
            sales: { $sum: { $multiply: ['$items.quantity', '$items.price'] } },
            orders: { $addToSet: '$_id' }
          }
        },
        { $project: { name: '$_id', sales: 1, orders: { $size: '$orders' } } },
        { $sort: { sales: -1 } },
        { $limit: 5 }
      ])

      categories.push({
        name: categoryName,
        sales: categorySales,
        orders: categoryOrders,
        growth: categoryGrowth,
        monthlyData: monthlyData,
        subcategories: topProducts.map(p => ({
          name: p.name || 'Unknown Product',
          sales: p.sales || 0,
          orders: p.orders || 0
        }))
      })
    }

    // Sort categories by sales (descending)
    categories.sort((a, b) => b.sales - a.sales)

    // Get total sales monthly data (last 6 months) - aggregated across all categories
    const totalMonthlySales = await Order.aggregate([
      { $match: { ...orderMatch, createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          sales: { $sum: '$total' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ])

    // Format monthly data for the last 6 months
    const monthlyData = []
    
    // Get last 6 months
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const year = date.getFullYear()
      const month = date.getMonth() + 1
      const monthName = monthNames[month - 1]
      
      // Find matching data
      const monthData = totalMonthlySales.find(
        m => m._id.year === year && m._id.month === month
      )
      
      monthlyData.push({
        month: monthName,
        value: monthData?.sales || 0
      })
    }

    ok(res, {
      totalSales,
      totalOrders,
      avgOrderValue,
      salesGrowth,
      ordersGrowth,
      avgOrderValueGrowth,
      categories,
      monthlySalesData: monthlyData // Add total sales monthly data
    })
  } catch (e) {
    console.error('Error in analytics:', e)
    res.status(503).json({ success: false, error: 'Service unavailable' })
  }
}
module.exports = { profile, updateProfile, dashboard, analytics, getTotalSales, getPendingOrders }
