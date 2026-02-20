const Bid = require('../models/Bid')
const Product = require('../models/Product')
const Notification = require('../models/Notification')
const { ok, created, error } = require('../utils/response')
const place = async (req, res) => {
  const { productId, amount, paymentMethod } = req.body
  const product = await Product.findById(productId)
  if (!product) return error(res, 404, 'Product not found')
  const bid = await Bid.create({ productId, bidderId: req.user.id, amount: Number(amount), paymentMethod })
  if (!product.auction || !product.auction.isAuction) {
    product.auction = { isAuction: true, startPrice: Number(amount), currentBid: Number(amount), currentBidderId: req.user.id, status: 'active' }
  } else if ((product.auction.currentBid || 0) < Number(amount)) {
    product.auction.currentBid = Number(amount)
    product.auction.currentBidderId = req.user.id
  }
  await product.save()
  created(res, { bid })
}
const currentBid = async (req, res) => {
  const product = await Product.findById(req.params.productId).lean()
  if (!product) return error(res, 404, 'Product not found')
  ok(res, { currentBid: product.auction?.currentBid || 0 })
}
const getProductBids = async (req, res) => {
  const bids = await Bid.find({ productId: req.params.productId })
    .populate('bidderId', 'fullName email name')
    .sort({ amount: -1, createdAt: -1 })
    .lean()
  ok(res, { bids })
}
const sellerAuctions = async (req, res) => {
  // Only return active auctions (not ended)
  const products = await Product.find({ 
    sellerId: req.user.id, 
    'auction.isAuction': true,
    'auction.status': { $ne: 'ended' }
  }).lean()
  ok(res, { products })
}

const recentAuctions = async (req, res) => {
  try {
    const sellerId = req.user.id
    const { limit = 20 } = req.query
    const User = require('../models/User')
    
    // Get all ended/completed auctions for this seller, sorted by most recent
    const products = await Product.find({ 
      sellerId, 
      'auction.isAuction': true,
      'auction.status': 'ended'
    })
    .populate('auction.currentBidderId', 'fullName email name')
    .sort({ updatedAt: -1 })
    .limit(Number(limit))
    .lean()
    
    // Enrich with bid information and winner details
    const enrichedProducts = await Promise.all(products.map(async (product) => {
      const bids = await Bid.find({ productId: product._id })
        .populate('bidderId', 'fullName email name')
        .sort({ amount: -1, createdAt: -1 })
        .lean()
      const highestBid = bids.length > 0 ? bids[0] : null
      
      // Get winner information - prefer populated currentBidderId, fallback to highest bidder
      let winner = null
      if (product.auction?.currentBidderId) {
        // If populated, it will be an object with user data
        if (typeof product.auction.currentBidderId === 'object') {
          winner = product.auction.currentBidderId
        } else {
          // If it's just an ID, fetch the user
          winner = await User.findById(product.auction.currentBidderId).select('fullName email name').lean()
        }
      } else if (highestBid?.bidderId) {
        // Fallback to highest bidder if currentBidderId is not set
        if (typeof highestBid.bidderId === 'object') {
          winner = highestBid.bidderId
        } else {
          winner = await User.findById(highestBid.bidderId).select('fullName email name').lean()
        }
      }
      
      return {
        ...product,
        bidCount: bids.length,
        finalBid: highestBid?.amount || product.auction?.currentBid || product.auction?.startPrice || 0,
        endedAt: product.updatedAt || product.createdAt,
        winner: winner ? {
          name: winner.fullName || winner.name || 'Unknown',
          email: winner.email || 'N/A'
        } : null
      }
    }))
    
    ok(res, { auctions: enrichedProducts })
  } catch (e) {
    console.error('Recent auctions error:', e)
    error(res, 500, 'Failed to fetch recent auctions')
  }
}
const endAuction = async (req, res) => {
  const product = await Product.findById(req.params.productId)
  if (!product) return error(res, 404, 'Product not found')
  if (!product.auction || !product.auction.isAuction) return error(res, 400, 'Product is not an auction')
  
  // Mark auction as ended
  if (product.auction) product.auction.status = 'ended'
  await product.save()
  
  // Find the winning bidder (highest bid)
  if (product.auction?.currentBidderId && product.auction?.currentBid) {
    try {
      // Find the winning bid
      const winningBid = await Bid.findOne({ 
        productId: product._id, 
        bidderId: product.auction.currentBidderId,
        amount: product.auction.currentBid
      }).sort({ createdAt: -1 }).lean()
      
      // Create notification for the winning bidder
      await Notification.create({
        userId: product.auction.currentBidderId,
        type: 'auction-won',
        title: 'Congratulations! You\'ve Won!',
        body: `You've won the auction for "${product.productTitle}" with a bid of $${product.auction.currentBid.toFixed(2)}`,
        data: {
          productId: product._id.toString(),
          productName: product.productTitle,
          bidAmount: product.auction.currentBid,
          bidId: winningBid?._id?.toString() || null
        },
        read: false
      })
    } catch (notifErr) {
      console.error('Failed to create notification:', notifErr)
      // Don't fail the request if notification creation fails
    }
  }
  
  ok(res, { product })
}
const sellerStats = async (req, res) => {
  try {
    const sellerId = req.user.id
    
    // Get all auction products for this seller
    const products = await Product.find({ sellerId, 'auction.isAuction': true }).lean()
    const productIds = products.map(p => p._id)
    
    const totalAuctions = products.length
    const activeAuctions = products.filter(p => p.auction?.status !== 'ended').length
    
    // Get all bids for seller's auction products
    const allBids = await Bid.find({ productId: { $in: productIds } }).lean()
    const totalBids = allBids.length
    
    // Calculate average bid amount
    const averageBidAmount = allBids.length > 0
      ? allBids.reduce((sum, bid) => sum + (bid.amount || 0), 0) / allBids.length
      : 0
    
    // Calculate weekly bids (last 7 days)
    const now = new Date()
    const weeklyBids = []
    const weeklyAverageBids = []
    
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date(now)
      dayStart.setDate(dayStart.getDate() - i)
      dayStart.setHours(0, 0, 0, 0)
      
      const dayEnd = new Date(dayStart)
      dayEnd.setHours(23, 59, 59, 999)
      
      // Count bids for this day
      const dayBids = allBids.filter(bid => {
        const bidDate = new Date(bid.createdAt)
        return bidDate >= dayStart && bidDate <= dayEnd
      })
      
      weeklyBids.push(dayBids.length)
      
      // Calculate average bid amount for this day
      const dayAverage = dayBids.length > 0
        ? dayBids.reduce((sum, bid) => sum + (bid.amount || 0), 0) / dayBids.length
        : 0
      weeklyAverageBids.push(dayAverage)
    }
    
    ok(res, {
      totalAuctions,
      activeAuctions,
      totalBids,
      averageBidAmount,
      weeklyBids,
      weeklyAverageBids
    })
  } catch (e) {
    console.error('Seller stats error:', e)
    error(res, 500, 'Failed to fetch auction stats')
  }
}
module.exports = { place, currentBid, getProductBids, sellerAuctions, endAuction, sellerStats, recentAuctions }
