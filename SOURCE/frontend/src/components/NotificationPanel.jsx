import { useState, useEffect } from 'react'
import { FaBell, FaTimes } from 'react-icons/fa'
import { CheckCircle2 } from 'lucide-react'
import apiService from '../services/api'

const NotificationPanel = ({ isOpen, onClose, notifications, onNotificationClick, onMarkAllAsRead }) => {
  const [claimedAuctions, setClaimedAuctions] = useState(new Set())
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchNotifications = async () => {
      if (!isOpen) return
      setLoading(true)
      try {
        if (Array.isArray(notifications) && notifications.length > 0) {
          setList(notifications)
        } else {
          const resp = await apiService.getNotifications(50, false)
          if (resp?.success && Array.isArray(resp.data?.notifications)) {
            setList(resp.data.notifications)
          } else if (Array.isArray(resp?.notifications)) {
            setList(resp.notifications)
          } else {
            setList([])
          }
        }
      } catch {
        setList(Array.isArray(notifications) ? notifications : [])
      } finally {
        setLoading(false)
      }
    }
    fetchNotifications()
  }, [isOpen, notifications])

  useEffect(() => {
    const checkClaimedAuctions = async () => {
      if (!isOpen || !list || list.length === 0) return
      const auctionWonNotifications = list.filter(n => n.type === 'auction-won' || n.type === 'auction-win')
      if (auctionWonNotifications.length === 0) return

      try {
        const ordersResponse = await apiService.getOrders()
        if (ordersResponse.success && ordersResponse.data?.orders) {
          const claimedSet = new Set()
          
          auctionWonNotifications.forEach(notification => {
            // Notification model uses 'data' field, but also check 'metadata' for backward compatibility
            const notificationData = notification.data || notification.metadata || {}
            const productId = notificationData.productId || notification.relatedEntityId
            const bidId = notificationData.bidId
            
            if (!productId) return

            const isClaimed = ordersResponse.data.orders.some(order => {
              return order.items?.some(item => {
                if (bidId && item.bidId) {
                  return String(item.bidId).trim() === String(bidId).trim()
                }
                const itemProductId = item.productId?._id || item.productId
                const itemProductIdStr = itemProductId ? String(itemProductId).trim() : ''
                const notificationProductIdStr = String(productId).trim()
                
                return itemProductIdStr === notificationProductIdStr && 
                       (item.isAuction === true || item.isAuction === 'true' || item.isAuction === 1)
              })
            })
            
            if (isClaimed) {
              const notifId = notification.id || notification._id || `notif-${notification.metadata?.productId || notification.relatedEntityId || 'unknown'}`
              claimedSet.add(notifId)
            }
          })
          
          setClaimedAuctions(claimedSet)
        }
      } catch (error) {
        void error
      }
    }

    checkClaimedAuctions()
  }, [isOpen, list])

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={onClose}
      />
      
      {/* Notification Panel */}
      <div className="fixed top-16 right-4 bg-white rounded-lg shadow-xl z-50 w-96 max-w-[calc(100vw-2rem)] max-h-[calc(100vh-8rem)] overflow-hidden flex flex-col animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">Notifications</h2>
          <button
            onClick={onClose}
            className="transition-colors"
            style={{ color: 'rgb(107, 114, 128)' }}
            onMouseEnter={(e) => e.currentTarget.style.color = 'rgb(55, 65, 81)'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'rgb(107, 114, 128)'}
          >
            <FaTimes className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderBottomColor: 'rgb(34, 197, 94)' }}></div>
            </div>
          ) : list && list.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {list.map((notification, index) => {
                const notificationId = notification.id || notification._id || `notif-${notification.metadata?.productId || notification.relatedEntityId || index}`
                const isAuctionWon = notification.type === 'auction-won' || notification.type === 'auction-win'
                const isClaimed = isAuctionWon && claimedAuctions.has(notificationId)
                // Donation notifications are always clickable
                const isDonationNotification = notification.type === 'donation-request' || notification.type === 'donation-accepted' || notification.type === 'donation-declined'
                const isClickable = !isClaimed || isDonationNotification
                
                return (
                <div
                  key={index}
                  onClick={() => {
                    if (isClickable && onNotificationClick) {
                      onNotificationClick(notification)
                      // Close panel after clicking
                      setTimeout(() => onClose(), 100)
                    } else if (isClaimed) {
                      alert('This auction has already been claimed. You can view your order in Order History.')
                    }
                    const nid = notification._id || notification.id
                    if (nid) {
                      apiService.markNotificationAsRead(nid).catch(() => {})
                    }
                  }}
                  className={`p-4 transition-colors ${
                    isClickable 
                      ? 'hover:bg-gray-50 cursor-pointer' 
                      : 'opacity-60 cursor-not-allowed bg-gray-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      {notification.type === 'auction-won' || notification.type === 'auction-win' ? (
                        <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                          <CheckCircle2 className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                        </div>
                      ) : (
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <FaBell className="w-5 h-5" style={{ color: 'rgb(59, 130, 246)' }} />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900">
                        {notification.title}
                      </p>
                      <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                        {notification.body || notification.message || ''}
                      </p>
                      {isClaimed && (
                        <p className="text-xs text-orange-600 mt-1 font-medium">
                          Already claimed
                        </p>
                      )}
                      <p className="text-xs text-gray-400 mt-2">
                        {notification.time}
                      </p>
                    </div>
                    {!notification.read && !isClaimed && (
                      <div className="flex-shrink-0">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                      </div>
                    )}
                  </div>
                </div>
              )})}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 px-4">
              <FaBell className="w-16 h-16 mb-4" style={{ color: 'rgb(209, 213, 219)' }} />
              <p className="text-center" style={{ color: 'rgb(107, 114, 128)' }}>No notifications</p>
            </div>
          )}
        </div>

        {list && list.length > 0 && (
          <div className="p-4 border-t border-gray-200">
            <button
              onClick={() => {
                if (onMarkAllAsRead) {
                  onMarkAllAsRead()
                }
                apiService.markAllNotificationsAsRead().catch(() => {})
                onClose()
              }}
              className="w-full text-sm hover:underline font-medium"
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

export default NotificationPanel
