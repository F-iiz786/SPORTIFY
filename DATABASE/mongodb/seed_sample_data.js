const path = require('path')
const fs = require('fs')
const dotenv = require('dotenv')
const mongoose = require('mongoose')

const User = require('../../SOURCE/backend/src/models/User')
const Product = require('../../SOURCE/backend/src/models/Product')
const Event = require('../../SOURCE/backend/src/models/Event')
const Category = require('../../SOURCE/backend/src/models/Category')
const Charity = require('../../SOURCE/backend/src/models/Charity')
const Order = require('../../SOURCE/backend/src/models/Order')
const Review = require('../../SOURCE/backend/src/models/Review')
const Cart = require('../../SOURCE/backend/src/models/Cart')

const loadEnvIfPresent = () => {
  const candidates = [
    path.resolve(__dirname, '../../PREREQUISITES/Local_Environment/backend.env'),
    path.resolve(__dirname, '../../SOURCE/backend/.env'),
    path.resolve(process.cwd(), '.env')
  ]

  for (const candidate of candidates) {
    if (process.env.MONGODB_URI) return
    if (fs.existsSync(candidate)) dotenv.config({ path: candidate })
  }
}

const parseArgs = () => {
  const args = new Set(process.argv.slice(2))
  return {
    reset: args.has('--reset') || args.has('--drop') || args.has('--fresh'),
    keep: args.has('--keep')
  }
}

