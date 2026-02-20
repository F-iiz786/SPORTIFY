import { useState, useRef, useEffect } from 'react'
import { 
  FaShoppingBag, 
  FaUser, 
  FaKey, 
  FaShieldAlt, 
  FaCheckCircle, 
  FaEye, 
  FaEyeSlash, 
  FaTrash, 
  FaArrowLeft, 
  FaSignOutAlt, 
  FaBell,
  FaEnvelope,
  FaPhone,
  FaGlobe,
  FaEdit
} from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'
import SellerNotificationPanel from './SellerNotificationPanel'
import CustomerOrderDetailsModal from './CustomerOrderDetailsModal'
import apiService from '../services/api'
import { useAuth } from '../context/AuthContext'

const UserProfile = ({ onBack, onLogoClick, onProfileClick, onLogout, onManageInventory, onAuctionDashboard, onViewOrderDetails }) => {
  const { user } = useAuth()
  const [activeSection, setActiveSection] = useState('personal')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true)
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const profileDropdownRef = useRef(null)
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [showOrderDetailsModal, setShowOrderDetailsModal] = useState(false)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState({ type: '', text: '' })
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

  const [notifications, setNotifications] = useState([])
  const role = user?.role || user?.type || user?.userType || 'customer'
  const brandGreen = 'rgb(34, 197, 94)'
  const brandGreenDark = 'rgb(22, 163, 74)'

  // Fetch user profile on mount
  useEffect(() => {
    fetchProfile()
  }, [])

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(() => {
      fetchNotifications()
    }, 30000)
    return () => clearInterval(interval)
  }, [])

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
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target )) {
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

  const fetchProfile = async () => {
    try {
      setLoadingProfile(true)
      try {
        const response = role === 'seller' 
          ? await apiService.getSellerProfile()
          : await apiService.getCustomerProfile()
        if (response.success && response.data?.user) {
          const userData = response.data.user
          const phoneNumber = userData.phoneNumber || {}
          const phoneStr = phoneNumber.countryCode && phoneNumber.number 
            ? `${phoneNumber.countryCode} ${phoneNumber.number}`
            : ''
          setPersonalInfo({
            fullName: userData.fullName || '',
            email: userData.email || '',
            phone: phoneStr,
            phoneCountryCode: phoneNumber.countryCode || '+1',
            phoneNumber: phoneNumber.number || '',
            country: 'United States',
          })
        }
      } catch (apiError) {
        console.error('Failed to fetch from API, using context:', apiError)
        if (user) {
          const phoneNumber = user.phoneNumber || {}
          const phoneStr = phoneNumber.countryCode && phoneNumber.number 
            ? `${phoneNumber.countryCode} ${phoneNumber.number}`
            : ''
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
      }
      
      const response = role === 'seller'
        ? await apiService.updateSellerProfile(updateData)
        : await apiService.updateCustomerProfile(updateData)
      
      if (response.success) {
        setSaveMessage({ type: 'success', text: 'Profile updated successfully!' })
        // Refresh profile
        await fetchProfile()
        setTimeout(() => setSaveMessage({ type: '', text: '' }), 3000)
      } else {
        setSaveMessage({ type: 'error', text: response.error || 'Failed to update profile' })
      }
    } catch (error) {
      console.error('Failed to update profile:', error)
      setSaveMessage({ type: 'error', text: error.message || 'Failed to update profile' })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdatePassword = async () => {
    try {
      setSaving(true)
      setSaveMessage({ type: '', text: '' })
      const email = personalInfo.email || user?.email
      if (!email) {
        setSaveMessage({ type: 'error', text: 'Email not available for password reset' })
        return
      }
      const resp = await apiService.forgotPassword(email)
      if (resp.success) {
        setSaveMessage({ type: 'success', text: 'Password reset link sent to your email' })
        setTimeout(() => setSaveMessage({ type: '', text: '' }), 4000)
      } else {
        setSaveMessage({ type: 'error', text: resp.error || 'Failed to send reset link' })
      }
    } catch (e) {
      setSaveMessage({ type: 'error', text: e.message || 'Failed to send reset link' })
    } finally {
      setSaving(false)
    }
  }

  const handleVerifyPhone = async () => {
    try {
      setSaving(true)
      setSaveMessage({ type: '', text: '' })
      await handleSaveProfile()
      setSaveMessage({ type: 'success', text: 'Phone saved. Verification to be enabled soon.' })
      setTimeout(() => setSaveMessage({ type: '', text: '' }), 3000)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteAccount = async () => {
    try {
      if (role === 'customer') {
        const resp = await apiService.deleteCustomerAccount()
        if (resp.success) {
          onLogout?.()
        } else {
          setSaveMessage({ type: 'error', text: resp.error || 'Failed to delete account' })
        }
      } else {
        setSaveMessage({ type: 'error', text: 'Contact support to delete seller account' })
      }
    } catch (e) {
      setSaveMessage({ type: 'error', text: e.message || 'Failed to delete account' })
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onBack) {
                    onBack()
                  } else if (onLogoClick) {
                    onLogoClick()
                  }
                }}
                className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                title="Back"
              >
                <FaArrowLeft className="w-5 h-5" style={{ color: brandGreen }} />
              </button>
              <button 
                onClick={onLogoClick || onBack}
                className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
                style={{ height: '50px', overflow: 'visible' }}
              >
                <img 
                  src={appLogo} 
                  alt="SPORTIFY Logo" 
                  className="object-contain"
                  style={{ 
                    height: '45px',
                    maxHeight: '45px',
                    maxWidth: '150px',
                    width: 'auto',
                    display: 'block',
                    background: 'transparent',
                    filter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)',
                    WebkitFilter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)'
                  }}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              </button>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <button
                  onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                  className="relative"
                >
                  <FaBell className="h-7 w-7 cursor-pointer hover:opacity-80 transition-opacity" style={{ color: brandGreen }} />
                  {notifications.filter(n => !n.read).length > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                      {notifications.filter(n => !n.read).length}
                    </span>
                  )}
                </button>
                <SellerNotificationPanel
                  isOpen={showNotificationPanel}
                  notifications={notifications}
                  onClose={() => setShowNotificationPanel(false)}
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
                    if (notification.type === 'order-placed' && onViewOrderDetails) {
                      // Create order object from notification data if available
                      const order = notification.data ? {
                        id: notification.data.orderId || 'ORD-2024-001',
                        customer: notification.data.customer || 'John Smith',
                        date: notification.time,
                        status: 'pending',
                        statusColor: 'bg-orange-100 text-orange-700',
                        items: [{ name: notification.data?.product || 'Product', quantity: 1, price: notification.data?.total || 0 }],
                        total: notification.data?.total || 0,
                        email: `${(notification.data?.customer || 'john.smith').toLowerCase().replace(' ', '.')}@example.com`,
                        phone: '+1 (555) 123-4567',
                        address: '123 Main Street, City, State 12345'
                      } : undefined
                      onViewOrderDetails(order)
                    } else if (notification.type === 'sold-out' && onManageInventory) {
                      onManageInventory()
                    } else if ((notification.type === 'new-bid' || notification.type === 'auction-ended') && onAuctionDashboard) {
                      onAuctionDashboard()
                    }
                  }}
                />
              </div>
              <div className="flex items-center gap-3 relative" ref={profileDropdownRef}>
                <button
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                  className="w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                  style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}
                >
                  <FaUser className="w-6 h-6" style={{ color: brandGreen }} />
                </button>
                <div className="flex flex-col items-start">
                  <button
                    onClick={onProfileClick}
                    className="text-sm font-medium text-gray-900 hover:opacity-80 transition-opacity"
                  >
                    {personalInfo.fullName || user?.fullName || 'Seller'}
                  </button>
                  <button
                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-sportify-green/10 text-sportify-green rounded-full text-xs font-medium mt-1 w-fit hover:bg-sportify-green/20 transition-colors"
                  >
                    <FaCheckCircle className="w-3 h-3" />
                    Verified Seller
                  </button>
                </div>

                {/* Dropdown Menu */}
                {showProfileDropdown && (
                  <div className="absolute top-12 right-0 bg-white border border-gray-200 rounded-lg shadow-lg py-2 min-w-[160px] z-50">
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false)
                        onProfileClick?.()
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                      style={{ color: 'rgb(34, 197, 94)' }}
                    >
                      <FaUser className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                      Profile
                    </button>
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false)
                        onLogout?.()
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

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Left Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex flex-col items-center mb-6">
                <div className="relative mb-4">
                  <div className="w-24 h-24 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                    <FaUser className="w-12 h-12" style={{ color: brandGreen }} />
                  </div>
                  <div className="absolute bottom-0 right-0 w-6 h-6 bg-sportify-green rounded-full border-2 border-white flex items-center justify-center">
                    <FaCheckCircle className="w-4 h-4 text-white" />
                  </div>
                </div>
                <h2 className="text-lg font-semibold text-gray-900 mb-1">{personalInfo.fullName || user?.fullName || 'Seller'}</h2>
                <p className="text-sm text-gray-600 mb-3">{personalInfo.email || user?.email || ''}</p>
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-sportify-green/10 text-sportify-green rounded-full text-xs font-medium">
                  <FaCheckCircle className="w-3 h-3" />
                  Verified Seller
                </span>
              </div>

              <nav className="space-y-2">
                <button
                  onClick={() => setActiveSection('personal')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                    activeSection === 'personal'
                      ? 'bg-sportify-green text-white'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                  style={activeSection === 'personal' ? { backgroundColor: brandGreen, boxShadow: '0 4px 12px rgba(34, 197, 94, 0.15)' } : {}}
                >
                  <FaUser className="w-5 h-5" style={{ color: activeSection === 'personal' ? '#ffffff' : '#374151' }} />
                  <span className="font-medium">Personal Info</span>
                </button>
                <button
                  onClick={() => setActiveSection('password')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                    activeSection === 'password'
                      ? 'bg-sportify-green text-white'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                  style={activeSection === 'password' ? { backgroundColor: brandGreen, boxShadow: '0 4px 12px rgba(34, 197, 94, 0.15)' } : {}}
                >
                  <FaKey className="w-5 h-5" style={{ color: activeSection === 'password' ? '#ffffff' : '#374151' }} />
                  <span className="font-medium">Change Password</span>
                </button>
                <button
                  onClick={() => setActiveSection('privacy')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                    activeSection === 'privacy'
                      ? 'bg-sportify-green text-white'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                  style={activeSection === 'privacy' ? { backgroundColor: brandGreen, boxShadow: '0 4px 12px rgba(34, 197, 94, 0.15)' } : {}}
                >
                  <FaShieldAlt className="w-5 h-5" style={{ color: activeSection === 'privacy' ? '#ffffff' : '#374151' }} />
                  <span className="font-medium">Privacy & Security</span>
                </button>
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Personal Information Section */}
            {activeSection === 'personal' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Personal Information</h2>
                {loadingProfile ? (
                  <div className="text-center py-8">
                    <p className="text-gray-600">Loading profile...</p>
                  </div>
                ) : (
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2 flex items-center gap-2">
                      <FaUser className="w-4 h-4 text-sportify-green" />
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={personalInfo.fullName}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, fullName: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2 flex items-center gap-2">
                      <FaEnvelope className="w-4 h-4 text-sportify-green" />
                      Email Address
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        value={personalInfo.email}
                        disabled
                        className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-lg bg-gray-50 cursor-not-allowed focus:outline-none"
                        title="Email cannot be changed"
                      />
                      <FaCheckCircle className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-sportify-green" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2 flex items-center gap-2">
                      <FaPhone className="w-4 h-4 text-sportify-green" />
                      Phone Number
                    </label>
                    <div className="flex gap-3">
                      <input
                        type="tel"
                        value={personalInfo.phone}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, phone: e.target.value })}
                        placeholder="+1 234 567 8900"
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green focus:border-transparent"
                      />
                      <button 
                        onClick={handleVerifyPhone}
                        className="px-6 py-3 text-white rounded-lg font-medium transition-colors shadow-md"
                        style={{ backgroundColor: brandGreen }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = brandGreenDark }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = brandGreen }}
                      >
                        Verify
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2 flex items-center gap-2">
                      <FaGlobe className="w-4 h-4 text-sportify-green" />
                      Country/Region
                    </label>
                    <select 
                      value={personalInfo.country}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, country: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green focus:border-transparent appearance-none bg-white"
                    >
                      <option value="">Select Country/Region</option>
                      <optgroup label="North America">
                        <option>United States</option>
                        <option>Canada</option>
                        <option>Mexico</option>
                      </optgroup>
                      <optgroup label="Europe">
                        <option>United Kingdom</option>
                        <option>Germany</option>
                        <option>France</option>
                        <option>Italy</option>
                        <option>Spain</option>
                        <option>Netherlands</option>
                        <option>Belgium</option>
                        <option>Switzerland</option>
                        <option>Austria</option>
                        <option>Sweden</option>
                        <option>Norway</option>
                        <option>Denmark</option>
                        <option>Poland</option>
                        <option>Portugal</option>
                        <option>Greece</option>
                        <option>Ireland</option>
                      </optgroup>
                      <optgroup label="Asia">
                        <option>India</option>
                        <option>China</option>
                        <option>Japan</option>
                        <option>South Korea</option>
                        <option>Singapore</option>
                        <option>Malaysia</option>
                        <option>Thailand</option>
                        <option>Philippines</option>
                        <option>Indonesia</option>
                        <option>Vietnam</option>
                        <option>Bangladesh</option>
                        <option>Pakistan</option>
                        <option>Sri Lanka</option>
                        <option>Nepal</option>
                        <option>Myanmar</option>
                        <option>Cambodia</option>
                        <option>Laos</option>
                        <option>Mongolia</option>
                        <option>Taiwan</option>
                        <option>Hong Kong</option>
                        <option>United Arab Emirates</option>
                        <option>Saudi Arabia</option>
                        <option>Qatar</option>
                        <option>Kuwait</option>
                        <option>Bahrain</option>
                        <option>Oman</option>
                        <option>Jordan</option>
                        <option>Lebanon</option>
                        <option>Israel</option>
                        <option>Turkey</option>
                        <option>Iran</option>
                        <option>Iraq</option>
                      </optgroup>
                      <optgroup label="Oceania">
                        <option>Australia</option>
                        <option>New Zealand</option>
                        <option>Fiji</option>
                        <option>Papua New Guinea</option>
                      </optgroup>
                      <optgroup label="South America">
                        <option>Brazil</option>
                        <option>Argentina</option>
                        <option>Chile</option>
                        <option>Colombia</option>
                        <option>Peru</option>
                        <option>Venezuela</option>
                      </optgroup>
                      <optgroup label="Africa">
                        <option>South Africa</option>
                        <option>Egypt</option>
                        <option>Nigeria</option>
                        <option>Kenya</option>
                        <option>Morocco</option>
                        <option>Ghana</option>
                        <option>Ethiopia</option>
                      </optgroup>
                    </select>
                  </div>
                  {saveMessage.text && (
                    <div className={`p-3 rounded-lg ${
                      saveMessage.type === 'success' 
                        ? 'bg-green-50 text-green-700' 
                        : 'bg-red-50 text-red-700'
                    }`}>
                      {saveMessage.text}
                    </div>
                  )}
                  <div className="flex justify-end pt-4">
                    <button
                      onClick={handleSaveProfile}
                      disabled={saving || loadingProfile}
                      className="px-6 py-3 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg inline-flex items-center gap-2"
                      style={{ backgroundColor: brandGreen }}
                      onMouseEnter={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.backgroundColor = brandGreenDark }}
                      onMouseLeave={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.backgroundColor = brandGreen }}
                    >
                      <FaEdit className="w-4 h-4" />
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
                )}
              </div>
            )}


            {/* Change Password Section */}
            {activeSection === 'password' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Change Password</h2>
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">Current Password</label>
                    <div className="relative">
                      <input
                        type={showCurrentPassword ? 'text' : 'password'}
                        className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                      />
                      <button
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showCurrentPassword ? <FaEyeSlash className="w-5 h-5" /> : <FaEye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">New Password</label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                      />
                      <button
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showNewPassword ? <FaEyeSlash className="w-5 h-5" /> : <FaEye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">Confirm New Password</label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                      />
                      <button
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showConfirmPassword ? <FaEyeSlash className="w-5 h-5" /> : <FaEye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-end pt-4">
                    <button onClick={handleUpdatePassword} className="px-6 py-3 bg-sportify-green text-white rounded-lg font-medium hover:bg-sportify-green-dark transition-colors">
                      Update Password
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Privacy & Security Section */}
            {activeSection === 'privacy' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Privacy & Security</h2>
                <div className="space-y-6">
                  <div className="flex items-center justify-between py-4 border-b border-gray-200">
                    <div>
                      <h3 className="font-medium text-gray-900 mb-1">Two-Factor Authentication</h3>
                      <p className="text-sm text-gray-600">Add an extra layer of security to your account</p>
                    </div>
                    <button
                      onClick={() => setTwoFactorEnabled(!twoFactorEnabled)}
                      className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                      style={{ backgroundColor: twoFactorEnabled ? 'rgb(34, 197, 94)' : '#d1d5db' }}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          twoFactorEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-4 border-b border-gray-200">
                    <div>
                      <h3 className="font-medium text-gray-900 mb-1">Email Notifications</h3>
                      <p className="text-sm text-gray-600">Receive updates about your orders and promotions</p>
                    </div>
                    <button
                      onClick={() => setEmailNotifications(!emailNotifications)}
                      className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                      style={{ backgroundColor: emailNotifications ? 'rgb(34, 197, 94)' : '#d1d5db' }}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          emailNotifications ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="pt-4">
                    <button onClick={handleDeleteAccount} className="flex items-center gap-2 text-red-600 hover:text-red-700 font-medium">
                      <FaTrash className="w-5 h-5" />
                      Delete Account
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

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

export default UserProfile
