const mongoose = require('mongoose')
const OrderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, default: 1 },
  price: { type: Number, required: true }
}, { _id: false })
const OrderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  items: { type: [OrderItemSchema], default: [] },
  status: { type: String, enum: ['placed', 'paid', 'shipped', 'delivered', 'cancelled'], default: 'placed', index: true },
  total: { type: Number, required: true },
  paymentMethod: { type: String },
  bidId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bid' },
  shippingAddress: {
    fullName: { type: String },
    streetAddress: { type: String },
    city: { type: String },
    zipCode: { type: String },
    country: { type: String },
    phoneNumber: { type: String }
  }
}, { timestamps: true })
module.exports = mongoose.model('Order', OrderSchema)
