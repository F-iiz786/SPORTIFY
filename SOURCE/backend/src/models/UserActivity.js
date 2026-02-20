const mongoose = require('mongoose');

const userActivitySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false, // Can be null for guest users if we track by session (not implemented yet, but good for future)
    index: true
  },
  sessionId: {
    type: String,
    required: false, // For tracking guests
    index: true
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: false // Not all events are product-related (e.g., search)
  },
  eventType: {
    type: String,
    enum: ['view', 'click', 'add_to_cart', 'purchase', 'search', 'scroll'],
    required: true
  },
  deviceType: String,
  pageUrl: String,
  metadata: {
    timeSpent: Number, // in seconds
    scrollDepth: Number, // percentage
    searchKeyword: String,
    category: String,
    price: Number
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true, // Important for recency
    expires: 7776000 // TTL: 90 days (in seconds)
  }
}, {
  timestamps: true
});

// Compound indexes for efficient querying
userActivitySchema.index({ userId: 1, eventType: 1, timestamp: -1 });
userActivitySchema.index({ productId: 1, eventType: 1 }); // For product popularity
userActivitySchema.index({ sessionId: 1, eventType: 1 }); // For guest tracking


module.exports = mongoose.model('UserActivity', userActivitySchema);
