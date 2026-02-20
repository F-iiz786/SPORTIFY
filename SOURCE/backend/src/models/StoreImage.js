const mongoose = require('mongoose')

const StoreImageSchema = new mongoose.Schema({
  sectionId: {
    type: String,
    required: true,
    unique: true,
    enum: ['hero', 'login', 'signup', 'admin-login', 'live-auctions', 'vr-experience', 'swap-products', 'live-events', 'charity', 'donation-hero']
  },
  imageUrl: {
    type: String,
    required: false
  },
  videoUrl: {
    type: String,
    required: false
  },
  mediaType: {
    type: String,
    enum: ['image', 'video'],
    default: 'image'
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
})

// Ensure at least one media URL exists
StoreImageSchema.pre('validate', function(next) {
  if (!this.imageUrl && !this.videoUrl) {
    return next(new Error('Either imageUrl or videoUrl must be provided'))
  }
  next()
})

module.exports = mongoose.model('StoreImage', StoreImageSchema)















