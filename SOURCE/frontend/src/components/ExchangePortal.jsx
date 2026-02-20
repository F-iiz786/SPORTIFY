import { useState, useEffect, useRef } from 'react'
import NotificationPanel from './NotificationPanel'
import { useCart } from '../context/CartContext'
import apiService from '../services/api'
import ExchangeOfferExistsModal from './ExchangeOfferExistsModal'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import appLogo from '../../assets/app-logo.png'
import { FaBell, FaShoppingCart, FaUser, FaArrowLeft } from 'react-icons/fa'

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

const ExchangePortal = ({ 
  onNavigateToHome, 
  onNavigateToCart, 
  onNavigateToAccountSettings,
  notificationCount = 0,
  onNotificationClick,
  notifications = [],
  onNavigateToSwapNegotiation,
  onNavigateToProductExchange,
  onNavigateToExchangeOfferResponse,
  onNavigateToChat,
  onNavigateToSwapSuccess
}) => {
  const { getCartCount } = useCart()
  const [selectedCategory, setSelectedCategory] = useState({ name: 'all', isAllCategories: true })
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)
  const [exchangeProducts, setExchangeProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [recentExchanges, setRecentExchanges] = useState([])
  const [loadingRecentExchanges, setLoadingRecentExchanges] = useState(false)
  const [recentChats, setRecentChats] = useState([])
  const [loadingRecentChats, setLoadingRecentChats] = useState(false)
  const [showItemSelectModal, setShowItemSelectModal] = useState(false)
  const [selectedChatForSwap, setSelectedChatForSwap] = useState(null)
  const [availableItemsForSwap, setAvailableItemsForSwap] = useState([])
  const [showMessageModal, setShowMessageModal] = useState(false)
  const [messageModalContent, setMessageModalContent] = useState({ type: 'info', title: '', message: '' })
  const [showOfferExistsModal, setShowOfferExistsModal] = useState(false)
  const [existingOfferDetails, setExistingOfferDetails] = useState(null)
  const [productWithExistingOffer, setProductWithExistingOffer] = useState(null)
  const [activeTab, setActiveTab] = useState('browse') // 'browse' or 'chats'
  const [chats, setChats] = useState([])
  const [loadingChats, setLoadingChats] = useState(false)

  const [categories, setCategories] = useState([{ name: 'all', isAllCategories: true }])
  const [loadingCategories, setLoadingCategories] = useState(false)
  const categoryScrollRef = useRef(null)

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
  const fetchCategories = async () => {
    try {
      setLoadingCategories(true)
      const response = await apiService.getCategories()
      if (response.success && response.data) {
        const categoryList = response.data.categories || []
        // Store full category objects with iconKey
        setCategories([{ name: 'all', isAllCategories: true }, ...categoryList])
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error)
      // Fallback to default categories
      setCategories([{ name: 'all', isAllCategories: true }])
    } finally {
      setLoadingCategories(false)
    }
  }

  // Fetch exchange products from API
  useEffect(() => {
    fetchCategories() // Fetch categories first
    fetchExchangeProducts()
    fetchMyExchangeProducts()
    fetchRecentExchanges()
    fetchRecentChats()
    fetchChats() // Fetch chats on mount
    // Poll for updates every 30 seconds
    const interval = setInterval(() => {
      fetchExchangeProducts()
      fetchMyExchangeProducts()
      fetchRecentExchanges()
      fetchRecentChats()
      if (activeTab === 'chats') {
        fetchChats() // Poll chats when on chats tab
      }
    }, 30000)
    return () => {
      clearInterval(interval)
    }
  }, [selectedCategory, activeTab])

  const fetchExchangeProducts = async () => {
    try {
      setLoading(true)
      setError('')
      
      const categoryName = selectedCategory?.name || selectedCategory || 'all'
      const response = await apiService.getMarketplaceListings(
        categoryName !== 'all' ? categoryName : undefined,
        1,
        50
      )
      
      if (response.success && response.data) {
        const products = response.data.items || []
        
        console.log('📦 Fetched marketplace listings:', products.length, 'items')
        
        setExchangeProducts(products)
      } else {
        console.error('❌ Failed to fetch marketplace listings:', response)
        setExchangeProducts([])
      }
    } catch (err) {
      console.error('❌ Failed to fetch exchange products:', err)
      setError('Failed to load exchange products. Please try again.')
      setExchangeProducts([])
    } finally {
      setLoading(false)
    }
  }

  const fetchMyExchangeProducts = async () => {
    try {
      const response = await apiService.getMyExchangeProducts('available')
      if (response.success && response.data) {
        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
        const items = (response.data.products || []).map(product => {
          let imageUrl = '/placeholder-image.png'
          if (product.images && product.images.length > 0) {
            const firstImage = product.images[0]
            if (firstImage.url) {
              imageUrl = firstImage.url
            } else if (firstImage.path) {
              const imagePath = firstImage.path.startsWith('/') ? firstImage.path : `/${firstImage.path}`
              imageUrl = `${apiBaseUrl}${imagePath}`
            } else if (firstImage.filename) {
              imageUrl = `${apiBaseUrl}/uploads/exchange/${firstImage.filename}`
            }
          }
          return {
            id: product._id,
            name: product.title,
            condition: product.condition,
            imageUrl,
            product: product // Store full product for reference
          }
        })
        setUserExchangeItems(items)
      }
    } catch (err) {
      console.error('Failed to fetch user exchange items:', err)
      setUserExchangeItems([]) // Set empty array on error to prevent breaking
    }
  }

  const fetchChats = async () => {
    try {
      setLoadingChats(true)
      const response = await apiService.getUserConversations()
      if (response.success && response.data) {
        // Filter conversations related to exchange products - only show active chats with valid product data
        const exchangeChats = (response.data.conversations || []).filter(
          conv => (conv.relatedEntityType === 'product' || conv.relatedEntityType === 'exchange-offer') && 
                  conv.relatedProduct?.status !== 'removed' &&
                  conv.relatedProduct?.title && // Only show chats with actual product titles
                  conv.relatedEntityId // Ensure relatedEntityId exists
        )
        setChats(exchangeChats)
      }
    } catch (error) {
      console.error('Failed to fetch chats:', error)
      setChats([])
    } finally {
      setLoadingChats(false)
    }
  }

  const handleConfirmSwap = async (chat, myItem) => {
    try {
      if (!myItem || !chat.relatedEntityId) {
        setMessageModalContent({
          type: 'error',
          title: 'Error',
          message: 'Missing required information. Please try again.'
        })
        setShowMessageModal(true)
        return
      }
      
      console.log('Confirming swap:', {
        conversationId: chat._id,
        yourItemId: myItem._id,
        theirItemId: chat.relatedEntityId
      })
      
      const response = await apiService.confirmSwap(
        chat._id,
        myItem._id,
        chat.relatedEntityId
      )
      
      console.log('Confirm swap response:', response)
      
      if (response && response.data && response.data.success) {
        // Refresh all data
        await Promise.all([
          fetchChats(),
          fetchRecentChats(),
          fetchMyExchangeProducts(),
          fetchExchangeProducts()
        ])
        
        setMessageModalContent({
          type: 'success',
          title: 'Swap Confirmed!',
                                          message: `Successfully confirmed swap: ${myItem.title} for ${chat.relatedProduct?.title}`
        })
        setShowMessageModal(true)
        
        // Navigate to success page after a short delay
        setTimeout(() => {
          if (onNavigateToSwapSuccess) {
            onNavigateToSwapSuccess({
              yourItem: myItem.title,
                                            theirItem: chat.relatedProduct?.title
            })
          }
        }, 2000)
      } else {
        const errorMsg = response?.data?.error || response?.data?.message || 'Unknown error'
        console.error('Swap confirmation failed:', errorMsg)
        setMessageModalContent({
          type: 'error',
          title: 'Swap Failed',
          message: errorMsg
        })
        setShowMessageModal(true)
      }
    } catch (error) {
      console.error('Failed to confirm swap:', error)
      const errorMsg = error?.response?.data?.error || error?.response?.data?.message || error?.message || 'Unknown error occurred'
      setMessageModalContent({
        type: 'error',
        title: 'Swap Failed',
        message: errorMsg
      })
      setShowMessageModal(true)
    }
  }

  const fetchRecentChats = async () => {
    try {
      setLoadingRecentChats(true)
      const response = await apiService.getUserConversations()
      if (response.success && response.data) {
        // Filter conversations where items have been removed (completed swaps) - only with valid product data
        const completedChats = (response.data.conversations || []).filter(
          conv => (conv.relatedEntityType === 'product' || conv.relatedEntityType === 'exchange-offer') &&
                  conv.relatedProduct?.status === 'removed' &&
                  conv.relatedProduct?.title && // Only show chats with actual product titles
                  conv.relatedEntityId // Ensure relatedEntityId exists
        )
        // Sort by last message time and take most recent 5
        const sortedChats = completedChats
          .sort((a, b) => {
            const dateA = new Date(a.lastMessageAt || a.updatedAt || 0)
            const dateB = new Date(b.lastMessageAt || b.updatedAt || 0)
            return dateB - dateA
          })
          .slice(0, 5)
        setRecentChats(sortedChats)
      }
    } catch (error) {
      console.error('Failed to fetch recent chats:', error)
      setRecentChats([])
    } finally {
      setLoadingRecentChats(false)
    }
  }

  const fetchRecentExchanges = async () => {
    try {
      setLoadingRecentExchanges(true)
      // Fetch both received and sent offers to get all accepted exchanges
      const [receivedResponse, sentResponse] = await Promise.all([
        apiService.getExchangeOffers('received'),
        apiService.getExchangeOffers('sent')
      ])
      
      const allOffers = []
      
      // Process received offers
      if (receivedResponse.success && receivedResponse.data) {
        const receivedOffers = (receivedResponse.data.offers || [])
          .filter(offer => offer.status === 'accepted')
          .map(offer => ({
            ...offer,
            type: 'received',
            // Use requested product image (what they're getting)
            productImage: offer.requestedProductId?.images?.[0],
            productTitle: offer.requestedProductId?.title || 'Product',
            otherProductTitle: offer.offeredProductId?.title || 'Product'
          }))
        allOffers.push(...receivedOffers)
      }
      
      // Process sent offers
      if (sentResponse.success && sentResponse.data) {
        const sentOffers = (sentResponse.data.offers || [])
          .filter(offer => offer.status === 'accepted')
          .map(offer => ({
            ...offer,
            type: 'sent',
            // Use requested product image (what they're getting)
            productImage: offer.requestedProductId?.images?.[0],
            productTitle: offer.requestedProductId?.title || 'Product',
            otherProductTitle: offer.offeredProductId?.title || 'Product'
          }))
        allOffers.push(...sentOffers)
      }
      
      // Sort by respondedAt or createdAt (most recent first) and take top 3
      const recentExchanges = allOffers
        .sort((a, b) => {
          const dateA = new Date(a.respondedAt || a.createdAt)
          const dateB = new Date(b.respondedAt || b.createdAt)
          return dateB - dateA
        })
        .slice(0, 3)
        .map(offer => {
          const imageUrl = offer.productImage
            ? (offer.productImage.url || `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}${offer.productImage.path || `/uploads/exchange/${offer.productImage.filename}`}`)
            : '/placeholder-image.png'
          
          const timeAgo = offer.respondedAt 
            ? getTimeAgo(new Date(offer.respondedAt))
            : getTimeAgo(new Date(offer.createdAt))
          
          return {
            id: offer._id,
            name: `${offer.productTitle} Exchange`,
            time: timeAgo,
            imageUrl,
            offerId: offer._id
          }
        })
      
      console.log(`[Recent Exchanges] Found ${allOffers.length} accepted offers, showing ${recentExchanges.length} most recent`)
      setRecentExchanges(recentExchanges)
    } catch (err) {
      console.error('Failed to fetch recent exchanges:', err)
      setRecentExchanges([])
    } finally {
      setLoadingRecentExchanges(false)
    }
  }

  const getTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - date) / 1000)
    if (seconds < 60) return `${seconds} seconds ago`
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
    const days = Math.floor(hours / 24)
    return `${days} ${days === 1 ? 'day' : 'days'} ago`
  }

  const [userExchangeItems, setUserExchangeItems] = useState([])


  const getConditionColor = (condition) => {
    const colors = {
      'new-with-tags': 'rgb(34, 197, 94)',
      'New': 'rgb(34, 197, 94)',
      'Like New': 'rgb(34, 197, 94)',
      'pre-owned': '#60a5fa',
      'Excellent': '#60a5fa',
      'Good': '#facc15',
      'Fair': '#fb923c'
    }
    return colors[condition] || '#9ca3af'
  }

  return (
    <div className="min-h-screen bg-gray-50">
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
                      fallback.textContent = 'SPORTIFY Exchange'
                      parent.appendChild(fallback)
                    }
                  }}
                />
              </div>
            </div>

            {/* Right Icons */}
            <div className="flex items-center gap-4">
              {/* Notifications */}
              <div className="relative">
                <div 
                  className="cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                  style={{ color: 'rgb(34, 197, 94)' }}
                >
                  <FaBell className="h-7 w-7" />
                  {notificationCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {notificationCount}
                    </span>
                  )}
                </div>
                <NotificationPanel
                  isOpen={showNotificationPanel}
                  onClose={() => setShowNotificationPanel(false)}
                  notifications={notifications}
                  onNotificationClick={onNotificationClick}
                />
              </div>

              {/* Shopping Cart */}
              <div 
                className="relative cursor-pointer hover:opacity-80 transition-opacity"
                onClick={onNavigateToCart}
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaShoppingCart className="h-7 w-7" />
                {getCartCount() > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {getCartCount()}
                  </span>
                )}
              </div>

              {/* Profile */}
              <div 
                className="cursor-pointer hover:opacity-80 transition-opacity"
                onClick={onNavigateToAccountSettings}
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaUser className="h-7 w-7" />
              </div>

              {/* Add Item Button */}
              <button 
                onClick={() => {
                  if (onNavigateToProductExchange) {
                    onNavigateToProductExchange()
                  }
                }}
                className="text-white px-4 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                Add Item
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Subnav - Categories */}
      {activeTab === 'browse' && (
        <div className="bg-white border-b border-gray-200 sticky top-[73px] z-40">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center">
              {/* Scrollable Categories */}
              <div 
                ref={categoryScrollRef}
                className="flex-1 overflow-x-auto scrollbar-hide"
                style={{ scrollbarWidth: 'thin', scrollbarColor: '#cbd5e0 #f7fafc' }}
              >
                <div className="flex items-center gap-6 min-w-max">
                  {loadingCategories ? (
                    <div className="text-sm text-gray-500 whitespace-nowrap py-2">Loading categories...</div>
                  ) : (
                    categories.map((cat) => {
                      const categoryName = cat.name || cat
                      const isSelected = (selectedCategory?.name || selectedCategory) === categoryName
                      
                      // Get icon component from iconMap
                      let Icon = null
                      if (cat.iconKey) {
                        try {
                          Icon = iconMap[cat.iconKey]
                          if (!Icon && import.meta.env.DEV) {
                            console.warn(`Icon "${cat.iconKey}" not found in iconMap for category "${categoryName}"`)
                          }
                        } catch (error) {
                          console.warn(`Error loading icon ${cat.iconKey}:`, error)
                        }
                      }
                      
                      return (
                        <button
                          key={categoryName}
                          onClick={() => {
                            setSelectedCategory(cat)
                            setTimeout(() => fetchExchangeProducts(), 100)
                          }}
                          className="flex items-center gap-2 text-sm font-medium transition-colors whitespace-nowrap pb-2 relative"
                          style={{
                            color: isSelected ? 'rgb(34, 197, 94)' : '#4b5563'
                          }}
                          onMouseEnter={(e) => {
                            if (!isSelected) e.currentTarget.style.color = '#111827'
                          }}
                          onMouseLeave={(e) => {
                            if (!isSelected) e.currentTarget.style.color = '#4b5563'
                          }}
                        >
                          {cat.isAllCategories ? (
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
                            <Icon size={16} style={{ color: isSelected ? 'rgb(34, 197, 94)' : '#4b5563' }} />
                          ) : (
                            <span className="text-sm">🏅</span>
                          )}
                          <span>{categoryName === 'all' ? 'All' : categoryName}</span>
                          {isSelected && (
                            <span className="absolute bottom-0 left-0 right-0 h-0.5" style={{ backgroundColor: 'rgb(34, 197, 94)' }}></span>
                          )}
                        </button>
                      )
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200 sticky top-[73px] z-40" style={{ top: activeTab === 'browse' ? '126px' : '73px' }}>
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('browse')}
              className="px-6 py-3 font-semibold transition-colors border-b-2"
              style={{
                color: activeTab === 'browse' ? 'rgb(34, 197, 94)' : '#4b5563',
                borderColor: activeTab === 'browse' ? 'rgb(34, 197, 94)' : 'transparent'
              }}
              onMouseEnter={(e) => {
                if (activeTab !== 'browse') e.currentTarget.style.color = '#111827'
              }}
              onMouseLeave={(e) => {
                if (activeTab !== 'browse') e.currentTarget.style.color = '#4b5563'
              }}
            >
              Browse Products
            </button>
            <button
              onClick={() => {
                setActiveTab('chats')
                fetchChats()
              }}
              className="px-6 py-3 font-semibold transition-colors relative border-b-2"
              style={{
                color: activeTab === 'chats' ? 'rgb(34, 197, 94)' : '#4b5563',
                borderColor: activeTab === 'chats' ? 'rgb(34, 197, 94)' : 'transparent'
              }}
              onMouseEnter={(e) => {
                if (activeTab !== 'chats') e.currentTarget.style.color = '#111827'
              }}
              onMouseLeave={(e) => {
                if (activeTab !== 'chats') e.currentTarget.style.color = '#4b5563'
              }}
            >
              My Chats
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6">
        <div className="flex gap-6">
          {/* Left Panel - Your Exchange Items (Hidden on chats tab) */}
          {activeTab !== 'chats' && (
          <aside className="w-64 flex-shrink-0">
            <div className="bg-white rounded-lg shadow-sm p-4 sticky top-24">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Your Exchange Items</h2>
              <div className="space-y-3 max-h-[calc(100vh-200px)] overflow-y-auto">
                {userExchangeItems.length > 0 ? (
                  userExchangeItems.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-16 h-16 object-cover rounded"
                        onError={(e) => {
                          e.target.src = '/placeholder-image.png'
                          e.target.onerror = null
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                        <span 
                          className="inline-block mt-1 px-2 py-0.5 rounded text-xs font-medium text-white"
                          style={{ backgroundColor: getConditionColor(item.condition) }}
                        >
                          {item.condition}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    <p>No exchange items yet</p>
                    <button
                      onClick={() => {
                        if (onNavigateToProductExchange) {
                          onNavigateToProductExchange()
                        }
                      }}
                      className="mt-2 hover:underline transition-colors"
                      style={{ color: 'rgb(34, 197, 94)' }}
                      onMouseEnter={(e) => e.target.style.color = 'rgb(28, 163, 78)'}
                      onMouseLeave={(e) => e.target.style.color = 'rgb(34, 197, 94)'}
                    >
                      Add your first item
                    </button>
                  </div>
                )}
              </div>
            </div>
          </aside>
          )}

          {/* Main Content */}
          <main className="flex-1">
            {activeTab === 'browse' && (
              <>
                {/* Loading State */}
                {loading && (
                  <div className="text-center py-12">
                    <p className="text-gray-500 text-lg">Loading exchange products...</p>
                  </div>
                )}

                {/* Error State */}
                {error && !loading && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                    <p>{error}</p>
                  </div>
                )}

                {/* Exchange Products Grid */}
                {!loading && !error && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {exchangeProducts.length > 0 ? (
                  exchangeProducts
                    .map((product) => {
                      // Get product image URL
                      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
                      let imageUrl = '/placeholder-image.png'
                      if (product.images && product.images.length > 0) {
                        const firstImage = product.images[0]
                        if (firstImage.url) {
                          imageUrl = firstImage.url
                        } else if (firstImage.path) {
                          const imagePath = firstImage.path.startsWith('/') ? firstImage.path : `/${firstImage.path}`
                          imageUrl = `${apiBaseUrl}${imagePath}`
                        } else if (firstImage.filename) {
                          imageUrl = `${apiBaseUrl}/uploads/exchange/${firstImage.filename}`
                        }
                      }
                      
                      // Format condition
                      const conditionDisplay = product.condition || 'N/A'
                      
                      // Get user info
                      const userName = product.userId?.fullName || 'User'
                      const userEmail = product.userId?.email || ''
                      
                      return (
                        <div key={product._id} className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-lg transition-shadow">
                          {/* Product Image */}
                          <div className="h-48 bg-gray-100 overflow-hidden relative">
                            <img
                              src={imageUrl}
                              alt={product.title}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src = '/placeholder-image.png'
                                e.target.onerror = null
                              }}
                            />
                            <span 
                              className="absolute top-2 left-2 px-2 py-1 rounded text-xs font-medium text-white"
                              style={{ backgroundColor: getConditionColor(conditionDisplay) }}
                            >
                              {conditionDisplay}
                            </span>
                          </div>

                          {/* Product Info */}
                          <div className="p-4">
                            <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                              {product.title}
                            </h3>
                            <p className="text-sm text-gray-600 mb-2">
                              {product.sportType}
                            </p>
                            {product.description && (
                              <p className="text-xs text-gray-500 mb-2 line-clamp-2">
                                {product.description}
                              </p>
                            )}
                            <p className="text-xs text-gray-500 mb-2">
                              By: {userName}
                            </p>

                            {/* Actions */}
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={async () => {
                                  try {
                                    const myProducts = await apiService.getMyExchangeProducts('available')
                                    const list = myProducts?.data?.products || []
                                    if (list.length === 0) {
                                      alert('Add an exchange item first')
                                      return
                                    }
                                    const myProduct = list[0]
                                    const myImg = myProduct.images && myProduct.images[0]
                                    const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
                                    const myImageUrl = myImg?.url || (myImg?.path ? `${base}${myImg.path}` : (myImg?.filename ? `${base}/uploads/exchange/${myImg.filename}` : '/placeholder-image.png'))
                                    const theirImg = product.images && product.images[0]
                                    const theirImageUrl = theirImg?.url || (theirImg?.path ? `${base}${theirImg.path}` : (theirImg?.filename ? `${base}/uploads/exchange/${theirImg.filename}` : '/placeholder-image.png'))
                                    const swapData = {
                                      yourItem: { 
                                        name: myProduct.title, 
                                        imageUrl: myImageUrl,
                                        productId: myProduct._id,
                                        product: myProduct
                                      },
                                      theirItem: { 
                                        name: product.title, 
                                        imageUrl: theirImageUrl,
                                        productId: product._id,
                                        product: product
                                      }
                                    }
                                    if (onNavigateToSwapNegotiation) {
                                      onNavigateToSwapNegotiation(swapData)
                                    }
                                  } catch (e) {
                                    alert('Failed to prepare swap negotiation')
                                  }
                                }}
                                className="w-full text-white py-2 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity text-sm"
                                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                              >
                                Offer Swap
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })
                ) : (
                  <div className="col-span-full text-center py-12">
                    <p className="text-gray-500 text-lg">No exchange products found</p>
                  </div>
                )}
              </div>
            )}
              </>
            )}
            {activeTab === 'chats' && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                {loadingChats ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500">Loading chats...</p>
                </div>
                ) : chats.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500">No chats yet. Start a conversation by clicking "Contact Swapper" on an item.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {chats.map((chat) => {
                      const currentUserId = localStorage.getItem('sportify_user_id')
                      // Find other user, but if chatting with yourself, show your own name
                      let otherUser = chat.participants?.find(p => String(p._id || p) !== String(currentUserId))
                      if (!otherUser && chat.participants?.length > 0) {
                        // If no other user found (chatting with yourself), use the first participant
                        otherUser = chat.participants[0]
                      }
                      otherUser = otherUser || chat.otherUser
                      const lastMessage = chat.lastMessage
                      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
                      const productImage = chat.relatedProduct?.images?.[0]?.url || 
                        (chat.relatedProduct?.images?.[0]?.path ? `${apiBaseUrl}${chat.relatedProduct.images[0].path}` : 
                        (chat.relatedProduct?.images?.[0]?.filename ? `${apiBaseUrl}/uploads/exchange/${chat.relatedProduct.images[0].filename}` : '/placeholder-image.png'))
                        
                        return (
                        <div key={chat._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                            <div className="flex items-start gap-4">
                              <img
                                src={productImage}
                              alt={chat.relatedProduct?.title}
                                className="w-24 h-24 object-cover rounded-lg"
                                onError={(e) => {
                                  e.target.src = '/placeholder-image.png'
                                  e.target.onerror = null
                                }}
                              />
                              <div className="flex-1">
                                <div className="flex items-start justify-between">
                                  <div>
                                  <h3 className="font-semibold text-gray-900">{chat.relatedProduct?.title}</h3>
                                    <p className="text-sm text-gray-600 mt-1">
                                    Chatting with {otherUser?.fullName || 'Unknown User'}
                                  </p>
                                  {lastMessage && (
                                    <p className="text-xs text-gray-500 mt-1 truncate max-w-md">
                                      <span className="font-medium">
                                        {(() => {
                                          const senderId = lastMessage.senderId?._id || lastMessage.senderId || lastMessage.sender?._id || lastMessage.sender
                                          const currentUserId = localStorage.getItem('sportify_user_id')
                                          if (String(senderId) === String(currentUserId)) {
                                            return 'You: '
                                          }
                                          return (lastMessage.senderId?.fullName || lastMessage.sender?.fullName || 'Unknown User') + ': '
                                        })()}
                                      </span>
                                      {lastMessage.content}
                                    </p>
                                  )}
                                  <p className="text-xs text-gray-400 mt-1">
                                    {lastMessage ? new Date(lastMessage.createdAt).toLocaleDateString() : 'No messages yet'}
                                    </p>
                                  </div>
                                </div>
                              <div className="flex gap-2 mt-4">
                                    <button
                                      onClick={() => {
                                    if (onNavigateToChat) {
                                      onNavigateToChat({
                                        conversationId: chat._id,
                                        otherUserId: otherUser?._id,
                                        otherUserName: otherUser?.fullName || 'Unknown User',
                                        productId: chat.relatedEntityId,
                                        productName: chat.relatedProduct?.title || ''
                                      })
                                    }
                                  }}
                                  className="flex-1 text-white px-4 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity text-sm"
                                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                                >
                                  Open Chat
                                    </button>
                                    <button
                                  onClick={async () => {
                                    try {
                                      // Get user's available items
                                      const myProductsResponse = await apiService.getMyExchangeProducts('available')
                                      const myItems = myProductsResponse?.data?.products || []
                                      
                                      if (myItems.length === 0) {
                                        setMessageModalContent({
                                          type: 'error',
                                          title: 'No Items Available',
                                          message: 'You need to have at least one item listed to confirm a swap.'
                                        })
                                        setShowMessageModal(true)
                                        return
                                      }
                                      
                                      // If only one item, use it directly. Otherwise, show selection modal
                                      if (myItems.length === 1) {
                                        await handleConfirmSwap(chat, myItems[0])
                                      } else {
                                        setAvailableItemsForSwap(myItems)
                                        setSelectedChatForSwap(chat)
                                        setShowItemSelectModal(true)
                                      }
                                    } catch (error) {
                                      console.error('Failed to fetch items:', error)
                                      setMessageModalContent({
                                        type: 'error',
                                        title: 'Error',
                                        message: 'Failed to load your items. Please try again.'
                                      })
                                      setShowMessageModal(true)
                                    }
                                  }}
                                  className="flex-1 bg-blue-500 text-white px-4 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity text-sm"
                                >
                                  Confirm Swap
                                    </button>
                                    <button
                                  onClick={async () => {
                                    if (window.confirm('Are you sure you want to decline this swap and delete the chat?')) {
                                      try {
                                        await apiService.declineSwap(chat._id)
                                        await apiService.deleteConversation(chat._id)
                                        fetchChats()
                                      } catch (error) {
                                        console.error('Failed to decline swap:', error)
                                        alert('Failed to decline swap. Please try again.')
                                      }
                                    }
                                  }}
                                  className="flex-1 bg-red-500 text-white px-4 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity text-sm"
                                >
                                  Decline Swap
                                    </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )
                    })}
                  </div>
                )}
              </div>
            )}
          </main>

          {/* Right Panel - Recent Chats */}
          <aside className="w-64 flex-shrink-0">
            {/* Recent Chats Section */}
            <div className="bg-white rounded-lg shadow-sm p-4 sticky top-24">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Recent Chats</h2>
              <div className="space-y-3">
                {loadingRecentChats ? (
                  <div className="text-center py-4 text-gray-500 text-sm">Loading...</div>
                ) : recentChats.length > 0 ? (
                  recentChats.map((chat) => {
                    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
                    const productImage = chat.relatedProduct?.images?.[0]?.url || 
                      (chat.relatedProduct?.images?.[0]?.path ? `${apiBaseUrl}${chat.relatedProduct.images[0].path}` : 
                      (chat.relatedProduct?.images?.[0]?.filename ? `${apiBaseUrl}/uploads/exchange/${chat.relatedProduct.images[0].filename}` : '/placeholder-image.png'))
                    const currentUserId = localStorage.getItem('sportify_user_id')
                    const otherUser = chat.participants?.find(p => String(p._id || p) !== String(currentUserId)) || chat.participants?.[0]
                    
                    return (
                      <div 
                        key={chat._id} 
                      className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
                      onClick={() => {
                          if (onNavigateToChat) {
                            onNavigateToChat({
                              conversationId: chat._id,
                              otherUserId: otherUser?._id,
                              otherUserName: otherUser?.fullName || 'Unknown User',
                              productId: chat.relatedEntityId,
                              productName: chat.relatedProduct?.title
                            })
                        }
                      }}
                    >
                      <img
                          src={productImage}
                          alt={chat.relatedProduct?.title || ''}
                        className="w-12 h-12 object-cover rounded"
                        onError={(e) => {
                          e.target.src = '/placeholder-image.png'
                          e.target.onerror = null
                        }}
                      />
                      <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{chat.relatedProduct?.title || ''}</p>
                          <p className="text-xs text-gray-500">{chat.lastMessageAt ? getTimeAgo(new Date(chat.lastMessageAt)) : 'No messages'}</p>
                      </div>
                    </div>
                    )
                  })
                ) : (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    <p>No recent chats</p>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Item Selection Modal for Swap */}
      {showItemSelectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 flex-shrink-0">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Select Item to Swap</h2>
              <p className="text-gray-600">Choose which of your items you want to swap:</p>
            </div>
            <div className="px-6 pb-6 flex-1 overflow-y-auto">
              <div className="space-y-2">
                {availableItemsForSwap.map((item) => {
                  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
                  const itemImage = item.images?.[0]?.url || 
                    (item.images?.[0]?.path ? `${apiBaseUrl}${item.images[0].path}` : 
                    (item.images?.[0]?.filename ? `${apiBaseUrl}/uploads/exchange/${item.images[0].filename}` : '/placeholder-image.png'))
                  
                  return (
                    <button
                      key={item._id}
                      onClick={async () => {
                        setShowItemSelectModal(false)
                        await handleConfirmSwap(selectedChatForSwap, item)
                        setSelectedChatForSwap(null)
                        setAvailableItemsForSwap([])
                      }}
                      className="w-full flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left"
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#e5e7eb'
                      }}
                    >
                      <img
                        src={itemImage}
                        alt={item.title}
                        className="w-16 h-16 object-cover rounded"
                        onError={(e) => {
                          e.target.src = '/placeholder-image.png'
                          e.target.onerror = null
                        }}
                      />
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">{item.title}</p>
                        <p className="text-sm text-gray-500">{item.sportType} • {item.condition}</p>
                        {item.price && (
                          <p className="text-sm font-medium" style={{ color: 'rgb(34, 197, 94)' }}>₦{item.price.toLocaleString()}</p>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 flex-shrink-0">
              <button
                onClick={() => {
                  setShowItemSelectModal(false)
                  setSelectedChatForSwap(null)
                  setAvailableItemsForSwap([])
                }}
                className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Message Modal (Success/Error) */}
      {showMessageModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4" style={{
                color: messageModalContent.type === 'error' ? '#dc2626' : messageModalContent.type === 'success' ? 'rgb(34, 197, 94)' : '#2563eb'
              }}>
                {messageModalContent.type === 'error' && (
                  <svg className="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
                {messageModalContent.type === 'success' && (
                  <svg className="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
                {messageModalContent.type === 'info' && (
                  <svg className="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
                <h2 className="text-2xl font-bold">{messageModalContent.title}</h2>
              </div>
              <p className="text-gray-700 mb-6">{messageModalContent.message}</p>
              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setShowMessageModal(false)
                    if (messageModalContent.type === 'success') {
                      setMessageModalContent({ type: 'info', title: '', message: '' })
                    }
                  }}
                  className="px-6 py-2 rounded-lg font-medium transition-colors text-white"
                  style={{
                    backgroundColor: messageModalContent.type === 'error' 
                      ? '#ef4444' 
                      : messageModalContent.type === 'success'
                      ? 'rgb(34, 197, 94)'
                      : '#3b82f6'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.opacity = '0.9'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.opacity = '1'
                  }}
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Exchange Offer Exists Modal */}
      <ExchangeOfferExistsModal
        isOpen={showOfferExistsModal}
        onClose={() => {
          setShowOfferExistsModal(false)
          setExistingOfferDetails(null)
          setProductWithExistingOffer(null)
        }}
        productTitle={productWithExistingOffer?.title}
        offerDetails={existingOfferDetails}
        onViewOffer={() => {
          // Navigate to view offers screen or exchange offer response
          if (existingOfferDetails?._id && onNavigateToExchangeOfferResponse) {
            onNavigateToExchangeOfferResponse(existingOfferDetails._id)
          } else {
            alert('View offers feature - Navigate to offers screen')
          }
        }}
        onChatWithUser={(userId, userName) => {
          // Navigate to chat (you can implement this)
          alert(`Chat with ${userName} - Chat feature coming soon!`)
        }}
      />
    </div>
  )
}

export default ExchangePortal
