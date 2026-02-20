const mongoose = require('mongoose')
const ExchangeOfferSchema = new mongoose.Schema({
  offeredProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'ExchangeProduct', index: true },
  requestedProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'ExchangeProduct', index: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  message: { type: String },
  exchangeType: { type: String, enum: ['direct', 'cash-adjustment'], default: 'direct' },
  status: { type: String, enum: ['pending', 'accepted', 'rejected', 'completed', 'swapped'], default: 'pending', index: true },
  respondedAt: { type: Date }
}, { timestamps: true })
module.exports = mongoose.model('ExchangeOffer', ExchangeOfferSchema)
