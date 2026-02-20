import { useState, useRef, useEffect, useMemo } from 'react'
import { 
  FaArrowLeft, 
  FaBox, 
  FaSearch, 
  FaEdit, 
  FaTrash, 
  FaSignOutAlt, 
  FaCheckCircle, 
  FaTimes, 
  FaSpinner,
  FaUser,
  FaExclamationCircle,
  FaEye,
  FaSave,
  FaTimesCircle
} from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'
import apiService from '../services/api'
import { useAuth } from '../context/AuthContext'
import { getFirstImageUrl } from '../utils/imageUtils'
import { Package, Loader2, CheckCircle, XCircle } from 'lucide-react'

// Memoized Product Image Component to prevent blinking
const ProductImage = ({ product }) => {
  const imageUrl = useMemo(() => {
    return getFirstImageUrl(product.productImages)
  }, [product.productImages])

  return (
    <img
      key={`${product.id}-${imageUrl}`}
      src={imageUrl}
      alt={product.name}
      className="w-10 h-10 object-cover rounded"
      style={{
        width: '40px',
        height: '40px',
        objectFit: 'cover',
        borderRadius: '4px',
        display: 'block',
      }}
      onError={(e) => {
        if (e.target.src !== '/placeholder-image.png') {
          e.target.src = '/placeholder-image.png'
        }
        e.target.onerror = null
      }}
      loading="lazy"
    />
  )
}

