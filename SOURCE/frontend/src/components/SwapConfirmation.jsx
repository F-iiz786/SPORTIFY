import { useState, useEffect } from 'react'
import { 
  FaShoppingCart, 
  FaUser, 
  FaCheckCircle,
  FaExchangeAlt,
  FaSpinner,
  FaExclamationCircle,
  FaArrowRight,
  FaArrowLeft,
  FaHome,
  FaSearch,
  FaStar,
  FaTwitter,
  FaFacebook,
  FaLinkedin,
  FaChartBar,
  FaTag
} from 'react-icons/fa'
import apiService from '../services/api'
import { useCart } from '../context/CartContext'
import appLogo from '../../assets/app-logo.png'

const SwapConfirmation = ({ 
  swapDetails,
  offerId,
  onNavigateToHome, 
  onNavigateToCart, 
  onNavigateToAccountSettings,
  onNavigateToExchangePortal,
  onNavigateToTrackSwap
}) => {
  const { getCartCount } = useCart()
  const [swapData, setSwapData] = useState(swapDetails || null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (swapDetails) {
      setSwapData(swapDetails)
      return
    }
    const initFromOffer = async () => {
      if (!offerId) return
      try {
        setLoading(true)
        setError(null)
        const resp = await apiService.getExchangeOfferById(offerId)
        const offer = resp?.data?.offer || resp?.offer || (resp?.success ? resp?.data : null)
        if (!offer) {
          setError('Failed to load offer')
          setLoading(false)
          return
        }
        const currentUserId = localStorage.getItem('sportify_user_id')
        const isReceived = String(offer.toUserId?._id || offer.toUserId) === String(currentUserId)
        const offered = offer.offeredProductId || offer.offeredProduct
        const requested = offer.requestedProductId || offer.requestedProduct
        const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
        const mkUrl = (img) => img?.url || (img?.path ? `${base}${img.path}` : (img?.filename ? `${base}/uploads/exchange/${img.filename}` : '/placeholder-image.png'))
        const yourP = isReceived ? requested : offered
        const theirP = isReceived ? offered : requested
        setSwapData({
          yourItem: {
            name: yourP?.title || 'Product',
            brand: yourP?.brand || 'N/A',
            imageUrl: mkUrl(yourP?.images?.[0])
          },
          theirItem: {
            name: theirP?.title || 'Product',
            brand: theirP?.brand || 'N/A',
            imageUrl: mkUrl(theirP?.images?.[0])
          },
          referenceId: offer._id || offer.id
        })
      } catch (e) {
        setError(e.message || 'Failed to load offer')
      } finally {
        setLoading(false)
      }
    }
    initFromOffer()
  }, [swapDetails, offerId])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Back + Logo */}
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateToExchangePortal) {
                    onNavigateToExchangePortal()
                  } else if (onNavigateToHome) {
                    onNavigateToHome()
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="h-5 w-5" />
              </button>
              <div 
                onClick={onNavigateToHome}
                className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity duration-200"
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
              <div className="relative cursor-pointer" onClick={onNavigateToCart}>
                <FaShoppingCart className="h-7 w-7" style={{ color: 'rgb(34, 197, 94)' }} />
                {getCartCount() > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                    {getCartCount()}
                  </span>
                )}
              </div>
              <div className="cursor-pointer" onClick={onNavigateToAccountSettings}>
                <FaUser className="h-7 w-7" style={{ color: 'rgb(34, 197, 94)' }} />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Confirmation Section */}
        <div className="text-center mb-12">
          {/* Success Checkmark */}
          <div className="flex justify-center mb-6 animate-fade-in">
            <div className="w-24 h-24 rounded-full flex items-center justify-center shadow-lg" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
              <FaCheckCircle className="w-12 h-12" style={{ color: 'rgb(34, 197, 94)' }} />
            </div>
          </div>

          {/* Thank You Message */}
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Thank You for Your Exchange!
          </h2>
          <p className="text-xl text-gray-600 mb-2">
            Your swap request has been confirmed
          </p>
          <p className="text-gray-500">
            You're helping make sports accessible to everyone.
          </p>
        </div>

        {/* Exchange Details Card */}
        <div className="bg-white rounded-lg shadow-xl border border-gray-200 p-6 mb-8">
          {loading && (
            <div className="text-center py-6 text-gray-500 flex items-center justify-center gap-2">
              <FaSpinner className="w-5 h-5 animate-spin" style={{ color: 'rgb(34, 197, 94)' }} />
              <span>Loading swap details...</span>
            </div>
          )}
          {error && !swapData && (
            <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg flex items-start gap-3">
              <FaExclamationCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}
          {swapData && (
            <div className="flex items-center gap-6">
              {/* Your Item Image */}
              <div className="flex-shrink-0">
                <div className="w-24 h-24 rounded-lg overflow-hidden border-2 border-gray-200 shadow-md">
                  <img
                    src={swapData.yourItem.imageUrl || '/placeholder-image.png'}
                    alt={swapData.yourItem.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = '/placeholder-image.png'
                    }}
                  />
                </div>
                <p className="text-xs text-gray-600 mt-2 text-center max-w-[96px] truncate">{swapData.yourItem.name}</p>
              </div>

              {/* Swap Arrow */}
              <div className="flex-shrink-0">
                <FaExchangeAlt className="w-8 h-8" style={{ color: 'rgb(34, 197, 94)' }} />
              </div>

              {/* Their Item Image */}
              <div className="flex-shrink-0">
                <div className="w-24 h-24 rounded-lg overflow-hidden border-2 border-gray-200 shadow-md">
                  <img
                    src={swapData.theirItem.imageUrl || '/placeholder-image.png'}
                    alt={swapData.theirItem.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = '/placeholder-image.png'
                    }}
                  />
                </div>
                <p className="text-xs text-gray-600 mt-2 text-center max-w-[96px] truncate">{swapData.theirItem.name}</p>
              </div>

              {/* Details */}
              <div className="flex-1">
                <div className="mb-3">
                  <p className="text-sm text-gray-600 mb-1">You're exchanging:</p>
                  <h3 className="font-semibold text-gray-900 mb-2">{swapData.yourItem.name}</h3>
                  <p className="text-sm text-gray-600 mb-1">for</p>
                  <h3 className="font-semibold text-gray-900">{swapData.theirItem.name}</h3>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <FaTag className="w-4 h-4 text-gray-500" />
                  <span className="inline-block text-white px-3 py-1 rounded-full text-sm font-medium shadow-md" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                    Swap Confirmed
                  </span>
                </div>
                <p className="text-xs text-gray-600">
                  Reference ID: {swapData.referenceId || 'N/A'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mb-12">
          <button
            onClick={onNavigateToTrackSwap}
            className="flex-1 text-white py-3 px-6 rounded-lg font-medium transition-opacity shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
          >
            <FaExchangeAlt className="w-5 h-5" />
            Track Swap
          </button>
          <button
            onClick={onNavigateToExchangePortal}
            className="flex-1 bg-white border-2 px-6 py-3 rounded-lg font-medium hover:bg-opacity-10 transition-colors flex items-center justify-center gap-2"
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
            <FaSearch className="w-5 h-5" />
            View Other Items
          </button>
        </div>

        {/* Spread the Word Section */}
        <div className="text-center mb-12">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Spread the Word!</h3>
          <div className="flex justify-center gap-6">
            <a
              href="#"
              className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center hover:opacity-80 transition-opacity shadow-md hover:shadow-lg"
              aria-label="Share on Twitter"
            >
              <FaTwitter className="w-6 h-6 text-white" />
            </a>
            <a
              href="#"
              className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center hover:opacity-80 transition-opacity shadow-md hover:shadow-lg"
              aria-label="Share on Facebook"
            >
              <FaFacebook className="w-6 h-6 text-white" />
            </a>
            <a
              href="#"
              className="w-12 h-12 rounded-full bg-blue-700 flex items-center justify-center hover:opacity-80 transition-opacity shadow-md hover:shadow-lg"
              aria-label="Share on LinkedIn"
            >
              <FaLinkedin className="w-6 h-6 text-white" />
            </a>
          </div>
        </div>

        {/* What's Next Section */}
        <div className="mb-12">
          <h3 className="text-2xl font-bold text-gray-900 text-center mb-8">What's Next?</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Track Your Impact */}
            <div 
              onClick={onNavigateToTrackSwap}
              className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow cursor-pointer border border-gray-200"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg flex items-center justify-center shadow-md" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                  <FaChartBar className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1">Track Your Impact</h4>
                  <p className="text-sm text-gray-600">Monitor your exchange status</p>
                </div>
              </div>
            </div>

            {/* Browse More Items */}
            <div 
              onClick={onNavigateToExchangePortal}
              className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow cursor-pointer border border-gray-200"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg flex items-center justify-center shadow-md" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                  <FaSearch className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1">Browse More Items</h4>
                  <p className="text-sm text-gray-600">Find other items to exchange</p>
                </div>
              </div>
            </div>

            {/* Explore Similar Causes */}
            <div 
              onClick={onNavigateToExchangePortal}
              className="md:col-span-2 md:mx-auto md:max-w-md bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow cursor-pointer border border-gray-200"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg flex items-center justify-center shadow-md" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                  <FaStar className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1">Explore Similar Swaps</h4>
                  <p className="text-sm text-gray-600">Discover more exchange opportunities</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-800 text-white mt-12">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Sportify */}
            <div>
              <h5 className="font-semibold mb-4">Sportify</h5>
              <p className="text-gray-300 text-sm">Making sports accessible to everyone.</p>
            </div>

            {/* Quick Links */}
            <div>
              <h5 className="font-semibold mb-4">Quick Links</h5>
              <ul className="space-y-2 text-sm text-gray-300">
                <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-white transition-colors">How It Works</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Success Stories</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
              </ul>
            </div>

            {/* Support */}
            <div>
              <h5 className="font-semibold mb-4">Support</h5>
              <ul className="space-y-2 text-sm text-gray-300">
                <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Safety Center</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Community Guidelines</a></li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h5 className="font-semibold mb-4">Legal</h5>
              <ul className="space-y-2 text-sm text-gray-300">
                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Cookie Policy</a></li>
              </ul>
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

export default SwapConfirmation
