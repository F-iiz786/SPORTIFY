import { useState, useEffect } from 'react'
import signupImage from '../../assets/signup.png'
import appLogo from '../../assets/app-logo.png'
import api from '../services/api'
import apiService from '../services/api'
import { useAuth } from '../context/AuthContext'

const SignUpScreen = ({ onNavigateToLogin, onSignUpComplete, isSellerSignUp = false }) => {
  const { login } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [role, setRole] = useState(isSellerSignUp ? 'seller' : 'customer')
  const [agreeToTerms, setAgreeToTerms] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [storeImages, setStoreImages] = useState({})
  const [loadingStoreImages, setLoadingStoreImages] = useState(true)
  
  // Default fallback image
  const defaultSignupImg = signupImage
  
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
  
  // Ensure role is set to seller when isSellerSignUp is true
  useEffect(() => {
    if (isSellerSignUp) {
      setRole('seller')
    }
  }, [isSellerSignUp])
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Validation
    if (!formData.fullName || !formData.email || !formData.phone || !formData.password) {
      setError('Please fill in all required fields')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long')
      return
    }

    if (!agreeToTerms) {
      setError('Please agree to the terms and conditions')
      return
    }

    setIsSubmitting(true)
    setError('') // Clear any previous errors
    
    // Show a message that registration may take a moment
    console.log('⏳ Starting registration - this may take up to 2 minutes...')

    try {
      let phoneNumber = { countryCode: '', number: '' }
      const cleanPhone = formData.phone.replace(/\s+/g, '')
      const onlyDigits = cleanPhone.replace(/\D/g, '')
      if (cleanPhone.startsWith('+')) {
        const m = cleanPhone.match(/^\+(\d{1,3})/)
        if (m) {
          phoneNumber.countryCode = `+${m[1]}`
          phoneNumber.number = cleanPhone.substring(m[0].length).replace(/\D/g, '')
        } else {
          phoneNumber.number = onlyDigits
        }
      } else if (cleanPhone.includes('-')) {
        const parts = cleanPhone.split('-')
        const cc = parts[0].replace(/\D/g, '')
        if (cc && cc.length <= 3) {
          phoneNumber.countryCode = `+${cc}`
          phoneNumber.number = parts.slice(1).join('').replace(/\D/g, '')
        } else {
          phoneNumber.number = onlyDigits
        }
      } else if (cleanPhone.includes(' ')) {
        const parts = cleanPhone.split(' ')
        const cc = parts[0].replace(/\D/g, '')
        if (cc && cc.length <= 3) {
          phoneNumber.countryCode = `+${cc}`
          phoneNumber.number = parts.slice(1).join('').replace(/\D/g, '')
        } else {
          phoneNumber.number = onlyDigits
        }
      } else {
        phoneNumber.number = onlyDigits
      }
      
      // Remove any non-digits from the number part
      phoneNumber.number = phoneNumber.number.replace(/\D/g, '')
      
      // Validate phone number
      if (!phoneNumber.number || phoneNumber.number.length < 10) {
        setError('Please enter a valid phone number (at least 10 digits)')
        setIsSubmitting(false)
        return
      }

      // Call API to register user
      const res = await api.register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        phoneNumber: phoneNumber,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        role: role,
        termsAccepted: agreeToTerms,
      })

      console.log('Registration response:', res)
      
      // Check for success
      if (res?.success === true) {
        console.log('Registration successful')
        console.log('Registration response data:', res?.data)
        
        // Store user data and token if available (for immediate login)
        if (res?.data?.token) {
          localStorage.setItem('sportify_token', res.data.token)
        }
        if (res?.data?.user?._id) {
          localStorage.setItem('sportify_user_id', res.data.user._id)
          localStorage.setItem('sportify_user', JSON.stringify(res.data.user))
        }
        
        const userData = res.data.user
        const userType = userData.role || role
        
        // For sellers, skip email verification and go directly to seller verification
        if (userType === 'seller') {
          // Store auth data immediately (needed for API calls during seller verification)
          localStorage.setItem('sportify_user', JSON.stringify({
            ...userData,
            type: userType,
            id: userData._id,
            _id: userData._id
          }))
          localStorage.setItem('sportify_userType', userType)
          localStorage.setItem('sportify_token', res.data.token)
          localStorage.setItem('sportify_user_id', userData._id)
          
          // Mark that seller verification is required (not yet verified)
          localStorage.setItem('sportify_sellerVerificationStatus', 'draft')
          localStorage.setItem('sportify_hasSubmittedVerification', 'false')
          localStorage.setItem('sportify_sellerVerified', 'false')
          
          // Skip email verification and go directly to seller verification
          console.log('Seller registration successful - skipping email verification, going to seller verification')
          if (onSignUpComplete) {
            // For sellers, skip email verification and go directly to seller verification
            onSignUpComplete(formData.email, role, null, true) // true = skip email verification
          }
        } else {
          // For customers, authenticate immediately
          if (res?.data?.token && res?.data?.user) {
            try {
              // Store in localStorage for AuthContext to pick up
              localStorage.setItem('sportify_user', JSON.stringify({
                ...userData,
                type: userType,
                id: userData._id,
                _id: userData._id
              }))
              localStorage.setItem('sportify_userType', userType)
              localStorage.setItem('sportify_token', res.data.token)
              localStorage.setItem('sportify_user_id', userData._id)
              
              console.log('Customer authenticated after registration')
            } catch (authError) {
              console.error('Error authenticating after registration:', authError)
            }
          }
          
          // Registration successful - skip email verification and complete signup directly
          if (onSignUpComplete) {
            // Pass null for verification code to indicate no verification needed
            onSignUpComplete(formData.email, role, null, true) // true = skip verification
          }
        }
      } else {
        // Handle unexpected response
        setError(res?.error || res?.message || 'Registration failed')
        setIsSubmitting(false)
      }
    } catch (err) {
      console.error('Registration error:', err)
      console.error('Error details:', {
        message: err.message,
        response: err.response,
        request: err.request,
        config: err.config,
        code: err.code
      })
      
      // Extract error message from different possible response structures
      let errorMessage = 'Registration failed. Please try again.'
      
      if (err.response?.data) {
        // Backend returned structured error
        errorMessage = err.response.data.error ||
                      err.response.data.message ||
                      errorMessage
      } else if (err.message) {
        // Network or other error - provide more context
        errorMessage = err.message
        
        // If it's a network error, check if backend is reachable
        if (err.message.includes('Network error') || err.message.includes('connection')) {
          const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
          errorMessage = `Cannot connect to backend server at ${apiBaseUrl}. Please ensure the backend is running and check for CORS issues.`
        }
      }
      
      // Handle specific error cases with user-friendly messages
      if (errorMessage.includes('already registered') || 
          errorMessage.includes('already exists')) {
        if (errorMessage.toLowerCase().includes('email')) {
          errorMessage = 'This email is already registered. Please use a different email or log in.'
        } else if (errorMessage.toLowerCase().includes('phone')) {
          errorMessage = 'This phone number is already registered. Please use a different number.'
        }
      }
      
      setError(errorMessage)
      setIsSubmitting(false)
    }
  }

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Image and Text with Green Background */}
      <div className="hidden lg:flex lg:w-1/2 flex-col relative" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
        {/* Logo - Green filter for consistency */}
        <div className="absolute top-8 left-8 z-10">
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

        {/* Image/Video Section - Large and Prominent */}
        <div className="relative flex-1 overflow-hidden" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
          {(() => {
            const media = getStoreMedia('signup', defaultSignupImg)
            return media.type === 'video' ? (
              <video
                src={media.url}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none'
                  const img = document.createElement('img')
                  img.src = defaultSignupImg
                  img.className = 'w-full h-full object-cover'
                  e.target.parentElement.appendChild(img)
                }}
              />
            ) : (
              <img
                src={media.url}
                alt="Cyclists"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.src = defaultSignupImg
                }}
              />
            )
          })()}
        </div>

        {/* Green Text Section Below Image */}
        <div className="px-12 pb-12 pt-8 flex-shrink-0" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
          <div className="text-white">
            <h2 className="text-3xl font-bold mb-4">
              Join the Ultimate Sports Marketplace
            </h2>
            <p className="text-lg text-white/90">
              Connect with sellers, discover gear, and elevate your game
            </p>
          </div>
        </div>
      </div>

      {/* Right Side - Sign Up Form */}
      <div className="flex-1 flex flex-col justify-center items-center bg-white px-8 py-12 overflow-y-auto">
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

          {/* Header */}
          <h2 className="text-4xl font-bold text-gray-800 mb-2">
            Create your account
          </h2>
          <p className="text-gray-500 text-lg mb-8">
            Start your journey with SPORTIFY
          </p>

          {/* Sign Up Form */}
          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Full Name Field */}
            <div>
              <label
                htmlFor="fullName"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg
                    className="h-5 w-5 text-gray-400"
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
                </div>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={(e) => handleInputChange('fullName', e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full pl-10 pr-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
                  style={{ borderColor: 'rgb(34, 197, 94)' }}
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = 'none'
                    e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                  }}
                />
              </div>
            </div>

            {/* Email Address Field */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg
                    className="h-5 w-5 text-gray-400"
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
                </div>
                <input
                  type="email"
                  id="email"
                  name="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
                  style={{ borderColor: 'rgb(34, 197, 94)' }}
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = 'none'
                    e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                  }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="phone"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Phone Number
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg
                    className="h-5 w-5 text-gray-400"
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
                </div>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  placeholder="Enter phone number (e.g. +1 5551234567)"
                  className="w-full pl-10 pr-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
                  style={{ borderColor: 'rgb(34, 197, 94)' }}
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = 'none'
                    e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                  }}
                />
              </div>
            </div>

            {/* Create Password Field */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Create Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg
                    className="h-5 w-5 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-12 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
                  style={{ borderColor: 'rgb(34, 197, 94)' }}
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = 'none'
                    e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                      <path
                        fillRule="evenodd"
                        d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.906 1.28L2.293 2.293zM14.95 6.05a8 8 0 011.138 3.95c0 2.026-.879 3.84-2.273 5.073l-1.414-1.414A5.98 5.98 0 0016 10a6 6 0 00-.908-3.136l1.858 1.186zm-4.362 4.362L8.879 9.879a2.5 2.5 0 001.709 1.533zm-4.95 2.515A5.98 5.98 0 014 10c0-.538.055-1.065.162-1.573L2.03 7.895A10.024 10.024 0 00.458 10c1.274 4.057 5.064 7 9.542 7 .847 0 1.669-.105 2.454-.304l-1.551-1.551zM5.164 7.164L3.707 5.707a8.003 8.003 0 00-.777 4.293 8 8 0 002.234 5.451 8 8 0 005.451 2.234l-1.457-1.457A5.98 5.98 0 014 10c0-.785.163-1.527.453-2.21l.711.374z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </button>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Min. 8 characters
              </p>
              <p className="text-xs text-gray-500">
                Use 8+ characters with a mix of letters, numbers & symbols
              </p>
            </div>

            {/* Confirm Password Field */}
            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg
                    className="h-5 w-5 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full pl-10 pr-12 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
                  style={{ borderColor: 'rgb(34, 197, 94)' }}
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = 'none'
                    e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  aria-label="Toggle password visibility"
                >
                  {showConfirmPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                      <path
                        fillRule="evenodd"
                        d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.906 1.28L2.293 2.293zM14.95 6.05a8 8 0 011.138 3.95c0 2.026-.879 3.84-2.273 5.073l-1.414-1.414A5.98 5.98 0 0016 10a6 6 0 00-.908-3.136l1.858 1.186zm-4.362 4.362L8.879 9.879a2.5 2.5 0 001.709 1.533zm-4.95 2.515A5.98 5.98 0 014 10c0-.538.055-1.065.162-1.573L2.03 7.895A10.024 10.024 0 00.458 10c1.274 4.057 5.064 7 9.542 7 .847 0 1.669-.105 2.454-.304l-1.551-1.551zM5.164 7.164L3.707 5.707a8.003 8.003 0 00-.777 4.293 8 8 0 002.234 5.451 8 8 0 005.451 2.234l-1.457-1.457A5.98 5.98 0 014 10c0-.785.163-1.527.453-2.21l.711.374z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Role Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                I want to join as
              </label>
              <div className="flex gap-6">
                <div className="flex items-center">
                  <input
                    type="radio"
                    id="customer"
                    name="role"
                    value="customer"
                    checked={role === 'customer'}
                    onChange={(e) => setRole(e.target.value)}
                    disabled={isSellerSignUp}
                    className={`w-4 h-4 focus:ring-2 transition-colors ${
                      isSellerSignUp ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                    style={{ accentColor: 'rgb(34, 197, 94)' }}
                  />
                  <label
                    htmlFor="customer"
                    className={`ml-2 text-sm text-gray-700 ${
                      isSellerSignUp ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    Customer
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="radio"
                    id="seller"
                    name="role"
                    value="seller"
                    checked={role === 'seller'}
                    onChange={(e) => setRole(e.target.value)}
                    disabled={isSellerSignUp}
                    className={`w-4 h-4 focus:ring-2 transition-colors ${
                      isSellerSignUp ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                    style={{ accentColor: 'rgb(34, 197, 94)' }}
                  />
                  <label
                    htmlFor="seller"
                    className={`ml-2 text-sm text-gray-700 ${
                      isSellerSignUp ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    Seller
                  </label>
                </div>
              </div>
              {isSellerSignUp && (
                <p className="text-xs text-gray-500 mt-2">
                  Seller account registration mode
                </p>
              )}
            </div>

            {/* Terms and Privacy Checkbox */}
            <div className="flex items-start">
              <input
                type="checkbox"
                id="terms"
                name="terms"
                checked={agreeToTerms}
                onChange={(e) => setAgreeToTerms(e.target.checked)}
                className="mt-1 w-4 h-4 border-gray-300 rounded transition-colors"
                style={{ accentColor: 'rgb(34, 197, 94)' }}
              />
              <label
                htmlFor="terms"
                className="ml-2 text-sm text-gray-700"
              >
                I agree to SPORTIFY's{' '}
                <a
                  href="#"
                  className="hover:underline transition-colors"
                  style={{ color: 'rgb(34, 197, 94)' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'rgba(34, 197, 94, 0.8)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'rgb(34, 197, 94)'}
                >
                  Terms of Service
                </a>{' '}
                and{' '}
                <a
                  href="#"
                  className="hover:underline transition-colors"
                  style={{ color: 'rgb(34, 197, 94)' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'rgba(34, 197, 94, 0.8)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'rgb(34, 197, 94)'}
                >
                  Privacy Policy
                </a>
              </label>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Create Account Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full text-white py-3 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'rgb(34, 197, 94)', '--tw-ring-color': 'rgb(34, 197, 94)' }}
            >
              {isSubmitting ? 'Creating Account... (This may take up to 2 minutes)' : 'Create Account'}
            </button>
          </form>

          {/* Login Link */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <button
                type="button"
                onClick={onNavigateToLogin}
                className="font-medium hover:underline bg-transparent border-none cursor-pointer transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'rgba(34, 197, 94, 0.8)'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'rgb(34, 197, 94)'}
              >
                Log in
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SignUpScreen
