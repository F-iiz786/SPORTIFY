import { useState, useRef, useEffect } from 'react'
import { FaBell, FaSearch, FaUser, FaUsers, FaBox, FaFileAlt, FaChartBar, FaStore, FaHeart, FaCog, FaTh, FaCheckCircle, FaFlag, FaHeartbeat, FaServer, FaArrowUp, FaExclamationCircle, FaUserCheck, FaTimes, FaEnvelope, FaPhone, FaCalendar, FaDollarSign, FaChevronDown, FaSignOutAlt, FaBuilding } from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'
import NotificationPanel from './NotificationPanel'
import apiService from '../services/api'

const AdminDashboard = ({ onLogout, currentUser, onNavigateToProductVerification, onNavigateToUserManagement, onNavigateToAnalytics, onNavigateToSettings, onNavigateToReviews, onNavigateToDynamicStore, onNavigateToDonationManagement }) => {
  const [activeMenu, setActiveMenu] = useState('dashboard')
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)
  const [selectedActivity, setSelectedActivity] = useState(null)
  const notificationRef = useRef(null)
  const profileDropdownRef = useRef(null)
  
  // Real data state
  const [stats, setStats] = useState({
    activeUsers: 0,
    pendingVerifications: 0,
    newReports: 0,
    aiFlags: 0,
  })
  const [recentActivities, setRecentActivities] = useState([])
  const [loading, setLoading] = useState(true)

  // Real notifications from database
  const [notifications, setNotifications] = useState([])
  const [notificationsLoading, setNotificationsLoading] = useState(true)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotificationPanel(false)
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false)
      }
    }

    if (showNotificationPanel || showProfileDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showNotificationPanel, showProfileDropdown])

  // Fetch dashboard data
  useEffect(() => {
    fetchDashboardData()
    fetchNotifications()
    // Refresh every 30 seconds
    const interval = setInterval(() => {
      fetchDashboardData()
      fetchNotifications()
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchNotifications = async () => {
    try {
      setNotificationsLoading(true)
      const token = localStorage.getItem('sportify_token')
      const uid = localStorage.getItem('sportify_user_id')
      if (!token && !uid) {
        setNotifications([])
        setNotificationsLoading(false)
        return
      }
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

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      
      // Fetch stats
      const statsResponse = await apiService.getDashboardStats()
      console.log('📊 Admin Dashboard Stats Response:', statsResponse)
      
      if (statsResponse.success && statsResponse.data) {
        const statsData = {
          activeUsers: statsResponse.data.activeUsers || 0,
          pendingVerifications: statsResponse.data.pendingVerifications || 0,
          newReports: statsResponse.data.newReports || 0,
          aiFlags: statsResponse.data.aiFlags || 0,
        }
        console.log('📊 Setting stats:', statsData)
        setStats(statsData)
      } else {
        console.warn('⚠️ Admin stats response not successful:', statsResponse)
      }
      
      // Fetch recent activity (combine sellers and products)
      const [pendingSellers, pendingProducts] = await Promise.all([
        apiService.getSellers('pending').catch(() => ({ success: false, data: { sellers: [] } })),
        apiService.getAdminProducts('pending').catch(() => ({ success: false, data: { products: [] } })),
      ])
      
      // Format recent activity
      const activities = []
      
      // Add seller verifications
      if (pendingSellers.success && pendingSellers.data?.sellers) {
        pendingSellers.data.sellers.slice(0, 5).forEach(seller => {
          activities.push({
            time: seller.submittedAt || seller.createdAt,
            action: 'Seller Verification',
            user: seller.fullName || seller.name || seller.email || 'Unknown',
            status: seller.status || 'pending',
            statusColor: 'bg-yellow-100 text-yellow-800',
            type: 'seller',
            id: seller._id,
          })
        })
      }
      
      // Add product verifications
      if (pendingProducts.success && pendingProducts.data?.products) {
        pendingProducts.data.products.slice(0, 5).forEach(product => {
          // Extract seller name from populated sellerId field
          let sellerName = 'Unknown'
          if (product.sellerId && typeof product.sellerId === 'object' && product.sellerId !== null) {
            sellerName = product.sellerId.fullName || product.sellerId.name || 'Unknown'
          } else if (product.sellerName) {
            sellerName = product.sellerName
          } else if (product.seller && typeof product.seller === 'object') {
            sellerName = product.seller.fullName || product.seller.name || 'Unknown'
          }
          
          activities.push({
            time: product.submittedAt || product.createdAt,
            action: 'Product Verification',
            user: sellerName,
            status: product.status || 'pending',
            statusColor: 'bg-yellow-100 text-yellow-800',
            type: 'product',
            id: product._id,
          })
        })
      }
      
      // Sort by time (newest first) and take top 10
      activities.sort((a, b) => new Date(b.time) - new Date(a.time))
      setRecentActivities(activities.slice(0, 10).map(activity => ({
        ...activity,
        time: formatTimeAgo(activity.time),
      })))
      
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatTimeAgo = (dateString) => {
    if (!dateString) return 'Unknown'
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)
    
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins} ${diffMins === 1 ? 'min' : 'mins'} ago`
    if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`
    return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`
  }

  // Get current date and time
  const currentDate = new Date()
  const dateString = currentDate.toLocaleDateString('en-US', { 
    month: 'long', 
    day: 'numeric', 
    year: 'numeric' 
  })
  const timeString = currentDate.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true 
  })

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: FaTh },
    { id: 'product-verification', label: 'Product Verification', icon: FaBox },
    { id: 'user-management', label: 'User Management', icon: FaUsers },
    { id: 'reviews', label: 'Reviews', icon: FaFileAlt },
    { id: 'analytics', label: 'Analytics & Reports', icon: FaChartBar },
    { id: 'dynamic-store', label: 'Dynamic Store', icon: FaStore },
    { id: 'donation-management', label: 'Donation Management', icon: FaHeart },
    { id: 'settings', label: 'Settings', icon: FaCog },
  ]

  const keyMetrics = [
    { label: 'Active Users', value: loading ? '...' : stats.activeUsers.toLocaleString(), icon: FaUsers, color: 'rgb(34, 197, 94)' },
    { label: 'Pending Verifications', value: loading ? '...' : stats.pendingVerifications.toString(), icon: FaCheckCircle, color: 'rgb(234, 179, 8)' },
    { label: 'New Reports', value: loading ? '...' : stats.newReports.toString(), icon: FaFlag, color: 'rgb(239, 68, 68)' },
    { label: 'AI Flags', value: loading ? '...' : stats.aiFlags.toString(), icon: FaHeartbeat, color: 'rgb(34, 197, 94)' },
  ]

  const handleViewDetails = (activity) => {
    setSelectedActivity(activity)
    if (activity.type === 'seller') {
      onNavigateToUserManagement()
    } else if (activity.type === 'product') {
      onNavigateToProductVerification()
    }
  }

  const systemHealth = [
    { label: 'Server Status', value: 'Operational', icon: FaServer, color: 'rgb(34, 197, 94)' },
    { label: 'API Performance', value: '98.5%', icon: FaArrowUp, color: 'rgb(34, 197, 94)' },
    { label: 'Error Rate', value: '0.2%', icon: FaExclamationCircle, color: 'rgb(34, 197, 94)' },
    { label: 'Active Sessions', value: '1,234', icon: FaUserCheck, color: 'rgb(34, 197, 94)' },
  ]

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 min-h-screen">
        <div className="p-6">
          <div 
            className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity"
            style={{ height: '60px', overflow: 'visible' }}
          >
            <img 
              src={appLogo} 
              alt="SPORTIFY Logo" 
              className="object-contain transition-opacity duration-200"
              style={{ 
                height: '120px',
                maxHeight: '130px',
                maxWidth: '150px',
                width: 'auto',
                display: 'block',
                background: 'transparent',
                marginTop: '-30px',
                marginBottom: '-30px',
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
        </div>
        <nav className="px-4">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveMenu(item.id)
                if (item.id === 'product-verification' && onNavigateToProductVerification) {
                  onNavigateToProductVerification()
                } else if (item.id === 'user-management' && onNavigateToUserManagement) {
                  onNavigateToUserManagement()
                } else if (item.id === 'analytics' && onNavigateToAnalytics) {
                  onNavigateToAnalytics()
                } else if (item.id === 'settings' && onNavigateToSettings) {
                  onNavigateToSettings()
                } else if (item.id === 'reviews' && onNavigateToReviews) {
                  onNavigateToReviews()
                } else if (item.id === 'dynamic-store' && onNavigateToDynamicStore) {
                  onNavigateToDynamicStore()
                } else if (item.id === 'donation-management' && onNavigateToDonationManagement) {
                  onNavigateToDonationManagement()
                }
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition-colors ${
                activeMenu === item.id
                  ? 'text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
              style={activeMenu === item.id ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 flex-1">
              {/* Search Bar */}
              <div className="flex-1 max-w-md relative">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: 'rgb(156, 163, 175)' }} />
                <input
                  type="text"
                  placeholder="Search users, products, posts..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent"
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
            </div>
            
            <div className="flex items-center gap-4">
              {/* Notifications */}
              <div className="relative" ref={notificationRef}>
                <button 
                  onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                  className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  style={{ color: 'rgb(34, 197, 94)' }}
                >
                  <FaBell className="h-7 w-7 cursor-pointer hover:opacity-80 transition-opacity" />
                  {notifications.filter(n => !n.read).length > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                      {notifications.filter(n => !n.read).length}
                    </span>
                  )}
                </button>
                <NotificationPanel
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
                    if (notification.type === 'product-verification' && onNavigateToProductVerification) {
                      onNavigateToProductVerification()
                    } else if (notification.type === 'user-report' && onNavigateToUserManagement) {
                      onNavigateToUserManagement()
                    } else if (notification.type === 'review-received' && onNavigateToReviews) {
                      onNavigateToReviews()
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
              </div>

              {/* Profile Dropdown */}
              <div className="relative" ref={profileDropdownRef}>
                <button
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                  className="flex items-center gap-3 px-3 py-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <div className="w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.3)'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.2)'}>
                    <FaUser className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium text-gray-900">{currentUser?.fullName || 'John Admin'}</p>
                    <p className="text-xs text-gray-500">{dateString}</p>
                  </div>
                  <FaChevronDown className="w-4 h-4 text-gray-500" />
                </button>
                
                {showProfileDropdown && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    <div className="px-4 py-2 border-b border-gray-200">
                      <p className="text-sm font-medium text-gray-900">{currentUser?.fullName || 'John Admin'}</p>
                      <p className="text-xs text-gray-500">{timeString}</p>
                    </div>
                    <button
                      onClick={onLogout}
                      className="w-full flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 transition-colors text-left"
                    >
                      <FaSignOutAlt className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-6 overflow-y-auto">
          {/* Welcome Section */}
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Welcome back, Admin</h2>
            <p className="text-gray-600">Here's what's happening with your platform today.</p>
          </div>

          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            {keyMetrics.map((metric) => (
              <div key={metric.label} className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm mb-1">{metric.label}</p>
                    <p className="text-3xl font-bold text-gray-900">{metric.value}</p>
                  </div>
                  <div className="p-3 rounded-lg" style={{ backgroundColor: metric.color }}>
                    <metric.icon className="w-6 h-6 text-white" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Recent Activity Section */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">Recent Activity</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {recentActivities.map((activity, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{activity.time}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{activity.action}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{activity.user}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${activity.statusColor}`}>
                          {activity.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button 
                          onClick={() => handleViewDetails(activity)}
                          className="hover:underline font-medium"
                          style={{ color: 'rgb(34, 197, 94)' }}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* System Health Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {systemHealth.map((health) => (
              <div key={health.label} className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-gray-600 text-sm">{health.label}</p>
                  <health.icon className="w-5 h-5" style={{ color: health.color }} />
                </div>
                <p className="text-2xl font-bold text-gray-900">{health.value}</p>
              </div>
            ))}
          </div>
        </main>
      </div>

      {/* Activity Detail Modal */}
      {selectedActivity && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedActivity(null)}>
          <div className="bg-white rounded-lg max-w-5xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-200 sticky top-0 bg-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Activity Details</h2>
                  <p className="text-sm text-gray-500">ID: {selectedActivity.id}</p>
                </div>
                <button
                  onClick={() => setSelectedActivity(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <FaTimes className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-6">
              {/* Activity Header */}
              <div className="flex items-center gap-3 flex-wrap">
                <span className={`px-3 py-1 rounded-full text-xs font-medium border ${selectedActivity.statusColor}`}>
                  {selectedActivity.status}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  {selectedActivity.action}
                </span>
                <span className="text-sm text-gray-600">
                  {selectedActivity.time}
                </span>
              </div>

              {/* User Information */}
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <FaUser className="w-5 h-5" />
                  User Information
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Full Name</p>
                    <p className="font-medium text-gray-900">{selectedActivity.details.fullName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                      <FaEnvelope className="w-4 h-4" />
                      Email
                    </p>
                    <p className="font-medium text-gray-900">{selectedActivity.details.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                      <FaPhone className="w-4 h-4" />
                      Phone
                    </p>
                    <p className="font-medium text-gray-900">{selectedActivity.details.phone}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Username</p>
                    <p className="font-medium text-gray-900">@{selectedActivity.details.username}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Role</p>
                    <p className="font-medium text-gray-900 capitalize">{selectedActivity.details.role}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                      <FaCalendar className="w-4 h-4" />
                      Registration Date
                    </p>
                    <p className="font-medium text-gray-900">{selectedActivity.details.registrationDate}</p>
                  </div>
                  {selectedActivity.details.businessName && (
                    <>
                      <div>
                        <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                          <FaBuilding className="w-4 h-4" />
                          Business Name
                        </p>
                        <p className="font-medium text-gray-900">{selectedActivity.details.businessName}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Business Address</p>
                        <p className="font-medium text-gray-900">{selectedActivity.details.businessAddress}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Tax ID</p>
                        <p className="font-medium text-gray-900">{selectedActivity.details.taxId}</p>
                      </div>
                    </>
                  )}
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Account Status</p>
                    <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                      {selectedActivity.details.accountStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Activity-Specific Details */}
              {selectedActivity.type === 'product_verification' && selectedActivity.details.productDetails && (
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <FaBox className="w-5 h-5" />
                    Product Details
                  </h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Product Name</p>
                      <p className="font-medium text-gray-900 mb-4">{selectedActivity.details.productDetails.productName}</p>
                      <p className="text-sm text-gray-600 mb-1">Product ID</p>
                      <p className="font-medium text-gray-900 mb-4">{selectedActivity.details.productDetails.productId}</p>
                      <p className="text-sm text-gray-600 mb-1">Category</p>
                      <p className="font-medium text-gray-900 mb-4">{selectedActivity.details.productDetails.category}</p>
                      <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                        <FaDollarSign className="w-4 h-4" />
                        Price
                      </p>
                      <p className="font-medium text-gray-900 mb-4">${selectedActivity.details.productDetails.price}</p>
                      <p className="text-sm text-gray-600 mb-1">Quantity</p>
                      <p className="font-medium text-gray-900 mb-4">{selectedActivity.details.productDetails.quantity} units</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-2">Description</p>
                      <p className="text-gray-900 mb-4">{selectedActivity.details.productDetails.description}</p>
                      <p className="text-sm text-gray-600 mb-2">Specifications</p>
                      <div className="bg-gray-50 rounded p-3 space-y-1">
                        {Object.entries(selectedActivity.details.productDetails.specifications).map(([key, value]) => (
                          <div key={key} className="flex justify-between text-sm">
                            <span className="text-gray-600">{key}:</span>
                            <span className="font-medium text-gray-900">{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  {selectedActivity.details.productDetails.images && selectedActivity.details.productDetails.images.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm text-gray-600 mb-2">Product Images</p>
                      <div className="grid grid-cols-2 gap-4">
                        {selectedActivity.details.productDetails.images.map((img, idx) => (
                          <div key={idx} className="aspect-square bg-gray-200 rounded overflow-hidden">
                            <img
                              src={img}
                              alt={`Product ${idx + 1}`}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src = 'https://via.placeholder.com/300?text=Product+Image'
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {selectedActivity.type === 'user_report' && selectedActivity.details.reportDetails && (
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <FaExclamationCircle className="w-5 h-5" />
                    Report Details
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Report ID</p>
                      <p className="font-medium text-gray-900">{selectedActivity.details.reportDetails.reportId}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Report Type</p>
                      <p className="font-medium text-gray-900">{selectedActivity.details.reportDetails.reportType}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Reported By</p>
                      <p className="font-medium text-gray-900">{selectedActivity.details.reportDetails.reportedBy}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Description</p>
                      <p className="text-gray-900 bg-gray-50 p-3 rounded">{selectedActivity.details.reportDetails.description}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Severity</p>
                      <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        selectedActivity.details.reportDetails.severity === 'High' ? 'bg-red-100 text-red-800' :
                        selectedActivity.details.reportDetails.severity === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {selectedActivity.details.reportDetails.severity}
                      </span>
                    </div>
                    {selectedActivity.details.reportDetails.resolution && (
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Resolution</p>
                        <p className="text-gray-900 bg-green-50 p-3 rounded border border-green-200">{selectedActivity.details.reportDetails.resolution}</p>
                        <p className="text-xs text-gray-500 mt-2">
                          Resolved by {selectedActivity.details.reportDetails.resolvedBy} on {selectedActivity.details.reportDetails.resolvedDate} at {selectedActivity.details.reportDetails.resolvedTime}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedActivity.type === 'content_flag' && selectedActivity.details.flagDetails && (
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <FaFlag className="w-5 h-5" />
                    Flag Details
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Flag ID</p>
                      <p className="font-medium text-gray-900">{selectedActivity.details.flagDetails.flagId}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Content Type</p>
                      <p className="font-medium text-gray-900">{selectedActivity.details.flagDetails.contentType}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Reason</p>
                      <p className="font-medium text-gray-900">{selectedActivity.details.flagDetails.reason}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Description</p>
                      <p className="text-gray-900 bg-gray-50 p-3 rounded">{selectedActivity.details.flagDetails.description}</p>
                    </div>
                    {selectedActivity.details.flagDetails.content && (
                      <div>
                        <p className="text-sm text-gray-600 mb-2">Flagged Content</p>
                        <div className="bg-yellow-50 border border-yellow-200 rounded p-4">
                          <p className="text-sm text-gray-600 mb-1">Review Text:</p>
                          <p className="text-gray-900 mb-3">"{selectedActivity.details.flagDetails.content.reviewText}"</p>
                          <div className="flex gap-4 text-sm">
                            <span className="text-gray-600">Rating: <span className="font-medium text-gray-900">{selectedActivity.details.flagDetails.content.rating}/5</span></span>
                            <span className="text-gray-600">Product: <span className="font-medium text-gray-900">{selectedActivity.details.flagDetails.content.productName}</span></span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedActivity.type === 'dispute' && selectedActivity.details.disputeDetails && (
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <FaExclamationCircle className="w-5 h-5" />
                    Dispute Details
                  </h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Dispute ID</p>
                        <p className="font-medium text-gray-900">{selectedActivity.details.disputeDetails.disputeId}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Order ID</p>
                        <p className="font-medium text-gray-900">{selectedActivity.details.disputeDetails.orderId}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Dispute Type</p>
                        <p className="font-medium text-gray-900">{selectedActivity.details.disputeDetails.disputeType}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Product</p>
                        <p className="font-medium text-gray-900">{selectedActivity.details.disputeDetails.productName}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Seller</p>
                        <p className="font-medium text-gray-900">{selectedActivity.details.disputeDetails.sellerName}</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                          <FaDollarSign className="w-4 h-4" />
                          Order Amount
                        </p>
                        <p className="font-medium text-gray-900">${selectedActivity.details.disputeDetails.orderAmount}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Refund Amount</p>
                        <p className="font-medium text-green-600">${selectedActivity.details.disputeDetails.refundAmount}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Description</p>
                        <p className="text-gray-900 bg-gray-50 p-3 rounded text-sm">{selectedActivity.details.disputeDetails.description}</p>
                      </div>
                      {selectedActivity.details.disputeDetails.resolution && (
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Resolution</p>
                          <p className="text-gray-900 bg-green-50 p-3 rounded border border-green-200 text-sm">{selectedActivity.details.disputeDetails.resolution}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* User Stats */}
              {selectedActivity.details.userStats && (
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Activity className="w-5 h-5" />
                    User Statistics
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {selectedActivity.details.userStats.totalOrders && (
                      <div className="bg-gray-50 rounded p-4">
                        <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                          <ShoppingCart className="w-4 h-4" />
                          Total Orders
                        </p>
                        <p className="text-2xl font-bold text-gray-900">{selectedActivity.details.userStats.totalOrders}</p>
                      </div>
                    )}
                    {selectedActivity.details.userStats.totalSpent && (
                      <div className="bg-gray-50 rounded p-4">
                        <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
                          <DollarSign className="w-4 h-4" />
                          Total Spent
                        </p>
                        <p className="text-2xl font-bold text-gray-900">${selectedActivity.details.userStats.totalSpent}</p>
                      </div>
                    )}
                    {Object.entries(selectedActivity.details.userStats).map(([key, value]) => {
                      if (key === 'totalOrders' || key === 'totalSpent') return null
                      return (
                        <div key={key} className="bg-gray-50 rounded p-4">
                          <p className="text-sm text-gray-600 mb-1 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</p>
                          <p className="text-2xl font-bold text-gray-900">{value}</p>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Activity History */}
              {selectedActivity.details.activityHistory && (
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Activity History
                  </h3>
                  <div className="space-y-3">
                    {selectedActivity.details.activityHistory.map((history, idx) => (
                      <div key={idx} className="flex items-start gap-3 pb-3 border-b border-gray-100 last:border-0">
                        <div className="w-2 h-2 bg-sportify-green rounded-full mt-2"></div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">{history.action}</p>
                          <p className="text-xs text-gray-500">
                            {history.date} at {history.time} by {history.performedBy}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4 border-t border-gray-200">
                {selectedActivity.type === 'product_verification' && (
                  <button
                    onClick={() => {
                      onNavigateToProductVerification()
                      setSelectedActivity(null)
                    }}
                    className="px-4 py-2 bg-sportify-green text-white rounded-lg hover:bg-green-600 transition-colors font-medium"
                  >
                    Go to Product Verification
                  </button>
                )}
                {selectedActivity.type === 'user_report' && (
                  <button
                    onClick={() => {
                      onNavigateToUserManagement()
                      setSelectedActivity(null)
                    }}
                    className="px-4 py-2 bg-sportify-green text-white rounded-lg hover:bg-green-600 transition-colors font-medium"
                  >
                    Go to User Management
                  </button>
                )}
                <button
                  onClick={() => setSelectedActivity(null)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminDashboard
