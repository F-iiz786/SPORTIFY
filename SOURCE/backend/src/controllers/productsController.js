const Product = require('../models/Product')
const { ok, created, error } = require('../utils/response')
const { filesToImages } = require('../utils/upload')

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
const list = async (req, res) => {
  const { category, brand, minPrice, maxPrice, condition, status, search, page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = req.query
  const q = {}
  if (category) q.category = category
  if (brand) q.brand = brand
  if (condition) q.condition = condition
  if (status) q.status = status
  if (minPrice || maxPrice) q.price = {}
  if (minPrice) q.price.$gte = Number(minPrice)
  if (maxPrice) q.price.$lte = Number(maxPrice)
  if (search) q.$text = { $search: search }
  const skip = (Number(page) - 1) * Number(limit)
  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 }
  const [products, total] = await Promise.all([
    Product.find(q).sort(sort).skip(skip).limit(Number(limit)).lean(),
    Product.countDocuments(q)
  ])
  ok(res, { products: ensureFinalPrices(products), pagination: { page: Number(page), pages: Math.ceil(total / Number(limit)), total } })
}
const getById = async (req, res) => {
  const product = await Product.findById(req.params.id).lean()
  if (!product) return error(res, 404, 'Not found')
  ok(res, { product: ensureFinalPrice(product) })
}
const latest = async (req, res) => {
  const { status = 'pending' } = req.query
  const product = await Product.findOne({ status }).sort({ createdAt: -1 }).lean()
  if (!product) return error(res, 404, 'Not found')
  ok(res, { product: ensureFinalPrice(product) })
}
const create = async (req, res) => {
  const data = req.body
  const images = filesToImages('products', req.files || [])
  
  // Handle auction data
  let auctionData = undefined
  const addToAuctionBid = data.addToAuctionBid === 'true' || data.addToAuctionBid === true || data.donateToSportsCharity === 'true' || data.donateToSportsCharity === true
  
  if (addToAuctionBid) {
    // Set default auction values
    const startPrice = data.auctionStartPrice ? Number(data.auctionStartPrice) : 0
    const endTimeDays = data.auctionEndTimeDays ? Number(data.auctionEndTimeDays) : 7 // Default 7 days
    const endTime = new Date(Date.now() + endTimeDays * 24 * 60 * 60 * 1000)
    
    auctionData = {
      isAuction: true,
      startPrice: startPrice,
      currentBid: 0,
      endTime: endTime,
      status: 'active'
    }
  }
  
  // Calculate finalPrice if discount is provided
  const price = Number(data.price || 0)
  
  // Parse discount value - handle both object format and FormData format (discount[value])
  let discountValue = 0
  let discountObj = undefined
  
  if (data.discount) {
    if (typeof data.discount === 'object' && data.discount.value != null) {
      discountValue = Number(data.discount.value) || 0
      discountObj = { value: discountValue }
    } else if (typeof data.discount === 'number') {
      discountValue = Number(data.discount) || 0
      discountObj = { value: discountValue }
    }
  }
  
  // Calculate finalPrice
  let finalPrice = undefined
  if (discountValue > 0 && price > 0) {
    // Calculate finalPrice: price * (1 - discount.value / 100)
    finalPrice = Math.round((price * (1 - discountValue / 100)) * 100) / 100
  } else if (price > 0) {
    // No discount, finalPrice equals price
    finalPrice = price
  }
  
  const doc = await Product.create({
    productTitle: data.productTitle || data.title,
    description: data.description,
    brand: data.brand,
    category: data.category,
    condition: data.condition,
    price: price,
    finalPrice: data.finalPrice ? Number(data.finalPrice) : finalPrice, // Allow manual override
    discount: discountObj || (discountValue > 0 ? { value: discountValue } : undefined),
    productImages: images,
    sellerId: req.user?.id,
    status: 'pending',
    stock: data.stock ? Number(data.stock) : 0,
    auction: auctionData,
    modelUrl: data.modelUrl,
    modelFormat: data.modelFormat,
    arSupported: data.arSupported === 'true' || data.arSupported === true,
    vrSupported: data.vrSupported === 'true' || data.vrSupported === true,
    variants: data.variants ? (typeof data.variants === 'string' ? JSON.parse(data.variants) : data.variants) : []
  })
  created(res, { product: doc })
}
const update = async (req, res) => {
  try {
    const updates = { ...req.body }
    
    // Handle image uploads
    // If new images are uploaded, they replace all existing images
    // Frontend sends all images that should be kept (existing + new)
    if (req.files && req.files.length > 0) {
      const images = filesToImages('products', req.files)
      if (images.length > 0) {
        updates.productImages = images
      }
    } else if (updates.keepImages === 'false' || updates.replaceImages === 'true') {
      // If explicitly told to replace/remove all images and no new images provided
      updates.productImages = []
    }
    // Remove helper fields
    delete updates.keepImages
    delete updates.replaceImages
    
    // Map frontend field names to backend field names
    if (updates.name) {
      updates.productTitle = updates.name
      delete updates.name
    }
    if (updates.description !== undefined) {
      // Keep description as is
    }
    if (updates.price !== undefined) {
      updates.price = Number(updates.price)
    }
    
    // Parse discount value if provided
    let discountValue = null
    if (updates.discount) {
      if (typeof updates.discount === 'object' && updates.discount.value != null) {
        discountValue = Number(updates.discount.value) || 0
        updates.discount = { value: discountValue }
      } else if (typeof updates.discount === 'number') {
        discountValue = Number(updates.discount) || 0
        updates.discount = { value: discountValue }
      }
    }
    
    // Calculate finalPrice if discount or price is being updated
    const price = updates.price !== undefined ? Number(updates.price) : null
    
    // If we need to calculate finalPrice, we'll need to fetch the current product first
    if ((price !== null || discountValue !== null) && updates.finalPrice === undefined) {
      const currentProduct = await Product.findById(req.params.id).lean()
      if (currentProduct) {
        const currentPrice = price !== null ? price : currentProduct.price
        const currentDiscount = discountValue !== null ? discountValue : (currentProduct.discount?.value || 0)
        
        if (currentDiscount > 0 && currentPrice > 0) {
          // Calculate finalPrice: price * (1 - discount.value / 100)
          updates.finalPrice = Math.round((currentPrice * (1 - currentDiscount / 100)) * 100) / 100
        } else if (currentPrice > 0) {
          // No discount, finalPrice equals price
          updates.finalPrice = currentPrice
        }
      }
    } else if (updates.finalPrice !== undefined) {
      updates.finalPrice = Number(updates.finalPrice)
    }
    if (updates.category) {
      // Keep category as is
    }
    if (updates.subcategory) {
      // Map subcategory to condition
      if (updates.subcategory === 'New') {
        updates.condition = 'new-with-tags'
      } else if (updates.subcategory === 'Pre-owned') {
        updates.condition = 'pre-owned'
      }
      delete updates.subcategory
    }
    
    // Parse variants if provided as string
    if (updates.variants && typeof updates.variants === 'string') {
      try {
        updates.variants = JSON.parse(updates.variants)
      } catch (e) {
        console.error('Failed to parse variants:', e)
      }
    }
    
    // Handle booleans
    if (updates.arSupported !== undefined) {
      updates.arSupported = updates.arSupported === 'true' || updates.arSupported === true
    }
    if (updates.vrSupported !== undefined) {
      updates.vrSupported = updates.vrSupported === 'true' || updates.vrSupported === true
    }
    
    const product = await Product.findByIdAndUpdate(req.params.id, updates, { new: true }).lean()
    if (!product) return error(res, 404, 'Not found')
    ok(res, { product: ensureFinalPrice(product) })
  } catch (e) {
    console.error('Update product error:', e)
    error(res, 500, 'Failed to update product')
  }
}
const updateStock = async (req, res) => {
  const { stock } = req.body
  const product = await Product.findByIdAndUpdate(req.params.id, { stock }, { new: true }).lean()
  if (!product) return error(res, 404, 'Not found')
  ok(res, { product: ensureFinalPrice(product) })
}
const remove = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
    if (!product) return error(res, 404, 'Not found')
    
    // If user is a seller (not admin), verify they own the product
    if (req.user.role === 'seller') {
      const sellerId = String(product.sellerId || '')
      const currentUserId = String(req.user.id || '')
      
      console.log('Delete product ownership check:', {
        productId: req.params.id,
        productSellerId: sellerId,
        currentUserId: currentUserId,
        match: sellerId === currentUserId
      })
      
      if (sellerId !== currentUserId) {
        console.warn('Forbidden: Seller does not own product', {
          sellerId,
          currentUserId
        })
        return error(res, 403, 'Forbidden: You can only delete your own products')
      }
    }
    
    // Delete the product
    await Product.findByIdAndDelete(req.params.id)
    console.log('Product deleted successfully:', req.params.id)
    ok(res, { deleted: true, message: 'Product deleted successfully' })
  } catch (e) {
    console.error('Delete product error:', e)
    error(res, 500, 'Failed to delete product')
  }
}
const auctions = async (req, res) => {
  const { status, sellerId, category, page = 1, limit = 20 } = req.query
  const q = { 'auction.isAuction': true, status: 'approved' } // Only show approved products
  if (status) q['auction.status'] = status
  if (sellerId) q.sellerId = sellerId
  if (category) q.category = category
  
  // Debug logging
  console.log('Auction query:', JSON.stringify(q, null, 2))
  
  const skip = (Number(page) - 1) * Number(limit)
  const [products, total] = await Promise.all([
    Product.find(q).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
    Product.countDocuments(q)
  ])
  
  console.log(`Found ${products.length} auction products (total: ${total})`)
  
  ok(res, { products: ensureFinalPrices(products), pagination: { page: Number(page), pages: Math.ceil(total / Number(limit)), total } })
}
const inventory = async (req, res) => {
  const { category, search, page = 1, limit = 20 } = req.query
  const q = { sellerId: req.user.id, status: 'approved' }
  if (category) q.category = category
  if (search) q.$text = { $search: search }
  const skip = (Number(page) - 1) * Number(limit)
  const [products, total] = await Promise.all([
    Product.find(q).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
    Product.countDocuments(q)
  ])
  ok(res, { products: ensureFinalPrices(products), pagination: { page: Number(page), pages: Math.ceil(total / Number(limit)), total } })
}
const getAuctionProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('sellerId', 'fullName email name')
      .lean()
    
    if (!product) return error(res, 404, 'Product not found')
    if (!product.auction || !product.auction.isAuction) return error(res, 400, 'Product is not an auction')
    
    // Get bid history with bidder info
    const Bid = require('../models/Bid')
    const bids = await Bid.find({ productId: product._id })
      .populate('bidderId', 'fullName email name')
      .sort({ amount: -1, createdAt: -1 })
      .limit(50) // Limit to last 50 bids
      .lean()
    
    // Ensure finalPrice is calculated
    const productWithPrice = ensureFinalPrice(product)
    
    ok(res, {
      product: productWithPrice,
      bids: bids.map(bid => ({
        _id: bid._id,
        amount: bid.amount,
        createdAt: bid.createdAt,
        bidder: bid.bidderId ? {
          name: bid.bidderId.fullName || bid.bidderId.name || 'Unknown',
          email: bid.bidderId.email || 'N/A'
        } : null
      })),
      bidCount: bids.length,
      watchingCount: 0 // Can be implemented later with a watching/views system
    })
  } catch (e) {
    console.error('Get auction product error:', e)
    error(res, 500, 'Failed to fetch auction product')
  }
}
module.exports = { list, getById, latest, create, update, updateStock, remove, auctions, inventory, getAuctionProduct }
