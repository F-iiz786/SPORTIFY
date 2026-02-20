import { useState, useEffect, useRef } from 'react'
import { FaShoppingCart, FaUser, FaSignOutAlt, FaHome, FaBriefcase, FaArrowLeft } from 'react-icons/fa'
import { useCart } from '../context/CartContext'
import apiService from '../services/api'
import { getFirstImageUrl } from '../utils/imageUtils'
import appLogo from '../../assets/app-logo.png'

const CheckoutPage = ({ onNavigateBack, onNavigateToCart, onConfirmOrder, directCheckoutProduct = null, onNavigateToAccountSettings, onLogout }) => {
  const { cartItems, getCartTotal, clearCart, getCartCount } = useCart()
  const [serverItems, setServerItems] = useState([])
  const [serverLoading, setServerLoading] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('card')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const profileDropdownRef = useRef(null)
  const [selectedAddressType, setSelectedAddressType] = useState('')
  const [showAddressDropdown, setShowAddressDropdown] = useState(false)
  const addressDropdownRef = useRef(null)
  const [formData, setFormData] = useState({
    fullName: '',
    streetAddress: '',
    city: '',
    zipCode: '',
    country: '',
    phoneNumber: '',
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    nameOnCard: '',
    jazzcashNumber: '',
    jazzcashPin: '',
    easypaisaNumber: '',
    easypaisaPin: '',
  })

  useEffect(() => {
    const loadServerCart = async () => {
      if (directCheckoutProduct) return
      setServerLoading(true)
      try {
        const resp = await apiService.getCart()
        const cart = resp.success ? resp.data?.cart : resp.cart || resp
        const baseItems = Array.isArray(cart?.items) ? cart.items : []
        const hydrated = await Promise.all(
          baseItems.map(async (ci) => {
            try {
              const pResp = await apiService.getCustomerProduct(ci.productId)
              const p = pResp.success ? pResp.data?.product : pResp.product || pResp
              const imageUrl = getFirstImageUrl(p?.productImages || [], null, null)
              
              // For auction items, use bid amount; for regular items, use finalPrice (discounted price)
              let finalPrice = p?.price || 0
              if (ci.isAuction) {
                finalPrice = ci.priceSnapshot ?? p?.auction?.currentBid ?? p?.auction?.startPrice ?? p?.price ?? 0
              } else {
                // Always use current finalPrice from product (which includes discount calculation)
                finalPrice = p?.finalPrice ?? p?.price ?? 0
              }
              
              return {
                id: ci._id,
                productId: ci.productId,
                name: p?.productTitle || 'Product',
                quantity: ci.quantity,
                price: finalPrice, // Use calculated finalPrice (discounted price for regular items)
                image: imageUrl,
                isAuction: ci.isAuction || false,
                bidAmount: ci.isAuction ? (ci.priceSnapshot || p?.auction?.currentBid || p?.auction?.startPrice) : undefined,
                bidId: ci.bidId || undefined,
              }
            } catch {
              return {
                id: ci._id,
                productId: ci.productId,
                name: 'Product',
                quantity: ci.quantity,
                price: ci.priceSnapshot ?? 0,
                image: null,
                isAuction: ci.isAuction || false,
                bidAmount: ci.isAuction ? ci.priceSnapshot : undefined,
                bidId: ci.bidId || undefined,
              }
            }
          })
        )
        setServerItems(hydrated)
      } catch (e) {
        const fallback = (cartItems || []).map((ci) => ({
          id: ci.id,
          productId: ci.productId,
          name: ci.name,
          quantity: ci.quantity,
          price: ci.price,
          image: ci.imageUrl || ci.image || null,
        }))
        setServerItems(fallback)
      } finally {
        setServerLoading(false)
      }
    }
    loadServerCart()
  }, [directCheckoutProduct, cartItems])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false)
      }
      if (addressDropdownRef.current && !addressDropdownRef.current.contains(event.target)) {
        setShowAddressDropdown(false)
      }
    }

    if (showProfileDropdown || showAddressDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showProfileDropdown, showAddressDropdown])

  const handleInputChange = (field, value) => {
    // Special handling for card number - only numbers, max 16 digits, format with spaces
    if (field === 'cardNumber') {
      // Remove all non-digits
      const digitsOnly = value.replace(/\D/g, '')
      // Limit to 16 digits
      const limited = digitsOnly.slice(0, 16)
      // Format with spaces every 4 digits
      const formatted = limited.replace(/(.{4})/g, '$1 ').trim()
      setFormData((prev) => ({
        ...prev,
        [field]: formatted,
      }))
      return
    }

    // Special handling for JazzCash/EasyPaisa number - only numbers, max 11 digits
    if (field === 'jazzcashNumber' || field === 'easypaisaNumber') {
      const digitsOnly = value.replace(/\D/g, '').slice(0, 11)
      setFormData((prev) => ({
        ...prev,
        [field]: digitsOnly,
      }))
      return
    }

    // Special handling for PIN - only numbers, max 4 digits
    if (field === 'jazzcashPin' || field === 'easypaisaPin') {
      const digitsOnly = value.replace(/\D/g, '').slice(0, 4)
      setFormData((prev) => ({
        ...prev,
        [field]: digitsOnly,
      }))
      return
    }

    // Special handling for expiry date - format as MM/YY
    if (field === 'expiryDate') {
      // Remove all non-digits
      const digitsOnly = value.replace(/\D/g, '')
      // Limit to 4 digits
      const limited = digitsOnly.slice(0, 4)
      // Format as MM/YY
      let formatted = limited
      if (limited.length >= 2) {
        formatted = limited.slice(0, 2) + '/' + limited.slice(2, 4)
      }
      // Validate month (01-12)
      if (limited.length >= 2) {
        const month = parseInt(limited.slice(0, 2))
        if (month > 12) {
          // Auto-correct: if month > 12, set to 12
          formatted = '12/' + limited.slice(2, 4)
        } else if (month === 0) {
          formatted = '01/' + limited.slice(2, 4)
        }
      }
      setFormData((prev) => ({
        ...prev,
        [field]: formatted,
      }))
      return
    }

    // Special handling for CVV - only numbers, exactly 3 digits
    if (field === 'cvv') {
      const digitsOnly = value.replace(/\D/g, '').slice(0, 3)
      setFormData((prev) => ({
        ...prev,
        [field]: digitsOnly,
      }))
      return
    }

    // Special handling for country - reset city when country changes
    if (field === 'country') {
      setFormData((prev) => ({
        ...prev,
        [field]: value,
        city: '', // Reset city when country changes
      }))
      return
    }

    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  // Use direct checkout product if provided (for auction), otherwise use server cart items
  const orderItems = directCheckoutProduct 
    ? [{
        id: directCheckoutProduct.id,
        productId: directCheckoutProduct.productId,
        name: directCheckoutProduct.name,
        quantity: directCheckoutProduct.quantity,
        price: directCheckoutProduct.price,
        image: directCheckoutProduct.imageUrl,
        seller: directCheckoutProduct.seller,
        sellerId: directCheckoutProduct.sellerId,
        isAuction: directCheckoutProduct.isAuction,
        bidAmount: directCheckoutProduct.bidAmount,
        bidId: directCheckoutProduct.bidId,
      }]
    : serverItems.map(item => ({
        id: item.id,
        productId: item.productId,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        image: item.image,
      }))

  const subtotal = directCheckoutProduct 
    ? directCheckoutProduct.price * directCheckoutProduct.quantity
    : serverItems.reduce((sum, it) => sum + it.price * it.quantity, 0)
  const delivery = null
  const total = subtotal + delivery

  const handleConfirmOrder = async () => {
    // Validate form
    if (!formData.fullName || !formData.streetAddress || !formData.city || 
        !formData.zipCode || !formData.country || !formData.phoneNumber) {
      setError('Please fill in all shipping address fields including phone number')
      return
    }

    if (paymentMethod === 'card' && (!formData.cardNumber || !formData.expiryDate || 
        !formData.cvv || !formData.nameOnCard)) {
      setError('Please fill in all payment details')
      return
    }

    if (paymentMethod === 'card' && formData.cardNumber.replace(/\s/g, '').length !== 16) {
      setError('Card number must be exactly 16 digits')
      return
    }

    if (paymentMethod === 'card' && formData.expiryDate) {
      const expiryDigits = formData.expiryDate.replace(/\D/g, '')
      if (expiryDigits.length !== 4) {
        setError('Expiry date must be in MM/YY format')
        return
      }
      const month = parseInt(expiryDigits.slice(0, 2))
      if (month < 1 || month > 12) {
        setError('Invalid expiry month (must be 01-12)')
        return
      }
      const year = parseInt(expiryDigits.slice(2, 4))
      const currentYear = new Date().getFullYear() % 100
      const currentMonth = new Date().getMonth() + 1
      if (year < currentYear || (year === currentYear && month < currentMonth)) {
        setError('Card has expired')
        return
      }
    }

    if (paymentMethod === 'card' && (!formData.cvv || formData.cvv.length !== 3)) {
      setError('CVV must be exactly 3 digits')
      return
    }

    if (paymentMethod === 'jazzcash' && (!formData.jazzcashNumber || !formData.jazzcashPin)) {
      setError('Please fill in JazzCash number and PIN')
      return
    }

    if (paymentMethod === 'jazzcash' && formData.jazzcashNumber.length !== 11) {
      setError('JazzCash number must be 11 digits')
      return
    }

    if (paymentMethod === 'jazzcash' && formData.jazzcashPin.length !== 4) {
      setError('JazzCash PIN must be 4 digits')
      return
    }

    if (paymentMethod === 'easypaisa' && (!formData.easypaisaNumber || !formData.easypaisaPin)) {
      setError('Please fill in EasyPaisa number and PIN')
      return
    }

    if (paymentMethod === 'easypaisa' && formData.easypaisaNumber.length !== 11) {
      setError('EasyPaisa number must be 11 digits')
      return
    }

    if (paymentMethod === 'easypaisa' && formData.easypaisaPin.length !== 4) {
      setError('EasyPaisa PIN must be 4 digits')
      return
    }

    if (!directCheckoutProduct && serverItems.length === 0) {
      setError('Your cart is empty')
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Prepare order data - use directCheckoutProduct if available, otherwise use cartItems
      const itemsToOrder = directCheckoutProduct 
        ? [{
            productId: directCheckoutProduct.productId,
            quantity: directCheckoutProduct.quantity,
            price: directCheckoutProduct.price,
            isAuction: directCheckoutProduct.isAuction || false,
            bidAmount: directCheckoutProduct.bidAmount || undefined,
            bidId: directCheckoutProduct.bidId || undefined,
          }]
        : serverItems.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price,
            isAuction: item.isAuction || false,
            bidAmount: item.isAuction ? item.price : undefined,
            bidId: item.bidId || undefined,
          }))

      const orderData = {
        items: itemsToOrder,
        shippingAddress: {
          fullName: formData.fullName,
          streetAddress: formData.streetAddress,
          city: formData.city,
          zipCode: formData.zipCode,
          country: formData.country,
          phoneNumber: formData.phoneNumber,
        },
        paymentMethod: paymentMethod,
        paymentDetails: paymentMethod === 'card' ? {
          cardNumber: formData.cardNumber.replace(/\s/g, ''), // Remove spaces
          cardType: formData.cardNumber.startsWith('4') ? 'Visa' : 
                   formData.cardNumber.startsWith('5') ? 'Mastercard' : 'Other',
        } : paymentMethod === 'paypal' ? {
          paypalEmail: formData.paypalEmail || '',
        } : paymentMethod === 'jazzcash' ? {
          jazzcashNumber: formData.jazzcashNumber || '',
          jazzcashPin: formData.jazzcashPin || '',
        } : paymentMethod === 'easypaisa' ? {
          easypaisaNumber: formData.easypaisaNumber || '',
          easypaisaPin: formData.easypaisaPin || '',
        } : {},
        shipping: delivery ?? 0,
      }

      // Create order
      const response = await apiService.createOrder(orderData)

      if (response.success && response.data?.order) {
        const enrichedItems = (response.data.order.items || []).map((it) => {
          const pid = it.productId?._id || it.productId
          let title
          let image
          if (directCheckoutProduct && String(directCheckoutProduct.productId) === String(pid)) {
            title = directCheckoutProduct.name || directCheckoutProduct.productTitle
            image = directCheckoutProduct.imageUrl || directCheckoutProduct.image
          } else {
            const match = serverItems.find((si) => String(si.productId) === String(pid))
            title = match?.name || match?.productTitle
            image = match?.image || match?.imageUrl
          }
          return { ...it, productTitle: title, imageUrl: image, total: it.total || it.price * it.quantity }
        })
        const enrichedOrder = { ...response.data.order, shippingAddress: orderData.shippingAddress, items: enrichedItems }
        localStorage.setItem('lastOrder', JSON.stringify(enrichedOrder))
        if (!directCheckoutProduct) {
          clearCart()
          localStorage.removeItem('sportify_cart')
          try { await apiService.clearCart() } catch (e) { void e }
        }
        if (onConfirmOrder) {
          onConfirmOrder(enrichedOrder)
        }
      } else {
        setError(response.error || 'Failed to place order')
      }
    } catch (err) {
      console.error('Order creation error:', err)
      setError(err.message || 'Failed to place order. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 bg-white border-b border-gray-200 z-50">
        <div className="container mx-auto px-4 py-2">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateBack) {
                    onNavigateBack()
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

              {/* Profile with Dropdown */}
              {onNavigateToAccountSettings && (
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
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center gap-4 mb-4">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="flex items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                    step <= 2
                      ? 'text-white'
                      : 'bg-gray-300 text-gray-600'
                  }`}
                  style={step <= 2 ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                >
                  {step}
                </div>
                {step < 4 && (
                  <div
                    className={`h-1 w-16 ${
                      step < 2 ? '' : 'bg-gray-300'
                    }`}
                    style={step < 2 ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Page Title */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-800 mb-2">Checkout</h2>
          <p className="text-gray-600">Complete your purchase</p>
        </div>

        {/* Empty Cart State */}
        {!directCheckoutProduct && !serverLoading && cartItems.length === 0 && serverItems.length === 0 ? (
          <div className="bg-white rounded-lg p-12 text-center border border-gray-200">
            <svg
              className="w-24 h-24 text-gray-300 mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            <h3 className="text-2xl font-bold text-gray-800 mb-2">Your cart is empty</h3>
            <p className="text-gray-600 mb-6">Add some products to your cart to continue</p>
            <button
              onClick={onNavigateBack}
              className="text-white px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity"
              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Delivery Address Section */}
            <div className="bg-white rounded-lg p-6 border border-gray-200 shadow-sm">
              <h3 className="text-xl font-bold text-gray-800 mb-6">
                Delivery Address
              </h3>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Select saved address
                </label>
                <div className="relative" ref={addressDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setShowAddressDropdown(!showAddressDropdown)}
                    className="w-full px-4 py-3.5 pr-10 border-2 border-gray-200 rounded-xl focus:outline-none transition-all bg-white text-gray-800 font-medium cursor-pointer hover:shadow-md shadow-sm flex items-center gap-2"
                    style={{
                      borderColor: showAddressDropdown ? 'rgb(34, 197, 94)' : '#e5e7eb'
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      if (!showAddressDropdown) {
                        e.currentTarget.style.boxShadow = 'none'
                        e.currentTarget.style.borderColor = '#e5e7eb'
                      }
                    }}
                  >
                    {selectedAddressType === 'home' ? (
                      <>
                        <FaHome className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                        <span>Home Address</span>
                      </>
                    ) : selectedAddressType === 'work' ? (
                      <>
                        <FaBriefcase className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                        <span>Work Address</span>
                      </>
                    ) : (
                      <span className="text-gray-500">Select an address</span>
                    )}
                  </button>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <svg 
                      className="w-5 h-5 text-gray-400 transition-transform"
                      style={{ transform: showAddressDropdown ? 'rotate(180deg)' : 'rotate(0deg)' }}
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>

                  {/* Dropdown Menu */}
                  {showAddressDropdown && (
                    <div className="absolute z-10 w-full mt-2 bg-white border-2 rounded-xl shadow-lg overflow-hidden" style={{ borderColor: 'rgb(34, 197, 94)' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAddressType('')
                          setShowAddressDropdown(false)
                        }}
                        className="w-full px-4 py-3 text-left text-gray-500 hover:bg-gray-50 flex items-center gap-2"
                      >
                        <span>Select an address</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAddressType('home')
                          setShowAddressDropdown(false)
                        }}
                        className={`w-full px-4 py-3 text-left flex items-center gap-2 ${
                          selectedAddressType === 'home' 
                            ? 'text-white' 
                            : 'text-gray-800 hover:bg-gray-50'
                        }`}
                        style={selectedAddressType === 'home' ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                      >
                        <FaHome className="w-4 h-4" />
                        <span>Home Address</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAddressType('work')
                          setShowAddressDropdown(false)
                        }}
                        className={`w-full px-4 py-3 text-left flex items-center gap-2 ${
                          selectedAddressType === 'work' 
                            ? 'text-white' 
                            : 'text-gray-800 hover:bg-gray-50'
                        }`}
                        style={selectedAddressType === 'work' ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                      >
                        <FaBriefcase className="w-4 h-4" />
                        <span>Work Address</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none transition-all text-gray-800 placeholder-gray-400"
                    style={{
                      '--focus-ring-color': 'rgb(34, 197, 94)'
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = 'none'
                      e.currentTarget.style.borderColor = '#e5e7eb'
                    }}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Street Address
                  </label>
                  <input
                    type="text"
                    value={formData.streetAddress}
                    onChange={(e) =>
                      handleInputChange('streetAddress', e.target.value)
                    }
                    placeholder="Enter street address"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none transition-all text-gray-800 placeholder-gray-400"
                    style={{
                      '--focus-ring-color': 'rgb(34, 197, 94)'
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = 'none'
                      e.currentTarget.style.borderColor = '#e5e7eb'
                    }}
                  />
                </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    City
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => handleInputChange('city', e.target.value)}
                    placeholder="Enter city"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none transition-all text-gray-800 placeholder-gray-400"
                    style={{
                      '--focus-ring-color': 'rgb(34, 197, 94)'
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = 'none'
                      e.currentTarget.style.borderColor = '#e5e7eb'
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    ZIP Code
                  </label>
                  <input
                    type="text"
                      value={formData.zipCode}
                      onChange={(e) =>
                        handleInputChange('zipCode', e.target.value)
                      }
                      placeholder="Enter ZIP code"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none transition-all text-gray-800 placeholder-gray-400"
                      style={{
                        '--focus-ring-color': 'rgb(34, 197, 94)'
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                        e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.boxShadow = 'none'
                        e.currentTarget.style.borderColor = '#e5e7eb'
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Country
                  </label>
                  <input
                    type="text"
                    value={formData.country}
                    onChange={(e) => handleInputChange('country', e.target.value)}
                    placeholder="Enter country"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none transition-all text-gray-800 placeholder-gray-400"
                    style={{
                      '--focus-ring-color': 'rgb(34, 197, 94)'
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = 'none'
                      e.currentTarget.style.borderColor = '#e5e7eb'
                    }}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={formData.phoneNumber}
                    onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                    placeholder="Enter phone number"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none transition-all text-gray-800 placeholder-gray-400"
                    style={{
                      '--focus-ring-color': 'rgb(34, 197, 94)'
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = 'none'
                      e.currentTarget.style.borderColor = '#e5e7eb'
                    }}
                  />
                </div>
              </div>

            </div>

            {/* Payment Method Section */}
            <div className="bg-white rounded-lg p-6 border border-gray-200">
              <h3 className="text-xl font-bold text-gray-800 mb-4">
                Payment Method
              </h3>

              <div className="space-y-4">
                {/* Credit/Debit Card */}
                <div
                  className={`border-2 rounded-lg p-4 ${
                    paymentMethod === 'card'
                      ? ''
                      : 'border-gray-200'
                  }`}
                  style={paymentMethod === 'card' ? { 
                    borderColor: 'rgb(34, 197, 94)',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)'
                  } : {}}
                >
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="payment"
                      value="card"
                      checked={paymentMethod === 'card'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-5 h-5"
                      style={{ 
                        accentColor: 'rgb(34, 197, 94)'
                      }}
                    />
                    <span className="font-semibold text-gray-800">
                      Credit/Debit Card
                    </span>
                  </label>

                  {paymentMethod === 'card' && (
                    <div className="mt-4 space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Card Number
                        </label>
                        <input
                          type="text"
                          value={formData.cardNumber}
                          onChange={(e) =>
                            handleInputChange('cardNumber', e.target.value)
                          }
                          placeholder="1234 5678 9012 3456"
                          maxLength={19} // 16 digits + 3 spaces
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                          style={{
                            '--focus-ring-color': 'rgb(34, 197, 94)'
                          }}
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                            e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = 'none'
                            e.currentTarget.style.borderColor = '#d1d5db'
                          }}
                        />
                        {formData.cardNumber && formData.cardNumber.replace(/\s/g, '').length < 16 && (
                          <p className="text-xs text-gray-500 mt-1">
                            {16 - formData.cardNumber.replace(/\s/g, '').length} digits remaining
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Expiry Date
                          </label>
                          <input
                            type="text"
                            value={formData.expiryDate}
                            onChange={(e) =>
                              handleInputChange('expiryDate', e.target.value)
                            }
                            placeholder="MM/YY"
                            maxLength={5}
                            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none transition-all text-gray-800 placeholder-gray-400 shadow-sm"
                            style={{
                              '--focus-ring-color': 'rgb(34, 197, 94)'
                            }}
                            onFocus={(e) => {
                              e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                              e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                            }}
                            onBlur={(e) => {
                              e.currentTarget.style.boxShadow = 'none'
                              e.currentTarget.style.borderColor = '#e5e7eb'
                            }}
                            onMouseEnter={(e) => {
                              if (document.activeElement !== e.currentTarget) {
                                e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.5)'
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (document.activeElement !== e.currentTarget) {
                                e.currentTarget.style.borderColor = '#e5e7eb'
                              }
                            }}
                          />
                          {formData.expiryDate && formData.expiryDate.replace(/\D/g, '').length < 4 && (
                            <p className="text-xs text-gray-500 mt-1">
                              {4 - formData.expiryDate.replace(/\D/g, '').length} digits remaining
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            CVV / CVC
                          </label>
                          <input
                            type="text"
                            value={formData.cvv}
                            onChange={(e) => handleInputChange('cvv', e.target.value)}
                            placeholder="123"
                            maxLength={3}
                            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none transition-all text-gray-800 placeholder-gray-400 shadow-sm"
                            style={{
                              '--focus-ring-color': 'rgb(34, 197, 94)'
                            }}
                            onFocus={(e) => {
                              e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                              e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                            }}
                            onBlur={(e) => {
                              e.currentTarget.style.boxShadow = 'none'
                              e.currentTarget.style.borderColor = '#e5e7eb'
                            }}
                            onMouseEnter={(e) => {
                              if (document.activeElement !== e.currentTarget) {
                                e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.5)'
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (document.activeElement !== e.currentTarget) {
                                e.currentTarget.style.borderColor = '#e5e7eb'
                              }
                            }}
                          />
                          {formData.cvv && formData.cvv.length < 3 && (
                            <p className="text-xs text-gray-500 mt-1">
                              {3 - formData.cvv.length} digits remaining
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Name on Card
                        </label>
                        <input
                          type="text"
                          value={formData.nameOnCard}
                          onChange={(e) =>
                            handleInputChange('nameOnCard', e.target.value)
                          }
                          placeholder="Enter name as shown on card"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                          style={{
                            '--focus-ring-color': 'rgb(34, 197, 94)'
                          }}
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                            e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = 'none'
                            e.currentTarget.style.borderColor = '#d1d5db'
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* PayPal */}
                <div
                  className={`border-2 rounded-lg p-4 ${
                    paymentMethod === 'paypal'
                      ? ''
                      : 'border-gray-200'
                  }`}
                  style={paymentMethod === 'paypal' ? { 
                    borderColor: 'rgb(34, 197, 94)',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)'
                  } : {}}
                >
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="payment"
                      value="paypal"
                      checked={paymentMethod === 'paypal'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-5 h-5"
                      style={{ 
                        accentColor: 'rgb(34, 197, 94)'
                      }}
                    />
                    <span className="font-semibold text-gray-800">PayPal</span>
                  </label>

                  {paymentMethod === 'paypal' && (
                    <div className="mt-4 space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          PayPal Email
                        </label>
                        <input
                          type="email"
                          placeholder="Enter your PayPal email"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                          style={{
                            '--focus-ring-color': 'rgb(34, 197, 94)'
                          }}
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                            e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = 'none'
                            e.currentTarget.style.borderColor = '#d1d5db'
                          }}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Password
                        </label>
                        <input
                          type="password"
                          placeholder="Enter your PayPal password"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                          style={{
                            '--focus-ring-color': 'rgb(34, 197, 94)'
                          }}
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                            e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = 'none'
                            e.currentTarget.style.borderColor = '#d1d5db'
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* JazzCash */}
                <div
                  className={`border-2 rounded-lg p-4 ${
                    paymentMethod === 'jazzcash'
                      ? ''
                      : 'border-gray-200'
                  }`}
                  style={paymentMethod === 'jazzcash' ? { 
                    borderColor: 'rgb(34, 197, 94)',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)'
                  } : {}}
                >
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="payment"
                      value="jazzcash"
                      checked={paymentMethod === 'jazzcash'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-5 h-5"
                      style={{ 
                        accentColor: 'rgb(34, 197, 94)'
                      }}
                    />
                    <span className="font-semibold text-gray-800">JazzCash</span>
                  </label>

                  {paymentMethod === 'jazzcash' && (
                    <div className="mt-4 space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          JazzCash Number (11 digits)
                        </label>
                        <input
                          type="tel"
                          value={formData.jazzcashNumber}
                          onChange={(e) => handleInputChange('jazzcashNumber', e.target.value)}
                          placeholder="Enter 11-digit JazzCash number"
                          maxLength={11}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                          style={{
                            '--focus-ring-color': 'rgb(34, 197, 94)'
                          }}
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                            e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = 'none'
                            e.currentTarget.style.borderColor = '#d1d5db'
                          }}
                        />
                        {formData.jazzcashNumber && formData.jazzcashNumber.length < 11 && (
                          <p className="text-xs text-gray-500 mt-1">
                            {11 - formData.jazzcashNumber.length} digits remaining
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          PIN (4 digits)
                        </label>
                        <input
                          type="password"
                          value={formData.jazzcashPin}
                          onChange={(e) => handleInputChange('jazzcashPin', e.target.value)}
                          placeholder="Enter 4-digit PIN"
                          maxLength={4}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                          style={{
                            '--focus-ring-color': 'rgb(34, 197, 94)'
                          }}
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                            e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = 'none'
                            e.currentTarget.style.borderColor = '#d1d5db'
                          }}
                        />
                        {formData.jazzcashPin && formData.jazzcashPin.length < 4 && (
                          <p className="text-xs text-gray-500 mt-1">
                            {4 - formData.jazzcashPin.length} digits remaining
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* EasyPaisa */}
                <div
                  className={`border-2 rounded-lg p-4 ${
                    paymentMethod === 'easypaisa'
                      ? ''
                      : 'border-gray-200'
                  }`}
                  style={paymentMethod === 'easypaisa' ? { 
                    borderColor: 'rgb(34, 197, 94)',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)'
                  } : {}}
                >
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="payment"
                      value="easypaisa"
                      checked={paymentMethod === 'easypaisa'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-5 h-5"
                      style={{ 
                        accentColor: 'rgb(34, 197, 94)'
                      }}
                    />
                    <span className="font-semibold text-gray-800">EasyPaisa</span>
                    <span className="text-gray-500">$</span>
                  </label>

                  {paymentMethod === 'easypaisa' && (
                    <div className="mt-4 space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          EasyPaisa Number (11 digits)
                        </label>
                        <input
                          type="tel"
                          value={formData.easypaisaNumber}
                          onChange={(e) => handleInputChange('easypaisaNumber', e.target.value)}
                          placeholder="Enter 11-digit EasyPaisa number"
                          maxLength={11}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                          style={{
                            '--focus-ring-color': 'rgb(34, 197, 94)'
                          }}
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                            e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = 'none'
                            e.currentTarget.style.borderColor = '#d1d5db'
                          }}
                        />
                        {formData.easypaisaNumber && formData.easypaisaNumber.length < 11 && (
                          <p className="text-xs text-gray-500 mt-1">
                            {11 - formData.easypaisaNumber.length} digits remaining
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          PIN (4 digits)
                        </label>
                        <input
                          type="password"
                          value={formData.easypaisaPin}
                          onChange={(e) => handleInputChange('easypaisaPin', e.target.value)}
                          placeholder="Enter 4-digit PIN"
                          maxLength={4}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
                          style={{
                            '--focus-ring-color': 'rgb(34, 197, 94)'
                          }}
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                            e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = 'none'
                            e.currentTarget.style.borderColor = '#d1d5db'
                          }}
                        />
                        {formData.easypaisaPin && formData.easypaisaPin.length < 4 && (
                          <p className="text-xs text-gray-500 mt-1">
                            {4 - formData.easypaisaPin.length} digits remaining
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </div>
          </div>

          {/* Right Column - Order Summary */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 bg-white rounded-lg p-6 border border-gray-200">
              <h3 className="text-xl font-bold text-gray-800 mb-6">
                Order Summary
              </h3>

              {/* Items */}
              <div className="space-y-4 mb-6">
                {(serverLoading && !directCheckoutProduct) ? (
                  <div className="text-gray-600">Loading cart items...</div>
                ) : orderItems.map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none'
                            e.target.nextSibling.style.display = 'flex'
                          }}
                        />
                      ) : null}
                      <div className={`w-full h-full flex items-center justify-center ${item.image ? 'hidden' : ''}`}>
                        <span className="text-xs text-gray-400 text-center px-1">{item.name}</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-800 text-sm">
                        {item.name}
                      </h4>
                      <p className="text-sm text-gray-600">
                        Qty: {item.quantity} × ${item.price.toFixed(2)}
                      </p>
                      <p className="text-sm font-semibold text-gray-900">
                        ${(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code */}
              <div className="mb-6">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter promo code"
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green"
                  />
                  <button className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-200 transition-colors">
                    Apply
                  </button>
                </div>
              </div>

              {/* Cost Breakdown */}
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-gray-700">
                  <span>Subtotal</span>
                  <span className="font-semibold">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-700">
                  <span>Delivery</span>
                  <span className="font-semibold">{delivery === null ? 'Calculated at confirmation' : `$${delivery.toFixed(2)}`}</span>
                </div>
                <div className="border-t border-gray-200 pt-3 flex justify-between text-xl font-bold text-gray-900">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              {/* Confirm Order Button */}
              <button
                onClick={handleConfirmOrder}
                disabled={
                  loading ||
                  (!directCheckoutProduct && serverItems.length === 0)
                }
                className="w-full text-white py-3 px-6 rounded-lg font-medium hover:opacity-90 transition-opacity mb-4 disabled:opacity-50 disabled:cursor-not-allowed"
                style={!loading && (directCheckoutProduct || serverItems.length > 0) ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
              >
                {loading ? 'Placing Order...' : 'Confirm Order'}
              </button>

              {/* Back to Cart Link */}
              <button
                onClick={onNavigateToCart}
                className="w-full text-center mb-4 transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.opacity = '0.8'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.opacity = '1'
                }}
              >
                ← Back to Cart
              </button>

              {/* Secure Payment Indicator */}
              <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
                <svg
                  className="w-5 h-5 text-green-500"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Secure Payment</span>
              </div>
            </div>
          </div>
        </div>
        )}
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

export default CheckoutPage
