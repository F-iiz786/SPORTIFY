const mongoose = require('mongoose')
const BidSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', index: true },
  bidderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  amount: { type: Number, required: true },
  paymentMethod: { type: String }
}, { timestamps: true })
module.exports = mongoose.model('Bid', BidSchema)
