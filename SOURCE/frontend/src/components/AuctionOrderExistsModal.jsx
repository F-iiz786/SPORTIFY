import { useState, useEffect } from 'react'
import { FaTimes, FaShoppingBag, FaCheckCircle, FaHistory, FaBox, FaArrowLeft } from 'react-icons/fa'

const AuctionOrderExistsModal = ({ 
  isOpen, 
  onClose, 
  onViewOrderHistory, 
  productName,
  orderId,
  orderDate,
  orderStatus 
}) => {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setMounted(true)
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen && !mounted) return null

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  const handleViewOrderHistory = () => {
    if (onViewOrderHistory) {
      onViewOrderHistory()
    }
    onClose()
  }

  return (
    <div 
      className={`fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100] p-4 transition-opacity duration-200 ${
        isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
      onClick={handleBackdropClick}
    >
      <div
        className={`bg-white rounded-lg shadow-xl max-w-md w-full transform transition-all duration-200 ${
          isOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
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
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              title="Back"
            >
              <FaArrowLeft className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
            </button>
            <div 
              className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: 'rgba(249, 115, 22, 0.1)' }}
            >
              <FaShoppingBag 
                className="w-6 h-6"
                style={{ color: 'rgb(249, 115, 22)' }}
              />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Order Already Placed</h2>
              <p className="text-xs text-gray-500 mt-0.5">Auction Product Order</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
            aria-label="Close modal"
          >
            <FaTimes className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="flex items-start gap-4 mb-6">
            <div className="flex-shrink-0 mt-1">
              <FaCheckCircle 
                className="w-6 h-6"
                style={{ color: 'rgb(34, 197, 94)' }}
              />
            </div>
            <div className="flex-1">
              <p className="text-gray-800 font-medium mb-3 text-base">
                You have already placed an order for this auction product.
              </p>
              
              {/* Product Information */}
              {productName && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
                  <div className="flex items-start gap-3">
                    <FaBox className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-gray-500 mb-1">Product Name</p>
                      <p className="text-sm font-semibold text-gray-900">{productName}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Order Information */}
              {(orderId || orderDate || orderStatus) && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                  <div className="space-y-2">
                    {orderId && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-blue-600 font-medium">Order ID:</span>
                        <span className="text-xs text-blue-900 font-mono">{orderId}</span>
                      </div>
                    )}
                    {orderDate && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-blue-600 font-medium">Order Date:</span>
                        <span className="text-xs text-blue-900">
                          {new Date(orderDate).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    )}
                    {orderStatus && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-blue-600 font-medium">Status:</span>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                          orderStatus === 'delivered' ? 'bg-green-100 text-green-700' :
                          orderStatus === 'shipped' ? 'bg-blue-100 text-blue-700' :
                          orderStatus === 'paid' ? 'bg-purple-100 text-purple-700' :
                          'bg-yellow-100 text-yellow-700'
                        }`}>
                          {orderStatus.charAt(0).toUpperCase() + orderStatus.slice(1)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="bg-green-50 border-l-4 rounded border-green-500 p-3">
                <p className="text-sm text-green-800">
                  <strong>Note:</strong> Please check your order history to view the complete order details, track shipping, and manage your purchase.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-gray-200 bg-gray-50 rounded-b-lg">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 border-2 border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2"
          >
            Close
          </button>
          <button
            onClick={handleViewOrderHistory}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-white font-medium rounded-lg hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-offset-2 shadow-md hover:shadow-lg"
            style={{ 
              backgroundColor: 'rgb(34, 197, 94)',
              '--tw-ring-color': 'rgb(34, 197, 94)'
            }}
          >
            <FaHistory className="w-4 h-4" />
            View Order History
          </button>
        </div>
      </div>
    </div>
  )
}

export default AuctionOrderExistsModal