const run = async () => {
  loadEnvIfPresent()
  const { reset, keep } = parseArgs()

  const mongoUri = process.env.MONGODB_URI
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not set. Set it in your environment or in PREREQUISITES/Local_Environment/backend.env.')
  }

  await mongoose.connect(mongoUri)

  if (reset && !keep) {
    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Event.deleteMany({}),
      Category.deleteMany({}),
      Charity.deleteMany({}),
      Order.deleteMany({}),
      Review.deleteMany({}),
      Cart.deleteMany({})
    ])
  }

  const admin = await User.create({
    fullName: 'Admin (Sample)',
    email: 'admin@sportify.local',
    password: 'Admin123!',
    role: 'admin',
    isVerified: true
  })

  const sellerA = await User.create({
    fullName: 'Seller One (Sample)',
    email: 'seller@sportify.local',
    password: 'Seller123!',
    role: 'seller',
    isVerified: true,
    verificationStatus: 'approved',
    hasSubmittedVerification: true,
    address: { street: '12 Market Road', city: 'Lahore', country: 'PK' }
  })

  const sellerB = await User.create({
    fullName: 'Seller Two (Sample)',
    email: 'seller2@sportify.local',
    password: 'Seller123!',
    role: 'seller',
    isVerified: true,
    verificationStatus: 'approved',
    hasSubmittedVerification: true,
    address: { street: '88 Stadium Avenue', city: 'Karachi', country: 'PK' }
  })

  const customerA = await User.create({
    fullName: 'Customer One (Sample)',
    email: 'customer@sportify.local',
    password: 'Customer123!',
    role: 'customer',
    isVerified: true,
    address: { street: '3 Garden Street', city: 'Islamabad', country: 'PK' }
  })

  const customerB = await User.create({
    fullName: 'Customer Two (Sample)',
    email: 'customer2@sportify.local',
    password: 'Customer123!',
    role: 'customer',
    isVerified: true
  })

  await Category.create([
    { slug: 'football', name: 'Football', group: 'sports', order: 1, status: 'approved', createdBy: admin._id },
    { slug: 'soccer', name: 'Soccer', group: 'sports', order: 2, status: 'approved', createdBy: admin._id },
    { slug: 'basketball', name: 'Basketball', group: 'sports', order: 3, status: 'approved', createdBy: admin._id },
    { slug: 'tennis', name: 'Tennis', group: 'sports', order: 4, status: 'approved', createdBy: admin._id },
    { slug: 'running', name: 'Running', group: 'sports', order: 5, status: 'approved', createdBy: admin._id },
    { slug: 'other', name: 'Other', group: 'other', order: 99, status: 'approved', createdBy: admin._id }
  ])

  await Charity.create([
    {
      name: 'Sports For All Foundation (Sample)',
      description: 'Provides sports equipment and coaching support to underprivileged students.',
      website: 'https://example.org/sports-for-all',
      contactEmail: 'contact@example.org',
      status: 'active',
      order: 1,
      createdBy: admin._id
    },
    {
      name: 'Youth Health & Fitness Initiative (Sample)',
      description: 'Promotes youth wellbeing through community fitness events and training.',
      website: 'https://example.org/youth-fitness',
      contactEmail: 'hello@example.org',
      status: 'active',
      order: 2,
      createdBy: admin._id
    }
  ])

  const now = Date.now()

  const products = await Product.create([
    {
      productTitle: 'Nike Pro Gloves',
      description: 'Lightweight training gloves for better grip and protection.',
      brand: 'Nike',
      category: 'Football',
      condition: 'new-with-tags',
      price: 49.99,
      sellerId: sellerA._id,
      status: 'approved',
      stock: 12,
      productImages: [{ url: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=80' }]
    },
    {
      productTitle: 'Adidas Speed Boot',
      description: 'Fast and comfortable boots suitable for indoor/outdoor play.',
      brand: 'Adidas',
      category: 'Soccer',
      condition: 'pre-owned',
      price: 99.99,
      sellerId: sellerA._id,
      status: 'approved',
      stock: 5,
      productImages: [{ url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80' }]
    },
    {
      productTitle: 'Wilson Pro Staff Tennis Racket',
      description: 'Balanced racket for intermediate to advanced players.',
      brand: 'Wilson',
      category: 'Tennis',
      condition: 'new-with-tags',
      price: 249.99,
      sellerId: sellerB._id,
      status: 'approved',
      stock: 2,
      productImages: [{ url: 'https://images.unsplash.com/photo-1622163642999-ea4d1e26751c?auto=format&fit=crop&w=800&q=80' }]
    },
    {
      productTitle: 'Spalding NBA Official Basketball',
      description: 'Durable basketball suitable for indoor courts.',
      brand: 'Spalding',
      category: 'Basketball',
      condition: 'new-with-tags',
      price: 89.99,
      sellerId: sellerB._id,
      status: 'approved',
      stock: 4,
      productImages: [{ url: 'https://images.unsplash.com/photo-1519861531473-9200262188bf?auto=format&fit=crop&w=800&q=80' }]
    },
    {
      productTitle: 'Running Shoes (Trail) - Sample',
      description: 'Trail running shoes with enhanced grip.',
      brand: 'Under Armour',
      category: 'Running',
      condition: 'pre-owned',
      price: 74.5,
      sellerId: sellerA._id,
      status: 'approved',
      stock: 7,
      productImages: [{ url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80' }]
    },
    {
      productTitle: 'Auction: Nike Air Max Basketball Shoes',
      description: 'Limited stock auction item (sample).',
      brand: 'Nike',
      category: 'Basketball',
      condition: 'new-with-tags',
      price: 199.99,
      sellerId: sellerA._id,
      status: 'approved',
      stock: 1,
      productImages: [{ url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80' }],
      auction: {
        isAuction: true,
        startPrice: 150.0,
        currentBid: 175.5,
        currentBidderId: customerA._id,
        endTime: new Date(now + 2 * 24 * 60 * 60 * 1000),
        status: 'active'
      }
    },
    {
      productTitle: 'Auction: Babolat Pure Drive Tennis Racket',
      description: 'Auction item for tennis enthusiasts (sample).',
      brand: 'Babolat',
      category: 'Tennis',
      condition: 'pre-owned',
      price: 189.99,
      sellerId: sellerB._id,
      status: 'approved',
      stock: 1,
      productImages: [{ url: 'https://images.unsplash.com/photo-1622163642999-ea4d1e26751c?auto=format&fit=crop&w=800&q=80' }],
      auction: {
        isAuction: true,
        startPrice: 140.0,
        currentBid: 0,
        endTime: new Date(now + 5 * 24 * 60 * 60 * 1000),
        status: 'active'
      }
    },
    {
      productTitle: 'Auction: Puma King Football Boots',
      description: 'Sample auction product with upcoming end time.',
      brand: 'Puma',
      category: 'Football',
      condition: 'new-with-tags',
      price: 149.99,
      sellerId: sellerA._id,
      status: 'approved',
      stock: 1,
      productImages: [{ url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80' }],
      auction: {
        isAuction: true,
        startPrice: 100.0,
        currentBid: 0,
        endTime: new Date(now + 7 * 24 * 60 * 60 * 1000),
        status: 'active'
      }
    },
    {
      productTitle: 'Badminton Racket (Sample)',
      description: 'Lightweight racket for casual play.',
      brand: 'Yonex',
      category: 'Other',
      condition: 'new-with-tags',
      price: 129.99,
      sellerId: sellerB._id,
      status: 'approved',
      stock: 6,
      productImages: [{ url: 'https://images.unsplash.com/photo-1622163642999-ea4d1e26751c?auto=format&fit=crop&w=800&q=80' }]
    },
    {
      productTitle: 'Training Shoes (Sample)',
      description: 'Comfortable training shoes for gym sessions.',
      brand: 'Reebok',
      category: 'Other',
      condition: 'pre-owned',
      price: 59.99,
      sellerId: sellerA._id,
      status: 'approved',
      stock: 10,
      productImages: [{ url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80' }]
    }
  ])

  await Event.create([
    {
      title: 'City Marathon (Sample)',
      category: 'Running',
      date: new Date(now + 24 * 60 * 60 * 1000),
      featured: true,
      status: 'published',
      venue: 'City Stadium'
    },
    {
      title: 'Regional Soccer Cup (Sample)',
      category: 'Soccer',
      date: new Date(now + 7 * 24 * 60 * 60 * 1000),
      featured: false,
      status: 'published',
      venue: 'National Ground'
    }
  ])

  const orderedProduct = products.find(p => p.category === 'Soccer') || products[0]
  const order = await Order.create({
    userId: customerA._id,
    sellerId: orderedProduct.sellerId,
    items: [{ productId: orderedProduct._id, quantity: 1, price: orderedProduct.finalPrice ?? orderedProduct.price }],
    status: 'delivered',
    total: orderedProduct.finalPrice ?? orderedProduct.price,
    paymentMethod: 'cash-on-delivery',
    shippingAddress: {
      fullName: customerA.fullName,
      streetAddress: '3 Garden Street',
      city: 'Islamabad',
      zipCode: '44000',
      country: 'PK',
      phoneNumber: '+92-300-0000000'
    }
  })

  await Review.create({
    productId: orderedProduct._id,
    userId: customerA._id,
    rating: 5,
    comment: 'Great quality and fast delivery (sample review).',
    orderId: order._id,
    status: 'approved'
  })

  const cartProduct = products.find(p => p.category === 'Football') || products[0]
  await Cart.create({
    userId: customerB._id,
    items: [
      {
        productId: cartProduct._id,
        quantity: 2,
        priceSnapshot: cartProduct.finalPrice ?? cartProduct.price,
        isAuction: cartProduct.auction?.isAuction || false
      }
    ]
  })

  const summary = {
    users: await User.countDocuments(),
    categories: await Category.countDocuments(),
    charities: await Charity.countDocuments(),
    products: await Product.countDocuments(),
    events: await Event.countDocuments(),
    orders: await Order.countDocuments(),
    reviews: await Review.countDocuments(),
    carts: await Cart.countDocuments()
  }

  console.log('Seed complete (sample data). Counts:', summary)
  await mongoose.disconnect()
}

run().catch(async (err) => {
  console.error('Seed failed:', err.message)
  try { await mongoose.disconnect() } catch (_) {}
  process.exitCode = 1
})

