import { useState, useEffect } from 'react'
import { FaSearch, FaCheckCircle, FaTimes, FaClock, FaBox, FaUser, FaCalendar, FaDollarSign, FaTag, FaTrash, FaArrowLeft } from 'react-icons/fa'
import apiService from '../services/api'
import ProductReviewModal from './ProductReviewModal'
import appLogo from '../../assets/app-logo.png'

const AdminProductVerification = ({ onBack, currentUser }) => {
  const [selectedTab, setSelectedTab] = useState('pending')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [verificationNotes, setVerificationNotes] = useState('')
  const [showRejectConfirm, setShowRejectConfirm] = useState(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [showSuccessMessage, setShowSuccessMessage] = useState(null)
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [processingAction, setProcessingAction] = useState(null)
  const [products, setProducts] = useState({
    pending: [],
    verified: [],
    rejected: []
  })
  const [tabCounts, setTabCounts] = useState({
    pending: 0,
    verified: 0,
    rejected: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchProducts()
  }, [selectedTab])

  // Fetch tab counts separately
  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const [pendingRes, approvedRes, rejectedRes] = await Promise.all([
        apiService.getAdminProducts('pending'),
        apiService.getAdminProducts('approved'), // Use 'approved' not 'verified'
        apiService.getAdminProducts('rejected'),
        ])
        
        setTabCounts({
          pending: pendingRes.data?.products?.length || 0,
          verified: approvedRes.data?.products?.length || 0, // Map approved to verified
          rejected: rejectedRes.data?.products?.length || 0,
        })
      } catch (error) {
        console.error('Failed to fetch counts:', error)
      }
    }
    fetchCounts()
  }, [products]) // Re-fetch when products change

  const fetchProducts = async () => {
    try {
      setLoading(true)
      
      // Map frontend tab to backend status
      let status = selectedTab
      if (selectedTab === 'verified') {
        status = 'approved' // Backend uses 'approved'
      }
      
      console.log('🔍 Fetching products:', { activeTab: selectedTab, status })
      const response = await apiService.getAdminProducts(status)
      
      console.log('📦 API Response:', {
        success: response.success,
        count: response.count,
        hasData: !!response.data,
        productsLength: response.data?.products?.length,
      })
      
      if (response.success && response.data && response.data.products) {
        const productsList = Array.isArray(response.data.products) 
          ? response.data.products 
          : []
        
        // Extract seller information from products (sellerId should be populated by backend)
        const productsWithSellerInfo = productsList.map((product) => {
          // Get seller name from populated sellerId field
          let sellerName = 'Unknown Seller'
          let sellerEmail = 'N/A'
          
          if (product.sellerId) {
            // sellerId should be populated as an object with fullName and email
            if (typeof product.sellerId === 'object' && product.sellerId !== null) {
              sellerName = product.sellerId.fullName || product.sellerId.name || 'Unknown Seller'
              sellerEmail = product.sellerId.email || 'N/A'
            }
          }
          
          return {
            ...product,
            sellerName,
            sellerEmail
          }
        })
        
        console.log('✅ Products to display:', productsWithSellerInfo.length)
        setProducts(prev => ({
          ...prev,
          [selectedTab]: productsWithSellerInfo
        }))
      } else {
        console.warn('⚠️ No products in response:', response)
        setProducts(prev => ({
          ...prev,
          [selectedTab]: []
        }))
      }
    } catch (error) {
      console.error('❌ Failed to fetch products:', error)
      setProducts(prev => ({
        ...prev,
        [selectedTab]: []
      }))
    } finally {
      setLoading(false)
    }
  }

  const handleReview = async (productId) => {
    try {
      const response = await apiService.getAdminProductById(productId)
      if (response.success) {
        const product = response.data.product
        
        // Ensure seller information is properly extracted
        let sellerName = 'Unknown'
        let sellerEmail = 'N/A'
        
        if (product.sellerId) {
          if (typeof product.sellerId === 'object' && product.sellerId !== null) {
            sellerName = product.sellerId.fullName || product.sellerId.name || 'Unknown'
            sellerEmail = product.sellerId.email || 'N/A'
          }
        }
        
        // Add seller info to product object
        const productWithSeller = {
          ...product,
          sellerName,
          sellerEmail,
          seller: product.sellerId ? {
            fullName: sellerName,
            email: sellerEmail
          } : null
        }
        
        setSelectedProduct(productWithSeller)
        setShowReviewModal(true)
      } else {
        console.error('Failed to fetch product details:', response)
        alert('Failed to load product details. ' + (response.error || ''))
      }
    } catch (error) {
      console.error('Failed to fetch product details:', error)
      alert('Failed to load product details. ' + (error.message || 'Please try again.'))
    }
  }

  const handleApprove = async (productId, notes) => {
    try {
      const response = await apiService.approveProduct(productId, notes)
      if (response.success) {
        setShowSuccessMessage({ message: 'Product approved successfully!', type: 'success' })
        setShowReviewModal(false)
      setSelectedProduct(null)
        fetchProducts() // Refresh list
        setTimeout(() => {
          setShowSuccessMessage(null)
        }, 3000)
      }
    } catch (error) {
      console.error('Failed to approve product:', error)
      alert('Failed to approve product. Please try again.')
    }
  }

  const handleReject = async (productId, reason, notes) => {
    try {
      setProcessingAction(productId)
      const response = await apiService.rejectProduct(productId, reason || 'Product rejected by admin', notes)
      if (response.success) {
        setShowSuccessMessage({ message: 'Product rejected successfully!', type: 'success' })
        setShowReviewModal(false)
        setSelectedProduct(null)
        setShowRejectConfirm(null)
        setRejectionReason('')
        fetchProducts() // Refresh list
        setTimeout(() => {
          setShowSuccessMessage(null)
        }, 3000)
      }
    } catch (error) {
      console.error('Failed to reject product:', error)
      alert('Failed to reject product. Please try again.')
    } finally {
      setProcessingAction(null)
    }
  }

  const handleDelete = async (productId) => {
    try {
      setProcessingAction(productId)
      const response = await apiService.deleteProduct(productId)
      if (response.success) {
        setShowSuccessMessage({ message: 'Product deleted successfully!', type: 'success' })
        setShowDeleteConfirm(null)
        fetchProducts() // Refresh list
        setTimeout(() => {
          setShowSuccessMessage(null)
        }, 3000)
      }
    } catch (error) {
      console.error('Failed to delete product:', error)
      alert('Failed to delete product. Please try again.')
    } finally {
      setProcessingAction(null)
    }
  }

  const handleMarkIncorrectVerification = async (product) => {
    if (!confirm(`Mark this as an AI mistake?\n\nProduct: ${product.productTitle}\n\nThis will record that AI incorrectly verified a non-sports image as sports. This correction will be used to improve the AI model.`)) {
      return
    }

    try {
      setProcessingAction(product._id)
      
      // Get the first product image
      const imageUrl = getProductImageUrl(product)
      if (!imageUrl) {
        alert('No image found for this product')
        return
      }

      const response = await apiService.markIncorrectVerification({
        imageUrl,
        category: product.category,
        productId: product._id,
        originalVerification: {
          verified: true,
          confidence: 0.8, // AI verified it as sports
          message: 'AI incorrectly verified this non-sports image as sports'
        }
      })

      if (response && response.success) {
        setShowSuccessMessage({ 
          message: 'AI mistake recorded! This correction will help improve the model.', 
          type: 'success' 
        })
        fetchProducts() // Refresh list
        setTimeout(() => {
          setShowSuccessMessage(null)
        }, 5000)
      } else {
        alert(response?.error || 'Failed to mark incorrect verification')
      }
    } catch (error) {
      console.error('Failed to mark incorrect verification:', error)
      alert('Failed to mark incorrect verification. ' + (error.response?.data?.error || error.message || 'Please try again.'))
    } finally {
      setProcessingAction(null)
    }
  }

  const handleRejectClick = (productId, productName) => {
    setShowRejectConfirm({ productId, productName })
    setRejectionReason('')
  }

  const confirmReject = async () => {
    if (showRejectConfirm) {
      await handleReject(showRejectConfirm.productId, rejectionReason || 'Product rejected by admin', '')
    }
  }

  const cancelReject = () => {
    setShowRejectConfirm(null)
    setRejectionReason('')
  }

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      verified: 'rgba(34, 197, 94, 0.1)',
      rejected: 'bg-red-100 text-red-800'
    }
    return badges[status] || 'bg-gray-100 text-gray-800'
  }
  
  const getStatusTextColor = (status) => {
    if (status === 'verified') return { color: 'rgb(34, 197, 94)' }
    return {}
  }

  const getStatusIcon = (status) => {
    if (status === 'verified') return <FaCheckCircle className="w-4 h-4" />
    if (status === 'rejected') return <FaTimes className="w-4 h-4" />
    return <FaClock className="w-4 h-4" />
  }

  const getProductImageUrl = (product) => {
    if (!product.productImages || product.productImages.length === 0) {
      return null
    }
    
    const image = product.productImages[0]
    if (image.url) {
      return image.url
    }
    if (image.path) {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
      const p = image.path.startsWith('/') ? image.path : `/${image.path}`
      return `${baseUrl}${p}`
    }
    return null
  }

  const filteredProducts = products[selectedTab]?.filter(product => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      product.productTitle?.toLowerCase().includes(query) ||
      product.brand?.toLowerCase().includes(query) ||
      product.category?.toLowerCase().includes(query) ||
      product.referenceId?.toLowerCase().includes(query) ||
      product.sellerName?.toLowerCase().includes(query) ||
      product.sellerEmail?.toLowerCase().includes(query)
      )
  }) || []

  // Debug: Log product images when products change
  useEffect(() => {
    if (filteredProducts.length > 0 && import.meta.env.DEV) {
      const firstProduct = filteredProducts[0]
      console.log('🖼️ First product image data:', {
        productId: firstProduct._id,
        productTitle: firstProduct.productTitle,
        hasImages: !!firstProduct.productImages,
        imageCount: firstProduct.productImages?.length,
        firstImage: firstProduct.productImages?.[0],
        constructedUrl: getProductImageUrl(firstProduct)
      })
    }
  }, [filteredProducts])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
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
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <FaArrowLeft className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
              </button>
              <div 
                className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity"
                style={{ height: '60px', overflow: 'visible' }}
              >
                <img 
                  src={appLogo} 
                  alt="SPORTIFY Logo" 
                  className="object-contain transition-opacity duration-200"
                  style={{ 
                    height: '120px',
                    maxHeight: '130px',
                    maxWidth: '150px',
                    width: 'auto',
                    display: 'block',
                    background: 'transparent',
                    marginTop: '-30px',
                    marginBottom: '-30px',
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
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Product Verification</h1>
                <p className="text-sm text-gray-500">Review and verify products submitted by sellers</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Main Content */}
        <div className="flex-1 w-full">
          <div className="p-6">
            {/* Tabs */}
            <div className="flex gap-4 mb-6 border-b border-gray-200">
              {[
                { id: 'pending', label: 'Pending', count: tabCounts.pending, icon: FaClock },
                { id: 'verified', label: 'Verified', count: tabCounts.verified, icon: FaCheckCircle },
                { id: 'rejected', label: 'Rejected', count: tabCounts.rejected, icon: FaTimes }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSelectedTab(tab.id)
                    setSelectedProduct(null)
                  }}
                  className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                    selectedTab === tab.id
                      ? 'border-[rgb(34,197,94)]'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                  style={selectedTab === tab.id ? { color: 'rgb(34, 197, 94)' } : {}}
                >
                  <tab.icon className="w-4 h-4" style={selectedTab === tab.id ? { color: 'rgb(34, 197, 94)' } : {}} />
                  <span className="font-medium">{tab.label}</span>
                  <span 
                    className="px-2 py-1 rounded-full text-xs"
                    style={selectedTab === tab.id 
                      ? { backgroundColor: 'rgba(34, 197, 94, 0.2)', color: 'rgb(34, 197, 94)' }
                      : { backgroundColor: '#f3f4f6', color: '#4b5563' }
                    }
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Search Bar */}
            <div className="mb-6">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: '#9ca3af' }} />
                <input
                  type="text"
                  placeholder="Search products, sellers, or verification ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent"
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = ''
                    e.currentTarget.style.borderColor = ''
                  }}
                />
              </div>
            </div>

            {/* Products List */}
            <div className="space-y-4">
              {loading ? (
                <div className="text-center py-12">
                  <div className="w-12 h-12 mx-auto mb-4 animate-spin rounded-full border-b-2" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
                  <p className="text-gray-500">Loading products...</p>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="text-center py-12">
                  <FaBox className="w-12 h-12 mx-auto mb-4" style={{ color: '#9ca3af' }} />
                  <p className="text-gray-500">No {selectedTab} products found</p>
                </div>
              ) : (
                filteredProducts.map((product) => {
                  const imageUrl = getProductImageUrl(product)
                  
                  return (
                  <div
                      key={product._id}
                      className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex gap-4 flex-1">
                          <div className="w-24 h-24 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0 relative">
                            {imageUrl ? (
                              <>
                            <img
                                  src={imageUrl}
                                  alt={product.productTitle || 'Product image'}
                              className="w-full h-full object-cover"
                                  style={{
                                    borderRadius: '8px',
                                  }}
                              onError={(e) => {
                                e.target.src = appLogo
                                e.target.onerror = null
                              }}
                                  onLoad={() => {
                                    if (import.meta.env.DEV) {
                                      console.log('✅ Image loaded successfully:', imageUrl)
                                    }
                                  }}
                                />
                                <div 
                                  className="no-image-placeholder"
                                  style={{
                                    display: 'none',
                                    width: '100%',
                                    height: '100%',
                                    backgroundColor: '#e5e7eb',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    borderRadius: '8px',
                                    color: '#6b7280',
                                    fontSize: '12px',
                                  }}
                                >
                                  <FaBox className="w-8 h-8" style={{ color: '#9ca3af' }} />
                                </div>
                              </>
                          ) : (
                              <div 
                                className="w-full h-full flex items-center justify-center"
                                style={{
                                  backgroundColor: '#e5e7eb',
                                  borderRadius: '8px',
                                }}
                              >
                              <FaBox className="w-8 h-8" style={{ color: '#9ca3af' }} />
                            </div>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                                <h3 className="font-semibold text-gray-900 mb-1">{product.productTitle}</h3>
                              <p className="text-sm text-gray-600 mb-2">{product.brand} • {product.category}</p>
                            </div>
                              <span 
                                className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${product.status === 'approved' ? '' : getStatusBadge(product.status)}`}
                                style={product.status === 'approved' 
                                  ? { backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' }
                                  : {}
                                }
                              >
                                {getStatusIcon(product.status === 'approved' ? 'verified' : product.status)}
                                {product.status === 'approved' ? 'Verified' : (product.status?.charAt(0).toUpperCase() + product.status?.slice(1) || 'Pending')}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div className="flex items-center gap-2 text-gray-600">
                              <FaUser className="w-4 h-4" />
                                <div className="flex flex-col">
                                <span>{product.sellerName || 'Unknown Seller'}</span>
                                  <span className="text-xs text-gray-500">{product.sellerEmail || 'N/A'}</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <FaDollarSign className="w-4 h-4" />
                                <span>${product.price?.toFixed(2) || '0.00'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <FaTag className="w-4 h-4" />
                                <span>{product.condition || 'N/A'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <FaCalendar className="w-4 h-4" />
                                <span>{product.submittedAt ? new Date(product.submittedAt).toLocaleDateString() : 'N/A'}</span>
                            </div>
                          </div>
                          <div className="mt-2">
                              <span className="text-xs text-gray-500">ID: {product.referenceId || product._id}</span>
                          </div>
                        </div>
                      </div>
                      {selectedTab === 'pending' && (
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleReview(product._id)
                            }}
                            className="px-4 py-2 text-white rounded-lg transition-colors text-sm font-medium"
                            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgb(22, 163, 74)'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)'}
                          >
                            Review
                          </button>
                        </div>
                      )}
                      {selectedTab === 'verified' && (
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleMarkIncorrectVerification(product)
                            }}
                            disabled={processingAction === product._id}
                            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            title="Mark as incorrect verification - AI verified non-sports image as sports"
                          >
                            <FaTimes className="w-4 h-4" />
                            {processingAction === product._id ? 'Processing...' : 'AI Mistake'}
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setShowRejectConfirm({ productId: product._id, productName: product.productTitle })
                              setRejectionReason('')
                            }}
                            disabled={processingAction === product._id}
                            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                          >
                            <FaTimes className="w-4 h-4" />
                            {processingAction === product._id ? 'Processing...' : 'Reject'}
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setShowDeleteConfirm({ productId: product._id, productName: product.productTitle })
                            }}
                            disabled={processingAction === product._id}
                            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                          >
                            <FaTrash className="w-4 h-4" />
                            {processingAction === product._id ? 'Processing...' : 'Delete'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  )
                })
              )}
            </div>
          </div>
        </div>

        {/* Product Review Modal */}
        {showReviewModal && selectedProduct && (
          <ProductReviewModal
            product={selectedProduct}
            onClose={() => {
              setShowReviewModal(false)
              setSelectedProduct(null)
            }}
            onApprove={handleApprove}
            onReject={handleReject}
          />
        )}
      </div>

      {/* Reject Confirmation Modal */}
      {showRejectConfirm && (
        <>
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-50"
            onClick={cancelReject}
          />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div 
              className="bg-white rounded-lg shadow-xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Reject Product?</h2>
                <p className="text-gray-600 mb-4">
                  Are you sure you want to reject <strong>"{showRejectConfirm.productName}"</strong>? This will change the product status to rejected.
                </p>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rejection Reason (Optional)
                  </label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Please provide a reason for rejection..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent"
                    rows="3"
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(239, 68, 68, 0.5)'
                      e.currentTarget.style.borderColor = 'transparent'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = ''
                      e.currentTarget.style.borderColor = ''
                    }}
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={confirmReject}
                    disabled={processingAction === showRejectConfirm.productId}
                    className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {processingAction === showRejectConfirm.productId ? 'Processing...' : 'Yes, Reject Product'}
                  </button>
                  <button
                    onClick={cancelReject}
                    disabled={processingAction === showRejectConfirm.productId}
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
            onClick={() => setShowDeleteConfirm(null)}
          />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div 
              className="bg-white rounded-lg shadow-xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Delete Product?</h2>
                <p className="text-gray-600 mb-4">
                  Are you sure you want to permanently delete <strong>"{showDeleteConfirm.productName}"</strong>? This action cannot be undone and will remove the product from the system.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleDelete(showDeleteConfirm.productId)}
                    disabled={processingAction === showDeleteConfirm.productId}
                    className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {processingAction === showDeleteConfirm.productId ? 'Deleting...' : 'Yes, Delete Product'}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(null)}
                    disabled={processingAction === showDeleteConfirm.productId}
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

      {/* Success Message Toast */}
      {showSuccessMessage && (
        <div className="fixed bottom-4 right-4 text-white px-6 py-4 rounded-lg shadow-lg z-50 flex items-center gap-3 animate-slide-up" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
          <FaCheckCircle className="w-5 h-5" />
          <span>{showSuccessMessage.message}</span>
        </div>
      )}
    </div>
  )
}

export default AdminProductVerification
