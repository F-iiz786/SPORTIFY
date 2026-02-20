import { useEffect, useState, useRef, useCallback } from 'react'
import { 
  FaArrowLeft, 
  FaCircle, 
  FaPaperclip, 
  FaPaperPlane,
  FaDownload,
  FaHeadset,
  FaUser,
  FaSpinner,
  FaCheckCircle,
  FaClock,
  FaExclamationCircle,
  FaRedo
} from 'react-icons/fa'
import apiService from '../services/api'

const ChatSupportPage = ({ onNavigateBack, onNavigateToHome }) => {
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [conversation, setConversation] = useState(null)
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('General Support')
  const [onlineStatus, setOnlineStatus] = useState(true)
  const [backendError, setBackendError] = useState(false)
  const messagesEndRef = useRef(null)
  const chatContainerRef = useRef(null)

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Fetch conversation and messages
  const fetchConversation = useCallback(async () => {
    try {
      const userId = localStorage.getItem('sportify_user_id')
      if (!userId) {
        console.error('User ID not found')
        setLoading(false)
        return
      }

      // Try to get existing conversations
      const convsResp = await apiService.getUserConversations()
      const convs = convsResp?.data?.conversations || convsResp?.conversations || []
      
      // Find support conversation - could be relatedEntityType 'support' or check for support-related conversations
      let supportConv = convs.find(c => 
        c.relatedEntityType === 'support' || 
        (c.relatedEntityType && c.relatedEntityType.toLowerCase().includes('support'))
      )
      
      if (supportConv) {
        setConversation(supportConv)
        
        // Fetch messages for this conversation
        try {
          const msgsResp = await apiService.getConversationMessages(supportConv._id)
          const msgs = msgsResp?.data?.messages || msgsResp?.messages || []
          
          setMessages(msgs.map(m => {
            const senderId = String(m.senderId?._id || m.senderId || m.sender?._id || m.sender || '')
            const isUser = senderId === String(userId)
            
            return {
              id: m._id || m.id || `msg-${Date.now()}-${Math.random()}`,
              sender: isUser ? 'user' : 'support',
              text: m.content || m.text || m.message || '',
              timestamp: m.createdAt ? new Date(m.createdAt).toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit',
                hour12: true,
                month: 'short',
                day: 'numeric'
              }) : new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
              createdAt: m.createdAt || m.created_at || new Date().toISOString(),
              status: isUser ? (m.status || 'sent') : null
            }
          }))
        } catch (msgError) {
          console.error('Error fetching messages:', msgError)
          setMessages([])
        }
      } else {
        // No support conversation found - will be created when user sends first message
        setMessages([])
        setConversation(null)
      }
    } catch (error) {
      console.error('Error fetching conversation:', error)
      
      // Check if it's a network/connection error
      if (error?.message?.includes('Network') || error?.message?.includes('ERR_CONNECTION_REFUSED') || error?.code === 'ECONNREFUSED') {
        setBackendError(true)
      }
      
      setMessages([])
      setConversation(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchConversation()
  }, [fetchConversation, category]) // Re-fetch when category changes

  // Refresh messages periodically (every 3 seconds) when conversation exists to catch AI auto-replies
  useEffect(() => {
    if (!conversation?._id) return
    
    const interval = setInterval(() => {
      // Only refresh messages, not the whole conversation
      const refreshMessages = async () => {
        try {
          const msgsResp = await apiService.getConversationMessages(conversation._id)
          const msgs = msgsResp?.data?.messages || msgsResp?.messages || []
          const userId = localStorage.getItem('sportify_user_id')
          
          // Always update to ensure we have the latest messages (including AI responses)
          setMessages(prev => {
            const newMsgs = msgs.map(m => {
              const senderId = String(m.senderId?._id || m.senderId || m.sender?._id || m.sender || '')
              const isUser = senderId === String(userId)
              
              return {
                id: m._id || m.id || `msg-${Date.now()}-${Math.random()}`,
                sender: isUser ? 'user' : 'support',
                text: m.content || m.text || m.message || '',
                timestamp: m.createdAt ? new Date(m.createdAt).toLocaleTimeString('en-US', { 
                  hour: '2-digit', 
                  minute: '2-digit',
                  hour12: true,
                  month: 'short',
                  day: 'numeric'
                }) : new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
                createdAt: m.createdAt || m.created_at || new Date().toISOString(),
                status: isUser ? (m.status || 'sent') : null
              }
            })
            
            // Only update if messages actually changed (to avoid unnecessary re-renders)
            const prevIds = prev.map(m => m.id).join(',')
            const newIds = newMsgs.map(m => m.id).join(',')
            if (prevIds !== newIds) {
              return newMsgs
            }
            return prev
          })
        } catch (error) {
          console.error('Error refreshing messages:', error)
        }
      }
      refreshMessages()
    }, 3000) // Check every 3 seconds for AI responses
    
    return () => clearInterval(interval)
  }, [conversation?._id])

  const handleSendMessage = async (e) => {
    e.preventDefault()
    const content = message.trim()
    if (!content || content.length > 1000 || sending) return
    
    const tempId = `temp-${Date.now()}`
    const tempMessage = {
      id: tempId,
      sender: 'user',
      text: content,
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
      createdAt: new Date().toISOString(),
      status: 'sending'
    }
    
    // Optimistically add message to UI
    setMessages(prev => [...prev, tempMessage])
    setMessage('')
    setSending(true)
    
    try {
      let conv = conversation
      
      // If no conversation exists, try to find or create one
      if (!conv) {
        try {
          // First, try to find existing support conversation
          const convsResp = await apiService.getUserConversations()
          const convs = convsResp?.data?.conversations || convsResp?.conversations || []
          conv = convs.find(c => 
            c.relatedEntityType === 'support' || 
            (c.relatedEntityType && c.relatedEntityType.toLowerCase().includes('support'))
          )
          
          // If still no conversation, create a new support conversation
          // Backend will handle finding/using an admin user as support agent
          // For support conversations, relatedEntityId should be null (not the category string)
          if (!conv) {
            try {
              const created = await apiService.getOrCreateConversation(
                null, // otherUserId - null for support, backend will find admin
                'support', 
                null  // relatedEntityId - null for support conversations, category is just metadata
              )
              conv = created?.data?.conversation || created?.conversation || null
              
              if (conv) {
                setConversation(conv)
              }
            } catch (createError) {
              console.error('Error creating support conversation:', createError)
              // If creation fails, show error but don't block
            }
          }
        } catch (fetchError) {
          console.error('Error fetching conversations:', fetchError)
        }
      }
      
      // If we have a conversation, send the message
      if (conv && conv._id) {
        try {
          const resp = await apiService.sendMessage(conv._id, content)
          const msg = resp?.data?.message || resp?.message
          
          if (msg) {
            // Replace temp message with real message
            const userId = localStorage.getItem('sportify_user_id')
            const senderId = String(msg.senderId?._id || msg.senderId || msg.sender?._id || msg.sender || '')
            const isUser = senderId === String(userId)
            
            setMessages(prev => prev.map(m => 
              m.id === tempId 
                ? {
                    id: msg._id || msg.id || tempId,
                    sender: isUser ? 'user' : 'support',
                    text: msg.content || msg.text || content,
                    timestamp: new Date(msg.createdAt || msg.created_at || Date.now()).toLocaleTimeString('en-US', { 
                      hour: '2-digit', 
                      minute: '2-digit',
                      hour12: true,
                      month: 'short',
                      day: 'numeric'
                    }),
                    createdAt: msg.createdAt || msg.created_at || new Date().toISOString(),
                    status: isUser ? 'sent' : null
                  }
                : m
            ))
            
            // Refresh messages multiple times to catch AI auto-responses
            // AI responses are generated asynchronously, so we check multiple times
            const checkForAIResponse = (attempt = 1) => {
              if (conv && conv._id && attempt <= 5) {
                setTimeout(() => {
                  apiService.getConversationMessages(conv._id).then(msgsResp => {
                    const msgs = msgsResp?.data?.messages || msgsResp?.messages || []
                    const userId = localStorage.getItem('sportify_user_id')
                    
                    setMessages(msgs.map(m => {
                      const senderId = String(m.senderId?._id || m.senderId || m.sender?._id || m.sender || '')
                      const isUser = senderId === String(userId)
                      
                      return {
                        id: m._id || m.id || `msg-${Date.now()}-${Math.random()}`,
                        sender: isUser ? 'user' : 'support',
                        text: m.content || m.text || m.message || '',
                        timestamp: m.createdAt ? new Date(m.createdAt).toLocaleTimeString('en-US', { 
                          hour: '2-digit', 
                          minute: '2-digit',
                          hour12: true,
                          month: 'short',
                          day: 'numeric'
                        }) : new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
                        createdAt: m.createdAt || m.created_at || new Date().toISOString(),
                        status: isUser ? (m.status || 'sent') : null
                      }
                    }))
                    
                    // Continue checking for AI response (up to 5 attempts over ~8 seconds)
                    if (attempt < 5) {
                      checkForAIResponse(attempt + 1)
                    }
                  }).catch(err => console.error('Error refreshing messages:', err))
                }, attempt === 1 ? 1500 : 2000) // First check after 1.5s, then every 2s
              }
            }
            
            // Start checking for AI response
            checkForAIResponse()
          } else {
            // Update temp message status to sent
            setMessages(prev => prev.map(m => 
              m.id === tempId ? { ...m, status: 'sent' } : m
            ))
          }
        } catch (sendError) {
          console.error('Error sending message:', sendError)
          // Remove temp message on error
          setMessages(prev => prev.filter(m => m.id !== tempId))
          setMessage(content) // Restore message
          alert('Failed to send message. Please try again.')
        }
      } else {
        // No conversation available - show error
        setMessages(prev => prev.filter(m => m.id !== tempId))
        setMessage(content) // Restore message
        alert('Unable to create support conversation. Please refresh and try again.')
      }
    } catch (error) {
      console.error('Error in handleSendMessage:', error)
      
      // Check if it's a network/connection error
      if (error?.message?.includes('Network') || error?.message?.includes('ERR_CONNECTION_REFUSED') || error?.code === 'ECONNREFUSED') {
        setBackendError(true)
        alert('Cannot connect to the server. Please ensure the backend server is running on http://localhost:3000')
      } else {
        alert('An error occurred. Please try again.')
      }
      
      // Remove temp message on error
      setMessages(prev => prev.filter(m => m.id !== tempId))
      setMessage(content) // Restore message
    } finally {
      setSending(false)
    }
  }

  const handleSaveTranscript = () => {
    if (messages.length === 0) {
      alert('No messages to save')
      return
    }
    
    try {
      // Create a text transcript
      const transcript = [
        `SPORTIFY Chat Support Transcript`,
        `Generated: ${new Date().toLocaleString('en-US')}`,
        `Chat ID: ${conversation?._id || 'N/A'}`,
        `Category: ${category}`,
        ``,
        `Messages:`,
        ``
      ].join('\n') + messages.map(msg => {
        const sender = msg.sender === 'user' ? 'You' : 'Support Team'
        const date = new Date(msg.createdAt).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        })
        return `[${date}] ${sender}: ${msg.text}`
      }).join('\n\n')
      
      // Create blob and download
      const blob = new Blob([transcript], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const timestamp = new Date().toISOString().split('T')[0]
      a.download = `support-chat-${conversation?._id ? String(conversation._id).substring(0, 8) : timestamp}.txt`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error saving transcript:', error)
      alert('Failed to save transcript. Please try again.')
    }
  }

  const suggestedArticles = [
    { title: 'How to track your order', message: 'How do I track my order?' },
    { title: 'Return and refund policy', message: 'What is your return and refund policy?' },
    { title: 'Payment methods accepted', message: 'What payment methods do you accept?' },
    { title: 'Shipping information', message: 'What are your shipping options and rates?' },
    { title: 'Account settings guide', message: 'How do I update my account settings?' }
  ]

  const handleArticleClick = async (article) => {
    if (article.message) {
      // Set the message and auto-send after a brief delay
      setMessage(article.message)
      
      // Wait for state to update, then send
      setTimeout(async () => {
        const content = article.message.trim()
        if (!content || content.length > 1000 || sending) return
        
        const tempId = `temp-${Date.now()}`
        const tempMessage = {
          id: tempId,
          sender: 'user',
          text: content,
          timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
          createdAt: new Date().toISOString(),
          status: 'sending'
        }
        
        setMessages(prev => [...prev, tempMessage])
        setMessage('')
        setSending(true)
        
        try {
          let conv = conversation
          
          if (!conv) {
            try {
              const convsResp = await apiService.getUserConversations()
              const convs = convsResp?.data?.conversations || convsResp?.conversations || []
              conv = convs.find(c => 
                c.relatedEntityType === 'support' || 
                (c.relatedEntityType && c.relatedEntityType.toLowerCase().includes('support'))
              )
              
              if (!conv) {
                const created = await apiService.getOrCreateConversation(
                  null, // otherUserId - null for support, backend will find admin
                  'support', 
                  null  // relatedEntityId - null for support conversations
                )
                conv = created?.data?.conversation || created?.conversation || null
                if (conv) setConversation(conv)
              }
            } catch (err) {
              console.error('Error in article click:', err)
            }
          }
          
          if (conv && conv._id) {
            const resp = await apiService.sendMessage(conv._id, content)
            const msg = resp?.data?.message || resp?.message
            
            if (msg) {
              const userId = localStorage.getItem('sportify_user_id')
              const senderId = String(msg.senderId?._id || msg.senderId || msg.sender?._id || msg.sender || '')
              const isUser = senderId === String(userId)
              
              setMessages(prev => prev.map(m => 
                m.id === tempId 
                  ? {
                      id: msg._id || msg.id || tempId,
                      sender: isUser ? 'user' : 'support',
                      text: msg.content || msg.text || content,
                      timestamp: new Date(msg.createdAt || msg.created_at || Date.now()).toLocaleTimeString('en-US', { 
                        hour: '2-digit', 
                        minute: '2-digit',
                        hour12: true,
                        month: 'short',
                        day: 'numeric'
                      }),
                      createdAt: msg.createdAt || msg.created_at || new Date().toISOString(),
                      status: isUser ? 'sent' : null
                    }
                  : m
              ))
              
              // Refresh messages after delay
              setTimeout(() => {
                if (conv && conv._id) {
                  apiService.getConversationMessages(conv._id).then(msgsResp => {
                    const msgs = msgsResp?.data?.messages || msgsResp?.messages || []
                    const userId = localStorage.getItem('sportify_user_id')
                    
                    setMessages(msgs.map(m => {
                      const senderId = String(m.senderId?._id || m.senderId || m.sender?._id || m.sender || '')
                      const isUser = senderId === String(userId)
                      
                      return {
                        id: m._id || m.id || `msg-${Date.now()}-${Math.random()}`,
                        sender: isUser ? 'user' : 'support',
                        text: m.content || m.text || m.message || '',
                        timestamp: m.createdAt ? new Date(m.createdAt).toLocaleTimeString('en-US', { 
                          hour: '2-digit', 
                          minute: '2-digit',
                          hour12: true,
                          month: 'short',
                          day: 'numeric'
                        }) : new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
                        createdAt: m.createdAt || m.created_at || new Date().toISOString(),
                        status: isUser ? (m.status || 'sent') : null
                      }
                    }))
                  }).catch(err => console.error('Error refreshing messages:', err))
                }
              }, 1000)
            } else {
              setMessages(prev => prev.map(m => 
                m.id === tempId ? { ...m, status: 'sent' } : m
              ))
            }
          } else {
            setMessages(prev => prev.filter(m => m.id !== tempId))
            alert('Unable to send message. Please try again.')
          }
        } catch (error) {
          console.error('Error sending article message:', error)
          setMessages(prev => prev.filter(m => m.id !== tempId))
        } finally {
          setSending(false)
        }
      }, 100)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="w-12 h-12 animate-spin mx-auto mb-4" style={{ color: 'rgb(34, 197, 94)' }} />
          <p className="text-gray-600">Loading chat...</p>
        </div>
      </div>
    )
  }

  // Show backend error state
  if (backendError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)' }}>
            <FaExclamationCircle className="w-8 h-8" style={{ color: 'rgb(239, 68, 68)' }} />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Backend Server Not Running</h2>
          <p className="text-gray-600 mb-6">
            The chat support feature requires the backend server to be running on <code className="bg-gray-100 px-2 py-1 rounded">http://localhost:3000</code>
          </p>
          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
            <h3 className="font-semibold text-gray-800 mb-2">To start the backend server:</h3>
            <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
              <li>Open a terminal</li>
              <li>Navigate to the backend directory: <code className="bg-white px-1 rounded">cd backend</code></li>
              <li>Install dependencies (if needed): <code className="bg-white px-1 rounded">npm install</code></li>
              <li>Start the server: <code className="bg-white px-1 rounded">npm run dev</code></li>
            </ol>
          </div>
          <button
            onClick={() => {
              setBackendError(false)
              fetchConversation()
            }}
            className="px-6 py-3 text-white rounded-lg hover:opacity-90 transition-opacity font-medium"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            <FaRedo className="inline mr-2" />
            Retry Connection
          </button>
          <button
            onClick={onNavigateBack || onNavigateToHome}
            className="mt-4 px-6 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateBack) {
                    onNavigateBack()
                  } else if (onNavigateToHome) {
                    onNavigateToHome()
                  }
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Go back"
              >
                <FaArrowLeft 
                  className="w-5 h-5"
                  style={{ color: 'rgb(34, 197, 94)' }}
                />
              </button>
              <div className="flex items-center gap-3">
                <FaHeadset 
                  className="w-6 h-6"
                  style={{ color: 'rgb(34, 197, 94)' }}
                />
                <h2 className="text-xl font-bold text-gray-800">Chat Support</h2>
              </div>
              <div className="flex items-center gap-2 ml-2">
                <FaCircle 
                  className={`w-2 h-2 ${onlineStatus ? 'text-green-500' : 'text-gray-400'}`}
                />
              <span className="text-sm text-gray-500">
                {onlineStatus ? 'Online' : 'Offline'} - {conversation ? 'Support Team' : 'Bot Assistant'}
              </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Category:</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="text-sm border-none bg-transparent cursor-pointer font-medium focus:outline-none hover:opacity-80 transition-opacity"
              style={{ color: 'rgb(34, 197, 94)' }}
            >
              <option>General Support</option>
              <option>Order Issues</option>
              <option>Payment Issues</option>
              <option>Technical Issues</option>
              <option>Returns & Refunds</option>
            </select>
          </div>
        </div>

        {/* Chat Messages */}
        <div 
          ref={chatContainerRef}
          className="flex-1 overflow-y-auto px-6 py-6 space-y-4 bg-gray-50"
        >
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <FaHeadset className="w-16 h-16 text-gray-300 mb-4" />
              <h3 className="text-lg font-semibold text-gray-700 mb-2">No messages yet</h3>
              <p className="text-sm text-gray-500 max-w-md">
                Start a conversation with our support team. We're here to help!
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${
                  msg.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.sender === 'support' && (
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-md"
                    style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                  >
                    <FaHeadset className="w-5 h-5 text-white" />
                  </div>
                )}
                <div className="flex flex-col gap-1 max-w-md">
                  <div
                    className={`rounded-lg px-4 py-3 shadow-sm ${
                      msg.sender === 'user'
                        ? 'rounded-br-none'
                        : 'rounded-bl-none'
                    }`}
                    style={{
                      backgroundColor: msg.sender === 'user' 
                        ? 'rgb(34, 197, 94)' 
                        : 'white',
                      color: msg.sender === 'user' ? 'white' : 'rgb(17, 24, 39)',
                      border: msg.sender === 'support' ? '1px solid rgb(229, 231, 235)' : 'none'
                    }}
                  >
                    {msg.sender === 'user' && (
                      <div className="flex items-center gap-2 mb-1">
                        <FaUser className="w-4 h-4 text-white opacity-80" />
                        <span className="text-xs font-semibold opacity-90">You</span>
                      </div>
                    )}
                    {msg.sender === 'support' && (
                      <div className="flex items-center gap-2 mb-1">
                        <FaHeadset className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                        <span className="text-xs font-semibold text-gray-700">Support Team</span>
                      </div>
                    )}
                    <p className="text-sm whitespace-pre-wrap break-words">{msg.text}</p>
                  </div>
                  <div className={`flex items-center gap-2 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} px-2`}>
                    {msg.timestamp && (
                      <span className="text-xs text-gray-500">{msg.timestamp}</span>
                    )}
                    {msg.sender === 'user' && msg.status && (
                      <span className="text-xs">
                        {msg.status === 'sending' && <FaClock className="text-gray-400" />}
                        {msg.status === 'sent' && <FaCheckCircle className="text-gray-400" />}
                        {msg.status === 'delivered' && <FaCheckCircle className="text-blue-500" />}
                        {msg.status === 'read' && <FaCheckCircle className="text-green-500" />}
                      </span>
                    )}
                  </div>
                </div>
                {msg.sender === 'user' && (
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-md"
                    style={{ backgroundColor: 'rgb(156, 163, 175)' }}
                  >
                    <FaUser className="w-5 h-5 text-white" />
                  </div>
                )}
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="bg-white border-t border-gray-200 px-6 py-4 shadow-md">
          <form onSubmit={handleSendMessage} className="space-y-3">
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your message here..."
                maxLength={1000}
                className="flex-1 px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
                style={{ 
                  borderColor: 'rgb(34, 197, 94)',
                  '--tw-ring-color': 'rgb(34, 197, 94)'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = 'none'
                  e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                }}
              />
              <button
                type="button"
                className="p-3 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Attach file"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaPaperclip className="w-5 h-5" />
              </button>
              <button
                type="submit"
                disabled={!message.trim() || message.length > 1000 || sending}
                className="p-3 text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                aria-label="Send message"
              >
                {sending ? (
                  <FaSpinner className="w-5 h-5 animate-spin" />
                ) : (
                  <FaPaperPlane className="w-5 h-5" />
                )}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handleSaveTranscript}
                className="flex items-center gap-2 text-sm hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaDownload className="w-4 h-4" />
                Save Transcript
              </button>
              <span 
                className={`text-xs ${
                  message.length > 900 ? 'text-red-500' : 'text-gray-500'
                }`}
              >
                {message.length}/1000 characters
              </span>
            </div>
          </form>
        </div>
      </div>

      {/* Right Sidebar */}
      <div className="hidden lg:block w-80 bg-white border-l border-gray-200 p-6 space-y-6 overflow-y-auto">
        {/* Suggested Help Articles */}
        <div>
          <h3 className="text-lg font-bold text-gray-800 mb-4">
            Suggested Help Articles
          </h3>
          <div className="space-y-2">
            {suggestedArticles.length > 0 ? (
              suggestedArticles.map((article, index) => (
                <button
                  key={index}
                  onClick={() => handleArticleClick(article)}
                  className="w-full flex items-center gap-3 p-3 text-left hover:bg-gray-50 rounded-lg transition-colors border border-gray-200 hover:border-gray-300 hover:shadow-sm"
                >
                  <div 
                    className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}
                  >
                    <FaHeadset 
                      className="w-4 h-4"
                      style={{ color: 'rgb(34, 197, 94)' }}
                    />
                  </div>
                  <span className="text-sm text-gray-700 font-medium">{article.title || article}</span>
                </button>
              ))
            ) : (
              <p className="text-sm text-gray-500">No articles available</p>
            )}
          </div>
        </div>

        {/* Chat Information */}
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <FaHeadset className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
            Chat Information
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Chat ID:</span>
              <span className="font-semibold text-gray-800 font-mono">
                {conversation?._id 
                  ? `#${String(conversation._id).substring(0, 8).toUpperCase()}`
                  : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Started:</span>
              <span className="font-semibold text-gray-800">
                {conversation?.createdAt 
                  ? new Date(conversation.createdAt).toLocaleString('en-US', { 
                      hour: '2-digit', 
                      minute: '2-digit',
                      hour12: true,
                      month: 'short',
                      day: 'numeric'
                    })
                  : conversation 
                    ? 'Just now'
                    : 'Not started'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Category:</span>
              <span 
                className="font-semibold"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                {category}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Messages:</span>
              <span className="font-semibold text-gray-800">{messages.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Status:</span>
              <span className={`font-semibold ${onlineStatus ? 'text-green-600' : 'text-gray-600'}`}>
                {onlineStatus ? 'Active' : 'Offline'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ChatSupportPage
