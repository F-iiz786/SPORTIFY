import { useState, useEffect, useCallback } from 'react'
import { 
  FaArrowLeft, 
  FaSave,
  FaCog,
  FaGlobe,
  FaShieldAlt,
  FaBell,
  FaCheckCircle,
  FaPalette,
  FaExclamationCircle,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaMoon,
  FaSun,
  FaSpinner
} from 'react-icons/fa'
import adminSettingsData from '../data/adminSettingsData.json'
import apiService from '../services/api'

const AdminSettings = ({ onBack, currentUser }) => {
  const [activeTab, setActiveTab] = useState('general')
  const [settings, setSettings] = useState(adminSettingsData)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  
  // Theme state
  const [theme, setTheme] = useState(() => {
    // Get theme from localStorage or default to 'light'
    const savedTheme = localStorage.getItem('admin-theme') || 'light'
    return savedTheme
  })
  
  // Password change state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [showSuccessMessage, setShowSuccessMessage] = useState(null)

  // Fetch settings from API (if available) or use local data
  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      // TODO: Replace with actual API call when endpoint is available
      // const response = await apiService.getAdminSettings()
      // if (response.success && response.data) {
      //   setSettings(response.data.settings || adminSettingsData)
      // }
      
      // For now, use local data but set loading to false
      // Merge with any saved settings from localStorage
      const savedSettings = localStorage.getItem('admin-settings')
      if (savedSettings) {
        try {
          const parsed = JSON.parse(savedSettings)
          setSettings({ ...adminSettingsData, ...parsed })
        } catch (e) {
          console.error('Failed to parse saved settings:', e)
        }
      }
    } catch (err) {
      console.error('Failed to fetch settings:', err)
      setError('Failed to load settings. Using default values.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    localStorage.setItem('admin-theme', theme)
  }, [theme])

  const handleSave = async () => {
    try {
      setSaving(true)
      setError(null)
      
      // TODO: Replace with actual API call when endpoint is available
      // const response = await apiService.updateAdminSettings(settings)
      // if (!response.success) {
      //   throw new Error(response.error || 'Failed to save settings')
      // }
      
      // For now, save to localStorage
      localStorage.setItem('admin-settings', JSON.stringify(settings))
      
      setSaved(true)
      setShowSuccessMessage({ message: 'Settings saved successfully!' })
      setTimeout(() => setSaved(false), 3000)
      
      // Hide success message after 3 seconds
      setTimeout(() => {
        setShowSuccessMessage(null)
      }, 3000)
    } catch (err) {
      console.error('Failed to save settings:', err)
      setError(err.message || 'Failed to save settings. Please try again.')
      setShowSuccessMessage({ message: 'Failed to save settings', error: true })
      setTimeout(() => {
        setShowSuccessMessage(null)
      }, 5000)
    } finally {
      setSaving(false)
    }
  }

  const handleInputChange = (section, key, value) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value
      }
    }))
  }

  const handleToggle = (section, key) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: !prev[section][key]
      }
    }))
  }

  const handlePasswordChange = async () => {
    setPasswordError('')
    setPasswordSuccess(false)
    setChangingPassword(true)

    try {
      // Validation
      if (!currentPassword || !newPassword || !confirmPassword) {
        setPasswordError('All password fields are required')
        return
      }

      if (newPassword.length < 8) {
        setPasswordError('New password must be at least 8 characters long')
        return
      }

      if (newPassword !== confirmPassword) {
        setPasswordError('New password and confirm password do not match')
        return
      }

      if (currentPassword === newPassword) {
        setPasswordError('New password must be different from current password')
        return
      }

      // Change password using API
      const userId = localStorage.getItem('sportify_user_id')
      if (!userId) {
        setPasswordError('User ID not found. Please log in again.')
        return
      }

      const response = await apiService.updateProfile(userId, {
        currentPassword,
        newPassword,
        confirmPassword
      })

      if (response.success) {
        setPasswordSuccess(true)
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
        setTimeout(() => {
          setPasswordSuccess(false)
        }, 5000)
      } else {
        setPasswordError(response.error || response.message || 'Failed to change password')
      }
    } catch (err) {
      console.error('Failed to change password:', err)
      setPasswordError(err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to change password. Please try again.')
    } finally {
      setChangingPassword(false)
    }
  }

  const tabs = [
    { id: 'general', label: 'General', icon: FaGlobe },
    { id: 'security', label: 'Security', icon: FaShieldAlt },
    { id: 'appearance', label: 'Appearance', icon: FaPalette },
    { id: 'notifications', label: 'Notifications', icon: FaBell }
  ]

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <header className={`${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b sticky top-0 z-50`}>
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else {
                    onBack && onBack()
                  }
                }}
                className={`p-2 ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100'} rounded-lg transition-colors`}
                style={{ color: theme === 'dark' ? '#d1d5db' : 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Settings</h1>
                <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Configure platform settings and preferences</p>
              </div>
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 text-white rounded-lg transition-opacity flex items-center gap-2 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              onMouseEnter={(e) => {
                if (!saving) e.currentTarget.style.opacity = '0.9'
              }}
              onMouseLeave={(e) => {
                if (!saving) e.currentTarget.style.opacity = '1'
              }}
            >
              {saving ? (
                <>
                  <FaSpinner className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <FaSave className="w-4 h-4" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar Tabs */}
        <aside className={`w-64 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-r min-h-screen`}>
          <nav className="p-4">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition-colors ${
                  activeTab === tab.id
                    ? 'text-white shadow-md'
                    : theme === 'dark' 
                      ? 'text-gray-300 hover:bg-gray-700' 
                      : 'text-gray-700 hover:bg-gray-100'
                }`}
                style={activeTab === tab.id ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
              >
                <tab.icon className="w-5 h-5" />
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg flex items-start gap-3">
              <FaExclamationCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-800">Error</p>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          )}

          {saved && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
              <FaCheckCircle className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
              <p className="text-sm" style={{ color: 'rgb(34, 197, 94)' }}>Settings saved successfully!</p>
            </div>
          )}

          {loading && (
            <div className="mb-4 flex items-center justify-center py-8">
              <FaSpinner className="w-8 h-8 animate-spin" style={{ color: 'rgb(34, 197, 94)' }} />
              <p className="ml-3 text-gray-600">Loading settings...</p>
            </div>
          )}

          {/* General Settings */}
          {activeTab === 'general' && (
            <div className={`${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-lg shadow-sm p-6 border`}>
              <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'} mb-6 flex items-center gap-2`}>
                <FaGlobe className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                General Settings
              </h2>
              <div className="space-y-6">
                <div>
                  <label className={`block text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    Platform Name
                  </label>
                  <input
                    type="text"
                    value={settings.general.platformName}
                    onChange={(e) => handleInputChange('general', 'platformName', e.target.value)}
                    className={`w-full px-4 py-2 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'} border rounded-lg focus:outline-none transition-colors`}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = ''
                      e.currentTarget.style.borderColor = ''
                    }}
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    Platform Email
                  </label>
                  <input
                    type="email"
                    value={settings.general.platformEmail}
                    onChange={(e) => handleInputChange('general', 'platformEmail', e.target.value)}
                    className={`w-full px-4 py-2 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'} border rounded-lg focus:outline-none transition-colors`}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = ''
                      e.currentTarget.style.borderColor = ''
                    }}
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    Platform Phone
                  </label>
                  <input
                    type="tel"
                    value={settings.general.platformPhone}
                    onChange={(e) => handleInputChange('general', 'platformPhone', e.target.value)}
                    className={`w-full px-4 py-2 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'} border rounded-lg focus:outline-none transition-colors`}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = ''
                      e.currentTarget.style.borderColor = ''
                    }}
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    Timezone
                  </label>
                  <select
                    value={settings.general.timezone}
                    onChange={(e) => handleInputChange('general', 'timezone', e.target.value)}
                    className={`w-full px-4 py-3 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'} border rounded-lg focus:outline-none appearance-none cursor-pointer transition-colors`}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = ''
                      e.currentTarget.style.borderColor = ''
                    }}
                    onMouseEnter={(e) => {
                      if (document.activeElement !== e.currentTarget) {
                        e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.5)'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (document.activeElement !== e.currentTarget) {
                        e.currentTarget.style.borderColor = ''
                      }
                    }}
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23374151' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'right 1rem center',
                      paddingRight: '2.5rem'
                    }}
                  >
                    <option value="Asia/Karachi">Asia/Karachi (PKT)</option>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York (EST)</option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                  </select>
                </div>
                <div>
                  <label className={`block text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    Currency
                  </label>
                  <select
                    value={settings.general.currency}
                    onChange={(e) => handleInputChange('general', 'currency', e.target.value)}
                    className={`w-full px-4 py-3 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'} border rounded-lg focus:outline-none appearance-none cursor-pointer transition-colors`}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = ''
                      e.currentTarget.style.borderColor = ''
                    }}
                    onMouseEnter={(e) => {
                      if (document.activeElement !== e.currentTarget) {
                        e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.5)'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (document.activeElement !== e.currentTarget) {
                        e.currentTarget.style.borderColor = ''
                      }
                    }}
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23374151' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'right 1rem center',
                      paddingRight: '2.5rem'
                    }}
                  >
                    <option value="USD">USD ($)</option>
                    <option value="PKR">PKR (₨)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
                <div>
                  <label className={`block text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    Language
                  </label>
                  <select
                    value={settings.general.language}
                    onChange={(e) => handleInputChange('general', 'language', e.target.value)}
                    className={`w-full px-4 py-3 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'} border rounded-lg focus:outline-none appearance-none cursor-pointer transition-colors`}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = ''
                      e.currentTarget.style.borderColor = ''
                    }}
                    onMouseEnter={(e) => {
                      if (document.activeElement !== e.currentTarget) {
                        e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.5)'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (document.activeElement !== e.currentTarget) {
                        e.currentTarget.style.borderColor = ''
                      }
                    }}
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23374151' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'right 1rem center',
                      paddingRight: '2.5rem'
                    }}
                  >
                    <option value="en">English</option>
                    <option value="ur">Urdu</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                  </select>
                </div>
                <div className={`flex items-center justify-between p-4 ${theme === 'dark' ? 'bg-yellow-900/20 border-yellow-800' : 'bg-yellow-50 border-yellow-200'} border rounded-lg`}>
                  <div>
                    <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Maintenance Mode</p>
                    <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Temporarily disable platform access for all users</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.general.maintenanceMode}
                      onChange={() => handleToggle('general', 'maintenanceMode')}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-sportify-green/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sportify-green"></div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Security Settings */}
          {activeTab === 'security' && (
            <div className={`${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-lg shadow-sm p-6 border`}>
              <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'} mb-6 flex items-center gap-2`}>
                <FaShieldAlt className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                Security Settings
              </h2>
              
              {/* Change Password Section */}
              <div className={`p-6 ${theme === 'dark' ? 'bg-gradient-to-r from-gray-700 to-gray-800 border-gray-600' : 'bg-gradient-to-r from-blue-50 to-green-50 border-blue-200'} border rounded-lg shadow-sm`}>
                <div className="flex items-center gap-3 mb-4">
                  <FaLock className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                  <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Change Admin Password</h3>
                </div>
                
                {passwordError && (
                  <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg flex items-start gap-3">
                    <FaExclamationCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-red-800">Password Change Failed</p>
                      <p className="text-sm text-red-700">{passwordError}</p>
                    </div>
                  </div>
                )}
                
                {passwordSuccess && (
                  <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                    <FaCheckCircle className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                    <p className="text-sm" style={{ color: 'rgb(34, 197, 94)' }}>Password changed successfully!</p>
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className={`block text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                      Current Password
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentPassword ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter your current password"
                        className={`w-full px-4 py-2 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'} border rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green focus:border-transparent pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className={`absolute right-3 top-1/2 -translate-y-1/2 ${theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'}`}
                      >
                        {showCurrentPassword ? <FaEyeSlash className="w-5 h-5" /> : <FaEye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter your new password (min. 8 characters)"
                        className={`w-full px-4 py-2 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'} border rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green focus:border-transparent pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className={`absolute right-3 top-1/2 -translate-y-1/2 ${theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'}`}
                      >
                        {showNewPassword ? <FaEyeSlash className="w-5 h-5" /> : <FaEye className="w-5 h-5" />}
                      </button>
                    </div>
                    <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'} mt-1`}>
                      Must be at least 8 characters long
                    </p>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm your new password"
                        className={`w-full px-4 py-2 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'} border rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green focus:border-transparent pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className={`absolute right-3 top-1/2 -translate-y-1/2 ${theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'}`}
                      >
                        {showConfirmPassword ? <FaEyeSlash className="w-5 h-5" /> : <FaEye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={handlePasswordChange}
                    disabled={changingPassword}
                    className="w-full px-4 py-3 text-white rounded-lg transition-opacity font-medium flex items-center justify-center gap-2 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                    onMouseEnter={(e) => {
                      if (!changingPassword) e.currentTarget.style.opacity = '0.9'
                    }}
                    onMouseLeave={(e) => {
                      if (!changingPassword) e.currentTarget.style.opacity = '1'
                    }}
                  >
                    {changingPassword ? (
                      <>
                        <FaSpinner className="w-5 h-5 animate-spin" />
                        Changing Password...
                      </>
                    ) : (
                      <>
                        <FaLock className="w-5 h-5" />
                        Change Password
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Notifications Settings */}
          {activeTab === 'notifications' && (
            <div className={`${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-lg shadow-sm p-6 border`}>
              <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'} mb-6 flex items-center gap-2`}>
                <FaBell className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                Notification Settings
              </h2>
              <div className="space-y-4">
                {Object.entries(settings.notifications).map(([key, value]) => (
                  <div key={key} className={`flex items-center justify-between p-4 ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'} rounded-lg`}>
                    <div>
                      <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                        {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                      </p>
                      <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        {key.includes('Alerts') && 'Receive alerts for this type of event'}
                        {key.includes('Reports') && 'Automated reports delivery'}
                        {key.includes('Notifications') && 'Enable/disable notification channels'}
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={value}
                        onChange={() => handleToggle('notifications', key)}
                        className="sr-only peer"
                      />
                      <div 
                        className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:shadow-md peer-checked:bg-green-600"
                        style={{
                          '--tw-ring-color': 'rgba(34, 197, 94, 0.2)',
                        }}
                      ></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Appearance Settings */}
          {activeTab === 'appearance' && (
            <div className={`${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-lg shadow-sm p-6 border`}>
              <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'} mb-6 flex items-center gap-2`}>
                <FaPalette className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                Appearance Settings
              </h2>
              <div className="space-y-6">
                {/* Dark Mode / Light Mode Toggle */}
                <div className={`p-6 ${theme === 'dark' ? 'bg-gradient-to-r from-gray-700 to-gray-800 border-gray-600' : 'bg-gradient-to-r from-gray-50 to-gray-100 border-gray-200'} border rounded-lg`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      {theme === 'dark' ? (
                        <FaMoon className="w-6 h-6 text-gray-300" />
                      ) : (
                        <FaSun className="w-6 h-6 text-yellow-500" />
                      )}
                      <div>
                        <p className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'} text-lg`}>Theme Mode</p>
                        <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Switch between light and dark mode</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-4 mt-6">
                    <button
                      onClick={() => {
                        setTheme('light')
                        handleInputChange('appearance', 'theme', 'light')
                      }}
                      className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                        theme === 'light'
                          ? 'bg-green-50'
                          : theme === 'dark'
                            ? 'border-gray-600 bg-gray-700 hover:border-gray-500'
                            : 'border-gray-300 bg-white hover:border-gray-400'
                      }`}
                      style={theme === 'light' ? { borderColor: 'rgb(34, 197, 94)', backgroundColor: 'rgba(34, 197, 94, 0.1)' } : {}}
                    >
                      <div className="flex flex-col items-center gap-2">
                        <FaSun className={`w-8 h-8 ${theme === 'light' ? '' : 'text-gray-400'}`} style={theme === 'light' ? { color: 'rgb(34, 197, 94)' } : {}} />
                        <span className={`font-medium ${theme === 'light' ? '' : theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} style={theme === 'light' ? { color: 'rgb(34, 197, 94)' } : {}}>
                          Light Mode
                        </span>
                        {theme === 'light' && (
                          <span className="text-xs font-medium" style={{ color: 'rgb(34, 197, 94)' }}>Active</span>
                        )}
                      </div>
                    </button>
                    
                    <button
                      onClick={() => {
                        setTheme('dark')
                        handleInputChange('appearance', 'theme', 'dark')
                      }}
                      className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                        theme === 'dark'
                          ? 'bg-green-50'
                          : 'border-gray-300 bg-white hover:border-gray-400'
                      }`}
                      style={theme === 'dark' ? { borderColor: 'rgb(34, 197, 94)', backgroundColor: 'rgba(34, 197, 94, 0.1)' } : {}}
                    >
                      <div className="flex flex-col items-center gap-2">
                        <FaMoon className={`w-8 h-8 ${theme === 'dark' ? '' : 'text-gray-400'}`} style={theme === 'dark' ? { color: 'rgb(34, 197, 94)' } : {}} />
                        <span className={`font-medium ${theme === 'dark' ? '' : theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} style={theme === 'dark' ? { color: 'rgb(34, 197, 94)' } : {}}>
                          Dark Mode
                        </span>
                        {theme === 'dark' && (
                          <span className="text-xs font-medium" style={{ color: 'rgb(34, 197, 94)' }}>Active</span>
                        )}
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Success Message Toast */}
      {showSuccessMessage && (
        <div 
          className={`fixed bottom-4 right-4 text-white px-6 py-4 rounded-lg shadow-lg z-50 flex items-center gap-3 animate-fade-in ${showSuccessMessage.error ? 'bg-red-600' : ''}`}
          style={!showSuccessMessage.error ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
        >
          {showSuccessMessage.error ? (
            <FaExclamationCircle className="w-5 h-5" />
          ) : (
            <FaCheckCircle className="w-5 h-5" />
          )}
          <span>{showSuccessMessage.message}</span>
        </div>
      )}
    </div>
  )
}

export default AdminSettings
