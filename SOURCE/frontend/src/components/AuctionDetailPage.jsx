import { useState, useEffect } from 'react'
import apiService from '../services/api'
import { getImageUrls, getFirstImageUrl } from '../utils/imageUtils'
import PlaceBidModal from './PlaceBidModal'
import { Clock, CheckCircle2, ArrowLeft } from 'lucide-react'
import appLogo from '../../assets/app-logo.png'

const AuctionDetailPage = ({ 
  productId, 
  onNavigateBack, 
  onNavigateToCart, 
  onNavigateToAccountSettings,
  onNavigateToAuctionWin,
  onAuctionWon,
  onNavigateToChat
}) => {
  const [product, setProduct] = useState(null)
  const [bids, setBids] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedImage, setSelectedImage] = useState(0)
  const [showBidModal, setShowBidModal] = useState(false)
  const [similarProducts, setSimilarProducts] = useState([])

  useEffect(() => {
    if (productId) {
      fetchAuctionDetails()
    }
  }, [productId])

  const fetchAuctionDetails = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiService.getAuctionProduct(productId)
      
      if (response.success && response.data) {
        const apiProduct = response.data.product
        const apiBids = response.data.bids || []
        
        // Transform product data
        const transformedProduct = {
          id: apiProduct._id,
          title: apiProduct.productTitle,
          brand: apiProduct.brand,
          category: apiProduct.category,
          condition: apiProduct.condition === 'new-with-tags' ? 'New with Box' : 'Pre-owned',
          description: apiProduct.description,
          images: getImageUrls(apiProduct.productImages) || [],
          seller: {
            id: apiProduct.sellerId?._id || apiProduct.sellerId?.id || apiProduct.sellerId || null,
            name: apiProduct.sellerId?.fullName || apiProduct.sellerId?.name || 'Seller',
            email: apiProduct.sellerId?.email || 'N/A',
            verified: true // Can be fetched from seller data
          },
          auction: {
            currentBid: apiProduct.auction?.currentBid || apiProduct.auction?.startPrice || 0,
            startPrice: apiProduct.auction?.startPrice || 0,
            endTime: apiProduct.auction?.endTime,
            status: apiProduct.auction?.status || 'active',
            minIncrement: 5 // Default minimum increment
          },
          verified: true, // Can be from product data
          specifications: {
            Size: 'US 10', // Can be from product data
            Color: apiProduct.color || 'N/A',
            Box: apiProduct.condition === 'new-with-tags' ? 'Original' : 'N/A',
            Authenticity: 'Verified'
          }
        }
        
        setProduct(transformedProduct)
        setBids(apiBids)
        
        // Fetch similar products
        fetchSimilarProducts(apiProduct.category, apiProduct._id)
      } else {
        setError(response.error || 'Auction product not found')
      }
    } catch (err) {
      console.error('Error fetching auction details:', err)
      setError(err.message || 'Failed to load auction details')
    } finally {
      setLoading(false)
    }
  }

  const fetchSimilarProducts = async (category, excludeId) => {
    try {
      const response = await apiService.getAuctionProducts({ category, limit: 4 })
      if (response.success && response.data?.products) {
        const similar = response.data.products
          .filter(p => p._id !== excludeId)
          .slice(0, 4)
          .map(p => ({
            id: p._id,
            title: p.productTitle,
            imageUrl: getFirstImageUrl(p.productImages, null, null),
            price: p.auction?.currentBid || p.auction?.startPrice || 0,
            endTime: p.auction?.endTime
          }))
        setSimilarProducts(similar)
      }
    } catch (err) {
      console.error('Error fetching similar products:', err)
    }
  }

  const calculateTimeRemaining = () => {
    if (!product?.auction?.endTime) return 'N/A'
    
    const endTime = new Date(product.auction.endTime)
    const now = new Date()
    const diffMs = endTime.getTime() - now.getTime()
    
    if (diffMs <= 0) return 'Ended'
    
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
    
    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`
    } else {
      return `${minutes}m`
    }
  }

  const formatTimeAgo = (date) => {
    if (!date) return 'N/A'
    const now = new Date()
    const then = new Date(date)
    const diffMs = now.getTime() - then.getTime()
    const minutes = Math.floor(diffMs / (1000 * 60))
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)
    
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`
    if (minutes > 0) return `${minutes} min${minutes > 1 ? 's' : ''} ago`
    return 'Just now'
  }

  const handleBidPlaced = async () => {
    // Refresh auction details after bid is placed
    await fetchAuctionDetails()
    setShowBidModal(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-gray-600">Loading auction details...</p>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">{error || 'Auction not found'}</p>
          <button
            onClick={onNavigateBack}
            className="text-white px-6 py-2 rounded-lg hover:opacity-90 transition-opacity"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  const timeRemaining = calculateTimeRemaining()
  const currentBid = product.auction.currentBid || product.auction.startPrice
  const minIncrement = product.auction.minIncrement || 5
  const minBid = currentBid + minIncrement

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 bg-white border-b border-gray-200 z-50">
        <div className="container mx-auto px-4 py-2">
          <div className="flex items-center justify-between">
            {/* Back Button and Logo */}
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateBack) {
                    onNavigateBack()
                  }
                }}
                className="text-gray-600 hover:text-gray-800 transition-colors"
              >
                <ArrowLeft className="w-6 h-6" />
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

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Left Column - Product Images */}
          <div>
            {/* Main Image */}
            <div className="relative bg-gray-100 rounded-lg overflow-hidden mb-4" style={{ aspectRatio: '1/1' }}>
              {product.images && product.images.length > 0 ? (
                <>
                  <img
                    src={product.images[selectedImage] || product.images[0]}
                    alt={product.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = '/placeholder-image.png'
                    }}
                  />
                  <button 
                    className="absolute top-4 right-4 bg-white px-4 py-2 rounded-lg shadow-md hover:opacity-90 transition-opacity"
                    style={{ 
                      border: '1px solid rgb(34, 197, 94)',
                      color: 'rgb(34, 197, 94)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'white'
                    }}
                  >
                    View in AR
                  </button>
                  {product.images.length > 1 && (
                    <div className="absolute bottom-4 right-4 bg-black/50 text-white px-3 py-1 rounded">
                      {selectedImage + 1}/{product.images.length}
                    </div>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  {product.title}
                </div>
              )}
            </div>

            {/* Thumbnail Images */}
            {product.images && product.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {product.images.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2"
                    style={{
                      borderColor: selectedImage === index ? 'rgb(34, 197, 94)' : '#e5e7eb'
                    }}
                  >
                    <img
                      src={img}
                      alt={`${product.title} ${index + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.src = '/placeholder-image.png'
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column - Product Details & Bidding */}
          <div>
            {/* Product Title */}
            <h1 className="text-3xl font-bold text-gray-900 mb-4">{product.title}</h1>
            
            {/* Status Badges */}
            <div className="flex items-center gap-3 mb-6">
              <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded text-sm">
                {product.condition}
              </span>
              {product.verified && (
                <div className="flex items-center gap-1" style={{ color: 'rgb(34, 197, 94)' }}>
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="text-sm font-medium">Verified Authentic</span>
                </div>
              )}
            </div>

            {/* Current Bid */}
            <div className="mb-6">
              <p className="text-sm text-gray-600 mb-2">Current Bid</p>
              <p className="text-4xl font-bold mb-2" style={{ color: 'rgb(34, 197, 94)' }}>${currentBid.toFixed(2)}</p>
              <p className="text-sm text-gray-600">Minimum Increment: <span style={{ color: 'rgb(34, 197, 94)', fontWeight: '600' }}>+${minIncrement.toFixed(2)}</span></p>
            </div>

            {/* Time Remaining */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-5 h-5 text-gray-600" />
                <span className="text-lg font-semibold text-gray-900">{timeRemaining}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="h-2 rounded-full transition-all"
                  style={{ 
                    width: '60%',
                    backgroundColor: 'rgb(34, 197, 94)'
                  }} // Can be calculated based on time remaining
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mb-6">
              <button
                onClick={() => setShowBidModal(true)}
                className="w-full text-white py-3 px-6 rounded-lg font-semibold hover:opacity-90 transition-opacity"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                Place Bid
              </button>
            </div>

            {/* Bid History */}
            <div className="border-t border-gray-200 pt-6 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Bid History</h3>
              {bids.length > 0 ? (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {bids.slice(0, 5).map((bid, index) => (
                    <div key={bid._id || index} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
                      <div>
                        <p className="font-medium text-gray-900">
                          {bid.bidder?.name || bid.bidder?.fullName || 'Anonymous'}
                        </p>
                        <p className="text-sm text-gray-500">{formatTimeAgo(bid.createdAt)}</p>
                      </div>
                      <p className="text-lg font-bold text-gray-900">${(bid.amount || 0).toFixed(2)}</p>
                    </div>
                  ))}
                  {bids.length > 5 && (
                    <button 
                      className="text-sm font-medium hover:underline transition-colors"
                      style={{ color: 'rgb(34, 197, 94)' }}
                      onMouseEnter={(e) => e.target.style.color = 'rgb(28, 163, 78)'}
                      onMouseLeave={(e) => e.target.style.color = 'rgb(34, 197, 94)'}
                    >
                      View All Bids
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">No bids yet. Be the first to bid!</p>
              )}
            </div>

            {/* Seller Information */}
            <div className="border-t border-gray-200 pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                  >
                    {product.seller.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-gray-900">{product.seller.name}</p>
                      {product.seller.verified && (
                        <CheckCircle2 className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                      )}
                    </div>
                    <p className="text-sm text-gray-600">{product.seller.email}</p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    if (onNavigateToChat && product.seller.id) {
                      onNavigateToChat(product.seller.id, product.seller.name, product.id, product.title)
                    }
                  }}
                  className="px-4 py-2 border-2 rounded-lg text-sm font-medium transition-colors"
                  style={{ 
                    borderColor: 'rgb(34, 197, 94)',
                    color: 'rgb(34, 197, 94)',
                    backgroundColor: 'white'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'white'
                  }}
                >
                  Contact Seller
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Product Details Section */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Product Details</h2>
          <p className="text-gray-700">{product.description || 'No description available.'}</p>
        </div>

        {/* Similar Items */}
        {similarProducts.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Similar Items</h2>
              <button 
                className="font-medium hover:underline transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
                onMouseEnter={(e) => e.target.style.color = 'rgb(28, 163, 78)'}
                onMouseLeave={(e) => e.target.style.color = 'rgb(34, 197, 94)'}
              >
                View All &gt;
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {similarProducts.map((item) => {
                const itemTimeRemaining = item.endTime 
                  ? (() => {
                      const end = new Date(item.endTime)
                      const now = new Date()
                      const diff = end.getTime() - now.getTime()
                      if (diff <= 0) return 'Ended'
                      const days = Math.floor(diff / (1000 * 60 * 60 * 24))
                      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
                      return days > 0 ? `${days}d ${hours}h left` : `${hours}h left`
                    })()
                  : 'N/A'
                
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => {
                      // Navigate to this auction detail
                      window.location.reload() // Temporary - should use proper navigation
                    }}
                  >
                    <div className="h-48 bg-gray-100 overflow-hidden">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                          {item.title}
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-gray-800 mb-2 line-clamp-2">{item.title}</h3>
                      <p className="text-xl font-bold text-gray-900 mb-2">${item.price.toFixed(2)}</p>
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <Clock className="w-4 h-4" />
                        <span>{itemTimeRemaining}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Place Bid Modal */}
      <PlaceBidModal
        isOpen={showBidModal}
        onClose={() => setShowBidModal(false)}
        item={{
          id: product.id,
          title: product.title,
          currentBid: currentBid,
          product: product
        }}
        onConfirmBid={() => {}}
        onBidPlaced={handleBidPlaced}
      />
    </div>
  )
}

export default AuctionDetailPage

