import { useState, useEffect, useRef } from 'react'
import { FaShoppingCart, FaBell, FaUser, FaSignOutAlt, FaComment, FaArrowLeft } from 'react-icons/fa'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import apiService from '../services/api'
import appLogo from '../../assets/app-logo.png'
import NotificationPanel from './NotificationPanel'
import MessageInbox from './MessageInbox'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

// Get API base URL from apiService
const getApiBaseUrl = () => {
  return apiService.defaults?.baseURL || 'http://localhost:3000'
}

const OrderConfirmationPage = ({ onNavigateToHome, onNavigateToTrackOrder, onNavigateToProducts, onNavigateToCart, onNavigateToAccountSettings, onLogout, orderData: propOrderData, notificationCount = 0, notifications = [], onNotificationClick, onMarkAllNotificationsAsRead }) => {
  const { user } = useAuth()
  const { getCartCount } = useCart()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const profileDropdownRef = useRef(null)
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)
  const [showMessageInbox, setShowMessageInbox] = useState(false)
  const [conversations, setConversations] = useState([])
  const [conversationsLoading, setConversationsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    // Get order data from prop, localStorage, or fetch by ID
    const loadOrder = async () => {
      if (propOrderData) {
        setOrder(propOrderData)
        setLoading(false)
        return
      }

      // Try to get from localStorage
      const lastOrder = localStorage.getItem('lastOrder')
      if (lastOrder) {
        try {
          const parsedOrder = JSON.parse(lastOrder)
          setOrder(parsedOrder)
          setLoading(false)
          return
        } catch (e) {
          console.error('Failed to parse lastOrder from localStorage:', e)
        }
      }

      // If no order data, redirect to home
      setLoading(false)
    }

    loadOrder()
  }, [propOrderData])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false)
      }
    }

    if (showProfileDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showProfileDropdown])

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-gray-600">Loading order details...</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">No order found</p>
          <button
            onClick={onNavigateToHome}
            className="text-white px-6 py-2 rounded-lg hover:opacity-90"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            Go to Home
          </button>
        </div>
      </div>
    )
  }

  // Format order data
  const shippingAddress = order.shippingAddress || {
    fullName: 'N/A',
    streetAddress: 'N/A',
    city: 'N/A',
    zipCode: 'N/A',
    country: 'N/A',
    phoneNumber: 'N/A'
  }
  const orderDetails = {
    orderId: order.orderId ? `#${order.orderId}` : `#${order._id}`,
    orderDate: new Date(order.createdAt || order.timeline?.orderPlaced || Date.now()).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    paymentMethod: formatPaymentMethod(order.paymentMethod, order.paymentDetails),
    shippingAddress: shippingAddress,
  }

  const orderItems = (order.items || []).map((it) => {
    const title = it.productTitle || it.name || it.product?.productTitle || 'Product'
    const image = it.imageUrl || it.image || (it.product?.productImages && (it.product.productImages[0]?.url || it.product.productImages[0]?.path))
    return { ...it, productTitle: title, imageUrl: image }
  })

  // Build timeline from order status
  const timeline = buildTimeline(order)

  const subtotal = order.subtotal || 0
  const shipping = order.shipping || 0
  const total = order.total || 0

  const handleDownloadInvoice = async () => {
    try {
      const container = document.querySelector('.container')
      if (!container) {
        alert('Unable to generate invoice. Please try again.')
        return
      }
      const canvas = await html2canvas(container, { scale: 2, useCORS: true })
      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const imgWidth = pageWidth
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      let heightLeft = imgHeight
      let position = 0
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST')
      heightLeft -= pageHeight
      while (heightLeft > 0) {
        position = heightLeft - imgHeight
        pdf.addPage()
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST')
        heightLeft -= pageHeight
      }
      const name = `invoice-${order.orderId || order._id}.pdf`
      pdf.save(name)
    } catch (error) {
      alert('Failed to generate invoice. Please try again.')
    }
  }

  function formatPaymentMethod(method, details) {
    if (!method) return 'N/A'
    
    switch (method.toLowerCase()) {
      case 'card':
        if (details?.cardNumber) {
          const last4 = details.cardNumber.slice(-4)
          const cardType = details.cardType || 'Card'
          return `${cardType} ending in ${last4}`
        }
        return 'Credit/Debit Card'
      case 'paypal':
        if (details?.paypalEmail) {
          return `PayPal (${details.paypalEmail})`
        }
        return 'PayPal'
      case 'jazzcash':
        return details?.jazzcashNumber ? `JazzCash (${details.jazzcashNumber})` : 'JazzCash'
      case 'easypaisa':
        return details?.easypaisaNumber ? `EasyPaisa (${details.easypaisaNumber})` : 'EasyPaisa'
      default:
        return method.charAt(0).toUpperCase() + method.slice(1)
    }
  }

  function buildTimeline(orderData) {
    const status = orderData.status || 'pending'
    const timeline = orderData.timeline || {}
    
    const steps = [
      {
        status: 'Order Placed',
        date: timeline.orderPlaced 
          ? new Date(timeline.orderPlaced).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
          : new Date(orderData.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
        completed: true,
      },
      {
        status: 'Processing',
        date: timeline.processing 
          ? new Date(timeline.processing).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
          : (status === 'processing' || status === 'shipped' || status === 'delivered' ? 'In Progress' : 'Pending'),
        completed: status === 'processing' || status === 'shipped' || status === 'delivered',
      },
      {
        status: 'Shipped',
        date: timeline.shipped
          ? new Date(timeline.shipped).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
          : (status === 'shipped' || status === 'delivered' ? 'Expected' : 'Pending'),
        completed: status === 'shipped' || status === 'delivered',
      },
      {
        status: 'Delivered',
        date: timeline.delivered
          ? new Date(timeline.delivered).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
          : (orderData.estimatedDelivery 
              ? new Date(orderData.estimatedDelivery).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
              : 'Expected'),
        completed: status === 'delivered',
      },
    ]

    return steps
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 bg-white border-b border-gray-200 z-50">
        <div className="container mx-auto px-4 py-2">
          <div className="flex items-center justify-between">
            {/* Back + Logo */}
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateToHome) {
                    onNavigateToHome()
                  } else if (onNavigateToProducts) {
                    onNavigateToProducts()
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="h-6 w-6" />
              </button>
              <div 
                onClick={onNavigateToHome || (() => onNavigateToProducts && onNavigateToProducts())}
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

            {/* Search Bar */}
            <div className="flex-1 mx-8 max-w-2xl">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && searchQuery.trim()) {
                      if (onNavigateToProducts) {
                        onNavigateToProducts(null, searchQuery.trim())
                      }
                    }
                  }}
                  placeholder="Search products, categories, or brands"
                  className="w-full px-4 py-2 pl-10 pr-10 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
                  style={{
                    borderColor: 'rgb(34, 197, 94)',
                    '--focus-ring-color': 'rgb(34, 197, 94)'
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = 'none'
                    e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                  }}
                />
                <svg
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                {searchQuery.trim() && (
                  <button
                    onClick={() => {
                      if (onNavigateToProducts) {
                        onNavigateToProducts(null, searchQuery.trim())
                      }
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-80 transition-colors"
                    style={{ color: 'rgb(34, 197, 94)' }}
                    aria-label="Search"
                  >
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            {/* Right Icons */}
            <div className="flex items-center gap-4">
              {/* Shopping Cart */}
              <div className="relative cursor-pointer" onClick={onNavigateToCart}>
                <FaShoppingCart 
                  className="h-7 w-7 hover:opacity-80 transition-opacity"
                  style={{ color: 'rgb(34, 197, 94)' }}
                />
                {getCartCount() > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {getCartCount()}
                  </span>
                )}
              </div>

              {/* Messages */}
              <div className="relative">
                <FaComment 
                  onClick={() => {
                    setShowMessageInbox(true)
                    if (showNotificationPanel) setShowNotificationPanel(false)
                  }}
                  className="h-7 w-7 cursor-pointer hover:opacity-80 transition-opacity"
                  style={{ color: 'rgb(34, 197, 94)' }}
                />
                {(() => {
                  const totalUnreadMessages = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0)
                  return totalUnreadMessages > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-lg animate-pulse">
                      {totalUnreadMessages > 99 ? '99+' : totalUnreadMessages}
                    </span>
                  )
                })()}
              </div>

              {/* Notifications */}
              <div className="relative">
                <div 
                  className="cursor-pointer"
                  onClick={() => {
                    setShowNotificationPanel(!showNotificationPanel)
                    if (showMessageInbox) setShowMessageInbox(false)
                  }}
                >
                  <FaBell 
                    className="h-7 w-7 hover:opacity-80 transition-opacity"
                    style={{ color: 'rgb(34, 197, 94)' }}
                  />
                  {(() => {
                    const unreadNotifications = notifications.filter(n => !n.read)
                    const orderNotifications = unreadNotifications.filter(n => 
                      n.type === 'order-placed' || 
                      n.type === 'order-updated' || 
                      n.type === 'order-shipped' || 
                      n.type === 'order-delivered' || 
                      n.type === 'order-cancelled'
                    )
                    const totalUnread = notificationCount > 0 ? notificationCount : unreadNotifications.length
                    return totalUnread > 0 && (
                      <span className={`absolute -top-2 -right-2 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-lg ${
                        orderNotifications.length > 0 ? 'bg-orange-500 animate-pulse' : 'bg-red-500'
                      }`}>
                        {totalUnread > 99 ? '99+' : totalUnread}
                      </span>
                    )
                  })()}
                </div>
                <NotificationPanel
                  isOpen={showNotificationPanel}
                  onClose={() => setShowNotificationPanel(false)}
                  notifications={notifications}
                  onNotificationClick={onNotificationClick}
                  onMarkAllAsRead={onMarkAllNotificationsAsRead}
                />
              </div>

              {/* Profile with Dropdown */}
              <div className="relative" ref={profileDropdownRef}>
                <div className="cursor-pointer" onClick={() => setShowProfileDropdown(!showProfileDropdown)}>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                    <FaUser 
                      className="h-7 w-7"
                      style={{ color: 'rgb(34, 197, 94)' }}
                    />
                  </div>
                </div>

                {/* Dropdown Menu */}
                {showProfileDropdown && (
                  <div className="absolute top-12 right-0 bg-white border border-gray-200 rounded-lg shadow-lg py-2 min-w-[160px] z-50">
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false)
                        if (onNavigateToAccountSettings) {
                          onNavigateToAccountSettings()
                        }
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                    >
                      <FaUser className="w-4 h-4" />
                      Profile
                    </button>
                    {onLogout && (
                      <button
                        onClick={() => {
                          setShowProfileDropdown(false)
                          if (onLogout) {
                            onLogout()
                          }
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                      >
                        <FaSignOutAlt className="w-4 h-4" />
                        Logout
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Order Confirmation Banner */}
      <div className="border-b" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', borderColor: 'rgba(34, 197, 94, 0.2)' }}>
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
              <svg
                className="w-10 h-10 text-white"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-800 mb-2">
                Order Placed Successfully!
              </h2>
              <p className="text-gray-600">
                Thank you for shopping with Sportify
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Left Column - Order Details */}
          <div>
            <h3 className="text-xl font-bold text-gray-800 mb-6">Order Details</h3>
            <div className="space-y-4 bg-gray-50 rounded-lg p-6">
              <div>
                <span className="text-sm font-semibold text-gray-700">Order ID:</span>
                <span className="ml-2 text-gray-800">{orderDetails.orderId}</span>
              </div>
              <div>
                <span className="text-sm font-semibold text-gray-700">Order Date:</span>
                <span className="ml-2 text-gray-800">{orderDetails.orderDate}</span>
              </div>
              <div>
                <span className="text-sm font-semibold text-gray-700">Payment Method:</span>
                <span className="ml-2 text-gray-800">
                  {orderDetails.paymentMethod}
                </span>
              </div>
              <div>
                <span className="text-sm font-semibold text-gray-700">
                  Shipping Address:
                </span>
                <div className="mt-2 text-gray-800">
                  <p>{orderDetails.shippingAddress.fullName}</p>
                  <p>{orderDetails.shippingAddress.streetAddress}</p>
                  <p>{orderDetails.shippingAddress.city}, {orderDetails.shippingAddress.zipCode}</p>
                  <p>{orderDetails.shippingAddress.country}</p>
                  {orderDetails.shippingAddress.phoneNumber && (
                    <p>{orderDetails.shippingAddress.phoneNumber}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Delivery Timeline */}
          <div>
            <h3 className="text-xl font-bold text-gray-800 mb-6">Delivery Timeline</h3>
            <div className="relative">
              {timeline.map((step, index) => (
                <div key={index} className="flex gap-4 mb-6">
                  {/* Timeline Line */}
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        step.completed
                          ? ''
                          : 'bg-white border-gray-300'
                      }`}
                      style={step.completed ? { backgroundColor: 'rgb(34, 197, 94)', borderColor: 'rgb(34, 197, 94)' } : {}}
                    >
                      {step.completed && (
                        <svg
                          className="w-3 h-3 text-white"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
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
                  <div className="flex-1 pb-6">
                    <p className="font-semibold text-gray-800">{step.status}</p>
                    <p className="text-sm text-gray-600">{step.date}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="bg-gray-50 rounded-lg p-6 mb-8">
          <h3 className="text-xl font-bold text-gray-800 mb-6">Order Summary</h3>
          <div className="space-y-4 mb-6">
            {orderItems.map((item, index) => (
              <div key={item.productId || item._id || index} className="flex gap-4">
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
                        const span = document.createElement('span')
                        span.className = 'text-xs text-gray-400'
                        span.textContent = item.productTitle
                        e.target.parentElement.appendChild(span)
                      }}
                    />
                  ) : (
                    <span className="text-xs text-gray-400 text-center px-2">{item.productTitle}</span>
                  )}
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-800">{item.productTitle}</h4>
                  <p className="text-sm text-gray-600">
                    Quantity: {item.quantity}
                  </p>
                  <p className="text-lg font-bold text-gray-900">
                    ${(item.total || (item.price * item.quantity)).toFixed(2)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Cost Breakdown */}
          <div className="border-t border-gray-300 pt-4 space-y-3">
            <div className="flex justify-between text-gray-700">
              <span>Subtotal</span>
              <span className="font-semibold">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-700">
              <span>Shipping</span>
              <span className="font-semibold">${shipping.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xl font-bold text-gray-900 pt-2 border-t border-gray-300">
              <span>Total</span>
              <span>${(order.subtotal || total).toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <button
            onClick={onNavigateToTrackOrder}
            className="flex-1 text-white py-3 px-6 rounded-lg font-medium hover:opacity-90 transition-opacity"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            Track Order
          </button>
          <button
            onClick={handleDownloadInvoice}
            className="flex-1 bg-white border-2 border-gray-300 text-gray-700 py-3 px-6 rounded-lg font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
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
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
            Download Invoice
          </button>
          <button
            onClick={onNavigateToProducts || onNavigateToHome}
            className="flex-1 transition-colors"
            style={{ color: 'rgb(34, 197, 94)' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.8'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1'
            }}
          >
            Continue Shopping
          </button>
        </div>

        {/* Help and Reorder Links */}
        <div className="flex items-center justify-between text-sm">
          <a
            href="#"
            className="text-gray-600 transition-colors flex items-center gap-2"
            style={{ '--hover-color': 'rgb(34, 197, 94)' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = 'rgb(34, 197, 94)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#4b5563'
            }}
          >
            <svg
              className="w-4 h-4"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z"
                clipRule="evenodd"
              />
            </svg>
            Need help? Contact Support
          </a>
          <a
            href="#"
            className="hover:underline font-medium"
            style={{ color: 'rgb(34, 197, 94)' }}
          >
            Order Again
          </a>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-800 text-white mt-12">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* About SPORTIFY */}
            <div>
              <div style={{ margin: 0, padding: 0, lineHeight: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img 
                  src={appLogo} 
                  alt="SPORTIFY Logo" 
                  className="object-contain"
                  style={{ 
                    height: '180px',
                    maxHeight: '190px',
                    maxWidth: '180px',
                    width: 'auto',
                    display: 'block',
                    background: 'transparent',
                    filter: 'brightness(0) invert(1)',
                    margin: 0,
                    padding: 0
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none'
                    const parent = e.target.parentElement
                    if (!parent.querySelector('.logo-fallback')) {
                      const fallback = document.createElement('h5')
                      fallback.className = 'logo-fallback font-semibold text-white text-2xl'
                      fallback.textContent = 'SPORTIFY'
                      parent.appendChild(fallback)
                    }
                  }}
                />
                <div className="text-white text-sm italic opacity-90" style={{ fontStyle: 'italic', whiteSpace: 'nowrap' }}>
                  "Your passion, our platform"
                </div>
              </div>
              <ul className="space-y-2 text-gray-300 mt-4">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Our Story
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Careers
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Press
                  </a>
                </li>
              </ul>
            </div>

            {/* Help & Support */}
            <div className="flex flex-col">
              <div style={{ height: '180px' }}></div>
              <h5 className="font-semibold mb-4">Help & Support</h5>
              <ul className="space-y-2 text-gray-300">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    FAQs
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Contact Us
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Shipping Info
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div className="flex flex-col">
              <div style={{ height: '180px' }}></div>
              <h5 className="font-semibold mb-4">Legal</h5>
              <ul className="space-y-2 text-gray-300">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Cookie Policy
                  </a>
                </li>
              </ul>
            </div>

            {/* Connect with Us */}
            <div className="flex flex-col">
              <div style={{ height: '180px' }}></div>
              <h5 className="font-semibold mb-4">Connect with Us</h5>
              <div className="flex gap-4 mb-4">
                {/* Facebook */}
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="Facebook"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </a>
                
                {/* Twitter */}
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="Twitter"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                  </svg>
                </a>
                
                {/* Instagram */}
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="Instagram"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                    <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z"/>
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                  </svg>
                </a>
                
                {/* LinkedIn */}
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="LinkedIn"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                </a>
              </div>
              <div className="flex items-center gap-2 bg-gray-700 px-3 py-2 rounded-lg">
                <svg
                  className="w-5 h-5 text-gray-300"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
                  />
                </svg>
                <select className="bg-gray-700 text-gray-300 border-none text-sm focus:outline-none cursor-pointer">
                  <option>English (US)</option>
                  <option>Spanish</option>
                  <option>French</option>
                  <option>German</option>
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-700 pt-8 text-center text-gray-400">
            <p>© 2024 SPORTIFY. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default OrderConfirmationPage
