const Conversation = require('../models/Conversation')
const Message = require('../models/Message')
const { ok, created, error } = require('../utils/response')
const getOrCreateConversation = async (req, res) => {
  const { otherUserId, relatedEntityType, relatedEntityId } = req.body
  
  // Normalize participant IDs to strings for consistent comparison
  const currentUserId = String(req.user.id)
  
  // Handle support conversations - find or use admin user as support agent
  if (relatedEntityType === 'support' || (relatedEntityType && relatedEntityType.toLowerCase().includes('support'))) {
    const User = require('../models/User')
    
    // Find an admin user to use as support agent
    let supportUserId = otherUserId
    if (!supportUserId) {
      const adminUser = await User.findOne({ role: 'admin' }).select('_id').lean()
      if (adminUser) {
        supportUserId = String(adminUser._id)
      } else {
        // If no admin exists, use current user as workaround (self-conversation for support)
        supportUserId = currentUserId
      }
    }
    
    const supportUserIdStr = String(supportUserId)
    
    // For support conversations, relatedEntityId should be null (not a string like "General Support")
    // The category is just metadata, not a related entity
    // Each user gets one support conversation with the admin/support team
    
    // Find existing support conversation for this user
    // Don't filter by relatedEntityId since it's null for support conversations
    let convo = await Conversation.findOne({
      $and: [
        { participants: { $all: [currentUserId, supportUserIdStr] } },
        { relatedEntityType: 'support' },
        { $or: [
          { relatedEntityId: null },
          { relatedEntityId: { $exists: false } }
        ]}
      ]
    }).lean()
    
    if (!convo) {
      // Check with different participant order
      const existing = await Conversation.findOne({
        $and: [
          { 
            $or: [
              { participants: [currentUserId, supportUserIdStr] },
              { participants: [supportUserIdStr, currentUserId] }
            ]
          },
          { relatedEntityType: 'support' },
          { $or: [
            { relatedEntityId: null },
            { relatedEntityId: { $exists: false } }
          ]}
        ]
      }).lean()
      
      if (existing) {
        convo = existing
      } else {
        // Create new support conversation with null relatedEntityId
        const doc = await Conversation.create({ 
          participants: [currentUserId, supportUserIdStr], 
          relatedEntityType: 'support', 
          relatedEntityId: null  // null for support conversations, not a string
        })
        convo = doc.toObject()
      }
    }
    
    return ok(res, { conversation: convo })
  }
  
  // Regular conversation handling
  const otherUserIdStr = String(otherUserId)
  
  if (!otherUserIdStr || otherUserIdStr === 'null' || otherUserIdStr === 'undefined') {
    return error(res, 400, 'otherUserId is required for non-support conversations')
  }
  
  // Find existing conversation - check both orders of participants and same related entity
  let convo = await Conversation.findOne({
    $and: [
      { participants: { $all: [currentUserId, otherUserIdStr] } },
      { relatedEntityType },
      { relatedEntityId: String(relatedEntityId || null) }
    ]
  }).lean()
  
  if (!convo) {
    // Check if there's a conversation with same participants and entity but different case
    const existing = await Conversation.findOne({
      $and: [
        { 
          $or: [
            { participants: [currentUserId, otherUserIdStr] },
            { participants: [otherUserIdStr, currentUserId] }
          ]
        },
        { relatedEntityType },
        { relatedEntityId: String(relatedEntityId || null) }
      ]
    }).lean()
    
    if (existing) {
      convo = existing
    } else {
      const doc = await Conversation.create({ 
        participants: [currentUserId, otherUserIdStr], 
        relatedEntityType, 
        relatedEntityId: String(relatedEntityId || null)
      })
      convo = doc.toObject()
    }
  }
  
  ok(res, { conversation: convo })
}
const listConversations = async (req, res) => {
  const userId = String(req.user.id)
  
  // Find conversations where user is a participant
  const list = await Conversation.find({ participants: userId }).sort({ lastMessageAt: -1, updatedAt: -1 }).lean()
  
  // Populate related product information for exchange-related conversations
  const ExchangeProduct = require('../models/ExchangeProduct')
  const User = require('../models/User')
  
  // Deduplicate conversations by relatedEntityId and participants
  const seen = new Map()
  const uniqueList = []
  
  for (const conv of list) {
    const key = `${conv.relatedEntityType}-${conv.relatedEntityId}-${conv.participants.sort().join('-')}`
    if (!seen.has(key)) {
      seen.set(key, true)
      uniqueList.push(conv)
    }
  }
  
  const populatedList = await Promise.all(uniqueList.map(async (conv) => {
    const populated = { ...conv }
    
    // Populate participants for all conversations
    const populatedParticipants = await Promise.all(
      conv.participants.map(async (pId) => {
        const user = await User.findById(pId).select('fullName email role').lean()
        return user || pId
      })
    )
    populated.participants = populatedParticipants
    
    // Get other user info (for all conversations)
    const otherUserId = conv.participants.find(p => String(p) !== userId)
    if (otherUserId) {
      const otherUser = await User.findById(otherUserId).select('fullName email role').lean()
      populated.otherUser = otherUser
    }
    
    // Get last message with sender populated (for all conversations)
    const lastMsg = await Message.findOne({ conversationId: conv._id })
      .sort({ createdAt: -1 })
      .populate('senderId', 'fullName email')
      .lean()
    populated.lastMessage = lastMsg
    
    // Calculate unread count
    const unreadCount = await Message.countDocuments({
      conversationId: conv._id,
      senderId: { $ne: userId },
      readBy: { $ne: userId }
    })
    populated.unreadCount = unreadCount
    
    // Populate related product if it's a product-related conversation
    if (conv.relatedEntityType === 'product' && conv.relatedEntityId) {
      // Try ExchangeProduct first (for exchange products)
      let product = await ExchangeProduct.findById(conv.relatedEntityId).lean()
      
      // If not found, try regular Product model
      if (!product) {
        const Product = require('../models/Product')
        product = await Product.findById(conv.relatedEntityId).select('productTitle description productImages sellerId').lean()
      }
      
      populated.relatedProduct = product
    }
    
    return populated
  }))
  
  ok(res, { conversations: populatedList })
}
const conversationMessages = async (req, res) => {
  const { page = 1, limit = 50 } = req.query
  const skip = (Number(page) - 1) * Number(limit)
  const User = require('../models/User')
  
  const [messages, total] = await Promise.all([
    Message.find({ conversationId: req.params.conversationId })
      .sort({ createdAt: 1 }) // Sort ascending (oldest first) for chat display
      .skip(skip)
      .limit(Number(limit))
      .populate('senderId', 'fullName email role')
      .lean(),
    Message.countDocuments({ conversationId: req.params.conversationId })
  ])
  
  ok(res, { messages, pagination: { page: Number(page), pages: Math.ceil(total / Number(limit)), total } })
}
const markAllRead = async (req, res) => {
  const convos = await Conversation.find({ participants: req.user.id }).select('_id').lean()
  await Message.updateMany({ conversationId: { $in: convos.map(c => c._id) }, readBy: { $ne: req.user.id } }, { $addToSet: { readBy: req.user.id } })
  ok(res, { read: true })
}
const sendMessage = async (req, res) => {
  const { conversationId, content } = req.body
  
  try {
    // Create the message
    const msg = await Message.create({ conversationId, senderId: req.user.id, content })
    
    // Update conversation's lastMessageAt
    await Conversation.findByIdAndUpdate(conversationId, { 
      lastMessageAt: new Date() 
    })
    
    // Populate sender info for response
    const User = require('../models/User')
    const populatedMsg = await Message.findById(msg._id)
      .populate('senderId', 'fullName email')
      .lean()
    
    // Auto-reply with AI for support conversations
    const conversation = await Conversation.findById(conversationId).lean()
    if (conversation && conversation.relatedEntityType === 'support') {
      // Trigger AI auto-reply asynchronously (don't wait for it)
      generateAIResponseAsync(conversationId, content, req.user.id)
        .catch(err => console.error('AI auto-reply error:', err))
    }
    
    created(res, { message: populatedMsg })
  } catch (error) {
    console.error('Error sending message:', error)
    error(res, 500, 'Failed to send message')
  }
}

