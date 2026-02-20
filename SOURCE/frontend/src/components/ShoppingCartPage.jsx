import { useState, useEffect, useRef } from 'react'
import { FaShoppingCart, FaUser, FaSignOutAlt, FaArrowLeft } from 'react-icons/fa'
import apiService from '../services/api'
import { getFirstImageUrl } from '../utils/imageUtils'
import appLogo from '../../assets/app-logo.png'

const ShoppingCartPage = ({ onNavigateBack, onNavigateToProduct, onNavigateToCheckout, onNavigateToAccountSettings, onLogout }) => {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [quantityError, setQuantityError] = useState({})
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const profileDropdownRef = useRef(null)

  useEffect(() => {
    const loadCart = async () => {
      setLoading(true)
      setError(null)
      try {
        const resp = await apiService.getCart()
        const cart = resp.success ? resp.data?.cart : resp.cart || resp
        const baseItems = Array.isArray(cart?.items) ? cart.items : []
        const hydrated = await Promise.all(
          baseItems.map(async (ci) => {
            try {
              const pResp = await apiService.getCustomerProduct(ci.productId)
              const p = pResp.success ? pResp.data?.product : pResp.product || pResp
              // Use utility function to get image URL
              const imageUrl = getFirstImageUrl(p?.productImages || [], null, null)
              
              // Calculate discount - always use current product data
              const originalPrice = Number(p?.price) || Number(ci.priceSnapshot) || 0
              
              // For auction items, use bid amount; for regular items, use finalPrice (discounted price)
              let finalPrice = originalPrice
              if (ci.isAuction) {
                finalPrice = Number(ci.priceSnapshot) || Number(p?.auction?.currentBid) || Number(p?.auction?.startPrice) || originalPrice || 0
              } else {
                // Always use current finalPrice from product (which includes discount calculation)
                // If finalPrice is not set, calculate it from discount, otherwise use originalPrice
                if (p?.finalPrice != null && Number(p.finalPrice) > 0) {
                  finalPrice = Number(p.finalPrice)
                } else if (p?.discount?.value > 0 && originalPrice > 0) {
                  // Calculate finalPrice if not set: price * (1 - discount.value / 100)
                  finalPrice = Math.round((originalPrice * (1 - Number(p.discount.value) / 100)) * 100) / 100
                } else {
                  // Fallback to priceSnapshot if available, otherwise use originalPrice
                  finalPrice = Number(ci.priceSnapshot) || originalPrice || 0
                }
              }
              
              // Final fallback: ensure we have a valid price
              if (finalPrice <= 0) {
                finalPrice = Number(ci.priceSnapshot) || originalPrice || 0
              }
              
              const discountValue = Number(p?.discount?.value) || 0
              const hasDiscount = discountValue > 0 && originalPrice > 0 && finalPrice < originalPrice && finalPrice > 0
              const discountPercent = discountValue > 0 ? discountValue : (hasDiscount ? Math.round(((originalPrice - finalPrice) / originalPrice) * 100) : 0)
              
              return {
                id: ci._id,
                productId: ci.productId,
                name: p?.productTitle || 'Product',
                size: p?.size || 'N/A',
                color: p?.color || 'N/A',
                condition: p?.condition || 'New',
                seller: p?.seller?.fullName || p?.sellerId?.fullName || 'Seller',
                rating: p?.averageRating || 0,
                delivery: 'TBD',
                price: finalPrice, // Use calculated finalPrice (discounted price for regular items)
                originalPrice: hasDiscount ? originalPrice : null,
                discount: hasDiscount ? `-${discountPercent}%` : null,
                quantity: ci.quantity,
                imageUrl,
                stock: p?.stock || 0,
                maxQuantity: p?.stock || 0,
                isAuction: ci.isAuction || false,
                bidAmount: ci.isAuction ? (ci.priceSnapshot || p?.auction?.currentBid || p?.auction?.startPrice) : undefined,
                bidId: ci.bidId || undefined,
              }
            } catch (err) {
              // If product fetch fails, use priceSnapshot from cart item
              const fallbackPrice = Number(ci.priceSnapshot) || 0
              console.warn('Failed to fetch product for cart item:', ci.productId, err)
              return {
                id: ci._id,
                productId: ci.productId,
                name: 'Product',
                size: 'N/A',
                color: 'N/A',
                condition: 'New',
                seller: 'Seller',
                rating: 0,
                delivery: 'TBD',
                price: fallbackPrice,
                quantity: Number(ci.quantity) || 1,
                imageUrl: null,
                stock: 0,
                maxQuantity: 0,
                isAuction: ci.isAuction || false,
              }
            }
          })
        )
        setItems(hydrated)
      } catch (e) {
        setError(e.message || 'Failed to load cart')
      } finally {
        setLoading(false)
      }
    }
    loadCart()
  }, [])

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

  const subtotal = items.reduce(
    (sum, item) => {
      const itemPrice = Number(item.price) || 0
      const itemQuantity = Number(item.quantity) || 0
      return sum + (itemPrice * itemQuantity)
    },
    0
  )
  const shipping = null
  const total = subtotal + (shipping ?? 0)

  const relatedProducts = []

  const updateServerItemQuantity = async (item, change) => {
    try {
      setQuantityError({ ...quantityError, [item.id]: null })
      const newQty = item.quantity + change
      if (newQty < 1) return
      await apiService.updateCartItem(item.id, newQty)
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, quantity: newQty } : it))
      )
    } catch (err) {
      setQuantityError({ ...quantityError, [item.id]: err.message })
    }
  }

  const removeServerItem = async (itemId, itemName) => {
    const ok = window.confirm(`Are you sure you want to remove "${itemName}" from your cart?`)
    if (!ok) return
    try {
      await apiService.removeFromCart(itemId)
      setItems((prev) => prev.filter((it) => it.id !== itemId))
    } catch (err) {
      alert(err.message || 'Failed to remove item')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-gray-600">Loading cart...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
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

  return (
    <div className="min-h-screen bg-white">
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

            {/* Cart Icon with Count */}
            <div className="flex items-center gap-4">
              <div className="relative flex items-center gap-2">
                <FaShoppingCart 
                  className="h-7 w-7"
                  style={{ color: 'rgb(34, 197, 94)' }}
                />
                <span className="text-gray-700 font-medium">
                  {items.length} items
                </span>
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
        {/* Continue Shopping Link */}
        <button
          onClick={onNavigateBack}
          className="mb-6 flex items-center gap-2 transition-colors"
          style={{ color: 'rgb(34, 197, 94)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.opacity = '0.8'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.opacity = '1'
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
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Continue Shopping
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Shopping Cart Items */}
          <div className="lg:col-span-2">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">
              Shopping Cart ({items.length} items)
            </h2>

            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex gap-6">
                    {/* Product Image */}
                    <div className="relative w-32 h-32 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden">
                      {item.imageUrl || item.image ? (
                        <img
                          src={item.imageUrl || item.image}
                          alt={item.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none'
                            const placeholder = e.target.parentElement.querySelector('.image-placeholder')
                            if (placeholder) {
                              placeholder.style.display = 'flex'
                            }
                          }}
                        />
                      ) : null}
                      <div 
                        className="w-full h-full flex items-center justify-center image-placeholder" 
                        style={{ display: (item.imageUrl || item.image) ? 'none' : 'flex' }}
                      >
                        <span className="text-gray-400 text-sm text-center px-2">{item.name}</span>
                      </div>
                    </div>

                    {/* Product Details */}
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-800 mb-2">
                        {item.name}
                      </h3>
                      <div className="space-y-1 text-sm text-gray-600 mb-3">
                        <p>
                          Size: <span className="font-medium">{item.size}</span>
                        </p>
                        <p>
                          Color: <span className="font-medium">{item.color}</span>
                        </p>
                        <p>
                          Condition: <span className="font-medium">{item.condition}</span>
                        </p>
                        <p>
                          Sold by{' '}
                          <span className="font-medium" style={{ color: 'rgb(34, 197, 94)' }}>
                            {item.seller}
                          </span>
                          {' - '}
                          <span className="text-yellow-500">★</span> {item.rating}
                        </p>
                        <p className="text-gray-500">
                          Estimated delivery: {item.delivery}
                        </p>
                      </div>

                      <div className="flex items-center justify-between mt-4">
                        <div className="flex items-center gap-4">
                          {/* Price */}
                          <div className="flex items-center gap-2">
                            <p className="text-xl font-bold text-gray-900">
                              ${(Number(item.price) || 0).toFixed(2)}
                            </p>
                            {item.originalPrice && Number(item.originalPrice) > 0 && (
                              <span className="text-sm text-gray-400 line-through">
                                ${Number(item.originalPrice).toFixed(2)}
                              </span>
                            )}
                            {item.discount && (
                              <span className="bg-red-500 text-white text-xs px-2 py-1 rounded font-semibold">
                                {item.discount}
                              </span>
                            )}
                          </div>

                          {/* Quantity Selector */}
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2 border border-gray-300 rounded-lg">
                              <button
                                onClick={() => updateServerItemQuantity(item, -1)}
                                disabled={item.quantity <= 1}
                                className="px-3 py-1 text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                -
                              </button>
                              <span className="px-4 py-1 font-medium">{item.quantity}</span>
                              <button
                                onClick={() => updateServerItemQuantity(item, 1)}
                                disabled={item.maxQuantity && item.quantity >= item.maxQuantity}
                                className="px-3 py-1 text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                +
                              </button>
                            </div>
                            {quantityError[item.id] && (
                              <p className="text-xs text-red-600">{quantityError[item.id]}</p>
                            )}
                            {item.maxQuantity && (
                              <p className="text-xs text-gray-500">
                                Max: {item.maxQuantity} in stock
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Action Icons */}
                        <div className="flex items-center gap-4">
                          <button
                            onClick={() => removeServerItem(item.id, item.name)}
                            className="text-red-500 hover:text-red-700 transition-colors"
                            title="Remove from cart"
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
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </button>
                          <button
                            onClick={() => {
                              // Navigate to product detail page
                              if (item.productId && onNavigateToProduct) {
                                onNavigateToProduct(item.productId)
                              } else if (item.id && onNavigateToProduct) {
                                onNavigateToProduct(item.id)
                              }
                            }}
                            className="text-red-500 hover:text-red-700 transition-colors"
                            title="View product details"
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
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                              />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="sticky top-24">
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h3 className="text-2xl font-bold text-gray-800 mb-6">
                  Order Summary
                </h3>

                <div className="space-y-4 mb-6">
                  <div className="flex justify-between text-gray-700">
                    <span>Subtotal</span>
                    <span className="font-semibold">${(Number(subtotal) || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-700">
                    <span>Estimated Shipping</span>
                    <span className="font-semibold">{shipping === null ? 'Calculated at checkout' : `$${(Number(shipping) || 0).toFixed(2)}`}</span>
                  </div>
                  <div className="border-t border-gray-200 pt-4 flex justify-between text-xl font-bold text-gray-900">
                    <span>Total</span>
                    <span>${(Number(total) || 0).toFixed(2)}</span>
                  </div>
                </div>

                <button
                  onClick={onNavigateToCheckout}
                  className="w-full text-white py-3 px-6 rounded-lg font-medium hover:opacity-90 transition-opacity mb-4"
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                >
                  Proceed to Checkout
                </button>

                <div className="flex items-center justify-center gap-2 text-sm text-gray-600 mb-6">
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
                  <span>Secure Checkout</span>
                </div>

              </div>
            </div>
          </div>
        </div>

        {/* You May Also Like Section - Only show if there are related products */}
        {relatedProducts.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              You May Also Like
            </h2>
            <div className="flex gap-6 overflow-x-auto pb-4">
              {relatedProducts.map((product) => (
              <div
                key={product.id}
                onClick={() => onNavigateToProduct && onNavigateToProduct(product.id)}
                className="bg-white border border-gray-200 rounded-lg overflow-hidden min-w-[200px] hover:shadow-lg transition-shadow cursor-pointer"
              >
                <div className="h-48 bg-gray-100 flex items-center justify-center">
                  <span className="text-gray-400 text-sm">{product.name}</span>
                </div>
                <div className="p-4">
                  <h4 className="font-semibold text-gray-800 mb-2">
                    {product.name}
                  </h4>
                  <p className="text-xl font-bold text-gray-900">{product.price}</p>
                </div>
              </div>
              ))}
            </div>
          </section>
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

export default ShoppingCartPage
