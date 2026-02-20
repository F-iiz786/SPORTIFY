const mongoose = require('mongoose')
const ImageSchema = new mongoose.Schema({
  url: String,
  path: String
}, { _id: false })
const ExchangeProductSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  title: { type: String, required: true },
  description: { type: String },
  sportType: { type: String, index: true },
  condition: { type: String },
  price: { type: Number, required: true },
  images: { type: [ImageSchema], default: [] },
  status: { type: String, enum: ['available', 'exchanged', 'removed'], default: 'available', index: true },
  availableForDirectExchange: { type: Boolean, default: false, index: true },
  exchangeType: { type: String, enum: ['direct', 'marketplace'], default: 'marketplace' },
  donationType: { type: String, enum: ['charity', 'exchange'], default: null, index: true },
  charityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Charity', index: true },
  charityName: { type: String },
  location: { type: String },
  email: { type: String },
  contactNumber: { type: String }
}, { timestamps: true })
module.exports = mongoose.model('ExchangeProduct', ExchangeProductSchema)
