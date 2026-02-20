import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Upload, Image as ImageIcon, X, HelpCircle, LogOut, CheckCircle2, AlertCircle, Loader2, User } from 'lucide-react'
import { FaBell, FaUser, FaArrowLeft } from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'
import SellerNotificationPanel from './SellerNotificationPanel'
import api from '../services/api'
import apiService from '../services/api'
import { useAuth } from '../context/AuthContext'

const ListProduct = ({ onSubmit, onCancel, onLogoClick, onProfileClick, onLogout, onManageInventory, onAuctionDashboard, onViewOrderDetails, onNavigateToProductExchange }) => {
  const { user } = useAuth()
  // Form state
  const [productTitle, setProductTitle] = useState('')
  const [category, setCategory] = useState('')
  const [condition, setCondition] = useState('new-with-tags')
  const [brand, setBrand] = useState('')
  const [price, setPrice] = useState('')
  const [discountValue, setDiscountValue] = useState('')
  const [discountType, setDiscountType] = useState('percentage')
  const [description, setDescription] = useState('')
  const [usageDuration, setUsageDuration] = useState('')
  const [donateToSportsCharity, setDonateToSportsCharity] = useState(false)
  const [productImages, setProductImages] = useState([]) // Array of File objects
  const [imagePreviews, setImagePreviews] = useState([]) // Array of preview URLs
  const [saveAsDraft, setSaveAsDraft] = useState(false)
  const [imageVerifications, setImageVerifications] = useState({}) // { imageIndex: { verified, confidence, message } }
  const [verifyingImages, setVerifyingImages] = useState({}) // { imageIndex: true/false }
  const [showTrainingModal, setShowTrainingModal] = useState(false)
  
  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const [showAuctionModal, setShowAuctionModal] = useState(false)
  
  // Refs
  const fileInputRef = useRef(null)
  const profileDropdownRef = useRef(null)
  
  const [notifications, setNotifications] = useState([])
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  
  // Categories state
  const [categories, setCategories] = useState([])
  const [loadingCategories, setLoadingCategories] = useState(false)

  // Fetch categories from API
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoadingCategories(true)
        const response = await apiService.getCategories()
        if (response.success && response.data) {
          const categoryList = response.data.categories || []
          setCategories(categoryList)
        } else {
          // Fallback to default categories
          setCategories([
            { name: 'Basketball', slug: 'basketball' },
            { name: 'Cricket', slug: 'cricket' },
            { name: 'Football', slug: 'football' },
            { name: 'Tennis', slug: 'tennis' },
            { name: 'Other', slug: 'other' }
          ])
        }
      } catch (error) {
        console.error('Failed to fetch categories:', error)
        // Fallback to default categories
        setCategories([
          { name: 'Basketball', slug: 'basketball' },
          { name: 'Cricket', slug: 'cricket' },
          { name: 'Football', slug: 'football' },
          { name: 'Tennis', slug: 'tennis' },
          { name: 'Other', slug: 'other' }
        ])
      } finally {
        setLoadingCategories(false)
      }
    }
    
    fetchCategories()
  }, [])

  useEffect(() => {
    // Debounce notification loading to avoid blocking render
    const loadNotifications = async () => {
      try {
        setNotificationsLoading(true)
        // Use requestIdleCallback if available, otherwise setTimeout
        const loadAsync = () => {
          api.getNotifications(50, false).then(res => {
            const items = res?.data?.notifications || res?.notifications || []
            const transformed = items.map(n => ({
              id: n._id || n.id,
              type: n.type,
              title: n.title,
              message: n.body || n.message,
              time: n.createdAt ? new Date(n.createdAt).toLocaleString() : '',
              read: !!n.read,
              data: n.data || {}
            }))
            setNotifications(transformed)
            setNotificationsLoading(false)
          }).catch(() => {
            setNotifications([])
            setNotificationsLoading(false)
          })
        }
        
        if ('requestIdleCallback' in window) {
          requestIdleCallback(loadAsync, { timeout: 2000 })
        } else {
          setTimeout(loadAsync, 0)
        }
      } catch {
        setNotifications([])
        setNotificationsLoading(false)
      }
    }
    loadNotifications()
  }, [])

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

  // Validate form
  const validateForm = () => {
    setError('')
    
    // Basic Details
    if (!productTitle.trim()) {
      setError('Product Title is required')
      return false
    }
    if (productTitle.length > 200) {
      setError('Product Title must be 200 characters or less')
      return false
    }
    
    if (!category) {
      setError('Category is required')
      return false
    }
    const validCategories = ['Basketball', 'Cricket', 'Football', 'Tennis', 'Other']
    if (!validCategories.includes(category)) {
      setError('Please select a valid category')
      return false
    }
    
    if (!condition || (condition !== 'new-with-tags' && condition !== 'pre-owned')) {
      setError('Please select a valid condition')
      return false
    }
    
    if (!brand.trim()) {
      setError('Brand is required')
      return false
    }
    if (brand.length > 100) {
      setError('Brand must be 100 characters or less')
      return false
    }
    
    // Pricing
    if (!price || isNaN(price) || parseFloat(price) < 0) {
      setError('Please enter a valid price (must be a number >= 0)')
      return false
    }
    
    if (discountValue && (isNaN(discountValue) || parseFloat(discountValue) < 0)) {
      setError('Discount value must be a valid number >= 0')
      return false
    }
    
    // Product Information
    if (!description.trim()) {
      setError('Description is required')
      return false
    }
    if (description.length > 5000) {
      setError('Description must be 5000 characters or less')
      return false
    }
    
    if (condition === 'pre-owned' && !usageDuration) {
      setError('Usage Duration is required for pre-owned products')
      return false
    }
    
    // Images
    if (productImages.length === 0) {
      setError('At least one product image is required')
      return false
    }
    if (productImages.length > 5) {
      setError('Maximum 5 images allowed')
      return false
    }
    
    // Validate image sizes and types
    for (let i = 0; i < productImages.length; i++) {
      const file = productImages[i]
      if (file.size > 5 * 1024 * 1024) { // 5MB
        setError(`Image ${i + 1} exceeds 5MB limit. Please choose a smaller image.`)
        return false
      }
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
      if (!validTypes.includes(file.type)) {
        setError(`Image ${i + 1} must be JPEG, PNG, or WebP format`)
        return false
      }
    }
    
    return true
  }

  // Verify image with Sports-Only Detection
  const verifyImageWithAI = async (file, index) => {
    // Category is optional - sports-only detection doesn't require it
    // But we'll still pass it for backward compatibility
    
    setVerifyingImages(prev => ({ ...prev, [index]: true }))
    
    try {
      const response = await apiService.verifyProductImage(file, category)
      
      if (response.success && response.data) {
        setImageVerifications(prev => ({
          ...prev,
          [index]: {
            verified: response.data.verified,
            confidence: response.data.confidence,
            message: response.data.message,
            detectedObjects: response.data.detectedObjects || []
          }
        }))
        
        if (!response.data.verified && !response.data.fallback) {
          setError(`Image ${index + 1}: ${response.data.message}`)
        }
      } else {
        // If verification fails, reject image (strict mode)
        setImageVerifications(prev => ({
          ...prev,
          [index]: {
            verified: false,
            confidence: 0.0,
            message: 'Verification unavailable, image rejected',
            fallback: true
          }
        }))
        setError(`Image ${index + 1}: Verification unavailable, image rejected`)
      }
    } catch (err) {
      console.error('Image verification error:', err)
      // Reject image if verification fails (strict mode)
      setImageVerifications(prev => ({
        ...prev,
        [index]: {
          verified: false,
          confidence: 0.0,
          message: 'Verification failed, image rejected',
          fallback: true
        }
      }))
      setError(`Image ${index + 1}: Verification failed, image rejected`)
    } finally {
      setVerifyingImages(prev => ({ ...prev, [index]: false }))
    }
  }

  // Handle image upload
  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    
    const remainingSlots = 5 - productImages.length
    const filesToAdd = files.slice(0, remainingSlots)
    
    // Validate each file
    const validFiles = []
    for (const file of filesToAdd) {
      if (file.size > 5 * 1024 * 1024) {
        setError(`${file.name} exceeds 5MB limit. Skipping.`)
        continue
      }
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
      if (!validTypes.includes(file.type)) {
        setError(`${file.name} must be JPEG, PNG, or WebP format. Skipping.`)
        continue
      }
      validFiles.push(file)
    }
    
    const newImages = [...productImages, ...validFiles]
    setProductImages(newImages)
    setError('') // Clear error if files are valid
    
    // Verify new images with AI
    if (category) {
      validFiles.forEach((file, idx) => {
        const actualIndex = productImages.length + idx
        verifyImageWithAI(file, actualIndex)
      })
    }
  }

  // Handle drag and drop
  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    
    const files = Array.from(e.dataTransfer.files || [])
    if (files.length === 0) return
    
    const remainingSlots = 5 - productImages.length
    const filesToAdd = files.slice(0, remainingSlots)
    
    // Validate each file
    const validFiles = []
    for (const file of filesToAdd) {
      if (file.size > 5 * 1024 * 1024) {
        setError(`${file.name} exceeds 5MB limit. Skipping.`)
        continue
      }
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
      if (!validTypes.includes(file.type)) {
        setError(`${file.name} must be JPEG, PNG, or WebP format. Skipping.`)
        continue
      }
      validFiles.push(file)
    }
    
    setProductImages([...productImages, ...validFiles])
    setError('') // Clear error if files are valid
  }

  // Remove image
  const removeImage = (index) => {
    setProductImages(productImages.filter((_, i) => i !== index))
    // Remove verification data for this image
    setImageVerifications(prev => {
      const newVerifications = {}
      Object.keys(prev).forEach(key => {
        const keyNum = parseInt(key)
        if (keyNum < index) {
          newVerifications[key] = prev[key]
        } else if (keyNum > index) {
          newVerifications[keyNum - 1] = prev[key]
        }
      })
      return newVerifications
    })
  }

  // Re-verify images when category changes
  useEffect(() => {
    if (category && productImages.length > 0) {
      productImages.forEach((file, index) => {
        verifyImageWithAI(file, index)
      })
    }
  }, [category])

  // Update image previews when productImages change
  useEffect(() => {
    // Create preview URLs for all images
    const previews = productImages.map(file => URL.createObjectURL(file))
    setImagePreviews(previews)
    
    // Cleanup function
    return () => {
      previews.forEach(url => URL.revokeObjectURL(url))
    }
  }, [productImages])

  // Handle form submission
  const handleSubmit = async (e, isDraft = false) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    
    // Validate form (skip some validations for draft)
    if (!isDraft && !validateForm()) {
      return
    }
    
    // Basic validation even for draft
    if (!productTitle.trim()) {
      setError('Product Title is required')
      return
    }
    if (productImages.length === 0 && !isDraft) {
      setError('At least one product image is required')
      return
    }
    
    setIsSubmitting(true)
    
    try {
      const formData = new FormData()
      
      // Basic Details
      formData.append('productTitle', productTitle.trim())
      formData.append('category', category)
      formData.append('condition', condition)
      formData.append('brand', brand.trim())
      
      // Pricing
      formData.append('price', parseFloat(price))
      
      // Discount (only if value > 0)
      if (discountValue && parseFloat(discountValue) > 0) {
        formData.append('discount[value]', parseFloat(discountValue))
        formData.append('discount[type]', discountType)
      }
      
      // Product Information
      formData.append('description', description.trim())
      
      if (condition === 'pre-owned' && usageDuration) {
        formData.append('usageDuration', usageDuration)
      }
      
      // Map donateToSportsCharity to addToAuctionBid for backend
      formData.append('addToAuctionBid', donateToSportsCharity ? 'true' : 'false')
      // Keep donateToSportsCharity for backward compatibility if needed
      formData.append('donateToSportsCharity', donateToSportsCharity ? 'true' : 'false')
      
      // Images
      productImages.forEach((image) => {
        formData.append('productImages', image)
      })
      
      // Save as Draft
      formData.append('saveAsDraft', (isDraft || saveAsDraft) ? 'true' : 'false')
      
      console.log('📦 Submitting product:', {
        productTitle,
        category,
        condition,
        brand,
        price,
        discountValue,
        discountType,
        description,
        usageDuration,
        donateToSportsCharity,
        imageCount: productImages.length,
        saveAsDraft: isDraft || saveAsDraft
      })
      
      const response = await api.createProduct(formData)
      
      console.log('✅ Product submission response:', response)
      
      if (response?.success) {
        setSuccess(isDraft || saveAsDraft 
          ? 'Product saved as draft successfully!' 
          : 'Product submitted for review successfully!')
        
        // Reset form or call onSubmit callback
        if (onSubmit) {
          // Extract product ID from response
          const productId = response?.data?.product?._id || 
                           response?.data?.product?.id ||
                           response?.product?._id ||
                           response?.product?.id ||
                           response?._id ||
                           response?.id
          
          setTimeout(() => {
            // Pass response with productId
            onSubmit({
              ...response,
              productId: productId
            })
          }, 2000)
        } else {
          // Reset form after 2 seconds
          setTimeout(() => {
            setProductTitle('')
            setCategory('')
            setCondition('new-with-tags')
            setBrand('')
            setPrice('')
            setDiscountValue('')
            setDiscountType('percentage')
            setDescription('')
            setUsageDuration('')
            setDonateToSportsCharity(false)
            setProductImages([])
            setSaveAsDraft(false)
            setSuccess('')
          }, 2000)
        }
      } else {
        setError(response?.error || response?.message || 'Failed to submit product')
      }
    } catch (err) {
      console.error('❌ Product submission error:', err)
      
      let errorMessage = 'Failed to submit product. Please try again.'
      
      if (err.response?.data) {
        errorMessage = err.response.data.error || 
                      err.response.data.message || 
                      errorMessage
        
        // Handle validation errors array
        if (err.response.data.errors && Array.isArray(err.response.data.errors)) {
          errorMessage = err.response.data.errors.join(', ')
        }
      } else if (err.message) {
        errorMessage = err.message
      }
      
      setError(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-8">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onCancel) {
                    onCancel()
                  } else if (onLogoClick) {
                    onLogoClick()
                  }
                }}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-100 transition-colors mr-2"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="w-5 h-5" />
              </button>
              <div 
                onClick={onLogoClick || onCancel}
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
              <nav className="text-sm">
                <button
                  onClick={onLogoClick || onCancel}
                  className="text-gray-600 cursor-pointer transition-colors"
                  style={{ '--hover-color': 'rgb(34, 197, 94)' }}
                  onMouseEnter={(e) => e.target.style.color = 'rgb(34, 197, 94)'}
                  onMouseLeave={(e) => e.target.style.color = 'rgb(107, 114, 128)'}
                >
                  Dashboard
                </button>
                <span className="text-gray-400 mx-2">›</span>
                <span className="font-medium" style={{ color: 'rgb(34, 197, 94)' }}>List New Product</span>
              </nav>
            </div>
            <div className="flex items-center gap-4">
              {/* Add Product to Exchange Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  console.log('List to Exchange button clicked', { onNavigateToProductExchange })
                  if (onNavigateToProductExchange) {
                    onNavigateToProductExchange()
                  } else {
                    console.warn('onNavigateToProductExchange prop is not provided')
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 text-white rounded-lg font-medium hover:opacity-90 transition-opacity text-sm"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
                List to Exchange
              </button>
              
              {/* Notifications */}
              <div className="relative">
                <FaBell 
                  onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                  className="h-7 w-7 cursor-pointer hover:opacity-80 transition-opacity"
                  style={{ color: 'rgb(34, 197, 94)' }}
                />
                {notifications.filter(n => !n.read).length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {notifications.filter(n => !n.read).length}
                  </span>
                )}
              </div>
              <SellerNotificationPanel
                isOpen={showNotificationPanel}
                onClose={() => setShowNotificationPanel(false)}
                notifications={notifications}
                onNotificationClick={(notification) => {
                  const markRead = async () => {
                    try {
                      await api.markNotificationAsRead(notification.id)
                      setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, read: true } : n))
                    } catch { void 0 }
                  }
                  markRead()
                  if (notification.type === 'order-placed' && onViewOrderDetails) {
                    const order = {
                      id: notification.data.orderId,
                      customer: notification.data.customer,
                      date: notification.time,
                      status: 'pending',
                      statusColor: 'bg-orange-100 text-orange-700',
                      items: [{ name: notification.data.product, quantity: 1, price: notification.data.total }],
                      total: notification.data.total,
                      email: `${notification.data.customer.toLowerCase().replace(' ', '.')}@example.com`,
                      phone: '+1 (555) 123-4567',
                      address: '123 Main Street, City, State 12345'
                    }
                    onViewOrderDetails(order)
                  } else if (notification.type === 'sold-out' && onManageInventory) {
                    onManageInventory()
                  } else if (notification.type === 'new-bid' && onAuctionDashboard) {
                    onAuctionDashboard()
                  }
                }}
                onMarkAllAsRead={async () => {
                  try {
                    await api.markAllNotificationsAsRead()
                    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
                  } catch { void 0 }
                }}
              />
              
              {/* Profile with Dropdown */}
              <div className="relative" ref={profileDropdownRef}>
                <div className="flex items-center gap-3 cursor-pointer" onClick={() => setShowProfileDropdown(!showProfileDropdown)}>
                  <button className="w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }} onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(34, 197, 94, 0.3)'} onMouseLeave={(e) => e.target.style.backgroundColor = 'rgba(34, 197, 94, 0.2)'}>
                    <FaUser className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                  </button>
                </div>

                {/* Dropdown Menu */}
                {showProfileDropdown && (
                  <div className="absolute top-12 right-0 bg-white border border-gray-200 rounded-lg shadow-lg py-2 min-w-[160px] z-50">
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false)
                        if (onProfileClick) {
                          onProfileClick()
                        }
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                      style={{ color: 'rgb(34, 197, 94)' }}
                    >
                      <User className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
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

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Title and Subtitle */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">List Your Sports Product</h1>
          <p className="text-gray-600">Fill in the details to list your product on SPORTIFY</p>
        </div>

        {/* Success Message */}
        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            {success}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        <form className="space-y-8" onSubmit={(e) => handleSubmit(e, false)}>
          {/* Basic Details Section */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Basic Details</h2>
            
            <div className="space-y-5">
              {/* Product Title */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Product Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={productTitle}
                  onChange={(e) => setProductTitle(e.target.value)}
                  placeholder="e.g., Nike Air Zoom Football Cleats"
                  maxLength={200}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent"
                  style={{
                    '--focus-ring-color': 'rgb(34, 197, 94)'
                  }}
                  onFocus={(e) => {
                    e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.target.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.target.style.boxShadow = ''
                    e.target.style.borderColor = ''
                  }}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">{productTitle.length} / 200 characters</p>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Category <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select 
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent appearance-none bg-white"
                    onFocus={(e) => {
                      e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.target.style.borderColor = 'transparent'
                    }}
                    onBlur={(e) => {
                      e.target.style.boxShadow = ''
                      e.target.style.borderColor = ''
                    }}
                    required
                    disabled={loadingCategories}
                  >
                    <option value="">
                      {loadingCategories ? 'Loading categories...' : 'Select a category'}
                    </option>
                    {categories.map((cat) => (
                      <option key={cat.slug || cat.name} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* Condition */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-3">
                  Condition <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setCondition('new-with-tags')
                      if (condition === 'pre-owned') {
                        setUsageDuration('') // Clear usage duration when switching
                      }
                    }}
                    className={`p-4 border-2 rounded-lg text-left transition-colors ${
                      condition === 'new-with-tags'
                        ? 'border-gray-900 bg-gray-50'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="font-medium text-gray-900 mb-1">New with Tags</div>
                    <div className="text-sm text-gray-500">Brand new, unused</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCondition('pre-owned')}
                    className={`p-4 border-2 rounded-lg text-left transition-colors ${
                      condition === 'pre-owned'
                        ? 'border-gray-900 bg-gray-50'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="font-medium text-gray-900 mb-1">Pre-owned</div>
                    <div className="text-sm text-gray-500">Used but in good condition</div>
                  </button>
                </div>
              </div>

              {/* Brand */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Brand <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g., Nike, Adidas, Puma"
                  maxLength={100}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent"
                  style={{
                    '--focus-ring-color': 'rgb(34, 197, 94)'
                  }}
                  onFocus={(e) => {
                    e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.target.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.target.style.boxShadow = ''
                    e.target.style.borderColor = ''
                  }}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">{brand.length} / 100 characters</p>
              </div>
            </div>
          </div>

          {/* Pricing Details Section */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Pricing Details</h2>
            
            <div className="space-y-5">
              {/* Price */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Price (USD) <span className="text-red-500">*</span>
                  {donateToSportsCharity && (
                    <span className="ml-2 text-sm text-gray-500 font-normal">(Disabled for auction - bidding starts at 0)</span>
                  )}
                </label>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  disabled={donateToSportsCharity}
                  className={`w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent ${
                    donateToSportsCharity ? 'bg-gray-100 cursor-not-allowed' : ''
                  }`}
                  required={!donateToSportsCharity}
                />
              </div>

              {/* Discount */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Discount (Optional)
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="number"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder="0"
                    min="0"
                    step="0.01"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent"
                  style={{
                    '--focus-ring-color': 'rgb(34, 197, 94)'
                  }}
                  onFocus={(e) => {
                    e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.target.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.target.style.boxShadow = ''
                    e.target.style.borderColor = ''
                  }}
                  />
                  <div className="relative">
                    <select 
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent appearance-none bg-white"
                    onFocus={(e) => {
                      e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.target.style.borderColor = 'transparent'
                    }}
                    onBlur={(e) => {
                      e.target.style.boxShadow = ''
                      e.target.style.borderColor = ''
                    }}
                    >
                      <option value="percentage">percentage</option>
                      <option value="fixed">fixed amount</option>
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Product Information Section */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Product Information</h2>
            
            <div className="space-y-5">
              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={6}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your product..."
                  maxLength={5000}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent resize-none"
                  onFocus={(e) => {
                    e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.target.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.target.style.boxShadow = ''
                    e.target.style.borderColor = ''
                  }}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">{description.length} / 5000 characters</p>
              </div>

              {/* Usage Duration - Only show if condition is pre-owned */}
              {condition === 'pre-owned' && (
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                    Usage Duration <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select 
                      value={usageDuration}
                      onChange={(e) => setUsageDuration(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent appearance-none bg-white"
                    onFocus={(e) => {
                      e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.target.style.borderColor = 'transparent'
                    }}
                    onBlur={(e) => {
                      e.target.style.boxShadow = ''
                      e.target.style.borderColor = ''
                    }}
                      required
                  >
                    <option value="">Select duration</option>
                      <option value="less-than-1-month">Less than 1 month</option>
                      <option value="1-3-months">1-3 months</option>
                      <option value="3-6-months">3-6 months</option>
                      <option value="6-12-months">6-12 months</option>
                      <option value="more-than-1-year">More than 1 year</option>
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                </div>
              </div>
              )}

              {/* Auction Checkbox */}
              <div className="flex justify-start">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={donateToSportsCharity}
                    onChange={(e) => {
                      const isChecked = e.target.checked
                      setDonateToSportsCharity(isChecked)
                      if (isChecked) {
                        setShowAuctionModal(true)
                      }
                    }}
                    className="w-5 h-5 border-gray-300 rounded"
                    style={{ accentColor: 'rgb(34, 197, 94)' }}
                  />
                  <span className="text-sm text-gray-900">Add to Auction Bid</span>
                </label>
              </div>
            </div>
          </div>

          {/* Product Images Section */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Product Images</h2>
              {category && (
                <button
                  type="button"
                  onClick={() => setShowTrainingModal(true)}
                  className="text-sm hover:underline flex items-center gap-1"
                  style={{ color: 'rgb(34, 197, 94)' }}
                >
                  <HelpCircle className="w-4 h-4" />
                  Train AI Model
                </button>
              )}
            </div>
            {category && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Sports Verification Active:</strong> Images will be automatically verified to ensure they contain sports equipment only (cricket bat, tennis racket, football, basketball, etc.). Non-sports images will be rejected.
                </p>
              </div>
            )}
            
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center transition-colors cursor-pointer"
              onMouseEnter={(e) => e.target.style.borderColor = 'rgb(34, 197, 94)'}
              onMouseLeave={(e) => e.target.style.borderColor = 'rgb(209, 213, 219)'}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-2">
                Drag and drop up to 5 images or{' '}
                <span className="hover:underline font-medium" style={{ color: 'rgb(34, 197, 94)' }}>
                  click to upload
                </span>
              </p>
              <p className="text-sm text-gray-500">Min 800x800px recommended, Max 5MB each (JPEG, PNG, WebP)</p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>

            {/* Image Count */}
            {productImages.length > 0 && (
              <p className="text-sm text-gray-600 mt-4">
                {productImages.length} / 5 images uploaded
              </p>
            )}

            {/* Image Preview Grid */}
            <div className="grid grid-cols-5 gap-4 mt-6">
              {Array.from({ length: 5 }).map((_, index) => {
                const image = productImages[index]
                const verification = imageVerifications[index]
                const isVerifying = verifyingImages[index]
                
                return (
                <div
                  key={index}
                    className={`aspect-square border-2 rounded-lg flex items-center justify-center bg-gray-50 relative overflow-hidden group ${
                      verification 
                        ? (verification.verified ? '' : 'border-red-500')
                        : 'border-dashed border-gray-200'
                    }`}
                >
                    {image ? (
                    <>
                        <img
                          src={imagePreviews[index]}
                          alt={`Product image ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      {/* Verification Status Overlay */}
                      {isVerifying && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <div className="text-white text-xs text-center">
                            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1" />
                            <span>Verifying...</span>
                          </div>
                        </div>
                      )}
                      {verification && !isVerifying && (
                        <div className={`absolute top-1 left-1 px-2 py-0.5 rounded text-xs font-medium ${
                          verification.verified 
                            ? 'text-white' 
                            : 'bg-red-500 text-white'
                        }`}
                        style={verification.verified ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}>
                          {verification.verified ? (
                            <div className="flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Verified</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <AlertCircle className="w-3 h-3" />
                              <span>Rejected</span>
                            </div>
                          )}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors z-10"
                      >
                        <X className="w-3 h-3" />
                      </button>
                        <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs px-2 py-1 truncate">
                          {(image.size / 1024 / 1024).toFixed(2)} MB
                        </div>
                      {/* Verification Details Tooltip */}
                      {verification && !isVerifying && (
                        <div className="absolute bottom-full left-0 mb-2 p-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 min-w-[200px] pointer-events-none">
                          <div className="font-semibold mb-1">
                            {verification.verified ? '✓ Sports Image Verified' : '✗ Non-Sports Image Rejected'}
                          </div>
                          <div className="text-gray-300 text-[10px]">
                            {verification.message}
                          </div>
                          {verification.detectedObjects && verification.detectedObjects.length > 0 && (
                            <div className="mt-1 text-[10px] text-gray-400">
                              Detected: {verification.detectedObjects.map(obj => obj.class).join(', ')}
                            </div>
                          )}
                          {verification.confidence && (
                            <div className="mt-1 text-[10px] text-gray-400">
                              Confidence: {(verification.confidence * 100).toFixed(0)}%
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <ImageIcon className="w-8 h-8 text-gray-300" />
                  )}
                </div>
                )
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-6">
            <button
              type="button"
              onClick={onCancel}
              className="text-gray-600 hover:text-gray-900 font-medium"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={(e) => handleSubmit(e, true)}
                disabled={isSubmitting}
                className="px-6 py-3 border border-gray-300 rounded-lg text-gray-900 font-medium hover:bg-gray-50 transition-colors bg-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Saving...' : 'Save as Draft'}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-3 text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                {isSubmitting ? 'Submitting...' : 'Submit for Review'}
              </button>
            </div>
          </div>

          {/* Assistance Section */}
          <div className="pt-8 pb-6 border-t border-gray-200 text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <HelpCircle className="w-5 h-5 text-gray-600" />
              <span className="text-sm text-gray-600">
                Need assistance?{' '}
                <a href="#" className="hover:underline font-medium" style={{ color: 'rgb(34, 197, 94)' }}>
                  Contact our seller support
                </a>
              </span>
            </div>
            <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
              <a href="#" className="hover:underline" style={{ color: 'rgb(34, 197, 94)' }}>Seller Guidelines</a>
              <span className="text-gray-400">•</span>
              <a href="#" className="hover:underline" style={{ color: 'rgb(34, 197, 94)' }}>Terms & Conditions</a>
            </div>
          </div>
        </form>

        {/* Footer Copyright */}
        <div className="text-center py-6 text-sm text-gray-500">
          © 2024 SPORTIFY. All rights reserved.
        </div>
      </main>

      {/* Auction Confirmation Modal */}
      {showAuctionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Add to Auction Bid</h3>
            
            <div className="mb-6 space-y-3">
              <div>
                <p className="text-sm font-medium text-gray-700 mb-1">Product Details:</p>
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <p className="text-sm text-gray-900">
                    <span className="font-medium">Title:</span> {productTitle || 'Not set'}
                  </p>
                  {category && (
                    <p className="text-sm text-gray-900">
                      <span className="font-medium">Category:</span> {category}
                    </p>
                  )}
                  {brand && (
                    <p className="text-sm text-gray-900">
                      <span className="font-medium">Brand:</span> {brand}
                    </p>
                  )}
                  {price && (
                    <p className="text-sm text-gray-900">
                      <span className="font-medium">Listed Price:</span> $ {parseFloat(price).toFixed(2)}
                    </p>
                  )}
                </div>
              </div>
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> When a product is added to auction, bidding will always start at <strong>$0.00</strong>. 
                  The listed price is for reference only and will not be used as the starting bid.
                </p>
              </div>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowAuctionModal(false)
                  setDonateToSportsCharity(false)
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAuctionModal(false)
                  // Price field is already disabled, so we keep the auction bid checked
                }}
                className="px-4 py-2 text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Training Modal */}
      {showTrainingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Sports AI Model Training</h3>
            <p className="text-sm text-gray-600 mb-4">
              Train the sports detection model to better recognize sports equipment. Upload images that clearly show sports items to improve verification accuracy.
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category: <span className="font-semibold">{category}</span>
                </label>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-2">
                  {productImages.length} image(s) will be used for training
                </p>
              </div>
            </div>
            <div className="flex gap-3 justify-end mt-6">
              <button
                type="button"
                onClick={() => setShowTrainingModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleTrainModel}
                className="px-4 py-2 bg-sportify-green text-white rounded-lg font-medium hover:bg-sportify-green-dark transition-colors"
              >
                Start Training
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ListProduct
