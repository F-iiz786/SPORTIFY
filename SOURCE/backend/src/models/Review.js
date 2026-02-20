const mongoose = require('mongoose')
const ReviewImageSchema = new mongoose.Schema({
  url: String,
  path: String
}, { _id: false })
const ReviewSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String },
  images: { type: [ReviewImageSchema], default: [] },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  status: { type: String, enum: ['approved', 'pending', 'rejected'], default: 'approved' }
}, { timestamps: true })
module.exports = mongoose.model('Review', ReviewSchema)
