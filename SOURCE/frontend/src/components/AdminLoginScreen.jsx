import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { FaExclamationCircle, FaEye, FaEyeSlash } from 'react-icons/fa'
import loginImage from '../../assets/login.png'
import appLogo from '../../assets/app-logo.png'
import apiService from '../services/api'

const AdminLoginScreen = ({ onLoginSuccess, onNavigateBack }) => {
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [emailOrUsername, setEmailOrUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { login } = useAuth()
  const [storeImages, setStoreImages] = useState({})
  const [loadingStoreImages, setLoadingStoreImages] = useState(true)
  
  // Default fallback image
  const defaultLoginImg = loginImage
  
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
  
  // Fetch store images on component mount
  useEffect(() => {
    const fetchStoreImages = async () => {
      setLoadingStoreImages(true)
      try {
        // Check if getStoreImages method exists, if not use a fallback
        let response
        if (apiService.getStoreImages) {
          response = await apiService.getStoreImages()
        } else {
          // Fallback: try direct API call
          const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
          const fetchResponse = await fetch(`${apiBaseUrl}/api/store-images`)
          response = await fetchResponse.json()
        }
        
        // Handle different response structures
        let images = []
        if (response.success && response.data) {
          images = response.data.images || response.data || []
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
  
  // Update error when password or email changes
  useEffect(() => {
    if (error && (emailOrUsername || password)) {
      setError('')
    }
  }, [emailOrUsername, password])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    if (!emailOrUsername || !password) {
      setError('Please enter both email/username and password')
      setIsLoading(false)
      return
    }

    try {
      // Ensure password is not trimmed (preserve exact input)
      const trimmedEmail = emailOrUsername.trim()
      // Don't trim password - preserve it exactly as entered
      const exactPassword = password
      
      console.log('🔐 Admin Login Attempt:', { 
        email: trimmedEmail, 
        emailLength: trimmedEmail.length,
        passwordLength: exactPassword.length,
        passwordFirstChar: exactPassword.charAt(0),
        passwordLastChar: exactPassword.charAt(exactPassword.length - 1),
        passwordHasSpaces: exactPassword.includes(' '),
        passwordCharCodes: exactPassword.split('').map(c => c.charCodeAt(0)).slice(0, 5) // First 5 chars as codes
      })
      
      const result = await login(trimmedEmail, exactPassword)
      
      console.log('🔐 Admin Login Result:', result)
      
      if (result.success) {
        console.log('✅ Login successful, userType:', result.userType)
        
        if (result.userType === 'admin') {
          console.log('✅ Admin user confirmed, navigating to dashboard')
          
          // Store user in localStorage if remember me is checked
          if (rememberMe) {
            localStorage.setItem('adminRememberedUser', emailOrUsername.trim())
          } else {
            localStorage.removeItem('adminRememberedUser')
          }
          
          if (onLoginSuccess) {
            // Pass the full result object for consistency
            onLoginSuccess(result)
          }
          // Don't set isLoading to false here as we're navigating away
          return
        } else {
          // Login succeeded but user is not admin
          console.warn('⚠️ Login succeeded but user is not admin:', result.userType)
          setError(`Access denied. You are logged in as ${result.userType}, but admin credentials are required.`)
          setIsLoading(false)
          return
        }
      } else {
        // Extract detailed error message
        const errorMsg = result.error || 
                        result.message || 
                        'Invalid email/username or password. Please check your credentials and try again.'
        console.error('❌ Admin login failed:', errorMsg)
        setError(errorMsg)
        
        // Clear password field on error for security
        setPassword('')
      }
    } catch (error) {
      console.error('❌ Admin login error:', error)
      
      // Extract detailed error message from various possible locations
      let errorMessage = 'Login failed. Please try again.'
      
      if (error.response?.data) {
        // Backend returned structured error
        errorMessage = error.response.data.error || 
                      error.response.data.message || 
                      error.message ||
                      errorMessage
      } else if (error.message) {
        // Network or other error
        errorMessage = error.message
      }
      
      // Check if it's a credentials error
      if (errorMessage.toLowerCase().includes('invalid') || 
          errorMessage.toLowerCase().includes('incorrect') ||
          errorMessage.toLowerCase().includes('credentials') ||
          error.response?.status === 401) {
        errorMessage = 'Invalid email/username or password. Please check your credentials and try again.'
      }
      
      setError(errorMessage)
      
      // Clear password field on error for security
      setPassword('')
      
      // Scroll error message into view if it exists
      setTimeout(() => {
        const errorElement = document.getElementById('admin-login-error-message')
        if (errorElement) {
          errorElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
          errorElement.focus()
        }
      }, 100)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Image/Video */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-black">
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 to-black/50">
          {(() => {
            const media = getStoreMedia('admin-login', defaultLoginImg)
            return media.type === 'video' ? (
              <video
                src={media.url}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover opacity-90"
                onError={(e) => {
                  e.target.style.display = 'none'
                  const img = document.createElement('img')
                  img.src = defaultLoginImg
                  img.className = 'w-full h-full object-cover opacity-90'
                  e.target.parentElement.appendChild(img)
                }}
              />
            ) : (
              <img
                src={media.url}
                alt="Admin Login"
                className="w-full h-full object-cover opacity-90"
                onError={(e) => {
                  e.target.src = defaultLoginImg
                }}
              />
            )
          })()}
        </div>
        <div className="absolute top-8 left-8">
          <div 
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
                e.target.style.display = 'none'
                const parent = e.target.parentElement
                if (!parent.querySelector('.logo-fallback')) {
                  const fallback = document.createElement('h1')
                  fallback.className = 'logo-fallback text-3xl font-bold'
                  fallback.style.color = 'rgb(34, 197, 94)'
                  fallback.textContent = 'SPORTIFY'
                  parent.appendChild(fallback)
                }
              }}
            />
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex flex-col justify-center items-center bg-white px-8 py-12">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden mb-8">
            <div 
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
                  e.target.style.display = 'none'
                  const parent = e.target.parentElement
                  if (!parent.querySelector('.logo-fallback')) {
                    const fallback = document.createElement('h1')
                    fallback.className = 'logo-fallback text-3xl font-bold'
                    fallback.style.color = 'rgb(34, 197, 94)'
                    fallback.textContent = 'SPORTIFY'
                    parent.appendChild(fallback)
                  }
                }}
              />
            </div>
          </div>

          {/* Welcome Heading */}
          <h2 className="text-4xl font-bold mb-2" style={{ color: 'rgb(34, 197, 94)' }}>
            Admin Login
          </h2>
          <p className="text-gray-500 text-lg mb-4">Access the admin dashboard</p>

          {/* Error Message */}
          {error && (
            <div 
              id="admin-login-error-message"
              className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg flex items-start gap-3 animate-fade-in shadow-md"
              role="alert"
              aria-live="polite"
            >
              <FaExclamationCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-red-900 font-semibold text-base mb-1">Login Failed</p>
                <p className="text-red-800 text-sm">{error}</p>
                {(error.toLowerCase().includes('invalid') || error.toLowerCase().includes('incorrect') || error.toLowerCase().includes('credentials')) ? (
                  <div className="mt-3 pt-3 border-t border-red-300">
                    <p className="text-red-700 text-xs font-medium">
                      💡 Tip: Make sure you're using admin credentials to access the admin panel.
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          )}

          {/* Login Form */}
          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Email/Username Field */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Email or Username
              </label>
              <input
                type="text"
                id="email"
                name="email"
                autoComplete="username"
                value={emailOrUsername}
                onChange={(e) => {
                  setEmailOrUsername(e.target.value)
                  if (error) setError('') // Clear error when user starts typing
                }}
                placeholder="Enter your email or username"
                className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
                style={{ borderColor: error ? '#ef4444' : 'rgb(34, 197, 94)' }}
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = error ? '0 0 0 2px rgba(239, 68, 68, 0.5)' : '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = 'none'
                  e.currentTarget.style.borderColor = error ? '#ef4444' : 'rgb(34, 197, 94)'
                }}
                disabled={isLoading}
              />
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError('') // Clear error when user starts typing
                  }}
                  placeholder="Enter your password"
                  className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors pr-12"
                  style={{ borderColor: error ? '#ef4444' : 'rgb(34, 197, 94)' }}
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = error ? '0 0 0 2px rgba(239, 68, 68, 0.5)' : '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = 'none'
                    e.currentTarget.style.borderColor = error ? '#ef4444' : 'rgb(34, 197, 94)'
                  }}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <FaEyeSlash className="h-5 w-5 text-gray-500" />
                  ) : (
                    <FaEye className="h-5 w-5 text-gray-500" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center">
              <input
                type="checkbox"
                id="remember"
                name="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 border-gray-300 rounded transition-colors"
                style={{ accentColor: 'rgb(34, 197, 94)' }}
              />
              <label
                htmlFor="remember"
                className="ml-2 text-sm text-gray-700"
              >
                Remember me
              </label>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full text-white py-3 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'rgb(34, 197, 94)', '--tw-ring-color': 'rgb(34, 197, 94)' }}
            >
              {isLoading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          {/* Back to Regular Login */}
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={onNavigateBack}
              className="w-full bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2"
            >
              Back to Regular Login
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminLoginScreen

