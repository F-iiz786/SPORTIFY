import { useState, useRef, useEffect } from 'react'
import { 
  FaBell, 
  FaComment, 
  FaUser, 
  FaShoppingBag,
  FaPlus,
  FaChartBar,
  FaBox,
  FaShoppingCart,
  FaArrowUp,
  FaArrowDown,
  FaList,
  FaCheckCircle,
  FaSignOutAlt,
  FaGavel,
  FaClock,
  FaSpinner
} from 'react-icons/fa'
import { FaArrowTrendUp } from "react-icons/fa6";
import appLogo from '../../assets/app-logo.png'
import SellerNotificationPanel from './SellerNotificationPanel'
import MessageInbox from './MessageInbox'
import { useAuth } from '../context/AuthContext'
import apiService from '../services/api'

const SellerDashboard = ({ onProfileClick, onVerifiedSellerClick, onAddProduct, onAuctionDashboard, onViewAnalytics, onManageInventory, onViewOrders, onViewOrderDetails, onViewDetails, onReview, onRestock, onLogout, onLogoClick, onViewReviews, onNavigateToProductExchange, onNavigateToExchangeOfferResponse, onNavigateToExchangePortal }) => {
  const { user } = useAuth()
  const [showDropdown, setShowDropdown] = useState(false)
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)
  const [showMessagePanel, setShowMessagePanel] = useState(false)
  const [verificationStatus, setVerificationStatus] = useState(null)
  const [isLoadingStatus, setIsLoadingStatus] = useState(true)
  const dropdownRef = useRef(null)
  
  // Get user information from AuthContext
  const userName = user?.fullName || user?.name || 'Seller'
  
  // Fetch latest verification status from API on component mount
  useEffect(() => {
    const fetchVerificationStatus = async () => {
      try {
        setIsLoadingStatus(true)
        
        // Try to get status from user object first (from login response)
        const userStatus = user?.verificationStatus || null
        const storedStatus = localStorage.getItem('sportify_sellerVerificationStatus')
        
        // Use the most recent status
        const currentStatus = userStatus || storedStatus || null
        setVerificationStatus(currentStatus)
        
        // If user object has isVerified or sellerVerified, treat as approved
        if (user?.isVerified || user?.sellerVerified) {
          setVerificationStatus('approved')
          localStorage.setItem('sportify_sellerVerificationStatus', 'approved')
        }
        
        // Also check if we need to refresh from API by checking login response
        // The login endpoint returns verificationStatus, so we trust that
        if (currentStatus) {
          localStorage.setItem('sportify_sellerVerificationStatus', currentStatus)
        }
      } catch (error) {
        console.error('Failed to fetch verification status:', error)
      } finally {
        setIsLoadingStatus(false)
      }
    }
    
    // Fetch on mount and when user changes
    if (user) {
      fetchVerificationStatus()
    }
  }, [user])

  // Fetch notifications from database
  useEffect(() => {
    if (user) {
      fetchNotifications()
      // Refresh notifications every 10 seconds for real-time updates
      const interval = setInterval(fetchNotifications, 10000)
      return () => clearInterval(interval)
    }
  }, [user])

  const fetchNotifications = async () => {
    try {
      setNotificationsLoading(true)
      const response = await apiService.getNotifications(50, false)
      if (response.success && response.data) {
        setNotifications(response.data.notifications || [])
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
      setNotifications([])
    } finally {
      setNotificationsLoading(false)
    }
  }

  // Fetch conversations/messages
  useEffect(() => {
    if (user) {
      fetchConversations()
      // Refresh conversations every 10 seconds for real-time updates
      const interval = setInterval(fetchConversations, 10000)
      return () => clearInterval(interval)
    }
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
        const convs = response.data.conversations || []
        console.log('Fetched conversations:', convs)
        setConversations(convs)
      } else {
        console.error('Failed to fetch conversations - response:', response)
        setConversations([])
      }
    } catch (error) {
      console.error('Failed to fetch conversations:', error)
      setConversations([])
    } finally {
      setConversationsLoading(false)
    }
  }
  
  // Check verification status: either isVerified/sellerVerified flags OR verificationStatus === 'approved'
  const isVerified = user?.isVerified || 
                     user?.sellerVerified || 
                     verificationStatus === 'approved' ||
                     user?.verificationStatus === 'approved' || 
                     false
  
  // Real notifications from database
  const [notifications, setNotifications] = useState([])
  const [notificationsLoading, setNotificationsLoading] = useState(true)
  
  // Messages/Conversations
  const [conversations, setConversations] = useState([])
  const [conversationsLoading, setConversationsLoading] = useState(true)
  
  // Dashboard stats
  const [dashboardStats, setDashboardStats] = useState(null)
  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [recentProducts, setRecentProducts] = useState([])
  const [sellerInfo, setSellerInfo] = useState(null)
  const [hasExchangeProducts, setHasExchangeProducts] = useState(false)
  const [exchangeProductsCount, setExchangeProductsCount] = useState(0)
  

  // Fetch dashboard stats
  useEffect(() => {
    fetchDashboardStats()
    fetchExchangeProducts()
    // Refresh dashboard stats every 30 seconds to get updated total sales
    const interval = setInterval(() => {
      fetchDashboardStats()
    }, 30000)
    return () => clearInterval(interval)
  }, [user])

  // Fetch exchange products to check if seller has any
  const fetchExchangeProducts = async () => {
    try {
      const response = await apiService.getMyExchangeProducts('available')
      if (response.success && response.data) {
        const products = response.data.products || []
        setHasExchangeProducts(products.length > 0)
        setExchangeProductsCount(products.length)
      } else {
        setHasExchangeProducts(false)
        setExchangeProductsCount(0)
      }
    } catch (error) {
      console.error('Failed to fetch exchange products:', error)
      setHasExchangeProducts(false)
      setExchangeProductsCount(0)
    }
  }

  const fetchDashboardStats = async () => {
    try {
      setDashboardLoading(true)
      
      // Fetch dashboard data, total sales, and pending orders separately for better real-time updates
      const [dashboardResponse, totalSalesResponse, pendingOrdersResponse] = await Promise.all([
        apiService.getSellerDashboard(),
        apiService.getSellerTotalSales().catch(err => {
          console.warn('Failed to fetch total sales, using dashboard data:', err)
          return null
        }),
        apiService.getSellerPendingOrders().catch(err => {
          console.warn('Failed to fetch pending orders, using dashboard data:', err)
          return null
        })
      ])
      
      if (dashboardResponse.success && dashboardResponse.data) {
        const stats = { ...dashboardResponse.data.stats }
        
        // Update total sales from dedicated endpoint if available (more accurate)
        if (totalSalesResponse?.success && totalSalesResponse.data) {
          stats.totalSales = totalSalesResponse.data.totalSales || stats.totalSales
          console.log('Total sales updated from dedicated endpoint:', stats.totalSales)
        }
        
        // Update pending orders from dedicated endpoint if available (more accurate)
        if (pendingOrdersResponse?.success && pendingOrdersResponse.data) {
          stats.pendingOrders = pendingOrdersResponse.data.pendingOrders || stats.pendingOrders
          console.log('Pending orders updated from dedicated endpoint:', stats.pendingOrders)
        }
        
        console.log('📊 Seller Dashboard Data:', {
          seller: dashboardResponse.data.seller,
          registrationNumber: dashboardResponse.data.seller?.registrationNumber,
          user: user,
          userRegistrationNumber: user?.registrationNumber
        })
        
        setDashboardStats(stats)
        setSellerInfo(dashboardResponse.data.seller)
        setRecentProducts(dashboardResponse.data.recentProducts || [])
      }
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error)
    } finally {
      setDashboardLoading(false)
    }
  }

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target )) {
        setShowDropdown(false)
      }
    }

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showDropdown])


  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div 
              onClick={onLogoClick}
              className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity"
              style={{ height: '60px', overflow: 'visible' }}
            >
              <img 
                src={appLogo} 
                alt="SPORTIFY Logo" 
                className="object-contain transition-opacity duration-200"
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
                    fallback.textContent = 'SPORTIFY'
                    fallback.style.color = 'rgb(34, 197, 94)'
                    parent.appendChild(fallback)
                  }
                }}
              />
            </div>
            <div className="flex items-center gap-4">
              {/* Messages Icon */}
              <div className="relative">
                <FaComment 
                  onClick={() => {
                    setShowMessagePanel(!showMessagePanel)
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
              
              {/* Notifications Icon */}
              <div className="relative">
                <FaBell 
                  onClick={() => {
                    setShowNotificationPanel(!showNotificationPanel)
                    if (showMessagePanel) setShowMessagePanel(false)
                  }}
                  className="h-7 w-7 cursor-pointer hover:opacity-80 transition-opacity"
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
                  const totalUnread = unreadNotifications.length
                  return totalUnread > 0 && (
                    <span className={`absolute -top-2 -right-2 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-lg ${
                      orderNotifications.length > 0 ? 'bg-orange-500 animate-pulse' : 'bg-red-500'
                    }`}>
                      {totalUnread > 99 ? '99+' : totalUnread}
                    </span>
                  )
                })()}
              </div>
              <SellerNotificationPanel
                isOpen={showNotificationPanel}
                onClose={() => setShowNotificationPanel(false)}
                notifications={notifications}
                onNotificationClick={async (notification) => {
                  // Mark notification as read when clicked
                  try {
                    await apiService.markNotificationAsRead(notification.id)
                    // Update local state
                    setNotifications(prev => 
                      prev.map(n => n.id === notification.id ? { ...n, read: true } : n)
                    )
                  } catch (error) {
                    console.error('Failed to mark notification as read:', error)
                  }

                  // Navigate based on notification type
                  if (notification.type === 'order-placed' && onViewOrderDetails) {
                    // CRITICAL: The API expects MongoDB ObjectId (_id), NOT the order reference string like "SP000004"
                    // Priority: relatedEntityId (MongoDB _id) > metadata.orderIdForDetails > metadata.relatedEntityId
                    // DO NOT use metadata.orderId as it's the reference string (e.g., "SP000004")
                    let orderId = notification.relatedEntityId || 
                                  notification.metadata?.orderIdForDetails || 
                                  notification.metadata?.relatedEntityId
                    
                    // If we still don't have an ObjectId, try to find order by reference string
                    // This is a fallback - we'll search for the order by its reference
                    if (!orderId && notification.metadata?.orderId) {
                      console.warn('⚠️ No ObjectId found, will need to search by order reference:', notification.metadata.orderId)
                      // We'll handle this in SellerOrderDetails by searching
                      orderId = notification.metadata.orderId
                    }
                    
                    console.log('🔔 Order notification clicked:', {
                      notification,
                      extractedOrderId: orderId,
                      metadata: notification.metadata,
                      relatedEntityId: notification.relatedEntityId,
                      orderReference: notification.metadata?.orderId,
                      isObjectId: orderId && /^[0-9a-fA-F]{24}$/.test(String(orderId)),
                    })
                    
                    if (orderId) {
                      // Pass the orderId to navigate to order details
                      // If it's an ObjectId, use it directly; if it's a reference string, SellerOrderDetails will handle it
                      onViewOrderDetails({ _id: orderId, orderId: notification.metadata?.orderId || orderId })
                    } else {
                      console.error('❌ Order ID not found in notification:', notification)
                      alert('Order ID not found in notification. Please check the order manually.')
                    }
                  } else if (notification.type === 'sold-out' && onManageInventory) {
                    onManageInventory()
                  } else if (notification.type === 'new-bid' && onAuctionDashboard) {
                    onAuctionDashboard()
                  } else if (notification.type === 'product-approved' && onManageInventory) {
                    // Product approved - open inventory to add stock
                    onManageInventory()
                  } else if (notification.type === 'product-rejected') {
                    // Product rejected - could show details or navigate
                    console.log('Product rejected:', notification)
                  } else if (notification.type === 'seller-approved') {
                    // Seller approved - could navigate to add products
                    if (onAddProduct) {
                      onAddProduct()
                    }
                  } else if (notification.type === 'seller-rejected') {
                    // Seller rejected - could navigate to verification
                    console.log('Seller rejected:', notification)
                  } else if (notification.type === 'review-received' && onViewReviews) {
                    // Review received - navigate to reviews screen
                    onViewReviews()
                  } else if (notification.type === 'exchange-offer' && onNavigateToExchangeOfferResponse) {
                    // Exchange offer received - navigate to exchange offer response screen
                    const offerId = notification.metadata?.offerId || notification.relatedEntityId
                    if (offerId) {
                      onNavigateToExchangeOfferResponse(offerId)
                    }
                  }
                }}
                onMarkAllAsRead={async () => {
                  try {
                    await apiService.markAllNotificationsAsRead()
                    // Update local state
                    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
                  } catch (error) {
                    console.error('Failed to mark all notifications as read:', error)
                  }
                }}
              />
              <MessageInbox
                isOpen={showMessagePanel}
                onClose={() => setShowMessagePanel(false)}
                onNavigateToChat={(conversationId, otherUserId, otherUserName, offerId) => {
                  setShowMessagePanel(false)
                  if (onNavigateToChat) {
                    onNavigateToChat(conversationId, otherUserId, otherUserName, offerId)
                  }
                }}
              />
              <div className="flex items-center gap-3 relative" ref={dropdownRef}>
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                  style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(34, 197, 94, 0.3)'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = 'rgba(34, 197, 94, 0.2)'}
                >
                  <FaUser className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                </button>

                {/* Dropdown Menu */}
                {showDropdown && (
                  <div className="absolute top-12 right-0 bg-white border border-gray-200 rounded-lg shadow-lg py-2 min-w-[160px] z-50">
                    <button
                      onClick={() => {
                        setShowDropdown(false)
                        onProfileClick?.()
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2 transition-colors"
                      style={{ color: 'rgb(34, 197, 94)' }}
                    >
                      <FaUser className="w-4 h-4" />
                      Profile
                    </button>
                    <button
                      onClick={() => {
                        setShowDropdown(false)
                        onLogout?.()
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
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

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome, {dashboardLoading ? 'Seller' : (sellerInfo?.name || user?.fullName || user?.name || 'Seller')}!
          </h1>
          <p className="text-gray-600">
            Registration: {dashboardLoading ? 'Loading...' : (sellerInfo?.registrationNumber || user?.registrationNumber || 'N/A')}
          </p>
        </div>

        {/* Key Action Cards */}
        <div className="grid gap-4 mb-8 grid-cols-6">
          <button
            onClick={onAddProduct}
            className="bg-white rounded-lg p-4 shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer text-left"
          >
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                <FaPlus className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
              </div>
              <div className="text-center">
                <h3 className="font-semibold text-gray-900 mb-1 text-sm">Add New Product</h3>
                <p className="text-xs text-gray-600">Upload and list new items</p>
              </div>
            </div>
          </button>

          <button
            onClick={onAuctionDashboard}
            className="bg-white rounded-lg p-4 shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer text-left"
          >
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                <FaGavel className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
              </div>
              <div className="text-center">
                <h3 className="font-semibold text-gray-900 mb-1 text-sm">Auction Dashboard</h3>
                <p className="text-xs text-gray-600">Manage your auctions</p>
              </div>
            </div>
          </button>

          <button
            onClick={onViewAnalytics}
            className="bg-white rounded-lg p-4 shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer text-left"
          >
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                <FaChartBar className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
              </div>
              <div className="text-center">
                <h3 className="font-semibold text-gray-900 mb-1 text-sm">View Analytics</h3>
                <p className="text-xs text-gray-600">Track your performance</p>
              </div>
            </div>
          </button>

          <button
            onClick={onManageInventory}
            className="bg-white rounded-lg p-4 shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer text-left"
          >
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                <FaBox className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
              </div>
              <div className="text-center">
                <h3 className="font-semibold text-gray-900 mb-1 text-sm">Manage Inventory</h3>
                <p className="text-xs text-gray-600">Update stock levels</p>
              </div>
            </div>
          </button>

          <button
            onClick={onViewOrders}
            className="bg-white rounded-lg p-4 shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer text-left"
          >
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                <FaShoppingCart className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
              </div>
              <div className="text-center">
                <h3 className="font-semibold text-gray-900 mb-1 text-sm">Orders Overview</h3>
                <p className="text-xs text-gray-600">View recent orders</p>
              </div>
            </div>
          </button>

          {/* Exchange Products Card - Always visible */}
          <button
            onClick={() => {
              if (onNavigateToExchangePortal) {
                onNavigateToExchangePortal()
              } else if (onNavigateToProductExchange) {
                onNavigateToProductExchange()
              }
            }}
            className="bg-white rounded-lg p-4 shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer text-left"
          >
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'rgb(34, 197, 94)' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
              </div>
              <div className="text-center">
                <h3 className="font-semibold text-gray-900 mb-1 text-sm">Product Exchange</h3>
                <p className="text-xs text-gray-600">
                  {exchangeProductsCount > 0 
                    ? `${exchangeProductsCount} item${exchangeProductsCount !== 1 ? 's' : ''}`
                    : 'Browse & Exchange'}
                </p>
              </div>
            </div>
          </button>
        </div>

        {/* Performance Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-600">Total Sales</h3>
              {dashboardStats && (() => {
                const change = parseFloat(dashboardStats.totalSalesChange) || 0;
                if (change > 0) {
                  return <FaArrowTrendUp className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />;
                } else if (change < 0) {
                  return <FaArrowTrendDown className="w-5 h-5 text-red-500" />;
                } else {
                  return <FaArrowTrendUp className="w-5 h-5 text-gray-400" />;
                }
              })()}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-gray-900">
                {dashboardLoading ? '...' : `$${parseFloat(dashboardStats?.totalSales || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              </span>
              {dashboardStats && (() => {
                const change = parseFloat(dashboardStats.totalSalesChange) || 0;
                return (
                  <span className={`text-sm font-medium ${
                    change > 0 ? '' : 
                    change < 0 ? 'text-red-500' : 
                    'text-gray-500'
                  }`} style={change > 0 ? { color: 'rgb(34, 197, 94)' } : {}}>
                    {change > 0 ? '+' : ''}{dashboardStats.totalSalesChange}%
                  </span>
                );
              })()}
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-600">Active Listings</h3>
              {dashboardStats && (() => {
                const change = parseFloat(dashboardStats.activeListingsChange) || 0;
                if (change > 0) {
                  return <FaArrowTrendUp className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />;
                } else if (change < 0) {
                  return <FaArrowTrendDown className="w-5 h-5 text-red-500" />;
                } else {
                  return <FaArrowTrendUp className="w-5 h-5 text-gray-400" />;
                }
              })()}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-gray-900">
                {dashboardLoading ? '...' : (dashboardStats?.activeListings || 0)}
              </span>
              {dashboardStats && (() => {
                const change = parseFloat(dashboardStats.activeListingsChange) || 0;
                return (
                  <span className={`text-sm font-medium ${
                    change > 0 ? '' : 
                    change < 0 ? 'text-red-500' : 
                    'text-gray-500'
                  }`} style={change > 0 ? { color: 'rgb(34, 197, 94)' } : {}}>
                    {change > 0 ? '+' : ''}{dashboardStats.activeListingsChange}%
                  </span>
                );
              })()}
            </div>
          </div>
        </div>

        {/* Recent Activity Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {dashboardLoading ? (
                  <tr>
                    <td colSpan="4" className="px-6 py-8 text-center text-gray-600">
                      Loading recent activity...
                    </td>
                  </tr>
                ) : recentProducts.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="px-6 py-8 text-center text-gray-600">
                      No products found. Start by adding your first product!
                    </td>
                  </tr>
                ) : (
                  recentProducts.map((product) => {
                    const getStatusBadge = (status) => {
                      switch (status) {
                        case 'approved':
                          return (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' }}>
                              Active
                            </span>
                          )
                        case 'pending':
                          return (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                              Pending
                            </span>
                          )
                        case 'rejected':
                          return (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              Rejected
                            </span>
                          )
                        case 'draft':
                          return (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                              Draft
                            </span>
                          )
                        default:
                          return (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                              {status}
                            </span>
                          )
                      }
                    }

                    const getActionButton = (status) => {
                      if (status === 'pending') {
                        return (
                          <button
                            onClick={onReview}
                            className="text-sm font-medium cursor-pointer hover:underline"
                            style={{ color: 'rgb(34, 197, 94)' }}
                          >
                            Review &gt;
                          </button>
                        )
                      } else {
                        // For approved, rejected, draft, etc. - navigate to inventory to view/edit
                        return (
                          <button
                            onClick={() => {
                              if (onManageInventory) {
                                onManageInventory()
                              } else if (onViewDetails) {
                                onViewDetails()
                              }
                            }}
                            className="text-sm font-medium cursor-pointer hover:underline"
                            style={{ color: 'rgb(34, 197, 94)' }}
                          >
                            View Details &gt;
                          </button>
                        )
                      }
                    }

                    return (
                      <tr key={product.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {product.name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(product.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {product.date}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getActionButton(product.status)}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Additional Summary Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                <FaShoppingBag className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Monthly Revenue</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-xl font-bold text-gray-900">
                    {dashboardLoading ? '...' : `$${parseFloat(dashboardStats?.monthlyRevenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                  </span>
                  {dashboardStats && (() => {
                    const change = parseFloat(dashboardStats.monthlyRevenueChange) || 0;
                    return (
                      <span className={`text-xs font-medium ${
                        change > 0 ? '' : 
                        change < 0 ? 'text-red-500' : 
                        'text-gray-500'
                      }`} style={change > 0 ? { color: 'rgb(34, 197, 94)' } : {}}>
                        {change > 0 ? '+' : ''}{dashboardStats.monthlyRevenueChange}%
                      </span>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                <FaBox className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Products</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-xl font-bold text-gray-900">
                    {dashboardLoading ? '...' : (dashboardStats?.totalProducts || 0)}
                  </span>
                  {dashboardStats && (
                    <span className="text-xs font-medium" style={{ color: 'rgb(34, 197, 94)' }}>
                      {dashboardStats.totalProductsChange}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                <FaList className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Pending Orders</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-xl font-bold text-gray-900">
                    {dashboardLoading ? '...' : (dashboardStats?.pendingOrders || 0)}
                  </span>
                  {dashboardStats && (() => {
                    // Parse pendingOrdersChange - it might be a string like "+12" or "-5"
                    const changeStr = dashboardStats.pendingOrdersChange || '0';
                    const change = parseFloat(changeStr.replace(/[+-]/g, '')) || 0;
                    const isPositive = changeStr.startsWith('+') || (!changeStr.startsWith('-') && change > 0);
                    const isNegative = changeStr.startsWith('-') || change < 0;
                    return (
                      <span className={`text-xs font-medium ${
                        isPositive ? '' : 
                        isNegative ? 'text-red-500' : 
                        'text-gray-500'
                      }`} style={isPositive ? { color: 'rgb(34, 197, 94)' } : {}}>
                        {dashboardStats.pendingOrdersChange}
                      </span>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>

      </main>

    </div>
  )
}

export default SellerDashboard
