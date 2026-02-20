const mongoose = require('mongoose')
const ConversationSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }],
  relatedEntityType: { type: String },
  relatedEntityId: { type: mongoose.Schema.Types.ObjectId, index: true },
  lastMessageAt: { type: Date }
}, { timestamps: true })
module.exports = mongoose.model('Conversation', ConversationSchema)
