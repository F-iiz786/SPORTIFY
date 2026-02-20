const mongoose = require('mongoose')
const env = require('../config/env')
const Product = require('../models/Product')

const fixAuctionProducts = async () => {
  try {
    await mongoose.connect(env.mongoUri)
    console.log('Connected to MongoDB')
    
    // Find approved products that don't have auction data but should
    // This is a manual fix - you'll need to identify which products should be auctions
    // For now, we'll just log products that might need fixing
    
    const products = await Product.find({ status: 'approved' }).lean()
    console.log(`Found ${products.length} approved products`)
    
    let fixed = 0
    for (const product of products) {
      // Check if product should be an auction but isn't
      // You can add custom logic here to identify which products should be auctions
      // For example, if there's a flag or field that indicates auction intent
      
      // For now, we'll just add auction data to products that are missing it
      // but have some indicator they should be auctions
      // This is a placeholder - adjust based on your needs
      
      if (!product.auction || !product.auction.isAuction) {
        // Skip products that already have auction data
        continue
      }
    }
    
    console.log(`Fixed ${fixed} products`)
    await mongoose.disconnect()
    console.log('Disconnected from MongoDB')
  } catch (error) {
    console.error('Error fixing auction products:', error)
    process.exit(1)
  }
}

fixAuctionProducts()

