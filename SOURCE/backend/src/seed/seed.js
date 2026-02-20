const mongoose = require('mongoose')
const env = require('../config/env')
const User = require('../models/User')
const Product = require('../models/Product')
const Event = require('../models/Event')
const run = async () => {
  await mongoose.connect(env.mongoUri)
  await Promise.all([User.deleteMany({}), Product.deleteMany({}), Event.deleteMany({})])
  const admin = await User.create({ fullName: 'Admin', email: 'admin@sportify.local', password: 'Admin123!', role: 'admin', isVerified: true })
  const seller = await User.create({ fullName: 'Seller One', email: 'seller@sportify.local', password: 'Seller123!', role: 'seller', isVerified: true, verificationStatus: 'approved' })
  const customer = await User.create({ fullName: 'Customer One', email: 'customer@sportify.local', password: 'Customer123!', role: 'customer' })
  const products = await Product.create([
    { productTitle: 'Nike Pro Gloves', brand: 'Nike', category: 'Football', condition: 'new-with-tags', price: 49.99, finalPrice: 39.99, sellerId: seller._id, status: 'approved', stock: 12, productImages: [{ url: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' }] },
    { productTitle: 'Adidas Speed Boot', brand: 'Adidas', category: 'Soccer', condition: 'pre-owned', price: 99.99, sellerId: seller._id, status: 'approved', stock: 5, productImages: [{ url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' }] },
    // Live Auction Items
    { productTitle: 'Nike Air Max Basketball Shoes', brand: 'Nike', category: 'Basketball', condition: 'new-with-tags', price: 199.99, sellerId: seller._id, status: 'approved', stock: 1, productImages: [{ url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' }], auction: { isAuction: true, startPrice: 150.00, currentBid: 175.50, endTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), status: 'active' } },
    { productTitle: 'Wilson Pro Staff Tennis Racket', brand: 'Wilson', category: 'Tennis', condition: 'new-with-tags', price: 249.99, sellerId: seller._id, status: 'approved', stock: 1, productImages: [{ url: 'https://images.unsplash.com/photo-1622163642999-ea4d1e26751c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' }], auction: { isAuction: true, startPrice: 200.00, currentBid: 220.00, endTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), status: 'active' } },
    { productTitle: 'Adidas Predator Football Boots', brand: 'Adidas', category: 'Football', condition: 'pre-owned', price: 179.99, sellerId: seller._id, status: 'approved', stock: 1, productImages: [{ url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' }], auction: { isAuction: true, startPrice: 120.00, currentBid: 145.75, endTime: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), status: 'active' } },
    { productTitle: 'Rawlings Pro Baseball Glove', brand: 'Rawlings', category: 'Cricket', condition: 'new-with-tags', price: 159.99, sellerId: seller._id, status: 'approved', stock: 1, productImages: [{ url: 'https://images.unsplash.com/photo-1566577134770-3d85bb3a9cc4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' }], auction: { isAuction: true, startPrice: 100.00, currentBid: 125.00, endTime: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000), status: 'active' } },
    { productTitle: 'Babolat Pure Drive Tennis Racket', brand: 'Babolat', category: 'Tennis', condition: 'pre-owned', price: 189.99, sellerId: seller._id, status: 'approved', stock: 1, productImages: [{ url: 'https://images.unsplash.com/photo-1622163642999-ea4d1e26751c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' }], auction: { isAuction: true, startPrice: 140.00, currentBid: 0, endTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), status: 'active' } },
    { productTitle: 'Spalding NBA Official Basketball', brand: 'Spalding', category: 'Basketball', condition: 'new-with-tags', price: 89.99, sellerId: seller._id, status: 'approved', stock: 1, productImages: [{ url: 'https://images.unsplash.com/photo-1519861531473-9200262188bf?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' }], auction: { isAuction: true, startPrice: 50.00, currentBid: 65.50, endTime: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000), status: 'active' } },
    { productTitle: 'Puma King Football Boots', brand: 'Puma', category: 'Football', condition: 'new-with-tags', price: 149.99, sellerId: seller._id, status: 'approved', stock: 1, productImages: [{ url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' }], auction: { isAuction: true, startPrice: 100.00, currentBid: 0, endTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), status: 'active' } },
    // Upcoming Auction Items
    { productTitle: 'Yonex Badminton Racket', brand: 'Yonex', category: 'Other', condition: 'new-with-tags', price: 129.99, sellerId: seller._id, status: 'approved', stock: 1, productImages: [{ url: 'https://images.unsplash.com/photo-1622163642999-ea4d1e26751c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' }], auction: { isAuction: true, startPrice: 80.00, currentBid: 0, endTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), status: 'active' } },
    { productTitle: 'Under Armour Training Shoes', brand: 'Under Armour', category: 'Other', condition: 'new-with-tags', price: 119.99, sellerId: seller._id, status: 'approved', stock: 1, productImages: [{ url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' }], auction: { isAuction: true, startPrice: 70.00, currentBid: 0, endTime: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000), status: 'active' } }
  ])
  await Event.create([
    { title: 'City Marathon', category: 'Running', date: new Date(Date.now() + 86400000), featured: true },
    { title: 'Regional Soccer Cup', category: 'Soccer', date: new Date(Date.now() + 604800000), featured: false }
  ])
  console.log('seeded', { admin: admin.email, seller: seller.email, customer: customer.email, products: products.length })
  await mongoose.disconnect()
}
run()
