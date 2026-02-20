const mongoose = require('mongoose')

const donationRequestSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ExchangeProduct',
    required: true,
    index: true
  },
  donorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  receiverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  receiverDetails: {
    fullName: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true
    },
    phoneNumber: {
      type: String,
      required: true
    },
    address: {
      type: String,
      required: true
    }
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined'],
    default: 'pending',
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  acceptedAt: {
    type: Date
  },
  declinedAt: {
    type: Date
  }
}, {
  timestamps: true
})

// Compound indexes for efficient queries
// Prevent duplicate pending requests from same receiver for same product
// Note: Using sparse index to only enforce uniqueness for pending requests
donationRequestSchema.index({ productId: 1, receiverId: 1 }, { 
  unique: true,
  partialFilterExpression: { status: 'pending' },
  sparse: true
})
donationRequestSchema.index({ donorId: 1, status: 1 })
donationRequestSchema.index({ receiverId: 1, status: 1 })

const DonationRequest = mongoose.model('DonationRequest', donationRequestSchema)

module.exports = DonationRequest

