import { useState, useRef, useEffect } from 'react'
import { ShoppingBag, Upload, FileText, CheckCircle2, ChevronDown, X, HelpCircle, Image as ImageIcon, AlertCircle, Loader2 } from 'lucide-react'
import api from '../services/api'
import apiService from '../services/api'
import { useAuth } from '../context/AuthContext'

const SellerVerification = ({ onContinue, onLogoClick }) => {
  const { user, userType, logout } = useAuth()
  const [shopName, setShopName] = useState('')
  const [businessType, setBusinessType] = useState('')
  const [taxId, setTaxId] = useState('')
  const [idProof, setIdProof] = useState(null)
  const [businessLicense, setBusinessLicense] = useState(null)
  const [additionalDocuments, setAdditionalDocuments] = useState([])
  const [productPictures, setProductPictures] = useState([])
  const [imageVerifications, setImageVerifications] = useState({}) // { imageIndex: { verified, confidence, message } }
  const [verifyingImages, setVerifyingImages] = useState({}) // { imageIndex: true/false }
  const [saveAsDraft, setSaveAsDraft] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const idProofInputRef = useRef(null)
  const businessLicenseInputRef = useRef(null)
  const additionalDocumentsInputRef = useRef(null)
  const productPicturesInputRef = useRef(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Validation
    if (!shopName.trim()) {
      setError('Shop name is required')
      return
    }

    if (!businessType) {
      setError('Business type is required')
      return
    }

    if (!taxId.trim()) {
      setError('Tax ID/VAT Number is required')
      return
    }

    if (!idProof) {
      setError('ID Proof is required')
      return
    }

    if (!businessLicense) {
      setError('Business License is required')
      return
    }

    // Validate product pictures - must have at least one and all must be verified as sports
    if (productPictures.length === 0) {
      setError('At least one product picture is required')
      return
    }

    // Check if all images are verified as sports
    const allVerified = productPictures.every((_, index) => {
      const verification = imageVerifications[index]
      return verification && verification.verified === true
    })

    if (!allVerified) {
      setError('All product images must be verified as sports-related items. Please upload valid sports product images.')
      return
    }

    setIsSubmitting(true)

    try {
      const formData = new FormData()

      // Prepare field values for debugging
      const shopNameValue = shopName.trim()
      const businessTypeValue = businessType
      const taxIdValue = taxId.trim()

      // DEBUG: Log what we're sending (before FormData)
      console.log('📝 Seller Verification Request - Preparing to send:')
      console.log('Sending:', {
        shop_name: shopNameValue,
        business_type: businessTypeValue,
        tax_id: taxIdValue,
        idProof: idProof?.name || 'Not provided',
        businessLicense: businessLicense?.name || 'Not provided',
        productPicturesCount: productPictures.length,
        additionalDocumentsCount: additionalDocuments.length,
        saveAsDraft: saveAsDraft
      })

      // Required text fields - using snake_case as backend expects
      formData.append('shop_name', shopNameValue)
      formData.append('business_type', businessTypeValue)
      formData.append('tax_id', taxIdValue)
      
      // Also append camelCase versions in case backend accepts both
      formData.append('shopName', shopNameValue)
      formData.append('businessType', businessTypeValue)
      formData.append('taxId', taxIdValue)

      // Backend expects all files under 'documents' field name
      // Required: ID Proof
      if (idProof) {
        formData.append('documents', idProof)
        console.log('✅ ID Proof attached:', idProof.name, `(${(idProof.size / 1024).toFixed(2)} KB)`)
      } else {
        console.warn('⚠️ ID Proof is missing!')
      }

      // Required: Business License
      if (businessLicense) {
        formData.append('documents', businessLicense)
        console.log('✅ Business License attached:', businessLicense.name, `(${(businessLicense.size / 1024).toFixed(2)} KB)`)
      } else {
        console.warn('⚠️ Business License is missing!')
      }

      // Optional: Product Pictures (array)
      if (productPictures && productPictures.length > 0) {
        productPictures.forEach((file, index) => {
          formData.append('documents', file)
          console.log(`✅ Product Picture ${index + 1}:`, file.name, `(${(file.size / 1024).toFixed(2)} KB)`)
        })
      } else {
        console.log('ℹ️ No product pictures provided (optional)')
      }

      // Optional: Additional Documents (array)
      if (additionalDocuments && additionalDocuments.length > 0) {
        additionalDocuments.forEach((file, index) => {
          formData.append('documents', file)
          console.log(`✅ Additional Document ${index + 1}:`, file.name, `(${(file.size / 1024).toFixed(2)} KB)`)
        })
      } else {
        console.log('ℹ️ No additional documents provided (optional)')
      }

      // Optional: Save as Draft (send as string "true"/"false")
      formData.append('saveAsDraft', saveAsDraft ? 'true' : 'false')

      // DEBUG: Log FormData entries (for verification)
      console.log('📦 FormData entries:')
      for (const [key, value] of formData.entries()) {
        if (value instanceof File) {
          console.log(`  ${key}:`, value.name, `(${(value.size / 1024).toFixed(2)} KB)`)
        } else {
          console.log(`  ${key}:`, value)
        }
      }

      // Extract user ID and token
      // Priority order:
      // 1. Direct localStorage user ID (most reliable)
      // 2. User context (from AuthContext)
      // 3. Parsed user object from localStorage
      let userId = localStorage.getItem('sportify_user_id')
      
      // Fallback to user context if not in localStorage
      if (!userId) {
        userId = user?.id || user?.userId || user?._id
      }
      
      // Fallback to parsed user object from localStorage
      if (!userId) {
        const userRaw = localStorage.getItem('sportify_user')
        if (userRaw) {
          try {
            const parsedUser = JSON.parse(userRaw)
            userId = parsedUser?.id || parsedUser?.userId || parsedUser?._id
          } catch (e) {
            console.error('Failed to parse user from localStorage:', e)
          }
        }
      }

      console.log('👤 Submitting with User ID:', userId)
      console.log('🚀 Sending request to backend...')

      const res = await api.submitSellerVerification(formData, userId)
      
      // Log response data safely
      // Note: API interceptor already extracts response.data, so res is the data object directly
      console.log('✅ Verification response received:', res)
      console.log('📄 Full response:', JSON.stringify(res, null, 2))
      
      // Clear any previous errors since we got a response
      setError('')
      
      // Check response structure (interceptor returns response.data, so res is already the data)
      if (res?.success === true) {
        console.log('✅ Verification submitted successfully!')
        console.log('📝 Response message:', res.message)
        localStorage.setItem('sportify_hasSubmittedVerification', 'true')
        
        if (res?.data?.verification) {
          console.log('📋 Verification data:', res.data.verification)
          console.log('📊 Status:', res.data.verification.status)
          console.log('📝 Is Complete:', res.data.isComplete)
        }
        
        // Success - navigate to verification progress page
        if (onContinue) {
          onContinue()
        }
      } else if (res?.success === false) {
        // If success is explicitly false, treat as error
        console.warn('⚠️ Response indicates failure:', res)
        const errorMsg = res?.message || res?.error || 'Verification submission failed'
        setError(errorMsg)
        throw new Error(errorMsg)
      } else {
        // If success field is missing, log warning but proceed
        console.warn('⚠️ Response missing success field, but no error detected. Proceeding...')
        if (onContinue) {
          onContinue()
        }
      }
    } catch (err) {
      // Enhanced error handling with detailed logging
      console.error('❌ Verification error occurred:')
      console.error('Error object:', err)
      console.error('Error message:', err.message)
      console.error('Error response:', err.response)
      
      // Check if this is actually an error or a success response that was mis-handled
      if (err.response?.status === 200) {
        console.warn('⚠️ Received 200 status but caught as error - this might be a response parsing issue')
        // If it's a 200, try to extract the success response
        const responseData = err.response?.data
        if (responseData?.success) {
          console.log('✅ Actually a success response! Processing...')
          if (onContinue) {
            onContinue()
          }
          setIsSubmitting(false)
          return
        }
      }
      
      if (err.response?.data) {
        console.error('📄 Error response data:', err.response.data)
        
        // Check for missing fields in error response
        if (err.response.data.missingFields) {
          console.error('⚠️ Missing fields reported by backend:', err.response.data.missingFields)
        }
        
        if (err.response.data.received) {
          console.error('📥 What backend received:', err.response.data.received)
        }
      }
      
      // Extract error message safely
      // Note: API interceptor already extracts response.data, so err.message might be the error message
      const errorMessage = err.response?.data?.message || 
                          err.response?.data?.error || 
                          err.message || 
                          'Failed to submit verification. Please try again.'
      
      // If backend reports missing fields, include them in error message
      if (err.response?.data?.missingFields && Array.isArray(err.response.data.missingFields)) {
        const missingFieldsMsg = `Missing required fields: ${err.response.data.missingFields.join(', ')}`
        setError(`${errorMessage}. ${missingFieldsMsg}`)
      } else {
        setError(errorMessage)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleIdProofUpload = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      setIdProof(file)
    }
  }

  const handleBusinessLicenseUpload = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      setBusinessLicense(file)
    }
  }

  const handleAdditionalDocumentsUpload = (e) => {
    const files = e.target.files
    if (files) {
      const newFiles = Array.from(files)
      setAdditionalDocuments([...additionalDocuments, ...newFiles])
    }
  }

  const removeAdditionalDocument = (index) => {
    setAdditionalDocuments(additionalDocuments.filter((_, i) => i !== index))
  }

  // Verify image with YOLO11 - using generic "Sports" category
  const verifyImageWithAI = async (file, index) => {
    setVerifyingImages(prev => ({ ...prev, [index]: true }))
    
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
          setError(`Image ${index + 1}: ${response.data.message}`)
        } else {
          // Clear error if verification passes
          setError('')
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
        setError(`Image ${index + 1}: Failed to verify as sports item`)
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
      setError(`Image ${index + 1}: Failed to verify as sports item`)
    } finally {
      setVerifyingImages(prev => ({ ...prev, [index]: false }))
    }
  }

  const handleProductPictureUpload = async (e) => {
    const files = e.target.files
    if (files) {
      const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'))
      const remainingSlots = 5 - productPictures.length
      const filesToAdd = imageFiles.slice(0, remainingSlots)
      
      const newImages = [...productPictures, ...filesToAdd]
      setProductPictures(newImages)
      
      // Verify new images with AI
      filesToAdd.forEach((file, idx) => {
        const actualIndex = productPictures.length + idx
        verifyImageWithAI(file, actualIndex)
      })
    }
  }

  const handleProductPictureDragOver = (e) => {
    e.preventDefault()
  }

  const handleProductPictureDrop = async (e) => {
    e.preventDefault()
    const files = e.dataTransfer.files
    if (files) {
      const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'))
      const remainingSlots = 5 - productPictures.length
      const filesToAdd = imageFiles.slice(0, remainingSlots)
      
      const newImages = [...productPictures, ...filesToAdd]
      setProductPictures(newImages)
      
      // Verify new images with AI
      filesToAdd.forEach((file, idx) => {
        const actualIndex = productPictures.length + idx
        verifyImageWithAI(file, actualIndex)
      })
    }
  }

  const removeProductPicture = (index) => {
    setProductPictures(productPictures.filter((_, i) => i !== index))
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
    setVerifyingImages(prev => {
      const newVerifying = {}
      Object.keys(prev).forEach(key => {
        const keyNum = parseInt(key)
        if (keyNum < index) {
          newVerifying[key] = prev[key]
        } else if (keyNum > index) {
          newVerifying[keyNum - 1] = prev[key]
        }
      })
      return newVerifying
    })
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="max-w-7xl mx-auto px-6 py-8">
        <button 
          onClick={onLogoClick}
          className="mb-8 cursor-pointer hover:opacity-80 transition-opacity"
        >
          <h1 className="text-sportify-green text-3xl font-bold">SPORTIFY</h1>
        </button>

        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Seller Verification</h1>
          <p className="text-gray-500 text-lg">Join Sportify's trusted seller community</p>
        </div>

        {/* Progress Indicator */}
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-sportify-green text-white flex items-center justify-center font-semibold">
                1
              </div>
              <span className="text-sm text-gray-600">Information</span>
            </div>
            <div className="flex-1 h-0.5 bg-sportify-green mx-4"></div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center font-semibold">
                2
              </div>
              <span className="text-sm text-gray-600">Review</span>
            </div>
            <div className="flex-1 h-0.5 bg-gray-200 mx-4"></div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center font-semibold">
                3
              </div>
              <span className="text-sm text-gray-600">Submit</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Side - Form */}
          <div className="lg:col-span-2">
            <form className="space-y-6" onSubmit={handleSubmit}>
              {/* Shop Name */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Shop Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="Enter your shop's name"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  required
                />
                <p className="text-sm text-gray-500 mt-1">This will be visible to customers</p>
              </div>

              {/* Business Type */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Business Type <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select 
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent appearance-none bg-white"
                    required
                  >
                    <option value="">Select business type</option>
                    <option value="sole-proprietorship">Sole Proprietorship</option>
                    <option value="partnership">Partnership</option>
                    <option value="corporation">Corporation</option>
                    <option value="llc">LLC</option>
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* Tax ID/VAT Number */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Tax ID/VAT Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="Enter your tax ID"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  required
                />
                <p className="text-sm text-gray-500 mt-1">Enter your registered tax identification number</p>
              </div>

              {/* ID Proof */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  ID Proof <span className="text-red-500">*</span>
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-sportify-green transition-colors">
                  <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 mb-2">
                    Upload your government-issued ID
                  </p>
                  <p className="text-sm text-gray-500 mb-4">Maximum file size: 5MB</p>
                  <button
                    type="button"
                    onClick={() => idProofInputRef.current?.click()}
                    className="bg-sportify-green text-white px-6 py-2 rounded-lg hover:bg-sportify-green-dark transition-colors"
                  >
                    Browse File
                  </button>
                  <input
                    ref={idProofInputRef}
                    type="file"
                    onChange={handleIdProofUpload}
                    className="hidden"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  />
                </div>
                {idProof && (
                  <div className="mt-4 flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <FileText className="w-5 h-5 text-gray-400" />
                    <span className="flex-1 text-sm text-gray-700">{idProof.name}</span>
                    <span className="text-sm text-sportify-green font-medium">(Uploaded)</span>
                    <button
                      type="button"
                      onClick={() => setIdProof(null)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Business License */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Business License <span className="text-red-500">*</span>
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-sportify-green transition-colors">
                  <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 mb-2">
                    Upload your business license document
                  </p>
                  <p className="text-sm text-gray-500 mb-4">Maximum file size: 5MB</p>
                  <button
                    type="button"
                    onClick={() => businessLicenseInputRef.current?.click()}
                    className="bg-sportify-green text-white px-6 py-2 rounded-lg hover:bg-sportify-green-dark transition-colors"
                  >
                    Browse File
                  </button>
                  <input
                    ref={businessLicenseInputRef}
                    type="file"
                    onChange={handleBusinessLicenseUpload}
                    className="hidden"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  />
                </div>
                {businessLicense && (
                  <div className="mt-4 flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <FileText className="w-5 h-5 text-gray-400" />
                    <span className="flex-1 text-sm text-gray-700">{businessLicense.name}</span>
                    <span className="text-sm text-sportify-green font-medium">(Uploaded)</span>
                    <button
                      type="button"
                      onClick={() => setBusinessLicense(null)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Additional Documents */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Additional Documents (Optional)
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-sportify-green transition-colors">
                  <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 mb-2">
                    Upload any additional supporting documents
                  </p>
                  <p className="text-sm text-gray-500 mb-4">Maximum file size: 5MB per file</p>
                  <button
                    type="button"
                    onClick={() => additionalDocumentsInputRef.current?.click()}
                    className="bg-sportify-green text-white px-6 py-2 rounded-lg hover:bg-sportify-green-dark transition-colors"
                  >
                    Browse Files
                  </button>
                  <input
                    ref={additionalDocumentsInputRef}
                    type="file"
                    multiple
                    onChange={handleAdditionalDocumentsUpload}
                    className="hidden"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  />
                </div>
                {additionalDocuments.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {additionalDocuments.map((file, index) => (
                      <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <FileText className="w-5 h-5 text-gray-400" />
                        <span className="flex-1 text-sm text-gray-700">{file.name}</span>
                        <span className="text-sm text-sportify-green font-medium">(Uploaded)</span>
                        <button
                          type="button"
                          onClick={() => removeAdditionalDocument(index)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Pictures */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Product Pictures <span className="text-red-500">*</span>
                </label>
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Sports Verification Active:</strong> All images will be automatically verified to ensure they contain sports equipment only (cricket bat, tennis racket, football, basketball, etc.). Non-sports images will be rejected. Maximum 5 images allowed.
                  </p>
                </div>
                <div
                  onDragOver={handleProductPictureDragOver}
                  onDrop={handleProductPictureDrop}
                  className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-sportify-green transition-colors"
                >
                  <ImageIcon className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 mb-2">
                    Drag and drop product pictures here, or click to browse
                  </p>
                  <p className="text-sm text-gray-500 mb-3">
                    Maximum 5 pictures (JPG, PNG, GIF)
                  </p>
                  <p className="text-sm text-gray-500 mb-4">
                    {productPictures.length} / 5 pictures uploaded
                  </p>
                  <button
                    type="button"
                    onClick={() => productPicturesInputRef.current?.click()}
                    disabled={productPictures.length >= 5}
                    className="bg-sportify-green text-white px-6 py-2 rounded-lg hover:bg-sportify-green-dark transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                    Browse Pictures
                  </button>
                  <input
                    ref={productPicturesInputRef}
                    type="file"
                    multiple
                    onChange={handleProductPictureUpload}
                    className="hidden"
                    accept="image/*"
                  />
                </div>

                {/* Uploaded Product Pictures Grid */}
                {productPictures.length > 0 && (
                  <div className="mt-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                      {productPictures.map((file, index) => {
                        const verification = imageVerifications[index]
                        const isVerifying = verifyingImages[index]
                        
                        return (
                          <div key={index} className="relative group">
                            <div className={`aspect-square bg-gray-100 rounded-lg overflow-hidden border-2 ${
                              verification 
                                ? (verification.verified ? 'border-green-500' : 'border-red-500')
                                : 'border-gray-200'
                            }`}>
                              <img
                                src={URL.createObjectURL(file)}
                                alt={`Product ${index + 1}`}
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
                                    ? 'bg-green-500 text-white' 
                                    : 'bg-red-500 text-white'
                                }`}>
                                  {verification.verified ? (
                                    <div className="flex items-center gap-1">
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Verified</span>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1">
                                      <AlertCircle className="w-3 h-3" />
                                      <span>Failed</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeProductPicture(index)}
                              className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 z-10"
                            >
                              <X className="w-4 h-4" />
                            </button>
                            <p className="text-xs text-gray-500 mt-1 truncate">{file.name}</p>
                            {/* Verification Details Tooltip */}
                            {verification && !isVerifying && (
                              <div className="absolute bottom-full left-0 mb-2 p-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 min-w-[200px] pointer-events-none">
                                <div className="font-semibold mb-1">
                                  {verification.verified ? '✓ Sports Item Verified' : '✗ Not a Sports Item'}
                                </div>
                                <div className="text-gray-300 text-[10px]">
                                  {verification.message}
                                </div>
                                {verification.detectedObjects && verification.detectedObjects.length > 0 && (
                                  <div className="mt-1 text-[10px] text-gray-400">
                                    Detected: {verification.detectedObjects.map(obj => obj.class).join(', ')}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                    {/* Verification Status Summary */}
                    {productPictures.length > 0 && (
                      <div className="mt-4">
                        {(() => {
                          const verifiedCount = productPictures.filter((_, index) => {
                            const verification = imageVerifications[index]
                            return verification && verification.verified === true
                          }).length
                          const verifyingCount = Object.values(verifyingImages).filter(v => v === true).length
                          const allVerified = verifiedCount === productPictures.length && verifyingCount === 0
                          
                          if (verifyingCount > 0) {
                            return (
                              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                <p className="text-sm text-blue-800">
                                  Verifying {verifyingCount} image(s)... Please wait.
                                </p>
                              </div>
                            )
                          } else if (allVerified) {
                            return (
                              <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                                <p className="text-sm text-green-800">
                                  ✓ All {verifiedCount} images verified as sports items. You can continue.
                                </p>
                              </div>
                            )
                          } else {
                            return (
                              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                                <p className="text-sm text-red-800">
                                  ✗ {productPictures.length - verifiedCount} image(s) failed verification. All images must be sports-related items.
                                </p>
                              </div>
                            )
                          }
                        })()}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {/* Save as Draft Checkbox */}
              <div className="flex items-center gap-2 pt-4">
                <input
                  type="checkbox"
                  id="saveAsDraft"
                  checked={saveAsDraft}
                  onChange={(e) => setSaveAsDraft(e.target.checked)}
                  className="w-4 h-4 text-sportify-green border-gray-300 rounded focus:ring-sportify-green"
                />
                <label htmlFor="saveAsDraft" className="text-sm text-gray-700">
                  Save as draft
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-8 pt-8 pb-16">
                <button
                  type="submit"
                  disabled={isSubmitting || (() => {
                    // Disable if no images or not all images are verified
                    if (productPictures.length === 0) return true
                    const verifyingCount = Object.values(verifyingImages).filter(v => v === true).length
                    if (verifyingCount > 0) return true
                    const allVerified = productPictures.every((_, index) => {
                      const verification = imageVerifications[index]
                      return verification && verification.verified === true
                    })
                    return !allVerified
                  })()}
                  className="ml-auto px-10 py-3 bg-sportify-green text-white rounded-lg font-medium hover:bg-sportify-green-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Submitting...' : 'Continue'}
                </button>
              </div>
            </form>
          </div>

          {/* Right Side - Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-gray-50 rounded-lg p-6 space-y-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-sportify-green" />
                  <h3 className="font-semibold text-gray-900">Why Verify?</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Verification helps build trust with customers and provides access to exclusive seller benefits.
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-sportify-green" />
                  <h3 className="font-semibold text-gray-900">Verification Process</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Submit required documents and information. Our team will review within 2-3 business days.
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-sportify-green" />
                  <h3 className="font-semibold text-gray-900">Expected Timeline</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Complete verification typically takes 2-3 business days from submission.
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <HelpCircle className="w-5 h-5 text-sportify-green" />
                  <h3 className="font-semibold text-gray-900">Need Help?</h3>
                </div>
                <p className="text-sm text-gray-600 mb-2">
                  Check our verification FAQ or contact support
                </p>
                <a href="#" className="text-sm text-sportify-green hover:underline font-medium">
                  View FAQ
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-24">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-sportify-green" />
              <span className="text-lg font-bold text-gray-900">Sportify</span>
              <span className="text-gray-500 text-sm ml-2">© 2024 Sportify. All rights reserved.</span>
            </div>
            <div className="flex gap-6">
              <a href="#" className="text-sm text-gray-900 hover:text-sportify-green transition-colors">Terms</a>
              <a href="#" className="text-sm text-gray-900 hover:text-sportify-green transition-colors">Privacy</a>
              <a href="#" className="text-sm text-gray-900 hover:text-sportify-green transition-colors">Help Center</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default SellerVerification
