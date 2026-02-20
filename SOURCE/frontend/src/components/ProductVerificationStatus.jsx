import { ShoppingBag, Clock, CheckCircle2, Info, Phone, ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import appLogo from '../../assets/app-logo.png'
import api from '../services/api'

const ProductVerificationStatus = ({ onCompletedClick, onBack, onLogoClick, productId }) => {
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
          response = await api.getProductById(productId)
        } else {
          response = await api.getLatestProduct('pending')
        }
        if (response?.success && response?.data?.product) {
          setProduct(response.data.product)
        } else if (response?.product) {
          setProduct(response.product)
        } else {
          setError('Product not found')
        }
      } catch (err) {
        setError(err.message || 'Failed to load product details')
      } finally {
        setLoading(false)
      }
    }
    fetchProduct()
  }, [productId])

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    const d = new Date(dateString)
    return d.toLocaleString()
  }

  const formatCondition = (condition) => {
    if (condition === 'new-with-tags') return 'New with Tags'
    if (condition === 'pre-owned') return 'Pre-owned'
    return condition || 'N/A'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-gray-600">Loading verification status...</div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Product not found'}</p>
          <button
            onClick={onBack}
            className="text-white px-6 py-2 rounded-lg hover:opacity-90"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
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
                    fallback.className = 'logo-fallback text-3xl font-bold'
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

      {/* Main Content Area */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="bg-white rounded-lg shadow-lg p-8">
          {/* Status Indicator */}
          <div className="flex flex-col items-center mb-10">
            <div className="w-32 h-32 bg-yellow-400 rounded-full flex items-center justify-center mb-4">
              <Clock className="w-16 h-16 text-white" />
            </div>
            <p className="text-2xl font-bold text-yellow-600 mb-2">PENDING</p>
            <p className="text-sm text-gray-600">Submitted on {formatDate(product.createdAt)}</p>
          </div>

          {/* Product Details Section */}
          <div className="border border-gray-200 rounded-lg p-6 mb-10">
            <div className="flex gap-6">
              <div className="w-32 h-32 bg-red-600 rounded-lg flex-shrink-0 overflow-hidden">
                <div className="w-full h-full bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center">
                  <span className="text-white text-xs font-medium">{product.brand || 'Product'}</span>
                </div>
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-gray-900 mb-4">{product.productTitle}</h2>
                <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                  <div>
                    <span className="font-medium text-gray-900">Category:</span>
                    <span className="text-gray-600 ml-2">{product.category}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">Price:</span>
                    <span className="text-gray-600 ml-2">${(product.finalPrice || product.price || 0).toFixed ? (product.finalPrice || product.price).toFixed(2) : (product.finalPrice || product.price || 0)}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">Condition:</span>
                    <span className="text-gray-600 ml-2">{formatCondition(product.condition)}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">Reference ID:</span>
                    <span className="text-gray-600 ml-2">{product._id}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Verification Progress Section */}
          <div className="mb-10">
            <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
              Verification Progress
              <Info className="w-4 h-4 text-gray-400" />
            </h3>
            <div className="grid grid-cols-3 gap-4">
              {/* Submitted */}
              <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm flex flex-col items-center text-center">
                <CheckCircle2 className="w-8 h-8 mb-2" style={{ color: 'rgb(34, 197, 94)' }} />
                <p className="font-medium text-gray-900 mb-1">Submitted</p>
                <p className="text-xs text-gray-600">{formatDate(product.createdAt)}</p>
              </div>
              {/* Under Review */}
              <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm flex flex-col items-center text-center">
                <Clock className="w-8 h-8 text-orange-500 mb-2" />
                <p className="font-medium text-gray-900 mb-1">Under Review</p>
                <p className="text-xs text-gray-600">In Progress</p>
              </div>
              {/* Completed */}
              <button
                onClick={onCompletedClick}
                className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm flex flex-col items-center text-center hover:shadow-md transition-all cursor-pointer"
                onMouseEnter={(e) => e.target.style.borderColor = 'rgb(34, 197, 94)'}
                onMouseLeave={(e) => e.target.style.borderColor = 'rgb(229, 231, 235)'}
              >
                <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center mb-2"></div>
                <p className="font-medium text-gray-900 mb-1">Completed</p>
                <p className="text-xs text-gray-600">{product.status === 'approved' ? 'Approved' : product.status === 'rejected' ? 'Rejected' : 'Pending'}</p>
              </button>
            </div>
          </div>

          {/* Verification Notes Section */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Verification Notes</h3>
            <div className="text-sm text-gray-700">
              {product.status === 'pending' && `Your product is pending review. Submitted on ${formatDate(product.createdAt)}.`}
              {product.status === 'approved' && `Your product was approved on ${formatDate(product.updatedAt)}.`}
              {product.status === 'rejected' && `Your product was rejected on ${formatDate(product.updatedAt)}.`}
            </div>
          </div>
        </div>
      </main>

      {/* Footer Buttons */}
      <div className="max-w-4xl mx-auto px-6 py-6 flex justify-between items-center">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 px-6 py-3 text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
          style={{ backgroundColor: 'rgb(34, 197, 94)' }}
        >
          <ArrowLeft className="w-5 h-5" />
          Back to My Listings
        </button>
        <button className="flex items-center gap-2 px-6 py-3 border border-gray-300 rounded-lg text-gray-900 font-medium hover:bg-gray-50 transition-colors bg-white">
          <Phone className="w-5 h-5 text-gray-600" />
          Contact Support
        </button>
        <a href="#" className="flex items-center gap-2 text-sm hover:underline font-medium" style={{ color: 'rgb(34, 197, 94)' }}>
          <Info className="w-5 h-5" />
          Learn more about our verification process
        </a>
      </div>
    </div>
  )
}

export default ProductVerificationStatus
