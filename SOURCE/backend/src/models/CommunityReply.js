const mongoose = require('mongoose')

const CommunityReplySchema = new mongoose.Schema({
  postId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'CommunityPost', 
    required: true, 
    index: true 
  },
  authorId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true
  },
  content: { 
    type: String, 
    required: true 
  },
  parentReplyId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'CommunityReply', 
    default: null 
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
    default: 'active'
  }
}, { timestamps: true })

// Indexes
CommunityReplySchema.index({ postId: 1, createdAt: 1 })
CommunityReplySchema.index({ authorId: 1 })
CommunityReplySchema.index({ status: 1 })

module.exports = mongoose.model('CommunityReply', CommunityReplySchema)

