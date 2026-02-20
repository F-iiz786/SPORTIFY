import { useEffect, useState } from 'react'
import { 
  FaShoppingCart, 
  FaUser, 
  FaBell, 
  FaSearch, 
  FaCheckCircle, 
  FaStar, 
  FaMapMarkerAlt,
  FaTruck,
  FaCreditCard,
  FaShieldAlt,
  FaTrophy,
  FaTimes
} from 'react-icons/fa'
import { HiSparkles } from 'react-icons/hi'
import appLogo from '../../assets/app-logo.png'
import NotificationPanel from './NotificationPanel'
import { useCart } from '../context/CartContext'
import apiService from '../services/api'

const AuctionWinPage = ({ item, onNavigateToHome, onNavigateToCart, onNavigateToAccountSettings, onPayNow, onContactSeller, notificationCount = 0, onNotificationClick, notifications = [] }) => {
  const { getCartCount } = useCart()
  const [searchQuery, setSearchQuery] = useState('')
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)

  const [auctionItem, setAuctionItem] = useState(item || null)
  const [loading, setLoading] = useState(!item)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchLatestAuctionOrder = async () => {
      if (auctionItem) {
        setLoading(false)
        return
      }
      
      setLoading(true)
      setError(null)
      
      try {
        const ordersResp = await apiService.getOrders()
        const orders = ordersResp?.data?.orders || ordersResp?.orders || []
        const auctionOrders = orders.filter(o => 
          Array.isArray(o.items) && 
          o.items.some(i => i.isAuction === true || i.isAuction === 'true' || i.isAuction === 1)
        )
        
        if (auctionOrders.length > 0) {
          const latest = auctionOrders.sort((a, b) => 
            new Date(b.createdAt || b.created_at || 0) - new Date(a.createdAt || a.created_at || 0)
          )[0]
          
          const auctionItemEntry = latest.items.find(i => 
            i.isAuction === true || i.isAuction === 'true' || i.isAuction === 1
          ) || latest.items[0]
          
          const product = auctionItemEntry.productId && typeof auctionItemEntry.productId === 'object' 
            ? auctionItemEntry.productId 
            : null
          
          // Enhanced image URL extraction
          let imageUrl = null
          const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
          
          if (product?.productImages && product.productImages.length > 0) {
            const first = product.productImages[0]
            if (first.url || first.secure_url) {
              imageUrl = first.url || first.secure_url
            } else if (first.path) {
              let imagePath = first.path
              if (imagePath.includes('uploads/products')) {
                const uploadsIndex = imagePath.indexOf('uploads/products')
                imagePath = imagePath.substring(uploadsIndex)
              }
              if (!imagePath.startsWith('/')) {
                imagePath = `/${imagePath}`
              }
              imageUrl = `${baseUrl}${imagePath}`
            }
          }
          
          // Try to get image from auctionItemEntry if not in product
          if (!imageUrl && auctionItemEntry.imageUrl) {
            imageUrl = auctionItemEntry.imageUrl
            if (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) {
              imageUrl = imageUrl.startsWith('/') ? `${baseUrl}${imageUrl}` : `${baseUrl}/${imageUrl}`
            }
          }
          
          const price = auctionItemEntry.price ?? latest.total ?? 0
          const formattedPrice = typeof price === 'number' ? price.toFixed(2) : parseFloat(price || 0).toFixed(2)
          
          setAuctionItem({
            id: String(auctionItemEntry.productId?._id || auctionItemEntry.productId || latest._id),
            title: product?.productTitle || auctionItemEntry.productTitle || auctionItemEntry.name || 'Auction Item',
            price: `$${formattedPrice}`,
            rating: product?.averageRating ?? product?.rating ?? null,
            reviews: product?.reviewsCount ?? product?.reviewCount ?? 0,
            location: product?.seller?.location || product?.location || 'Unknown',
            imageUrl: imageUrl,
            seller: product?.seller?.fullName || product?.sellerId?.fullName || 'Seller',
            sellerId: product?.sellerId?._id || product?.sellerId,
            orderId: latest._id || latest.orderId || latest.id,
            orderDate: latest.createdAt || latest.created_at || latest.date,
            orderStatus: latest.status || 'placed',
            bidAmount: auctionItemEntry.price || latest.total,
            originalPrice: product?.price || null,
            discount: product?.discount || null
          })
        } else {
          setError('No auction orders found')
        }
      } catch (err) {
        console.error('Error fetching auction order:', err)
        setError(err.message || 'Failed to load auction details')
      } finally {
        setLoading(false)
      }
    }
    
    fetchLatestAuctionOrder()
  }, [auctionItem])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mb-4"></div>
          <p className="text-gray-600">Loading auction details...</p>
        </div>
      </div>
    )
  }

  if (error && !auctionItem) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-4">
          <FaTimes className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Auction</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={onNavigateToHome}
            className="px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity"
            style={{ backgroundColor: 'rgb(34, 197, 94)', color: 'white' }}
          >
            Go to Home
          </button>
        </div>
      </div>
    )
  }

  if (!auctionItem) {
    return null
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 bg-white border-b border-gray-200 z-50 shadow-sm">
        <div className="container mx-auto px-4 py-4">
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
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaTimes className="hidden" aria-hidden="true" />
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor"><path d="M15 19l-7-7 7-7"/></svg>
              </button>
              <div 
                onClick={onNavigateToHome}
                className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity duration-200"
                style={{ height: '60px', overflow: 'visible' }}
              >
                <img 
                  src={appLogo} 
                  alt="SPORTIFY Logo" 
                  className="object-contain"
                  style={{ 
                    height: '50px',
                    maxHeight: '50px',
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

            {/* Search Bar */}
            <div className="flex-1 mx-8 max-w-2xl hidden md:block">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search for items..."
                  className="w-full px-4 py-2 pl-10 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
                  style={{ borderColor: 'rgb(34, 197, 94)' }}
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = 'none'
                    e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                  }}
                />
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              </div>
            </div>

            {/* Right Icons */}
            <div className="flex items-center gap-4">
              {/* Notifications */}
              <div className="relative">
                <div 
                  className="cursor-pointer relative"
                  onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                >
                  <FaBell 
                    className="h-7 w-7 hover:opacity-80 transition-opacity"
                    style={{ color: 'rgb(34, 197, 94)' }}
                  />
                  {notificationCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                      {notificationCount}
                    </span>
                  )}
                </div>
                <NotificationPanel
                  isOpen={showNotificationPanel}
                  onClose={() => setShowNotificationPanel(false)}
                  notifications={notifications}
                  onNotificationClick={onNotificationClick}
                />
              </div>

              {/* Shopping Cart */}
              <div className="relative cursor-pointer" onClick={onNavigateToCart}>
                <FaShoppingCart 
                  className="h-7 w-7 hover:opacity-80 transition-opacity"
                  style={{ color: 'rgb(34, 197, 94)' }}
                />
                {getCartCount() > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                    {getCartCount()}
                  </span>
                )}
              </div>

              {/* Profile */}
              <div className="cursor-pointer" onClick={onNavigateToAccountSettings}>
                <FaUser 
                  className="h-7 w-7 hover:opacity-80 transition-opacity"
                  style={{ color: 'rgb(34, 197, 94)' }}
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Congratulations Banner */}
      <div 
        className="text-white py-8 shadow-lg"
        style={{ backgroundColor: 'rgb(34, 197, 94)' }}
      >
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center gap-4">
            <div className="flex-shrink-0">
              <div className="relative">
                <HiSparkles className="w-10 h-10 text-white animate-pulse" />
                <FaTrophy className="w-8 h-8 text-yellow-300 absolute top-1 left-1" />
              </div>
            </div>
            <div className="text-center">
              <h2 className="text-3xl font-bold mb-1">Congratulations! You've Won This Auction!</h2>
              <p className="text-green-100 text-sm">Your winning bid has been secured</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Product Image */}
          <div className="bg-gray-100 rounded-lg overflow-hidden shadow-lg border border-gray-200">
            {auctionItem.imageUrl ? (
              <img
                src={auctionItem.imageUrl}
                alt={auctionItem.title}
                className="w-full h-full object-cover min-h-[400px]"
                onError={(e) => {
                  e.target.style.display = 'none'
                  const fallback = e.target.nextElementSibling
                  if (fallback) {
                    fallback.style.display = 'flex'
                  }
                }}
              />
            ) : null}
            <div 
              className={`${auctionItem.imageUrl ? 'hidden' : 'flex'} items-center justify-center w-full min-h-[400px] bg-gradient-to-br from-gray-100 to-gray-200`}
            >
              <div className="text-center">
                <FaShoppingCart className="w-16 h-16 text-gray-400 mx-auto mb-2" />
                <span className="text-gray-500 font-medium">Product Image</span>
              </div>
            </div>
          </div>

          {/* Product Details */}
          <div className="flex flex-col">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">{auctionItem.title}</h1>
            
            {/* Seller Info */}
            {auctionItem.seller && (
              <div className="mb-4">
                <p className="text-sm text-gray-500 mb-1">Sold by</p>
                <p className="text-base font-semibold text-gray-900">{auctionItem.seller}</p>
              </div>
            )}
            
            <div className="flex items-center gap-6 mb-6 flex-wrap">
              {auctionItem.rating !== null && (
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <FaStar className="w-5 h-5 text-yellow-400 fill-current" />
                    <span className="text-gray-700 font-semibold">
                      {typeof auctionItem.rating === 'number' ? auctionItem.rating.toFixed(1) : auctionItem.rating}
                    </span>
                  </div>
                  <span className="text-gray-500 text-sm">
                    ({(auctionItem.reviews ?? 0).toLocaleString()} {auctionItem.reviews === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
              )}
              {auctionItem.location && auctionItem.location !== 'Unknown' && (
                <div className="flex items-center gap-2 text-gray-600">
                  <FaMapMarkerAlt className="w-5 h-5" />
                  <span className="text-sm">{auctionItem.location}</span>
                </div>
              )}
            </div>

            {/* Price Section */}
            <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <p className="text-sm text-gray-500 mb-1">Winning Bid Amount</p>
              <p 
                className="text-4xl font-bold mb-2"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                {auctionItem.price}
              </p>
              {auctionItem.originalPrice && (
                <div className="flex items-center gap-2">
                  <p className="text-sm text-gray-500 line-through">
                    ${typeof auctionItem.originalPrice === 'number' ? auctionItem.originalPrice.toFixed(2) : auctionItem.originalPrice}
                  </p>
                  {auctionItem.discount && (
                    <span className="text-sm font-semibold text-green-600">
                      {typeof auctionItem.discount === 'object' && auctionItem.discount.value
                        ? `-${auctionItem.discount.value}%`
                        : auctionItem.discount
                      }
                    </span>
                  )}
                </div>
              )}
              {auctionItem.orderDate && (
                <p className="text-xs text-gray-500 mt-2">
                  Won on {new Date(auctionItem.orderDate).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 mb-8">
              <button
                onClick={onPayNow}
                className="flex-1 flex items-center justify-center gap-2 text-white py-3 px-6 rounded-lg font-semibold hover:opacity-90 transition-opacity shadow-md hover:shadow-lg"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                <FaCreditCard className="w-5 h-5" />
                Pay Now
              </button>
              <button
                onClick={onContactSeller}
                className="flex-1 flex items-center justify-center gap-2 border-2 text-gray-700 py-3 px-6 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
                style={{ borderColor: 'rgb(34, 197, 94)', color: 'rgb(34, 197, 94)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'white'
                }}
              >
                <FaUser className="w-5 h-5" />
                Contact Seller
              </button>
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-start gap-3 p-4 bg-gray-50 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                <div className="flex-shrink-0">
                  <FaTruck 
                    className="w-6 h-6"
                    style={{ color: 'rgb(34, 197, 94)' }}
                  />
                </div>
                <div>
                  <p className="font-semibold text-gray-900 mb-1">Free Shipping</p>
                  <p className="text-sm text-gray-600">2-4 business days</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 bg-gray-50 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                <div className="flex-shrink-0">
                  <FaCreditCard 
                    className="w-6 h-6"
                    style={{ color: 'rgb(34, 197, 94)' }}
                  />
                </div>
                <div>
                  <p className="font-semibold text-gray-900 mb-1">Secure Payment</p>
                  <p className="text-sm text-gray-600">Multiple options</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 bg-gray-50 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                <div className="flex-shrink-0">
                  <FaShieldAlt 
                    className="w-6 h-6"
                    style={{ color: 'rgb(34, 197, 94)' }}
                  />
                </div>
                <div>
                  <p className="font-semibold text-gray-900 mb-1">Buyer Protection</p>
                  <p className="text-sm text-gray-600">Full refund if needed</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-800 border-t border-gray-700 mt-12">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Help & Support */}
            <div>
              <h5 className="font-semibold mb-4 text-white">Help & Support</h5>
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
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Returns
                  </a>
                </li>
              </ul>
            </div>

            {/* About Sportify */}
            <div>
              <h5 className="font-semibold mb-4 text-white">About Sportify</h5>
              <ul className="space-y-2 text-gray-300">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    About Us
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
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Blog
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h5 className="font-semibold mb-4 text-white">Legal</h5>
              <ul className="space-y-2 text-gray-300">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Terms & Conditions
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
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Security
                  </a>
                </li>
              </ul>
            </div>

            {/* Follow Us */}
            <div>
              <h5 className="font-semibold mb-4 text-white">Follow Us</h5>
              <div className="flex gap-4">
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="Facebook"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </a>
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="Twitter"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                  </svg>
                </a>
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
              </div>
            </div>
          </div>

          <div className="border-t border-gray-700 pt-8 text-center text-gray-400">
            <p>© 2024 Sportify. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default AuctionWinPage
