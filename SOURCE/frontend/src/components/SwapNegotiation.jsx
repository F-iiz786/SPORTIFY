import { useState, useEffect } from 'react'
import apiService from '../services/api'
import ExchangeChat from './ExchangeChat'
import appLogo from '../../assets/app-logo.png'
import { FaUser, FaSearch, FaArrowLeft } from 'react-icons/fa'

const SwapNegotiation = ({ 
  yourItem, 
  theirItem, 
  offerId,
  otherUserId: initialOtherUserId,
  otherUserName: initialOtherUserName,
  onNavigateToHome, 
  onNavigateToCart, 
  onNavigateToAccountSettings,
  onConfirmSwap,
  onReportIssue,
  onNavigateToChat
}) => {
  const [yourItemData, setYourItemData] = useState(yourItem || null)
  const [theirItemData, setTheirItemData] = useState(theirItem || null)
  const [otherUserId, setOtherUserId] = useState(initialOtherUserId || null)
  const [otherUserName, setOtherUserName] = useState(initialOtherUserName || null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [myMarketplaceItems, setMyMarketplaceItems] = useState([])
  const [selectedMyItemId, setSelectedMyItemId] = useState(null)
  const [loadingMyItems, setLoadingMyItems] = useState(false)

  // Fetch user's marketplace items
  useEffect(() => {
    const fetchMyMarketplaceItems = async () => {
      try {
        setLoadingMyItems(true)
        const response = await apiService.getMyExchangeProducts('available')
        if (response.success && response.data) {
          const items = response.data.products || []
          setMyMarketplaceItems(items)
          
          // Set initial selected item if yourItem has a productId
          if (yourItem?.productId && items.length > 0) {
            const foundItem = items.find(item => item._id === yourItem.productId)
            if (foundItem) {
              setSelectedMyItemId(foundItem._id)
              updateYourItemData(foundItem)
            } else if (items.length > 0) {
              // If the initial item is not found, select the first one
              setSelectedMyItemId(items[0]._id)
              updateYourItemData(items[0])
            }
          } else if (items.length > 0) {
            // If no initial item, select the first one
            setSelectedMyItemId(items[0]._id)
            updateYourItemData(items[0])
          }
        }
      } catch (error) {
        console.error('Failed to fetch marketplace items:', error)
      } finally {
        setLoadingMyItems(false)
      }
    }
    
    if (!offerId) {
      fetchMyMarketplaceItems()
    }
  }, [])

  // Update their item data from theirItem prop
  useEffect(() => {
    if (theirItem?.product) {
      const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
      const imgUrl = (img) => img?.url || (img?.path ? `${base}${img.path}` : (img?.filename ? `${base}/uploads/exchange/${img.filename}` : '/placeholder-image.png'))
      const product = theirItem.product
      setTheirItemData({
        name: product.title || theirItem.name || 'Product',
        price: product.price ? `₦${Number(product.price).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'N/A',
        rating: product.rating || 0,
        imageUrl: imgUrl(product.images?.[0]) || theirItem.imageUrl || '/placeholder-image.png',
        productId: product._id
      })
      
      // Extract other user info from product
      if (product.userId) {
        setOtherUserId(product.userId._id || product.userId)
        setOtherUserName(product.userId.fullName || null)
      }
    } else if (theirItem && !theirItemData) {
      // Fallback to existing theirItem data
      setTheirItemData({
        name: theirItem.name || 'Product',
        price: 'N/A',
        rating: 0,
        imageUrl: theirItem.imageUrl || '/placeholder-image.png'
      })
    }
  }, [theirItem])

  const updateYourItemData = (product) => {
    const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
    const imgUrl = (img) => img?.url || (img?.path ? `${base}${img.path}` : (img?.filename ? `${base}/uploads/exchange/${img.filename}` : '/placeholder-image.png'))
    setYourItemData({
      name: product.title || 'Product',
      price: product.price ? `₦${Number(product.price).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'N/A',
      rating: product.rating || 0,
      imageUrl: imgUrl(product.images?.[0]) || '/placeholder-image.png',
      productId: product._id
    })
  }

  const handleMyItemChange = (itemId) => {
    setSelectedMyItemId(itemId)
    const selectedItem = myMarketplaceItems.find(item => item._id === itemId)
    if (selectedItem) {
      updateYourItemData(selectedItem)
    }
  }

  useEffect(() => {
    const initFromOffer = async () => {
      if (!offerId || (yourItemData && theirItemData)) return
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
        const offeredImg = offered?.images?.[0]
        const requestedImg = requested?.images?.[0]
        const imgUrl = (img) => img?.url || (img?.path ? `${base}${img.path}` : (img?.filename ? `${base}/uploads/exchange/${img.filename}` : '/placeholder-image.png'))
        const normalizeItem = (p) => ({
          name: p?.title || 'Product',
          brand: p?.brand || 'N/A',
          model: p?.model || '',
          usedFor: p?.usedFor || '',
          originalPrice: p?.originalPrice ? `$${Number(p.originalPrice).toFixed(2)}` : 'N/A',
          rating: p?.rating || 0,
          imageUrl: imgUrl(p?.images?.[0])
        })
        const yourP = isReceived ? requested : offered
        const theirP = isReceived ? offered : requested
        setYourItemData(normalizeItem(yourP))
        setTheirItemData(normalizeItem(theirP))
        const otherUser = isReceived ? (offer.fromUserId || offer.fromUser) : (offer.toUserId || offer.toUser)
        setOtherUserId(otherUser?._id || otherUser || null)
        setOtherUserName(otherUser?.fullName || null)
      } catch (e) {
        setError(e.message || 'Failed to load offer')
      } finally {
        setLoading(false)
      }
    }
    initFromOffer()
  }, [offerId])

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
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="h-6 w-6" />
              </button>
              <div 
                onClick={onNavigateToHome}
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
                  placeholder="Search for sports equipment"
                  className="w-full px-4 py-2 pl-10 pr-10 border rounded-lg focus:outline-none transition-colors"
                  style={{
                    borderColor: 'rgb(34, 197, 94)'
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
                <FaSearch
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5"
                  style={{ color: '#9ca3af' }}
                />
              </div>
            </div>

            {/* Right Icons */}
            <div className="flex items-center gap-4">
              <div 
                className="cursor-pointer hover:opacity-80 transition-opacity"
                onClick={onNavigateToAccountSettings}
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaUser className="h-7 w-7" />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {/* Title Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Swap Negotiation</h2>
          <p className="text-gray-600">Review and confirm your swap details</p>
        </div>

        {/* Item Comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Your Item */}
          <div className="bg-white border-2 border-gray-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Item</h3>
            
            {/* Item Selection Dropdown */}
            {!offerId && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select your item to swap:
                </label>
                {loadingMyItems ? (
                  <div className="text-center py-2 text-gray-500">Loading your items...</div>
                ) : myMarketplaceItems.length === 0 ? (
                  <div className="text-center py-2 text-red-500 text-sm">
                    No items available. Please add items to marketplace first.
                  </div>
                ) : (
                  <select
                    value={selectedMyItemId || ''}
                    onChange={(e) => handleMyItemChange(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none transition-colors"
                    style={{
                      borderColor: 'rgb(34, 197, 94)'
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'transparent'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = 'none'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                  >
                    {myMarketplaceItems.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.title} {item.condition ? `(${item.condition})` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
            
            {yourItemData ? (
              <>
                <div className="bg-gray-100 rounded-lg mb-4 h-64 flex items-center justify-center overflow-hidden">
                  <img
                    src={yourItemData.imageUrl}
                    alt={yourItemData.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none'
                      if (e.target.nextSibling) {
                        e.target.nextSibling.style.display = 'flex'
                      }
                    }}
                  />
                  <div className="hidden items-center justify-center w-full h-full">
                    <span className="text-gray-400">Product Image</span>
                  </div>
                </div>
                <h4 className="text-xl font-bold text-gray-900 mb-2">{yourItemData.name}</h4>
            <div className="flex items-center gap-1 mb-4">
              {[...Array(5)].map((_, i) => (
                <svg
                  key={i}
                  className={`w-5 h-5 ${
                    i < Math.floor(yourItemData.rating)
                      ? 'text-yellow-400 fill-current'
                      : i < yourItemData.rating
                      ? 'text-yellow-400 fill-current opacity-50'
                      : 'text-gray-300'
                  }`}
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
              <span className="text-sm text-gray-600 ml-2">{yourItemData.rating}/5</span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Price:</span>
                <span className="text-gray-900 font-medium text-lg">{yourItemData.price || 'N/A'}</span>
              </div>
            </div>
              </>
            ) : (
              <div className="text-center py-8 text-gray-500">
                {loadingMyItems ? 'Loading...' : 'Select an item to swap'}
              </div>
            )}
          </div>

          {/* Their Item */}
          <div className="bg-white border-2 border-gray-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Their Item</h3>
            {theirItemData ? (
              <>
                <div className="bg-gray-100 rounded-lg mb-4 h-64 flex items-center justify-center overflow-hidden">
                  <img
                    src={theirItemData.imageUrl}
                    alt={theirItemData.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none'
                      if (e.target.nextSibling) {
                        e.target.nextSibling.style.display = 'flex'
                      }
                    }}
                  />
                  <div className="hidden items-center justify-center w-full h-full">
                    <span className="text-gray-400">Product Image</span>
                  </div>
                </div>
                <h4 className="text-xl font-bold text-gray-900 mb-2">{theirItemData.name}</h4>
            <div className="flex items-center gap-1 mb-4">
              {[...Array(5)].map((_, i) => (
                <svg
                  key={i}
                  className={`w-5 h-5 ${
                    i < Math.floor(theirItemData.rating)
                      ? 'text-yellow-400 fill-current'
                      : i < theirItemData.rating
                      ? 'text-yellow-400 fill-current opacity-50'
                      : 'text-gray-300'
                  }`}
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
              <span className="text-sm text-gray-600 ml-2">{theirItemData.rating}/5</span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Price:</span>
                <span className="text-gray-900 font-medium text-lg">{theirItemData.price || 'N/A'}</span>
              </div>
            </div>
              </>
            ) : (
              <div className="text-center py-8 text-gray-500">
                Loading item details...
              </div>
            )}
          </div>
        </div>

        {/* Negotiation Chat */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Negotiation Chat</h3>
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}
          <div className="min-h-[200px]">
            {otherUserId && (offerId || (theirItemData && yourItemData)) ? (
              <ExchangeChat
                otherUserId={otherUserId}
                otherUserName={otherUserName}
                offerId={offerId}
                productId={theirItemData?.productId}
                productName={theirItemData?.name || yourItemData?.name}
                onBack={() => {}}
              />
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-4">Missing required information to start chat</p>
                {otherUserId && theirItemData?.productId && (
                  <button
                    onClick={async () => {
                      if (onNavigateToChat) {
                        onNavigateToChat({
                          otherUserId,
                          otherUserName: otherUserName || 'User',
                          productId: theirItemData.productId,
                          productName: theirItemData.name
                        })
                      }
                    }}
                    className="text-white px-6 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                  >
                    Contact Swapper
                  </button>
                )}
              </div>
            )}
          </div>
        </div>


        {/* Swap Guidelines */}
        <div className="bg-gray-50 rounded-lg p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Swap Guidelines</h3>
          <ul className="space-y-3 text-gray-700">
            <li className="flex items-start gap-3">
              <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" style={{ color: 'rgb(34, 197, 94)' }}>
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Meet in a public, well-lit place for the swap</span>
            </li>
            <li className="flex items-start gap-3">
              <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" style={{ color: 'rgb(34, 197, 94)' }}>
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Bring all necessary accessories and documentation</span>
            </li>
            <li className="flex items-start gap-3">
              <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" style={{ color: 'rgb(34, 197, 94)' }}>
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Take photos of both items before and after the swap</span>
            </li>
            <li className="flex items-start gap-3">
              <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" style={{ color: 'rgb(34, 197, 94)' }}>
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Ensure both parties agree on the condition ratings</span>
            </li>
          </ul>
        </div>
      </div>

    </div>
  )
}

export default SwapNegotiation
