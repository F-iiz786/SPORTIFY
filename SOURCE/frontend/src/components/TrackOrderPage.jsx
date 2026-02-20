import { useState, useEffect, useRef } from 'react'
import apiService from '../services/api'
import { FaArrowLeft } from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'

const TrackOrderPage = ({ onNavigateBack, onNavigateToSupport, onNavigateToWriteReview, onNavigateToProducts, orderId: propOrderId }) => {
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const mapRef = useRef(null)

  useEffect(() => {
    // Get orderId from prop, localStorage, or fetch latest order
    const loadOrder = async () => {
      let orderIdToFetch = propOrderId

      // If no orderId provided, try to get from localStorage or fetch latest order
      if (!orderIdToFetch) {
        const lastOrder = localStorage.getItem('lastOrder')
        if (lastOrder) {
          try {
            const parsedOrder = JSON.parse(lastOrder)
            orderIdToFetch = parsedOrder._id || parsedOrder.orderId
          } catch (e) {
            console.error('Failed to parse lastOrder:', e)
          }
        }
      }

      // If still no orderId, fetch latest order
      if (!orderIdToFetch) {
        try {
          const response = await apiService.getOrders()
          if (response.success && response.data?.orders && response.data.orders.length > 0) {
            orderIdToFetch = response.data.orders[0]._id || response.data.orders[0].orderId
          }
        } catch (err) {
          console.error('Failed to fetch latest order:', err)
        }
      }

      if (orderIdToFetch) {
        fetchOrderDetails(orderIdToFetch)
      } else {
        setError('No order found to track')
        setLoading(false)
      }
    }

    loadOrder()
  }, [propOrderId])

  // Initialize Map for delivery address - MUST be before any early returns
  // Uses OpenStreetMap (Leaflet) - no API key required, always works
  useEffect(() => {
    // Early return if conditions not met - but hook is still called
    if (!order || !order.shippingAddress) return
    
    const deliveryAddress = order.shippingAddress.streetAddress 
      ? `${order.shippingAddress.streetAddress}, ${order.shippingAddress.city}, ${order.shippingAddress.zipCode}`
      : null
    
    if (!deliveryAddress || deliveryAddress === 'N/A') return

    let mapInstance = null
    let isMounted = true

    // Cleanup function
    const cleanup = () => {
      isMounted = false
      if (mapInstance) {
        try {
          mapInstance.remove()
          mapInstance = null
        } catch (e) {
          console.error('Error removing map instance:', e)
        }
      }
    }

    // Use OpenStreetMap directly (no API key needed, always works)
    // If you want to use Google Maps, uncomment the Google Maps code in index.html
    // and add a valid API key
    const initMap = () => {
      // Check if component is still mounted and ref exists
      if (!isMounted || !mapRef.current) {
        console.log('Component unmounted or mapRef not available')
        return
      }

      if (!window.L) {
        console.error('Leaflet not available')
        if (mapRef.current) {
          mapRef.current.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Map unavailable - Please enable JavaScript</div>'
        }
        return
      }

      // Double check ref exists right before using it
      if (!mapRef.current) {
        console.error('Map container element not found')
        return
      }

      // Clear any existing content
      mapRef.current.innerHTML = ''

      // Use backend geocoding endpoint (proxies Nominatim to avoid CORS)
      apiService.geocodeAddress(deliveryAddress)
        .then(response => {
          // Check again if component is still mounted and ref exists
          if (!isMounted || !mapRef.current) {
            console.log('Component unmounted during geocoding')
            return
          }

          if (response.success && response.data) {
            const { lat, lon } = response.data
            
            try {
              // Final check before creating map
              if (!mapRef.current) {
                console.error('Map container element not found before map creation')
                return
              }

              // Check if container has dimensions
              const rect = mapRef.current.getBoundingClientRect()
              if (rect.width === 0 || rect.height === 0) {
                console.warn('Map container has no dimensions, waiting...')
                // Retry after a short delay
                setTimeout(() => {
                  if (isMounted && mapRef.current) {
                    try {
                      mapInstance = window.L.map(mapRef.current).setView([lat, lon], 15)
                      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                        attribution: '© OpenStreetMap contributors',
                        maxZoom: 19,
                      }).addTo(mapInstance)
                      window.L.marker([lat, lon])
                        .addTo(mapInstance)
                        .bindPopup('Delivery Location')
                        .openPopup()
                      console.log('✅ OpenStreetMap initialized successfully (retry)')
                    } catch (e) {
                      console.error('Error creating map on retry:', e)
                      if (mapRef.current) {
                        mapRef.current.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Map unavailable - Error initializing</div>'
                      }
                    }
                  }
                }, 100)
                return
              }

              mapInstance = window.L.map(mapRef.current).setView([lat, lon], 15)

              window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors',
                maxZoom: 19,
              }).addTo(mapInstance)

              window.L.marker([lat, lon])
                .addTo(mapInstance)
                .bindPopup('Delivery Location')
                .openPopup()
              
              console.log('✅ OpenStreetMap initialized successfully')
            } catch (leafletError) {
              console.error('Error creating Leaflet map:', leafletError)
              if (isMounted && mapRef.current) {
                mapRef.current.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Map unavailable - Error initializing</div>'
              }
            }
          } else {
            if (isMounted && mapRef.current) {
              mapRef.current.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Address not found</div>'
            }
          }
        })
        .catch(error => {
          console.error('Error geocoding address:', error)
          if (isMounted && mapRef.current) {
            mapRef.current.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Map unavailable - Network error</div>'
          }
        })
    }

    // Wait for DOM to be ready, then initialize map
    const initializeMapWhenReady = () => {
      // Check if ref exists and container is in the DOM
      if (!isMounted) return false
      
      if (!mapRef.current) {
        console.warn('Map ref not available yet')
        return false
      }
      
      // Check if element is actually in the DOM
      if (!document.body.contains(mapRef.current)) {
        console.warn('Map container not in DOM yet')
        return false
      }
      
      // Check if container has dimensions
      const rect = mapRef.current.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) {
        console.warn('Map container has no dimensions yet')
        return false
      }
      
      return true
    }

    // Try to initialize immediately if ready
    let timeoutId
    if (initializeMapWhenReady()) {
      timeoutId = setTimeout(initMap, 100)
    } else {
      // Retry after a delay
      timeoutId = setTimeout(() => {
        if (initializeMapWhenReady()) {
          initMap()
        } else {
          // Final retry after longer delay
          setTimeout(() => {
            if (initializeMapWhenReady()) {
              initMap()
            } else {
              console.error('Unable to initialize map: container not ready')
              if (mapRef.current) {
                mapRef.current.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Map unavailable - Container not ready</div>'
              }
            }
          }, 1000)
        }
      }, 300)
    }

    return () => {
      isMounted = false
      clearTimeout(timeoutId)
      if (mapInstance) {
        try {
          if (window.L && mapInstance.remove) {
            // Leaflet map cleanup
            mapInstance.remove()
          }
        } catch (e) {
          console.error('Error cleaning up map:', e)
        }
        mapInstance = null
      }
      // Clear map container content
      if (mapRef.current) {
        mapRef.current.innerHTML = ''
      }
    }
  }, [order])

  const fetchOrderDetails = async (orderId) => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiService.getOrder(orderId)
      if (response.success && response.data?.order) {
        let merged = response.data.order
        try {
          const lastOrderRaw = localStorage.getItem('lastOrder')
          if (lastOrderRaw) {
            const lastOrder = JSON.parse(lastOrderRaw)
            merged = { ...merged, shippingAddress: merged.shippingAddress || lastOrder.shippingAddress }
          }
        } catch {}
        let baseItems = (merged.items || []).map((it) => {
          const title = it.productTitle || it.name || it.product?.productTitle || 'Product'
          const image = it.imageUrl || it.image || (it.product?.productImages && (it.product.productImages[0]?.url || it.product.productImages[0]?.path))
          return { ...it, productTitle: title, imageUrl: image }
        })
        try {
          const sellerOrdersRaw = localStorage.getItem('seller_orders_formatted')
          if (sellerOrdersRaw) {
            const sellerOrders = JSON.parse(sellerOrdersRaw)
            const match = sellerOrders.find(so => (so._id || so.orderId) === (merged._id || merged.orderId))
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
                  imageUrl: it.imageUrl || m.imageUrl || m.image
                }
              })
            }
          }
        } catch {}
        const missing = new Set()
        baseItems.forEach(it => {
          if (!it.productTitle || it.productTitle === 'Product') {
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
          const enriched = baseItems.map(it => {
            const pid = it.productId?._id?.toString() || it.productId?.toString() || it.productId
            const p = pid ? map[pid] : null
            if (!p) return it
            const title = it.productTitle || p.productTitle
            const image = it.imageUrl || (p.productImages && (p.productImages[0]?.url || p.productImages[0]?.path))
            return { ...it, productTitle: title, imageUrl: image }
          })
          setOrder({ ...merged, items: enriched })
        } else {
          setOrder({ ...merged, items: baseItems })
        }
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading order details...</p>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">{error || 'No order found'}</p>
          <button
            onClick={onNavigateBack}
            className="text-white px-6 py-2 rounded-lg hover:opacity-90"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  // Build timeline from order data
  const buildTimeline = () => {
    const timeline = []
    const status = order.status || 'pending'
    const orderTimeline = order.timeline || {}

    // Order Placed
    if (orderTimeline.orderPlaced || order.createdAt) {
      timeline.push({
        status: 'Order Placed',
        date: new Date(orderTimeline.orderPlaced || order.createdAt).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }),
        completed: true,
      })
    }

    // Processing
    if (orderTimeline.processing) {
      timeline.push({
        status: 'Processing',
        date: new Date(orderTimeline.processing).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }),
        completed: status === 'processing' || status === 'shipped' || status === 'delivered',
      })
    } else if (status === 'processing' || status === 'shipped' || status === 'delivered') {
      timeline.push({
        status: 'Processing',
        date: 'In Progress',
        completed: true,
      })
    }

    // Shipped
    if (orderTimeline.shipped) {
      timeline.push({
        status: 'Shipped',
        date: new Date(orderTimeline.shipped).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }),
        completed: status === 'shipped' || status === 'delivered',
      })
    } else if (status === 'shipped' || status === 'delivered') {
      timeline.push({
        status: 'Shipped',
        date: 'Shipped',
        completed: true,
      })
    }

    // Out for Delivery (if shipped but not delivered)
    if (status === 'shipped' && !orderTimeline.delivered) {
      timeline.push({
        status: 'Out for Delivery',
        date: 'Expected',
        completed: false,
      })
    }

    // Delivered
    if (orderTimeline.delivered) {
      timeline.push({
        status: 'Delivered',
        date: new Date(orderTimeline.delivered).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }),
        completed: true,
      })
    } else if (order.estimatedDelivery) {
      timeline.push({
        status: 'Delivered',
        date: `Expected ${new Date(order.estimatedDelivery).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })}`,
        completed: false,
      })
    }

    return timeline
  }

  const timeline = buildTimeline()
  
  // Calculate time remaining if estimated delivery exists
  const getTimeRemaining = () => {
    if (!order.estimatedDelivery) return null
    const now = new Date()
    const estimated = new Date(order.estimatedDelivery)
    const diff = estimated - now
    
    if (diff <= 0) return 'Delivered'
    
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`
    }
    return `${minutes}m`
  }

  const orderDetails = {
    orderId: order.orderId ? `#${order.orderId}` : `#${order._id}`,
    estimatedDelivery: order.estimatedDelivery 
      ? new Date(order.estimatedDelivery).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })
      : 'TBD',
    timeRemaining: getTimeRemaining() || 'TBD',
  }

  const deliveryInfo = order?.shippingAddress ? {
    address: `${order.shippingAddress.streetAddress}, ${order.shippingAddress.city}, ${order.shippingAddress.zipCode}`,
    instructions: order.notes || 'No special instructions',
    contactNumber: order.shippingAddress.phoneNumber || order.customerId?.phoneNumber?.number || 'N/A',
  } : {
    address: 'N/A',
    instructions: 'No special instructions',
    contactNumber: 'N/A',
  }

  // If order is delivered, show completion screen
  if (order.status === 'delivered') {
    const deliveredDate = order.timeline?.delivered 
      ? new Date(order.timeline.delivered).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })
      : new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })

    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => {
                    if (window.history.length > 1) {
                      window.history.back()
                    } else {
                      onNavigateBack && onNavigateBack()
                    }
                  }}
                  className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                  style={{ color: 'rgb(34, 197, 94)' }}
                >
                  <FaArrowLeft className="h-6 w-6" />
                </button>
                <div 
                  onClick={onNavigateBack}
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

        <div className="container mx-auto px-4 py-12">
          {/* Success Card */}
          <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-8 text-center">
            {/* Success Icon */}
            <div className="mb-6">
              <div className="w-24 h-24 rounded-full flex items-center justify-center mx-auto" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                <svg
                  className="w-16 h-16"
                  style={{ color: 'rgb(34, 197, 94)' }}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
            </div>

            {/* Success Message */}
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Order Delivered Successfully!
            </h1>
            <p className="text-lg text-gray-600 mb-2">
              Your order {orderDetails.orderId} has been delivered
            </p>
            <p className="text-sm text-gray-500 mb-8">
              Delivered on {deliveredDate}
            </p>

            {/* Order Summary */}
            <div className="bg-gray-50 rounded-lg p-6 mb-8 text-left">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Order Summary</h2>
              <div className="space-y-3 mb-4">
                {order.items?.map((item, index) => (
                  <div key={index} className="flex items-center gap-4 pb-3 border-b border-gray-200 last:border-0">
                    {item.imageUrl && (
                      <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                        <img 
                          src={item.imageUrl} 
                          alt={item.productTitle}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none'
                            e.target.parentElement.classList.add('bg-gray-200')
                            e.target.parentElement.classList.add('flex')
                            e.target.parentElement.classList.add('items-center')
                            e.target.parentElement.classList.add('justify-center')
                          }}
                        />
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{item.productTitle}</p>
                      <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                    </div>
                    <p className="font-semibold text-gray-900">
                      ${(item.total || item.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-gray-300">
                <span className="text-lg font-semibold text-gray-900">Total</span>
                <span className="text-2xl font-bold" style={{ color: 'rgb(34, 197, 94)' }}>
                  ${order.total?.toFixed(2) || '0.00'}
                </span>
              </div>
            </div>

            {/* Delivery Address */}
            {deliveryInfo.address !== 'N/A' && (
              <div className="bg-gray-50 rounded-lg p-6 mb-8 text-left">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Delivery Address</h2>
                <p className="text-gray-700">{deliveryInfo.address}</p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => {
                  if (onNavigateToWriteReview && order.items && order.items.length > 0) {
                    // Navigate to write review for the first product
                    const firstItem = order.items[0]
                    const productId = firstItem.productId?._id || firstItem.productId || firstItem._id
                    if (productId) {
                      onNavigateToWriteReview(productId)
                    }
                  }
                }}
                className="text-white px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                  />
                </svg>
                Write a Review
              </button>
              <button
                onClick={onNavigateToSupport}
                className="bg-white border-2 px-6 py-3 rounded-lg font-medium hover:bg-green-50 transition-colors flex items-center justify-center gap-2"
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
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
                Contact Support
              </button>
              <button
                onClick={onNavigateToProducts || onNavigateBack}
                className="bg-white border-2 px-6 py-3 rounded-lg font-medium hover:bg-green-50 transition-colors"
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
                Continue Shopping
              </button>
            </div>

            {/* Thank You Message */}
            <div className="mt-8 pt-8 border-t border-gray-200">
              <p className="text-gray-600">
                Thank you for shopping with SPORTIFY! We hope you enjoy your purchase.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Regular tracking view for non-delivered orders
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Back Button and Logo */}
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else {
                    onNavigateBack && onNavigateBack()
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="h-6 w-6" />
              </button>
              <div 
                onClick={onNavigateBack}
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

            {/* Title - Centered */}
            <h2 className="text-xl font-bold text-gray-800 hidden md:block">
              Track Your Order
            </h2>
          </div>
          {/* Mobile Title */}
          <h2 className="text-xl font-bold text-gray-800 mt-4 md:hidden">
            Track Your Order
          </h2>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column */}
          <div className="space-y-6">
            {/* Order ID Card */}
            <div className="bg-gray-100 rounded-lg p-6">
              <div>
                <p className="text-sm text-gray-600 mb-1">Order ID</p>
                <p className="text-lg font-semibold text-gray-800">
                  {orderDetails.orderId}
                </p>
              </div>
            </div>

            {/* Map Section */}
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="relative h-96 bg-gray-200">
                {/* Google Maps Container */}
                <div 
                  ref={mapRef}
                  className="w-full h-full"
                  style={{ minHeight: '384px' }}
                >
                  {/* Loading placeholder - shown while map initializes */}
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-200">
                    <div className="text-center">
                      <svg
                        className="w-16 h-16 text-gray-400 mx-auto mb-4 animate-pulse"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      <p className="text-gray-500">Loading map...</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            {/* Order Timeline */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-6">
                Order Timeline
              </h3>
              <div className="relative">
                {timeline.map((step, index) => (
                  <div key={index} className="flex gap-4 mb-6 last:mb-0">
                    {/* Timeline Circle */}
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          step.completed
                            ? ''
                            : 'bg-white border-gray-300'
                        }`}
                        style={step.completed ? { backgroundColor: 'rgb(34, 197, 94)', borderColor: 'rgb(34, 197, 94)' } : {}}
                      >
                        {step.completed ? (
                          <svg
                            className="w-4 h-4 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        ) : (
                          <div className="w-2 h-2 bg-gray-400 rounded-full" />
                        )}
                      </div>
                      {index < timeline.length - 1 && (
                        <div
                          className={`w-0.5 h-16 ${
                            step.completed ? '' : 'bg-gray-300'
                          }`}
                          style={step.completed ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                        />
                      )}
                    </div>

                    {/* Timeline Content */}
                    <div className="flex-1 pb-6 last:pb-0">
                      <p
                        className={`font-semibold ${
                          step.completed ? 'text-gray-800' : 'text-gray-400'
                        }`}
                      >
                        {step.status}
                      </p>
                      <p
                        className={`text-sm ${
                          step.completed ? 'text-gray-600' : 'text-gray-400'
                        }`}
                      >
                        {step.date}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Summary */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-6">
                Order Summary
              </h3>
              <div className="space-y-4 mb-6 pb-6 border-b border-gray-200">
                {order.items?.map((item, index) => (
                  <div key={index} className="flex gap-4">
                    <div className={`w-20 h-20 rounded-lg flex-shrink-0 overflow-hidden ${
                      item.imageUrl ? '' : 'bg-gray-200 flex items-center justify-center'
                    }`}>
                      {item.imageUrl ? (
                        <img 
                          src={item.imageUrl} 
                          alt={item.productTitle}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none'
                            e.target.parentElement.classList.add('bg-gray-200')
                            e.target.parentElement.classList.add('flex')
                            e.target.parentElement.classList.add('items-center')
                            e.target.parentElement.classList.add('justify-center')
                          }}
                        />
                      ) : (
                        <span className="text-xs text-gray-400 text-center px-2">
                          {item.productTitle}
                        </span>
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-800 mb-2">
                        {item.productTitle}
                      </h4>
                      <p className="text-sm text-gray-600 mb-2">
                        Quantity: {item.quantity}
                      </p>
                      <p className="text-lg font-bold text-gray-900">
                        ${(item.total || item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery Address */}
              <div className="flex gap-3 mb-4">
                <svg
                  className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-1">
                    Delivery Address
                  </p>
                  <p className="text-sm text-gray-600">{deliveryInfo.address}</p>
                </div>
              </div>

              {/* Delivery Instructions */}
              <div className="flex gap-3 mb-4">
                <svg
                  className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-1">
                    Delivery Instructions
                  </p>
                  <p className="text-sm text-gray-600">
                    {deliveryInfo.instructions}
                  </p>
                </div>
              </div>

              {/* Contact Number */}
              <div className="flex gap-3 mb-6">
                <svg
                  className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  />
                </svg>
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-1">
                    Contact Number
                  </p>
                  <p className="text-sm text-gray-600">
                    {deliveryInfo.contactNumber}
                  </p>
                </div>
              </div>

              {/* Contact Support Button */}
              <button
                onClick={onNavigateToSupport}
                className="w-full text-white px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
                Contact Support
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

export default TrackOrderPage