/**
 * Generate and send AI auto-reply asynchronously
 */
async function generateAIResponseAsync(conversationId, userMessage, userId) {
  try {
    const aiChatbot = require('../services/aiChatbot')
    
    // Get conversation history for context (last 20 messages)
    const recentMessages = await Message.find({ conversationId })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('senderId', 'fullName email')
      .lean()
    
    // Format conversation history
    const conversationHistory = recentMessages
      .reverse()
      .map(msg => ({
        sender: String(msg.senderId._id) === String(userId) ? 'user' : 'support',
        text: msg.content
      }))
    
    // Generate AI response
    const aiResponse = await aiChatbot.generateAIResponse(userMessage, conversationHistory)
    
    if (aiResponse) {
      // Find admin/support user ID
      const User = require('../models/User')
      const conversation = await Conversation.findById(conversationId).lean()
      const supportUserId = conversation.participants.find(p => String(p) !== String(userId))
      
      if (supportUserId) {
        // Create AI reply message
        await Message.create({
          conversationId,
          senderId: supportUserId,
          content: aiResponse
        })
        
        // Update conversation's lastMessageAt
        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessageAt: new Date()
        })
      }
    }
  } catch (error) {
    console.error('Error generating AI auto-reply:', error)
    // Don't throw - this is async and shouldn't affect the main message send
  }
}

