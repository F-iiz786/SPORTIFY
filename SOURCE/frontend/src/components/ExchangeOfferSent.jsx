import { 
  FaCheckCircle, 
  FaComment, 
  FaArrowLeft,
  FaExchangeAlt,
  FaUser,
  FaTag
} from 'react-icons/fa'

const ExchangeOfferSent = ({ 
  offerDetails, 
  receiverName, 
  receiverId,
  onChatWithReceiver,
  onBack,
  onViewMyOffers 
}) => {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-8">
      <div className="max-w-2xl w-full bg-white rounded-xl shadow-lg p-8">
        <div className="flex items-center mb-4">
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
        </div>
        {/* Success Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 rounded-full flex items-center justify-center shadow-lg" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
            <FaCheckCircle className="w-12 h-12" style={{ color: 'rgb(34, 197, 94)' }} />
          </div>
        </div>

        {/* Success Message */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">
            Exchange Offer Sent!
          </h2>
          <p className="text-lg text-gray-600 mb-2">
            Your exchange offer has been successfully sent to <span className="font-semibold text-gray-900 flex items-center justify-center gap-2 mt-2">
              <FaUser className="w-4 h-4" />
              {receiverName || 'the user'}
            </span>
          </p>
          {offerDetails && offerDetails._id && (
            <div className="flex items-center justify-center gap-2 text-sm text-gray-500 mt-2">
              <FaTag className="w-4 h-4" />
              <span className="font-mono">Offer ID: {offerDetails._id.substring(0, 8)}...</span>
            </div>
          )}
        </div>

        {/* Offer Details Card */}
        {offerDetails && (
          <div className="bg-gray-50 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Offer Details</h3>
            <div className="space-y-4">
              {/* Your Product */}
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">You're Offering:</p>
                <div className="bg-white rounded-lg p-4 border border-gray-200">
                  {offerDetails.offeredProduct?.images && offerDetails.offeredProduct.images.length > 0 && (
                    <img 
                      src={offerDetails.offeredProduct.images[0].url || `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}${offerDetails.offeredProduct.images[0].path || `/uploads/exchange/${offerDetails.offeredProduct.images[0].filename}`}`}
                      alt={offerDetails.offeredProduct.title}
                      className="w-20 h-20 object-cover rounded-lg mb-2"
                    />
                  )}
                  <p className="font-semibold text-gray-900">{offerDetails.offeredProduct?.title}</p>
                  <p className="text-sm text-gray-600">{offerDetails.offeredProduct?.sportType} • {offerDetails.offeredProduct?.condition}</p>
                </div>
              </div>

              {/* Exchange Arrow */}
              <div className="flex justify-center my-4">
                <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-md" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                  <FaExchangeAlt className="w-5 h-5 text-white" />
                </div>
              </div>

              {/* Requested Product */}
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">You're Requesting:</p>
                <div className="bg-white rounded-lg p-4 border border-gray-200">
                  {offerDetails.requestedProduct?.images && offerDetails.requestedProduct.images.length > 0 && (
                    <img 
                      src={offerDetails.requestedProduct.images[0].url || `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}${offerDetails.requestedProduct.images[0].path || `/uploads/exchange/${offerDetails.requestedProduct.images[0].filename}`}`}
                      alt={offerDetails.requestedProduct.title}
                      className="w-20 h-20 object-cover rounded-lg mb-2"
                    />
                  )}
                  <p className="font-semibold text-gray-900">{offerDetails.requestedProduct?.title}</p>
                  <p className="text-sm text-gray-600">{offerDetails.requestedProduct?.sportType} • {offerDetails.requestedProduct?.condition}</p>
                </div>
              </div>

              {/* Message */}
              {offerDetails.message && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-sm font-medium text-gray-700 mb-2">Your Message:</p>
                  <p className="text-gray-600 italic">"{offerDetails.message}"</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            onClick={() => {
              if (onChatWithReceiver && receiverId) {
                onChatWithReceiver(receiverId, receiverName)
              }
            }}
            className="w-full flex items-center justify-center gap-3 text-white px-6 py-4 rounded-lg font-semibold transition-opacity shadow-md hover:shadow-lg"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
          >
            <FaComment className="w-5 h-5" />
            Chat with {receiverName || 'User'}
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={onBack}
              className="flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-4 py-3 rounded-lg font-medium hover:bg-gray-200 transition-colors"
            >
              <FaArrowLeft className="w-4 h-4" />
              Back
            </button>

            <button
              onClick={onViewMyOffers}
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
              View My Offers
            </button>
          </div>
        </div>

        {/* Info Message */}
        <div className="mt-6 p-4 bg-blue-50 border-l-4 border-blue-500 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>What's next?</strong> The other user will receive a notification about your offer. 
            You can chat with them to discuss the exchange details.
          </p>
        </div>
      </div>
    </div>
  )
}

export default ExchangeOfferSent


