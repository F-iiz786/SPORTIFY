import { useState } from 'react'
import { 
  FaTimes, 
  FaShoppingCart, 
  FaExclamationCircle, 
  FaChartLine, 
  FaClock, 
  FaCheckCircle, 
  FaTimesCircle,
  FaBell,
  FaBellSlash
} from 'react-icons/fa'

const SellerNotificationPanel = ({ isOpen, onClose, notifications, onNotificationClick, onMarkAllAsRead }) => {
  if (!isOpen) return null

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'order-placed':
        return (
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center shadow-sm">
            <FaShoppingCart className="w-6 h-6 text-blue-600" />
          </div>
        )
      case 'sold-out':
        return (
          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center shadow-sm">
            <FaExclamationCircle className="w-6 h-6 text-red-600" />
          </div>
        )
      case 'new-bid':
        return (
          <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
            <FaChartLine className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
          </div>
        )
      case 'auction-ended':
        return (
          <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center shadow-sm">
            <FaClock className="w-6 h-6 text-yellow-600" />
          </div>
        )
      case 'product-approved':
        return (
          <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
            <FaCheckCircle className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
          </div>
        )
      case 'product-rejected':
        return (
          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center shadow-sm">
            <FaTimesCircle className="w-6 h-6 text-red-600" />
          </div>
        )
      case 'seller-approved':
        return (
          <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
            <FaCheckCircle className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
          </div>
        )
      case 'seller-rejected':
        return (
          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center shadow-sm">
            <FaTimesCircle className="w-6 h-6 text-red-600" />
          </div>
        )
      default:
        return (
          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center shadow-sm">
            <FaBell className="w-6 h-6 text-gray-600" />
          </div>
        )
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={onClose}
      />
      
      {/* Notification Panel */}
      <div className="fixed top-16 right-4 bg-white rounded-lg shadow-xl z-50 w-96 max-w-[calc(100vw-2rem)] max-h-[calc(100vh-8rem)] overflow-hidden flex flex-col animate-slide-up border border-gray-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <FaBell className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
            Notifications
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors p-1 rounded-full hover:bg-gray-200"
            aria-label="Close"
          >
            <FaTimes className="w-5 h-5" />
          </button>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto">
          {notifications && notifications.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  onClick={() => {
                    if (onNotificationClick) {
                      onNotificationClick(notification)
                    }
                    onClose()
                  }}
                  className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900">
                        {notification.title}
                      </p>
                      <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                        {notification.message}
                      </p>
                      <p className="text-xs text-gray-400 mt-2">
                        {notification.time}
                      </p>
                    </div>
                    {!notification.read && (
                      <div className="flex-shrink-0">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 px-4">
              <FaBellSlash className="w-16 h-16 text-gray-300 mb-4" />
              <p className="text-gray-500 text-center font-medium">No notifications</p>
              <p className="text-gray-400 text-sm text-center mt-1">You're all caught up!</p>
            </div>
          )}
        </div>

        {/* Footer */}
        {notifications && notifications.length > 0 && (
          <div className="p-4 border-t border-gray-200 bg-gray-50">
            <button
              onClick={() => {
                if (onMarkAllAsRead) {
                  onMarkAllAsRead()
                }
                onClose()
              }}
              className="w-full text-sm font-medium transition-colors hover:opacity-80"
              style={{ color: 'rgb(34, 197, 94)' }}
            >
              Mark all as read
            </button>
          </div>
        )}
      </div>
    </>
  )
}

export default SellerNotificationPanel

