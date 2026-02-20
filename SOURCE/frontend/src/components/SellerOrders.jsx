import { useState, useEffect } from 'react'
import { Package, CheckCircle2, Clock, XCircle, Star, Eye, XCircle as XIcon, Download, Trash2, ArrowLeft } from 'lucide-react'
import appLogo from '../../assets/app-logo.png'
import apiService from '../services/api'

const SellerOrders = ({ onBack, onLogoClick, onViewOrderDetails }) => {
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reviews, setReviews] = useState([])
  const [selectedProductReviews, setSelectedProductReviews] = useState(null)
  const [updatingStatus, setUpdatingStatus] = useState({})
  const [deletingOrder, setDeletingOrder] = useState(null)

  useEffect(() => {
    fetchOrders()
    fetchReviews()
  }, [])

  const fetchReviews = async () => {
    try {
      const response = await apiService.getSellerReviews({ limit: 100 })
      if (response.success && response.data?.reviews) {
        setReviews(response.data.reviews)
      }
    } catch (error) {
      console.error('Failed to fetch reviews:', error)
    }
  }

  const getReviewsForProduct = (productId) => {
    if (!productId) return []
    return reviews.filter(review => {
      const reviewProductId = review.productId?._id?.toString() || review.productId?.toString() || review.productId
      const itemProductId = productId.toString()
      return reviewProductId === itemProductId
    })
  }

  const renderStars = (rating) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-3 h-3 ${
              star <= rating
                ? 'text-yellow-400 fill-current'
                : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    )
  }

  const fetchOrders = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiService.getSellerOrders()
      if (response.success && response.data?.orders) {
        const currentSellerId = localStorage.getItem('sportify_user_id')
        
        // Format orders - backend already filters by seller, but we need to calculate totals for seller's items only
        let formattedOrders = response.data.orders.map(order => {
          const orderSellerId = order.sellerId?._id?.toString() || order.sellerId?.toString() || order.sellerId
          let sellerItems = []
          // Prefer item-level sellerId if present; otherwise, fall back to order-level sellerId
          if (order.items?.length && order.items.some(i => i.sellerId)) {
            sellerItems = order.items.filter(item => {
              const itemSellerId = item.sellerId?._id?.toString() || item.sellerId?.toString() || item.sellerId
              return itemSellerId === currentSellerId
            })
          } else {
            sellerItems = orderSellerId === currentSellerId ? (order.items || []) : []
          }
          const sellerTotal = sellerItems.reduce((sum, item) => {
            return sum + (item.total || (item.price * item.quantity))
          }, 0)
          return {
            ...order,
            items: sellerItems,
            total: sellerTotal,
            customer: order.customerId?.fullName || 'Customer',
            customerEmail: order.customerId?.email || '',
            date: new Date(order.createdAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            }),
            statusColor: getStatusColor(order.status),
            orderData: order,
          }
        }).filter(order => order.items.length > 0)
        
        const ids = new Set()
        formattedOrders.forEach(o => {
          o.items.forEach(it => {
            const pid = it.productId?._id?.toString() || it.productId?.toString() || it.productId
            if (pid) ids.add(pid)
          })
        })
        const fetches = Array.from(ids).map(async (pid) => {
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
        formattedOrders = formattedOrders.map(o => ({
          ...o,
          items: o.items.map(it => {
            const pid = it.productId?._id?.toString() || it.productId?.toString() || it.productId
            const p = pid ? productMap[pid] : null
            const title = it.productTitle || it.name || p?.productTitle || 'Product'
            const image = it.imageUrl || it.image || (p?.productImages && (p.productImages[0]?.url || p.productImages[0]?.path))
            return { ...it, productTitle: title, imageUrl: image }
          })
        }))
        
        localStorage.setItem('seller_orders_formatted', JSON.stringify(formattedOrders))
        setOrders(formattedOrders)
      } else {
        setOrders([])
      }
    } catch (err) {
      console.error('Failed to fetch orders:', err)
      setError(err.message || 'Failed to load orders')
      setOrders([])
    } finally {
      setLoading(false)
    }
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

  const getStatusIcon = (status) => {
    switch (status) {
      case 'delivered':
        return <CheckCircle2 className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
      case 'shipped':
        return <Package className="w-4 h-4" />
      case 'processing':
        return <Clock className="w-4 h-4" />
      case 'pending':
        return <Clock className="w-4 h-4" />
      case 'cancelled':
        return <XCircle className="w-4 h-4" />
      default:
        return <Clock className="w-4 h-4" />
    }
  }

  const filteredOrders = selectedStatus === 'all' 
    ? orders 
    : orders.filter(order => order.status?.toLowerCase() === selectedStatus)

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingStatus(prev => ({ ...prev, [orderId]: true }))
    try {
      const response = await apiService.updateOrderStatus(orderId, newStatus)
      if (response.success) {
        // Refresh orders list
        await fetchOrders()
        setError(null)
      } else {
        setError(response.error || 'Failed to update order status')
      }
    } catch (err) {
      console.error('Failed to update order status:', err)
      setError(err.message || 'Failed to update order status')
    } finally {
      setUpdatingStatus(prev => ({ ...prev, [orderId]: false }))
    }
  }

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to delete this order? This action cannot be undone.')) {
      return
    }

    setDeletingOrder(orderId)
    try {
      const response = await apiService.deleteOrder(orderId)
      if (response.success) {
        // Refresh orders list
        await fetchOrders()
        setError(null)
      } else {
        setError(response.error || 'Failed to delete order')
      }
    } catch (err) {
      console.error('Failed to delete order:', err)
      setError(err.response?.data?.error || err.message || 'Failed to delete order')
    } finally {
      setDeletingOrder(null)
    }
  }

  const getNextStatus = (currentStatus) => {
    const status = currentStatus?.toLowerCase() || 'pending'
    const statusFlow = ['pending', 'processing', 'shipped', 'delivered']
    
    // Map 'paid' to 'pending' since paid orders should start from pending
    let normalizedStatus = status
    if (status === 'paid') {
      normalizedStatus = 'pending'
    }
    
    const currentIndex = statusFlow.indexOf(normalizedStatus)
    
    if (currentIndex === -1 || currentIndex === statusFlow.length - 1) return null
    // Return the next status in the flow
    return statusFlow[currentIndex + 1]
  }

  const exportToCSV = () => {
    // Prepare CSV data
    const csvHeaders = ['Order ID', 'Customer', 'Customer Email', 'Date', 'Items', 'Total', 'Status']
    
    const csvRows = filteredOrders.map(order => {
      const items = order.items.map(item => `${item.productTitle || item.name || 'Product'} (x${item.quantity})`).join('; ')
      
      return [
        order.orderId || order._id || '',
        order.customer || '',
        order.customerEmail || '',
        order.date || '',
        items,
        `$${order.total.toFixed(2)}`,
        order.status || 'pending'
      ]
    })
    
    // Combine headers and rows
    const csvContent = [
      csvHeaders.join(','),
      ...csvRows.map(row => row.map(cell => {
        // Escape commas and quotes in cell values
        const cellStr = String(cell || '')
        if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
          return `"${cellStr.replace(/"/g, '""')}"`
        }
        return cellStr
      }).join(','))
    ].join('\n')
    
    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    
    link.setAttribute('href', url)
    link.setAttribute('download', `orders_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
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

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Orders Overview</h1>
            <p className="text-gray-600">Manage and track all your orders</p>
          </div>
          <button
            onClick={exportToCSV}
            disabled={filteredOrders.length === 0}
            className="flex items-center gap-2 px-4 py-2 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
            onMouseEnter={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.backgroundColor = 'rgb(22, 163, 74)' }}
            onMouseLeave={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)' }}
          >
            <Download className="w-5 h-5" />
            Export CSV
          </button>
        </div>

        {/* Status Filter */}
        <div className="mb-6 flex flex-wrap gap-2">
          {['all', 'processing', 'shipped', 'delivered'].map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedStatus === status
                  ? 'text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
              }`}
              style={selectedStatus === status ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Orders Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {loading ? (
            <div className="p-8 text-center">
              <p className="text-gray-600">Loading orders...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-gray-600">No orders found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Items</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Update Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Delete</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredOrders.map((order) => (
                    <tr key={order._id || order.orderId} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-gray-900">
                          {order.orderId ? `#${order.orderId}` : `#${order._id}`}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900">{order.customer}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-600">{order.date}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 space-y-2">
                          {order.items.map((item, idx) => {
                            const productId = item.productId?._id?.toString() || item.productId?.toString() || item.productId
                            const itemReviews = getReviewsForProduct(productId)
                            return (
                              <div key={idx} className="mb-2 pb-2 border-b border-gray-100 last:border-0">
                                <div className="flex items-center justify-between mb-1">
                                  <span>{item.productTitle || item.name} (x{item.quantity})</span>
                                  {itemReviews.length > 0 && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setSelectedProductReviews({
                                          productTitle: item.productTitle || item.name,
                                          productId,
                                          reviews: itemReviews,
                                        })
                                      }}
                                      className="flex items-center gap-1 text-xs hover:underline"
                                      style={{ color: 'rgb(34, 197, 94)' }}
                                    >
                                      <Eye className="w-3 h-3" />
                                      {itemReviews.length} review{itemReviews.length !== 1 ? 's' : ''}
                                    </button>
                                  )}
                                </div>
                                {itemReviews.length > 0 && (
                                  <div className="mt-1 space-y-1">
                                    {itemReviews.slice(0, 1).map((review) => (
                                      <div key={review._id} className="bg-gray-50 rounded p-2 text-xs">
                                        <div className="flex items-center gap-2 mb-1">
                                          {renderStars(review.rating)}
                                          <span className="text-gray-600">{review.customer?.name || 'Customer'}</span>
                                        </div>
                                        <p className="text-gray-700 line-clamp-1">{review.comment}</p>
                                      </div>
                                    ))}
                                    {itemReviews.length > 1 && (
                                      <p className="text-xs text-gray-500">+{itemReviews.length - 1} more review{itemReviews.length - 1 !== 1 ? 's' : ''}</p>
                                    )}
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-gray-900">${order.total.toFixed(2)}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span 
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${order.status?.toLowerCase() === 'delivered' ? '' : order.statusColor}`}
                          style={order.status?.toLowerCase() === 'delivered' ? { backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' } : {}}
                        >
                          {getStatusIcon(order.status)}
                          {order.status ? order.status.charAt(0).toUpperCase() + order.status.slice(1) : 'Pending'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {(() => {
                          const nextStatus = getNextStatus(order.status)
                          if (!nextStatus) {
                            return <span className="text-xs text-gray-500">Completed</span>
                          }
                          return (
                            <button
                              onClick={() => handleStatusChange(order._id || order.orderId, nextStatus)}
                              disabled={updatingStatus[order._id || order.orderId]}
                              className="px-3 py-1.5 text-xs font-medium rounded-lg transition-colors text-white disabled:opacity-50 disabled:cursor-not-allowed"
                              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                              onMouseEnter={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.backgroundColor = 'rgb(22, 163, 74)' }}
                              onMouseLeave={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)' }}
                            >
                              {updatingStatus[order._id || order.orderId] ? 'Updating...' : `Mark as ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}`}
                            </button>
                          )
                        })()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => onViewOrderDetails?.(order.orderData || order)}
                          className="text-sm font-medium hover:underline"
                          style={{ color: 'rgb(34, 197, 94)' }}
                        >
                          View Details
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleDeleteOrder(order._id || order.orderId)}
                          disabled={order.status?.toLowerCase() !== 'delivered' || deletingOrder === (order._id || order.orderId)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                            order.status?.toLowerCase() === 'delivered'
                              ? 'bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-50 disabled:cursor-not-allowed'
                              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          }`}
                          title={order.status?.toLowerCase() !== 'delivered' ? 'Only delivered orders can be deleted' : 'Delete order'}
                        >
                          <Trash2 className="w-4 h-4" />
                          {deletingOrder === (order._id || order.orderId) ? 'Deleting...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="text-sm text-gray-600 mb-1">Total Orders</div>
            <div className="text-2xl font-bold text-gray-900">{orders.length}</div>
          </div>
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="text-sm text-gray-600 mb-1">Delivered</div>
            <div className="text-2xl font-bold" style={{ color: 'rgb(34, 197, 94)' }}>
              {orders.filter(o => o.status?.toLowerCase() === 'delivered').length}
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="text-sm text-gray-600 mb-1">Total Revenue</div>
            <div className="text-2xl font-bold" style={{ color: 'rgb(34, 197, 94)' }}>
              ${orders
                .filter(o => o.status !== 'cancelled' && o.status !== 'refunded')
                .reduce((sum, o) => sum + o.total, 0)
                .toFixed(2)}
            </div>
          </div>
        </div>
      </main>

      {/* Reviews Modal */}
      {selectedProductReviews && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedProductReviews(null)}>
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-200 sticky top-0 bg-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Customer Reviews</h2>
                  <p className="text-sm text-gray-600 mt-1">{selectedProductReviews.productTitle}</p>
                </div>
                <button
                  onClick={() => setSelectedProductReviews(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XIcon className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              {selectedProductReviews.reviews.length === 0 ? (
                <p className="text-center text-gray-500 py-8">No reviews yet for this product</p>
              ) : (
                selectedProductReviews.reviews.map((review) => (
                  <div key={review._id} className="border-b border-gray-200 pb-4 last:border-0">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-sportify-green rounded-full flex items-center justify-center text-white font-semibold">
                          {review.customer?.name?.charAt(0)?.toUpperCase() || 'C'}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{review.customer?.name || 'Customer'}</p>
                          <p className="text-sm text-gray-500">{review.customer?.email || ''}</p>
                        </div>
                        {review.verifiedPurchase && (
                          <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium">
                            Verified Purchase
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        {renderStars(review.rating)}
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(review.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                    </div>
                    <p className="text-gray-700 mb-3">{review.comment}</p>
                    {review.images && review.images.length > 0 && (
                      <div className="flex gap-2">
                        {review.images.map((img, idx) => (
                          <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden border border-gray-200">
                            <img
                              src={img.url || img.path}
                              alt={`Review image ${idx + 1}`}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src = 'https://via.placeholder.com/80?text=Image'
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SellerOrders
