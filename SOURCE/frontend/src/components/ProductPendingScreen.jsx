import { useState, useEffect } from 'react'
import { Clock, CheckCircle2, Circle, ArrowLeft, HelpCircle, Image as ImageIcon, Info, X } from 'lucide-react'
import api from '../services/api'
import appLogo from '../../assets/app-logo.png'

const ProductPendingScreen = ({ productId, onBack, onLogoClick, onContactSupport, onViewRejected }) => {
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true)
        setError(null)

        let response
        if (productId) {
          // Option 1: Get product by ID
          console.log('📦 Fetching product by ID:', productId)
          response = await api.getProductById(productId)
        } else {
          // Option 2: Get latest pending product
          console.log('📦 Fetching latest pending product')
          response = await api.getLatestProduct('pending')
        }

        console.log('✅ Product response:', response)

        if (response?.success && response?.data?.product) {
          setProduct(response.data.product)
        } else if (response?.product) {
          // Handle case where product is directly in response
          setProduct(response.product)
        } else {
          setError('Product not found')
        }
      } catch (err) {
        console.error('❌ Failed to fetch product:', err)
        setError(err.message || 'Failed to load product details')
      } finally {
        setLoading(false)
      }
    }

    fetchProduct()
  }, [productId])

  // Format condition for display
  const formatCondition = (condition) => {
    if (condition === 'new-with-tags') return 'New with Tags'
    if (condition === 'pre-owned') return 'Pre-owned'
    return condition
  }

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Get product image URL - Use relative URL to go through Vite proxy (avoids CORS)
  const getProductImageUrl = () => {
    if (product?.productImages && product.productImages.length > 0) {
      const firstImage = product.productImages[0]
      if (firstImage.url) {
        return firstImage.url
      }
      if (firstImage.path) {
        const p = firstImage.path.startsWith('/') ? firstImage.path : `/${firstImage.path}`
        return p
      }
      if (firstImage.filename) {
        return `/uploads/products/${firstImage.filename}`
      }
    }
    return appLogo
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
          <p className="text-gray-600">Loading product details...</p>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center max-w-md">
          <div className="text-red-500 mb-4">
            <Circle className="w-16 h-16 mx-auto" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-6">{error || 'Product not found'}</p>
          {onBack && (
            <button
              onClick={onBack}
              className="px-6 py-3 text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
            >
              ← Back to My Listings
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-200">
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
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <ArrowLeft className="h-6 w-6" />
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
                    fallback.className = 'logo-fallback text-2xl font-bold'
                    fallback.textContent = 'SPORTIFY'
                    fallback.style.color = 'rgb(34, 197, 94)'
                    parent.appendChild(fallback)
                  }
                }}
              />
            </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Pending Status Badge - Large Yellow Circle */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-32 h-32 bg-yellow-400 rounded-full flex flex-col items-center justify-center mb-4 shadow-lg">
            <Clock className="w-12 h-12 text-white mb-2" />
            <span className="text-white font-bold text-lg">PENDING</span>
          </div>
          <p className="text-gray-600 text-sm">
            Submitted on {formatDate(product.submittedAt || product.createdAt)}
          </p>
        </div>

        {/* Product Details Card */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Product Image */}
            <div className="w-full md:w-64 flex-shrink-0">
              <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden border border-gray-200 flex items-center justify-center">
                {product.productImages && product.productImages.length > 0 ? (
                  <img
                    src={getProductImageUrl()}
                    alt={product.productTitle}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // Fallback to placeholder if image fails to load
                      console.error('Image load error:', getProductImageUrl())
                      e.target.src = '/placeholder-image.png'
                      // If placeholder also fails, show icon
                      e.target.onerror = () => {
                        e.target.style.display = 'none'
                        if (e.target.nextElementSibling) {
                          e.target.nextElementSibling.style.display = 'flex'
                        }
                      }
                    }}
                  />
                ) : (
                  <ImageIcon className="w-16 h-16 text-gray-400" />
                )}
                {/* Fallback icon (hidden by default) */}
                <div
                  className="w-full h-full flex items-center justify-center bg-gray-100 hidden"
                >
                  <ImageIcon className="w-16 h-16 text-gray-400" />
                </div>
              </div>
            </div>

            {/* Product Info */}
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{product.productTitle}</h2>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Category</span>
                  <span className="text-sm text-gray-900">{product.category}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Price</span>
                  <span className="text-sm font-semibold text-gray-900">
                    Rs{typeof product.price === 'number' ? product.price.toFixed(2) : product.price}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Condition</span>
                  <span className="text-sm text-gray-900">{formatCondition(product.condition)}</span>
                </div>
                {product.referenceId && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Reference ID</span>
                    <span className="text-sm font-semibold text-gray-900">#{product.referenceId}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Verification Progress Section */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Verification Progress</h3>
            <Info className="w-5 h-5 text-gray-400" />
          </div>
          
          {/* Separate Containers for Each Step */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Step 1: Submitted - Card Container */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                  <CheckCircle2 className="w-7 h-7 text-white" />
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">Submitted</h4>
                <p className="text-sm text-gray-600">
                  {formatDate(product.submittedAt || product.createdAt)}
                </p>
              </div>
            </div>

            {/* Step 2: Under Review - Card Container */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-yellow-500 rounded-full flex items-center justify-center mb-4">
                  <Clock className="w-7 h-7 text-white" />
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">Under Review</h4>
                <p className="text-sm text-gray-600 font-medium">In Progress</p>
              </div>
            </div>

            {/* Step 3: Completed - Card Container (Clickable) */}
            <div 
              onClick={onViewRejected}
              className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm cursor-pointer hover:border-gray-300 hover:shadow-md transition-all"
            >
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center mb-4">
                  <X className="w-7 h-7 text-white" />
                </div>
                <h4 className="font-medium text-gray-400 mb-2">Completed</h4>
                <p className="text-sm text-gray-400">Pending</p>
              </div>
            </div>
          </div>
        </div>

        {/* Verification Notes Section */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Verification Notes</h3>
          <p className="text-gray-700">
            {product.status === 'pending' && `Your product is pending review. Submitted on ${formatDate(product.submittedAt || product.createdAt)}.`}
            {product.status === 'approved' && `Your product was approved on ${formatDate(product.updatedAt || product.approvedAt)}.`}
            {product.status === 'rejected' && `Your product was rejected on ${formatDate(product.updatedAt || product.rejectedAt)}.`}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <button
            onClick={onBack}
            className="flex-1 px-6 py-3 bg-sportify-green text-white rounded-lg font-medium hover:bg-sportify-green-dark transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to My Listings
          </button>
          <button
            onClick={onContactSupport}
            className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
          >
            <HelpCircle className="w-5 h-5" />
            Contact Support
          </button>
        </div>

        {/* Learn More Link */}
        <div className="text-center">
          <a
            href="#"
            className="hover:underline text-sm font-medium inline-flex items-center gap-1"
            style={{ color: 'rgb(34, 197, 94)' }}
            onClick={(e) => {
              e.preventDefault()
              // Could navigate to help page or show modal
              alert('Learn more about our verification process')
            }}
          >
            <HelpCircle className="w-4 h-4" />
            Learn more about our verification process
          </a>
        </div>
      </main>

    </div>
  )
}

export default ProductPendingScreen
