import { 
  FaTimes, 
  FaExclamationCircle, 
  FaComment, 
  FaEye,
  FaCalendarAlt,
  FaTag,
  FaArrowLeft
} from 'react-icons/fa'

const ExchangeOfferExistsModal = ({ 
  isOpen, 
  onClose, 
  productTitle,
  offerDetails,
  onViewOffer,
  onChatWithUser
}) => {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100] p-4" onClick={onClose}>
      <div 
        className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 relative animate-fade-in" 
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => {
            if (window.history.length > 1) {
              window.history.back()
            } else {
              onClose()
            }
          }}
          className="absolute top-4 left-4 text-gray-600 hover:text-gray-800 transition-colors p-2 rounded-full hover:bg-gray-100"
          aria-label="Back"
        >
          <FaArrowLeft className="w-5 h-5" />
        </button>
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors p-2 rounded-full hover:bg-gray-100"
          aria-label="Close"
        >
          <FaTimes className="w-5 h-5" />
        </button>

        {/* Icon */}
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 rounded-full flex items-center justify-center shadow-lg" style={{ backgroundColor: 'rgba(249, 115, 22, 0.1)' }}>
            <FaExclamationCircle className="w-8 h-8" style={{ color: 'rgb(249, 115, 22)' }} />
          </div>
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold text-gray-900 text-center mb-3">
          Pending Offer Exists
        </h2>

        {/* Message */}
        <div className="text-center mb-6">
          <p className="text-gray-600 mb-2">
            You already have a pending exchange offer for
          </p>
          <p className="text-lg font-semibold text-gray-900 mb-2">
            {productTitle || 'this product'}
          </p>
          {offerDetails && offerDetails.createdAt && (
            <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
              <FaCalendarAlt className="w-4 h-4" />
              <span>Offer sent on {new Date(offerDetails.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
            </div>
          )}
          {offerDetails && offerDetails._id && (
            <div className="flex items-center justify-center gap-2 text-sm text-gray-500 mt-2">
              <FaTag className="w-4 h-4" />
              <span className="font-mono">ID: {offerDetails._id.substring(0, 8)}...</span>
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-800">
            <strong>What's next?</strong> Wait for the other user to respond to your offer, or you can view your existing offer details.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          {onViewOffer && (
            <button
              onClick={() => {
                onViewOffer()
                onClose()
              }}
              className="w-full flex items-center justify-center gap-2 text-white px-6 py-3 rounded-lg font-semibold transition-opacity shadow-md hover:shadow-lg"
              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
            >
              <FaEye className="w-5 h-5" />
              View My Offer
            </button>
          )}

          {onChatWithUser && offerDetails?.receiverName && (
            <button
              onClick={() => {
                if (onChatWithUser) {
                  onChatWithUser(offerDetails.receiverId, offerDetails.receiverName)
                }
                onClose()
              }}
              className="w-full flex items-center justify-center gap-2 border-2 px-6 py-3 rounded-lg font-semibold hover:bg-opacity-10 transition-colors"
              style={{ 
                borderColor: 'rgb(34, 197, 94)',
                color: 'rgb(34, 197, 94)',
                backgroundColor: 'transparent'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent'
              }}
            >
              <FaComment className="w-5 h-5" />
              Chat with {offerDetails.receiverName || 'User'}
            </button>
          )}

          <button
            onClick={onClose}
            className="w-full bg-gray-100 text-gray-700 px-6 py-3 rounded-lg font-medium hover:bg-gray-200 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default ExchangeOfferExistsModal