const deleteConversation = async (req, res) => {
  const { id } = req.params
  
  try {
    // Verify user is a participant
    const conversation = await Conversation.findById(id).lean()
    if (!conversation) return error(res, 404, 'Conversation not found')
    
    const isParticipant = conversation.participants.some(p => String(p) === String(req.user.id))
    if (!isParticipant) {
      return error(res, 403, 'You are not authorized to delete this conversation')
    }
    
    // Delete conversation and all its messages
    await Promise.all([
      Conversation.findByIdAndDelete(id),
      Message.deleteMany({ conversationId: id })
    ])
    
    ok(res, { success: true, message: 'Conversation deleted successfully' })
  } catch (err) {
    console.error('Error deleting conversation:', err)
    error(res, 500, 'Failed to delete conversation')
  }
}

/**
 * Generate AI response endpoint (for manual triggering if needed)
 */
const generateAIResponse = async (req, res) => {
  try {
    const { conversationId, message } = req.body
    
    if (!conversationId || !message) {
      return error(res, 400, 'conversationId and message are required')
    }
    
    // Verify user is a participant
    const conversation = await Conversation.findById(conversationId).lean()
    if (!conversation) {
      return error(res, 404, 'Conversation not found')
    }
    
    const isParticipant = conversation.participants.some(p => String(p) === String(req.user.id))
    if (!isParticipant) {
      return error(res, 403, 'You are not authorized to access this conversation')
    }
    
    // Get conversation history
    const recentMessages = await Message.find({ conversationId })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('senderId', 'fullName email')
      .lean()
    
    const conversationHistory = recentMessages
      .reverse()
      .map(msg => ({
        sender: String(msg.senderId._id) === String(req.user.id) ? 'user' : 'support',
        text: msg.content
      }))
    
    // Generate AI response
    const aiChatbot = require('../services/aiChatbot')
    const aiResponse = await aiChatbot.generateAIResponse(message, conversationHistory)
    
    if (!aiResponse) {
      return error(res, 500, 'Failed to generate AI response')
    }
    
    ok(res, { response: aiResponse })
  } catch (err) {
    console.error('Error generating AI response:', err)
    error(res, 500, 'Failed to generate AI response')
  }
}

module.exports = { getOrCreateConversation, listConversations, conversationMessages, markAllRead, sendMessage, deleteConversation, generateAIResponse }
