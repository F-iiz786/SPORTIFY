import { useState, useMemo, useEffect, useRef } from 'react'
import PlaceBidModal from './PlaceBidModal'
import NotificationPanel from './NotificationPanel'
import MessageInbox from './MessageInbox'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import apiService from '../services/api'
import { getFirstImageUrl } from '../utils/imageUtils'
import { FaShoppingCart, FaBell, FaUser, FaSignOutAlt, FaComment, FaArrowLeft } from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'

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
  FaStopwatch,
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
  GiBodyBalance,
} from 'react-icons/gi'

// Ionicons
import {
  IoFootball,
  IoBasketball,
  IoTennisball,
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

const LiveAuctionsPage = ({ onNavigateToHome, onNavigateToCart, onNavigateToAccountSettings, onNavigateToAuctionWin, onAuctionWon, notificationCount = 0, onNotificationClick, notifications = [], onNavigateToAuctionDetail, onLogout, onMarkAllNotificationsAsRead, onNavigateToProducts }) => {
  const { getCartCount } = useCart()
  const { user } = useAuth()
  const [selectedCategory, setSelectedCategory] = useState({ name: 'all', isAllCategories: true })
  const [searchQuery, setSearchQuery] = useState('')
  const [showBidModal, setShowBidModal] = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const [showMessageInbox, setShowMessageInbox] = useState(false)
  const [conversations, setConversations] = useState([])
  const [conversationsLoading, setConversationsLoading] = useState(true)
  const profileDropdownRef = useRef(null)
  const [auctionProducts, setAuctionProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [categories, setCategories] = useState([{ name: 'all', isAllCategories: true }]) // Start with 'all', will be populated from API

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

  // Fetch categories from API
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const resp = await apiService.getCategories()
        const cats = resp?.success ? (resp.data?.categories || []) : []
        // Store full category objects with iconKey
        setCategories([{ name: 'all', isAllCategories: true }, ...cats])
      } catch (e) {
        console.error('Failed to load categories:', e)
        setCategories([{ name: 'all', isAllCategories: true }])
      }
    }
    loadCategories()
  }, [])

  // Fetch auction products from API
  useEffect(() => {
    fetchAuctionProducts()
    // Poll for updates every 30 seconds
    const interval = setInterval(fetchAuctionProducts, 30000)
    return () => clearInterval(interval)
  }, [selectedCategory])

  const fetchAuctionProducts = async () => {
    try {
      setLoading(true)
      setError('')
      
      const params = {}
      const categoryName = selectedCategory?.name || selectedCategory || 'all'
      if (categoryName && categoryName !== 'all') {
        params.category = categoryName
      }
      // Don't filter by status on backend - we'll filter on frontend based on endTime
      
      const response = await apiService.getAuctionProducts(params)
      
      console.log('Auction API Response:', response)
      
      if (response.success && response.data) {
        const products = response.data.products || []
        console.log('Fetched products:', products.length)
        const now = new Date()
        
        // Transform products to auction items format
        const transformedProducts = await Promise.all(products.map(async (product) => {
          // Get product image URL using utility function
          const imageUrl = getFirstImageUrl(product.productImages, null, '/placeholder-image.png')
          
          // Get current bid - prefer auction.currentBid, fallback to API call, then startPrice
          let currentBid = product.auction?.currentBid || 0
          if (currentBid === 0) {
            try {
              const bidResponse = await apiService.getCurrentBid(product._id)
              if (bidResponse.success && bidResponse.data && bidResponse.data.currentBid) {
                currentBid = bidResponse.data.currentBid
              } else {
                // No bids yet, use start price
                currentBid = product.auction?.startPrice || 0
              }
            } catch (err) {
              // Use startPrice if API call fails
              currentBid = product.auction?.startPrice || 0
            }
          }
          
          // If still no bid, use start price
          if (currentBid === 0) {
            currentBid = product.auction?.startPrice || 0
          }
          
          const endTime = product.auction?.endTime ? new Date(product.auction.endTime) : null
          let timeRemainingStr = 'N/A'
          let isUpcoming = false
          let isEnded = false
          
          if (endTime) {
            const diffMs = endTime.getTime() - now.getTime()
            if (diffMs <= 0 || product.auction?.status === 'ended') {
              timeRemainingStr = 'Ended'
              isEnded = true
            } else {
              const totalMinutes = Math.floor(diffMs / 60000)
              const hoursLeft = Math.floor(totalMinutes / 60)
              const minutesLeft = totalMinutes % 60
              const daysLeft = Math.floor(totalMinutes / (60 * 24))
              
              if (daysLeft > 7) {
                isUpcoming = true
                timeRemainingStr = `${daysLeft} days`
              } else if (hoursLeft > 0) {
                timeRemainingStr = `${hoursLeft}h ${minutesLeft}m`
              } else {
                timeRemainingStr = `${minutesLeft}m`
              }
            }
          }
          
          return {
            id: product._id,
            title: product.productTitle,
            currentBid: currentBid > 0 ? `$${currentBid.toFixed(2)}` : `$${(product.auction?.startPrice || 0).toFixed(2)}`,
            timeRemaining: timeRemainingStr,
            category: product.category,
            imageUrl: imageUrl,
            brand: product.brand,
            isUpcoming: isUpcoming,
            isEnded: isEnded,
            endTime: endTime,
            product: product // Keep full product object for reference
          }
        }))
        
        // Filter out ended auctions - only show active auctions
        const filtered = transformedProducts.filter(item => !item.isEnded)
        
        console.log(`Filtered active auctions:`, filtered.length, 'out of', transformedProducts.length)
        setAuctionProducts(filtered)
      }
    } catch (err) {
      console.error('Failed to fetch auction products:', err)
      setError('Failed to load auction products. Please try again.')
      setAuctionProducts([]) // Clear products on error
    } finally {
      setLoading(false)
    }
  }

  // Filter items based on selected category and search query
  const filteredItems = useMemo(() => {
    let filtered = auctionProducts
    
    // Filter by category
    const categoryName = selectedCategory?.name || selectedCategory || 'all'
    if (categoryName && categoryName !== 'all') {
      filtered = filtered.filter(item => item.category === categoryName)
    }
    
    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(item => 
        item.title.toLowerCase().includes(query) ||
        item.brand?.toLowerCase().includes(query) ||
        item.category?.toLowerCase().includes(query)
      )
    }
    
    return filtered
  }, [selectedCategory, searchQuery, auctionProducts])

  const handlePlaceBid = (itemId) => {
    const item = filteredItems.find(i => i.id === itemId)
    if (item) {
      setSelectedItem(item)
      setShowBidModal(true)
    }
  }

  const handleConfirmBid = (bidData) => {
    console.log('Bid confirmed:', bidData)
    // In a real app, this would submit the bid to the server
  }

  const handleBidPlaced = async (bidData) => {
    // Refresh auction products to get updated bid data
    await fetchAuctionProducts()
    // Don't create notifications here - notifications are only created when seller ends the auction
  }

  // Fetch conversations for MessageInbox
  const fetchConversations = async () => {
    try {
      setConversationsLoading(true)
      const token = localStorage.getItem('sportify_token')
      const uid = localStorage.getItem('sportify_user_id') || user?.id || user?.userId || user?._id
      const authed = !!(token || uid)
      if (!authed) {
        setConversations([])
        setConversationsLoading(false)
        return
      }
      const response = await apiService.getUserConversations()
      if (response.success && response.data) {
        const convs = response.data.conversations || []
        setConversations(convs)
      }
    } catch (error) {
      console.error('Failed to fetch conversations:', error)
      setConversations([])
    } finally {
      setConversationsLoading(false)
    }
  }

  // Fetch conversations when component mounts
  useEffect(() => {
    fetchConversations()
    // Refresh conversations every 10 seconds for real-time updates
    const interval = setInterval(fetchConversations, 10000)
    return () => clearInterval(interval)
  }, [user])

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
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateToProducts) {
                    onNavigateToProducts()
                  } else if (onNavigateToHome) {
                    onNavigateToHome()
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="h-6 w-6" />
              </button>
              {/* Logo */}
              <div 
                onClick={() => onNavigateToProducts ? onNavigateToProducts() : (onNavigateToHome && onNavigateToHome())}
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
                    e.target.style.display = 'none'
                    const parent = e.target.parentElement
                    if (!parent.querySelector('.logo-fallback')) {
                      const fallback = document.createElement('h1')
                      fallback.className = 'logo-fallback text-2xl font-bold'
                      fallback.style.color = 'rgb(34, 197, 94)'
                      fallback.textContent = 'SPORTIFY'
                      parent.appendChild(fallback)
                    }
                  }}
                />
              </div>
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
                      if (onNavigateToProducts) {
                        onNavigateToProducts(null, searchQuery.trim())
                      }
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-80 transition-opacity"
                    style={{ color: 'rgb(34, 197, 94)' }}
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
                {getCartCount() > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {getCartCount()}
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
                    {onLogout && (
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
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Message Inbox */}
      {showMessageInbox && (
        <MessageInbox
          isOpen={showMessageInbox}
          onClose={() => setShowMessageInbox(false)}
        />
      )}

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6">
        {/* Page Title */}
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Live Auctions</h2>

        {/* Category Filters with Scrollbar */}
        <div className="mb-8">
          <div 
            className="flex items-center gap-3 overflow-x-auto pb-2"
            style={{
              scrollbarWidth: 'thin',
              scrollbarColor: '#9ca3af #f3f4f6',
              WebkitOverflowScrolling: 'touch'
            }}
          >
            {categories.map((category) => {
              const categoryName = category.name || category
              const isSelected = (selectedCategory?.name || selectedCategory) === categoryName
              
              // Get icon component from iconMap
              let Icon = null
              if (category.iconKey) {
                try {
                  Icon = iconMap[category.iconKey]
                  if (!Icon && import.meta.env.DEV) {
                    console.warn(`Icon "${category.iconKey}" not found in iconMap for category "${categoryName}"`)
                  }
                } catch (error) {
                  console.warn(`Error loading icon ${category.iconKey}:`, error)
                }
              }
              
              return (
                <button
                  key={categoryName}
                  onClick={() => setSelectedCategory(category)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors flex-shrink-0 ${
                    isSelected
                      ? 'text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  style={isSelected ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                >
                  {category.isAllCategories ? (
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                      />
                    </svg>
                  ) : Icon ? (
                    <Icon size={16} color={isSelected ? '#ffffff' : '#374151'} />
                  ) : (
                    <span className="text-sm">🏅</span>
                  )}
                  <span>{categoryName === 'all' ? 'All Sports' : categoryName}</span>
                </button>
              )
            })}
          </div>
          <style>{`
            div[style*="scrollbarWidth"]::-webkit-scrollbar {
              height: 8px;
            }
            div[style*="scrollbarWidth"]::-webkit-scrollbar-track {
              background: #f3f4f6;
              border-radius: 4px;
            }
            div[style*="scrollbarWidth"]::-webkit-scrollbar-thumb {
              background: #9ca3af;
              border-radius: 4px;
            }
            div[style*="scrollbarWidth"]::-webkit-scrollbar-thumb:hover {
              background: #6b7280;
            }
          `}</style>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">Loading auction products...</p>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            <p>{error}</p>
          </div>
        )}

        {/* Auction Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {!loading && !error && filteredItems.length > 0 ? (
            filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => {
                if (onNavigateToAuctionDetail) {
                  onNavigateToAuctionDetail(item.id)
                } else {
                  handlePlaceBid(item.id)
                }
              }}
            >
              {/* Image */}
              <div className="h-48 bg-gray-100 overflow-hidden relative flex items-center justify-center">
                {item.imageUrl && item.imageUrl !== '/placeholder-image.png' ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none'
                      const parent = e.target.parentElement
                      if (parent && !parent.querySelector('.placeholder-text')) {
                        const placeholder = document.createElement('div')
                        placeholder.className = 'placeholder-text text-gray-400 text-sm text-center px-2'
                        placeholder.textContent = item.title || 'Product Image'
                        parent.appendChild(placeholder)
                      }
                    }}
                  />
                ) : (
                  <div className="text-gray-400 text-sm text-center px-2">
                    {item.title || 'Product Image'}
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="p-4">
                {item.brand && (
                  <p className="text-xs text-gray-500 mb-1">{item.brand}</p>
                )}
                <h3 className="font-semibold text-gray-800 mb-3 line-clamp-2">
                  {item.title}
                </h3>
                <div className="mb-3">
                  <p className="text-xs text-gray-500 mb-1">Current Bid</p>
                  <p className="text-2xl font-bold text-gray-900">{item.currentBid}</p>
                </div>
                <div className="flex items-center gap-2 mb-4 text-sm text-gray-600">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span>{item.timeRemaining}</span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handlePlaceBid(item.id)
                  }}
                  className="w-full text-white py-2 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                >
                  Place Bid
                </button>
              </div>
            </div>
            ))
          ) : !loading && !error ? (
            <div className="col-span-full text-center py-12">
              <p className="text-gray-500 text-lg">
                {selectedCategory === 'all' 
                  ? 'No auction items found' 
                  : `No auction items found for ${selectedCategory === 'all' ? 'All Sports' : selectedCategory}`}
              </p>
            </div>
          ) : null}
        </div>

      </div>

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

      {/* Place Bid Modal */}
      <PlaceBidModal
        isOpen={showBidModal}
        onClose={() => {
          setShowBidModal(false)
          setSelectedItem(null)
        }}
        item={selectedItem}
        onConfirmBid={handleConfirmBid}
        onBidPlaced={handleBidPlaced}
      />

    </div>
  )
}

export default LiveAuctionsPage
