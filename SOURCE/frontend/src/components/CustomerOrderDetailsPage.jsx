import { useState, useEffect, useCallback } from 'react'
import { 
  FaArrowLeft, 
  FaClock, 
  FaBox, 
  FaCheckCircle, 
  FaTimes,
  FaSpinner,
  FaExclamationCircle,
  FaShoppingBag,
  FaTag,
  FaMapMarkerAlt,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaCreditCard,
  FaTruck,
  FaRedo
} from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'
import apiService from '../services/api'

// Product Image Component with error handling
const ProductImage = ({ imageUrl, productTitle, className = '' }) => {
  const [imageError, setImageError] = useState(false)
  const shouldShowImage = imageUrl && !imageError
  
  useEffect(() => {
    setImageError(false)
  }, [imageUrl])
  
  return (
    <div className={`w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center border border-gray-200 ${
      shouldShowImage ? 'bg-white' : 'bg-gray-400'
    } ${className}`}>
      {shouldShowImage ? (
        <img 
          src={imageUrl} 
          alt={productTitle || 'Product'}
          className="w-full h-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <span className="text-xs font-semibold text-center px-2 uppercase text-white">
          {(productTitle || 'Product').substring(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  )
}

const CustomerOrderDetailsPage = ({ orderId, onNavigateBack, onNavigateToHome }) => {
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchOrderDetails = useCallback(async (id = orderId) => {
    setLoading(true)
    setError(null)
    try {
      const orderIdToFetch = id || localStorage.getItem('selectedOrderId')
      if (!orderIdToFetch) {
        setError('No order ID provided')
        setLoading(false)
        return
      }
      
      const response = await apiService.getOrder(orderIdToFetch)
      if (response.success && response.data?.order) {
        let o = response.data.order
        const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
        
        // Try to get shipping address from localStorage as fallback
        try {
          const lastOrderRaw = localStorage.getItem('lastOrder')
          if (lastOrderRaw) {
            const lastOrder = JSON.parse(lastOrderRaw)
            o = { ...o, shippingAddress: o.shippingAddress || lastOrder.shippingAddress }
          }
        } catch {}
        
        // Enhanced image extraction
        let baseItems = (o.items || []).map((it) => {
          let imageUrl = it.imageUrl || it.image
          const title = it.productTitle || it.name || it.product?.productTitle || 'Product'
          
          // Try from product object
          if (!imageUrl && it.product?.productImages) {
            const productImages = Array.isArray(it.product.productImages) ? it.product.productImages : []
            if (productImages.length > 0) {
              const img = productImages[0]
              imageUrl = img.url || img.secure_url
              if (!imageUrl && img.path) {
                const path = img.path.startsWith('/') ? img.path : `/${img.path}`
                imageUrl = `${baseUrl}${path}`
              }
            }
          }
          
          // Try from productId
          if (!imageUrl && it.productId && typeof it.productId === 'object' && it.productId.productImages) {
            const productImages = Array.isArray(it.productId.productImages) ? it.productId.productImages : []
            if (productImages.length > 0) {
              const img = productImages[0]
              imageUrl = img.url || img.secure_url
              if (!imageUrl && img.path) {
                const path = img.path.startsWith('/') ? img.path : `/${img.path}`
                imageUrl = `${baseUrl}${path}`
              }
            }
          }
          
          // Make relative paths absolute
          if (imageUrl && !imageUrl.startsWith('http://') && !imageUrl.startsWith('https://') && !imageUrl.startsWith('//')) {
            imageUrl = imageUrl.startsWith('/') ? `${baseUrl}${imageUrl}` : `${baseUrl}/${imageUrl}`
          }
          
          return { ...it, productTitle: title, imageUrl: imageUrl || null }
        })
        
        // Try to enrich from seller orders
        try {
          const sellerOrdersRaw = localStorage.getItem('seller_orders_formatted')
          if (sellerOrdersRaw) {
            const sellerOrders = JSON.parse(sellerOrdersRaw)
            const match = sellerOrders.find(so => (so._id || so.orderId) === (o._id || o.orderId))
            if (match && Array.isArray(match.items)) {
              const map = {}
              match.items.forEach(mi => {
                const pid = mi.productId?._id?.toString() || mi.productId?.toString() || mi.productId
                if (pid) map[pid] = mi
              })
              baseItems = baseItems.map(it => {
                const pid = it.productId?._id?.toString() || it.productId?.toString() || it.productId
                const m = pid ? map[pid] : null
                if (!m) return it
                return {
                  ...it,
                  productTitle: it.productTitle || m.productTitle || m.name,
                  imageUrl: it.imageUrl || m.imageUrl || m.image || null
                }
              })
            }
          }
        } catch {}
        
        // Fetch missing product details
        const missing = new Set()
        baseItems.forEach(it => {
          if (!it.imageUrl || !it.productTitle || it.productTitle === 'Product') {
            const pid = it.productId?._id?.toString() || it.productId?.toString() || it.productId
            if (pid) missing.add(pid)
          }
        })
        
        if (missing.size > 0) {
          const fetches = Array.from(missing).map(async (pid) => {
            try {
              const r = await apiService.getProduct(pid)
              return r.data?.product ? [pid, r.data.product] : null
            } catch {
              return null
            }
          })
          const results = await Promise.all(fetches)
          const map = {}
          results.forEach(e => {
            if (!e) return
            const [pid, p] = e
            map[pid] = p
          })
          baseItems = baseItems.map(it => {
            const pid = it.productId?._id?.toString() || it.productId?.toString() || it.productId
            const p = pid ? map[pid] : null
            if (!p) return it
            
            let imageUrl = it.imageUrl
            if (!imageUrl && p.productImages && p.productImages.length > 0) {
              const img = p.productImages[0]
              imageUrl = img.url || img.secure_url
              if (!imageUrl && img.path) {
                const path = img.path.startsWith('/') ? img.path : `/${img.path}`
                imageUrl = `${baseUrl}${path}`
              }
              if (imageUrl && !imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) {
                imageUrl = imageUrl.startsWith('/') ? `${baseUrl}${imageUrl}` : `${baseUrl}/${imageUrl}`
              }
            }
            
            return {
              ...it,
              productTitle: it.productTitle || p.productTitle || 'Product',
              imageUrl: imageUrl || it.imageUrl || null
            }
          })
        }
        
        setOrder({ ...o, items: baseItems })
      } else {
        setError('Failed to load order details')
      }
    } catch (err) {
      console.error('Failed to fetch order details:', err)
      setError(err.message || 'Failed to load order details')
    } finally {
      setLoading(false)
    }
  }, [orderId])

  useEffect(() => {
    if (orderId) {
      fetchOrderDetails(orderId)
    } else {
      const savedOrderId = localStorage.getItem('selectedOrderId')
      if (savedOrderId) {
        fetchOrderDetails(savedOrderId)
      } else {
        setError('No order ID provided')
        setLoading(false)
      }
    }
  }, [orderId, fetchOrderDetails])

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
        return 'bg-green-100 text-green-700'
      case 'shipped':
        return 'bg-blue-100 text-blue-700'
      case 'processing':
      case 'preparing':
        return 'bg-yellow-100 text-yellow-700'
      case 'pending':
      case 'awaiting payment':
        return 'bg-orange-100 text-orange-700'
      case 'cancelled':
      case 'canceled':
      case 'refunded':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
        return <FaCheckCircle className="w-4 h-4" />
      case 'shipped':
        return <FaTruck className="w-4 h-4" />
      case 'processing':
      case 'preparing':
        return <FaClock className="w-4 h-4" />
      case 'cancelled':
      case 'canceled':
        return <FaTimes className="w-4 h-4" />
      default:
        return <FaBox className="w-4 h-4" />
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner 
            className="w-12 h-12 animate-spin mx-auto mb-4"
            style={{ color: 'rgb(34, 197, 94)' }}
          />
          <p className="text-gray-600">Loading order details...</p>
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-4">
          <FaExclamationCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Order</h2>
          <p className="text-red-600 mb-6">{error || 'Order not found'}</p>
          <div className="flex gap-4 justify-center">
            <button
              onClick={() => fetchOrderDetails()}
              className="px-6 py-3 text-white rounded-lg font-medium hover:opacity-90 transition-opacity shadow-md flex items-center gap-2"
              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
            >
              <FaRedo className="w-4 h-4" />
              Try Again
            </button>
            <button
              onClick={onNavigateBack || onNavigateToHome}
              className="px-6 py-3 border-2 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              style={{ borderColor: 'rgb(34, 197, 94)', color: 'rgb(34, 197, 94)' }}
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                if (window.history.length > 1) {
                  window.history.back()
                } else if (onNavigateBack) {
                  onNavigateBack()
                } else if (onNavigateToHome) {
                  onNavigateToHome()
                }
              }}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              style={{ color: 'rgb(34, 197, 94)' }}
            >
              <FaArrowLeft className="w-5 h-5" />
              <span className="font-medium">Back</span>
            </button>
            <div 
              className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity duration-200"
              onClick={onNavigateToHome || onNavigateBack}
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
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Order Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Card */}
            <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <FaShoppingBag 
                    className="w-6 h-6"
                    style={{ color: 'rgb(34, 197, 94)' }}
                  />
                  <h2 className="text-2xl font-bold text-gray-900">Order Details</h2>
                </div>
                <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                  {getStatusIcon(order.status)}
                  {order.status ? order.status.charAt(0).toUpperCase() + order.status.slice(1) : 'Pending'}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <FaTag className="w-4 h-4 text-gray-500" />
                  <div>
                    <p className="text-xs text-gray-500">Order ID</p>
                    <p className="text-sm font-semibold text-gray-900 font-mono">
                      {order.orderId ? `#${order.orderId}` : `#${order._id?.substring(0, 8) || 'N/A'}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <FaClock className="w-4 h-4 text-gray-500" />
                  <div>
                    <p className="text-xs text-gray-500">Order Date</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      }) : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Order Items */}
            <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FaBox style={{ color: 'rgb(34, 197, 94)' }} />
                Order Items ({order.items?.length || 0})
              </h3>
              {order.items && order.items.length > 0 ? (
                <div className="space-y-4">
                  {order.items.map((item, index) => {
                    const itemPrice = item.price && typeof item.price === 'number' ? item.price : parseFloat(item.price) || 0
                    const itemQuantity = item.quantity || 1
                    const itemTotal = item.total && typeof item.total === 'number' ? item.total : parseFloat(item.total) || (itemPrice * itemQuantity)
                    
                    return (
                      <div key={item.id || item._id || index} className="flex gap-4 p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow bg-gray-50">
                        <ProductImage 
                          imageUrl={item.imageUrl}
                          productTitle={item.productTitle}
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-gray-900 text-lg mb-2">{item.productTitle || 'Product'}</h4>
                          <div className="grid grid-cols-2 gap-4 mb-3">
                            <div>
                              <p className="text-xs text-gray-500 mb-1">Quantity</p>
                              <p className="text-sm font-semibold text-gray-900">{itemQuantity}</p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500 mb-1">Unit Price</p>
                              <p className="text-sm font-semibold text-gray-900">${itemPrice.toFixed(2)}</p>
                            </div>
                          </div>
                          <div className="pt-3 border-t border-gray-200">
                            <p className="text-lg font-bold" style={{ color: 'rgb(34, 197, 94)' }}>
                              ${itemTotal.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FaBox className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No items found</p>
                </div>
              )}
              <div className="mt-6 pt-4 border-t-2 border-gray-300 flex justify-between items-center">
                <span className="text-lg font-semibold text-gray-900">Total</span>
                <span className="text-2xl font-bold" style={{ color: 'rgb(34, 197, 94)' }}>
                  ${(order.total ?? (order.subtotal ?? 0) + (order.shipping ?? order.shippingCost ?? 0) + (order.tax || 0) - (order.discount || 0)).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column - Customer Info & Summary */}
          <div className="space-y-6">
            {/* Customer Information */}
            <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 hover:shadow-lg transition-shadow">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FaUser style={{ color: 'rgb(34, 197, 94)' }} />
                Customer Information
              </h3>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <FaUser className="w-4 h-4 text-gray-500" />
                    <span className="text-xs text-gray-500">Name</span>
                  </div>
                  <p className="text-gray-900 font-semibold text-lg">
                    {order.customerId?.fullName || order.shippingAddress?.fullName || 'Customer'}
                  </p>
                </div>
                {order.customerId?.email && (
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <FaEnvelope className="w-4 h-4 text-gray-500" />
                      <span className="text-xs text-gray-500">Email</span>
                    </div>
                    <p className="text-gray-900">{order.customerId.email}</p>
                  </div>
                )}
                {order.shippingAddress && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <FaMapMarkerAlt className="w-4 h-4 text-gray-500" />
                      <span className="text-xs text-gray-500">Shipping Address</span>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                      <p className="text-gray-900 font-semibold mb-1">{order.shippingAddress.fullName}</p>
                      <p className="text-gray-700 text-sm">{order.shippingAddress.streetAddress}</p>
                      <p className="text-gray-700 text-sm">
                        {order.shippingAddress.city}, {order.shippingAddress.state || ''} {order.shippingAddress.zipCode}
                      </p>
                      <p className="text-gray-700 text-sm font-medium">{order.shippingAddress.country}</p>
                      {order.shippingAddress.phoneNumber && (
                        <p className="text-gray-600 text-xs mt-2 flex items-center gap-1">
                          <FaPhone className="w-3 h-3" />
                          {order.shippingAddress.phoneNumber}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Order Summary */}
            <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 hover:shadow-lg transition-shadow">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FaCreditCard style={{ color: 'rgb(34, 197, 94)' }} />
                Order Summary
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between text-gray-700">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-semibold text-gray-900">${(order.subtotal || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-700">
                  <span className="text-gray-600">Shipping</span>
                  <span className="font-semibold text-gray-900">${(order.shipping ?? order.shippingCost ?? 0).toFixed(2)}</span>
                </div>
                {order.tax && order.tax > 0 && (
                  <div className="flex justify-between text-gray-700">
                    <span className="text-gray-600">Tax</span>
                    <span className="font-semibold text-gray-900">${(order.tax).toFixed(2)}</span>
                  </div>
                )}
                {order.discount && order.discount > 0 && (
                  <div className="flex justify-between text-green-700">
                    <span className="text-green-600">Discount</span>
                    <span className="font-semibold">-${(order.discount).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xl font-bold text-gray-900 pt-3 border-t-2 border-gray-300">
                  <span>Total</span>
                  <span style={{ color: 'rgb(34, 197, 94)' }}>
                    ${(order.total ?? (order.subtotal ?? 0) + (order.shipping ?? order.shippingCost ?? 0) + (order.tax || 0) - (order.discount || 0)).toFixed(2)}
                  </span>
                </div>
              </div>
              {order.paymentMethod && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2">
                    <FaCreditCard className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-600">Payment Method:</span>
                    <span className="text-sm font-semibold text-gray-900">
                      {order.paymentMethod.charAt(0).toUpperCase() + order.paymentMethod.slice(1)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default CustomerOrderDetailsPage
