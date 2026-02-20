import { 
  FaTimesCircle, 
  FaSignOutAlt, 
  FaFileAlt,
  FaTimes,
  FaExclamationTriangle,
  FaArrowLeft
} from 'react-icons/fa'

const SellerRejectionModal = ({ 
  isOpen, 
  onClose, 
  rejectionReason, 
  onLogout, 
  onGoToVerification 
}) => {
  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-[100]"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100] p-4" onClick={onClose}>
        <div 
          className="bg-white rounded-xl shadow-2xl max-w-md w-full animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else {
                    onClose()
                  }
                }}
                className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="w-5 h-5" />
              </button>
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center shadow-md">
                <FaTimesCircle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Seller Account Rejected</h2>
                <p className="text-sm text-gray-500">Action Required</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors p-2 rounded-full hover:bg-gray-100"
              aria-label="Close"
            >
              <FaTimes className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            <div className="mb-6">
              <p className="text-gray-700 mb-4">
                You have been rejected as a seller. Kindly add documents again to resubmit your verification.
              </p>
              {rejectionReason && (
                <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <FaExclamationTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-red-800 mb-2">Rejection Reason:</p>
                      <p className="text-sm text-red-700">{rejectionReason}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  if (onGoToVerification) {
                    onGoToVerification()
                  }
                }}
                className="flex-1 flex items-center justify-center gap-2 text-white py-3 px-4 rounded-lg font-medium transition-opacity shadow-md hover:shadow-lg"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
                onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
              >
                <FaFileAlt className="w-5 h-5" />
                Go to Seller Verification
              </button>
              <button
                onClick={() => {
                  if (onLogout) {
                    onLogout()
                  }
                }}
                className="flex-1 flex items-center justify-center gap-2 bg-gray-200 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                <FaSignOutAlt className="w-5 h-5" />
                Log Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default SellerRejectionModal

