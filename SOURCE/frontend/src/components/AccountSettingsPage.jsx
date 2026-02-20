import { useState, useEffect, useRef } from 'react'
import { 
  FaBell, 
  FaUser, 
  FaSignOutAlt, 
  FaShoppingCart, 
  FaLock, 
  FaShieldAlt,
  FaEye,
  FaEyeSlash,
  FaCheckCircle,
  FaTrash,
  FaUserCircle,
  FaEnvelope,
  FaPhone,
  FaGlobe,
  FaEdit
} from 'react-icons/fa'
import { 
  HiUser, 
  HiLockClosed, 
  HiShieldCheck 
} from 'react-icons/hi2'
import { MdHistory } from 'react-icons/md'
import NotificationPanel from './NotificationPanel'
import CustomerOrderDetailsModal from './CustomerOrderDetailsModal'
import apiService from '../services/api'
import { useAuth } from '../context/AuthContext'
import appLogo from '../../assets/app-logo.png'
import { FaArrowLeft } from 'react-icons/fa'

// Product Image Component with error handling
const ProductImage = ({ imageUrl, productName, className = '' }) => {
  const [imageError, setImageError] = useState(false)
  
  useEffect(() => {
    setImageError(false) // Reset error state when imageUrl changes
  }, [imageUrl])

  return (
    <div className={`w-16 h-16 rounded-lg flex items-center justify-center overflow-hidden bg-gray-400 relative ${className}`}>
      {imageUrl && !imageError ? (
        <img 
          src={imageUrl} 
          alt={productName}
          className="w-full h-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : null}
      <span className="text-xs text-white font-semibold text-center px-1 uppercase z-10">
        {productName.substring(0, 2).toUpperCase()}
      </span>
    </div>
  )
}

const AccountSettingsPage = ({ onNavigateBack, onLogout }) => {
  const { user, updateUser, logout } = useAuth()
  const [activeSection, setActiveSection] = useState('personal-info')
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const profileDropdownRef = useRef(null)
  const notificationRef = useRef(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [savingSecurity, setSavingSecurity] = useState(false)
  const [deletingAccount, setDeletingAccount] = useState(false)
  const [saveMessage, setSaveMessage] = useState({ type: '', text: '' })
  const [passwordMessage, setPasswordMessage] = useState({ type: '', text: '' })
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  })
  const [personalInfo, setPersonalInfo] = useState({
    fullName: '',
    email: '',
    phone: '',
    phoneCountryCode: '+1',
    phoneNumber: '',
    country: 'United States',
  })
  const [passwordForm, setPasswordForm] = useState({
    current: '',
    new: '',
    confirm: '',
  })
  const [securitySettings, setSecuritySettings] = useState({
    twoFactor: false,
    emailNotifications: true,
  })
  const [orders, setOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [showOrderDetailsModal, setShowOrderDetailsModal] = useState(false)
  const [notifications, setNotifications] = useState([])

  // Fetch user profile on mount
  useEffect(() => {
    fetchProfile()
  }, [user])

  // Fetch orders when order history section is active
  useEffect(() => {
    if (activeSection === 'order-history') {
      fetchOrders()
    }
  }, [activeSection])

  // Fetch notifications on mount and set up polling
  useEffect(() => {
    fetchNotifications()
    
    // Set up polling to refresh notifications every 30 seconds
    const interval = setInterval(() => {
      fetchNotifications()
    }, 30000)

    return () => clearInterval(interval)
  }, [])

  const fetchProfile = async () => {
    try {
      setLoadingProfile(true)
      const userId = localStorage.getItem('sportify_user_id') || user?.id || user?._id
      
      // Try customer profile endpoint first
      try {
        const response = await apiService.getCustomerProfile()
        if (response.success && response.data?.user) {
          const userData = response.data.user
          const phoneNumber = userData.phoneNumber || {}
          const phoneStr = phoneNumber.countryCode && phoneNumber.number 
            ? `${phoneNumber.countryCode} ${phoneNumber.number}`
              : userData.phone || ''
          
          setPersonalInfo({
            fullName: userData.fullName || '',
            email: userData.email || '',
            phone: phoneStr,
            phoneCountryCode: phoneNumber.countryCode || '+1',
            phoneNumber: phoneNumber.number || '',
              country: userData.country || 'United States',
            })

            // Update security settings if available
            if (userData.preferences) {
              setSecuritySettings({
                twoFactor: userData.preferences.twoFactor || false,
                emailNotifications: userData.preferences.emailNotifications !== false,
              })
            }
        }
      } catch (apiError) {
          console.error('Failed to fetch from API, trying alternative method:', apiError)
          // Try alternative API method
          const userId = localStorage.getItem('sportify_user_id') || user?.id || user?._id
          if (userId) {
            try {
              const altResponse = await apiService.getProfile(userId)
              if (altResponse.success && altResponse.data?.user) {
                const userData = altResponse.data.user
                const phoneNumber = userData.phoneNumber || {}
                const phoneStr = phoneNumber.countryCode && phoneNumber.number 
                  ? `${phoneNumber.countryCode} ${phoneNumber.number}`
                  : userData.phone || ''
                
                setPersonalInfo({
                  fullName: userData.fullName || '',
                  email: userData.email || '',
                  phone: phoneStr,
                  phoneCountryCode: phoneNumber.countryCode || '+1',
                  phoneNumber: phoneNumber.number || '',
                  country: userData.country || 'United States',
                })

                if (userData.preferences) {
                  setSecuritySettings({
                    twoFactor: userData.preferences.twoFactor || false,
                    emailNotifications: userData.preferences.emailNotifications !== false,
                  })
                }
              }
            } catch (altError) {
              console.error('Failed to fetch from alternative API, using context:', altError)
        // Fallback to context user
        if (user) {
          const phoneNumber = user.phoneNumber || {}
          const phoneStr = phoneNumber.countryCode && phoneNumber.number 
            ? `${phoneNumber.countryCode} ${phoneNumber.number}`
                  : user.phone || ''
                
                setPersonalInfo({
                  fullName: user.fullName || '',
                  email: user.email || '',
                  phone: phoneStr,
                  phoneCountryCode: phoneNumber.countryCode || '+1',
                  phoneNumber: phoneNumber.number || '',
                  country: 'United States',
                })
              }
            }
          } else if (user) {
            // Use context user as fallback when userId doesn't exist
            const phoneNumber = user.phoneNumber || {}
            const phoneStr = phoneNumber.countryCode && phoneNumber.number 
              ? `${phoneNumber.countryCode} ${phoneNumber.number}`
              : user.phone || ''
          
          setPersonalInfo({
            fullName: user.fullName || '',
            email: user.email || '',
            phone: phoneStr,
            phoneCountryCode: phoneNumber.countryCode || '+1',
            phoneNumber: phoneNumber.number || '',
            country: 'United States',
          })
        }
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error)
    } finally {
      setLoadingProfile(false)
    }
  }

  const handleSaveProfile = async () => {
    try {
      setSaving(true)
      setSaveMessage({ type: '', text: '' })
      
      // Parse phone number
      const phoneParts = personalInfo.phone.split(' ')
      const phoneCountryCode = phoneParts[0] || personalInfo.phoneCountryCode || '+1'
      const phoneNumber = phoneParts.slice(1).join('') || personalInfo.phoneNumber || ''
      
      const updateData = {
        fullName: personalInfo.fullName,
        phoneNumber: {
          countryCode: phoneCountryCode,
          number: phoneNumber,
        },
        country: personalInfo.country,
      }
      
      // Use customer profile update endpoint
      const response = await apiService.updateCustomerProfile(updateData)
      
      if (response.success || response.data?.user) {
        const updatedUser = response.data?.user || response.user || response.data
        setSaveMessage({ type: 'success', text: 'Profile updated successfully!' })
        
        // Update auth context
        if (updateUser && updatedUser) {
          updateUser({
            fullName: updatedUser.fullName || personalInfo.fullName,
            email: updatedUser.email || personalInfo.email,
            phone: phoneNumber,
            phoneNumber: {
              countryCode: phoneCountryCode,
              number: phoneNumber,
            },
          })
        }
        
        // Refresh profile
        await fetchProfile()
        setTimeout(() => setSaveMessage({ type: '', text: '' }), 3000)
      } else {
        setSaveMessage({ type: 'error', text: response.error || response.message || 'Failed to update profile' })
      }
    } catch (error) {
      console.error('Failed to update profile:', error)
      setSaveMessage({ 
        type: 'error', 
        text: error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to update profile' 
      })
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async () => {
    try {
      setSavingPassword(true)
      setPasswordMessage({ type: '', text: '' })

      // Validation
      if (!passwordForm.current || !passwordForm.new || !passwordForm.confirm) {
        setPasswordMessage({ type: 'error', text: 'All password fields are required' })
        setSavingPassword(false)
        return
      }

      if (passwordForm.new.length < 8) {
        setPasswordMessage({ type: 'error', text: 'New password must be at least 8 characters long' })
        setSavingPassword(false)
        return
      }

      if (passwordForm.new !== passwordForm.confirm) {
        setPasswordMessage({ type: 'error', text: 'New password and confirm password do not match' })
        setSavingPassword(false)
        return
      }

      if (passwordForm.current === passwordForm.new) {
        setPasswordMessage({ type: 'error', text: 'New password must be different from current password' })
        setSavingPassword(false)
        return
      }

      // Use customer profile update endpoint to change password
      // The backend will verify currentPassword, hash newPassword, and update it
      const response = await apiService.updateCustomerProfile({
        currentPassword: passwordForm.current,
        newPassword: passwordForm.new,
        confirmPassword: passwordForm.confirm,
      })

      if (response.success || response.data?.user) {
        setPasswordMessage({ type: 'success', text: 'Password changed successfully!' })
        setPasswordForm({ current: '', new: '', confirm: '' })
        setTimeout(() => setPasswordMessage({ type: '', text: '' }), 3000)
      } else {
        setPasswordMessage({ 
          type: 'error', 
          text: response.error || response.message || 'Failed to change password. Please check your current password.' 
        })
      }
    } catch (error) {
      console.error('Failed to change password:', error)
      setPasswordMessage({ 
        type: 'error', 
        text: error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to change password' 
      })
    } finally {
      setSavingPassword(false)
    }
  }

  const handleSaveSecuritySettings = async () => {
    try {
      setSavingSecurity(true)
      
      // Update preferences using customer profile endpoint
      const response = await apiService.updateCustomerProfile({
        preferences: {
          twoFactor: securitySettings.twoFactor,
          emailNotifications: securitySettings.emailNotifications,
        },
      })

      if (response.success || response.data?.user) {
        setSaveMessage({ type: 'success', text: 'Security settings updated successfully!' })
        setTimeout(() => setSaveMessage({ type: '', text: '' }), 3000)
      } else {
        setSaveMessage({ type: 'error', text: response.error || response.message || 'Failed to update security settings' })
      }
    } catch (error) {
      console.error('Failed to update security settings:', error)
      setSaveMessage({ 
        type: 'error', 
        text: error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to update security settings' 
      })
    } finally {
      setSavingSecurity(false)
    }
  }

  const handleDeleteAccount = async () => {
    try {
      setDeletingAccount(true)
      setSaveMessage({ type: '', text: '' })
      
      // Call the delete account API endpoint
      const response = await apiService.deleteCustomerAccount()
      
      if (response.success) {
        // Clear all local storage data
        localStorage.removeItem('sportify_token')
        localStorage.removeItem('sportify_user_id')
        localStorage.removeItem('sportify_user')
        localStorage.removeItem('sportify_userType')
        localStorage.removeItem('sportify_sellerVerificationStatus')
        localStorage.removeItem('sportify_cart')
        
        // Show success message briefly before redirecting
        setSaveMessage({ 
          type: 'success', 
          text: 'Your account and all related data have been permanently deleted.' 
        })
        
        // Close the confirmation modal
        setShowDeleteConfirm(false)
        
        // Wait a moment to show the message, then logout and redirect
        setTimeout(() => {
          // Logout user from context
          if (logout) {
            logout()
          } else if (onLogout) {
            // Fallback to prop function
            onLogout()
          }
          
          // Navigate back to home or login
          if (onNavigateBack) {
            onNavigateBack()
          } else {
            // If no navigation handler, reload the page
            window.location.href = '/'
          }
        }, 2000)
      } else {
        setSaveMessage({ 
          type: 'error', 
          text: response.error || response.message || 'Failed to delete account. Please try again or contact support.' 
        })
        setShowDeleteConfirm(false)
      }
    } catch (error) {
      console.error('Failed to delete account:', error)
      setSaveMessage({ 
        type: 'error', 
        text: error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to delete account. Please try again or contact support.' 
      })
      setShowDeleteConfirm(false)
    } finally {
      setDeletingAccount(false)
    }
  }

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('sportify_token')
      const uid = localStorage.getItem('sportify_user_id') || user?.id || user?.userId || user?._id
      if (!token && !uid) {
        return
      }
      const response = await apiService.getNotifications(50, false)
      if (response.success && response.data?.notifications) {
        setNotifications(response.data.notifications)
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
    }
  }

  const fetchOrders = async () => {
    setLoadingOrders(true)
    try {
      const response = await apiService.getOrders()
      if (response.success && response.data) {
        const ordersArray = response.data.orders || response.data || []
        
        if (ordersArray.length > 0) {
          const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
          
          // First, format orders and extract product IDs
          let formattedOrders = ordersArray.map(order => ({
            id: order.orderId || order._id || order.id,
            date: new Date(order.createdAt || order.created_at || Date.now()).toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'short', 
              day: 'numeric' 
            }),
            status: order.status ? order.status.charAt(0).toUpperCase() + order.status.slice(1) : 'Unknown',
            statusColor: getStatusColor(order.status || 'pending'),
            products: (order.items || []).map(item => {
              // Try multiple sources for image URL (check in order of preference)
              let imageUrl = item.imageUrl || item.image;
              
              // Try from product object (nested product data)
              if (!imageUrl && item.product?.productImages) {
                const productImages = Array.isArray(item.product.productImages) ? item.product.productImages : [];
                if (productImages.length > 0) {
                  const img = productImages[0];
                  imageUrl = img.url || img.secure_url;
                  if (!imageUrl && img.path) {
                    const path = img.path.startsWith('/') ? img.path : `/${img.path}`;
                    imageUrl = `${baseUrl}${path}`;
                  }
                }
              }
              
              // Try from productId (populated product reference)
              if (!imageUrl && item.productId && typeof item.productId === 'object') {
                if (item.productId.productImages) {
                  const productImages = Array.isArray(item.productId.productImages) ? item.productId.productImages : [];
                  if (productImages.length > 0) {
                    const img = productImages[0];
                    imageUrl = img.url || img.secure_url;
                    if (!imageUrl && img.path) {
                      const path = img.path.startsWith('/') ? img.path : `/${img.path}`;
                      imageUrl = `${baseUrl}${path}`;
                    }
                  }
                }
              }
              
              // If imageUrl is a relative path, make it absolute
              if (imageUrl && !imageUrl.startsWith('http://') && !imageUrl.startsWith('https://') && !imageUrl.startsWith('//')) {
                imageUrl = imageUrl.startsWith('/') ? `${baseUrl}${imageUrl}` : `${baseUrl}/${imageUrl}`;
              }
              
              return {
                image: imageUrl || null,
                name: item.productTitle || item.product?.productTitle || item.productId?.productTitle || item.name || 'Product',
                productId: item.productId?._id?.toString() || item.productId?.toString() || item.productId,
                originalItem: item,
              };
            }),
            price: `$${(Number(order.total) || 0).toFixed(2)}`,
            orderData: order,
          }))
          
          // Collect all product IDs that don't have images yet
          const productIdsToFetch = new Set()
          formattedOrders.forEach(order => {
            order.products.forEach(product => {
              if (!product.image && product.productId) {
                productIdsToFetch.add(product.productId)
              }
            })
          })
          
          // Fetch product details for items without images
          if (productIdsToFetch.size > 0) {
            const productFetches = Array.from(productIdsToFetch).map(async (productId) => {
              try {
                const productResponse = await apiService.getProduct(productId)
                return productResponse.data?.product ? [productId, productResponse.data.product] : null
              } catch (error) {
                console.error(`Failed to fetch product ${productId}:`, error)
                return null
              }
            })
            
            const productResults = await Promise.all(productFetches)
            const productMap = {}
            productResults.forEach(entry => {
              if (entry) {
                const [pid, product] = entry
                productMap[pid] = product
              }
            })
            
            // Enrich orders with product images
            formattedOrders = formattedOrders.map(order => ({
              ...order,
              products: order.products.map(product => {
                // If product doesn't have image, try to get it from fetched product data
                if (!product.image && product.productId && productMap[product.productId]) {
                  const fetchedProduct = productMap[product.productId]
                  if (fetchedProduct.productImages && fetchedProduct.productImages.length > 0) {
                    const img = fetchedProduct.productImages[0]
                    let imageUrl = img.url || img.secure_url
                    if (!imageUrl && img.path) {
                      const path = img.path.startsWith('/') ? img.path : `/${img.path}`
                      imageUrl = `${baseUrl}${path}`
                    }
                    // If imageUrl is a relative path, make it absolute
                    if (imageUrl && !imageUrl.startsWith('http://') && !imageUrl.startsWith('https://') && !imageUrl.startsWith('//')) {
                      imageUrl = imageUrl.startsWith('/') ? `${baseUrl}${imageUrl}` : `${baseUrl}/${imageUrl}`
                    }
                    return {
                      ...product,
                      image: imageUrl || null,
                      name: product.name || fetchedProduct.productTitle || 'Product'
                    }
                  }
                }
                return product
              })
            }))
          }
          
          setOrders(formattedOrders)
        } else {
          setOrders([])
        }
      } else {
        setOrders([])
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error)
      setOrders([])
    } finally {
      setLoadingOrders(false)
    }
  }

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'delivered':
        return 'bg-green-100 text-green-700'
      case 'shipped':
      case 'processing':
        return 'bg-orange-100 text-orange-700'
      case 'pending':
        return 'bg-yellow-100 text-yellow-700'
      case 'cancelled':
      case 'refunded':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const handleTogglePassword = (field) => {
    setShowPassword((prev) => ({
      ...prev,
      [field]: !prev[field],
    }))
  }

  const handleSecurityToggle = async (setting) => {
    const newValue = !securitySettings[setting]
    setSecuritySettings((prev) => ({
      ...prev,
      [setting]: newValue,
    }))
    
      // Auto-save security settings
      try {
        await apiService.updateCustomerProfile({
          preferences: {
            ...securitySettings,
            [setting]: newValue,
          },
        })
      } catch (error) {
      console.error('Failed to update security setting:', error)
      // Revert on error
      setSecuritySettings((prev) => ({
        ...prev,
        [setting]: !newValue,
      }))
    }
  }

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false)
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotificationPanel(false)
      }
    }

    if (showProfileDropdown || showNotificationPanel) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showProfileDropdown, showNotificationPanel])

  const navigationItems = [
    { id: 'personal-info', label: 'Personal Info', icon: HiUser },
    { id: 'order-history', label: 'Order History', icon: MdHistory },
    { id: 'change-password', label: 'Change Password', icon: HiLockClosed },
    { id: 'privacy-security', label: 'Privacy & Security', icon: HiShieldCheck },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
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
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="h-6 w-6" />
              </button>
              <div 
                onClick={onNavigateBack}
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
                      fallback.className = 'logo-fallback text-sportify-green text-2xl font-bold'
                      fallback.textContent = 'SPORTIFY'
                      parent.appendChild(fallback)
                    }
                  }}
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Notification Bell */}
              <div className="relative" ref={notificationRef}>
                <div 
                  className="cursor-pointer"
                  onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                >
                  <FaBell 
                    className="h-7 w-7 hover:opacity-80 transition-opacity"
                    style={{ color: 'rgb(34, 197, 94)' }}
                  />
                  {notifications.filter(n => !n.read).length > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                      {notifications.filter(n => !n.read).length}
                    </span>
                  )}
                </div>
                <NotificationPanel
                  isOpen={showNotificationPanel}
                  onClose={() => setShowNotificationPanel(false)}
                  notifications={notifications}
                  onNotificationClick={async (notification) => {
                    if (notification && !notification.read && notification.id) {
                      try {
                        await apiService.markNotificationAsRead(notification.id)
                        setNotifications(prev => 
                          prev.map(n => n.id === notification.id ? { ...n, read: true } : n)
                        )
                      } catch (error) {
                        console.error('Failed to mark notification as read:', error)
                      }
                    }

                    if (notification && (
                      notification.type === 'order-placed' ||
                      notification.type === 'order-updated' ||
                      notification.type === 'order-shipped' ||
                      notification.type === 'order-delivered' ||
                      notification.type === 'order-cancelled'
                    )) {
                      const orderId = notification.metadata?.orderIdForDetails || 
                                     notification.relatedEntityId || 
                                     notification.metadata?.orderId
                      if (orderId) {
                        setSelectedOrderId(orderId)
                        setShowOrderDetailsModal(true)
                      }
                    }
                  }}
                  onMarkAllAsRead={async () => {
                    try {
                      await apiService.markAllNotificationsAsRead()
                      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
                      setTimeout(() => {
                        fetchNotifications()
                      }, 500)
                    } catch (error) {
                      console.error('Failed to mark all notifications as read:', error)
                    }
                  }}
                />
              </div>

              {/* Profile Picture with Dropdown */}
              <div className="relative" ref={profileDropdownRef}>
                <button
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                  className="focus:outline-none"
                >
                  <FaUser 
                    className="h-7 w-7 hover:opacity-80 transition-opacity"
                    style={{ color: 'rgb(34, 197, 94)' }}
                  />
                </button>
                {showProfileDropdown && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    <button
                      onClick={() => {
                        if (onLogout) {
                          onLogout()
                        }
                        setShowProfileDropdown(false)
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-3"
                    >
                      <FaSignOutAlt className="w-5 h-5" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="flex gap-8">
          {/* Left Sidebar */}
          <aside className="w-64 bg-white rounded-lg shadow-md p-6 h-fit sticky top-24">
            {/* Profile Section */}
            <div className="text-center mb-6">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center mx-auto mb-4 overflow-hidden">
                {personalInfo.fullName ? (
                  <span className="text-3xl font-bold text-white">
                    {personalInfo.fullName.charAt(0).toUpperCase()}
                  </span>
                ) : (
                  <FaUserCircle className="text-5xl text-white" />
                )}
              </div>
              <h2 className="text-xl font-bold text-gray-800 mb-1">
                {personalInfo.fullName || 'User'}
              </h2>
              <p className="text-sm text-gray-600 mb-3">
                {personalInfo.email}
              </p>
              <div className="flex items-center justify-center gap-2 text-green-600">
                <FaCheckCircle className="w-4 h-4" />
                <span className="text-sm font-medium">Verified Customer</span>
              </div>
            </div>

            {/* Navigation Links */}
            <nav className="space-y-2">
              {navigationItems.map((item) => {
                const Icon = item.icon
                return (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                    className={`w-full text-left px-4 py-3 rounded-lg font-medium transition-all duration-200 flex items-center gap-3 ${
                    activeSection === item.id
                        ? 'bg-green-600 text-white shadow-md'
                        : 'text-gray-700 hover:bg-gray-100 hover:text-green-600'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  {item.label}
                </button>
                )
              })}
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1 bg-white rounded-lg shadow-md p-8">
            {/* Personal Information Section */}
            {activeSection === 'personal-info' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                  <HiUser className="w-7 h-7 text-green-600" />
                  Personal Information
                </h2>
                {loadingProfile ? (
                  <div className="text-center py-8">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                    <p className="text-gray-600 mt-4">Loading profile...</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                  <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                        <FaUser className="w-4 h-4" />
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={personalInfo.fullName}
                      onChange={(e) =>
                        setPersonalInfo({ ...personalInfo, fullName: e.target.value })
                      }
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                        placeholder="Enter your full name"
                    />
                  </div>
                  <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                        <FaEnvelope className="w-4 h-4" />
                      Email Address
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="email"
                        value={personalInfo.email}
                        disabled
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 cursor-not-allowed"
                        title="Email cannot be changed"
                      />
                        <FaCheckCircle className="w-5 h-5 text-green-500" />
                    </div>
                  </div>
                  <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                        <FaPhone className="w-4 h-4" />
                      Phone Number
                    </label>
                      <input
                        type="tel"
                        value={personalInfo.phone}
                        onChange={(e) =>
                          setPersonalInfo({ ...personalInfo, phone: e.target.value })
                        }
                        placeholder="+1 234 567 8900"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                      />
                  </div>
                  <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                        <FaGlobe className="w-4 h-4" />
                      Country/Region
                    </label>
                    <input
                      type="text"
                      value={personalInfo.country}
                      onChange={(e) =>
                        setPersonalInfo({ ...personalInfo, country: e.target.value })
                      }
                      placeholder="Enter your country or region"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                    />
                  </div>
                  {saveMessage.text && (
                      <div className={`p-4 rounded-lg flex items-center gap-2 ${
                      saveMessage.type === 'success' 
                          ? 'bg-green-50 text-green-700 border border-green-200' 
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}>
                        {saveMessage.type === 'success' ? (
                          <FaCheckCircle className="w-5 h-5" />
                        ) : (
                          <span className="text-red-600">✕</span>
                        )}
                        <span>{saveMessage.text}</span>
                    </div>
                  )}
                  <div className="flex justify-end gap-3">
                    <button 
                      onClick={handleSaveProfile}
                      disabled={saving || loadingProfile}
                        className="flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                      >
                        {saving ? (
                          <>
                            <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Saving...
                          </>
                        ) : (
                          <>
                            <FaEdit className="w-4 h-4" />
                            Save Changes
                          </>
                        )}
                    </button>
                  </div>
                  </div>
                )}
              </div>
            )}

            {/* Order History Section */}
            {activeSection === 'order-history' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                  <MdHistory className="w-7 h-7 text-green-600" />
                  Order History
                </h2>
                {loadingOrders ? (
                  <div className="text-center py-8">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                    <p className="text-gray-600 mt-4">Loading orders...</p>
                  </div>
                ) : orders.length === 0 ? (
                  <div className="text-center py-12">
                    <FaShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-600 text-lg">No orders found</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {orders.map((order) => (
                    <div
                      key={order.id}
                        className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <p className="text-sm text-gray-600">Order ID</p>
                          <p className="font-semibold text-gray-800">{order.id}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600">Date</p>
                          <p className="font-semibold text-gray-800">{order.date}</p>
                        </div>
                      </div>
                      <div className="mb-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${order.statusColor}`}
                        >
                          {order.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mb-4">
                          {order.products.slice(0, 3).map((product, index) => (
                            <ProductImage
                            key={index}
                              imageUrl={product.image}
                              productName={product.name}
                            />
                          ))}
                          {order.products.length > 3 && (
                            <div className="w-16 h-16 rounded-lg bg-gray-200 flex items-center justify-center">
                              <span className="text-xs text-gray-600">+{order.products.length - 3}</span>
                            </div>
                          )}
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-lg font-bold text-gray-900">
                          {order.price}
                        </p>
                        <button 
                          onClick={() => {
                            const orderId = order.orderData?._id || order.orderData?.id || order.id
                            if (orderId) {
                              setSelectedOrderId(orderId)
                              setShowOrderDetailsModal(true)
                            }
                          }}
                            className="text-green-600 hover:text-green-700 font-medium hover:underline transition-colors"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Change Password Section */}
            {activeSection === 'change-password' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                  <HiLockClosed className="w-7 h-7 text-green-600" />
                  Change Password
                </h2>
                <div className="space-y-6 max-w-md">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Current Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword.current ? 'text' : 'password'}
                        value={passwordForm.current}
                        onChange={(e) =>
                          setPasswordForm({
                            ...passwordForm,
                            current: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent pr-12 transition-all"
                        placeholder="Enter current password"
                      />
                      <button
                        type="button"
                        onClick={() => handleTogglePassword('current')}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
                        >
                          {showPassword.current ? (
                          <FaEyeSlash className="w-5 h-5" />
                        ) : (
                          <FaEye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword.new ? 'text' : 'password'}
                        value={passwordForm.new}
                        onChange={(e) =>
                          setPasswordForm({
                            ...passwordForm,
                            new: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent pr-12 transition-all"
                        placeholder="Enter new password (min. 8 characters)"
                      />
                      <button
                        type="button"
                        onClick={() => handleTogglePassword('new')}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
                        >
                          {showPassword.new ? (
                          <FaEyeSlash className="w-5 h-5" />
                        ) : (
                          <FaEye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword.confirm ? 'text' : 'password'}
                        value={passwordForm.confirm}
                        onChange={(e) =>
                          setPasswordForm({
                            ...passwordForm,
                            confirm: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent pr-12 transition-all"
                        placeholder="Confirm new password"
                      />
                      <button
                        type="button"
                        onClick={() => handleTogglePassword('confirm')}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
                        >
                          {showPassword.confirm ? (
                          <FaEyeSlash className="w-5 h-5" />
                        ) : (
                          <FaEye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>
                  {passwordMessage.text && (
                    <div className={`p-4 rounded-lg flex items-center gap-2 ${
                      passwordMessage.type === 'success' 
                        ? 'bg-green-50 text-green-700 border border-green-200' 
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                      {passwordMessage.type === 'success' ? (
                        <FaCheckCircle className="w-5 h-5" />
                      ) : (
                        <span className="text-red-600">✕</span>
                      )}
                      <span>{passwordMessage.text}</span>
                    </div>
                  )}
                  <div className="flex justify-end">
                    <button 
                      onClick={handleChangePassword}
                      disabled={savingPassword}
                      className="flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                    >
                      {savingPassword ? (
                        <>
                          <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Updating...
                        </>
                      ) : (
                        <>
                          <FaLock className="w-4 h-4" />
                      Update Password
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Privacy & Security Section */}
            {activeSection === 'privacy-security' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
                  <HiShieldCheck className="w-7 h-7 text-green-600" />
                  Privacy & Security
                </h2>
                <div className="space-y-6 max-w-2xl">
                  {saveMessage.text && (
                    <div className={`p-4 rounded-lg flex items-center gap-2 ${
                      saveMessage.type === 'success' 
                        ? 'bg-green-50 text-green-700 border border-green-200' 
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                      {saveMessage.type === 'success' ? (
                        <FaCheckCircle className="w-5 h-5" />
                      ) : (
                        <span className="text-red-600">✕</span>
                      )}
                      <span>{saveMessage.text}</span>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3">
                      <FaShieldAlt className="w-5 h-5 text-green-600" />
                    <div>
                      <h3 className="font-semibold text-gray-800 mb-1">
                        Two-Factor Authentication
                      </h3>
                      <p className="text-sm text-gray-600">
                        Add an extra layer of security to your account
                      </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleSecurityToggle('twoFactor')}
                      className={`relative w-14 h-7 rounded-full transition-colors ${
                        securitySettings.twoFactor
                          ? 'bg-green-600'
                          : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform shadow-md ${
                          securitySettings.twoFactor ? 'translate-x-7' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3">
                      <FaEnvelope className="w-5 h-5 text-green-600" />
                    <div>
                      <h3 className="font-semibold text-gray-800 mb-1">
                        Email Notifications
                      </h3>
                      <p className="text-sm text-gray-600">
                        Receive updates about your orders and promotions
                      </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleSecurityToggle('emailNotifications')}
                      className={`relative w-14 h-7 rounded-full transition-colors ${
                        securitySettings.emailNotifications
                          ? 'bg-green-600'
                          : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform shadow-md ${
                          securitySettings.emailNotifications
                            ? 'translate-x-7'
                            : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {onLogout && (
                    <div className="pt-4 border-t border-gray-200">
                      <button
                        onClick={onLogout}
                        className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-gray-700 text-white rounded-lg font-medium hover:bg-gray-800 transition-colors shadow-md hover:shadow-lg"
                      >
                        <FaSignOutAlt className="w-5 h-5" />
                        <span>Logout</span>
                      </button>
                    </div>
                  )}

                  <div className="pt-4 border-t border-red-200">
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors shadow-md hover:shadow-lg"
                    >
                      <FaTrash className="w-5 h-5" />
                      <span>Delete Account</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100] p-4" onClick={() => !deletingAccount && setShowDeleteConfirm(false)}>
          <div
            className="bg-white rounded-lg shadow-xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold text-gray-800 mb-4">Delete Account</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently removed, including:
            </p>
            <ul className="list-disc list-inside text-gray-600 text-sm mb-6 space-y-1">
              <li>Your profile and account information</li>
              <li>All orders and order history</li>
              <li>Reviews and ratings</li>
              <li>Wishlist and cart items</li>
              <li>Notifications and messages</li>
              <li>All other account-related data</li>
            </ul>
            {saveMessage.text && saveMessage.type === 'error' && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {saveMessage.text}
              </div>
            )}
            {saveMessage.text && saveMessage.type === 'success' && (
              <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                {saveMessage.text}
              </div>
            )}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deletingAccount}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deletingAccount}
                className="px-4 py-2 text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {deletingAccount ? (
                  <>
                    <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Deleting...
                  </>
                ) : (
                  'Delete Account'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      <CustomerOrderDetailsModal
        orderId={selectedOrderId}
        isOpen={showOrderDetailsModal}
        onClose={() => {
          setShowOrderDetailsModal(false)
          setSelectedOrderId(null)
        }}
      />
    </div>
  )
}

export default AccountSettingsPage
