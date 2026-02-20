import { useState, useEffect, useRef } from 'react'
import { 
  Plus, Eye, MessageCircle, Heart, Share2, Flag, Calendar,
  Users, Award, Hash, ChevronUp, ChevronDown, MessageSquare, Trash2
} from 'lucide-react'
import { FaUser, FaSearch, FaArrowLeft } from 'react-icons/fa'
// Material Design Icons
import {
  MdSports, MdSportsBaseball, MdSportsBasketball, MdSportsCricket, MdSportsEsports,
  MdSportsFootball, MdSportsGolf, MdSportsGymnastics, MdSportsHandball, MdSportsHockey,
  MdSportsKabaddi, MdSportsMartialArts, MdSportsMma, MdSportsMotorsports, MdSportsRugby,
  MdSportsSoccer, MdSportsTennis, MdSportsVolleyball, MdSportsScore
} from 'react-icons/md'
// Font Awesome Icons
import {
  FaFutbol, FaBasketballBall, FaVolleyballBall, FaBaseballBall, FaFootballBall,
  FaHockeyPuck, FaTableTennis, FaGolfBall, FaBowlingBall, FaRunning, FaWalking,
  FaSwimmer, FaDumbbell, FaBicycle, FaMotorcycle, FaCarSide, FaFlagCheckered,
  FaSkating, FaSkiing, FaHiking, FaMountain, FaParachuteBox, FaBullseye,
  FaChess, FaChessKnight, FaGamepad, FaMedal, FaTrophy, FaStopwatch
} from 'react-icons/fa'
// Game Icons
import {
  GiCricketBat, GiSoccerKick, GiBasketballBasket, GiAmericanFootballBall,
  GiBaseballBat, GiHockey, GiRugbyConversion, GiTennisBall, GiTennisRacket,
  GiShuttlecock, GiWaterPolo, GiBowlingStrike, GiPoolTriangle,
  GiDart, GiArcheryTarget, GiBoxingGlove, GiPunch,
  GiMuscleUp, GiWeightLiftingUp, GiStrong, GiSprint, GiFinishLine,
  GiSurfBoard, GiSailboat, GiWaterSplash, GiIceSkate,
  GiCurlingStone, GiSkateboard, GiSnowboard, GiSkiBoot, GiRaceCar, GiMountainClimbing,
  GiBodyBalance
} from 'react-icons/gi'
// Ionicons
import {
  IoFootball, IoBasketball, IoTennisball
} from 'react-icons/io5'
// Tabler Icons
import {
  TbRun, TbBike, TbSwimming, TbBarbell, TbKarate, TbSoccerField, TbTarget
} from 'react-icons/tb'
import { useAuth } from '../context/AuthContext'
import apiService from '../services/api'
import CreatePostModal from './CreatePostModal'
import appLogo from '../../assets/app-logo.png'

