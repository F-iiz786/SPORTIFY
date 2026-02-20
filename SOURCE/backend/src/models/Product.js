const mongoose = require('mongoose')
const ProductImageSchema = new mongoose.Schema({
  url: String,
  path: String
}, { _id: false })
const DiscountSchema = new mongoose.Schema({
  value: { type: Number, default: 0 }
}, { _id: false })
const AuctionSchema = new mongoose.Schema({
  isAuction: { type: Boolean, default: false },
  startPrice: Number,
  currentBid: Number,
  currentBidderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  endTime: Date,
  status: { type: String, enum: ['active', 'ended'], default: 'active' }
}, { _id: false })
const ProductSchema = new mongoose.Schema({
  productTitle: { type: String, required: true, trim: true },
  description: { type: String },
  brand: { type: String, index: true },
  category: { type: String, index: true },
  condition: { type: String, enum: ['new-with-tags', 'pre-owned'], default: 'pre-owned' },
  price: { type: Number, required: true },
  finalPrice: { type: Number },
  discount: { type: DiscountSchema, default: () => ({ value: 0 }) },
  productImages: { type: [ProductImageSchema], default: [] },
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  stock: { type: Number, default: 0 },
  averageRating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  warnings: { type: Number, default: 0 },
  warningHistory: [{
    reason: String,
    reviewId: { type: mongoose.Schema.Types.ObjectId, ref: 'Review' },
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now }
  }],
  auction: { type: AuctionSchema, default: () => ({ isAuction: false }) },
  modelUrl: { type: String },
  modelFormat: { type: String, enum: ['gltf', 'glb', 'fbx'] },
  arSupported: { type: Boolean, default: false },
  vrSupported: { type: Boolean, default: false },
  variants: [{
    color: String,
    textureUrl: String,
    modelUrl: String
  }]
}, { timestamps: true })

// Pre-save hook to automatically calculate finalPrice based on discount
ProductSchema.pre('save', function(next) {
  // Only calculate if price exists
  if (this.price != null && this.isModified('price') || this.isModified('discount')) {
    const discountValue = this.discount?.value || 0
    
    if (discountValue > 0) {
      // Calculate finalPrice: price * (1 - discount.value / 100)
      this.finalPrice = Math.round((this.price * (1 - discountValue / 100)) * 100) / 100
    } else {
      // If no discount, finalPrice should equal price
      this.finalPrice = this.price
    }
  } else if (this.price != null && this.finalPrice == null) {
    // If finalPrice is not set but price is, set it to price
    this.finalPrice = this.price
  }
  next()
})

ProductSchema.index({ productTitle: 'text', description: 'text', brand: 'text' })
module.exports = mongoose.model('Product', ProductSchema)
