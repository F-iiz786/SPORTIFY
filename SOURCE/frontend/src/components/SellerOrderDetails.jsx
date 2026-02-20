import { useState, useEffect } from 'react'
import { ArrowLeft, Package, CheckCircle2, Clock, XCircle, MapPin, Phone, Mail, Truck, Calendar } from 'lucide-react'
import apiService from '../services/api'

const SellerOrderDetails = ({ order: propOrder, orderId, onBack, onLogoClick, onUpdateStatus }) => {
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [showSuccessMessage, setShowSuccessMessage] = useState(null)
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const normPhone = (p) => {
    if (!p) return ''
    if (typeof p === 'string') return p
    if (typeof p === 'object') {
      const cc = p.countryCode || ''
      const num = p.number || ''
      return [cc, num].filter(Boolean).join(' ').trim()
    }
    return String(p)
  }

  useEffect(() => {
    const idToFetch = orderId || propOrder?._id || propOrder?.orderId || propOrder?.id
    if (idToFetch) {
      fetchOrderDetails(idToFetch)
      return
    }
    if (propOrder && propOrder.items && Array.isArray(propOrder.items)) {
      formatOrder(propOrder)
      return
    }
    setError('No order data provided')
    setLoading(false)
  }, [propOrder, orderId])

  const fetchOrderDetails = async (id) => {
    setLoading(true)
    setError(null)
    try {
      // Check if id is a MongoDB ObjectId (24 hex characters) or a reference string like "SP000004"
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(String(id))
      
      if (!isObjectId) {
        // If it's a reference string, we need to find the order by orderId first
        console.log('⚠️ Received order reference string instead of ObjectId, searching by orderId:', id)
        // Try to get orders and find by orderId
        try {
          const ordersResponse = await apiService.getSellerOrders()
          if (ordersResponse.success && ordersResponse.data?.orders) {
            const foundOrder = ordersResponse.data.orders.find(order => 
              order.orderId === id || order.orderId === `#${id}` || order.orderId?.replace('#', '') === id
            )
            if (foundOrder && foundOrder._id) {
              // Now fetch using the actual ObjectId
              const response = await apiService.getOrder(foundOrder._id)
              if (response.success && response.data?.order) {
                formatOrder(response.data.order)
                return
              }
            }
          }
        } catch (searchErr) {
          console.error('Failed to search order by reference:', searchErr)
        }
        setError(`Invalid order ID format: ${id}. Please use a valid order ID.`)
        return
      }
      
      const response = await apiService.getOrder(id)
      if (response.success && response.data?.order) {
        formatOrder(response.data.order)
      } else {
        setError('Failed to load order details')
      }
    } catch (err) {
      console.error('Failed to fetch order details:', err)
      setError(err.message || 'Failed to load order details')
    } finally {
      setLoading(false)
    }
  }

  const formatOrder = async (orderData) => {
    // Format order data to match component expectations
    const currentSellerId = localStorage.getItem('sportify_user_id')
    
    if (!currentSellerId) {
      setError('Seller ID not found. Please log in again.')
      setLoading(false)
      return
    }
    
    // Filter items to only include items from this seller; fallback to order-level sellerId
    let sellerItems = []
    const orderSellerId = orderData.sellerId?._id?.toString() || orderData.sellerId?.toString() || orderData.sellerId
    if (orderData.items?.length && orderData.items.some(i => i.sellerId)) {
      sellerItems = orderData.items.filter(item => {
        let itemSellerId = null
        if (item.sellerId) {
          if (typeof item.sellerId === 'object' && item.sellerId._id) {
            itemSellerId = item.sellerId._id.toString()
          } else if (typeof item.sellerId === 'object' && item.sellerId.toString) {
            itemSellerId = item.sellerId.toString()
          } else if (typeof item.sellerId === 'string') {
            itemSellerId = item.sellerId
          }
        }
        return itemSellerId && itemSellerId === currentSellerId.toString()
      })
    } else {
      sellerItems = orderSellerId && orderSellerId.toString() === currentSellerId.toString() ? (orderData.items || []) : []
    }

    // Calculate total for seller's items only
    const sellerTotal = sellerItems.reduce((sum, item) => {
      return sum + (item.total || (item.price * item.quantity))
    }, 0)

    let formattedOrder = {
      id: orderData.orderId || orderData._id,
      _id: orderData._id, // Store original _id for API calls
      date: orderData.createdAt 
        ? new Date(orderData.createdAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })
        : 'N/A',
      status: orderData.status || 'pending',
      statusColor: getStatusColor(orderData.status),
      items: sellerItems.map(item => {
        const pid = item.productId?._id?.toString() || item.productId?.toString() || item.productId
        const title = item.productTitle || item.name || item.product?.productTitle || 'Product'
        const image = item.imageUrl || item.image || (item.product?.productImages && (item.product.productImages[0]?.url || item.product.productImages[0]?.path))
        return {
          productId: pid,
          name: title,
          quantity: item.quantity,
          price: item.price,
          imageUrl: image,
        }
      }),
      total: sellerTotal,
      subtotal: orderData.subtotal || sellerTotal,
      shipping: orderData.shipping || 0,
      customer: orderData.customerId?.fullName || 'Customer',
      email: orderData.customerId?.email || '',
      phone: normPhone(orderData.customerId?.phoneNumber),
      address: orderData.shippingAddress 
        ? `${orderData.shippingAddress.streetAddress}, ${orderData.shippingAddress.city}, ${orderData.shippingAddress.zipCode}${orderData.shippingAddress.country ? `, ${orderData.shippingAddress.country}` : ''}`
        : (orderData.deliveryAddress 
          ? `${orderData.deliveryAddress.streetAddress || orderData.deliveryAddress.address || ''}, ${orderData.deliveryAddress.city || ''}, ${orderData.deliveryAddress.zipCode || ''}${orderData.deliveryAddress.country ? `, ${orderData.deliveryAddress.country}` : ''}` 
          : ''),
      trackingNumber: orderData.trackingNumber || null,
      estimatedDelivery: orderData.estimatedDelivery 
        ? new Date(orderData.estimatedDelivery).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          })
        : null,
      timeline: orderData.timeline || {},
    }

    try {
      const sellerOrdersRaw = localStorage.getItem('seller_orders_formatted')
      if (sellerOrdersRaw) {
        const sellerOrders = JSON.parse(sellerOrdersRaw)
        const match = sellerOrders.find(so => (so._id || so.orderId) === (orderData._id || orderData.orderId))
        if (match && Array.isArray(match.items)) {
          const map = {}
          match.items.forEach(mi => {
            const pid = mi.productId?._id?.toString() || mi.productId?.toString() || mi.productId
            if (pid) map[pid] = mi
          })
          formattedOrder = {
            ...formattedOrder,
            items: formattedOrder.items.map(it => {
              const m = it.productId ? map[it.productId] : null
              if (!m) return it
              return {
                ...it,
                name: it.name || m.productTitle || m.name,
                imageUrl: it.imageUrl || m.imageUrl || m.image
              }
            })
          }
        }
      }
    } catch {}

    const missing = new Set()
    formattedOrder.items.forEach(it => {
      if (!it.name || it.name === 'Product') {
        if (it.productId) missing.add(it.productId)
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
      const productMap = {}
      results.forEach(entry => {
        if (!entry) return
        const [pid, product] = entry
        productMap[pid] = product
      })
      formattedOrder = {
        ...formattedOrder,
        items: formattedOrder.items.map(it => {
          const p = it.productId ? productMap[it.productId] : null
          if (!p) return it
          const title = it.name || p.productTitle
          const image = it.imageUrl || (p.productImages && (p.productImages[0]?.url || p.productImages[0]?.path))
          return { ...it, name: title, imageUrl: image }
        })
      }
    }

    try {
      const lastOrderRaw = localStorage.getItem('lastOrder')
      if (lastOrderRaw) {
        const lastOrder = JSON.parse(lastOrderRaw)
        const sameId = (lastOrder._id || lastOrder.orderId) === (orderData._id || orderData.orderId)
        if (sameId) {
          const fullName = lastOrder.shippingAddress?.fullName || lastOrder.customerId?.fullName
          const addr = lastOrder.shippingAddress
            ? `${lastOrder.shippingAddress.streetAddress}, ${lastOrder.shippingAddress.city}, ${lastOrder.shippingAddress.zipCode}${lastOrder.shippingAddress.country ? `, ${lastOrder.shippingAddress.country}` : ''}`
            : (lastOrder.deliveryAddress
              ? `${lastOrder.deliveryAddress.streetAddress || lastOrder.deliveryAddress.address || ''}, ${lastOrder.deliveryAddress.city || ''}, ${lastOrder.deliveryAddress.zipCode || ''}${lastOrder.deliveryAddress.country ? `, ${lastOrder.deliveryAddress.country}` : ''}`
              : '')
          formattedOrder = {
            ...formattedOrder,
            customer: formattedOrder.customer !== 'Customer' ? formattedOrder.customer : (fullName || 'Customer'),
            address: formattedOrder.address || addr,
            email: formattedOrder.email || lastOrder.customerId?.email || '',
            phone: formattedOrder.phone || normPhone(lastOrder.customerId?.phoneNumber),
          }
        }
      }
    } catch {}

    setOrder(formattedOrder)
    setLoading(false)
  }

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
        return 'bg-gray-100 text-gray-700'
      case 'shipped':
        return 'bg-blue-100 text-blue-700'
      case 'processing':
        return 'bg-yellow-100 text-yellow-700'
      case 'pending':
        return 'bg-orange-100 text-orange-700'
      case 'cancelled':
      case 'refunded':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const handleStatusUpdate = async (newStatus) => {
    if (newStatus === 'cancelled') {
      setShowCancelConfirm(true)
    } else {
      await updateOrderStatus(newStatus)
    }
  }

  const updateOrderStatus = async (newStatus) => {
    if (!order || !order._id) {
      setError('Order ID is missing')
      return
    }

    setUpdatingStatus(true)
    try {
      const response = await apiService.updateOrderStatus(order._id, newStatus)
      if (response.success) {
        // Update local order state
        const updatedOrder = {
          ...order,
          status: newStatus,
          statusColor: getStatusColor(newStatus),
        }
        setOrder(updatedOrder)
        
        // Show success message
        if (newStatus === 'delivered') {
          setShowSuccessMessage({ message: 'Order has been marked as delivered' })
        } else {
          setShowSuccessMessage({ message: `Order has been marked as ${newStatus}` })
        }
        
        // Hide success message after 3 seconds
        setTimeout(() => {
          setShowSuccessMessage(null)
        }, 3000)

        // Call parent callback if provided
        if (onUpdateStatus) {
          onUpdateStatus(order._id, newStatus, updatedOrder)
        }
      } else {
        setError(response.error || 'Failed to update order status')
      }
    } catch (err) {
      console.error('Failed to update order status:', err)
      setError(err.message || 'Failed to update order status')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const confirmCancel = async () => {
    await updateOrderStatus('cancelled')
    setShowCancelConfirm(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Loading order details...</p>
        </div>
      </div>
    )
  }

  if (error && !order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={onBack}
            className="mt-4 hover:underline"
            style={{ color: 'rgb(34, 197, 94)' }}
          >
            Back to Orders
          </button>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Order not found</p>
          <button
            onClick={onBack}
            className="mt-4 hover:underline"
            style={{ color: 'rgb(34, 197, 94)' }}
          >
            Back to Orders
          </button>
        </div>
      </div>
    )
  }

  const cancelCancel = () => {
    setShowCancelConfirm(false)
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'delivered':
        return <CheckCircle2 className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
      case 'shipped':
        return <Truck className="w-5 h-5" />
      case 'processing':
        return <Package className="w-5 h-5" />
      case 'pending':
        return <Clock className="w-5 h-5" />
      case 'cancelled':
        return <XCircle className="w-5 h-5" />
      default:
        return <Clock className="w-5 h-5" />
    }
  }

  const getStatusOptions = (currentStatus) => {
    switch (currentStatus) {
      case 'pending':
        return ['processing', 'cancelled']
      case 'processing':
        return ['shipped', 'cancelled']
      case 'shipped':
        return ['delivered']
      case 'delivered':
        return []
      case 'cancelled':
        return []
      default:
        return []
    }
  }

  const statusOptions = getStatusOptions(order.status)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onBack) {
                    onBack()
                  } else if (onLogoClick) {
                    onLogoClick()
                  }
                }}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back</span>
              </button>
              <button 
                onClick={onLogoClick}
                className="cursor-pointer hover:opacity-80 transition-opacity"
              >
                <h1 className="text-3xl font-bold" style={{ color: 'rgb(34, 197, 94)' }}>SPORTIFY</h1>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Order Header */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Order {order.id}</h1>
              <p className="text-gray-600">Placed on {order.date || 'N/A'}</p>
            </div>
            <div className="flex items-center gap-4">
              <span 
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${order.status === 'delivered' ? '' : order.statusColor}`}
                style={order.status === 'delivered' ? { backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' } : {}}
              >
                {getStatusIcon(order.status)}
                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Order Items & Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Items */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Items</h2>
              <div className="space-y-4">
                {order.items && order.items.length > 0 ? (
                  order.items.map((item, index) => (
                    <div key={index} className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg">
                      {item.imageUrl && (
                        <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                          <img 
                            src={item.imageUrl} 
                            alt={item.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.style.display = 'none'
                            }}
                          />
                        </div>
                      )}
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">{item.name}</h3>
                        <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">${item.price.toFixed(2)}</p>
                        <p className="text-sm text-gray-600">Total: ${(item.price * item.quantity).toFixed(2)}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-600 text-center py-4">No items found</p>
                )}
              </div>
              <div className="mt-6 pt-6 border-t border-gray-200">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold text-gray-900">Total</span>
                  <span className="text-xl font-bold" style={{ color: 'rgb(34, 197, 94)' }}>${(order.subtotal || order.total).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Shipping Information */}
            {(order.status === 'shipped' || order.status === 'delivered') && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Truck className="w-5 h-5" />
                  Shipping Information
                </h2>
                {order.trackingNumber && (
                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-1">Tracking Number</p>
                    <p className="font-mono font-medium text-gray-900">{order.trackingNumber}</p>
                  </div>
                )}
                {order.estimatedDelivery && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="w-4 h-4" />
                    <span className="text-sm">Estimated Delivery: {order.estimatedDelivery}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column - Customer & Actions */}
          <div className="space-y-6">
            {/* Customer Information */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Customer Information</h2>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Name</p>
                  <p className="font-medium text-gray-900">{order.customer}</p>
                </div>
                {order.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <p className="text-sm text-gray-900">{order.email}</p>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-gray-400" />
                  <p className="text-sm text-gray-900">{order.phone || 'N/A'}</p>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-gray-400 mt-1" />
                  <p className="text-sm text-gray-900">{order.address || 'N/A'}</p>
                </div>
              </div>
            </div>

            {/* Order Actions */}
            {statusOptions.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Update Status</h2>
                <div className="space-y-2">
                  {statusOptions.map((status) => (
                    <button
                      key={status}
                      onClick={() => handleStatusUpdate(status)}
                      disabled={updatingStatus}
                      className={`w-full px-4 py-2 rounded-lg font-medium transition-colors text-left ${
                        status === 'cancelled'
                          ? 'bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed'
                          : 'text-white disabled:opacity-50 disabled:cursor-not-allowed'
                      }`}
                      style={status !== 'cancelled' ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                      onMouseEnter={(e) => { if (status !== 'cancelled' && !e.currentTarget.disabled) e.currentTarget.style.backgroundColor = 'rgb(22, 163, 74)' }}
                      onMouseLeave={(e) => { if (status !== 'cancelled' && !e.currentTarget.disabled) e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)' }}
                    >
                      {updatingStatus ? 'Updating...' : (status === 'cancelled' ? 'Cancel Order' : `Mark as ${status.charAt(0).toUpperCase() + status.slice(1)}`)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Order Summary */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="text-gray-900">${(order.subtotal || order.total).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Shipping</span>
                  <span className="text-gray-900">$0.00</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-gray-200">
                  <span className="font-semibold text-gray-900">Total</span>
                  <span className="font-bold" style={{ color: 'rgb(34, 197, 94)' }}>${(order.subtotal || order.total).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Cancel Order Confirmation Modal */}
      {showCancelConfirm && (
        <>
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-50"
            onClick={cancelCancel}
          />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div 
              className="bg-white rounded-lg shadow-xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Cancel Order?</h2>
                <p className="text-gray-600 mb-6">
                  Are you sure you want to cancel order <strong>"{order.id}"</strong>? This action cannot be undone.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={confirmCancel}
                    className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-red-700 transition-colors"
                  >
                    Yes, Cancel Order
                  </button>
                  <button
                    onClick={cancelCancel}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                  >
                    No, Keep Order
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Success Message Toast */}
      {showSuccessMessage && (
        <div className="fixed bottom-4 right-4 text-white px-6 py-4 rounded-lg shadow-lg z-50 flex items-center gap-3" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
          <CheckCircle2 className="w-5 h-5" />
          <span>{showSuccessMessage.message}</span>
        </div>
      )}

      {/* Error Message Toast */}
      {error && order && (
        <div className="fixed bottom-4 right-4 bg-red-600 text-white px-6 py-4 rounded-lg shadow-lg z-50 flex items-center gap-3">
          <XCircle className="w-5 h-5" />
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="ml-2 text-white hover:text-gray-200"
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}

export default SellerOrderDetails