const CommunityFeedPage = ({ onNavigateBack, onNavigateToDiscussionDetail, onNavigateToAccountSettings, onLogout }) => {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('trending')
  const [activeCategory, setActiveCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [discussions, setDiscussions] = useState([])
  const [loading, setLoading] = useState(true)
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const [categories, setCategories] = useState([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const categoriesScrollRef = useRef(null)
  const [topContributors, setTopContributors] = useState([])
  const [contributorsLoading, setContributorsLoading] = useState(true)
  const [showCreatePostModal, setShowCreatePostModal] = useState(false)
  const [upvotedPosts, setUpvotedPosts] = useState(new Set())

  // Complete icon map matching HomePage
  const iconMap = {
    // Material Design
    MdSports, MdSportsBaseball, MdSportsBasketball, MdSportsCricket, MdSportsEsports,
    MdSportsFootball, MdSportsGolf, MdSportsGymnastics, MdSportsHandball, MdSportsHockey,
    MdSportsKabaddi, MdSportsMartialArts, MdSportsMma, MdSportsMotorsports, MdSportsRugby,
    MdSportsSoccer, MdSportsTennis, MdSportsVolleyball, MdSportsScore,
    // Font Awesome
    FaFutbol, FaBasketballBall, FaVolleyballBall, FaBaseballBall, FaFootballBall,
    FaHockeyPuck, FaTableTennis, FaGolfBall, FaBowlingBall, FaRunning, FaWalking,
    FaSwimmer, FaDumbbell, FaBicycle, FaMotorcycle, FaCarSide, FaFlagCheckered,
    FaSkating, FaSkiing, FaHiking, FaMountain, FaParachuteBox, FaBullseye,
    FaChess, FaChessKnight, FaGamepad, FaMedal, FaTrophy, FaStopwatch,
    // Game Icons
    GiCricketBat, GiSoccerKick, GiBasketballBasket, GiAmericanFootballBall,
    GiBaseballBat, GiHockey, GiRugbyConversion, GiTennisBall, GiTennisRacket,
    GiShuttlecock, GiWaterPolo, GiBowlingStrike, GiPoolTriangle,
    GiDart, GiArcheryTarget, GiBoxingGlove, GiPunch,
    GiMuscleUp, GiWeightLiftingUp, GiStrong, GiSprint, GiFinishLine,
    GiSurfBoard, GiSailboat, GiWaterSplash, GiIceSkate,
    GiCurlingStone, GiSkateboard, GiSnowboard, GiSkiBoot, GiRaceCar, GiMountainClimbing,
    GiBodyBalance,
    // Ionicons
    IoFootball, IoBasketball, IoTennisball,
    // Tabler Icons
    TbRun, TbBike, TbSwimming, TbBarbell, TbKarate, TbSoccerField, TbTarget
  }

  const scrollCategoriesUp = () => {
    if (categoriesScrollRef.current) {
      categoriesScrollRef.current.scrollBy({ top: -100, behavior: 'smooth' })
    }
  }

  const scrollCategoriesDown = () => {
    if (categoriesScrollRef.current) {
      categoriesScrollRef.current.scrollBy({ top: 100, behavior: 'smooth' })
    }
  }

  // Fetch categories from API
  useEffect(() => {
    const fetchCategories = async () => {
      setCategoriesLoading(true)
      try {
        const response = await apiService.getCategories()
        if (response.success && response.data?.categories) {
          const cats = response.data.categories
          // Filter out any existing "all" category to avoid duplicates
          const filteredCats = cats.filter(cat => {
            const catId = cat._id || cat.id
            return catId !== 'all' && cat.name?.toLowerCase() !== 'all categories'
          })
          // Add "All Categories" option at the beginning with unique key
          setCategories([{ name: 'All Categories', _id: 'all-categories', id: 'all-categories', iconKey: null, isAllCategories: true }, ...filteredCats])
        } else {
          setCategories([{ name: 'All Categories', _id: 'all-categories', id: 'all-categories', iconKey: null, isAllCategories: true }])
        }
      } catch (error) {
        console.error('Failed to fetch categories:', error)
        setCategories([{ name: 'All Categories', _id: 'all-categories', id: 'all-categories', iconKey: null, isAllCategories: true }])
      } finally {
        setCategoriesLoading(false)
      }
    }
    fetchCategories()
  }, [])

  // Fetch top contributors
  useEffect(() => {
    const fetchTopContributors = async () => {
      try {
        setContributorsLoading(true)
        const response = await apiService.getTopContributors()
        if (response.data && response.data.contributors) {
          setTopContributors(response.data.contributors)
        }
      } catch (error) {
        console.error('Error fetching top contributors:', error)
        setTopContributors([])
      } finally {
        setContributorsLoading(false)
      }
    }
    fetchTopContributors()
  }, [])

  // Fetch discussions from API
  useEffect(() => {
    const fetchDiscussions = async () => {
      try {
        setLoading(true)
        const sortBy = activeTab === 'trending' ? 'trending' : 'createdAt'
        const params = {
          sortBy,
          sortOrder: 'desc',
          limit: 50,
          page: 1
        }
        
        // Add category filter if a specific category is selected
        console.log('🔍 useEffect triggered:', {
          activeCategory,
          type: typeof activeCategory,
          stringValue: String(activeCategory),
          trimmed: String(activeCategory).trim(),
          isAll: activeCategory === 'all',
          isAllCategories: activeCategory === 'all-categories',
          isEmpty: !activeCategory || String(activeCategory).trim() === ''
        })
        
        // Check if we have a valid category ID to filter by
        const categoryIdValue = activeCategory && 
            activeCategory !== 'all' && 
            activeCategory !== 'undefined' && 
            activeCategory !== 'null' && 
            String(activeCategory).trim() !== '' &&
            String(activeCategory).trim() !== 'all-categories'
          ? String(activeCategory).trim()
          : null
        
        if (categoryIdValue) {
          params.categoryId = categoryIdValue
          console.log('✅ Adding categoryId to params:', categoryIdValue)
        } else {
          console.log('ℹ️ No category filter - categoryIdValue:', categoryIdValue)
        }
        
        console.log('📤 Final params object:', params)
        console.log('📤 Final params keys:', Object.keys(params))
        console.log('📤 categoryId in params?', 'categoryId' in params)
        console.log('📤 categoryId value:', params.categoryId)
        const response = await apiService.getCommunityPosts(params)
        console.log('📥 API response received:', response.data?.posts?.length, 'posts')
        
        if (response.data && response.data.posts) {
          const currentUserId = user?._id || user?.id
          
          // Transform API posts to match frontend format
          const transformedPosts = response.data.posts.map(post => {
            const postId = post._id || post.id
            const isUpvoted = post.upvotedBy && Array.isArray(post.upvotedBy) 
              ? post.upvotedBy.some(id => String(id) === String(currentUserId))
              : false
            
            return {
              id: postId,
              title: post.title,
              description: post.content,
              author: {
                name: post.authorId?.fullName || post.authorId?.email || 'User',
                role: post.authorId?.role || 'customer',
                avatar: null,
                id: post.authorId?._id || post.authorId?.id
              },
              category: post.categoryId?._id || post.categoryId || null,
              categoryName: post.categoryId?.name || null,
              tags: post.tags || [],
              views: post.views || 0,
              replies: post.replies || 0,
              upvotes: post.upvotes || 0,
              isUpvoted: isUpvoted,
              createdAt: post.createdAt,
              trending: (post.upvotes || 0) + (post.replies || 0) > 20
            }
          })
          
          // Update upvotedPosts set
          const upvotedSet = new Set()
          transformedPosts.forEach(post => {
            if (post.isUpvoted) {
              upvotedSet.add(post.id)
            }
          })
          setUpvotedPosts(upvotedSet)
          
          setDiscussions(transformedPosts)
        } else {
          setDiscussions([])
        }
      } catch (error) {
        console.error('Error fetching discussions:', error)
        setDiscussions([])
      } finally {
        setLoading(false)
      }
    }
    
    fetchDiscussions()
  }, [activeTab, activeCategory, user])

  const filteredDiscussions = discussions.filter(discussion => {
    // Category filtering is already done by API, but we can filter by search query
    const matchesSearch = searchQuery === '' || 
      discussion.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      discussion.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (discussion.tags && discussion.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())))
    return matchesSearch
  })

  // Format date helper
  const formatDate = (dateString) => {
    if (!dateString) return 'Just now'
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)
    
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins} ${diffMins === 1 ? 'minute' : 'minutes'} ago`
    if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`
    if (diffDays < 7) return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`
    return date.toLocaleDateString()
  }

  // Handle delete post
  const handleDeletePost = async (e, postId) => {
    e.stopPropagation()
    e.preventDefault()
    
    const currentUserId = user?._id || user?.id || localStorage.getItem('sportify_user_id')
    const discussion = discussions.find(d => d.id === postId)
    const authorId = discussion?.author?.id || discussion?.author?._id
    
    console.log('Delete post clicked:', { 
      postId, 
      currentUserId,
      authorId,
      discussion: discussion?.title,
      match: String(authorId) === String(currentUserId)
    })
    
    if (!window.confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return
    }

    try {
      console.log('Calling deleteCommunityPost API for postId:', postId)
      const response = await apiService.deleteCommunityPost(postId)
      console.log('Delete response:', response)
      
      if (response && response.data) {
        // Remove post from list
        setDiscussions(prev => {
          const filtered = prev.filter(discussion => String(discussion.id) !== String(postId))
          console.log('Posts after deletion:', filtered.length, 'removed:', prev.length - filtered.length)
          return filtered
        })
      } else {
        throw new Error('No response from server')
      }
    } catch (error) {
      console.error('Error deleting post:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to delete post. Please try again.'
      alert(errorMessage)
    }
  }

  // Handle upvote
  const handleUpvote = async (e, postId) => {
    e.stopPropagation()
    try {
      const isCurrentlyUpvoted = upvotedPosts.has(postId)
      
      // Optimistic update
      setDiscussions(prev => prev.map(post => {
        if (post.id === postId) {
          const newUpvotes = isCurrentlyUpvoted 
            ? Math.max(0, (post.upvotes || 0) - 1)
            : (post.upvotes || 0) + 1
          return {
            ...post,
            upvotes: newUpvotes,
            isUpvoted: !isCurrentlyUpvoted
          }
        }
        return post
      }))
      
      // Update upvotedPosts set
      const newUpvotedSet = new Set(upvotedPosts)
      if (isCurrentlyUpvoted) {
        newUpvotedSet.delete(postId)
      } else {
        newUpvotedSet.add(postId)
      }
      setUpvotedPosts(newUpvotedSet)
      
      // Call API
      const response = await apiService.upvoteCommunityPost(postId)
      if (response.data) {
        // Update with actual response
        setDiscussions(prev => prev.map(post => 
          post.id === postId 
            ? { 
                ...post, 
                upvotes: response.data.upvotes || post.upvotes,
                isUpvoted: response.data.isUpvoted !== undefined ? response.data.isUpvoted : !isCurrentlyUpvoted
              }
            : post
        ))
      }
    } catch (error) {
      console.error('Error upvoting post:', error)
      // Revert optimistic update on error
      setDiscussions(prev => prev.map(post => {
        if (post.id === postId) {
          const wasUpvoted = upvotedPosts.has(postId)
          const revertedUpvotes = wasUpvoted 
            ? (post.upvotes || 0) + 1
            : Math.max(0, (post.upvotes || 0) - 1)
          return {
            ...post,
            upvotes: revertedUpvotes,
            isUpvoted: wasUpvoted
          }
        }
        return post
      }))
    }
  }

  const sortedDiscussions = activeTab === 'trending' 
    ? [...filteredDiscussions].sort((a, b) => (b.upvotes + b.replies) - (a.upvotes + a.replies))
    : [...filteredDiscussions].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navbar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Back + Logo */}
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
                  className="object-contain"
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

            {/* Search Bar */}
            <div className="flex-1 max-w-xl mx-8">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search discussions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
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
                />
              </div>
            </div>

            {/* Right Icons */}
            <div className="flex items-center gap-4">
              {/* Profile */}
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
          {/* Left Sidebar */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="bg-white rounded-lg border border-gray-200 p-4 sticky top-24">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-gray-900">Sports Categories</h3>
                  {categories.length > 5 && (
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={scrollCategoriesUp}
                        className="p-1 hover:bg-gray-100 rounded transition-colors"
                        aria-label="Scroll up"
                      >
                        <ChevronUp className="w-3 h-3 text-gray-500" />
                      </button>
                      <button
                        onClick={scrollCategoriesDown}
                        className="p-1 hover:bg-gray-100 rounded transition-colors"
                        aria-label="Scroll down"
                      >
                        <ChevronDown className="w-3 h-3 text-gray-500" />
                      </button>
                    </div>
                  )}
                </div>
                {categoriesLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
                  </div>
                ) : (
                  <div 
                    ref={categoriesScrollRef}
                    className="space-y-1 max-h-64 overflow-y-auto scroll-smooth scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
                    style={{ scrollbarWidth: 'thin' }}
                  >
                    {categories.map((category, index) => {
                      // Get icon component from iconMap
                      let Icon = null
                      if (category.iconKey && !category.isAllCategories) {
                        try {
                          Icon = iconMap[category.iconKey]
                          if (!Icon && import.meta.env.DEV) {
                            console.warn(`Icon "${category.iconKey}" not found in iconMap for category "${category.name}"`)
                          }
                        } catch (error) {
                          console.warn(`Error loading icon ${category.iconKey}:`, error)
                        }
                      }
                      
                      const categoryId = category._id || category.id
                      // Use a unique key that always includes index to ensure uniqueness
                      const uniqueKey = category.isAllCategories 
                        ? `all-categories-${index}` 
                        : (categoryId ? `category-${categoryId}-${index}` : `category-${category.name || 'unknown'}-${index}`)
                      
                      // Clean selection logic - only one category can be active at a time
                      let isActive = false
                      
                      if (category.isAllCategories) {
                        // "All Categories" is active only when activeCategory is exactly 'all'
                        isActive = activeCategory === 'all'
                      } else if (categoryId) {
                        // Regular categories are active only when activeCategory matches their ID exactly
                        const categoryIdStr = String(categoryId).trim()
                        isActive = activeCategory === categoryIdStr
                      }
                      
                      const handleCategoryClick = (e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        
                        console.log('🖱️ Category clicked:', {
                          name: category.name,
                          categoryId: categoryId,
                          categoryObject: category,
                          isAllCategories: category.isAllCategories,
                          currentActiveCategory: activeCategory
                        })
                        
                        if (category.isAllCategories) {
                          console.log('✅ Setting activeCategory to: "all"')
                          setActiveCategory('all')
                        } else if (categoryId) {
                          const idStr = String(categoryId).trim()
                          console.log('✅ Setting activeCategory from:', activeCategory, 'to:', idStr)
                          console.log('✅ Category ID details:', {
                            original: categoryId,
                            stringified: idStr,
                            type: typeof idStr,
                            length: idStr.length
                          })
                          setActiveCategory(idStr)
                        } else {
                          console.error('❌ No categoryId found!', {
                            category: category,
                            _id: category._id,
                            id: category.id,
                            categoryId: categoryId
                          })
                        }
                      }
                      
                      return (
                        <button
                          key={uniqueKey}
                          type="button"
                          onClick={handleCategoryClick}
                          className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm rounded-lg transition-colors ${
                            isActive
                              ? 'font-medium'
                              : 'text-gray-700 hover:bg-gray-50'
                          }`}
                          style={isActive ? {
                            backgroundColor: 'rgba(34, 197, 94, 0.1)',
                            color: 'rgb(34, 197, 94)'
                          } : {}}
                        >
                          {category.isAllCategories ? (
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              style={{ color: isActive ? 'rgb(34, 197, 94)' : 'rgb(34, 197, 94)' }}
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                              />
                            </svg>
                          ) : Icon ? (
                            <Icon className="w-4 h-4" style={{ color: isActive ? 'rgb(34, 197, 94)' : undefined }} />
                          ) : (
                            <Hash className="w-4 h-4" style={{ color: isActive ? 'rgb(34, 197, 94)' : undefined }} />
                          )}
                          <span>{category.name}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* Main Feed */}
          <main className="flex-1 min-w-0">
            {/* Tabs and Create Post Button */}
            <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6 flex items-center justify-between">
              <div className="flex gap-4">
                <button
                  onClick={() => setActiveTab('trending')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'trending'
                      ? 'text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                  style={activeTab === 'trending' ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                >
                  Trending
                </button>
                <button
                  onClick={() => setActiveTab('recent')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === 'recent'
                      ? 'text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                  style={activeTab === 'recent' ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                >
                  Recent
                </button>
              </div>
              <button 
                onClick={() => setShowCreatePostModal(true)}
                className="flex items-center gap-2 px-4 py-2 text-white rounded-lg transition-colors font-medium hover:opacity-90"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                <Plus className="w-5 h-5" />
                Create New Post
              </button>
            </div>

            {/* Discussions Feed */}
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
              </div>
            ) : sortedDiscussions.length > 0 ? (
              <div className="space-y-4">
                {sortedDiscussions.map((discussion) => (
                  <div
                    key={discussion.id}
                    onClick={() => onNavigateToDiscussionDetail && onNavigateToDiscussionDetail(discussion.id)}
                    className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <div className="flex items-start gap-4">
                      {/* Author Avatar */}
                      <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                        {discussion.author.avatar ? (
                          <img src={discussion.author.avatar} alt={discussion.author.name} className="w-full h-full rounded-full" />
                        ) : (
                          <FaUser className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        {/* Author Info and Category */}
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className="font-medium text-gray-900">{discussion.author.name}</span>
                          <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                            discussion.author.role === 'seller' 
                              ? 'bg-blue-100 text-blue-700' 
                              : 'bg-gray-100 text-gray-700'
                          }`}>
                            {discussion.author.role}
                          </span>
                          <span className="text-sm text-gray-500">· {formatDate(discussion.createdAt)}</span>
                          {discussion.categoryName && (
                            <span className="px-2 py-0.5 text-xs font-medium rounded-full" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' }}>
                              {discussion.categoryName}
                            </span>
                          )}
                        </div>

                        {/* Title */}
                        <h3 className="text-lg font-semibold text-gray-900 mb-2 transition-colors" style={{ '--hover-color': 'rgb(34, 197, 94)' }} onMouseEnter={(e) => e.currentTarget.style.color = 'rgb(34, 197, 94)'} onMouseLeave={(e) => e.currentTarget.style.color = '#111827'}>
                          {discussion.title}
                        </h3>

                        {/* Description */}
                        <p className="text-gray-600 mb-3 line-clamp-2">
                          {discussion.description}
                        </p>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-2 mb-3">
                          {discussion.tags.map((tag, index) => (
                            <span
                              key={index}
                              className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full flex items-center gap-1"
                            >
                              <Hash className="w-3 h-3" />
                              {tag}
                            </span>
                          ))}
                        </div>

                        {/* Stats and Actions */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                              <MessageCircle className="w-4 h-4" />
                              {discussion.replies}
                            </span>
                            <span className="flex items-center gap-1">
                              <Heart className="w-4 h-4" />
                              {discussion.upvotes}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {discussion.author && user && (String(discussion.author.id || discussion.author._id) === String(user._id || user.id)) && (
                              <button
                                onClick={(e) => handleDeletePost(e, discussion.id)}
                                className="p-2 hover:bg-red-50 rounded-lg transition-colors text-red-600 hover:text-red-700"
                                title="Delete post"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={(e) => handleUpvote(e, discussion.id)}
                              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                              <Heart 
                                className={`w-4 h-4 transition-colors ${
                                  discussion.isUpvoted || upvotedPosts.has(discussion.id)
                                    ? 'text-red-500 fill-red-500' 
                                    : 'text-gray-500'
                                }`} 
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No discussions found. Be the first to start a conversation!</p>
              </div>
            )}
          </main>

          {/* Right Sidebar */}
          <aside className="hidden xl:block w-80 flex-shrink-0">
            <div className="space-y-6 sticky top-24">
              {/* Community Guidelines */}
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Community Guidelines</h3>
                <ul className="text-sm text-gray-600 space-y-2">
                  <li>• Be respectful and kind to others</li>
                  <li>• Stay on topic and relevant</li>
                  <li>• No spam or self-promotion</li>
                  <li>• Report inappropriate content</li>
                </ul>
              </div>

              {/* Top Contributors */}
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Award className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                  Top Contributors
                </h3>
                {contributorsLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
                  </div>
                ) : topContributors.length > 0 ? (
                  <div className="space-y-3">
                    {topContributors.map((contributor) => (
                      <div key={contributor._id || contributor.id} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                          <FaUser className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">
                            {contributor.name || contributor.fullName || 'User'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {contributor.postCount || 0} {contributor.postCount === 1 ? 'post' : 'posts'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 text-center py-4">No contributors yet</p>
                )}
              </div>

            </div>
          </aside>
        </div>
      </div>

      {/* Create Post Modal */}
      <CreatePostModal
        isOpen={showCreatePostModal}
        onClose={() => setShowCreatePostModal(false)}
        onPostCreated={() => {
          // Refresh discussions
          const fetchDiscussions = async () => {
            try {
              setLoading(true)
              const sortBy = activeTab === 'trending' ? 'trending' : 'createdAt'
              const params = {
                sortBy,
                sortOrder: 'desc',
                limit: 50,
                page: 1
              }
              
              if (activeCategory && activeCategory !== 'all') {
                params.categoryId = activeCategory
              }
              
              const response = await apiService.getCommunityPosts(params)
              
              if (response.data && response.data.posts) {
                const transformedPosts = response.data.posts.map(post => ({
                  id: post._id || post.id,
                  title: post.title,
                  description: post.content,
                  author: {
                    name: post.authorId?.fullName || post.authorId?.email || 'User',
                    role: post.authorId?.role || 'customer',
                    avatar: null
                  },
                  category: post.categoryId?._id || post.categoryId,
                  categoryName: post.categoryId?.name,
                  tags: post.tags || [],
                  views: post.views || 0,
                  replies: post.replies || 0,
                  upvotes: post.upvotes || 0,
                  createdAt: post.createdAt,
                  trending: (post.upvotes || 0) + (post.replies || 0) > 20
                }))
                
                setDiscussions(transformedPosts)
              }
            } catch (error) {
              console.error('Error fetching discussions:', error)
            } finally {
              setLoading(false)
            }
          }
          fetchDiscussions()
        }}
        categories={categories}
      />
    </div>
  )
}

export default CommunityFeedPage

