import { useState, useEffect } from 'react'
import { 
  FaShoppingCart, 
  FaUser, 
  FaUpload, 
  FaCheckCircle, 
  FaTimesCircle, 
  FaSpinner,
  FaExchangeAlt,
  FaSearch,
  FaArrowRight,
  FaArrowLeft,
  FaTag,
  FaShieldAlt,
  FaExclamationCircle
} from 'react-icons/fa'
import apiService from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import appLogo from '../../assets/app-logo.png'

const ProductExchange = ({ 
  onNavigateToHome, 
  onNavigateToCart, 
  onNavigateToAccountSettings,
  onNavigateToExchangePortal,
  onNavigateToProducts,
  onNavigateToMarketplaceSuccess,
  onNavigateToExchangeOfferSent,
  fromMarketplace = false // New prop to indicate coming from marketplace
}) => {
  const [currentStep, setCurrentStep] = useState(fromMarketplace ? 1 : 1) // Start at step 1
  const { user } = useAuth()
  const { getCartCount } = useCart()
  const [uploadedPhotos, setUploadedPhotos] = useState([])
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [sportType, setSportType] = useState('')
  const [title, setTitle] = useState('')
  const [condition, setCondition] = useState('Like New')
  const [itemDescription, setItemDescription] = useState('')
  const [price, setPrice] = useState('')
  const [exchangeType, setExchangeType] = useState(fromMarketplace ? 'marketplace' : '') // Auto-set to marketplace if from marketplace
  const [selectedExchangeOption, setSelectedExchangeOption] = useState(null)
  const [availableItems, setAvailableItems] = useState([])
  const [loadingItems, setLoadingItems] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [myExchangeProducts, setMyExchangeProducts] = useState([])
  const [availableCategories, setAvailableCategories] = useState([])
  const [loadingCategories, setLoadingCategories] = useState(false)
  const [imageVerifications, setImageVerifications] = useState({}) // { imageIndex: { verified, confidence, message } }
  const [verifyingImages, setVerifyingImages] = useState({}) // { imageIndex: true/false }
  const [verificationError, setVerificationError] = useState('')

  // Fetch categories from API
  const fetchCategories = async () => {
    try {
      setLoadingCategories(true)
      const response = await apiService.getCategories()
      if (response.success && response.data) {
        const categoryList = response.data.categories || []
        setAvailableCategories(categoryList.map(cat => cat.name || cat))
        // Set default sport type to first category if available
        if (categoryList.length > 0 && !sportType) {
          setSportType(categoryList[0].name || categoryList[0])
        }
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error)
      // Fallback to default categories
      setAvailableCategories(['Basketball', 'Football', 'Tennis', 'Cricket', 'Running', 'Fitness', 'Golf', 'Outdoor'])
      if (!sportType) {
        setSportType('Basketball')
      }
    } finally {
      setLoadingCategories(false)
    }
  }

  // Fetch categories on mount
  useEffect(() => {
    fetchCategories()
  }, [])

  // Fetch user's exchange products and available items when step 2 is reached or when direct exchange is selected
  useEffect(() => {
    if (currentStep === 2) {
      if (exchangeType === 'direct') {
        fetchAvailableItems()
        fetchMyExchangeProducts()
      }
    }
  }, [currentStep, exchangeType])
  
  // Also fetch when direct exchange type is selected (even if not on step 2 yet)
  useEffect(() => {
    if (exchangeType === 'direct' && currentStep >= 2) {
      fetchAvailableItems()
    }
  }, [exchangeType])

  const fetchAvailableItems = async () => {
    try {
      setLoadingItems(true)
      // Don't filter by sportType - show all available items for direct exchange
      // This allows sellers to see all customer products regardless of sport type
      console.log('🔍 Fetching available items for direct exchange (no sportType filter)...')
      const response = await apiService.getAvailableItemsForDirectExchange(null)
      console.log('📦 Available items response:', response)
      if (response.success && response.data) {
        // Backend returns { items: [...] } or { products: [...] } for backward compatibility
        const items = response.data.items || response.data.products || []
        console.log(`✅ Found ${items.length} available items for direct exchange`, items)
        setAvailableItems(items)
      } else {
        console.error('❌ Response not successful or no data:', response)
        setAvailableItems([])
      }
    } catch (error) {
      console.error('❌ Error fetching available items:', error)
      setAvailableItems([])
    } finally {
      setLoadingItems(false)
    }
  }

  const fetchMyExchangeProducts = async () => {
    try {
      const response = await apiService.getMyExchangeProducts('available')
      if (response.success && response.data) {
        setMyExchangeProducts(response.data.products || [])
      }
    } catch (error) {
      console.error('Failed to fetch my exchange products:', error)
    }
  }

  // Verify image with YOLO11 - using generic "Sports" category
  const verifyImageWithAI = async (file, index) => {
    setVerifyingImages(prev => ({ ...prev, [index]: true }))
    setVerificationError('')
    
    try {
      // Use "Sports" as a generic category for verification
      const response = await apiService.verifyProductImage(file, 'Sports')
      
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
          setVerificationError(`Image ${index + 1}: ${response.data.message}`)
        } else {
          // Clear error if verification passes
          setVerificationError('')
        }
      } else {
        // If verification fails, mark as not verified
        setImageVerifications(prev => ({
          ...prev,
          [index]: {
            verified: false,
            confidence: 0,
            message: 'Verification unavailable, image rejected',
            fallback: false
          }
        }))
        setVerificationError(`Image ${index + 1}: Failed to verify as sports item`)
      }
    } catch (err) {
      console.error('Image verification error:', err)
      // Mark as not verified on error
      setImageVerifications(prev => ({
        ...prev,
        [index]: {
          verified: false,
          confidence: 0,
          message: 'Verification failed, image rejected',
          fallback: false
        }
      }))
      setVerificationError(`Image ${index + 1}: Failed to verify as sports item`)
    } finally {
      setVerifyingImages(prev => ({ ...prev, [index]: false }))
    }
  }

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    const remainingSlots = 5 - uploadedFiles.length
    const filesToAdd = files.slice(0, remainingSlots)

    // Validate file types and sizes
    const validFiles = []
    for (const file of filesToAdd) {
      if (file.size > 5 * 1024 * 1024) {
        setVerificationError(`${file.name} exceeds 5MB limit. Skipping.`)
        continue
      }
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
      if (!validTypes.includes(file.type)) {
        setVerificationError(`${file.name} must be JPEG, PNG, or WebP format. Skipping.`)
        continue
      }
      validFiles.push(file)
    }

    const startIndex = uploadedFiles.length
    const newFiles = validFiles.map((file, idx) => ({
      file,
      id: Date.now() + Math.random() + idx,
      url: URL.createObjectURL(file)
    }))
    
    setUploadedFiles([...uploadedFiles, ...newFiles])
    setUploadedPhotos([...uploadedPhotos, ...newFiles])
    setVerificationError('')

    // Start verification for new images
    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i]
      const index = startIndex + i
      await verifyImageWithAI(file, index)
    }
  }

  const handleRemovePhoto = (id) => {
    const photoIndex = uploadedPhotos.findIndex(photo => photo.id === id)
    setUploadedPhotos(uploadedPhotos.filter(photo => photo.id !== id))
    setUploadedFiles(uploadedFiles.filter(file => file.id !== id))
    
    // Remove verification data for this image
    if (photoIndex !== -1) {
      setImageVerifications(prev => {
        const newVerifications = {}
        Object.keys(prev).forEach(key => {
          const keyNum = parseInt(key)
          if (keyNum < photoIndex) {
            newVerifications[key] = prev[key]
          } else if (keyNum > photoIndex) {
            newVerifications[keyNum - 1] = prev[key]
          }
        })
        return newVerifications
      })
      setVerifyingImages(prev => {
        const newVerifying = {}
        Object.keys(prev).forEach(key => {
          const keyNum = parseInt(key)
          if (keyNum < photoIndex) {
            newVerifying[key] = prev[key]
          } else if (keyNum > photoIndex) {
            newVerifying[keyNum - 1] = prev[key]
          }
        })
        return newVerifying
      })
    }
  }

  const handleNext = () => {
    if (fromMarketplace) {
      // Skip step 2 if coming from marketplace, go directly to step 3
      if (currentStep < 3) {
        setCurrentStep(3)
      }
    } else {
      if (currentStep < 3) {
        setCurrentStep(currentStep + 1)
      }
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleSubmit = async () => {
    if (!title || !sportType || !condition || !price) {
      alert('Please fill in all required fields')
      return
    }

    if (uploadedFiles.length === 0) {
      alert('Please upload at least one photo')
      return
    }

    // Check if all images are verified as sports
    const allVerified = uploadedFiles.every((_, index) => {
      const verification = imageVerifications[index]
      return verification && verification.verified === true
    })

    if (!allVerified) {
      setVerificationError('All images must be verified as sports-related items. Please upload valid sports product images.')
      alert('All images must be verified as sports-related items. Please upload valid sports product images.')
      return
    }

    // Check if any images are currently being verified
    const isVerifying = Object.values(verifyingImages).some(v => v === true)
    if (isVerifying) {
      alert('Please wait for image verification to complete.')
      return
    }

    try {
      setSubmitting(true)

      // Create FormData for the request
      const formData = new FormData()
      formData.append('title', title)
      formData.append('description', itemDescription)
      formData.append('sportType', sportType)
      formData.append('condition', condition)
      formData.append('price', price)
      formData.append('exchangeType', exchangeType || 'marketplace')
      formData.append('availableForDirectExchange', exchangeType === 'direct' ? 'true' : 'false')

      // Append all image files
      uploadedFiles.forEach((fileObj, index) => {
        formData.append('images', fileObj.file)
      })

      // Submit to backend
      const response = await apiService.addExchangeProduct(formData)

      if (response.success) {
        // If direct exchange and item selected, make an offer
        if (exchangeType === 'direct' && selectedExchangeOption) {
          try {
            const offerResponse = await apiService.makeExchangeOffer(
              response.data.product._id,
              selectedExchangeOption._id,
              `I would like to exchange my ${title} for your ${selectedExchangeOption.title}`,
              'direct'
            )
            
            if (offerResponse.success && onNavigateToExchangeOfferSent) {
              // Navigate to exchange offer sent screen
              onNavigateToExchangeOfferSent({
                offer: offerResponse.data.offer,
                offeredProduct: response.data.product,
                requestedProduct: selectedExchangeOption,
                receiverName: selectedExchangeOption.userId?.fullName || selectedExchangeOption.user?.fullName || 'User',
                receiverId: selectedExchangeOption.userId?._id || selectedExchangeOption.userId || selectedExchangeOption.user?._id
              })
            } else {
              alert('Exchange offer sent successfully!')
            }
          } catch (offerError) {
            console.error('Failed to make exchange offer:', offerError)
            alert('Product added but failed to send exchange offer. Please try again.')
          }
        }

        // Navigate based on exchange type
        if (exchangeType === 'marketplace') {
          if (onNavigateToMarketplaceSuccess) {
            onNavigateToMarketplaceSuccess({
              product: response.data.product
            })
          }
        } else {
          if (onNavigateToExchangePortal) {
            onNavigateToExchangePortal()
          }
        }
      }
    } catch (error) {
      console.error('Failed to submit exchange:', error)
      alert(error.response?.data?.error || 'Failed to submit exchange. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Back + Logo */}
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateToExchangePortal) {
                    onNavigateToExchangePortal()
                  } else if (onNavigateToHome) {
                    onNavigateToHome()
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="h-5 w-5" />
              </button>
              <div 
                onClick={onNavigateToHome}
                className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity duration-200"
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
                    e.target.style.display = 'none'
                    const parent = e.target.parentElement
                    if (!parent.querySelector('.logo-fallback')) {
                      const fallback = document.createElement('h1')
                      fallback.className = 'logo-fallback text-2xl font-bold'
                      fallback.style.color = 'rgb(34, 197, 94)'
                      fallback.textContent = 'SPORTIFY'
                      parent.appendChild(fallback)
                    }
                  }}
                />
              </div>
            </div>

            {/* Right Icons */}
            <div className="flex items-center gap-4">
              <div className="relative cursor-pointer" onClick={onNavigateToCart}>
                <FaShoppingCart className="h-7 w-7" style={{ color: 'rgb(34, 197, 94)' }} />
                {getCartCount() > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                    {getCartCount()}
                  </span>
                )}
              </div>
              <div className="cursor-pointer" onClick={onNavigateToAccountSettings}>
                <FaUser className="h-7 w-7" style={{ color: 'rgb(34, 197, 94)' }} />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Title and Progress */}
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <FaExchangeAlt className="w-8 h-8" style={{ color: 'rgb(34, 197, 94)' }} />
            Product Exchange
          </h2>
          <div className="flex items-center gap-4">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold shadow-md transition-all ${
                    currentStep >= step
                      ? 'text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                  style={currentStep >= step ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                >
                  {step}
                </div>
                {step < 3 && (
                  <div
                    className={`w-12 h-1 mx-1 transition-colors ${
                      currentStep > step ? '' : 'bg-gray-200'
                    }`}
                    style={currentStep > step ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step 1: Item Details */}
        {currentStep === 1 && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-6">Item Details</h3>

            {/* Photo Upload */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Photos
              </label>
              <div
                className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer transition-colors hover:shadow-md"
                style={{
                  '--hover-border-color': 'rgb(34, 197, 94)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = ''
                }}
                onClick={() => document.getElementById('photo-upload').click()}
              >
                <input
                  id="photo-upload"
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <FaUpload className="w-12 h-12 mx-auto mb-4" style={{ color: 'rgb(34, 197, 94)' }} />
                <p className="text-gray-600 mb-1 font-medium">
                  Drag and drop up to 5 photos here, or click to upload
                </p>
                <p className="text-sm text-gray-500">
                  Supported formats: JPG, PNG, WebP (Max 5MB each)
                </p>
              </div>

              {/* Uploaded Photos */}
              {uploadedPhotos.length > 0 && (
                <div className="grid grid-cols-5 gap-4 mt-4">
                  {uploadedPhotos.map((photo, index) => {
                    const verification = imageVerifications[index]
                    const isVerifying = verifyingImages[index]
                    const isVerified = verification?.verified === true
                    const isRejected = verification && !verification.verified && !isVerifying
                    
                    return (
                      <div key={photo.id} className="relative group">
                        <div className={`relative border-2 rounded-lg overflow-hidden ${
                          isVerifying ? 'border-yellow-400' : 
                          isVerified ? 'border-green-500' : 
                          isRejected ? 'border-red-500' : 
                          'border-gray-300'
                        }`}>
                          <img
                            src={photo.url}
                            alt={`Upload ${photo.id}`}
                            className="w-full h-24 object-cover"
                          />
                          {isVerifying && (
                            <div className="absolute inset-0 bg-yellow-400 bg-opacity-20 flex items-center justify-center">
                              <FaSpinner className="w-6 h-6 animate-spin text-yellow-600" />
                            </div>
                          )}
                          {isVerified && (
                            <div className="absolute top-1 left-1 rounded-full p-1 shadow-md" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                              <FaCheckCircle className="w-3 h-3 text-white" />
                            </div>
                          )}
                          {isRejected && (
                            <div className="absolute top-1 left-1 bg-red-500 rounded-full p-1 shadow-md">
                              <FaTimesCircle className="w-3 h-3 text-white" />
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => handleRemovePhoto(photo.id)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600 transition-colors z-10 shadow-md"
                          aria-label="Remove photo"
                        >
                          <FaTimesCircle className="w-4 h-4" />
                        </button>
                        {/* Tooltip on hover */}
                        {verification && (
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-20">
                            {verification.verified ? (
                              <span>✓ Verified ({Math.round(verification.confidence * 100)}%)</span>
                            ) : (
                              <span>✗ {verification.message || 'Not verified'}</span>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Verification Error Message */}
              {verificationError && (
                <div className="mt-4 bg-red-50 border-l-4 border-red-500 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <FaExclamationCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                    <p className="text-sm text-red-600">{verificationError}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Sport Type */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-3">
                Sport Type <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={sportType}
                  onChange={(e) => setSportType(e.target.value)}
                  className="w-full px-4 py-3 pl-12 pr-10 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sportify-green focus:border-sportify-green transition-all bg-white text-gray-800 font-medium cursor-pointer hover:border-gray-300 appearance-none"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2310b981'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 1rem center',
                    backgroundSize: '1.5em 1.5em',
                    paddingRight: '2.5rem'
                  }}
                  disabled={loadingCategories}
                >
                  <option value="">Select sport type</option>
                  {loadingCategories ? (
                    <option value="">Loading categories...</option>
                  ) : (
                    availableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))
                  )}
                </select>
                <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <FaTag className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                </div>
              </div>
            </div>

            {/* Condition */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-3">
                Condition <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="w-full px-4 py-3 pl-12 pr-10 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sportify-green focus:border-sportify-green transition-all bg-white text-gray-800 font-medium cursor-pointer hover:border-gray-300 appearance-none"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2310b981'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 1rem center',
                    backgroundSize: '1.5em 1.5em',
                    paddingRight: '2.5rem'
                  }}
                >
                  <option value="">Select condition</option>
                  <option value="New">New</option>
                  <option value="Like New">Like New</option>
                  <option value="Excellent">Excellent</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                </select>
                <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <FaShieldAlt className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                </div>
              </div>
            </div>

            {/* Item Title */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Item Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Nike Basketball Shoes"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green focus:border-transparent"
                required
              />
            </div>

            {/* Item Description */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Item Description
              </label>
              <textarea
                value={itemDescription}
                onChange={(e) => setItemDescription(e.target.value)}
                placeholder="Tell us more about your sports equipment..."
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green focus:border-transparent"
              />
            </div>

            {/* Price */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Price <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">₦</span>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green focus:border-transparent"
                  required
                />
              </div>
            </div>

            {/* Next Button or Add to Marketplace Button */}
            <div className="flex justify-end">
              {fromMarketplace ? (
                <button
                  onClick={async () => {
                    if (!title || !sportType || !condition || !price || uploadedFiles.length === 0) {
                      alert('Please fill in all required fields')
                      return
                    }

                    // Check if all images are verified as sports
                    const allVerified = uploadedFiles.every((_, index) => {
                      const verification = imageVerifications[index]
                      return verification && verification.verified === true
                    })

                    if (!allVerified) {
                      setVerificationError('All images must be verified as sports-related items. Please upload valid sports product images.')
                      alert('All images must be verified as sports-related items. Please upload valid sports product images.')
                      return
                    }

                    // Check if any images are currently being verified
                    const isVerifying = Object.values(verifyingImages).some(v => v === true)
                    if (isVerifying) {
                      alert('Please wait for image verification to complete.')
                      return
                    }

                    try {
                      setSubmitting(true)

                      // Create FormData for the request
                      const formData = new FormData()
                      formData.append('title', title)
                      formData.append('description', itemDescription)
                      formData.append('sportType', sportType)
                      formData.append('condition', condition)
                      formData.append('price', price)
                      formData.append('exchangeType', 'marketplace')
                      formData.append('availableForDirectExchange', 'false')

                      // Append all image files
                      uploadedFiles.forEach((fileObj) => {
                        formData.append('images', fileObj.file)
                      })

                      // Submit to backend
                      const response = await apiService.addExchangeProduct(formData)

                      if (response.success) {
                        // Redirect to marketplace
                        if (onNavigateToExchangePortal) {
                          onNavigateToExchangePortal()
                        } else if (onNavigateToMarketplaceSuccess) {
                          onNavigateToMarketplaceSuccess({
                            product: response.data.product
                          })
                        }
                      } else {
                        alert('Failed to add item to marketplace. Please try again.')
                      }
                    } catch (error) {
                      console.error('Failed to submit to marketplace:', error)
                      alert(error.response?.data?.error || 'Failed to add item to marketplace. Please try again.')
                    } finally {
                      setSubmitting(false)
                    }
                  }}
                  disabled={
                    !title || 
                    !sportType || 
                    !condition || 
                    !price || 
                    uploadedFiles.length === 0 || 
                    submitting ||
                    !uploadedFiles.every((_, index) => {
                      const verification = imageVerifications[index]
                      return verification && verification.verified === true
                    }) ||
                    Object.values(verifyingImages).some(v => v === true)
                  }
                  className="bg-sportify-green text-white px-6 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Adding...' : 'Add to Marketplace'}
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  disabled={
                    !title || 
                    !sportType || 
                    !condition || 
                    !price || 
                    uploadedFiles.length === 0 ||
                    !uploadedFiles.every((_, index) => {
                      const verification = imageVerifications[index]
                      return verification && verification.verified === true
                    }) ||
                    Object.values(verifyingImages).some(v => v === true)
                  }
                  className="text-white px-6 py-2 rounded-lg font-medium transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                  onMouseEnter={(e) => {
                    if (!e.currentTarget.disabled) e.currentTarget.style.opacity = '0.9'
                  }}
                  onMouseLeave={(e) => {
                    if (!e.currentTarget.disabled) e.currentTarget.style.opacity = '1'
                  }}
                >
                  Next
                  <FaArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Step 2: Exchange Type - Skip if coming from marketplace */}
        {currentStep === 2 && !fromMarketplace && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-6">Exchange Type</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Direct Exchange Option */}
              <div
                onClick={async () => {
                  setExchangeType('direct')
                  setSelectedExchangeOption(null)
                  // Fetch available items for direct exchange when clicked
                  await fetchAvailableItems()
                }}
                className={`border-2 rounded-lg p-6 cursor-pointer transition-all ${
                  exchangeType === 'direct'
                    ? 'border-sportify-green bg-green-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="rounded-full p-3 shadow-md" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                    <FaExchangeAlt className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-semibold text-gray-900 mb-2">
                      Direct Exchange
                    </h4>
                    <p className="text-gray-600 text-sm">
                      Trade your item directly with another sports enthusiast. Find the perfect match and exchange items.
                    </p>
                  </div>
                </div>
              </div>

              {/* Exchange Marketplace Option */}
              <div
                onClick={async () => {
                  setExchangeType('marketplace')
                  setSelectedExchangeOption(null)
                  
                  // Immediately submit to marketplace when clicked
                  if (title && sportType && condition && price && uploadedFiles.length > 0) {
                    // Check if all images are verified as sports
                    const allVerified = uploadedFiles.every((_, index) => {
                      const verification = imageVerifications[index]
                      return verification && verification.verified === true
                    })

                    if (!allVerified) {
                      setVerificationError('All images must be verified as sports-related items. Please upload valid sports product images.')
                      alert('All images must be verified as sports-related items. Please upload valid sports product images.')
                      return
                    }

                    // Check if any images are currently being verified
                    const isVerifying = Object.values(verifyingImages).some(v => v === true)
                    if (isVerifying) {
                      alert('Please wait for image verification to complete.')
                      return
                    }

                    try {
                      setSubmitting(true)
                      
                      // Create FormData for the request
                      const formData = new FormData()
                      formData.append('title', title)
                      formData.append('description', itemDescription)
                      formData.append('sportType', sportType)
                      formData.append('condition', condition)
                      formData.append('price', price)
                      formData.append('exchangeType', 'marketplace')
                      formData.append('availableForDirectExchange', 'false')

                      // Append all image files
                      uploadedFiles.forEach((fileObj) => {
                        formData.append('images', fileObj.file)
                      })

                      // Submit to backend
                      const response = await apiService.addExchangeProduct(formData)

                      if (response.success) {
                        if (onNavigateToMarketplaceSuccess) {
                          onNavigateToMarketplaceSuccess({
                            product: response.data.product
                          })
                        } else if (onNavigateToExchangePortal) {
                          onNavigateToExchangePortal()
                        }
                      } else {
                        alert('Failed to list item on marketplace. Please try again.')
                      }
                    } catch (error) {
                      console.error('Failed to submit to marketplace:', error)
                      alert(error.response?.data?.error || 'Failed to list item on marketplace. Please try again.')
                    } finally {
                      setSubmitting(false)
                    }
                  }
                }}
                className={`border-2 rounded-lg p-6 cursor-pointer transition-all ${
                  exchangeType === 'marketplace'
                    ? 'border-sportify-green bg-green-50'
                    : 'border-gray-200 hover:border-gray-300'
                } ${submitting ? 'opacity-50 cursor-wait' : ''}`}
              >
                <div className="flex items-start gap-4">
                  <div className="rounded-full p-3 shadow-md" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                    <FaSearch className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-semibold text-gray-900 mb-2">
                      List on Marketplace
                    </h4>
                    <p className="text-gray-600 text-sm">
                      List your item on the exchange marketplace and let others make offers. Browse available items to exchange.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Exchange Options */}
            {exchangeType === 'direct' && (
              <div className="mt-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Available Items for Exchange</h4>
                {loadingItems ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">Loading available items...</p>
                  </div>
                ) : availableItems.length === 0 ? (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
                    <p className="text-yellow-800 font-medium mb-2">No items available for direct exchange</p>
                    <p className="text-yellow-700 text-sm mb-4">List your product on the marketplace instead to find exchange partners.</p>
                    <button
                      onClick={() => {
                        setExchangeType('marketplace')
                        setSelectedExchangeOption(null)
                      }}
                      className="bg-sportify-green text-white px-6 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity"
                    >
                      List on Marketplace
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {availableItems.map((item) => {
                      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
                      let imageUrl = '/placeholder-image.png'
                      if (item.images && item.images.length > 0) {
                        const firstImage = item.images[0]
                        if (firstImage.url) {
                          imageUrl = firstImage.url
                        } else if (firstImage.path) {
                          const imagePath = firstImage.path.startsWith('/') ? firstImage.path : `/${firstImage.path}`
                          imageUrl = `${apiBaseUrl}${imagePath}`
                        } else if (firstImage.filename) {
                          imageUrl = `${apiBaseUrl}/uploads/exchange/${firstImage.filename}`
                        }
                      }
                      
                      return (
                        <div
                          key={item._id}
                          className={`border rounded-lg overflow-hidden cursor-pointer transition-all ${
                            selectedExchangeOption?._id === item._id
                              ? 'border-sportify-green ring-2 ring-sportify-green'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                          onClick={() => setSelectedExchangeOption(item)}
                        >
                          <img
                            src={imageUrl}
                            alt={item.title}
                            className="w-full h-32 object-cover"
                            onError={(e) => {
                              e.target.src = '/placeholder-image.png'
                              e.target.onerror = null
                            }}
                          />
                          <div className="p-3">
                            <h5 className="font-semibold text-gray-900 text-sm mb-1">{item.title}</h5>
                            <p className="text-xs text-gray-600 mb-1">Sport: {item.sportType}</p>
                            <p className="text-xs text-gray-600 mb-2">Condition: {item.condition}</p>
                            {item.userId && (
                              <p className="text-xs text-gray-500 mb-2">By: {item.userId.fullName || 'User'}</p>
                            )}
                            <button
                              className={`w-full py-1 px-3 rounded text-sm font-medium transition-colors ${
                                selectedExchangeOption?._id === item._id
                                  ? 'bg-sportify-green text-white'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              }`}
                            >
                              {selectedExchangeOption?._id === item._id ? 'Selected' : 'Select'}
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between mt-6">
              <button
                onClick={handleBack}
                className="px-6 py-2 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
              >
                <FaArrowLeft className="w-4 h-4" />
                Back
              </button>
              {exchangeType === 'direct' ? (
                <button
                  onClick={handleSubmit}
                  disabled={
                    !exchangeType || 
                    (availableItems.length > 0 && !selectedExchangeOption) || 
                    submitting ||
                    !uploadedFiles.every((_, index) => {
                      const verification = imageVerifications[index]
                      return verification && verification.verified === true
                    }) ||
                    Object.values(verifyingImages).some(v => v === true)
                  }
                  className="text-white px-6 py-2 rounded-lg font-medium transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                  onMouseEnter={(e) => {
                    if (!e.currentTarget.disabled) e.currentTarget.style.opacity = '0.9'
                  }}
                  onMouseLeave={(e) => {
                    if (!e.currentTarget.disabled) e.currentTarget.style.opacity = '1'
                  }}
                >
                  {submitting ? (
                    <>
                      <FaSpinner className="w-4 h-4 animate-spin" />
                      Submitting...
                    </>
                  ) : availableItems.length === 0 ? (
                    <>
                      <FaSearch className="w-4 h-4" />
                      List on Marketplace
                    </>
                  ) : (
                    <>
                      Continue to Exchange
                      <FaArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  disabled={
                    !exchangeType ||
                    !uploadedFiles.every((_, index) => {
                      const verification = imageVerifications[index]
                      return verification && verification.verified === true
                    }) ||
                    Object.values(verifyingImages).some(v => v === true)
                  }
                  className="text-white px-6 py-2 rounded-lg font-medium transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                  onMouseEnter={(e) => {
                    if (!e.currentTarget.disabled) e.currentTarget.style.opacity = '0.9'
                  }}
                  onMouseLeave={(e) => {
                    if (!e.currentTarget.disabled) e.currentTarget.style.opacity = '1'
                  }}
                >
                  Next
                  <FaArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Confirmation */}
        {currentStep === 3 && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-6">Confirmation</h3>

            {/* Item Details Summary */}
            <div className="mb-6">
              <h4 className="text-lg font-semibold text-gray-900 mb-3">Item Details</h4>
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <p className="text-gray-700">
                  <span className="font-medium">Title:</span> {title}
                </p>
                <p className="text-gray-700">
                  <span className="font-medium">Sport Type:</span> {sportType}
                </p>
                <p className="text-gray-700">
                  <span className="font-medium">Condition:</span> {condition}
                </p>
                {itemDescription && (
                  <p className="text-gray-700">
                    <span className="font-medium">Description:</span> {itemDescription}
                  </p>
                )}
              </div>
            </div>

            {/* Exchange Details Summary */}
            <div className="mb-6">
              <h4 className="text-lg font-semibold text-gray-900 mb-3">Exchange Details</h4>
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <p className="text-gray-700">
                  <span className="font-medium">Method:</span> {exchangeType === 'direct' ? 'Direct Exchange' : 'List on Marketplace'}
                </p>
                {selectedExchangeOption && (
                  <p className="text-gray-700">
                    <span className="font-medium">Selected Item:</span> {selectedExchangeOption.title || selectedExchangeOption.name}
                  </p>
                )}
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="flex justify-between">
              <button
                onClick={handleBack}
                className="px-6 py-2 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
              >
                <FaArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={
                  submitting ||
                  !uploadedFiles.every((_, index) => {
                    const verification = imageVerifications[index]
                    return verification && verification.verified === true
                  }) ||
                  Object.values(verifyingImages).some(v => v === true)
                }
                className="text-white px-6 py-2 rounded-lg font-medium transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                onMouseEnter={(e) => {
                  if (!e.currentTarget.disabled) e.currentTarget.style.opacity = '0.9'
                }}
                onMouseLeave={(e) => {
                  if (!e.currentTarget.disabled) e.currentTarget.style.opacity = '1'
                }}
              >
                {submitting ? (
                  <>
                    <FaSpinner className="w-4 h-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <FaCheckCircle className="w-4 h-4" />
                    Submit Exchange
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-gray-800 text-white mt-12">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Sportify */}
            <div>
              <h5 className="font-semibold mb-4">Sportify</h5>
              <p className="text-gray-300 text-sm">Making sports accessible to everyone.</p>
            </div>

            {/* Quick Links */}
            <div>
              <h5 className="font-semibold mb-4">Quick Links</h5>
              <ul className="space-y-2 text-sm text-gray-300">
                <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Products</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Exchanges</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
              </ul>
            </div>

            {/* Support */}
            <div>
              <h5 className="font-semibold mb-4">Support</h5>
              <ul className="space-y-2 text-sm text-gray-300">
                <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-white transition-colors">FAQ</a></li>
              </ul>
            </div>

            {/* Connect */}
            <div>
              <h5 className="font-semibold mb-4">Connect</h5>
              <div className="flex gap-4">
                <a href="#" className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity">
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </a>
                <a href="#" className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity">
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                  </svg>
                </a>
                <a href="#" className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity">
                  <svg className="w-5 h-5 text-gray-800" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                    <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z"/>
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                  </svg>
                </a>
                <a href="#" className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity">
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-700 pt-8 text-center text-gray-400">
            <p>© 2024 Sportify. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default ProductExchange
