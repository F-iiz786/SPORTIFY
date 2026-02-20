import { useState, useEffect, useRef } from 'react'
import { MessageSquare, Send, ArrowLeft, X, Clock } from 'lucide-react'
import { FaComment, FaTrash } from 'react-icons/fa'
import apiService from '../services/api'
import { useAuth } from '../context/AuthContext'

const MessageInbox = ({ isOpen, onClose, onNavigateToChat }) => {
  const { user } = useAuth()
  const [conversations, setConversations] = useState([])
  const [selectedConversation, setSelectedConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const messagesEndRef = useRef(null)
  const messagesContainerRef = useRef(null)
  const intervalRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      fetchConversations()
      // Mark all messages as read when inbox opens
      markAllMessagesAsRead()
    }
  }, [isOpen])

  useEffect(() => {
    if (selectedConversation) {
      // Clear messages when switching conversations
      setMessages([])
      // Fetch messages immediately
      fetchMessages(selectedConversation._id)
    } else {
      // Clear messages when no conversation is selected
      setMessages([])
    }
  }, [selectedConversation?._id])

  useEffect(() => {
    // Debounce scroll to avoid multiple reflows
    const timeoutId = setTimeout(() => {
      scrollToBottom()
    }, 0)
    return () => clearTimeout(timeoutId)
  }, [messages])

  const getOtherUser = (conversation) => {
    if (!conversation.participants || conversation.participants.length === 0) {
      // Fallback to otherUser if participants not populated
      return conversation.otherUser || null
    }
    const currentUserId = localStorage.getItem('sportify_user_id')
    // Handle both populated (object) and non-populated (ID) participants
    const otherUser = conversation.participants.find(
      p => {
        const pId = p?._id || p
        return String(pId) !== String(currentUserId)
      }
    )
    // Return found user, or fallback to otherUser field, or first participant
    return otherUser || conversation.otherUser || conversation.participants[0]
  }

  const fetchConversations = async () => {
    try {
      setLoading(true)
      const response = await apiService.getUserConversations()
      if (response.success && response.data) {
        const convs = response.data.conversations || []
        console.log('Fetched conversations:', convs)
        
        // Deduplicate conversations by other user ID
        const currentUserId = localStorage.getItem('sportify_user_id')
        const conversationMap = new Map()
        
        convs.forEach(conv => {
          const otherUser = getOtherUser(conv)
          const otherUserId = String(otherUser?._id || otherUser)
          
          if (!conversationMap.has(otherUserId)) {
            // First conversation with this user
            conversationMap.set(otherUserId, conv)
          } else {
            // If this conversation has a more recent message, use it instead
            const existing = conversationMap.get(otherUserId)
            const existingTime = existing.lastMessageAt ? new Date(existing.lastMessageAt) : new Date(0)
            const currentTime = conv.lastMessageAt ? new Date(conv.lastMessageAt) : new Date(0)
            
            if (currentTime > existingTime) {
              conversationMap.set(otherUserId, conv)
            }
          }
        })
        
        // Convert map to array and sort by name
        const uniqueConvs = Array.from(conversationMap.values())
        uniqueConvs.sort((a, b) => {
          const aName = getOtherUser(a)?.fullName || 'Unknown User'
          const bName = getOtherUser(b)?.fullName || 'Unknown User'
          return aName.localeCompare(bName)
        })
        
        setConversations(uniqueConvs)
        
        // If we have a selected conversation, update it
        if (selectedConversation) {
          const updated = uniqueConvs.find(c => c._id === selectedConversation._id)
          if (updated) {
            setSelectedConversation(updated)
          }
        }
      }
    } catch (error) {
      console.error('Failed to fetch conversations:', error)
      setConversations([])
    } finally {
      setLoading(false)
    }
  }

  const markAllMessagesAsRead = async () => {
    try {
      const response = await apiService.markAllMessagesAsRead()
      if (response.success) {
        // Refresh conversations to update unread counts
        fetchConversations()
      }
    } catch (error) {
      console.error('Failed to mark all messages as read:', error)
    }
  }

  const fetchMessages = async (conversationId) => {
    if (!conversationId) return
    
    try {
      setLoadingMessages(true)
      const response = await apiService.getConversationMessages(conversationId)
      
      // Handle both response structures: { success, data: { messages } } or { messages } directly
      let messagesArray = []
      if (response.success && response.data) {
        messagesArray = response.data.messages || []
      } else if (response.messages) {
        messagesArray = response.messages
      } else if (Array.isArray(response)) {
        messagesArray = response
      }
      
      setMessages(messagesArray)
    } catch (error) {
      console.error('Failed to fetch messages:', error)
      // Don't clear messages on error, keep existing ones
    } finally {
      setLoadingMessages(false)
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim() || sending || !selectedConversation) return

    try {
      setSending(true)
      const content = newMessage.trim()
      setNewMessage('')
      
      // Optimistically add message
      const tempMessage = {
        _id: `temp-${Date.now()}`,
        content,
        senderId: { _id: user?._id, fullName: user?.fullName },
        createdAt: new Date(),
        isRead: false
      }
      setMessages(prev => [...prev, tempMessage])

      const response = await apiService.sendMessage(selectedConversation._id, content)
      if (response.success && response.data) {
        // Replace temp message with real one
        const realMessage = response.data.message || response.data
        setMessages(prev => prev.map(msg => 
          msg._id === tempMessage._id ? realMessage : msg
        ))
        // Refresh conversations to update last message
        fetchConversations()
      } else {
        // Remove temp message on error
        setMessages(prev => prev.filter(msg => msg._id !== tempMessage._id))
        setNewMessage(content)
      }
    } catch (error) {
      console.error('Failed to send message:', error)
      setMessages(prev => prev.filter(msg => !msg._id.startsWith('temp-')))
      setNewMessage(newMessage)
    } finally {
      setSending(false)
    }
  }

  const scrollToBottom = () => {
    // Use requestAnimationFrame to avoid forced reflow
    requestAnimationFrame(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
      }
    })
  }

  const handleDeleteConversation = async (conversationId, e) => {
    e.stopPropagation() // Prevent selecting the conversation when clicking delete
    
    // Confirm deletion
    if (!window.confirm('Are you sure you want to delete this conversation? This action cannot be undone.')) {
      return
    }

    try {
      // Call delete API
      const response = await apiService.deleteConversation(conversationId)
      
      if (response.success) {
        // If deleted conversation was selected, clear selection
        if (selectedConversation?._id === conversationId) {
          setSelectedConversation(null)
          setMessages([])
        }
        
        // Refresh conversations list
        fetchConversations()
      } else {
        alert('Failed to delete conversation. Please try again.')
      }
    } catch (error) {
      console.error('Failed to delete conversation:', error)
      alert('Failed to delete conversation. Please try again.')
    }
  }

  const formatTime = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    const now = new Date()
    const diff = now - date
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString()
  }

  if (!isOpen) return null

  const otherUser = selectedConversation ? getOtherUser(selectedConversation) : null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-6xl h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <FaComment className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
            <h2 className="text-xl font-semibold text-gray-900">Messages</h2>
          </div>
          <button
            onClick={onClose}
            className="transition-colors"
            style={{ color: 'rgb(156, 163, 175)' }}
            onMouseEnter={(e) => e.currentTarget.style.color = 'rgb(75, 85, 99)'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'rgb(156, 163, 175)'}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Conversations List - Left Side */}
          <div className="w-1/3 border-r border-gray-200 flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <input
                type="text"
                placeholder="Search conversations..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent"
                style={{ '--tw-ring-color': 'rgba(34, 197, 94, 0.5)' }}
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = ''
                  e.currentTarget.style.borderColor = ''
                }}
              />
            </div>
            
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderBottomColor: 'rgb(34, 197, 94)' }}></div>
                </div>
              ) : conversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-4">
                  <MessageSquare className="w-12 h-12 text-gray-300 mb-4" />
                  <p className="text-gray-500 text-center">No conversations yet</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {conversations.map((conversation) => {
                    const other = getOtherUser(conversation)
                    const unreadCount = conversation.unreadCount || 0
                    const isSelected = selectedConversation?._id === conversation._id

                    return (
                      <div
                        key={conversation._id}
                        onClick={() => setSelectedConversation(conversation)}
                        className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors relative group ${
                          isSelected ? 'border-l-4' : ''
                        }`}
                        style={isSelected ? { backgroundColor: 'rgba(34, 197, 94, 0.1)', borderLeftColor: 'rgb(34, 197, 94)' } : {}}
                      >
                        <div className="flex items-start gap-3">
                          {/* Avatar */}
                          <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                            <span className="font-semibold" style={{ color: 'rgb(34, 197, 94)' }}>
                              {other?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                            </span>
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className={`font-semibold truncate ${isSelected ? '' : 'text-gray-900'}`} style={isSelected ? { color: 'rgb(34, 197, 94)' } : {}}>
                                    {other?.fullName || 'Unknown User'}
                                  </p>
                                  {other?.role && (
                                    <span className="px-1.5 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-700 capitalize flex-shrink-0">
                                      {other.role}
                                    </span>
                                  )}
                                </div>
                                {other?.email && (
                                  <p className="text-xs text-gray-500 truncate">
                                    {other.email}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                {conversation.lastMessageAt && (
                                  <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                                    {formatTime(conversation.lastMessageAt)}
                                  </span>
                                )}
                                {/* Delete Button - Visible on hover */}
                                <button
                                  onClick={(e) => handleDeleteConversation(conversation._id, e)}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded flex-shrink-0"
                                  style={{ 
                                    color: 'rgb(239, 68, 68)',
                                    backgroundColor: 'transparent'
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'
                                    e.currentTarget.style.opacity = '1'
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = 'transparent'
                                  }}
                                  title="Delete conversation"
                                  aria-label="Delete conversation"
                                >
                                  <FaTrash className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-2 mt-1">
                              <p className={`text-sm truncate ${unreadCount > 0 ? 'font-medium text-gray-900' : 'text-gray-600'}`}>
                                {conversation.lastMessage?.content || conversation.lastMessage || 'No messages yet'}
                              </p>
                              {unreadCount > 0 && (
                                <span className="text-white text-xs rounded-full h-5 w-5 flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                                  {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Chat Area - Right Side */}
          <div className="flex-1 flex flex-col">
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <div className="p-4 border-b border-gray-200 bg-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                      <span className="font-semibold" style={{ color: 'rgb(34, 197, 94)' }}>
                        {otherUser?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900">{otherUser?.fullName || 'Unknown User'}</h3>
                        {otherUser?.role && (
                          <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-700 capitalize">
                            {otherUser.role}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500">Active now</p>
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div 
                  ref={messagesContainerRef}
                  className="flex-1 overflow-y-auto p-4 bg-gray-50"
                >
                  {loadingMessages ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderBottomColor: 'rgb(34, 197, 94)' }}></div>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12">
                      <MessageSquare className="w-12 h-12 text-gray-300 mb-4" />
                      <p className="text-gray-500">No messages yet. Start the conversation!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((message) => {
                        // Get current user ID from multiple sources
                        const currentUserId = user?._id || user?.id || localStorage.getItem('sportify_user_id')
                        // Get sender ID from message (handle both populated and non-populated)
                        // senderId can be: ObjectId, string, or populated object with _id
                        const senderId = message.senderId?._id || message.senderId || message.sender?._id || message.sender
                        
                        // Normalize both IDs to strings for comparison
                        const normalizedSenderId = String(senderId || '')
                        const normalizedCurrentUserId = String(currentUserId || '')
                        
                        // Check if message is from current user
                        const isOwn = normalizedSenderId === normalizedCurrentUserId && normalizedSenderId !== ''
                        
                        // Debug logging (remove after testing)
                        if (messages.indexOf(message) < 3) {
                          console.log('Message ownership check:', {
                            messageId: message._id,
                            senderId: senderId,
                            senderIdType: typeof senderId,
                            currentUserId: currentUserId,
                            currentUserIdType: typeof currentUserId,
                            normalizedSenderId,
                            normalizedCurrentUserId,
                            isOwn,
                            senderName: message.senderId?.fullName || message.sender?.fullName || 'Unknown',
                            messageContent: message.content?.substring(0, 20)
                          })
                        }
                        
                        return (
                          <div
                            key={message._id}
                            className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-xs lg:max-w-md px-4 py-3 rounded-lg ${
                                isOwn
                                  ? 'text-white'
                                  : 'bg-white text-gray-900 border border-gray-200'
                              }`}
                              style={isOwn ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                            >
                              {!isOwn && (
                                <p className="text-xs font-medium mb-1 opacity-75">
                                  {message.senderId?.fullName || message.sender?.fullName || 'User'}
                                </p>
                              )}
                              <p className="text-sm whitespace-pre-wrap break-words">
                                {message.content}
                              </p>
                              <p className={`text-xs mt-1 ${
                                isOwn ? '' : 'text-gray-500'
                              }`} style={isOwn ? { color: 'rgba(255, 255, 255, 0.9)' } : {}}>
                                {new Date(message.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          </div>
                        )
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </div>

                {/* Message Input */}
                <div className="p-4 border-t border-gray-200 bg-white">
                  <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type your message..."
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent"
                      onFocus={(e) => {
                        e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                        e.currentTarget.style.borderColor = 'transparent'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.boxShadow = ''
                        e.currentTarget.style.borderColor = ''
                      }}
                      disabled={sending}
                    />
                    <button
                      type="submit"
                      disabled={!newMessage.trim() || sending}
                      className="text-white px-6 py-3 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                      onMouseEnter={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.backgroundColor = 'rgb(22, 163, 74)' }}
                      onMouseLeave={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)' }}
                    >
                      <Send className="w-5 h-5" />
                      {sending ? 'Sending...' : 'Send'}
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center bg-gray-50">
                <div className="text-center">
                  <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 text-lg">Select a conversation to start messaging</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default MessageInbox