const ManageInventory = ({ onBack, onLogoClick, onProfileClick, onLogout }) => {
  const { user } = useAuth()
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [showDropdown, setShowDropdown] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [editFormData, setEditFormData] = useState({ name: '', price: 0, category: '', subcategory: '', description: '' })
  const [editProductImages, setEditProductImages] = useState([]) // Array of File objects for new images
  const [existingProductImages, setExistingProductImages] = useState([]) // Array of existing image URLs/paths
  const [removedImageIndexes, setRemovedImageIndexes] = useState([]) // Track which existing images to remove
  const [savingEdit, setSavingEdit] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null)
  const [showSaveConfirm, setShowSaveConfirm] = useState(false)
  const [showStockConfirm, setShowStockConfirm] = useState(null) // { productId, oldStock, newStock, productName }
  const [products, setProducts] = useState([])
  const [originalProducts, setOriginalProducts] = useState([]) // Store original stock values
  const [pendingStockChanges, setPendingStockChanges] = useState({}) // Track pending changes { productId: { oldStock, newStock, productName } }
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [savingStock, setSavingStock] = useState(false)
  const [deletingProduct, setDeletingProduct] = useState(false)
  const [categories, setCategories] = useState(['all', 'Basketball', 'Cricket', 'Football', 'Tennis', 'Other'])
  const [loadingCategories, setLoadingCategories] = useState(false)
  const [imageVerifications, setImageVerifications] = useState({}) // { imageIndex: { verified, confidence, message } }
  const [verifyingImages, setVerifyingImages] = useState({}) // { imageIndex: true/false }
  const [verificationError, setVerificationError] = useState('')
  const dropdownRef = useRef(null)
  const searchTimeoutRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false)
      }
    }

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showDropdown])

  // Fetch categories from API
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoadingCategories(true)
        const response = await apiService.getCategories()
        if (response.success && response.data) {
          const categoryList = response.data.categories || []
          // Extract category names and add 'all' option
          const categoryNames = ['all', ...categoryList.map(cat => cat.name || cat)]
          setCategories(categoryNames)
        } else {
          // Fallback to default categories
          setCategories(['all', 'Basketball', 'Cricket', 'Football', 'Tennis', 'Other'])
        }
      } catch (error) {
        console.error('Failed to fetch categories:', error)
        // Fallback to default categories
        setCategories(['all', 'Basketball', 'Cricket', 'Football', 'Tennis', 'Other'])
      } finally {
        setLoadingCategories(false)
      }
    }
    
    fetchCategories()
  }, [])

  // Fetch inventory products from API with debounced search
  useEffect(() => {
    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    // Set new timeout for search debouncing (500ms delay)
    searchTimeoutRef.current = setTimeout(() => {
    fetchInventory()
    }, 500)

    // Cleanup timeout on unmount or dependency change
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [selectedCategory, searchTerm])

  const fetchInventory = async () => {
    try {
      setLoading(true)
      setError('')
      
      const filters = {
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchTerm.trim() || undefined,
      }
      
      const response = await apiService.getSellerInventory(filters)
      
      if (response.success && response.data) {
        const inventoryProducts = response.data.products || []
        
        // Transform API products to match component format
        const transformedProducts = inventoryProducts.map(product => ({
          id: product._id,
          name: product.productTitle,
          stock: product.stock || 0, // Default to 0 if stock not available
          price: product.finalPrice || product.price || 0,
          category: product.category,
          subcategory: product.condition === 'new-with-tags' ? 'New' : product.condition === 'pre-owned' ? 'Pre-owned' : product.condition || 'N/A',
          productImages: product.productImages || [],
          referenceId: product.referenceId,
          status: product.status,
          addToAuctionBid: product.addToAuctionBid || false,
          product: product // Keep full product object for reference
        }))
        
        setProducts(transformedProducts)
        // Store original stock values for comparison
        const originalStockMap = {}
        transformedProducts.forEach(product => {
          originalStockMap[product.id] = product.stock
        })
        setOriginalProducts(originalStockMap)
        setPendingStockChanges({}) // Clear pending changes when fetching new data
      } else {
        setError('Failed to load inventory')
        setProducts([])
        setOriginalProducts({})
      }
    } catch (err) {
      console.error('Failed to fetch inventory:', err)
      setError(err.message || 'Failed to load inventory')
      setProducts([])
      setOriginalProducts({})
    } finally {
      setLoading(false)
    }
  }

  // Products are already filtered by API, so use them directly
  const filteredProducts = products

  const updateStock = (id, newStock) => {
    const product = products.find(p => p.id === id)
    if (!product) {
      console.warn('Product not found for ID:', id)
      return
    }
    
    const validatedStock = Math.max(0, Math.floor(newStock))
    const originalStock = originalProducts[id] !== undefined ? originalProducts[id] : product.stock
    
    console.log('Updating stock for product:', id, {
      currentStock: product.stock,
      newStock: validatedStock,
      originalStock: originalStock
    })
    
    // Update local state immediately (allow multiple clicks)
    setProducts(prevProducts => prevProducts.map(p => p.id === id ? { ...p, stock: validatedStock } : p))
    
    // Track pending changes if different from original
    if (validatedStock !== originalStock) {
      console.log('Stock changed from original, adding to pending changes')
      setPendingStockChanges(prev => {
        const updated = {
          ...prev,
          [id]: {
            oldStock: originalStock,
            newStock: validatedStock,
            productName: product.name
          }
        }
        console.log('Updated pending changes:', updated)
        return updated
      })
    } else {
      console.log('Stock reverted to original, removing from pending')
      // Remove from pending if reverted to original
      setPendingStockChanges(prev => {
        const updated = { ...prev }
        delete updated[id]
        console.log('Updated pending changes (removed):', updated)
        return updated
      })
    }
  }

  const handleSaveStock = (productId, e) => {
    e?.stopPropagation() // Prevent event bubbling
    e?.preventDefault() // Prevent default behavior
    
    const pendingChange = pendingStockChanges[productId]
    console.log('Save button clicked for product:', productId, 'Pending change:', pendingChange)
    
    if (pendingChange) {
      console.log('Setting stock confirmation dialog')
      setShowStockConfirm({
        productId: productId,
        oldStock: pendingChange.oldStock,
        newStock: pendingChange.newStock,
        productName: pendingChange.productName
      })
    } else {
      console.warn('No pending change found for product:', productId, 'All pending changes:', pendingStockChanges)
    }
  }

  const confirmStockUpdate = async () => {
    if (!showStockConfirm) {
      console.warn('No stock confirmation data available')
      return
    }
    
    try {
      setSavingStock(true)
      setError('') // Clear any previous errors
      const { productId, newStock } = showStockConfirm
      
      console.log('Confirming stock update:', { productId, newStock })
      
      // Call API to update stock
      const response = await apiService.updateProductStock(productId, newStock)
      
      console.log('Stock update API response:', response)
      
      if (response && response.success) {
        console.log('Stock updated successfully, updating UI...')
        
        // Update original stock value to reflect the saved change
        setOriginalProducts(prev => ({
          ...prev,
          [productId]: newStock
        }))
        
        // Update products list with new stock
        setProducts(prevProducts => 
          prevProducts.map(p => 
            p.id === productId ? { ...p, stock: newStock } : p
          )
        )
        
        // Remove from pending changes
        setPendingStockChanges(prev => {
          const updated = { ...prev }
          delete updated[productId]
          return updated
        })
        
        // Show success message
        setSuccessMessage(`Stock updated successfully to ${newStock}`)
        setTimeout(() => setSuccessMessage(''), 3000)
        
        // Close the confirmation dialog
        setShowStockConfirm(null)
        
        // Refresh inventory to ensure sync with backend
        setTimeout(() => {
          fetchInventory()
        }, 500)
      } else {
        const errorMsg = response?.error || response?.message || 'Failed to update stock'
        console.error('Stock update failed:', errorMsg)
        setError(errorMsg)
        // Revert the change in local state
        fetchInventory()
      }
    } catch (err) {
      console.error('Failed to update stock - exception:', err)
      const errorMsg = err.response?.data?.error || err.message || 'Failed to update stock'
      setError(errorMsg)
      // Revert the change in local state
      fetchInventory()
    } finally {
      setSavingStock(false)
    }
  }

  const cancelStockUpdate = () => {
    // Revert to original stock value
    if (showStockConfirm) {
      const { productId, oldStock } = showStockConfirm
      setProducts(products.map(p => 
        p.id === productId 
          ? { ...p, stock: oldStock } 
          : p
      ))
      
      // Remove from pending changes
      setPendingStockChanges(prev => {
        const updated = { ...prev }
        delete updated[productId]
        return updated
      })
    }
    setShowStockConfirm(null)
  }

  const handleEdit = (product) => {
    setEditingProduct(product)
    setEditFormData({
      name: product.name,
      price: product.price,
      category: product.category,
      subcategory: product.subcategory,
      description: product.product?.description || product.description || ''
    })
    // Set existing images
    const existingImages = product.productImages || []
    setExistingProductImages(existingImages)
    setEditProductImages([]) // Reset new images
    setRemovedImageIndexes([]) // Reset removed indexes
  }

  const handleSaveEdit = () => {
    setShowSaveConfirm(true)
  }

  // Verify image with AI
  const verifyImageWithAI = async (file, index) => {
    if (!editFormData.category) {
      return // Skip verification if no category selected
    }
    
    setVerifyingImages(prev => ({ ...prev, [index]: true }))
    setVerificationError('')
    
    try {
      const response = await apiService.verifyProductImage(file, editFormData.category)
      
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
        }
      } else {
        // If verification fails, accept image by default
        setImageVerifications(prev => ({
          ...prev,
          [index]: {
            verified: true,
            confidence: 0.5,
            message: 'Verification unavailable, image accepted',
            fallback: true
          }
        }))
      }
    } catch (err) {
      console.error('Image verification error:', err)
      // Accept image by default if verification fails
      setImageVerifications(prev => ({
        ...prev,
        [index]: {
          verified: true,
          confidence: 0.5,
          message: 'Verification unavailable, image accepted',
          fallback: true
        }
      }))
    } finally {
      setVerifyingImages(prev => ({ ...prev, [index]: false }))
    }
  }

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    
    // Limit to 10 total images (existing + new)
    const remainingSlots = 10 - (existingProductImages.length - removedImageIndexes.length)
    const filesToAdd = files.slice(0, Math.max(0, remainingSlots))
    
    // Validate files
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
    
    const currentImageCount = editProductImages.length
    setEditProductImages(prev => [...prev, ...validFiles])
    setError('') // Clear error if files are valid
    setVerificationError('')
    
    // Verify new images with AI if category is selected
    if (editFormData.category && editFormData.category !== 'all') {
      validFiles.forEach((file, idx) => {
        const actualIndex = currentImageCount + idx
        verifyImageWithAI(file, actualIndex)
      })
    }
  }

  const removeExistingImage = (index) => {
    setRemovedImageIndexes(prev => [...prev, index])
  }

  const removeNewImage = (index) => {
    setEditProductImages(prev => prev.filter((_, i) => i !== index))
  }

  const confirmSaveEdit = async () => {
    if (!editingProduct) return

    try {
      setSavingEdit(true)
      setError('')
      setVerificationError('')
      
      // Check if all new images are verified (if category is selected)
      if (editProductImages.length > 0 && editFormData.category && editFormData.category !== 'all') {
        // Check if any images are currently being verified
        const isVerifying = Object.values(verifyingImages).some(v => v === true)
        if (isVerifying) {
          setError('Please wait for image verification to complete.')
          setSavingEdit(false)
          return
        }
        
        // Check if all images are verified
        const allVerified = editProductImages.every((_, index) => {
          const verification = imageVerifications[index]
          return verification && verification.verified === true
        })
        
        if (!allVerified) {
          setVerificationError('All images must be verified as sports-related items. Please upload valid sports product images.')
          setError('All images must be verified as sports-related items. Please upload valid sports product images.')
          setSavingEdit(false)
          return
        }
      }
      
      // Create FormData for the update
      const formData = new FormData()
      formData.append('name', editFormData.name)
      formData.append('description', editFormData.description || '')
      formData.append('price', editFormData.price)
      formData.append('category', editFormData.category)
      formData.append('subcategory', editFormData.subcategory)
      
      // Append new images
      editProductImages.forEach((file) => {
        formData.append('images', file)
      })
      
      // Check if we have any images to keep
      const remainingExistingImages = existingProductImages.filter((_, index) => !removedImageIndexes.includes(index))
      const totalImages = remainingExistingImages.length + editProductImages.length
      
      if (totalImages === 0) {
        // Product must have at least one image
        setError('Product must have at least one image')
        setSavingEdit(false)
        return
      }
      
      // If all existing images are removed but new images are added, that's fine
      // If some existing images are kept but no new images, that's also fine
      // The backend will handle: if images are uploaded, replace all; otherwise keep existing
      
      // Note: Currently, if we want to keep some existing images and add new ones,
      // we need to re-upload the existing ones. This is a limitation we can improve later.
      // For now, if new images are uploaded, they replace all existing images.
      
      const response = await apiService.updateProduct(editingProduct.id, formData)
      
      if (response && response.success) {
        setSuccessMessage('Product updated successfully')
        setTimeout(() => setSuccessMessage(''), 3000)
      setEditingProduct(null)
        setEditFormData({ name: '', price: 0, category: '', subcategory: '', description: '' })
        setEditProductImages([])
        setExistingProductImages([])
        setRemovedImageIndexes([])
        setImageVerifications({})
        setVerifyingImages({})
        setVerificationError('')
      setShowSaveConfirm(false)
        
        // Refresh inventory
        setTimeout(() => {
          fetchInventory()
        }, 500)
      } else {
        const errorMsg = response?.error || response?.message || 'Failed to update product'
        setError(errorMsg)
      }
    } catch (err) {
      console.error('Failed to update product:', err)
      const errorMsg = err.response?.data?.error || err.message || 'Failed to update product'
      setError(errorMsg)
    } finally {
      setSavingEdit(false)
    }
  }

  const cancelSaveEdit = () => {
    setShowSaveConfirm(false)
  }

  const handleCancelEdit = () => {
    setEditingProduct(null)
    setEditFormData({ name: '', price: 0, category: '', subcategory: '', description: '' })
    setEditProductImages([])
    setExistingProductImages([])
    setRemovedImageIndexes([])
    setImageVerifications({})
    setVerifyingImages({})
    setVerificationError('')
  }

  const handleDelete = (id) => {
    setShowDeleteConfirm(id)
  }

  const confirmDelete = async () => {
    if (!showDeleteConfirm) return

    try {
      setDeletingProduct(true)
      setError('')
      
      const response = await apiService.deleteProduct(showDeleteConfirm)
      
      if (response && response.success) {
        // Remove from local state
      setProducts(products.filter(p => p.id !== showDeleteConfirm))
        setSuccessMessage('Product deleted successfully')
        setTimeout(() => setSuccessMessage(''), 3000)
      setShowDeleteConfirm(null)
        
        // Refresh inventory to ensure sync
        setTimeout(() => {
          fetchInventory()
        }, 500)
      } else {
        const errorMsg = response?.error || response?.message || 'Failed to delete product'
        setError(errorMsg)
      }
    } catch (err) {
      console.error('Failed to delete product:', err)
      let errorMsg = 'Failed to delete product'
      if (err.response?.status === 403) {
        errorMsg = 'You do not have permission to delete this product. It may have active orders or belong to another seller.'
      } else if (err.response?.data?.error) {
        errorMsg = err.response.data.error
      } else if (err.message) {
        errorMsg = err.message
      }
      setError(errorMsg)
    } finally {
      setDeletingProduct(false)
    }
  }

  const cancelDelete = () => {
    setShowDeleteConfirm(null)
  }


  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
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
                className="flex items-center justify-center h-10 w-10 rounded-full hover:bg-gray-100 transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="w-5 h-5" />
              </button>
            <div 
              onClick={onLogoClick || onBack}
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
                    fallback.className = 'logo-fallback text-3xl font-bold'
                    fallback.textContent = 'SPORTIFY'
                    fallback.style.color = 'rgb(34, 197, 94)'
                    parent.appendChild(fallback)
                  }
                }}
              />
            </div>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="w-5 h-5" />
                <span className="font-medium">Back to Dashboard</span>
              </button>
              <div className="flex items-center gap-3 relative" ref={dropdownRef}>
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                  style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(34, 197, 94, 0.3)'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = 'rgba(34, 197, 94, 0.2)'}
                >
                  <FaUser className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                </button>

                {/* Dropdown Menu */}
                {showDropdown && (
                  <div className="absolute top-12 right-0 bg-white border border-gray-200 rounded-lg shadow-lg py-2 min-w-[160px] z-50">
                    <button
                      onClick={() => {
                        setShowDropdown(false)
                        onProfileClick?.()
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                      style={{ color: 'rgb(34, 197, 94)' }}
                    >
                      <FaUser className="w-4 h-4" />
                      Profile
                    </button>
                    <button
                      onClick={() => {
                        setShowDropdown(false)
                        onLogout?.()
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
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

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Title Section */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <FaBox className="w-8 h-8" style={{ color: 'rgb(34, 197, 94)' }} />
            <h1 className="text-3xl font-bold text-gray-900">Manage Inventory</h1>
          </div>
          <p className="text-gray-600">Update stock levels for your products</p>
        </div>

        {/* Success/Error Messages */}
        {successMessage && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-600">{successMessage}</p>
          </div>
        )}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              disabled={loadingCategories}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingCategories ? (
                <option>Loading categories...</option>
              ) : (
                categories.map(cat => (
                <option key={cat} value={cat}>{cat === 'all' ? 'All Categories' : cat}</option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subcategory</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center">
                      <p className="text-gray-500">Loading inventory...</p>
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center">
                      <p className="text-red-500">{error}</p>
                    </td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center">
                      <p className="text-gray-500">
                        No approved products found. Products will appear here after admin approval.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          {/* Product Image - Memoized to prevent blinking */}
                          <ProductImage product={product} />
                          <div className="text-sm font-medium text-gray-900">{product.name}</div>
                        </div>
                      </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-600">{product.category}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-600">{product.subcategory}</span>
                    </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-gray-900">${product.price.toFixed(2)}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateStock(product.id, product.stock - 1)}
                            className="w-8 h-8 flex items-center justify-center border border-gray-300 rounded hover:bg-gray-100 transition-colors"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            value={product.stock}
                            onChange={(e) => updateStock(product.id, parseInt(e.target.value) || 0)}
                            className="w-20 px-3 py-1 border border-gray-300 rounded text-center text-sm focus:ring-2 focus:ring-primary focus:border-transparent"
                            min="0"
                          />
                          <button
                            onClick={() => updateStock(product.id, product.stock + 1)}
                            className="w-8 h-8 flex items-center justify-center border border-gray-300 rounded hover:bg-gray-100 transition-colors"
                          >
                            +
                          </button>
                          {pendingStockChanges[product.id] ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                console.log('Save button clicked in JSX for product:', product.id)
                                console.log('Current pendingStockChanges:', pendingStockChanges)
                                handleSaveStock(product.id, e)
                              }}
                              className="ml-2 px-3 py-1 text-white text-xs rounded hover:opacity-90 transition-opacity font-medium"
                              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                            >
                              Save
                            </button>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => handleEdit(product)}
                            className="transition-colors p-1 rounded"
                            style={{ color: 'rgb(34, 197, 94)' }}
                            onMouseEnter={(e) => { e.target.style.backgroundColor = 'rgba(34, 197, 94, 0.1)' }}
                            onMouseLeave={(e) => { e.target.style.backgroundColor = 'transparent' }}
                            title="Edit product"
                          >
                            <FaEdit className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(product.id)}
                            className="text-red-600 hover:text-red-700 transition-colors p-1 hover:bg-red-50 rounded"
                            title="Delete product"
                          >
                            <FaTrash className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary */}
        <div className="mt-6 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Total Products</h3>
              <p className="text-sm text-gray-600">{filteredProducts.length} products found</p>
            </div>
            <div className="text-right">
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Total Stock Value</h3>
              <p className="text-sm text-gray-600">
                ${filteredProducts.reduce((sum, p) => sum + (p.stock * p.price), 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Edit Product Modal */}
      {editingProduct && (
        <>
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-50"
            onClick={handleCancelEdit}
          />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div 
              className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Edit Product</h2>
                  <button
                    onClick={handleCancelEdit}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Product Name
                    </label>
                    <input
                      type="text"
                      value={editFormData.name}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-transparent"
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                        e.target.style.borderColor = 'transparent'
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = ''
                        e.target.style.borderColor = ''
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={editFormData.description}
                      onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                      rows={4}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-transparent"
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                        e.target.style.borderColor = 'transparent'
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = ''
                        e.target.style.borderColor = ''
                      }}
                      placeholder="Enter product description..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Price
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={editFormData.price}
                        onChange={(e) => setEditFormData({ ...editFormData, price: parseFloat(e.target.value) || 0 })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-transparent"
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                        e.target.style.borderColor = 'transparent'
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = ''
                        e.target.style.borderColor = ''
                      }}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Category
                      </label>
                      <select
                        value={editFormData.category}
                        onChange={(e) => {
                          const newCategory = e.target.value
                          setEditFormData({ ...editFormData, category: newCategory })
                          // Re-verify images if category changes and images exist
                          if (newCategory && newCategory !== 'all' && editProductImages.length > 0) {
                            editProductImages.forEach((file, index) => {
                              verifyImageWithAI(file, index)
                            })
                          }
                        }}
                        disabled={loadingCategories}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                        onFocus={(e) => {
                          e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                          e.target.style.borderColor = 'transparent'
                        }}
                        onBlur={(e) => {
                          e.target.style.boxShadow = ''
                          e.target.style.borderColor = ''
                        }}
                      >
                        {loadingCategories ? (
                          <option>Loading categories...</option>
                        ) : (
                          categories.filter(cat => cat !== 'all').map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                          ))
                        )}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Subcategory
                    </label>
                    <input
                      type="text"
                      value={editFormData.subcategory}
                      onChange={(e) => setEditFormData({ ...editFormData, subcategory: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-transparent"
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                        e.target.style.borderColor = 'transparent'
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = ''
                        e.target.style.borderColor = ''
                      }}
                    />
                  </div>

                  {/* Product Images Section */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Product Images
                    </label>
                    
                    {/* Existing Images */}
                    {existingProductImages.length > 0 && (
                      <div className="mb-4">
                        <p className="text-xs text-gray-500 mb-2">Existing Images (click to remove):</p>
                        <div className="flex flex-wrap gap-2">
                          {existingProductImages.map((image, index) => {
                            if (removedImageIndexes.includes(index)) return null
                            
                            const imageUrl = getFirstImageUrl([image]) || '/placeholder-image.png'
                            
                            return (
                              <div key={index} className="relative group">
                                <img
                                  src={imageUrl}
                                  alt={`Product ${index + 1}`}
                                  className="w-20 h-20 object-cover rounded border-2 border-gray-200 cursor-pointer hover:border-red-400 transition-colors"
                                  onClick={() => removeExistingImage(index)}
                                  onError={(e) => {
                                    // Fallback to placeholder if image fails to load
                                    if (e.target.src !== '/placeholder-image.png') {
                                      e.target.src = '/placeholder-image.png'
                                    }
                                    e.target.onerror = null
                                  }}
                                />
                                <button
                                  onClick={() => removeExistingImage(index)}
                                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                                  title="Remove image"
                                >
                                  ×
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                    
                    {/* New Images Preview */}
                    {editProductImages.length > 0 && (
                      <div className="mb-4">
                        <p className="text-xs text-gray-500 mb-2">New Images:</p>
                        <div className="flex flex-wrap gap-2">
                          {editProductImages.map((file, index) => {
                            const verification = imageVerifications[index]
                            const isVerifying = verifyingImages[index]
                            const isVerified = verification?.verified === true
                            const isFailed = verification && !verification.verified && !verification.fallback
                            
                            return (
                              <div key={index} className="relative group">
                                <div className="relative">
                                  <img
                                    src={URL.createObjectURL(file)}
                                    alt={`New ${index + 1}`}
                                    className={`w-20 h-20 object-cover rounded border-2 ${
                                      isVerifying ? 'border-yellow-400' : 
                                      isVerified ? 'border-green-400' : 
                                      isFailed ? 'border-red-400' : 
                                      'border-gray-200'
                                    }`}
                                  />
                                  {/* Verification Status Indicator */}
                                  {isVerifying && (
                                    <div className="absolute inset-0 bg-black/50 rounded flex items-center justify-center">
                                      <Loader2 className="w-5 h-5 text-white animate-spin" />
                                    </div>
                                  )}
                                  {!isVerifying && isVerified && (
                                    <div className="absolute top-1 left-1 rounded-full p-1" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                                      <CheckCircle className="w-3 h-3 text-white" />
                                    </div>
                                  )}
                                  {!isVerifying && isFailed && (
                                    <div className="absolute top-1 left-1 bg-red-500 rounded-full p-1">
                                      <XCircle className="w-3 h-3 text-white" />
                                    </div>
                                  )}
                                </div>
                                <button
                                  onClick={() => {
                                    removeNewImage(index)
                                    // Clean up verification state
                                    setImageVerifications(prev => {
                                      const updated = { ...prev }
                                      delete updated[index]
                                      return updated
                                    })
                                    setVerifyingImages(prev => {
                                      const updated = { ...prev }
                                      delete updated[index]
                                      return updated
                                    })
                                  }}
                                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                                  title="Remove image"
                                >
                                  ×
                                </button>
                                {/* Verification Tooltip */}
                                {verification && !isVerifying && (
                                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                                    {verification.message || (isVerified ? 'Verified' : 'Not verified')}
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                        {/* Verification Error Message */}
                        {verificationError && (
                          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-600">
                            {verificationError}
                          </div>
                        )}
                        {/* Verification Info */}
                        {editFormData.category && editFormData.category !== 'all' && editProductImages.length > 0 && (
                          <p className="text-xs text-gray-500 mt-2">
                            {Object.values(verifyingImages).some(v => v === true) 
                              ? 'Verifying images...' 
                              : 'Images will be verified automatically when category is selected.'}
                          </p>
                        )}
                      </div>
                    )}
                    
                    {/* Upload Button */}
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer inline-flex items-center px-4 py-2 text-white rounded-lg hover:opacity-90 transition-opacity" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                        <Package className="w-4 h-4 mr-2" />
                        {editProductImages.length > 0 ? 'Add More Images' : 'Upload Images'}
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                      <span className="text-xs text-gray-500">
                        {(existingProductImages.length - removedImageIndexes.length) + editProductImages.length} / 10 images
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      Maximum 10 images. JPEG, PNG, or WebP format. Max 5MB per image.
                      {editFormData.category && editFormData.category !== 'all' && (
                        <span className="block mt-1" style={{ color: 'rgb(34, 197, 94)' }}>
                          ✓ Images will be automatically verified as sports-related items.
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={handleSaveEdit}
                      disabled={savingEdit}
                      className="flex-1 text-white py-2 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                    >
                      {savingEdit ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      disabled={savingEdit}
                      className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Save Edit Confirmation Modal */}
      {showSaveConfirm && (
        <>
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-[60]"
            onClick={cancelSaveEdit}
          />
          <div className="fixed inset-0 flex items-center justify-center z-[60] p-4">
            <div 
              className="bg-white rounded-lg shadow-xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Save Changes?</h2>
                <p className="text-gray-600 mb-6">
                  Are you sure you want to save the changes to "{editFormData.name}"? This will update the product information.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={confirmSaveEdit}
                    className="flex-1 bg-sportify-green text-white py-2 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity"
                  >
                    Yes, Save Changes
                  </button>
                  <button
                    onClick={cancelSaveEdit}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Stock Update Confirmation Modal */}
      {showStockConfirm && (
        <>
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-[60]"
            onClick={cancelStockUpdate}
          />
          <div className="fixed inset-0 flex items-center justify-center z-[60] p-4">
            <div 
              className="bg-white rounded-lg shadow-xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Confirm Stock Change</h2>
                <p className="text-gray-600 mb-2">
                  Do you want to update the stock for "{showStockConfirm?.productName || 'this product'}"?
                </p>
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Current Stock:</span>
                    <span className="text-lg font-semibold text-gray-900">{showStockConfirm.oldStock}</span>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-sm text-gray-600">New Stock:</span>
                    <span className="text-lg font-semibold text-sportify-green">{showStockConfirm.newStock}</span>
                  </div>
                </div>
                {error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-600">{error}</p>
                  </div>
                )}
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                      console.log('Yes, Update Stock button clicked')
                      confirmStockUpdate()
                    }}
                    disabled={savingStock}
                    className="flex-1 bg-sportify-green text-white py-2 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {savingStock ? 'Saving...' : 'Yes, Update Stock'}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                      cancelStockUpdate()
                    }}
                    disabled={savingStock}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <>
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-50"
            onClick={cancelDelete}
          />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div 
              className="bg-white rounded-lg shadow-xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Delete Product</h2>
                <p className="text-gray-600 mb-6">
                  Are you sure you want to delete "{products.find(p => p.id === showDeleteConfirm)?.name}"? This action cannot be undone.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={confirmDelete}
                    disabled={deletingProduct}
                    className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {deletingProduct ? 'Deleting...' : 'Delete'}
                  </button>
                  <button
                    onClick={cancelDelete}
                    disabled={deletingProduct}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

    </div>
  )
}

export default ManageInventory
