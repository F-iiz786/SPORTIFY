import { useState, useEffect, useRef } from 'react'
import apiService from '../services/api'
import { useAuth } from '../context/AuthContext'
import { X, Heart } from 'lucide-react'
import appLogo from '../../assets/app-logo.png'

const DonationProductListing = ({
  onNavigateBack,
  onNavigateToHome,
  onNavigateToAccountSettings
}) => {
  const { user } = useAuth()
  const [currentStep, setCurrentStep] = useState(1)
  const [uploadedPhotos, setUploadedPhotos] = useState([])
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [itemTitle, setItemTitle] = useState('')
  const [sportType, setSportType] = useState('')
  const [condition, setCondition] = useState('Like New')
  const [itemDescription, setItemDescription] = useState('')
  const [location, setLocation] = useState('')
  const [email, setEmail] = useState('')
  const [contactNumber, setContactNumber] = useState('')
  const [donationType] = useState('charity') // Always charity for donations
  const [selectedCharity, setSelectedCharity] = useState(null)
  const [availableCategories, setAvailableCategories] = useState([])
  const [loadingCategories, setLoadingCategories] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [imageVerifications, setImageVerifications] = useState({}) // { imageIndex: { verified, confidence, message } }
  const [verifyingImages, setVerifyingImages] = useState({}) // { imageIndex: true/false }
  const [verificationError, setVerificationError] = useState('')
  const [charities, setCharities] = useState([])
  const [loadingCharities, setLoadingCharities] = useState(false)
  const [submittedProduct, setSubmittedProduct] = useState(null)
  const [donationReferenceId, setDonationReferenceId] = useState(null)
  const fileInputRef = useRef(null)

  const conditionOptions = ['Like New', 'Good', 'Fair', 'Poor']

  // Verify image with AI - using generic "Sports" category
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

  // Fetch categories from API
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoadingCategories(true)
        console.log('Fetching categories...')
        const response = await apiService.getCategories()
        console.log('Categories API response:', response)
        
        // Response interceptor returns response.data, so we get { success: true, data: { categories: [...] } }
        let categoryList = []
        if (response) {
          if (response.success && response.data && response.data.categories) {
            categoryList = response.data.categories
          } else if (response.data && Array.isArray(response.data.categories)) {
            categoryList = response.data.categories
          } else if (response.data && Array.isArray(response.data)) {
            categoryList = response.data
          } else if (response.categories && Array.isArray(response.categories)) {
            categoryList = response.categories
          } else if (Array.isArray(response)) {
            categoryList = response
          }
        }
        
        console.log('Extracted categories list:', categoryList)
        console.log('Number of categories:', categoryList.length)
        
        if (categoryList.length > 0) {
          setAvailableCategories(categoryList.map(cat => cat.name || cat))
          if (!sportType) {
            setSportType(categoryList[0].name || categoryList[0])
          }
        } else {
          // Fallback to default categories
          setAvailableCategories(['Basketball', 'Football', 'Tennis', 'Cricket', 'Running', 'Fitness', 'Golf', 'Outdoor'])
          if (!sportType) {
            setSportType('Basketball')
          }
        }
      } catch (error) {
        console.error('Failed to fetch categories:', error)
        setAvailableCategories(['Basketball', 'Football', 'Tennis', 'Cricket', 'Running', 'Fitness', 'Golf', 'Outdoor'])
        if (!sportType) {
          setSportType('Basketball')
        }
      } finally {
        setLoadingCategories(false)
      }
    }
    fetchCategories()
  }, [])

  // Helper function to process charity image URL
  const processCharityImageUrl = (url) => {
    if (!url || !url.trim()) return ''
    
    const trimmedUrl = url.trim()
    
    // If it's already a full URL (Cloudinary or external), return as-is
    if (trimmedUrl.startsWith('http://') || trimmedUrl.startsWith('https://')) {
      return trimmedUrl
    }
    
    // Handle Windows absolute paths (C:\path\to\file)
    if (trimmedUrl.match(/^[A-Za-z]:[\\/]/)) {
      // Extract the relative path from uploads directory
      const uploadsMatch = trimmedUrl.match(/uploads[\\/](.+)$/i)
      if (uploadsMatch) {
        const relativePath = uploadsMatch[1].replace(/\\/g, '/')
        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
        return `${apiBaseUrl}/uploads/${relativePath}`
      }
      return ''
    }
    
    // Handle Unix-style paths starting with /
    if (trimmedUrl.startsWith('/')) {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
      return `${apiBaseUrl}${trimmedUrl}`
    }
    
    // Handle relative paths
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
    return `${apiBaseUrl}/${trimmedUrl.startsWith('/') ? trimmedUrl.substring(1) : trimmedUrl}`
  }

  // Fetch charities from API
  useEffect(() => {
    const fetchCharities = async () => {
      try {
        setLoadingCharities(true)
        console.log('Fetching charities...')
        const response = await apiService.getCharities()
        console.log('Charities API response:', response)
        console.log('Response type:', typeof response)
        console.log('Response keys:', response ? Object.keys(response) : 'null')
        
        // Handle different response structures
        // Backend returns: { success: true, data: { charities: [...] } }
        // Axios interceptor returns: response.data, so we get: { success: true, data: { charities: [...] } }
        let charitiesList = []
        
        if (response) {
          // Check if response has the standard structure
          if (response.success && response.data && response.data.charities) {
            charitiesList = response.data.charities
            console.log('✓ Found charities in response.success.data.charities')
          } 
          // Check if charities are directly in data
          else if (response.data && Array.isArray(response.data.charities)) {
            charitiesList = response.data.charities
            console.log('✓ Found charities in response.data.charities (array)')
          }
          // Check if response.data is the charities array
          else if (response.data && Array.isArray(response.data)) {
            charitiesList = response.data
            console.log('✓ Found charities in response.data (array)')
          }
          // Check if charities are at root level
          else if (response.charities && Array.isArray(response.charities)) {
            charitiesList = response.charities
            console.log('✓ Found charities in response.charities')
          }
          // Check if response itself is an array
          else if (Array.isArray(response)) {
            charitiesList = response
            console.log('✓ Response is array')
          } else {
            console.warn('⚠ Could not find charities in response. Response structure:', {
              hasSuccess: !!response.success,
              hasData: !!response.data,
              dataType: typeof response.data,
              dataKeys: response.data ? Object.keys(response.data) : null,
              responseKeys: Object.keys(response)
            })
          }
        } else {
          console.warn('⚠ Response is null or undefined')
        }
        
        console.log('Extracted charities list:', charitiesList)
        console.log('Number of charities:', charitiesList.length)
        
        if (charitiesList.length === 0) {
          console.warn('⚠ No charities found in response. Full response:', JSON.stringify(response, null, 2))
        }
        
        // Process image URLs
        const processedCharities = charitiesList.map(charity => {
          const imageUrl = processCharityImageUrl(charity.imageUrl || '')
          // Ensure we have both id and _id for compatibility
          const charityId = charity._id || charity.id
          console.log('Processing charity:', {
            name: charity.name,
            _id: charity._id,
            id: charity.id,
            charityId: charityId,
            originalImageUrl: charity.imageUrl,
            processedImageUrl: imageUrl
          })
          return {
            id: charityId,
            _id: charityId, // Also include _id for compatibility
            name: charity.name,
            description: charity.description || '',
            image: imageUrl
          }
        })
        
        console.log('Processed charities:', processedCharities)
        setCharities(processedCharities)
      } catch (error) {
        console.error('❌ Failed to fetch charities:', error)
        console.error('Error details:', {
          message: error.message,
          response: error.response,
          data: error.response?.data,
          status: error.response?.status,
          statusText: error.response?.statusText,
          url: error.config?.url,
          method: error.config?.method
        })
        setCharities([])
      } finally {
        setLoadingCharities(false)
      }
    }
    fetchCharities()
  }, [])

  const handleFileSelect = async (e) => {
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

  const handleRemovePhoto = (photoId) => {
    const photoIndex = uploadedPhotos.findIndex(photo => photo.id === photoId)
    setUploadedPhotos(prev => prev.filter(p => p.id !== photoId))
    setUploadedFiles(prev => prev.filter(p => p.id !== photoId))
    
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

  const handleDrop = async (e) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)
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

  const handleDragOver = (e) => {
    e.preventDefault()
  }

  const handleNext = () => {
    if (currentStep === 1) {
      // Validate step 1
      if (uploadedPhotos.length === 0) {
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
      
      if (!sportType) {
        alert('Please select a sport type')
        return
      }
      if (!condition) {
        alert('Please select a condition')
        return
      }
      if (!itemTitle.trim()) {
        alert('Please provide an item title')
        return
      }
      if (!itemDescription.trim()) {
        alert('Please provide an item description')
        return
      }
    } else if (currentStep === 2) {
      // Step 2: Charity selection is optional
      // If charity is selected, it will auto-submit
      // If not selected, user can proceed to confirmation
    }
    setCurrentStep(prev => Math.min(prev + 1, 4))
  }

  const handleBack = () => {
    // Don't allow going back from success screen
    if (currentStep === 4) return
    setCurrentStep(prev => Math.max(prev - 1, 1))
  }

  const handleSubmit = async (charityOverride = null) => {
    try {
      setSubmitting(true)

      // If charityOverride is an event object (from onClick), ignore it
      if (charityOverride && typeof charityOverride === 'object' && charityOverride.nativeEvent) {
        charityOverride = null
      }

      // Use charityOverride if provided, otherwise use selectedCharity
      const charity = charityOverride || selectedCharity
      
      // Debug: Log the charity state
      console.log('handleSubmit - Charity state:', {
        charityOverride,
        selectedCharity,
        finalCharity: charity,
        hasCharityId: charity?.id || charity?._id,
        charityId: charity?.id || charity?._id,
        charityName: charity?.name,
        charityType: typeof charity,
        isEvent: charity && typeof charity === 'object' && charity.nativeEvent ? true : false
      })

      // Validate required fields
      if (uploadedPhotos.length === 0) {
        alert('Please upload at least one photo')
        setSubmitting(false)
        return
      }
      
      if (!sportType) {
        alert('Please select a sport type')
        setSubmitting(false)
        return
      }
      
      if (!condition) {
        alert('Please select a condition')
        setSubmitting(false)
        return
      }
      
      if (!itemTitle.trim()) {
        alert('Please provide an item title')
        setSubmitting(false)
        return
      }
      
      if (!itemDescription.trim()) {
        alert('Please provide an item description')
        setSubmitting(false)
        return
      }

      if (!email.trim()) {
        alert('Please provide your email address')
        setSubmitting(false)
        return
      }

      if (!contactNumber.trim()) {
        alert('Please provide your contact number')
        setSubmitting(false)
        return
      }

      // Create FormData for the request
      const formData = new FormData()
      formData.append('title', itemTitle || `${sportType} Equipment - ${condition}`)
      formData.append('description', itemDescription)
      formData.append('sportType', sportType)
      formData.append('condition', condition)
      formData.append('location', location || '')
      formData.append('email', email.trim())
      formData.append('contactNumber', contactNumber.trim())
      formData.append('price', '0') // Donations are free
      formData.append('exchangeType', 'marketplace')
      formData.append('availableForDirectExchange', 'false')
      formData.append('donationType', 'charity') // Always charity for donations
      // Charity is optional - only append if selected and has valid ID
      console.log('Charity check in handleSubmit:', {
        charity,
        hasCharity: !!charity,
        charityId: charity?.id,
        charity_id: charity?._id,
        selectedCharity,
        charityOverride
      })
      
      if (charity && (charity.id || charity._id)) {
        const charityId = charity.id || charity._id
        console.log('Appending charity to formData:', { charityId, charityName: charity.name })
        formData.append('charityId', String(charityId))
        if (charity.name) {
          formData.append('charityName', charity.name)
        }
      } else {
        console.warn('No charity selected or charity ID missing:', charity)
      }

      // Append all image files
      uploadedFiles.forEach((fileObj) => {
        formData.append('images', fileObj.file)
      })

      // Submit to backend
      const response = await apiService.addExchangeProduct(formData)

      if (response.success) {
        // Generate reference ID
        const refId = `DON${Date.now().toString().slice(-8)}`
        setDonationReferenceId(refId)
        
        // Store submitted product data from response
        const productData = response.data?.product || response.product || {
          _id: response.data?._id || Date.now().toString(),
          title: itemTitle || `${sportType} Equipment - ${condition}`,
          images: uploadedPhotos.map(p => ({ url: p.url })),
          charityName: charity?.name || null,
          sportType: sportType,
          condition: condition,
          description: itemDescription,
          location: location
        }
        setSubmittedProduct(productData)
        
        // Move to success screen (step 4)
        setCurrentStep(4)
      } else {
        alert('Failed to submit donation. Please try again.')
      }
    } catch (error) {
      console.error('Failed to submit donation:', error)
      alert(error.response?.data?.error || 'Failed to submit donation. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header - Hide on success screen */}
      {currentStep !== 4 && (
        <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
          <div className="container mx-auto px-4 py-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  aria-label="Back"
                  onClick={() => {
                    if (window.history.length > 1) {
                      window.history.back()
                    } else if (onNavigateBack) {
                      onNavigateBack()
                    } else if (onNavigateToHome) {
                      onNavigateToHome()
                    }
                  }}
                  className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                  style={{ color: 'rgb(34, 197, 94)' }}
                >
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor"><path d="M15 19l-7-7 7-7"/></svg>
                </button>
                {/* Logo */}
                <div 
                  onClick={onNavigateToHome}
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
                        fallback.className = 'logo-fallback text-2xl font-bold'
                        fallback.style.color = 'rgb(34, 197, 94)'
                        fallback.textContent = 'SPORTIFY'
                        parent.appendChild(fallback)
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {/* Progress Indicator - Hide on success screen */}
        {currentStep !== 4 && (
          <>
            <h2 className="text-3xl font-bold text-gray-800 text-center mb-8">Product Donation</h2>
            <div className="flex items-center justify-center mb-12">
              {[1, 2, 3].map((step) => (
                <div key={step} className="flex items-center">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center font-semibold"
                    style={{
                      backgroundColor: currentStep >= step ? 'rgb(34, 197, 94)' : '#e5e7eb',
                      color: currentStep >= step ? 'white' : '#4b5563'
                    }}
                  >
                    {step}
                  </div>
                  {step < 3 && (
                    <div
                      className="w-24 h-1 mx-2"
                      style={{
                        backgroundColor: currentStep > step ? 'rgb(34, 197, 94)' : '#e5e7eb'
                      }}
                    />
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {/* Step 1: Item Details */}
        {currentStep === 1 && (
          <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-md p-8">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">Item Details</h3>

            {/* Image Upload */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload Photos (up to 5)
              </label>
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer transition-colors"
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#d1d5db'
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <p className="text-gray-600 mb-2">
                  Drag and drop up to 5 photos here, or click to upload
                </p>
                <p className="text-sm text-gray-500">Supported formats: JPG, PNG, GIF</p>
              </div>

              {/* Uploaded Images */}
              {uploadedPhotos.length > 0 && (
                <div className="grid grid-cols-3 gap-4 mt-4">
                  {uploadedPhotos.map((photo, photoIndex) => {
                    const verification = imageVerifications[photoIndex]
                    const isVerifying = verifyingImages[photoIndex] === true
                    const isVerified = verification?.verified === true
                    const isRejected = verification && !verification.verified && !verification.fallback
                    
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
                            alt="Uploaded"
                            className="w-full h-32 object-cover"
                          />
                          {isVerifying && (
                            <div className="absolute inset-0 bg-yellow-400 bg-opacity-20 flex items-center justify-center">
                              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-yellow-600"></div>
                            </div>
                          )}
                          {isVerified && (
                            <div className="absolute top-1 left-1 rounded-full p-1" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            </div>
                          )}
                          {isRejected && (
                            <div className="absolute top-1 left-1 bg-red-500 rounded-full p-1">
                              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </div>
                          )}
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleRemovePhoto(photo.id)
                          }}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600 transition-colors z-10"
                        >
                          <X className="w-4 h-4" />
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
                <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-sm text-red-600">{verificationError}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Item Title */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Item Title
              </label>
              <input
                type="text"
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                placeholder="e.g., Nike Basketball Shoes"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = 'none'
                  e.currentTarget.style.borderColor = '#d1d5db'
                }}
              />
            </div>

            {/* Sport Type */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sport Type
              </label>
              <select
                value={sportType}
                onChange={(e) => setSportType(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = 'none'
                  e.currentTarget.style.borderColor = '#d1d5db'
                }}
              >
                <option value="">Select sport type</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Condition */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = 'none'
                  e.currentTarget.style.borderColor = '#d1d5db'
                }}
              >
                {conditionOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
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
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = 'none'
                  e.currentTarget.style.borderColor = '#d1d5db'
                }}
              />
            </div>

            {/* Location/Address */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location / Address
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., New York, NY or 123 Main St, City, State"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = 'none'
                  e.currentTarget.style.borderColor = '#d1d5db'
                }}
              />
            </div>

            {/* Email */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your.email@example.com"
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = 'none'
                  e.currentTarget.style.borderColor = '#d1d5db'
                }}
              />
            </div>

            {/* Contact Number */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contact Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                placeholder="e.g., +1 234 567 8900"
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = 'none'
                  e.currentTarget.style.borderColor = '#d1d5db'
                }}
              />
            </div>

            {/* Navigation Buttons */}
            <div className="flex justify-end gap-4">
              <button
                onClick={onNavigateBack}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleNext}
                className="px-6 py-2 text-white rounded-lg hover:opacity-90"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Donation Type */}
        {currentStep === 2 && (
          <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-md p-8">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">Donation Type</h3>

            {/* Donation Type Info */}
            <div className="mb-8">
              <div 
                className="p-6 border-2 rounded-lg"
                style={{
                  borderColor: 'rgb(34, 197, 94)',
                  backgroundColor: 'rgba(34, 197, 94, 0.1)'
                }}
              >
                <Heart className="w-8 h-8 mb-3" style={{ color: 'rgb(34, 197, 94)' }} />
                <h4 className="font-semibold text-gray-800 mb-2">Donate to Charity</h4>
                <p className="text-sm text-gray-600">
                  Give directly to verified sports charities and help underprivileged youth access sports equipment.
                </p>
              </div>
            </div>

            {/* Charity Selection */}
            <div className="mb-6">
              <h4 className="text-lg font-semibold text-gray-800 mb-4">Select a Charity</h4>
              {loadingCharities ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 mx-auto mb-2" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
                  <p className="text-sm text-gray-500">Loading charities...</p>
                </div>
              ) : charities.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p className="text-sm">No charities available. Please contact admin to add charities.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {charities.map((charity) => (
                    <button
                      key={charity.id || charity._id}
                      onClick={() => {
                        console.log('Charity selected:', charity)
                        setSelectedCharity(charity)
                      }}
                      className="p-4 border-2 rounded-lg text-left transition-all"
                      style={{
                        borderColor: (selectedCharity?.id === charity.id) || (selectedCharity?._id === charity._id) || (selectedCharity?.id === charity._id)
                          ? 'rgb(34, 197, 94)'
                          : '#e5e7eb',
                        backgroundColor: (selectedCharity?.id === charity.id) || (selectedCharity?._id === charity._id) || (selectedCharity?.id === charity._id)
                          ? 'rgba(34, 197, 94, 0.1)'
                          : 'transparent'
                      }}
                      onMouseEnter={(e) => {
                        const isSelected = (selectedCharity?.id === charity.id) || (selectedCharity?._id === charity._id) || (selectedCharity?.id === charity._id)
                        if (!isSelected) {
                          e.currentTarget.style.borderColor = '#d1d5db'
                        }
                      }}
                      onMouseLeave={(e) => {
                        const isSelected = (selectedCharity?.id === charity.id) || (selectedCharity?._id === charity._id) || (selectedCharity?.id === charity._id)
                        e.currentTarget.style.borderColor = isSelected ? 'rgb(34, 197, 94)' : '#e5e7eb'
                      }}
                    >
                      <div className="flex items-start gap-4">
                        {charity.image && (
                          <img
                            src={charity.image}
                            alt={charity.name}
                            className="w-20 h-20 object-cover rounded-lg"
                            onError={(e) => {
                              e.target.style.display = 'none'
                            }}
                          />
                        )}
                        <div className="flex-1">
                          <h5 className="font-semibold text-gray-800 mb-1">{charity.name}</h5>
                          {charity.description && (
                            <p className="text-sm text-gray-600">{charity.description}</p>
                          )}
                        </div>
                        {((selectedCharity?.id === charity.id) || (selectedCharity?._id === charity._id) || (selectedCharity?.id === charity._id)) && (
                          <div className="text-white px-3 py-1 rounded-full text-sm font-medium" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                            Selected
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Navigation Buttons */}
            <div className="flex justify-between gap-4">
              <button
                onClick={handleBack}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Back
              </button>
              <button
                onClick={handleNext}
                className="px-6 py-2 text-white rounded-lg hover:opacity-90"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Confirmation */}
        {currentStep === 3 && (
          <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-md p-8">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">Confirmation</h3>

            {/* Summary */}
            <div className="mb-8 space-y-4">
              <div>
                <h4 className="font-semibold text-gray-800 mb-2">Item Details</h4>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex gap-4">
                    {/* Product Image */}
                    {uploadedPhotos.length > 0 && (
                      <div className="flex-shrink-0">
                        <img
                          src={uploadedPhotos[0].url}
                          alt="Donated Product"
                          className="w-32 h-32 object-cover rounded-lg border border-gray-300"
                        />
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">Item Title:</span> {itemTitle || `${sportType} Equipment - ${condition}`}
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        <span className="font-medium">Sport Type:</span> {sportType}
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        <span className="font-medium">Condition:</span> {condition}
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        <span className="font-medium">Description:</span> {itemDescription}
                      </p>
                      {location && (
                        <p className="text-sm text-gray-600 mt-1">
                          <span className="font-medium">Location:</span> {location}
                        </p>
                      )}
                      {email && (
                        <p className="text-sm text-gray-600 mt-1">
                          <span className="font-medium">Email:</span> {email}
                        </p>
                      )}
                      {contactNumber && (
                        <p className="text-sm text-gray-600 mt-1">
                          <span className="font-medium">Contact Number:</span> {contactNumber}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-gray-800 mb-2">Donation Details</h4>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex gap-4 items-start">
                    {/* Charity Image - Show if charity is selected */}
                    {selectedCharity && (
                      <div className="flex-shrink-0 relative">
                        {selectedCharity.image ? (
                          <img
                            src={selectedCharity.image}
                            alt={selectedCharity.name || 'Charity'}
                            className="w-32 h-32 object-cover rounded-lg border-2 border-gray-300 shadow-sm"
                            onError={(e) => {
                              console.error('Failed to load charity image:', selectedCharity.image, selectedCharity)
                              e.target.style.display = 'none'
                              const placeholder = e.target.nextElementSibling
                              if (placeholder) placeholder.style.display = 'flex'
                            }}
                          />
                        ) : null}
                        {/* Placeholder if no image or image fails */}
                        <div 
                          className="w-32 h-32 rounded-lg border-2 border-gray-300 bg-gray-100 flex items-center justify-center"
                          style={{ display: selectedCharity.image ? 'none' : 'flex' }}
                        >
                          <span className="text-gray-400 text-sm font-medium">{selectedCharity.name || 'NGO'}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">Method:</span> Donate to Charity
                      </p>
                      {selectedCharity ? (
                        <p className="text-sm text-gray-600 mt-1">
                          <span className="font-medium">Selected NGO:</span> {selectedCharity.name}
                        </p>
                      ) : (
                        <p className="text-sm text-gray-500 mt-1 italic">
                          No specific charity selected. Item will be available for general donation.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="flex justify-between gap-4">
              <button
                onClick={handleBack}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Back
              </button>
              <button
                onClick={(e) => {
                  e.preventDefault()
                  handleSubmit()
                }}
                disabled={submitting}
                className="px-6 py-2 text-white rounded-lg hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                {submitting ? 'Submitting...' : 'Submit Donation'}
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Success Screen */}
        {currentStep === 4 && submittedProduct && (
          <div className="min-h-[80vh] bg-gray-50 flex items-center justify-center py-12">
            <div className="max-w-2xl w-full">
              {/* Success Icon */}
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-24 h-24 rounded-full mb-6" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                  <svg
                    className="w-14 h-14 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <h1 className="text-4xl font-bold text-gray-900 mb-3">
                  Thank You for Your Generosity!
                </h1>
                <p className="text-xl text-gray-700 mb-2">
                  Your {itemTitle || `${sportType} equipment`.toLowerCase()} will go to {selectedCharity?.name || 'the selected charity'}
                </p>
                <p className="text-lg text-gray-500">
                  You're helping make sports accessible to everyone
                </p>
              </div>

              {/* Product Details Card */}
              <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
                <div className="flex gap-4">
                  {/* Product Image */}
                  <div className="flex-shrink-0">
                    {uploadedPhotos.length > 0 ? (
                      <img
                        src={uploadedPhotos[0].url}
                        alt={itemTitle || 'Donated Product'}
                        className="w-24 h-24 object-cover rounded-lg"
                      />
                    ) : (
                      <div className="w-24 h-24 bg-gray-200 rounded-lg flex items-center justify-center">
                        <span className="text-gray-400 text-xs">No Image</span>
                      </div>
                    )}
                  </div>
                  
                  {/* Product Info */}
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900 mb-2">
                      {itemTitle || `${sportType} Equipment - ${condition}`}
                    </h3>
                    {selectedCharity && (
                      <p className="text-gray-700 mb-3">{selectedCharity.name}</p>
                    )}
                    <div className="flex items-center gap-2 mb-3">
                      <span 
                        className="text-white text-xs px-3 py-1 rounded-full font-semibold"
                        style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                      >
                        Donation Confirmed
                      </span>
                    </div>
                    {donationReferenceId && (
                      <p className="text-sm text-gray-500">
                        Reference ID: #{donationReferenceId}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4">
                <button
                  onClick={() => {
                    // Navigate to track donation or donation screen
                    if (onNavigateToHome) {
                      onNavigateToHome()
                    } else if (onNavigateBack) {
                      onNavigateBack()
                    }
                  }}
                  className="flex-1 text-white py-3 px-6 rounded-lg font-semibold hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                >
                  Track Donation
                </button>
                <button
                  onClick={() => {
                    // Navigate to view other items (donation screen)
                    if (onNavigateBack) {
                      onNavigateBack()
                    } else if (onNavigateToHome) {
                      onNavigateToHome()
                    }
                  }}
                  className="flex-1 bg-white border-2 py-3 px-6 rounded-lg font-semibold transition-colors"
                  style={{
                    borderColor: 'rgb(34, 197, 94)',
                    color: 'rgb(34, 197, 94)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'white'
                  }}
                >
                  View Other Items
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default DonationProductListing

