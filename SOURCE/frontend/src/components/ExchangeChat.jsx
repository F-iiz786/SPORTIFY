import { useState, useEffect, useRef } from 'react'
import { Send, MessageSquare, ArrowLeft } from 'lucide-react'
import apiService from '../services/api'
import { useAuth } from '../context/AuthContext'

const ExchangeChat = ({
  conversationId,
  otherUserId,
  otherUserName,
  offerId,
  productId,
  productName,
  onBack
}) => {
  const { user } = useAuth()
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [conversation, setConversation] = useState(null)
  const [error, setError] = useState(null)
  const messagesEndRef = useRef(null)
  const messagesContainerRef = useRef(null)
  const intervalRef = useRef(null)
  const prevMessagesLengthRef = useRef(0)

  useEffect(() => {
    let mounted = true
    let timeoutId = null
    
    const initializeChat = async () => {
      try {
        setLoading(true)
        setError(null)
        
        // Set a timeout to prevent indefinite loading
        timeoutId = setTimeout(() => {
          if (mounted) {
            setError('Loading is taking longer than expected. Please try again.')
            setLoading(false)
          }
        }, 10000) // 10 second timeout
        
        if (conversationId) {
          // We have a conversation ID, fetch messages directly
          await fetchMessages(conversationId)
          if (mounted) {
            clearTimeout(timeoutId)
          }
        } else if (otherUserId && (offerId || productId)) {
          // Create or get conversation first
          const response = await apiService.getOrCreateConversation(
            otherUserId,
            offerId ? 'exchange-offer' : 'product',
            offerId || productId
          )
          
          if (mounted && response.success && response.data) {
            clearTimeout(timeoutId)
            const conv = response.data.conversation
            setConversation(conv)
            await fetchMessages(conv._id)
          } else if (mounted) {
            clearTimeout(timeoutId)
            setError('Failed to create conversation')
            setLoading(false)
          }
        } else {
          clearTimeout(timeoutId)
          setError('Missing required information to start chat')
          setLoading(false)
        }
      } catch (err) {
        console.error('Failed to initialize chat:', err)
        if (mounted) {
          clearTimeout(timeoutId)
          setError(err.message || 'Failed to load chat')
          setLoading(false)
        }
      }
    }

    initializeChat()

    // Cleanup function
    return () => {
      mounted = false
      if (timeoutId) {
        clearTimeout(timeoutId)
      }
    }
  }, [conversationId, otherUserId, offerId])

  useEffect(() => {
    // Only scroll if new messages were added (not on every update from polling)
    // Use requestAnimationFrame to avoid forced reflow
    if (messages.length > prevMessagesLengthRef.current) {
      requestAnimationFrame(() => {
        scrollToBottom()
      })
      prevMessagesLengthRef.current = messages.length
    } else if (prevMessagesLengthRef.current === 0 && messages.length > 0) {
      // Initial load - scroll to bottom
      requestAnimationFrame(() => {
        scrollToBottom()
      })
      prevMessagesLengthRef.current = messages.length
    }
  }, [messages])

  const fetchMessages = async (convId = conversationId) => {
    if (!convId) return
    
    try {
      const response = await apiService.getConversationMessages(convId)
      if (response.success && response.data) {
        const newMessages = response.data.messages || []
        // Only update if messages actually changed to prevent unnecessary re-renders
        setMessages(prev => {
          if (prev.length !== newMessages.length) {
            return newMessages
          }
          // Check if content changed
          const prevIds = prev.map(m => m._id || m._id).join(',')
          const newIds = newMessages.map(m => m._id || m._id).join(',')
          if (prevIds !== newIds) {
            return newMessages
          }
          return prev
        })
        setError(null)
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error)
      // Don't set error on polling failures, only on initial load
      if (loading) {
        setError('Failed to load messages')
        setLoading(false)
      }
    } finally {
      if (loading) {
        setLoading(false)
      }
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim() || sending) return

    const convId = conversation?._id || conversationId
    if (!convId) {
      setError('Conversation not available. Please try again.')
      return
    }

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

      const response = await apiService.sendMessage(convId, content)
      if (response.success && response.data) {
        // Replace temp message with real one
        setMessages(prev => prev.map(msg => 
          msg._id === tempMessage._id ? response.data.message : msg
        ))
      } else {
        // Remove temp message on error
        setMessages(prev => prev.filter(msg => msg._id !== tempMessage._id))
        setNewMessage(content)
      }
    } catch (error) {
      console.error('Failed to send message:', error)
      // Remove temp message on error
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

  if (loading && !conversation && !conversationId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sportify-green mx-auto mb-4"></div>
          <p className="text-gray-600">Loading chat...</p>
        </div>
      </div>
    )
  }

  if (error && !conversation && !conversationId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <MessageSquare className="w-6 h-6 text-red-600" />
          </div>
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={onBack}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-4 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <button
            aria-label="Back"
            onClick={() => {
              if (window.history.length > 1) {
                window.history.back()
              } else if (onBack) {
                onBack()
              }
            }}
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-100 transition-colors"
            style={{ color: 'rgb(34, 197, 94)' }}
            title="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div 
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            <MessageSquare className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-gray-900">{otherUserName || 'Chat'}</h2>
              {conversation?.participants && (() => {
                const otherUser = conversation.participants.find(p => {
                  const pId = p._id || p
                  const currentUserId = user?._id || user?.id || localStorage.getItem('sportify_user_id')
                  return String(pId) !== String(currentUserId)
                })
                const role = otherUser?.role
                if (role) {
                  return (
                    <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-700 capitalize">
                      {role}
                    </span>
                  )
                }
                return null
              })()}
            </div>
            {productName ? (
              <p className="text-xs text-gray-500">About: <span className="font-medium" style={{ color: 'rgb(34, 197, 94)' }}>{productName}</span></p>
            ) : (
              <p className="text-xs text-gray-500">Exchange conversation</p>
            )}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div 
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto px-4 py-6"
      >
        <div className="max-w-4xl mx-auto space-y-4">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No messages yet. Start the conversation!</p>
            </div>
          ) : (
            messages.map((message) => {
              // Get current user ID from multiple sources
              const currentUserId = user?._id || user?.id || localStorage.getItem('sportify_user_id')
              // Get sender ID from message (handle both populated and non-populated)
              const senderId = message.senderId?._id || message.senderId || message.sender?._id || message.sender
              
              // Normalize both IDs to strings for comparison
              const normalizedSenderId = String(senderId || '')
              const normalizedCurrentUserId = String(currentUserId || '')
              
              // Check if message is from current user
              const isOwn = normalizedSenderId === normalizedCurrentUserId && normalizedSenderId !== ''
              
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
                        {message.senderId?.fullName || 'User'}
                      </p>
                    )}
                    <p className="text-sm whitespace-pre-wrap break-words">
                      {message.content}
                    </p>
                    <p className={`text-xs mt-1 ${
                      isOwn ? 'text-white opacity-75' : 'text-gray-500'
                    }`}>
                      {new Date(message.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Message Input */}
      <div className="bg-white border-t border-gray-200 px-4 py-4 sticky bottom-0">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSendMessage} className="flex items-center gap-3">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 px-4 py-3 border rounded-lg focus:outline-none transition-colors"
              style={{
                borderColor: 'rgb(34, 197, 94)'
              }}
              onFocus={(e) => {
                e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                e.currentTarget.style.borderColor = 'transparent'
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none'
                e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
              }}
              disabled={sending}
            />
            <button
              type="submit"
              disabled={!newMessage.trim() || sending}
              className="text-white px-6 py-3 rounded-lg font-medium transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              onMouseEnter={(e) => {
                if (!e.currentTarget.disabled) {
                  e.currentTarget.style.opacity = '0.9'
                }
              }}
              onMouseLeave={(e) => {
                if (!e.currentTarget.disabled) {
                  e.currentTarget.style.opacity = '1'
                }
              }}
            >
              <Send className="w-5 h-5" />
              {sending ? 'Sending...' : 'Send'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default ExchangeChat


