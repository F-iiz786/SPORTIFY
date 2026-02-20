import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { FaExclamationCircle, FaEye, FaEyeSlash } from 'react-icons/fa'
import loginImage from '../../assets/login.png'
import appLogo from '../../assets/app-logo.png'
import apiService from '../services/api'

const LoginScreen = ({ onNavigateToSignUp, onNavigateToForgot, onLoginSuccess, onNavigateToAdminLogin, error: externalError }) => {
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
        const response = await apiService.getStoreImages()
        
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
  
  // Update error when external error changes
  useEffect(() => {
    if (externalError) {
      setError(externalError)
    }
  }, [externalError])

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
      // ✅ Call backend API - NO admin checks before this
      const result = await login(emailOrUsername.trim(), password)
      
      if (result.success) {
        // ❌ REJECT admin login attempts on regular login screen
        if (result.userType === 'admin') {
          setError('Please use the Admin Login button to login as admin')
          setIsLoading(false)
          return
        }
        
        // ✅ Only proceed if user is NOT admin (customer or seller)
        if (onLoginSuccess) {
          // Pass the full result object so App.jsx can check seller verification
          onLoginSuccess(result)
        }
      } else {
        // Extract detailed error message
        const errorMsg = result.error || 
                        result.message || 
                        'Invalid email/username or password. Please check your credentials and try again.'
        setError(errorMsg)
        
        // Clear password field on error for security
        setPassword('')
        
        // Scroll error message into view
        setTimeout(() => {
          const errorElement = document.getElementById('login-error-message')
          if (errorElement) {
            errorElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            errorElement.focus()
          }
        }, 100)
      }
    } catch (error) {
      console.error('❌ Login error:', error)
      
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
        const errorElement = document.getElementById('login-error-message')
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
            const media = getStoreMedia('login', defaultLoginImg)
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
                alt="Fitness"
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
            Welcome Back
          </h2>
          <p className="text-gray-500 text-lg mb-4">Login to your account</p>

          {/* Error Message - Positioned prominently after subtitle */}
          {error && (
            <div 
              id="login-error-message"
              className="mb-6 p-4 bg-red-50 border-2 border-red-500 rounded-lg flex items-start gap-3 animate-fade-in shadow-md"
              role="alert"
              aria-live="polite"
            >
              <FaExclamationCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-red-900 font-semibold text-base mb-1">Login Failed</p>
                <p className="text-red-800 text-sm mb-2">{error}</p>
                {(error.toLowerCase().includes('invalid') || error.toLowerCase().includes('incorrect') || error.toLowerCase().includes('credentials')) ? (
                  <div className="mt-3 pt-3 border-t border-red-300">
                    <p className="text-red-700 text-xs font-medium">
                      💡 Tip: If you recently changed your password, make sure you're using your new password.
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
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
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

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between">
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
              <button
                type="button"
                onClick={onNavigateToForgot}
                className="text-sm hover:underline bg-transparent border-none cursor-pointer transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'rgba(34, 197, 94, 0.8)'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'rgb(34, 197, 94)'}
              >
                Forgot Password?
              </button>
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

          {/* Social Login */}
          <div className="mt-8">
            <p className="text-center text-sm text-gray-500 mb-4">
              Or continue with
            </p>
            <div className="flex justify-center gap-4">
              <button
                type="button"
                className="w-12 h-12 rounded-full bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-50 transition-colors"
                aria-label="Login with Google"
              >
                <span className="text-gray-600 font-semibold text-lg">G</span>
              </button>
              <button
                type="button"
                className="w-12 h-12 rounded-full bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-50 transition-colors"
                aria-label="Login with Facebook"
              >
                <span className="text-gray-600 font-semibold text-lg">f</span>
              </button>
            </div>
          </div>

          {/* Admin Login Button */}
          <div className="mt-6">
            <button
              type="button"
              onClick={onNavigateToAdminLogin}
              className="w-full bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2"
            >
              Admin Login
            </button>
          </div>

          {/* Sign Up Link */}
          <div className="mt-4 text-center">
            <p className="text-sm text-gray-600">
              Don't have an account?{' '}
              <button
                type="button"
                onClick={onNavigateToSignUp}
                className="font-medium hover:underline bg-transparent border-none cursor-pointer transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'rgba(34, 197, 94, 0.8)'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'rgb(34, 197, 94)'}
              >
                Create account
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginScreen

