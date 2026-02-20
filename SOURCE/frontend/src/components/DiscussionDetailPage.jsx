import { useState, useEffect, useRef } from 'react'
import { 
  Eye, MessageCircle, Heart, Share2, Flag,
  Clock, TrendingUp, Award, Hash, Send, ThumbsUp, Reply, Trash2
} from 'lucide-react'
import { FaUser, FaArrowLeft } from 'react-icons/fa'
import { useAuth } from '../context/AuthContext'
import apiService from '../services/api'
import appLogo from '../../assets/app-logo.png'

const DiscussionDetailPage = ({ discussionId, onNavigateBack, onNavigateToAccountSettings, onLogout, onNavigateToDiscussionDetail }) => {
  const { user } = useAuth()
  const [discussion, setDiscussion] = useState(null)
  const [replies, setReplies] = useState([])
  const [replyText, setReplyText] = useState('')
  const [loading, setLoading] = useState(true)
  const [repliesLoading, setRepliesLoading] = useState(false)
  const [isUpvoted, setIsUpvoted] = useState(false)
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const [topContributors, setTopContributors] = useState([])
  const [upvotedReplies, setUpvotedReplies] = useState(new Set())
  const replyTextareaRef = useRef(null)

  // Fetch discussion post
  useEffect(() => {
    const fetchDiscussion = async () => {
      if (!discussionId) {
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        const response = await apiService.getCommunityPost(discussionId)
        
        if (response.data && response.data.post) {
          const post = response.data.post
          const currentUserId = user?._id || user?.id
          
          // Check if user has upvoted
          const upvoted = post.upvotedBy && Array.isArray(post.upvotedBy)
            ? post.upvotedBy.some(id => String(id) === String(currentUserId))
            : false
          
          setIsUpvoted(upvoted)
          
          // Transform to frontend format
          const transformedDiscussion = {
            id: post._id || post.id,
            title: post.title,
            content: post.content,
            author: {
              name: post.authorId?.fullName || post.authorId?.email || 'User',
              role: post.authorId?.role || 'customer',
              avatar: null,
              joinedDate: post.authorId?.createdAt || new Date().toISOString()
            },
            category: post.categoryId?.name || null,
            categoryId: post.categoryId?._id || post.categoryId || null,
            categoryName: post.categoryId?.name || null,
            tags: post.tags || [],
            views: post.views || 0,
            replies: post.replies || 0,
            upvotes: post.upvotes || 0,
            createdAt: post.createdAt,
            images: post.images || []
          }
          
          setDiscussion(transformedDiscussion)
        }
      } catch (error) {
        console.error('Error fetching discussion:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchDiscussion()
  }, [discussionId, user])

  // Fetch replies
  useEffect(() => {
    const fetchReplies = async () => {
      if (!discussionId) return

      try {
        setRepliesLoading(true)
        const response = await apiService.getCommunityReplies(discussionId)
        
        if (response.data && response.data.replies) {
          const currentUserId = user?._id || user?.id
          
          const transformedReplies = response.data.replies.map(reply => {
            const isUpvoted = reply.upvotedBy && Array.isArray(reply.upvotedBy)
              ? reply.upvotedBy.some(id => String(id) === String(currentUserId))
              : false
            
            return {
              id: reply._id || reply.id,
              author: {
                name: reply.authorId?.fullName || reply.authorId?.email || 'User',
                role: reply.authorId?.role || 'customer',
                avatar: null,
                id: reply.authorId?._id || reply.authorId?.id
              },
              content: reply.content,
              upvotes: reply.upvotes || 0,
              createdAt: reply.createdAt,
              isUpvoted: isUpvoted
            }
          })
          
          setReplies(transformedReplies)
          
          // Update upvotedReplies set
          const upvotedSet = new Set()
          transformedReplies.forEach(reply => {
            if (reply.isUpvoted) {
              upvotedSet.add(reply.id)
            }
          })
          setUpvotedReplies(upvotedSet)
        }
      } catch (error) {
        console.error('Error fetching replies:', error)
      } finally {
        setRepliesLoading(false)
      }
    }

    if (discussionId) {
      fetchReplies()
    }
  }, [discussionId, user])

  // Fetch top contributors
  useEffect(() => {
    const fetchTopContributors = async () => {
      try {
        const response = await apiService.getTopContributors()
        if (response.data && response.data.contributors) {
          setTopContributors(response.data.contributors.slice(0, 3))
        }
      } catch (error) {
        console.error('Error fetching top contributors:', error)
      }
    }
    
    fetchTopContributors()
  }, [])

  const formatDate = (dateString) => {
    if (!dateString) return 'Just now'
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)
    
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }

  const handleLike = async () => {
    if (!discussionId) return
    
    try {
      const wasUpvoted = isUpvoted
      
      // Optimistic update
      setIsUpvoted(!wasUpvoted)
      setDiscussion(prev => prev ? {
        ...prev,
        upvotes: wasUpvoted ? Math.max(0, prev.upvotes - 1) : prev.upvotes + 1
      } : null)
      
      // Call API
      const response = await apiService.upvoteCommunityPost(discussionId)
      if (response.data) {
        setDiscussion(prev => prev ? {
          ...prev,
          upvotes: response.data.upvotes || prev.upvotes,
          isUpvoted: response.data.isUpvoted !== undefined ? response.data.isUpvoted : !wasUpvoted
        } : null)
      }
    } catch (error) {
      console.error('Error upvoting post:', error)
      // Revert on error
      setIsUpvoted(!isUpvoted)
      setDiscussion(prev => prev ? {
        ...prev,
        upvotes: isUpvoted ? prev.upvotes + 1 : Math.max(0, prev.upvotes - 1)
      } : null)
    }
  }

  const handleReplyLike = async (replyId) => {
    try {
      const wasUpvoted = upvotedReplies.has(replyId)
      
      // Optimistic update
      const newUpvotedSet = new Set(upvotedReplies)
      if (wasUpvoted) {
        newUpvotedSet.delete(replyId)
      } else {
        newUpvotedSet.add(replyId)
      }
      setUpvotedReplies(newUpvotedSet)
      
      setReplies(prev => prev.map(reply => 
        reply.id === replyId 
          ? { 
              ...reply, 
              isUpvoted: !wasUpvoted,
              upvotes: wasUpvoted ? Math.max(0, reply.upvotes - 1) : reply.upvotes + 1
            }
          : reply
      ))
      
      // Call API
      const response = await apiService.upvoteCommunityReply(replyId)
      
      if (response.data) {
        // Update with server response
        setReplies(prev => prev.map(reply => 
          reply.id === replyId 
            ? { 
                ...reply, 
                isUpvoted: response.data.isUpvoted,
                upvotes: response.data.upvotes
              }
            : reply
        ))
        
        // Update upvotedReplies set
        if (response.data.isUpvoted) {
          setUpvotedReplies(prev => new Set([...prev, replyId]))
        } else {
          setUpvotedReplies(prev => {
            const newSet = new Set(prev)
            newSet.delete(replyId)
            return newSet
          })
        }
      }
    } catch (error) {
      console.error('Error upvoting reply:', error)
      // Revert optimistic update on error
      const reply = replies.find(r => r.id === replyId)
      if (reply) {
        const wasUpvoted = upvotedReplies.has(replyId)
        setUpvotedReplies(prev => {
          const newSet = new Set(prev)
          if (wasUpvoted) {
            newSet.add(replyId)
          } else {
            newSet.delete(replyId)
          }
          return newSet
        })
        
        setReplies(prev => prev.map(r => 
          r.id === replyId 
            ? { 
                ...r, 
                isUpvoted: wasUpvoted,
                upvotes: wasUpvoted ? r.upvotes + 1 : Math.max(0, r.upvotes - 1)
              }
            : r
        ))
      }
    }
  }

  const handlePostReply = async () => {
    if (!replyText.trim() || !discussionId) return

    try {
      const response = await apiService.createCommunityReply(discussionId, {
        content: replyText.trim()
      })
      
      if (response.data && response.data.reply) {
        const newReply = {
          id: response.data.reply._id || response.data.reply.id,
          author: {
            name: response.data.reply.authorId?.fullName || response.data.reply.authorId?.email || user?.fullName || 'You',
            role: response.data.reply.authorId?.role || user?.role || 'customer',
            avatar: null
          },
          content: response.data.reply.content,
          upvotes: 0,
          createdAt: response.data.reply.createdAt,
          isUpvoted: false
        }

        setReplies(prev => [...prev, newReply])
        setReplyText('')
        
        // Update reply count
        setDiscussion(prev => prev ? {
          ...prev,
          replies: (prev.replies || 0) + 1
        } : null)
      }
    } catch (error) {
      console.error('Error posting reply:', error)
      alert('Failed to post reply. Please try again.')
    }
  }

  const handleDeletePost = async () => {
    if (!discussionId) return
    
    if (!window.confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return
    }

    try {
      await apiService.deleteCommunityPost(discussionId)
      
      // Navigate back to community feed
      if (onNavigateBack) {
        onNavigateBack()
      }
    } catch (error) {
      console.error('Error deleting post:', error)
      alert('Failed to delete post. Please try again.')
    }
  }

  const handleDeleteReply = async (replyId) => {
    if (!window.confirm('Are you sure you want to delete this reply? This action cannot be undone.')) {
      return
    }

    try {
      await apiService.deleteCommunityReply(replyId)
      
      // Remove reply from list
      setReplies(prev => prev.filter(reply => reply.id !== replyId))
      
      // Update reply count
      setDiscussion(prev => prev ? {
        ...prev,
        replies: Math.max(0, (prev.replies || 0) - 1)
      } : null)
    } catch (error) {
      console.error('Error deleting reply:', error)
      alert('Failed to delete reply. Please try again.')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
          <p className="text-gray-600">Loading discussion...</p>
        </div>
      </div>
    )
  }

  if (!discussion) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Discussion not found</p>
          <button
            onClick={onNavigateBack}
            className="mt-4 px-4 py-2 text-white rounded-lg transition-colors hover:opacity-90"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navbar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateBack) {
                    onNavigateBack()
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="h-6 w-6" />
              </button>
              <button
                onClick={onNavigateBack}
                className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity duration-200"
                style={{ height: '60px', overflow: 'visible' }}
              >
                <img
                  src={appLogo}
                  alt="SPORTIFY Logo"
                  className="object-contain hover:opacity-80 transition-opacity duration-200"
                  style={{
                    height: '180px',
                    maxHeight: '190px',
                    maxWidth: '220px',
                    width: 'auto',
                    display: 'block',
                    background: 'transparent',
                    marginTop: '-60px',
                    marginBottom: '-60px',
                    filter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)',
                    WebkitFilter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)'
                  }}
                  onError={(e) => {
                    // Fallback to text if image fails to load
                    e.target.style.display = 'none'
                    const parent = e.target.parentElement
                    if (!parent.querySelector('.logo-fallback')) {
                      const fallback = document.createElement('h1')
                      fallback.className = 'logo-fallback text-sportify-green text-2xl font-bold'
                      fallback.textContent = 'SPORTIFY'
                      parent.appendChild(fallback)
                    }
                  }}
                />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative">
                <button
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                  className="w-10 h-10 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity"
                  style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}
                >
                  <FaUser 
                    className="h-7 w-7"
                    style={{ color: 'rgb(34, 197, 94)' }}
                  />
                </button>
                {showProfileDropdown && (
                  <div className="absolute top-12 right-0 bg-white border border-gray-200 rounded-lg shadow-lg py-2 min-w-[160px] z-50">
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false)
                        if (onNavigateToAccountSettings) {
                          onNavigateToAccountSettings()
                        }
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                    >
                      <FaUser className="w-4 h-4" />
                      Profile
                    </button>
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false)
                        if (onLogout) {
                          onLogout()
                        }
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex gap-6">
          {/* Main Content */}
          <main className="flex-1 min-w-0">

            {/* Post Card */}
            <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
              {/* Author Info */}
              <div className="flex items-start gap-4 mb-4">
                <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                  {discussion.author.avatar ? (
                    <img src={discussion.author.avatar} alt={discussion.author.name} className="w-full h-full rounded-full" />
                  ) : (
                    <FaUser className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-gray-900">{discussion.author.name}</span>
                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                      discussion.author.role === 'seller' 
                        ? 'bg-blue-100 text-blue-700' 
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {discussion.author.role}
                    </span>
                    <span className="text-sm text-gray-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDate(discussion.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    Member since {discussion.author.joinedDate ? new Date(discussion.author.joinedDate).getFullYear() : 'N/A'}
                  </p>
                </div>
              </div>

              {/* Title */}
              <h1 className="text-2xl font-bold text-gray-900 mb-4">
                {discussion.title}
              </h1>

              {/* Tags */}
              <div className="flex flex-wrap gap-2 mb-4">
                {discussion.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full flex items-center gap-1"
                  >
                    <Hash className="w-3 h-3" />
                    {tag}
                  </span>
                ))}
              </div>

              {/* Content */}
              <div className="prose max-w-none mb-6">
                <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                  {discussion.content}
                </p>
              </div>

              {/* Image Gallery */}
              {discussion.images && discussion.images.length > 0 && (
                <div className="grid grid-cols-2 gap-4 mb-6">
                  {discussion.images.map((image, index) => {
                    const imageUrl = typeof image === 'string' ? image : (image.url || image.path)
                    if (!imageUrl) return null
                    return (
                      <img
                        key={index}
                        src={imageUrl}
                        alt={`Discussion image ${index + 1}`}
                        className="w-full h-48 object-cover rounded-lg"
                        onError={(e) => {
                          e.target.style.display = 'none'
                        }}
                      />
                    )
                  })}
                </div>
              )}

              {/* Stats and Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                <div className="flex items-center gap-6 text-sm text-gray-600">
                  <span className="flex items-center gap-2">
                    <Eye className="w-4 h-4" />
                    {discussion.views} views
                  </span>
                  <span className="flex items-center gap-2">
                    <MessageCircle className="w-4 h-4" />
                    {discussion.replies} replies
                  </span>
                  <span className="flex items-center gap-2">
                    <Heart className="w-4 h-4" />
                    {discussion.upvotes} upvotes
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {discussion.author && user && (String(discussion.author.id || discussion.author._id) === String(user._id || user.id)) && (
                    <button
                      onClick={handleDeletePost}
                      className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                      title="Delete post"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  )}
                  <button
                    onClick={handleLike}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors hover:opacity-90 ${
                      isUpvoted
                        ? 'text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                    style={isUpvoted ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                  >
                    <ThumbsUp className="w-4 h-4" />
                    Like
                  </button>
                </div>
              </div>
            </div>

            {/* Replies Section */}
            <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                {replies.length} {replies.length === 1 ? 'Reply' : 'Replies'}
              </h2>

              {repliesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
                </div>
              ) : replies.length > 0 ? (
                <div className="space-y-6">
                  {replies.map((reply) => (
                  <div key={reply.id} className="pb-6 border-b border-gray-200 last:border-0 last:pb-0">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                        {reply.author.avatar ? (
                          <img src={reply.author.avatar} alt={reply.author.name} className="w-full h-full rounded-full" />
                        ) : (
                          <FaUser className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-medium text-gray-900">{reply.author.name}</span>
                          <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                            reply.author.role === 'seller' 
                              ? 'bg-blue-100 text-blue-700' 
                              : 'bg-gray-100 text-gray-700'
                          }`}>
                            {reply.author.role}
                          </span>
                          <span className="text-sm text-gray-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDate(reply.createdAt)}
                          </span>
                        </div>
                        <p className="text-gray-700 mb-3 whitespace-pre-wrap">
                          {reply.content}
                        </p>
                        <div className="flex items-center gap-4">
                          <button
                            onClick={() => handleReplyLike(reply.id)}
                            className="flex items-center gap-2 text-sm transition-colors"
                            style={{
                              color: reply.isUpvoted || upvotedReplies.has(reply.id) ? 'rgb(34, 197, 94)' : '#4b5563'
                            }}
                            onMouseEnter={(e) => {
                              if (!reply.isUpvoted && !upvotedReplies.has(reply.id)) {
                                e.currentTarget.style.color = 'rgb(34, 197, 94)'
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!reply.isUpvoted && !upvotedReplies.has(reply.id)) {
                                e.currentTarget.style.color = '#4b5563'
                              }
                            }}
                          >
                            <ThumbsUp className="w-4 h-4" />
                            {reply.upvotes}
                          </button>
                          <button 
                            onClick={() => {
                              if (replyTextareaRef.current) {
                                replyTextareaRef.current.focus()
                                replyTextareaRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
                              }
                            }}
                            className="flex items-center gap-2 text-sm text-gray-600 transition-colors"
                            style={{ '--hover-color': 'rgb(34, 197, 94)' }}
                            onMouseEnter={(e) => e.currentTarget.style.color = 'rgb(34, 197, 94)'}
                            onMouseLeave={(e) => e.currentTarget.style.color = '#4b5563'}
                          >
                            <Reply className="w-4 h-4" />
                            Reply
                          </button>
                          {reply.author && user && (String(reply.author.id || reply.author._id) === String(user._id || user.id)) && (
                            <button
                              onClick={() => handleDeleteReply(reply.id)}
                              className="flex items-center gap-2 text-sm text-red-600 hover:text-red-700 transition-colors"
                              title="Delete reply"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">No replies yet. Be the first to reply!</p>
              )}
            </div>

            {/* Reply Input */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Post a Reply</h3>
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                  <FaUser className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                </div>
                <div className="flex-1">
                  <textarea
                    ref={replyTextareaRef}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write your reply..."
                    rows={4}
                    className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent resize-none transition-colors"
                    style={{ borderColor: 'rgb(34, 197, 94)' }}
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
                    onClick={handlePostReply}
                    disabled={!replyText.trim()}
                    className="mt-3 flex items-center gap-2 px-6 py-2 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium hover:opacity-90"
                    style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                  >
                    <Send className="w-4 h-4" />
                    Post Reply
                  </button>
                </div>
              </div>
            </div>
          </main>

          {/* Right Sidebar */}
          <aside className="hidden xl:block w-80 flex-shrink-0">
            <div className="space-y-6 sticky top-24">
              {/* Top Contributors */}
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Award className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                  Top Contributors
                </h3>
                {topContributors.length > 0 ? (
                  <div className="space-y-3">
                    {topContributors.map((contributor) => (
                      <div key={contributor._id || contributor.id} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                          <FaUser className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">
                            {contributor.name || 'User'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {contributor.postCount || 0} {contributor.postCount === 1 ? 'post' : 'posts'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No contributors yet</p>
                )}
              </div>

              {/* Guidelines */}
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Community Guidelines</h3>
                <ul className="text-sm text-gray-600 space-y-2">
                  <li className="flex items-start gap-2">
                    <span style={{ color: 'rgb(34, 197, 94)' }}>•</span>
                    <span>Be respectful and kind</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span style={{ color: 'rgb(34, 197, 94)' }}>•</span>
                    <span>Stay on topic</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span style={{ color: 'rgb(34, 197, 94)' }}>•</span>
                    <span>No spam or self-promotion</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span style={{ color: 'rgb(34, 197, 94)' }}>•</span>
                    <span>Report inappropriate content</span>
                  </li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

export default DiscussionDetailPage

