import { 
  FaShoppingCart, 
  FaUser, 
  FaCheckCircle,
  FaSpinner,
  FaHome,
  FaExchangeAlt,
  FaTag,
  FaInfoCircle,
  FaArrowLeft
} from 'react-icons/fa'
import { useCart } from '../context/CartContext'
import { useEffect, useState } from 'react'
import apiService from '../services/api'
import appLogo from '../../assets/app-logo.png'

const MarketplaceSuccess = ({
  listingData,
  onNavigateToHome,
  onNavigateToCart,
  onNavigateToAccountSettings,
  onNavigateToExchangePortal
}) => {
  const { getCartCount } = useCart()
  const [listing, setListing] = useState(listingData || null)
  const [loading, setLoading] = useState(!listingData)

  useEffect(() => {
    const fetchLatestListing = async () => {
      if (listing || listingData) {
        setLoading(false)
        return
      }
      
      setLoading(true)
      try {
        const resp = await apiService.getMarketplaceListings(null, 1, 1)
        const items = resp?.data?.products || resp?.products || resp?.data?.listings || resp?.listings || []
        if (items.length > 0) {
          const p = items[0]
          setListing({
            id: p._id || p.id,
            title: p.title || p.name || 'Product',
            sportType: p.sportType || p.sport || 'Unknown',
            condition: p.condition || 'Unknown',
            description: p.description || null,
            photos: p.productImages || p.images || [],
            createdAt: p.createdAt || new Date().toISOString()
          })
        } else {
          setListing(null)
        }
      } catch (error) {
        console.error('Failed to fetch listing:', error)
        setListing(null)
      } finally {
        setLoading(false)
      }
    }
    fetchLatestListing()
  }, [listingData])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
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
                <FaArrowLeft className="w-5 h-5" />
              </button>
            {/* Logo */}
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
      <div className="container mx-auto px-4 py-12 max-w-2xl">
        <div className="bg-white rounded-lg shadow-xl border border-gray-200 p-8 text-center">
          {/* Success Checkmark */}
          <div className="flex justify-center mb-6 animate-fade-in">
            <div className="w-24 h-24 rounded-full flex items-center justify-center shadow-lg" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
              <FaCheckCircle className="w-12 h-12" style={{ color: 'rgb(34, 197, 94)' }} />
            </div>
          </div>

          {/* Success Message */}
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Added on Marketplace!
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Your item is now listed and waiting for offers
          </p>

          {/* Listing Details */}
          <div className="bg-gray-50 rounded-lg p-6 mb-8 text-left border border-gray-200">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <FaTag className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
              Listing Details
            </h3>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <FaSpinner className="w-6 h-6 animate-spin" style={{ color: 'rgb(34, 197, 94)' }} />
                <span className="ml-3 text-gray-600">Loading listing details...</span>
              </div>
            ) : listing ? (
              <div className="space-y-3 text-sm">
                {listing.title && (
                  <p className="text-gray-700">
                    <span className="font-medium">Title:</span> {listing.title}
                  </p>
                )}
                <p className="text-gray-700">
                  <span className="font-medium">Sport Type:</span> {listing.sportType}
                </p>
                <p className="text-gray-700">
                  <span className="font-medium">Condition:</span> {listing.condition}
                </p>
                {listing.description && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <p className="text-xs font-medium text-gray-700 mb-1">Description:</p>
                    <p className="text-xs text-gray-600">{listing.description}</p>
                  </div>
                )}
                {listing.id && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <p className="text-xs font-medium text-gray-700 mb-1">Listing ID:</p>
                    <p className="text-xs font-mono text-gray-600">{listing.id}</p>
                  </div>
                )}
                {listing.photos && listing.photos.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <p className="text-xs font-medium text-gray-700 mb-2">Photos:</p>
                    <div className="flex gap-2 flex-wrap">
                      {listing.photos.slice(0, 3).map((photo, index) => (
                        <img
                          key={index}
                          src={photo.url || photo.path || photo}
                          alt={`Listing photo ${index + 1}`}
                          className="w-16 h-16 object-cover rounded border border-gray-200"
                          onError={(e) => {
                            e.target.style.display = 'none'
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-gray-700 text-center py-4">Listing details will appear here once available.</p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={onNavigateToExchangePortal}
              className="flex-1 text-white py-3 px-6 rounded-lg font-medium transition-opacity shadow-md hover:shadow-lg flex items-center justify-center gap-2"
              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
            >
              <FaExchangeAlt className="w-5 h-5" />
              View Marketplace
            </button>
            <button
              onClick={onNavigateToHome}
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
              <FaHome className="w-5 h-5" />
              Go to Home
            </button>
          </div>

          {/* Info Message */}
          <div className="mt-8 p-4 bg-blue-50 border-l-4 border-blue-500 rounded-lg text-left">
            <div className="flex items-start gap-3">
              <FaInfoCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-blue-800 mb-1">What happens next?</p>
                <p className="text-sm text-blue-700">
                  Other users will be able to see your listing and make exchange offers. You'll receive notifications when someone is interested in your item.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MarketplaceSuccess
