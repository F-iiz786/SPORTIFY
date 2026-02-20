import { useState, useEffect } from 'react'
import { 
  FaCheckCircle, 
  FaTimes, 
  FaComment, 
  FaArrowLeft, 
  FaClock,
  FaSpinner,
  FaExclamationCircle,
  FaExchangeAlt,
  FaArrowRight,
  FaTag,
  FaUser
} from 'react-icons/fa'
import apiService from '../services/api'

const ExchangeOfferResponse = ({ 
  offerId,
  offerData,
  onAccept,
  onDecline,
  onChatWithOfferer,
  onBack,
  onNavigateToExchange
}) => {
  const [offer, setOffer] = useState(offerData || null)
  const [loading, setLoading] = useState(!offerData)
  const [responding, setResponding] = useState(false)
  const [error, setError] = useState(null)
  const [showSuccess, setShowSuccess] = useState(false)

  useEffect(() => {
    if (offerId && !offerData) {
      fetchOfferDetails()
    }
  }, [offerId])

  const fetchOfferDetails = async () => {
    try {
      setLoading(true)
      // Fetch both received and sent offers to find the one matching offerId
      const [receivedResponse, sentResponse] = await Promise.all([
        apiService.getExchangeOffers('received'),
        apiService.getExchangeOffers('sent')
      ])
      
      let foundOffer = null
      
      if (receivedResponse.success && receivedResponse.data) {
        const offers = receivedResponse.data.offers || []
        foundOffer = offers.find(o => 
          String(o._id) === String(offerId) || 
          String(o.id) === String(offerId)
        )
      }
      
      if (!foundOffer && sentResponse.success && sentResponse.data) {
        const offers = sentResponse.data.offers || []
        foundOffer = offers.find(o => 
          String(o._id) === String(offerId) || 
          String(o.id) === String(offerId)
        )
      }
      
      if (foundOffer) {
        setOffer(foundOffer)
      } else {
        setError('Offer not found')
      }
    } catch (err) {
      console.error('Failed to fetch offer details:', err)
      setError('Failed to load offer details')
    } finally {
      setLoading(false)
    }
  }

  const handleAccept = async () => {
    if (!offer) return
    
    try {
      setResponding(true)
      setError(null)
      
      const response = await apiService.respondToExchangeOffer(offer._id || offer.id, 'accept')
      
      if (response.success) {
        // Update offer status
        setOffer({ ...offer, status: 'accepted' })
        setShowSuccess(true)
        // Call onAccept callback after a delay
        setTimeout(() => {
          if (onAccept) {
            onAccept(offer)
          }
        }, 3000)
      } else {
        setError(response.error || 'Failed to accept offer')
      }
    } catch (err) {
      console.error('Failed to accept offer:', err)
      setError(err.message || 'Failed to accept offer')
    } finally {
      setResponding(false)
    }
  }

  const handleDecline = async () => {
    if (!offer) return
    
    if (!window.confirm('Are you sure you want to decline this exchange offer?')) {
      return
    }
    
    try {
      setResponding(true)
      setError(null)
      
      const response = await apiService.respondToExchangeOffer(offer._id || offer.id, 'reject')
      
      if (response.success) {
        if (onDecline) {
          onDecline(offer)
        }
      } else {
        setError(response.error || 'Failed to decline offer')
      }
    } catch (err) {
      console.error('Failed to decline offer:', err)
      setError(err.message || 'Failed to decline offer')
    } finally {
      setResponding(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin rounded-full h-12 w-12 mx-auto mb-4" style={{ color: 'rgb(34, 197, 94)' }} />
          <p className="text-gray-600">Loading offer details...</p>
        </div>
      </div>
    )
  }

  if (error && !offer) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <FaExclamationCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={onBack}
            className="text-white px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity shadow-md hover:shadow-lg"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  if (!offer) {
    return null
  }

  // Determine if this is a received or sent offer
  // Check if current user is the receiver (toUserId)
  const currentUserId = localStorage.getItem('sportify_user_id')
  const isReceivedOffer = String(offer.toUserId?._id || offer.toUserId) === String(currentUserId)
  
  const offererName = isReceivedOffer 
    ? (offer.fromUserId?.fullName || offer.fromUser?.fullName || 'Unknown User')
    : (offer.toUserId?.fullName || offer.toUser?.fullName || 'Unknown User')
  const offererId = isReceivedOffer 
    ? (offer.fromUserId?._id || offer.fromUserId)
    : (offer.toUserId?._id || offer.toUserId)
  
  // Get products - handle both populated and non-populated
  const offeredProduct = offer.offeredProductId || offer.offeredProduct
  const requestedProduct = offer.requestedProductId || offer.requestedProduct

  return (
    <>
      {/* Success Modal */}
      {showSuccess && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 transform transition-all">
            <div className="text-center">
              {/* Success Icon */}
              <div className="mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-6 shadow-lg" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                <FaCheckCircle className="w-12 h-12" style={{ color: 'rgb(34, 197, 94)' }} />
              </div>
              
              {/* Title */}
              <h2 className="text-2xl font-bold text-gray-900 mb-3">
                {isReceivedOffer 
                  ? 'Offer Accepted!' 
                  : `Your offer for ${requestedProduct?.title || 'the product'} has been accepted!`}
              </h2>
              
              {/* Message */}
              <p className="text-gray-600 mb-6">
                {isReceivedOffer
                  ? 'You can now chat with the other user to arrange the exchange details.'
                  : 'You can now chat with the other user to arrange the exchange details.'}
              </p>
              
              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  onClick={() => {
                    setShowSuccess(false)
                    if (onChatWithOfferer && offererId) {
                      onChatWithOfferer(offererId, offererName, offer._id || offer.id)
                    }
                  }}
                  className="w-full flex items-center justify-center gap-3 text-white px-6 py-4 rounded-lg font-semibold transition-opacity shadow-lg hover:shadow-xl"
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                >
                  <FaComment className="w-5 h-5" />
                  Start Chatting
                </button>
                
                <button
                  onClick={() => {
                    setShowSuccess(false)
                    if (onBack) {
                      onBack()
                    }
                  }}
                  className="w-full text-gray-600 hover:text-gray-800 font-medium transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-8">
        <div className="max-w-2xl w-full bg-white rounded-xl shadow-lg p-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <button
              aria-label="Back"
              onClick={() => {
                if (window.history.length > 1) {
                  window.history.back()
                } else if (onBack) {
                  onBack()
                }
              }}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-100 transition-colors"
              style={{ color: 'rgb(34, 197, 94)' }}
            >
              <FaArrowLeft className="w-5 h-5" />
            </button>
            <div className="w-12 h-12 rounded-full flex items-center justify-center shadow-md" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
              <FaComment className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {isReceivedOffer ? 'Exchange Offer Received' : 'Exchange Offer Sent'}
              </h2>
              <p className="text-sm text-gray-600 flex items-center gap-1">
                <FaUser className="w-3 h-3" />
                {isReceivedOffer ? `From ${offererName}` : `To ${offererName}`}
              </p>
            </div>
          </div>
          {offer.status === 'pending' && (
            <div className="flex items-center gap-2 mt-2 bg-amber-50 border border-amber-200 rounded-lg p-2">
              <FaClock className="w-4 h-4" style={{ color: 'rgb(249, 115, 22)' }} />
              <span className="text-sm font-medium" style={{ color: 'rgb(249, 115, 22)' }}>
                {isReceivedOffer ? 'Pending your response' : 'Waiting for response'}
              </span>
            </div>
          )}
          {!isReceivedOffer && offer.status === 'pending' && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-2">
              <p className="text-sm text-blue-800">
                You can only respond to offers you received. This is an offer you sent.
              </p>
            </div>
          )}
          {!isReceivedOffer && offer.status === 'accepted' && (
            <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-4 mt-2">
              <div className="flex items-center gap-2">
                <FaCheckCircle className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                <p className="text-sm font-medium text-green-800">
                  Great news! Your exchange offer has been accepted!
                </p>
              </div>
              <p className="text-sm text-green-700 mt-2">
                You can now chat with {offererName} to arrange the exchange details.
              </p>
            </div>
          )}
        </div>

        {/* Offer Details - Side by Side Comparison */}
        <div className="bg-gray-50 rounded-lg p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6 text-center">Exchange Details</h3>
          
          {/* Products Side by Side */}
          <div className="relative">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Their Product (They're Offering) */}
              <div className="bg-white rounded-lg p-6 border-2 border-gray-200 shadow-sm">
                <p className="text-sm font-semibold text-gray-700 mb-3 text-center">
                  {isReceivedOffer ? `${offererName} is Offering:` : 'You are Offering:'}
                </p>
                {offeredProduct?.images && offeredProduct.images.length > 0 && (
                  <img 
                    src={offeredProduct.images[0].url || `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}${offeredProduct.images[0].path || `/uploads/exchange/${offeredProduct.images[0].filename}`}`}
                    alt={offeredProduct.title}
                    className="w-full h-48 object-cover rounded-lg mb-4"
                    onError={(e) => {
                      e.target.src = '/placeholder-image.png'
                      e.target.onerror = null
                    }}
                  />
                )}
                <h4 className="font-bold text-lg text-gray-900 mb-2">{offeredProduct?.title || 'Product'}</h4>
                <div className="space-y-2 mb-3">
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Sport:</span> {offeredProduct?.sportType || 'N/A'}
                  </p>
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Condition:</span> {offeredProduct?.condition || 'N/A'}
                  </p>
                </div>
                {offeredProduct?.description && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <p className="text-xs font-medium text-gray-700 mb-1">Description:</p>
                    <p className="text-xs text-gray-600 line-clamp-3">{offeredProduct.description}</p>
                  </div>
                )}
              </div>

              {/* Exchange Arrow - Desktop */}
              <div className="hidden md:flex items-center justify-center absolute left-1/2 transform -translate-x-1/2 top-1/2 -translate-y-1/2 z-10">
                <div className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                  <FaExchangeAlt className="w-6 h-6 text-white" />
                </div>
              </div>

              {/* Your Product (They're Requesting) */}
              <div className="bg-white rounded-lg p-6 border-2 shadow-sm" style={{ borderColor: 'rgb(34, 197, 94)' }}>
                <p className="text-sm font-semibold text-gray-700 mb-3 text-center">
                  {isReceivedOffer ? 'They\'re Requesting (Your Product):' : `${offererName} is Requesting:`}
                </p>
                {requestedProduct?.images && requestedProduct.images.length > 0 && (
                  <img 
                    src={requestedProduct.images[0].url || `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}${requestedProduct.images[0].path || `/uploads/exchange/${requestedProduct.images[0].filename}`}`}
                    alt={requestedProduct.title}
                    className="w-full h-48 object-cover rounded-lg mb-4"
                    onError={(e) => {
                      e.target.src = '/placeholder-image.png'
                      e.target.onerror = null
                    }}
                  />
                )}
                <h4 className="font-bold text-lg text-gray-900 mb-2">{requestedProduct?.title || 'Product'}</h4>
                <div className="space-y-2 mb-3">
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Sport:</span> {requestedProduct?.sportType || 'N/A'}
                  </p>
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Condition:</span> {requestedProduct?.condition || 'N/A'}
                  </p>
                </div>
                {requestedProduct?.description && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <p className="text-xs font-medium text-gray-700 mb-1">Description:</p>
                    <p className="text-xs text-gray-600 line-clamp-3">{requestedProduct.description}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Mobile Exchange Arrow */}
            <div className="md:hidden flex justify-center my-4">
              <div className="w-12 h-12 rounded-full flex items-center justify-center shadow-md" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                <FaExchangeAlt className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          {/* Message */}
          {offer.message && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-sm font-medium text-gray-700 mb-2">
                {isReceivedOffer ? `Message from ${offererName}:` : 'Your message:'}
              </p>
              <p className="text-gray-600 italic bg-white p-3 rounded-lg border border-gray-200">"{offer.message}"</p>
            </div>
          )}

          {/* Status */}
          {offer.status !== 'pending' && (
            <div className={`mt-4 p-3 rounded-lg ${
              offer.status === 'accepted' ? 'bg-green-50 border border-green-200' :
              offer.status === 'rejected' ? 'bg-red-50 border border-red-200' :
              'bg-gray-50 border border-gray-200'
            }`}>
              <p className={`text-sm font-medium ${
                offer.status === 'accepted' ? 'text-green-800' :
                offer.status === 'rejected' ? 'text-red-800' :
                'text-gray-800'
              }`}>
                Status: <span className="capitalize">{offer.status}</span>
              </p>
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Action Buttons */}
        {isReceivedOffer && offer.status === 'pending' ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleAccept}
                disabled={responding}
                className="flex items-center justify-center gap-2 text-white px-6 py-4 rounded-lg font-semibold transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                onMouseEnter={(e) => {
                  if (!responding) e.currentTarget.style.opacity = '0.9'
                }}
                onMouseLeave={(e) => {
                  if (!responding) e.currentTarget.style.opacity = '1'
                }}
              >
                {responding ? (
                  <FaSpinner className="w-5 h-5 animate-spin" />
                ) : (
                  <FaCheckCircle className="w-5 h-5" />
                )}
                {responding ? 'Accepting...' : 'Accept Offer'}
              </button>

              <button
                onClick={handleDecline}
                disabled={responding}
                className="flex items-center justify-center gap-2 bg-red-600 text-white px-6 py-4 rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
              >
                {responding ? (
                  <FaSpinner className="w-5 h-5 animate-spin" />
                ) : (
                  <FaTimes className="w-5 h-5" />
                )}
                {responding ? 'Declining...' : 'Decline Offer'}
              </button>
            </div>

            <button
              onClick={() => {
                if (onChatWithOfferer && offererId) {
                  onChatWithOfferer(offererId, offererName, offer._id || offer.id)
                }
              }}
              className="w-full flex items-center justify-center gap-2 text-white px-6 py-4 rounded-lg font-semibold transition-opacity shadow-md hover:shadow-lg"
              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
            >
              <FaComment className="w-5 h-5" />
              Chat with {offererName}
            </button>

            <button
              onClick={onBack}
              className="w-full flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-4 py-3 rounded-lg font-medium hover:bg-gray-200 transition-colors"
            >
              <FaArrowLeft className="w-4 h-4" />
              Back
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <button
              onClick={() => {
                if (onChatWithOfferer && offererId) {
                  onChatWithOfferer(offererId, offererName, offer._id || offer.id)
                }
              }}
              className="w-full flex items-center justify-center gap-2 text-white px-6 py-4 rounded-lg font-semibold transition-opacity shadow-md hover:shadow-lg"
              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
            >
              <FaComment className="w-5 h-5" />
              Chat with {offererName}
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={onBack}
                className="flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-4 py-3 rounded-lg font-medium hover:bg-gray-200 transition-colors"
              >
                <FaArrowLeft className="w-4 h-4" />
                Back
              </button>

              {onNavigateToExchange && (
                <button
                  onClick={onNavigateToExchange}
                  className="bg-white border-2 px-4 py-3 rounded-lg font-medium hover:bg-opacity-10 transition-colors"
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
                  View Exchange
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      </div>
    </>
  )
}

export default ExchangeOfferResponse
