import { useState, useEffect, useCallback } from 'react'
import { 
  FaTimes, 
  FaSpinner, 
  FaExclamationCircle, 
  FaBox, 
  FaCheckCircle,
  FaTruck,
  FaClock,
  FaCreditCard,
  FaMapMarkerAlt,
  FaRedo,
  FaShoppingBag,
  FaTag
} from 'react-icons/fa'
import apiService from '../services/api'

// Product Image Component with error handling
const OrderItemImage = ({ imageUrl, productTitle, className = '' }) => {
  const [imageError, setImageError] = useState(false)
  const shouldShowImage = imageUrl && !imageError
  
  useEffect(() => {
    setImageError(false) // Reset error state when imageUrl changes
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

const CustomerOrderDetailsModal = ({ orderId, isOpen, onClose }) => {
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchOrderDetails = useCallback(async () => {
    if (!orderId) {
      setError('No order ID provided')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const response = await apiService.getOrder(orderId)
      if (response.success && response.data?.order) {
        let order = response.data.order
        const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
        
        // First, try to extract images from order items
        let items = (order.items || []).map(item => {
          // Try multiple sources for image URL
          let imageUrl = item.imageUrl || item.image
          
          // Try from product object (nested product data)
          if (!imageUrl && item.product?.productImages) {
            const productImages = Array.isArray(item.product.productImages) ? item.product.productImages : []
            if (productImages.length > 0) {
              const img = productImages[0]
              imageUrl = img.url || img.secure_url
              if (!imageUrl && img.path) {
                const path = img.path.startsWith('/') ? img.path : `/${img.path}`
                imageUrl = `${baseUrl}${path}`
              }
            }
          }
          
          // Try from productId (populated product reference)
          if (!imageUrl && item.productId && typeof item.productId === 'object') {
            if (item.productId.productImages) {
              const productImages = Array.isArray(item.productId.productImages) ? item.productId.productImages : []
              if (productImages.length > 0) {
                const img = productImages[0]
                imageUrl = img.url || img.secure_url
                if (!imageUrl && img.path) {
                  const path = img.path.startsWith('/') ? img.path : `/${img.path}`
                  imageUrl = `${baseUrl}${path}`
                }
              }
            }
          }
          
          // If imageUrl is a relative path, make it absolute
          if (imageUrl && !imageUrl.startsWith('http://') && !imageUrl.startsWith('https://') && !imageUrl.startsWith('//')) {
            imageUrl = imageUrl.startsWith('/') ? `${baseUrl}${imageUrl}` : `${baseUrl}/${imageUrl}`
          }
          
          return {
            ...item,
            imageUrl: imageUrl || null,
            productTitle: item.productTitle || item.product?.productTitle || item.productId?.productTitle || item.name || 'Product',
            productId: item.productId?._id?.toString() || item.productId?.toString() || item.productId,
          }
        })
        
        // Collect product IDs that don't have images
        const productIdsToFetch = new Set()
        items.forEach(item => {
          if (!item.imageUrl && item.productId) {
            productIdsToFetch.add(item.productId)
          }
        })
        
        // Fetch product details for items without images
        if (productIdsToFetch.size > 0) {
          const productFetches = Array.from(productIdsToFetch).map(async (productId) => {
            try {
              const productResponse = await apiService.getProduct(productId)
              return productResponse.data?.product ? [productId, productResponse.data.product] : null
            } catch (error) {
              console.error(`Failed to fetch product ${productId}:`, error)
              return null
            }
          })
          
          const productResults = await Promise.all(productFetches)
          const productMap = {}
          productResults.forEach(entry => {
            if (entry) {
              const [pid, product] = entry
              productMap[pid] = product
            }
          })
          
          // Enrich items with product images
          items = items.map(item => {
            if (!item.imageUrl && item.productId && productMap[item.productId]) {
              const fetchedProduct = productMap[item.productId]
              if (fetchedProduct.productImages && fetchedProduct.productImages.length > 0) {
                const img = fetchedProduct.productImages[0]
                let imageUrl = img.url || img.secure_url
                if (!imageUrl && img.path) {
                  const path = img.path.startsWith('/') ? img.path : `/${img.path}`
                  imageUrl = `${baseUrl}${path}`
                }
                // If imageUrl is a relative path, make it absolute
                if (imageUrl && !imageUrl.startsWith('http://') && !imageUrl.startsWith('https://') && !imageUrl.startsWith('//')) {
                  imageUrl = imageUrl.startsWith('/') ? `${baseUrl}${imageUrl}` : `${baseUrl}/${imageUrl}`
                }
                return {
                  ...item,
                  imageUrl: imageUrl || null,
                  productTitle: item.productTitle || fetchedProduct.productTitle || 'Product'
                }
              }
            }
            return item
          })
        }
        
        // Update order with enriched items
        order = {
          ...order,
          items: items
        }
        
        setOrder(order)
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
    if (isOpen && orderId) {
      fetchOrderDetails()
    } else if (isOpen && !orderId) {
      setError('No order ID provided')
      setLoading(false)
    } else {
      // Reset state when modal closes
      setOrder(null)
      setError(null)
      setLoading(true)
    }
  }, [isOpen, orderId, fetchOrderDetails])

  if (!isOpen) return null

  // Handle backdrop click
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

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
        return <FaCheckCircle className="w-3 h-3" />
      case 'shipped':
        return <FaTruck className="w-3 h-3" />
      case 'processing':
      case 'preparing':
        return <FaClock className="w-3 h-3" />
      default:
        return <FaBox className="w-3 h-3" />
    }
  }

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100] p-4"
      onClick={handleBackdropClick}
    >
      <div 
        className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              aria-label="Back"
              onClick={() => {
                if (window.history.length > 1) {
                  window.history.back()
                } else {
                  onClose()
                }
              }}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M15 19l-7-7 7-7"/></svg>
            </button>
            <FaShoppingBag 
              className="w-6 h-6"
              style={{ color: 'rgb(34, 197, 94)' }}
            />
            <h2 className="text-2xl font-bold text-gray-900">Order Details</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Close"
          >
            <FaTimes className="w-6 h-6 text-gray-400 hover:text-gray-600" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="text-center py-12">
              <FaSpinner 
                className="w-12 h-12 animate-spin mx-auto mb-4"
                style={{ color: 'rgb(34, 197, 94)' }}
              />
              <p className="text-gray-600">Loading order details...</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <div className="mb-4">
                <FaExclamationCircle className="w-12 h-12 text-red-500 mx-auto" />
              </div>
              <p className="text-red-600 mb-4 font-medium">{error}</p>
              <button
                onClick={fetchOrderDetails}
                className="px-6 py-3 text-white rounded-lg font-medium hover:opacity-90 transition-opacity shadow-md hover:shadow-lg flex items-center gap-2 mx-auto"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                <FaRedo className="w-4 h-4" />
                Try Again
              </button>
            </div>
          ) : order ? (
            <div className="space-y-6">
              {/* Order Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-2 mb-2">
                    <FaTag className="w-4 h-4 text-gray-500" />
                    <h3 className="text-sm font-medium text-gray-500">Order ID</h3>
                  </div>
                  <p className="text-lg font-semibold text-gray-900 font-mono">
                    {order.orderId ? `#${order.orderId}` : `#${order._id?.substring(0, 8) || 'N/A'}`}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-2 mb-2">
                    <FaClock className="w-4 h-4 text-gray-500" />
                    <h3 className="text-sm font-medium text-gray-500">Order Date</h3>
                  </div>
                  <p className="text-lg font-semibold text-gray-900">
                    {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : 'N/A'}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-2 mb-2">
                    <FaBox className="w-4 h-4 text-gray-500" />
                    <h3 className="text-sm font-medium text-gray-500">Status</h3>
                  </div>
                  <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                    {getStatusIcon(order.status)}
                    {order.status ? order.status.charAt(0).toUpperCase() + order.status.slice(1) : 'Pending'}
                  </span>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-2 mb-2">
                    <FaCreditCard className="w-4 h-4 text-gray-500" />
                    <h3 className="text-sm font-medium text-gray-500">Payment Method</h3>
                  </div>
                  <p className="text-lg font-semibold text-gray-900">
                    {order.paymentMethod ? order.paymentMethod.charAt(0).toUpperCase() + order.paymentMethod.slice(1) : 'N/A'}
                  </p>
                </div>
              </div>

              {/* Shipping Address */}
              {order.shippingAddress && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <FaMapMarkerAlt style={{ color: 'rgb(34, 197, 94)' }} />
                    Shipping Address
                  </h3>
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <p className="text-gray-900 font-semibold mb-2 text-lg">{order.shippingAddress.fullName}</p>
                    <div className="space-y-1">
                      <p className="text-gray-700">{order.shippingAddress.streetAddress}</p>
                      <p className="text-gray-700">
                        {order.shippingAddress.city}, {order.shippingAddress.state || ''} {order.shippingAddress.zipCode}
                      </p>
                      <p className="text-gray-700 font-medium">{order.shippingAddress.country}</p>
                      {order.shippingAddress.phoneNumber && (
                        <p className="text-gray-600 text-sm mt-2">
                          Phone: {order.shippingAddress.phoneNumber}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Order Items */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <FaBox style={{ color: 'rgb(34, 197, 94)' }} />
                  Order Items ({order.items?.length || 0})
                </h3>
                <div className="space-y-4">
                  {order.items && order.items.length > 0 ? (
                    order.items.map((item, index) => {
                      const itemPrice = item.price && typeof item.price === 'number' ? item.price : parseFloat(item.price) || 0
                      const itemQuantity = item.quantity || 1
                      const itemTotal = item.total && typeof item.total === 'number' ? item.total : parseFloat(item.total) || (itemPrice * itemQuantity)
                      
                      return (
                        <div key={item.id || item._id || index} className="flex gap-4 p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow bg-white">
                          <OrderItemImage 
                            imageUrl={item.imageUrl}
                            productTitle={item.productTitle}
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-gray-900 mb-2 text-lg">{item.productTitle || 'Product'}</h4>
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
                    })
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <FaBox className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>No items found in this order</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Order Summary */}
              <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h3>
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
              </div>

              {/* Timeline */}
              {(order.timeline || order.statusHistory || order.estimatedDelivery) && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <FaClock style={{ color: 'rgb(34, 197, 94)' }} />
                    Delivery Timeline
                  </h3>
                  <div className="space-y-4 bg-gray-50 rounded-lg p-6 border border-gray-200">
                    {order.createdAt && (
                      <div className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                          <FaCheckCircle className="w-2.5 h-2.5 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 flex items-center gap-2">
                            Order Placed
                            <span className="text-xs font-normal text-gray-500">
                              {order.timeline?.orderPlaced 
                                ? new Date(order.timeline.orderPlaced).toLocaleString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })
                                : new Date(order.createdAt).toLocaleString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                            </span>
                          </p>
                        </div>
                      </div>
                    )}
                    {order.timeline?.processing && (
                      <div className="flex items-center gap-3">
                        <div className={`w-4 h-4 rounded-full flex items-center justify-center ${
                          order.status === 'processing' || order.status === 'shipped' || order.status === 'delivered'
                            ? 'bg-green-500' : 'bg-gray-300'
                        }`}>
                          {(order.status === 'processing' || order.status === 'shipped' || order.status === 'delivered') && (
                            <FaCheckCircle className="w-2.5 h-2.5 text-white" />
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 flex items-center gap-2">
                            Processing
                            <span className="text-xs font-normal text-gray-500">
                              {new Date(order.timeline.processing).toLocaleString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </p>
                        </div>
                      </div>
                    )}
                    {order.timeline?.shipped && (
                      <div className="flex items-center gap-3">
                        <div className={`w-4 h-4 rounded-full flex items-center justify-center ${
                          order.status === 'shipped' || order.status === 'delivered'
                            ? 'bg-green-500' : 'bg-gray-300'
                        }`}>
                          {(order.status === 'shipped' || order.status === 'delivered') && (
                            <FaCheckCircle className="w-2.5 h-2.5 text-white" />
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 flex items-center gap-2">
                            <FaTruck className="w-4 h-4" />
                            Shipped
                            <span className="text-xs font-normal text-gray-500">
                              {new Date(order.timeline.shipped).toLocaleString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </p>
                          {order.trackingNumber && (
                            <p className="text-sm text-gray-600 mt-1">
                              Tracking: <span className="font-mono font-semibold">{order.trackingNumber}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                    {order.timeline?.delivered && (
                      <div className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded-full flex items-center justify-center bg-green-500">
                          <FaCheckCircle className="w-2.5 h-2.5 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 flex items-center gap-2">
                            Delivered
                            <span className="text-xs font-normal text-gray-500">
                              {new Date(order.timeline.delivered).toLocaleString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </p>
                        </div>
                      </div>
                    )}
                    {order.estimatedDelivery && (
                      <div className="flex items-center gap-3 opacity-75">
                        <div className="w-4 h-4 rounded-full border-2 border-gray-300 bg-transparent"></div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-700 flex items-center gap-2">
                            <FaClock className="w-4 h-4" />
                            Estimated Delivery
                            <span className="text-xs font-normal text-gray-500">
                              {new Date(order.estimatedDelivery).toLocaleString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </span>
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex justify-end shadow-lg">
          <button
            onClick={onClose}
            className="px-6 py-3 text-white rounded-lg font-medium hover:opacity-90 transition-opacity shadow-md hover:shadow-lg"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default CustomerOrderDetailsModal
