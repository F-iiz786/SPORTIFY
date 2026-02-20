import { useState, useEffect, useRef } from 'react'
import apiService from '../services/api'
import { getFirstImageUrl } from '../utils/imageUtils'
import { User, LogOut } from 'lucide-react'
import NotificationPanel from './NotificationPanel'
import MessageInbox from './MessageInbox'
import { useAuth } from '../context/AuthContext'
import appLogo from '../../assets/app-logo.png'
import { FaBell, FaUser, FaComment, FaArrowLeft } from 'react-icons/fa'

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

const DonationScreen = ({ 
  onNavigateBack, 
  onNavigateToHome,
  onNavigateToProducts,
  onNavigateToProductDetail,
  onNavigateToAuctionDetail,
  onNavigateToAccountSettings,
  onNavigateToSignUp,
  onNavigateToSignIn,
  onLogout,
  notificationCount = 0,
  onNotificationClick,
  notifications = [],
  onMarkAllNotificationsAsRead,
  onNavigateToChat,
  onNavigateToProductExchange,
  onNavigateToDonationProductListing,
  onNavigateToDonorRequests,
  onNavigateToMyAcceptedDonations
}) => {
  const { user } = useAuth()
  const [donationProducts, setDonationProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState({ name: 'all', isAllCategories: true })
  const [categories, setCategories] = useState([{ name: 'all', isAllCategories: true }])
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)
  const [heroBackground, setHeroBackground] = useState(null)
  const defaultHeroImg = 'https://images.unsplash.com/photo-1519861531473-9200262188bf?w=1920&q=80'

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
  const [showMessageInbox, setShowMessageInbox] = useState(false)
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const [conversations, setConversations] = useState([])
  const [conversationsLoading, setConversationsLoading] = useState(false)
  const profileDropdownRef = useRef(null)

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

  // Fetch hero background image
  useEffect(() => {
    const fetchHeroBackground = async () => {
      try {
        const response = await apiService.getStoreImages()
        console.log('DonationScreen - Store images response:', response)
        
        // Handle different response structures
        let images = []
        if (response && response.success && response.data && response.data.images) {
          images = response.data.images
        } else if (response && response.data && Array.isArray(response.data.images)) {
          images = response.data.images
        } else if (response && Array.isArray(response.images)) {
          images = response.images
        } else if (Array.isArray(response)) {
          images = response
        }
        
        console.log('DonationScreen - Processed images array:', images)
        
        const donationHero = images.find(img => img.sectionId === 'donation-hero')
        console.log('DonationScreen - Found donation-hero image:', donationHero)
        
        if (donationHero) {
          let imageUrl = donationHero.imageUrl || donationHero.videoUrl
          console.log('DonationScreen - Raw imageUrl:', imageUrl)
          
          // Process URL similar to HomePage
          const processUrl = (url) => {
            if (!url) return null
            
            // If it's already a full URL (Cloudinary or external), use as-is
            if (url.startsWith('http://') || url.startsWith('https://')) {
              return url
            }
            
            // If it's a local path starting with /uploads, construct full URL
            if (url.startsWith('/uploads')) {
              const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
              return `${apiBaseUrl}${url}`
            }
            
            // If it's a relative path without leading slash
            if (!url.startsWith('/')) {
              const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
              return `${apiBaseUrl}/uploads/store-images/${url}`
            }
            
            // Default: assume it's a path and construct URL
            const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
            return `${apiBaseUrl}${url}`
          }
          
          imageUrl = processUrl(imageUrl)
          console.log('DonationScreen - Processed imageUrl:', imageUrl)
          
          // Add cache-busting parameter to force refresh when image changes
          const finalUrl = imageUrl ? `${imageUrl}${imageUrl.includes('?') ? '&' : '?'}t=${Date.now()}` : defaultHeroImg
          console.log('DonationScreen - Final URL with cache-busting:', finalUrl)
          setHeroBackground(finalUrl || defaultHeroImg)
        } else {
          console.log('DonationScreen - No donation-hero image found, using default')
          setHeroBackground(defaultHeroImg)
        }
      } catch (e) {
        console.error('Failed to load hero background:', e)
        setHeroBackground(defaultHeroImg)
      }
    }
    
    fetchHeroBackground()
    
    // Refresh hero background every 30 seconds to pick up changes
    const interval = setInterval(fetchHeroBackground, 30000)
    
    return () => clearInterval(interval)
  }, [])

  // Fetch conversations
  useEffect(() => {
    const token = localStorage.getItem('sportify_token')
    const uid = localStorage.getItem('sportify_user_id') || user?.id || user?.userId || user?._id
    const authed = !!(token || uid)
    if (!authed) return
    fetchConversations()
    const interval = setInterval(fetchConversations, 10000)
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

  useEffect(() => {
    fetchDonationProducts()
  }, [selectedCategory])

  const fetchDonationProducts = async () => {
    setLoading(true)
    setError(null)
    try {
      // Fetch exchange products with donationType='charity'
      const categoryName = selectedCategory?.name || selectedCategory || 'all'
      const sportType = categoryName && categoryName !== 'all' ? categoryName : null
      
      const response = await apiService.getMarketplaceListings(sportType, 1, 20, 'charity')
      
      if (response.success && response.data?.items) {
        const products = response.data.items
        // Filter for available donation items WITHOUT a selected charity
        // Items with a selected charity (charityId) are already committed to that charity
        // and should not appear in the general donation pool
        const availableProducts = products.filter(p => {
          // Check if charityId is null, undefined, empty string, or doesn't exist
          const hasNoCharity = !p.charityId || 
                               p.charityId === null || 
                               p.charityId === undefined || 
                               p.charityId === '' ||
                               (typeof p.charityId === 'string' && p.charityId.trim() === '')
          const isAvailable = p.status === 'available'
          const isCharityDonation = p.donationType === 'charity'
          
          const willShow = hasNoCharity && isAvailable && isCharityDonation
          
          // Only log items that are being excluded due to having a charity
          if (!willShow && isCharityDonation && isAvailable) {
            console.warn('⚠️ Excluding product with selected charity:', {
              productId: p._id,
              title: p.title,
              charityId: p.charityId,
              charityName: p.charityName,
              reason: hasNoCharity ? 'has charity selected' : 'not available or not charity donation'
            })
          }
          
          return willShow
        })
        console.log('Filtered donation products (no charity selected):', availableProducts.length, 'items')
        console.log('Full filtered list:', availableProducts)
        setDonationProducts(availableProducts)
      } else {
        setDonationProducts([])
      }
    } catch (err) {
      console.error('Error fetching donation products:', err)
      setError('Failed to load donation items. Please try again.')
      setDonationProducts([])
    } finally {
      setLoading(false)
    }
  }


  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 bg-white border-b border-gray-200 z-50">
        <div className="container mx-auto px-4 py-2">
          <div className="flex items-center justify-between">
            {/* Back + Logo */}
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateBack) {
                    onNavigateBack()
                  } else if (onNavigateToHome) {
                    onNavigateToHome()
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="h-6 w-6" />
              </button>
              <div 
                onClick={onNavigateToHome}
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

            {/* Right Icons */}
            <div className="flex items-center gap-4">
              {/* Accepted Donations Button */}
              {onNavigateToMyAcceptedDonations && (
                <button 
                  onClick={() => {
                    if (onNavigateToMyAcceptedDonations) {
                      onNavigateToMyAcceptedDonations()
                    }
                  }}
                  className="px-4 py-2 rounded-lg font-medium transition-colors"
                  style={{ 
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    color: 'rgb(34, 197, 94)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.2)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)'
                  }}
                >
                  Accepted Donations
                </button>
              )}

              {/* My Requests Button (for donors) */}
              {onNavigateToDonorRequests && (
                <button 
                  onClick={() => {
                    if (onNavigateToDonorRequests) {
                      onNavigateToDonorRequests()
                    }
                  }}
                  className="px-4 py-2 rounded-lg font-medium transition-colors"
                  style={{ 
                    backgroundColor: '#f3f4f6',
                    color: '#374151'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#e5e7eb'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#f3f4f6'
                  }}
                >
                  My Requests
                </button>
              )}

              {/* Donate Product Button */}
              {(onNavigateToDonationProductListing || onNavigateToProductExchange) && (
                <button 
                  onClick={() => {
                    if (onNavigateToDonationProductListing) {
                      onNavigateToDonationProductListing()
                    } else if (onNavigateToProductExchange) {
                      onNavigateToProductExchange()
                    }
                  }}
                  className="text-white px-4 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                >
                  Donate Product
                </button>
              )}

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
                  className="cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => {
                    setShowNotificationPanel(!showNotificationPanel)
                    if (showMessageInbox) setShowMessageInbox(false)
                  }}
                  style={{ color: 'rgb(34, 197, 94)' }}
                >
                  <FaBell className="h-7 w-7" />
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
                <div 
                  className="cursor-pointer"
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                >
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
                    style={{ 
                      backgroundColor: 'rgba(34, 197, 94, 0.2)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.3)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.2)'
                    }}
                  >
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
                      <User className="w-4 h-4" />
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
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Message Inbox */}
      <MessageInbox
        isOpen={showMessageInbox}
        onClose={() => setShowMessageInbox(false)}
      />

      {/* Hero Section */}
      <section className="relative w-full h-[600px] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-black/30 z-10"></div>
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${heroBackground || defaultHeroImg}${heroBackground && heroBackground !== defaultHeroImg ? '?t=' + Date.now() : ''})`,
            filter: 'blur(2px)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat'
          }}
        />
        <div className="absolute inset-0 z-20 flex items-center justify-center">
          <div className="text-center text-white px-4 max-w-3xl">
            <h2 className="text-5xl md:text-6xl font-bold mb-6 drop-shadow-lg">
              Donate Sports Gear, Change Lives
            </h2>
            <p className="text-xl md:text-2xl text-white/90 drop-shadow-md">
              Your unused equipment can help someone start their sports journey
            </p>
          </div>
        </div>
      </section>

      {/* Browse by Category Section */}
      <section className="container mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Browse by Category</h2>
        
        {/* Category Filters with Scrollbar */}
        <div className="mb-8">
          <div 
            className="flex items-center gap-3 overflow-x-auto pb-2"
            style={{
              scrollbarWidth: 'thin',
              scrollbarColor: 'rgb(34, 197, 94) #f3f4f6',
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
                  className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors flex-shrink-0"
                  style={{
                    backgroundColor: isSelected ? 'rgb(34, 197, 94)' : '#f3f4f6',
                    color: isSelected ? 'white' : '#374151'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.backgroundColor = '#e5e7eb'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.backgroundColor = '#f3f4f6'
                    }
                  }}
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
                    <Icon size={16} style={{ color: isSelected ? '#ffffff' : '#374151' }} />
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
              background: rgb(34, 197, 94);
              border-radius: 4px;
            }
            div[style*="scrollbarWidth"]::-webkit-scrollbar-thumb:hover {
              background: rgb(28, 163, 78);
            }
          `}</style>
        </div>
      </section>

      {/* Donation Products Section */}
      <section id="donation-products" className="container mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <h3 className="text-3xl font-bold text-gray-900 mb-4">Available for Donation</h3>
          <p className="text-gray-600 text-lg">
            Browse items available for donation. Your contribution makes a difference!
          </p>
          <p className="text-gray-500 text-sm mt-2">
            Note: Items donated to specific charities are not shown here as they are already committed to those organizations.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
            <span className="ml-3 text-gray-600">Loading donation items...</span>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-center">
            <p>{error}</p>
          </div>
        ) : donationProducts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No donation items available at the moment.</p>
            <p className="text-gray-400 mt-2">Check back later for new items!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {donationProducts.map((product) => {
              const imageUrl = getFirstImageUrl(product.images, null, '/placeholder-image.png')
              const isNew = product.condition === 'new-with-tags'
              const category = product.sportType || 'Equipment'
              
              // Get seller/customer information
              const sellerName = product.userId?.fullName || 'Unknown'
              const sellerEmail = product.email || product.userId?.email || 'Email not provided'
              const sellerContact = product.contactNumber || 
                (product.userId?.phoneNumber?.number 
                  ? `${product.userId.phoneNumber.countryCode || ''} ${product.userId.phoneNumber.number}`.trim()
                  : 'Contact not provided')
              
              // Get location - prefer product.location, then construct from user address, then default
              let location = 'Location not specified'
              
              // First check if product has location field directly
              if (product.location && product.location.trim()) {
                location = product.location.trim()
              }
              // Fallback to user address if location not set
              else if (product.userId?.address) {
                const addr = product.userId.address
                const city = addr?.city || ''
                const state = addr?.state || ''
                if (city || state) {
                  location = [city, state].filter(Boolean).join(', ')
                }
              }
              
              console.log('Product seller info:', {
                productId: product._id,
                sellerName,
                sellerEmail,
                sellerContact,
                productLocation: product.location,
                userId: product.userId,
                finalLocation: location
              })
              
              return (
                <div
                  key={product._id}
                  className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
                >
                  {/* Product Image */}
                  <div className="h-64 bg-gray-100 overflow-hidden relative rounded-t-lg">
                    {imageUrl && imageUrl !== '/placeholder-image.png' ? (
                      <img
                        src={imageUrl}
                        alt={product.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = '/placeholder-image.png'
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gradient-to-br from-gray-100 to-gray-200">
                        <span className="text-lg">{product.title}</span>
                      </div>
                    )}
                    
                    {/* Category Tag - Top Left */}
                    <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-gray-700 text-xs px-3 py-1.5 rounded-full font-medium shadow-sm">
                      {category}
                    </div>
                    
                    {/* New Indicator - Top Right */}
                    {isNew && (
                      <div 
                        className="absolute top-3 right-3 text-white text-xs px-3 py-1.5 rounded-full font-semibold shadow-sm"
                        style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                      >
                        New
                      </div>
                    )}
                  </div>

                  {/* Product Details */}
                  <div className="p-4">
                    {/* Title */}
                    <h4 className="font-bold text-gray-900 mb-3 line-clamp-2 text-lg">
                      {product.title}
                    </h4>
                    
                    {/* Seller/Customer Information */}
                    <div className="space-y-2 mb-4 pb-3 border-b border-gray-100">
                      {/* Name */}
                      <div className="flex items-start gap-2 text-gray-700">
                        <svg
                          className="w-4 h-4 mt-0.5 flex-shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                        <span className="text-sm font-medium">{sellerName}</span>
                      </div>
                      
                      {/* Email */}
                      <div className="flex items-start gap-2 text-gray-600">
                        <svg
                          className="w-4 h-4 mt-0.5 flex-shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                          />
                        </svg>
                        <span className="text-sm break-words">{sellerEmail}</span>
                      </div>
                      
                      {/* Contact Number */}
                      <div className="flex items-start gap-2 text-gray-600">
                        <svg
                          className="w-4 h-4 mt-0.5 flex-shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                          />
                        </svg>
                        <span className="text-sm">{sellerContact}</span>
                      </div>
                    </div>
                    
                    {/* Location */}
                    <div className="flex items-center gap-1 text-gray-600 mb-4">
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
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      <span className="text-sm">{location}</span>
                    </div>
                    
                    {/* Action Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        // Handle request - could open a request modal or navigate
                        if (onNavigateToProductDetail) {
                          onNavigateToProductDetail(product._id)
                        }
                      }}
                      className="w-full text-white py-3 px-4 rounded-lg font-semibold hover:opacity-90 transition-opacity shadow-sm"
                      style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                    >
                      Request Now
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

    </div>
  )
}

export default DonationScreen

