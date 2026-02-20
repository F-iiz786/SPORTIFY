import { useState, useRef, useEffect } from 'react'
// Material Design Icons
import {
  MdSports,
  MdSportsBaseball,
  MdSportsBasketball,
  MdSportsCricket,
  MdSportsEsports,
  MdSportsFootball,
  MdSportsGolf,
  MdSportsGymnastics,
  MdSportsHandball,
  MdSportsHockey,
  MdSportsKabaddi,
  MdSportsMartialArts,
  MdSportsMma,
  MdSportsMotorsports,
  MdSportsRugby,
  MdSportsSoccer,
  MdSportsTennis,
  MdSportsVolleyball,
  MdSportsScore
} from 'react-icons/md'

// Font Awesome Icons
import {
  FaFutbol,
  FaBasketballBall,
  FaVolleyballBall,
  FaBaseballBall,
  FaFootballBall,
  FaHockeyPuck,
  FaTableTennis,
  FaGolfBall,
  FaBowlingBall,
  FaRunning,
  FaWalking,
  FaSwimmer,
  FaDumbbell,
  FaBicycle,
  FaMotorcycle,
  FaCarSide,
  FaFlagCheckered,
  FaSkating,
  FaSkiing,
  FaHiking,
  FaMountain,
  FaParachuteBox,
  FaBullseye,
  FaChess,
  FaChessKnight,
  FaGamepad,
  FaMedal,
  FaTrophy,
  FaStopwatch
} from 'react-icons/fa'

// Game Icons
import {
  GiCricketBat,
  GiSoccerKick,
  GiBasketballBasket,
  GiAmericanFootballBall,
  GiBaseballBat,
  GiHockey,
  GiRugbyConversion,
  GiTennisBall,
  GiTennisRacket,
  GiShuttlecock,
  GiWaterPolo,
  GiBowlingStrike,
  GiPoolTriangle,
  GiDart,
  GiArcheryTarget,
  GiBoxingGlove,
  GiPunch,
  GiMuscleUp,
  GiWeightLiftingUp,
  GiStrong,
  GiSprint,
  GiFinishLine,
  GiSurfBoard,
  GiSailboat,
  GiWaterSplash,
  GiIceSkate,
  GiCurlingStone,
  GiSkateboard,
  GiSnowboard,
  GiSkiBoot,
  GiRaceCar,
  GiMountainClimbing,
  GiBodyBalance
} from 'react-icons/gi'

// Ionicons
import {
  IoFootball,
  IoBasketball,
  IoTennisball
} from 'react-icons/io5'

// Tabler Icons
import {
  TbRun,
  TbBike,
  TbSwimming,
  TbBarbell,
  TbKarate,
  TbSoccerField,
  TbTarget
} from 'react-icons/tb'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { FaShoppingCart, FaBell, FaUser, FaCube, FaArrowRight, FaUsers, FaSignOutAlt, FaCheckCircle, FaComment } from 'react-icons/fa'
import apiService from '../services/api'
import NotificationPanel from './NotificationPanel'
import MessageInbox from './MessageInbox'
import AddToCartModal from './AddToCartModal'
import appLogo from '../../assets/app-logo.png'
import useTracking from '../hooks/useTracking'

