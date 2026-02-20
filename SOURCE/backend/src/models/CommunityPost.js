const mongoose = require('mongoose')

const CommunityPostSchema = new mongoose.Schema({
  authorId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    index: true 
  },
  title: { 
    type: String, 
    required: true, 
    trim: true 
  },
  content: { 
    type: String, 
    required: true 
  },
  categoryId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Category', 
    index: true 
  },
  tags: [{ 
    type: String, 
    trim: true, 
    lowercase: true 
  }],
  images: [{
    url: String,
    path: String
  }],
  views: { 
    type: Number, 
    default: 0 
  },
  upvotes: { 
    type: Number, 
    default: 0 
  },
  upvotedBy: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }],
  status: { 
    type: String, 
    enum: ['active', 'deleted', 'hidden'], 
    default: 'active', 
    index: true 
  }
}, { timestamps: true })

// Indexes for better query performance
CommunityPostSchema.index({ createdAt: -1 })
CommunityPostSchema.index({ upvotes: -1, createdAt: -1 }) // For trending
CommunityPostSchema.index({ categoryId: 1, createdAt: -1 })
CommunityPostSchema.index({ status: 1, createdAt: -1 })

module.exports = mongoose.model('CommunityPost', CommunityPostSchema)