const HomePage = ({ 
  onNavigateToProducts, 
  onNavigateToCart, 
  onNavigateToAccountSettings,
  onNavigateToSignUp,
  onNavigateToTrackOrder,
  onNavigateToVR,
  onNavigateToLiveAuctions,
  onNavigateToExchange,
  onNavigateToExchangePortal,
  onNavigateToLiveEvents,
  onNavigateToDonation,
  onNavigateToCommunity,
  notificationCount = 0,
  onNotificationClick,
  notifications = [],
  onMarkAllNotificationsAsRead,
  onLogout,
  onNavigateToSellerSignUp,
  onNavigateToProductDetail,
  onAddToCart
}) => {
  const { user } = useAuth()
  const { addToCart, getCartCount } = useCart()
  const { trackEvent } = useTracking()
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const profileDropdownRef = useRef(null)
  const [showCartSuccess, setShowCartSuccess] = useState(false)
  const [addedProductName, setAddedProductName] = useState('')
  const [recommendedProducts, setRecommendedProducts] = useState([])
  const [loadingRecommendations, setLoadingRecommendations] = useState(false)
  const [cartItemCount, setCartItemCount] = useState(0)
  const [showAddToCartModal, setShowAddToCartModal] = useState(false)
  const [selectedProductForCart, setSelectedProductForCart] = useState(null)
  
  const handleCategoryClick = (categoryName) => {
    if (onNavigateToProducts) {
      onNavigateToProducts(categoryName)
    }
  }
  const [searchQuery, setSearchQuery] = useState('')
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)
  const [showMessageInbox, setShowMessageInbox] = useState(false)
  const [conversations, setConversations] = useState([])
  const [conversationsLoading, setConversationsLoading] = useState(true)
  const [categories, setCategories] = useState([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [featuredEvents, setFeaturedEvents] = useState([])
  const [upcomingEvents, setUpcomingEvents] = useState([])
  const [loadingEvents, setLoadingEvents] = useState(false)
  const [storeImages, setStoreImages] = useState({})
  const [loadingStoreImages, setLoadingStoreImages] = useState(true)
  const [activePromoSlide, setActivePromoSlide] = useState(0)
  const promoSliderRef = useRef(null)
  
  // Fallback hardcoded promotional images (used if API fails or no image exists)
  const defaultPromoAuctionsImg = 'https://media.istockphoto.com/id/478631928/photo/auctioneer-with-large-crowd-of-buyers.jpg?s=612x612&w=0&k=20&c=2DOqgWuDbbiuRsZOp9g9vkH_BSZ4lAiNOB5vz_HjfY8='
  const defaultPromoVRImg = 'https://media.istockphoto.com/id/1324380506/photo/people-with-vr-grasses-playing-virtual-reality-game-future-digital-technology-and-3d-virtual.jpg?s=612x612&w=0&k=20&c=I_9fnEi1hNHFwy0qe8g7V1ZQJmgyKEDOSDJonScTSMU='
  const defaultPromoSwapImg = 'https://plus.unsplash.com/premium_photo-1683121952286-9d96ca422239?ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MXx8ZXhjaGFuZ2UlMjBwcm9kdWN0c3xlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&q=60&w=1400'
  const defaultPromoEventsImg = 'https://images.unsplash.com/photo-1569863959165-56dae551d4fc?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8c3BvcnRzJTIwZXZlbnR8ZW58MHx8MHx8fDA%3D'
  const defaultPromoCharityImg = 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8Y2hhcml0eSUyMHNwb3J0cyUyMGdlYXJ8ZW58MHx8MHx8fDA%3D'
  const defaultHeroImg = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80'
  
  // Helper function to get media (image or video) for a section, with fallback
  const getStoreMedia = (sectionId, fallbackUrl) => {
    const storeImage = storeImages[sectionId]
    if (storeImage?.videoUrl) {
      // Ensure full URL for local paths
      let videoUrl = storeImage.videoUrl
      if (!videoUrl.startsWith('http://') && !videoUrl.startsWith('https://')) {
        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
        videoUrl = videoUrl.startsWith('/') ? `${apiBaseUrl}${videoUrl}` : `${apiBaseUrl}/${videoUrl}`
      }
      return { type: 'video', url: videoUrl }
    }
    if (storeImage?.imageUrl) {
      // Ensure full URL for local paths
      let imageUrl = storeImage.imageUrl
      if (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) {
        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
        imageUrl = imageUrl.startsWith('/') ? `${apiBaseUrl}${imageUrl}` : `${apiBaseUrl}/${imageUrl}`
      }
      return { type: 'image', url: imageUrl }
    }
    return { type: 'image', url: fallbackUrl }
  }
  const categoriesScrollRef = useRef(null)
  
  // Complete icon map matching AdminDynamicStore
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
  const scrollCategoriesLeft = () => {
    if (categoriesScrollRef.current) {
      categoriesScrollRef.current.scrollBy({ left: -300, behavior: 'smooth' })
    }
  }
  const scrollCategoriesRight = () => {
    if (categoriesScrollRef.current) {
      categoriesScrollRef.current.scrollBy({ left: 300, behavior: 'smooth' })
    }
  }

  // Fetch conversations
  useEffect(() => {
    const token = localStorage.getItem('sportify_token')
    const uid = localStorage.getItem('sportify_user_id') || user?.id || user?.userId || user?._id
    const authed = !!(token || uid)
    if (!authed) return
    fetchConversations()
    // Refresh conversations every 10 seconds for real-time updates
    const interval = setInterval(fetchConversations, 10000)
    return () => clearInterval(interval)
  }, [user])

  // Fetch cart count from API
  useEffect(() => {
    const fetchCartCount = async () => {
      try {
        const token = localStorage.getItem('sportify_token')
        const uid = localStorage.getItem('sportify_user_id') || user?.id || user?.userId || user?._id
        if (!token && !uid) {
          setCartItemCount(0)
          return
        }
        
        const response = await apiService.getCart()
        if (response.success && response.data?.cart) {
          const cart = response.data.cart
          const items = cart.items || []
          // Count the number of items (not quantities)
          const itemCount = items.length
          setCartItemCount(itemCount)
        } else {
          setCartItemCount(0)
        }
      } catch (error) {
        console.error('Failed to fetch cart:', error)
        setCartItemCount(0)
      }
    }
    
    fetchCartCount()
    // Refresh cart count every 5 seconds to keep it updated
    const interval = setInterval(fetchCartCount, 5000)
    return () => clearInterval(interval)
  }, [user])

  const fetchConversations = async () => {
    try {
      setConversationsLoading(true)
      const token = localStorage.getItem('sportify_token')
      const uid = localStorage.getItem('sportify_user_id') || user?.id || user?.userId || user?._id
      if (!token && !uid) {
        setConversationsLoading(false)
        return
      }
      const response = await apiService.getUserConversations()
      if (response.success && response.data) {
        setConversations(response.data.conversations || [])
      }
    } catch (error) {
      console.error('Failed to fetch conversations:', error)
      setConversations([])
    } finally {
      setConversationsLoading(false)
    }
  }

  // Fetch AI recommendations when component mounts
  useEffect(() => {
    const fetchRecommendations = async () => {
      // Check for user ID in multiple places
      const userId = user?._id || user?.id || localStorage.getItem('sportify_user_id')
      
      if (!userId) {
        console.log('No user ID, skipping recommendations', { 
          userFromContext: user, 
          userIdFromStorage: localStorage.getItem('sportify_user_id') 
        })
        return
      }

      setLoadingRecommendations(true)
      try {
        console.log('Fetching recommendations for user:', userId)
        const response = await apiService.getRecommendedProducts(4)
        if (response.success && response.data?.products) {
          console.log('Recommendations received:', response.data.products.length, 'products')
          const normalized = (response.data.products || [])
            .filter((p) => {
              // Filter out ended auctions
              if (p.auction?.isAuction === true) {
                // If auction status is 'ended', exclude it
                if (p.auction.status === 'ended') return false
                // If endTime has passed, exclude it
                if (p.auction.endTime && new Date(p.auction.endTime) < new Date()) return false
              }
              return true
            })
            .map((p) => {
              const stockVal = typeof p.stock === 'number' ? p.stock : Number(p.stock || 0)
              const inStockVal = stockVal > 0
              // For auction items, set special status
              const isAuction = p.auction?.isAuction === true && p.auction.status !== 'ended'
              const stockStatusVal = isAuction 
                ? 'bidding' 
                : (stockVal > 0 ? 'in-stock' : 'out-of-stock')
              return { ...p, stock: stockVal, inStock: inStockVal, stockStatus: stockStatusVal, isAuction }
            })
          setRecommendedProducts(normalized)
        } else {
          console.log('No recommendations available:', response.data?.message)
          setRecommendedProducts([])
        }
      } catch (error) {
        console.error('Failed to fetch recommendations:', error)
        setRecommendedProducts([])
      } finally {
        setLoadingRecommendations(false)
      }
    }

    fetchRecommendations()
  }, [user?._id, user?.id])

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const catsResp = await apiService.getCategories()
        const cats = catsResp?.success ? (catsResp.data?.categories || []) : []
        setCategories(cats)
      } finally {
        setCategoriesLoading(false)
      }
    }
    loadHomeData()
  }, [recommendedProducts])

  // Fetch store images on component mount
  useEffect(() => {
    const fetchStoreImages = async () => {
      setLoadingStoreImages(true)
      try {
        const response = await apiService.getStoreImages()
        console.log('Store images response:', response)
        
        // Handle different response structures
        let images = []
        if (response.success && response.data) {
          images = response.data.images || []
        } else if (response.images) {
          images = response.images
        } else if (Array.isArray(response)) {
          images = response
        }
        
        // Process media URLs and create a map by sectionId
        const imagesMap = {}
        images.forEach(img => {
          const processUrl = (url) => {
            if (!url) return null
            
            // If it's already a full URL (Cloudinary or external), use as-is
            if (url.startsWith('http://') || url.startsWith('https://')) {
              return url
            }
            
            // If it's a local path, construct full URL
            const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
            if (url.startsWith('/uploads')) {
              return `${apiBaseUrl}${url}`
            } else if (!url.startsWith('/')) {
              return `${apiBaseUrl}/uploads/store-images/${url}`
            } else {
              return `${apiBaseUrl}${url}`
            }
          }
          
          const imageUrl = processUrl(img.imageUrl)
          const videoUrl = processUrl(img.videoUrl)
          const mediaType = img.mediaType || (videoUrl ? 'video' : 'image')
          
          if (imageUrl || videoUrl) {
            imagesMap[img.sectionId] = {
              imageUrl,
              videoUrl,
              mediaType
            }
          }
        })
        
        setStoreImages(imagesMap)
      } catch (err) {
        console.error('Error fetching store images:', err)
        // Keep empty object, will use fallback images
        setStoreImages({})
      } finally {
        setLoadingStoreImages(false)
      }
    }
    
    fetchStoreImages()
  }, [])

  // Auto-advance promotional slider
  useEffect(() => {
    const interval = setInterval(() => {
      setActivePromoSlide((prev) => (prev === 4 ? 0 : prev + 1))
    }, 5000) // Change slide every 5 seconds
    
    return () => clearInterval(interval)
  }, [])

  // Scroll slider cards when active slide changes
  useEffect(() => {
    if (promoSliderRef.current) {
      const cardWidth = 320 // w-80 = 320px
      const gap = 24 // gap-6 = 24px
      const scrollPosition = activePromoSlide * (cardWidth + gap)
      promoSliderRef.current.scrollTo({
        left: scrollPosition,
        behavior: 'smooth'
      })
    }
  }, [activePromoSlide])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false)
      }
    }

    if (showProfileDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showProfileDropdown])

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 bg-white border-b border-gray-200 z-50">
        <div className="container mx-auto px-4 py-2">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div 
              onClick={() => onNavigateToProducts && onNavigateToProducts()}
              className="cursor-pointer flex items-center justify-center flex-shrink-0"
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
            </div>

            {/* Search Bar */}
            <div className="flex-1 mx-8 max-w-2xl">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && searchQuery.trim()) {
                      trackEvent('search', { metadata: { searchKeyword: searchQuery.trim() } })
                      if (onNavigateToProducts) {
                        onNavigateToProducts(null, searchQuery.trim())
                      }
                    }
                  }}
                  placeholder="Search products, categories, or brands"
                  className="w-full px-4 py-2 pl-10 pr-10 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
                  style={{
                    borderColor: 'rgb(34, 197, 94)',
                    '--focus-ring-color': 'rgb(34, 197, 94)'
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
                <svg
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                {searchQuery.trim() && (
                  <button
                    onClick={() => {
                      trackEvent('search', { metadata: { searchKeyword: searchQuery.trim() } })
                      if (onNavigateToProducts) {
                        onNavigateToProducts(null, searchQuery.trim())
                      }
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-sportify-green hover:text-sportify-green/80 transition-colors"
                    aria-label="Search"
                  >
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            {/* Right Icons */}
            <div className="flex items-center gap-4">
              {/* Shopping Cart */}
              <div className="relative cursor-pointer" onClick={onNavigateToCart}>
                <FaShoppingCart 
                  className="h-7 w-7 hover:opacity-80 transition-opacity"
                  style={{ color: 'rgb(34, 197, 94)' }}
                />
                {cartItemCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {cartItemCount}
                  </span>
                )}
              </div>

              {/* Messages */}
              <div className="relative">
                <FaComment 
                  onClick={() => {
                    setShowMessageInbox(true)
                    if (showNotificationPanel) setShowNotificationPanel(false)
                  }}
                  className="h-7 w-7 cursor-pointer hover:opacity-80 transition-opacity"
                  style={{ color: 'rgb(34, 197, 94)' }}
                />
                {(() => {
                  const totalUnreadMessages = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0)
                  return totalUnreadMessages > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-lg animate-pulse">
                      {totalUnreadMessages > 99 ? '99+' : totalUnreadMessages}
                    </span>
                  )
                })()}
              </div>

              {/* Notifications */}
              <div className="relative">
                <div 
                  className="cursor-pointer"
                  onClick={() => {
                    setShowNotificationPanel(!showNotificationPanel)
                    if (showMessageInbox) setShowMessageInbox(false)
                  }}
                >
                  <FaBell 
                    className="h-7 w-7 hover:opacity-80 transition-opacity"
                    style={{ color: 'rgb(34, 197, 94)' }}
                  />
                  {(() => {
                    const unreadNotifications = notifications.filter(n => !n.read)
                    const orderNotifications = unreadNotifications.filter(n => 
                      n.type === 'order-placed' || 
                      n.type === 'order-updated' || 
                      n.type === 'order-shipped' || 
                      n.type === 'order-delivered' || 
                      n.type === 'order-cancelled'
                    )
                    const totalUnread = notificationCount > 0 ? notificationCount : unreadNotifications.length
                    return totalUnread > 0 && (
                      <span className={`absolute -top-2 -right-2 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-lg ${
                        orderNotifications.length > 0 ? 'bg-orange-500 animate-pulse' : 'bg-red-500'
                      }`}>
                        {totalUnread > 99 ? '99+' : totalUnread}
                      </span>
                    )
                  })()}
                </div>
                <NotificationPanel
                  isOpen={showNotificationPanel}
                  onClose={() => setShowNotificationPanel(false)}
                  notifications={notifications}
                  onNotificationClick={onNotificationClick}
                  onMarkAllAsRead={onMarkAllNotificationsAsRead}
                />
              </div>

              {/* Profile with Dropdown */}
              <div className="relative" ref={profileDropdownRef}>
                <div className="cursor-pointer" onClick={() => setShowProfileDropdown(!showProfileDropdown)}>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                    <FaUser 
                      className="h-7 w-7"
                      style={{ color: 'rgb(34, 197, 94)' }}
                    />
                  </div>
                </div>

                {/* Dropdown Menu */}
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
                      <FaSignOutAlt className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

        {/* Hero Section */}
        <section className="relative w-full h-[500px] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent z-10"></div>
          {(() => {
            const media = getStoreMedia('hero', defaultHeroImg)
            return media.type === 'video' ? (
              <video
                src={media.url}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none'
                  const img = document.createElement('img')
                  img.src = defaultHeroImg
                  img.className = 'w-full h-full object-cover'
                  e.target.parentElement.appendChild(img)
                }}
              />
            ) : (
              <img
                src={media.url}
                alt="Athlete running"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.src = defaultHeroImg
                }}
              />
            )
          })()}
          <div className="absolute inset-0 z-20 flex items-center justify-start px-12">
            <div className="text-left max-w-2xl">
              <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
                Discover Your Perfect Gear
              </h2>
              <p className="text-lg md:text-xl text-white/90 mb-6">
                Premium sports equipment for every athlete.
              </p>
              <button 
                onClick={() => {
                  if (onNavigateToProducts) {
                    onNavigateToProducts(null)
                  }
                }}
                className="text-white px-8 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                Shop Now
              </button>
            </div>
          </div>
        </section>

        <section id="categories-section" className="container mx-auto px-4 py-8">
          <style>{`
            .categories-scrollbar::-webkit-scrollbar {
              height: 8px;
            }
            .categories-scrollbar::-webkit-scrollbar-track {
              background: #e5e7eb;
              border-radius: 10px;
            }
            .categories-scrollbar::-webkit-scrollbar-thumb {
              background: rgb(34, 197, 94);
              border-radius: 10px;
            }
            .categories-scrollbar::-webkit-scrollbar-thumb:hover {
              background: rgb(28, 163, 78);
            }
          `}</style>
          <div
            ref={categoriesScrollRef}
            className="categories-scrollbar flex items-center overflow-x-auto gap-6 pb-4 scroll-smooth"
            style={{ 
              scrollbarWidth: 'thin',
              scrollbarColor: 'rgb(34, 197, 94) #e5e7eb'
            }}
          >
            {[
              { name: 'All Categories', isAllCategories: true },
              ...categories
            ].map((category) => {
              // Get icon component from iconMap, with error handling
              let Icon = null
              if (category.iconKey) {
                try {
                  Icon = iconMap[category.iconKey]
                  if (!Icon && import.meta.env.DEV) {
                    console.warn(`Icon "${category.iconKey}" not found in iconMap for category "${category.name}"`)
                  }
                } catch (error) {
                  console.warn(`Error loading icon ${category.iconKey}:`, error)
                }
              } else if (import.meta.env.DEV) {
                console.log(`Category "${category.name}" has no iconKey`)
              }
              
              return (
                <div
                  key={category.name}
                  onClick={() => {
                    if (category.isAllCategories) {
                      if (onNavigateToProducts) {
                        onNavigateToProducts(null)
                      }
                    } else {
                      handleCategoryClick(category.name)
                    }
                  }}
                  className="flex flex-col items-center gap-2 min-w-[100px] cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center">
                    {category.isAllCategories ? (
                      <svg
                        className="w-12 h-12"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        style={{ color: 'rgb(34, 197, 94)' }}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                        />
                      </svg>
                    ) : Icon ? (
                      <Icon size={32} color="rgb(34, 197, 94)" />
                    ) : (
                      <span className="text-2xl">🏅</span>
                    )}
                  </div>
                  <span className="text-sm font-medium text-gray-700 text-center">
                    {category.name}
                  </span>
                </div>
              )
            })}
          </div>
        </section>

      {/* Recommended For You - AI Powered */}
      <section className="container mx-auto px-4 py-8">
        <h3 className="text-2xl font-bold text-gray-800 mb-6">Recommended For You</h3>
        {loadingRecommendations ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sportify-green"></div>
            <span className="ml-3 text-gray-600">Loading AI recommendations...</span>
          </div>
        ) : recommendedProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {recommendedProducts.map((product, index) => {
              // Get first product image or use placeholder
              // Backend formatProductImages provides full URL in productImages[0].url
              // Seller-uploaded images are stored in productImages array with path, then formatted to url
              let productImage = null;
              if (product.productImages && product.productImages.length > 0) {
                const firstImage = product.productImages[0];
                // Priority 1: Use url if available (from formatProductImages in backend)
                if (firstImage.url) {
                  productImage = firstImage.url;
                } 
                // Priority 2: Construct URL from path (for seller-uploaded images)
                else if (firstImage.path) {
                  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
                  // Path format: "uploads/products/filename.jpg" or "/uploads/products/filename.jpg"
                  const path = firstImage.path.startsWith('/') ? firstImage.path : `/${firstImage.path}`;
                  productImage = `${baseUrl}${path}`;
                }
                // Debug logging (only in development)
                if (!productImage && import.meta.env.DEV) {
                  console.warn('⚠️ No product image URL found for product:', product.productTitle, {
                    firstImage,
                    productImages: product.productImages
                  });
                }
              } else if (import.meta.env.DEV) {
                console.warn('⚠️ No product images array for product:', product.productTitle);
              }
              
              // Calculate discount
              const originalPrice = product.price || 0
              const finalPrice = product.finalPrice ?? originalPrice
              const discountValue = product.discount?.value || 0
              const hasDiscount = (discountValue > 0 || finalPrice < originalPrice) && originalPrice > 0
              let discountPercent = discountValue
              if (hasDiscount && discountValue === 0 && finalPrice < originalPrice) {
                discountPercent = Math.round(((originalPrice - finalPrice) / originalPrice) * 100)
              }
              
              // Format price
              const formattedPrice = finalPrice 
                ? `$${finalPrice.toFixed(2)}`
                : '$0.00';
              const formattedOriginalPrice = hasDiscount 
                ? `$${originalPrice.toFixed(2)}`
                : null;
              const discountText = hasDiscount 
                ? `-${discountPercent}%`
                : null;
              
              return (
            <div
                  key={product._id || index}
              className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow flex flex-col h-full"
            >
              <div 
                className="h-48 bg-gray-200 overflow-hidden relative cursor-pointer"
                onClick={() => {
                      if (onNavigateToProductDetail && product._id) {
                        onNavigateToProductDetail(product._id)
                  }
                }}
              >
                    {/* AI Recommended Badge - Only show for actual AI recommendations */}
                    {product.isAIRecommended && (
                      <div className="absolute top-2 right-2 z-10 bg-sportify-green text-white text-xs font-semibold px-2 py-1 rounded-full shadow-md">
                        AI Recommended
                      </div>
                    )}
                    {productImage ? (
                  <img
                        src={productImage}
                        alt={product.productTitle}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = appLogo
                      e.target.onerror = null
                    }}
                    onLoad={() => {
                      // Hide placeholder when image loads successfully
                      const placeholder = document.querySelector(`[data-product-placeholder="${product._id || index}"]`);
                      if (placeholder) {
                        placeholder.style.display = 'none';
                      }
                    }}
                  />
                ) : null}
                <div
                  data-product-placeholder={product._id || index}
                  className={`${
                        productImage ? 'hidden' : 'flex'
                  } items-center justify-center w-full h-full bg-gray-100`}
                >
                  <span className="text-gray-400">Product Image</span>
                </div>
              </div>
              <div className="p-4 flex flex-col flex-grow">
                <h4 
                  className="font-semibold text-gray-800 mb-2 cursor-pointer hover:text-sportify-green transition-colors line-clamp-2"
                  onClick={() => {
                        if (onNavigateToProductDetail && product._id) {
                          onNavigateToProductDetail(product._id)
                    }
                  }}
                >
                      {product.productTitle}
                </h4>
                <div className="flex items-center gap-1 mb-2">
                  {[...Array(5)].map((_, i) => (
                    <svg
                      key={i}
                      className="w-4 h-4 text-yellow-400 fill-current"
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <p className="text-xl font-bold text-gray-900">{formattedPrice}</p>
                        {formattedOriginalPrice && (
                          <span className="text-sm text-gray-400 line-through">{formattedOriginalPrice}</span>
                        )}
                        {discountText && (
                          <span className="bg-red-500 text-white text-xs px-2 py-1 rounded font-semibold">
                            {discountText}
                          </span>
                        )}
                      </div>
                      {product.stockStatus === 'bidding' ? (
                        <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded font-semibold">
                          Bidding Item
                        </span>
                      ) : product.stockStatus === 'out-of-stock' || !product.inStock || (product.stock !== undefined && product.stock === 0) ? (
                        <span className="bg-red-500 text-white text-xs px-2 py-1 rounded font-semibold">
                          Out of Stock
                        </span>
                      ) : null}
                    </div>
                {/* Buttons container - aligned at bottom */}
                <div className="mt-auto space-y-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      if (onNavigateToVR) {
                            const productForVR = {
                              id: product._id,
                              name: product.productTitle,
                              price: formattedPrice,
                              imageUrl: productImage,
                              category: product.category,
                              brand: product.brand,
                              seller: product.sellerId ? {
                                name: product.sellerId.fullName || 'Seller',
                                  rating: 4.8,
                                  reviews: 125
                              } : {
                                name: 'Seller',
                              rating: 4.8,
                              reviews: 125
                            }
                          }
                        onNavigateToVR(productForVR)
                      }
                    }}
                    className="w-full flex items-center justify-center gap-2 text-sm cursor-pointer py-2 px-3 rounded-lg transition-colors"
                    style={{ 
                      color: 'rgb(34, 197, 94)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)'
                      e.currentTarget.style.color = 'rgb(28, 163, 78)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent'
                      e.currentTarget.style.color = 'rgb(34, 197, 94)'
                    }}
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                    </svg>
                    <span>View in AR</span>
                  </button>
                  {product.stockStatus === 'bidding' || product.isAuction ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        if (onNavigateToLiveAuctions) {
                          onNavigateToLiveAuctions()
                        }
                      }}
                      className="w-full py-2 px-4 rounded-lg font-medium bg-blue-500 text-white hover:opacity-90 transition-opacity"
                    >
                      View Auction
                    </button>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        const productToAdd = {
                          id: product._id,
                          name: product.productTitle,
                          price: product.finalPrice || product.price,
                          priceNum: product.finalPrice || product.price,
                          imageUrl: productImage,
                          brand: product.brand,
                          category: product.category,
                          condition: product.condition,
                          stock: product.stock || 0,
                          inStock: product.inStock !== undefined ? product.inStock : (product.stock || 0) > 0,
                          stockStatus: product.stockStatus || ((product.stock || 0) > 0 ? 'in-stock' : 'out-of-stock'),
                          seller: product.sellerId ? {
                            name: product.sellerId.fullName || 'Seller',
                            rating: 4.8
                          } : {
                            name: 'Seller',
                            rating: 4.8
                          }
                        }
                        setSelectedProductForCart(productToAdd)
                        setShowAddToCartModal(true)
                      }}
                      disabled={product.stockStatus === 'out-of-stock' || !product.inStock || (product.stock !== undefined && product.stock === 0)}
                      className={`w-full py-2 px-4 rounded-lg font-medium transition-all ${
                        product.stockStatus === 'out-of-stock' || !product.inStock || (product.stock !== undefined && product.stock === 0)
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'text-white'
                      }`}
                      style={
                        product.stockStatus === 'out-of-stock' || !product.inStock || (product.stock !== undefined && product.stock === 0)
                          ? {}
                          : { 
                              backgroundColor: 'rgb(34, 197, 94)'
                            }
                      }
                      onMouseEnter={(e) => {
                        if (!e.currentTarget.disabled) {
                          e.currentTarget.style.backgroundColor = 'rgb(28, 163, 78)'
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!e.currentTarget.disabled) {
                          e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)'
                        }
                      }}
                    >
                      {product.stockStatus === 'out-of-stock' || !product.inStock || (product.stock !== undefined && product.stock === 0) ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                  )}
                </div>
              </div>
            </div>
              )
            })}
        </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            <p>No recommendations available at the moment.</p>
            <p className="text-sm mt-2">Check back soon for personalized product suggestions!</p>
          </div>
        )}
      </section>

      {/* Featured Event Hero Section */}
      {featuredEvents.length > 0 && (
        <section className="container mx-auto px-4 py-8">
          {featuredEvents[0] && (
            <div 
              className="relative h-96 rounded-2xl overflow-hidden shadow-2xl cursor-pointer group"
              onClick={() => {
                if (featuredEvents[0].bookingUrl) {
                  window.open(featuredEvents[0].bookingUrl, '_blank', 'noopener,noreferrer')
                }
              }}
            >
              {(() => {
                const media = featuredEvents[0].image 
                  ? { type: 'image', url: featuredEvents[0].image }
                  : getStoreMedia('live-events', defaultPromoEventsImg)
                return media.type === 'video' ? (
                  <video
                    src={media.url}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      e.target.style.display = 'none'
                      const img = document.createElement('img')
                      img.src = defaultPromoEventsImg
                      img.className = 'absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500'
                      e.target.parentElement.appendChild(img)
                    }}
                  />
                ) : (
                  <img
                    src={media.url}
                    alt={featuredEvents[0].name}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      e.target.src = defaultPromoEventsImg
                    }}
                  />
                )
              })()}
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-transparent"></div>
              
              {/* Featured Badge */}
              <div className="absolute top-6 left-6">
                <span className="bg-sportify-green text-white px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-wide">
                  Featured Event
                </span>
              </div>

              {/* Event Details */}
              <div className="absolute bottom-0 left-0 right-0 p-8">
                <h2 className="text-4xl font-bold text-white mb-3">{featuredEvents[0].name}</h2>
                <p className="text-white text-lg mb-6 flex items-center gap-4">
                  <span className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {featuredEvents[0].date}
                  </span>
                  <span className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {featuredEvents[0].venue}, {featuredEvents[0].city}
                  </span>
                </p>
                <a
                  href={featuredEvents[0].bookingUrl || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-block bg-sportify-green text-white px-8 py-3 rounded-lg font-semibold hover:bg-green-600 transition-colors shadow-lg"
                >
                  Book Now
                </a>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Upcoming Events Section */}
      {upcomingEvents.length > 0 && (
        <section className="container mx-auto px-4 py-8 bg-gray-50">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-3xl font-bold text-gray-900">Upcoming Events</h2>
            <button
              onClick={onNavigateToLiveEvents}
              className="text-sportify-green hover:text-green-600 font-medium flex items-center gap-2"
            >
              View All
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingEvents.slice(0, 6).map((event) => (
              <div
                key={event.id}
                className="bg-white rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2"
              >
                {/* Event Image */}
                <div className="relative h-48 bg-gradient-to-br from-sportify-green/20 to-sportify-green/40 overflow-hidden">
                  {event.image ? (
                    <img
                      src={event.image}
                      alt={event.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none'
                        e.target.parentElement.classList.add('bg-gradient-to-br', 'from-sportify-green', 'to-green-600')
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <svg className="w-16 h-16 text-white opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                  <div className="absolute top-4 right-4">
                    <span className="bg-white/90 backdrop-blur-sm text-sportify-green px-3 py-1 rounded-full text-xs font-bold uppercase">
                      Live
                    </span>
                  </div>
                </div>

                {/* Event Details */}
                <div className="p-5">
                  <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2 min-h-[3rem]">
                    {event.name}
                  </h3>
                  
                  {/* Event Info */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-gray-600 text-sm">
                      <svg className="w-4 h-4 text-sportify-green" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span>{event.date}</span>
                      {event.time && event.time !== 'Time TBA' && (
                        <span className="text-gray-400">• {event.time}</span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 text-gray-600 text-sm">
                      <svg className="w-4 h-4 text-sportify-green" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span className="truncate">{event.venue}, {event.city}{event.state ? `, ${event.state}` : ''}</span>
                    </div>
                  </div>

                  {/* Book Ticket Button */}
                  <a
                    href={event.bookingUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-sportify-green text-white px-6 py-3 rounded-xl font-semibold hover:bg-green-600 transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-lg transform hover:scale-105"
                  >
                    <span>Book Ticket</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Promotional Cards Slider */}
      <section className="container mx-auto px-4 py-12">
        {/* Background that changes with active slide */}
        <div className="relative h-[500px] rounded-2xl overflow-hidden mb-8 shadow-2xl">
          {(() => {
            const promoCards = [
              { id: 'live-auctions', sectionId: 'live-auctions', defaultImg: defaultPromoAuctionsImg },
              { id: 'vr-experience', sectionId: 'vr-experience', defaultImg: defaultPromoVRImg },
              { id: 'swap-products', sectionId: 'swap-products', defaultImg: defaultPromoSwapImg },
              { id: 'live-events', sectionId: 'live-events', defaultImg: defaultPromoEventsImg },
              { id: 'charity', sectionId: 'charity', defaultImg: defaultPromoCharityImg }
            ]
            const activeCard = promoCards[activePromoSlide]
            const media = getStoreMedia(activeCard.sectionId, activeCard.defaultImg)
            
            return media.type === 'video' ? (
              <video
                key={activePromoSlide}
                src={media.url}
                autoPlay
                loop
                muted
                playsInline
                className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-in-out"
                onError={(e) => {
                  e.target.style.display = 'none'
                  const img = document.createElement('img')
                  img.src = activeCard.defaultImg
                  img.className = 'absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-in-out'
                  e.target.parentElement.appendChild(img)
                }}
              />
            ) : (
              <img
                key={activePromoSlide}
                src={media.url}
                alt={activeCard.id}
                className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-in-out"
                onError={(e) => {
                  e.target.src = activeCard.defaultImg
                }}
              />
            )
          })()}
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/60 to-black/40"></div>
        </div>

        {/* Slider Cards */}
        <div className="relative">
          <style>{`
            .promo-slider::-webkit-scrollbar {
              display: none;
            }
            .promo-slider {
              -ms-overflow-style: none;
              scrollbar-width: none;
            }
            .promo-card {
              transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
            }
            .promo-card:hover {
              transform: translateY(-4px);
            }
            .promo-card.active {
              transform: scale(1.03) translateY(-4px);
            }
          `}</style>
          <div 
            ref={promoSliderRef}
            className="promo-slider flex overflow-x-auto gap-6 pb-6 scroll-smooth snap-x snap-mandatory px-2"
          >
            {/* Live Auctions */}
            <div 
              onClick={() => {
                setActivePromoSlide(0)
                if (onNavigateToLiveAuctions) onNavigateToLiveAuctions()
              }}
              className={`promo-card relative h-72 w-80 flex-shrink-0 rounded-xl overflow-hidden cursor-pointer group shadow-lg ${
                activePromoSlide === 0 ? 'active shadow-2xl' : 'hover:shadow-xl'
              }`}
              style={activePromoSlide === 0 ? { 
                boxShadow: '0 0 0 4px rgba(34, 197, 94, 0.8)',
                outline: 'none'
              } : {}}
            >
              {(() => {
                const media = getStoreMedia('live-auctions', defaultPromoAuctionsImg)
                return media.type === 'video' ? (
                  <video
                    src={media.url}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none'
                      const img = document.createElement('img')
                      img.src = defaultPromoAuctionsImg
                      img.className = 'absolute inset-0 w-full h-full object-cover'
                      e.target.parentElement.appendChild(img)
                    }}
                  />
                ) : (
                  <img
                    src={media.url}
                    alt="Live Auctions"
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = defaultPromoAuctionsImg
                    }}
                  />
                )
              })()}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-black/20"></div>
              <div className="absolute inset-0 z-10 flex flex-col justify-center items-center text-white p-6">
                <div className="flex flex-col items-center text-center">
                  <h4 className="text-2xl font-bold mb-2 drop-shadow-lg">Live Auctions</h4>
                  <p className="text-center mb-5 leading-tight min-h-[1.5rem] text-white/90">Bid on exclusive items</p>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation()
                      if (onNavigateToLiveAuctions) onNavigateToLiveAuctions()
                    }}
                    className="bg-white text-gray-800 px-6 py-2.5 rounded-lg font-semibold hover:bg-gray-50 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    Auctions
                  </button>
                </div>
              </div>
            </div>

            {/* VR Experience */}
            <div 
              onClick={() => {
                setActivePromoSlide(1)
                if (onNavigateToVR) onNavigateToVR()
              }}
              className={`promo-card relative h-72 w-80 flex-shrink-0 rounded-xl overflow-hidden cursor-pointer group shadow-lg ${
                activePromoSlide === 1 ? 'active shadow-2xl' : 'hover:shadow-xl'
              }`}
              style={activePromoSlide === 1 ? { 
                boxShadow: '0 0 0 4px rgba(34, 197, 94, 0.8)',
                outline: 'none'
              } : {}}
            >
              {(() => {
                const media = getStoreMedia('vr-experience', defaultPromoVRImg)
                return media.type === 'video' ? (
                  <video
                    src={media.url}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none'
                      const img = document.createElement('img')
                      img.src = defaultPromoVRImg
                      img.className = 'absolute inset-0 w-full h-full object-cover'
                      e.target.parentElement.appendChild(img)
                    }}
                  />
                ) : (
                  <img
                    src={media.url}
                    alt="VR Experience"
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = defaultPromoVRImg
                    }}
                  />
                )
              })()}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-black/20"></div>
              <div className="absolute inset-0 z-10 flex flex-col justify-center items-center text-white p-6">
                <div className="flex flex-col items-center text-center">
                  <h4 className="text-2xl font-bold mb-2 drop-shadow-lg">VR Experience</h4>
                  <p className="text-center mb-5 leading-tight min-h-[1.5rem] text-white/90">Try before you buy</p>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation()
                      if (onNavigateToVR) onNavigateToVR()
                    }}
                    className="bg-white text-gray-800 px-6 py-2.5 rounded-lg font-semibold hover:bg-gray-50 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    Explore VR
                  </button>
                </div>
              </div>
            </div>

            {/* Swap Products */}
            <div 
              onClick={() => {
                setActivePromoSlide(2)
                if (onNavigateToExchangePortal) {
                  onNavigateToExchangePortal()
                } else if (onNavigateToExchange) {
                  onNavigateToExchange()
                }
              }}
              className={`promo-card relative h-72 w-80 flex-shrink-0 rounded-xl overflow-hidden cursor-pointer group shadow-lg ${
                activePromoSlide === 2 ? 'active shadow-2xl' : 'hover:shadow-xl'
              }`}
              style={activePromoSlide === 2 ? { 
                boxShadow: '0 0 0 4px rgba(34, 197, 94, 0.8)',
                outline: 'none'
              } : {}}
            >
              {(() => {
                const media = getStoreMedia('swap-products', defaultPromoSwapImg)
                return media.type === 'video' ? (
                  <video
                    src={media.url}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none'
                      const img = document.createElement('img')
                      img.src = defaultPromoSwapImg
                      img.className = 'absolute inset-0 w-full h-full object-cover'
                      e.target.parentElement.appendChild(img)
                    }}
                  />
                ) : (
                  <img
                    src={media.url}
                    alt="Swap Products"
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = defaultPromoSwapImg
                    }}
                  />
                )
              })()}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-black/20"></div>
              <div className="absolute inset-0 z-10 flex flex-col justify-center items-center text-white p-6">
                <div className="flex flex-col items-center text-center">
                  <h4 className="text-2xl font-bold mb-2 drop-shadow-lg">Swap Products</h4>
                  <p className="text-center mb-5 leading-tight min-h-[1.5rem] text-white/90">Trade your gear for new ones</p>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation()
                      if (onNavigateToExchangePortal) {
                        onNavigateToExchangePortal()
                      } else if (onNavigateToExchange) {
                        onNavigateToExchange()
                      }
                    }}
                    className="bg-white text-gray-800 px-6 py-2.5 rounded-lg font-semibold hover:bg-gray-50 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    Swap
                  </button>
                </div>
              </div>
            </div>

            {/* Live Events */}
            <div 
              onClick={() => {
                setActivePromoSlide(3)
                if (onNavigateToLiveEvents) onNavigateToLiveEvents()
              }}
              className={`promo-card relative h-72 w-80 flex-shrink-0 rounded-xl overflow-hidden cursor-pointer group shadow-lg ${
                activePromoSlide === 3 ? 'active shadow-2xl' : 'hover:shadow-xl'
              }`}
              style={activePromoSlide === 3 ? { 
                boxShadow: '0 0 0 4px rgba(34, 197, 94, 0.8)',
                outline: 'none'
              } : {}}
            >
              {(() => {
                const media = getStoreMedia('live-events', defaultPromoEventsImg)
                return media.type === 'video' ? (
                  <video
                    src={media.url}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none'
                      const img = document.createElement('img')
                      img.src = defaultPromoEventsImg
                      img.className = 'absolute inset-0 w-full h-full object-cover'
                      e.target.parentElement.appendChild(img)
                    }}
                  />
                ) : (
                  <img
                    src={media.url}
                    alt="Live Events"
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = defaultPromoEventsImg
                    }}
                  />
                )
              })()}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-black/20"></div>
              <div className="absolute inset-0 z-10 flex flex-col justify-center items-center text-white p-6">
                <div className="flex flex-col items-center text-center">
                  <h4 className="text-2xl font-bold mb-2 drop-shadow-lg">Live Events</h4>
                  <p className="text-center mb-5 leading-tight min-h-[1.5rem] text-white/90">Join exciting sports events</p>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation()
                      if (onNavigateToLiveEvents) onNavigateToLiveEvents()
                    }}
                    className="bg-white text-gray-800 px-6 py-2.5 rounded-lg font-semibold hover:bg-gray-50 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    Explore Events
                  </button>
                </div>
              </div>
            </div>

            {/* Charity Sports Gear */}
            <div 
              onClick={() => {
                setActivePromoSlide(4)
                // Add navigation handler for charity if needed
              }}
              className={`promo-card relative h-72 w-80 flex-shrink-0 rounded-xl overflow-hidden cursor-pointer group shadow-lg ${
                activePromoSlide === 4 ? 'active shadow-2xl' : 'hover:shadow-xl'
              }`}
              style={activePromoSlide === 4 ? { 
                boxShadow: '0 0 0 4px rgba(34, 197, 94, 0.8)',
                outline: 'none'
              } : {}}
            >
              {(() => {
                const media = getStoreMedia('charity', defaultPromoCharityImg)
                return media.type === 'video' ? (
                  <video
                    src={media.url}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none'
                      const img = document.createElement('img')
                      img.src = defaultPromoCharityImg
                      img.className = 'absolute inset-0 w-full h-full object-cover'
                      e.target.parentElement.appendChild(img)
                    }}
                  />
                ) : (
                  <img
                    src={media.url}
                    alt="Charity Sports Gear"
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = defaultPromoCharityImg
                    }}
                  />
                )
              })()}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-black/20"></div>
              <div className="absolute inset-0 z-10 flex flex-col justify-center items-center text-white p-6">
                <div className="flex flex-col items-center text-center">
                  <h4 className="text-2xl font-bold mb-2 drop-shadow-lg">Charity Sports Gear</h4>
                  <p className="text-center mb-5 leading-tight min-h-[1.5rem] text-white/90">Support the cause</p>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation()
                      if (onNavigateToDonation) {
                        onNavigateToDonation()
                      }
                    }}
                    className="bg-white text-gray-800 px-6 py-2.5 rounded-lg font-semibold hover:bg-gray-50 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    Donate Now
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Dots */}
          <div className="flex justify-center gap-3 mt-6">
            {[0, 1, 2, 3, 4].map((index) => (
              <button
                key={index}
                onClick={() => setActivePromoSlide(index)}
                className={`h-2.5 rounded-full transition-all duration-300 ease-in-out ${
                  activePromoSlide === index 
                    ? 'w-10 shadow-md' 
                    : 'bg-gray-300 w-2.5 hover:bg-gray-400 hover:w-4'
                }`}
                style={activePromoSlide === index ? { 
                  backgroundColor: 'rgb(34, 197, 94)'
                } : {}}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Action Buttons */}
      <section className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={onNavigateToSellerSignUp || onNavigateToSignUp}
            className="flex flex-col items-center gap-3 p-6 bg-white rounded-lg hover:bg-gray-50 transition-all duration-200 border border-gray-200 shadow-sm hover:shadow-md"
          >
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}
            >
              <FaShoppingCart 
                size={32}
                style={{ color: 'rgb(34, 197, 94)' }}
              />
            </div>
            <span className="text-sm font-medium text-gray-700">Sell Product</span>
          </button>
          <button
            onClick={onNavigateToVR}
            className="flex flex-col items-center gap-3 p-6 bg-white rounded-lg hover:bg-gray-50 transition-all duration-200 border border-gray-200 shadow-sm hover:shadow-md"
          >
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}
            >
              <FaCube 
                size={32}
                style={{ color: 'rgb(34, 197, 94)' }}
              />
            </div>
            <span className="text-sm font-medium text-gray-700">Try AR/VR</span>
          </button>
          <button
            onClick={onNavigateToTrackOrder}
            className="flex flex-col items-center gap-3 p-6 bg-white rounded-lg hover:bg-gray-50 transition-all duration-200 border border-gray-200 shadow-sm hover:shadow-md"
          >
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}
            >
              <FaArrowRight 
                size={32}
                style={{ color: 'rgb(34, 197, 94)' }}
              />
            </div>
            <span className="text-sm font-medium text-gray-700">Track Orders</span>
          </button>
          <button
            onClick={() => {
              if (onNavigateToCommunity) {
                onNavigateToCommunity()
              }
            }}
            className="flex flex-col items-center gap-3 p-6 bg-white rounded-lg hover:bg-gray-50 transition-all duration-200 border border-gray-200 shadow-sm hover:shadow-md"
          >
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}
            >
              <FaUsers 
                size={32}
                style={{ color: 'rgb(34, 197, 94)' }}
              />
            </div>
            <span className="text-sm font-medium text-gray-700">Join Community</span>
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-800 text-white mt-12">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* About SPORTIFY */}
            <div>
              <div style={{ margin: 0, padding: 0, lineHeight: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img 
                  src={appLogo} 
                  alt="SPORTIFY Logo" 
                  className="object-contain"
                  style={{ 
                    height: '180px',
                    maxHeight: '190px',
                    maxWidth: '180px',
                    width: 'auto',
                    display: 'block',
                    background: 'transparent',
                    filter: 'brightness(0) invert(1)',
                    margin: 0,
                    padding: 0
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none'
                    const parent = e.target.parentElement
                    if (!parent.querySelector('.logo-fallback')) {
                      const fallback = document.createElement('h5')
                      fallback.className = 'logo-fallback font-semibold text-white text-2xl'
                      fallback.textContent = 'SPORTIFY'
                      parent.appendChild(fallback)
                    }
                  }}
                />
                <div className="text-white text-sm italic opacity-90" style={{ fontStyle: 'italic', whiteSpace: 'nowrap' }}>
                  "Your passion, our platform"
                </div>
              </div>
              <ul className="space-y-2 text-gray-300 mt-4">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Our Story
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Careers
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Press
                  </a>
                </li>
              </ul>
            </div>

            {/* Help & Support */}
            <div className="flex flex-col">
              <div style={{ height: '180px' }}></div>
              <h5 className="font-semibold mb-4">Help & Support</h5>
              <ul className="space-y-2 text-gray-300">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    FAQs
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Contact Us
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Shipping Info
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div className="flex flex-col">
              <div style={{ height: '180px' }}></div>
              <h5 className="font-semibold mb-4">Legal</h5>
              <ul className="space-y-2 text-gray-300">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Cookie Policy
                  </a>
                </li>
              </ul>
            </div>

            {/* Connect with Us */}
            <div className="flex flex-col">
              <div style={{ height: '180px' }}></div>
              <h5 className="font-semibold mb-4">Connect with Us</h5>
              <div className="flex gap-4 mb-4">
                {/* Facebook */}
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="Facebook"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </a>
                
                {/* Twitter */}
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="Twitter"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                  </svg>
                </a>
                
                {/* Instagram */}
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="Instagram"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                    <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z"/>
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                  </svg>
                </a>
                
                {/* LinkedIn */}
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="LinkedIn"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                </a>
              </div>
              <div className="flex items-center gap-2 bg-gray-700 px-3 py-2 rounded-lg">
                <svg
                  className="w-5 h-5 text-gray-300"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
                  />
                </svg>
                <select className="bg-gray-700 text-gray-300 border-none text-sm focus:outline-none cursor-pointer">
                  <option>English (US)</option>
                  <option>Spanish</option>
                  <option>French</option>
                  <option>German</option>
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-700 pt-8 text-center text-gray-400">
            <p>© 2024 SPORTIFY. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Message Inbox */}
      <MessageInbox
        isOpen={showMessageInbox}
        onClose={() => setShowMessageInbox(false)}
        onNavigateToChat={(conversationId, otherUserId, otherUserName, offerId) => {
          // If needed, can navigate to full chat screen
          setShowMessageInbox(false)
        }}
      />

      {/* Success Toast Notification */}
      {showCartSuccess && (
        <div className="fixed bottom-6 right-6 bg-green-500 text-white px-6 py-4 rounded-lg shadow-lg z-[60] flex items-center gap-3 animate-slide-up">
          <svg
            className="w-5 h-5"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
          <span className="font-medium">{addedProductName} added to cart!</span>
        </div>
      )}

      {/* Add to Cart Modal */}
      <AddToCartModal
        product={selectedProductForCart}
        isOpen={showAddToCartModal}
        onClose={() => {
          setShowAddToCartModal(false)
          setSelectedProductForCart(null)
        }}
        onAddToCart={(product, quantity) => {
          // Add to cart using context
          addToCart(product, quantity)
          // Also call the callback if provided
          if (onAddToCart) {
            onAddToCart(product, quantity)
          }
          setAddedProductName(product.name || product.productTitle)
          setShowCartSuccess(true)
          setTimeout(() => {
            setShowCartSuccess(false)
          }, 2000)
          // Refresh cart count after adding
          const fetchCartCount = async () => {
            try {
              const token = localStorage.getItem('sportify_token')
              const uid = localStorage.getItem('sportify_user_id') || user?.id || user?.userId || user?._id
              if (!token && !uid) return
              
              const response = await apiService.getCart()
              if (response.success && response.data?.cart) {
                const cart = response.data.cart
                const items = cart.items || []
                const itemCount = items.length
                setCartItemCount(itemCount)
              }
            } catch (error) {
              console.error('Failed to refresh cart count:', error)
            }
          }
          fetchCartCount()
        }}
      />
    </div>
  )
}

export default HomePage
