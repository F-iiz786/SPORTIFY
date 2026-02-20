import { useState, useEffect } from 'react'
import { useAuth } from './context/AuthContext'
import apiService from './services/api'
import HomePage from './components/HomePage'
import ProductListingPage from './components/ProductListingPage'
import ProductDetailPage from './components/ProductDetailPage'
import ShoppingCartPage from './components/ShoppingCartPage'
import CheckoutPage from './components/CheckoutPage'
import OrderConfirmationPage from './components/OrderConfirmationPage'
import TrackOrderPage from './components/TrackOrderPage'
import ChatSupportPage from './components/ChatSupportPage'
import WriteReviewPage from './components/WriteReviewPage'
import AccountSettingsPage from './components/AccountSettingsPage'
import VRProductViewer from './components/VRProductViewer'
import LiveAuctionsPage from './components/LiveAuctionsPage'
import AuctionDetailPage from './components/AuctionDetailPage'
import AuctionWinPage from './components/AuctionWinPage'
import DonationScreen from './components/DonationScreen'
import DonationProductListing from './components/DonationProductListing'
import DonationDetailPage from './components/DonationDetailPage'
import DonorRequestsPage from './components/DonorRequestsPage'
import DonationRequestDetailPage from './components/DonationRequestDetailPage'
import MyAcceptedDonationsPage from './components/MyAcceptedDonationsPage'
import ExchangePortal from './components/ExchangePortal'
import CommunityFeedPage from './components/CommunityFeedPage'
import DiscussionDetailPage from './components/DiscussionDetailPage'
import LiveEventsPage from './components/LiveEventsPage'
import EventDetailPage from './components/EventDetailPage'
import EventCheckoutPage from './components/EventCheckoutPage'
import EventConfirmationPage from './components/EventConfirmationPage'
import SwapNegotiation from './components/SwapNegotiation'
import ProductExchange from './components/ProductExchange'
import ExchangeOfferSent from './components/ExchangeOfferSent'
import ExchangeOfferResponse from './components/ExchangeOfferResponse'
import ExchangeChat from './components/ExchangeChat'
import SwapConfirmation from './components/SwapConfirmation'
import MarketplaceSuccess from './components/MarketplaceSuccess'
import SwapSuccessful from './components/SwapSuccessful'
import CustomerOrderDetailsModal from './components/CustomerOrderDetailsModal'
import CustomerOrderDetailsPage from './components/CustomerOrderDetailsPage'
import AuctionOrderExistsModal from './components/AuctionOrderExistsModal'
import { useCart } from './context/CartContext'

function CustomerApp() {
  const { logout } = useAuth()
  const { addToCart, addAuctionProductToCart, clearCart } = useCart()
  const [currentScreen, setCurrentScreen] = useState('home') // 'home', 'products', 'product-detail', 'cart', 'checkout', 'order-confirmation', 'track-order', 'chat-support', 'write-review', 'account-settings', 'vr', 'live-auctions', 'auction-detail', 'auction-win', 'exchange', 'swap-negotiation', 'product-exchange', 'product-exchange-marketplace', 'swap-confirmation', 'marketplace-success', 'donation-screen', 'donation-product-listing'
  const [previousScreen, setPreviousScreen] = useState(null)
  const [selectedProductId, setSelectedProductId] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [searchQuery, setSearchQuery] = useState(null)
  const [selectedProductForVR, setSelectedProductForVR] = useState(null)
  const [wonAuctionItem, setWonAuctionItem] = useState(null)
  const [hasAuctionNotification, setHasAuctionNotification] = useState(false)
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [showOrderDetailsModal, setShowOrderDetailsModal] = useState(false)
  const [selectedExchangeOfferId, setSelectedExchangeOfferId] = useState(null)
  const [exchangeOfferSentData, setExchangeOfferSentData] = useState(null)
  const [chatConversationId, setChatConversationId] = useState(null)
  const [chatOtherUserId, setChatOtherUserId] = useState(null)
  const [chatOtherUserName, setChatOtherUserName] = useState(null)
  const [chatData, setChatData] = useState(null)
  const [swapSuccessData, setSwapSuccessData] = useState(null)
  const [chatOfferId, setChatOfferId] = useState(null)
  const [chatProductId, setChatProductId] = useState(null)
  const [chatProductName, setChatProductName] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [showAuctionOrderExistsModal, setShowAuctionOrderExistsModal] = useState(false)
  const [auctionOrderExistsProductName, setAuctionOrderExistsProductName] = useState('')
  const [auctionOrderExistsData, setAuctionOrderExistsData] = useState(null)
  const [swapItems, setSwapItems] = useState(null)
  const [swapConfirmationData, setSwapConfirmationData] = useState(null)
  const [hasSwapNotification, setHasSwapNotification] = useState(false)
  const [marketplaceListingData, setMarketplaceListingData] = useState(null)
  const [selectedEventId, setSelectedEventId] = useState(null)
  const [selectedEventCategory, setSelectedEventCategory] = useState(null)
  const [eventCheckoutData, setEventCheckoutData] = useState(null)
  const [eventOrderData, setEventOrderData] = useState(null)
  const [selectedDonationRequestId, setSelectedDonationRequestId] = useState(null)
  const [selectedDiscussionId, setSelectedDiscussionId] = useState(null)

  // Fetch notifications for customer
  useEffect(() => {
    const token = localStorage.getItem('sportify_token')
    const uid = localStorage.getItem('sportify_user_id')
    const authed = !!(token || uid)
    if (!authed) return
    fetchNotifications()
    const interval = setInterval(() => {
      fetchNotifications()
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('sportify_token')
      const uid = localStorage.getItem('sportify_user_id')
      if (!token && !uid) return
      const response = await apiService.getNotifications(50, false)
      if (response.success && response.data?.notifications) {
        setNotifications(response.data.notifications)
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
    }
  }

  // Calculate unread notification count
  const unreadNotificationCount = notifications.filter(n => !n.read).length

  const handleLogout = () => {
    logout()
  }

  const handleNavigateToSellerSignUp = () => {
    // Store intent to show seller signup
    localStorage.setItem('sportify_sellerSignUpIntent', 'true')
    // Logout to show auth screens
    logout()
  }

  return (
    <>
      {currentScreen === 'home' && (
        <HomePage
          onNavigateToProducts={(category, search) => {
            setSelectedCategory(category)
            setSearchQuery(search || null)
            setCurrentScreen('products')
          }}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onNavigateToSignUp={() => {
            // Sign up handled by router
          }}
          onNavigateToSellerSignUp={handleNavigateToSellerSignUp}
          onNavigateToTrackOrder={() => setCurrentScreen('track-order')}
          onNavigateToVR={() => {
            setSelectedProductForVR(null) // No product when opened from home
            setPreviousScreen('home')
            setCurrentScreen('vr')
          }}
            onNavigateToLiveAuctions={() => setCurrentScreen('live-auctions')}
          onNavigateToExchange={() => setCurrentScreen('product-exchange')}
          onNavigateToExchangePortal={() => setCurrentScreen('exchange')}
          onNavigateToLiveEvents={() => setCurrentScreen('live-events')}
          onNavigateToDonation={() => setCurrentScreen('donation-screen')}
          onNavigateToCommunity={() => setCurrentScreen('community-feed')}
          onNavigateToEventDetail={(eventId, category) => {
            setSelectedEventId(eventId)
            setSelectedEventCategory(category) // Store category for API call
            setCurrentScreen('event-detail')
          }}
          onNavigateToProductDetail={(productId) => {
            setSelectedProductId(productId)
            setCurrentScreen('product-detail')
          }}
          onAddToCart={(product, quantity) => {
            console.log('Added to cart from home:', product, quantity)
            // TODO: Implement actual cart functionality
          }}
          notificationCount={unreadNotificationCount}
          onNotificationClick={async (notification) => {
            // Mark notification as read when clicked (if not already read)
            if (notification && !notification.read && notification.id) {
              try {
                await apiService.markNotificationAsRead(notification.id)
                // Update local state immediately
                setNotifications(prev => 
                  prev.map(n => n.id === notification.id ? { ...n, read: true } : n)
                )
                // Refresh notifications to ensure sync with backend
                setTimeout(() => {
                  fetchNotifications()
                }, 500)
              } catch (error) {
                console.error('Failed to mark notification as read:', error)
              }
            }

            if (notification && notification.type === 'auction-won') {
              // Handle auction won notification - clear cart, add only auction product, and go to cart
              try {
                // Notification model uses 'data' field, but also check 'metadata' for backward compatibility
                const notificationData = notification.data || notification.metadata || {}
                const productId = notificationData.productId || notification.relatedEntityId
                const bidAmount = notificationData.bidAmount
                const bidId = notificationData.bidId
                const productName = notificationData.productName || notification.body?.match(/for "([^"]+)/)?.[1] || notification.message?.match(/for '([^']+)/)?.[1] || 'this product'
                
                if (productId && bidAmount) {
                  // Check if an order already exists for this auction product
                  let hasExistingOrder = false
                  let existingOrderData = null
                  
                  // First, check if bidId exists and check bid status
                  if (bidId) {
                    try {
                      // Try to get the bid to check its status
                      const bidResponse = await apiService.getCurrentBid(productId)
                      if (bidResponse.success && bidResponse.data?.bid) {
                        const bid = bidResponse.data.bid
                        // If bid status is 'won', an order was already placed
                        if (bid.status === 'won' || bid.status === 'completed') {
                          hasExistingOrder = true
                        }
                      }
                    } catch (error) {
                      console.error('Error checking bid status:', error)
                    }
                  }
                  
                  // Also check existing orders
                  if (!hasExistingOrder) {
                    const ordersResponse = await apiService.getOrders()
                    if (ordersResponse.success && ordersResponse.data?.orders) {
                      // Convert productId to string for comparison
                      const productIdStr = String(productId).trim()
                      
                      const existingOrder = ordersResponse.data.orders.find(order => {
                        // Check if any item in the order is for this auction product
                        return order.items?.some(item => {
                          // Handle different productId formats (ObjectId, string, nested object from populate)
                          let itemProductId = ''
                          if (item.productId) {
                            if (typeof item.productId === 'string') {
                              itemProductId = item.productId.trim()
                            } else if (item.productId._id) {
                              // When populated, productId is an object with _id
                              itemProductId = String(item.productId._id).trim()
                            } else if (item.productId.toString) {
                              itemProductId = item.productId.toString().trim()
                            }
                          }
                          
                          // Check if it's the same product
                          const isSameProduct = itemProductId === productIdStr
                          
                          // Check if it's an auction product (can be true, 'true', or 1)
                          const isAuction = item.isAuction === true || item.isAuction === 'true' || item.isAuction === 1
                          
                          // If bidId is available, also check it (most reliable check)
                          if (bidId && item.bidId) {
                            const itemBidId = String(item.bidId).trim()
                            const notificationBidId = String(bidId).trim()
                            if (itemBidId === notificationBidId) {
                              console.log('Found existing order by bidId:', order._id, 'bidId:', itemBidId)
                              return true
                            }
                          }
                          
                          // Otherwise, check by productId and isAuction flag
                          // For auction products, if productId matches and isAuction is true, it's likely the same
                          if (isSameProduct && isAuction) {
                            console.log('Found existing order by productId and isAuction:', order._id, 'productId:', itemProductId)
                            return true
                          }
                          
                          return false
                        })
                      })
                      
                      if (existingOrder) {
                        hasExistingOrder = true
                        existingOrderData = existingOrder
                        console.log('Found existing order for auction product:', existingOrder._id)
                      }
                    }
                  }
                  
                  if (hasExistingOrder) {
                    // Show modal instead of alert
                    setShowAuctionOrderExistsModal(true)
                    setAuctionOrderExistsProductName(productName)
                    // Store order data for modal display
                    if (existingOrderData) {
                      setAuctionOrderExistsData({
                        orderId: existingOrderData._id || existingOrderData.orderId || existingOrderData.id,
                        orderDate: existingOrderData.createdAt || existingOrderData.created_at || existingOrderData.date,
                        orderStatus: existingOrderData.status
                      })
                    }
                    return
                  }
                  
                  // Clear cart first to remove any other products
                  clearCart()
                  
                  // Clear server-side cart
                  try {
                    await apiService.clearCart()
                  } catch (err) {
                    console.error('Failed to clear server cart:', err)
                  }
                  
                  // Fetch product details
                  const productResponse = await apiService.getCustomerProduct(productId)
                  
                  if (productResponse.success && productResponse.data) {
                    const product = productResponse.data.product
                    
                    // Add auction product to local cart context
                    addAuctionProductToCart(
                      {
                        id: product._id,
                        _id: product._id,
                        name: product.productTitle,
                        productTitle: product.productTitle,
                        imageUrl: product.productImages?.[0]?.url || product.productImages?.[0]?.path,
                        images: product.productImages,
                        seller: product.seller?.name || 'Seller',
                        sellerId: product.seller?._id || product.sellerId,
                      },
                      bidAmount,
                      1,
                      bidId
                    )
                    
                    // Add auction product to server-side cart with winning bid amount
                    try {
                      await apiService.addAuctionToCart(productId, 1, bidAmount, bidId)
                    } catch (err) {
                      console.error('Failed to add to server cart:', err)
                      // Continue anyway - local cart is updated
                    }
                    
                    // Delete the notification after successfully adding to cart
                    if (notification.id || notification._id) {
                      try {
                        const notificationId = notification.id || notification._id
                        await apiService.deleteNotification(notificationId)
                        // Remove notification from local state
                        setNotifications(prev => prev.filter(n => {
                          const nId = n.id || n._id
                          return nId !== notificationId
                        }))
                      } catch (err) {
                        console.error('Failed to delete notification:', err)
                        // Continue anyway - item is in cart
                      }
                    }
                    
                    // Navigate to cart screen to display the product
                    setCurrentScreen('cart')
                  } else {
                    alert('Failed to load product details. Please try again.')
                  }
                } else {
                  alert('Invalid auction notification data.')
                }
              } catch (error) {
                console.error('Failed to process auction win:', error)
                alert('Failed to process auction win. Please try again.')
              }
            } else if (notification && notification.type === 'swap-confirmation') {
              setSwapConfirmationData(notification.swapData)
              setCurrentScreen('swap-confirmation')
            } else if (notification && (
              notification.type === 'order-placed' ||
              notification.type === 'order-updated' ||
              notification.type === 'order-shipped' ||
              notification.type === 'order-delivered' ||
              notification.type === 'order-cancelled'
            )) {
              // Handle order notifications - navigate to order details screen
              const orderId = notification.metadata?.orderIdForDetails || 
                             notification.relatedEntityId || 
                             notification.metadata?.orderId
              if (orderId) {
                // Store order ID and navigate to order details
                localStorage.setItem('selectedOrderId', orderId)
                setSelectedOrderId(orderId)
                setCurrentScreen('order-details')
              }
            } else if (notification && (
              notification.type === 'exchange-offer' ||
              notification.type === 'exchange-accepted' ||
              notification.type === 'exchange-rejected'
            )) {
              // Handle exchange offer notification - navigate to exchange offer response screen
              const offerId = notification.metadata?.offerId || notification.relatedEntityId
              if (offerId) {
                setSelectedExchangeOfferId(offerId)
                setCurrentScreen('exchange-offer-response')
              } else {
                setCurrentScreen('exchange')
              }
            }
          }}
          notifications={notifications}
          onMarkAllNotificationsAsRead={async () => {
            try {
              await apiService.markAllNotificationsAsRead()
              // Update local state - mark all as read
              setNotifications(prev => prev.map(n => ({ ...n, read: true })))
              // Refresh notifications to ensure sync with backend
              setTimeout(() => {
                fetchNotifications()
              }, 500)
            } catch (error) {
              console.error('Failed to mark all notifications as read:', error)
            }
          }}
          onLogout={handleLogout}
        />
      )}
        {currentScreen === 'products' && (
          <ProductListingPage
            category={selectedCategory}
            searchQuery={searchQuery}
            onNavigateToLiveAuctions={() => setCurrentScreen('live-auctions')}
            onNavigateToHome={() => {
              setSelectedCategory(null)
              setSearchQuery(null)
              setCurrentScreen('home')
            }}
            onNavigateToProductDetail={(productId) => {
              setSelectedProductId(productId)
              setCurrentScreen('product-detail')
            }}
            onNavigateToCart={() => setCurrentScreen('cart')}
            onNavigateToVR={(product) => {
              setSelectedProductForVR(product)
              setPreviousScreen('products')
              setCurrentScreen('vr')
            }}
            onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          />
        )}
      {currentScreen === 'product-detail' && (
        <ProductDetailPage
          productId={selectedProductId}
          key={`product-detail-${selectedProductId}`}
          onNavigateBack={() => setCurrentScreen('products')}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onNavigateToWriteReview={() => setCurrentScreen('write-review')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onNavigateToVR={(product) => {
            setSelectedProductForVR(product)
            setPreviousScreen('product-detail')
            setCurrentScreen('vr')
          }}
          onNavigateToCheckout={() => setCurrentScreen('checkout')}
          onContactSeller={(sellerId, sellerName, productId, productName) => {
            setChatOtherUserId(sellerId)
            setChatOtherUserName(sellerName)
            setChatProductId(productId)
            setChatProductName(productName)
            setChatOfferId(null) // Not an exchange offer
            setChatConversationId(null) // Will be created
            setCurrentScreen('exchange-chat')
          }}
          onNavigateToProductDetail={(productId) => {
            setSelectedProductId(productId)
            setCurrentScreen('product-detail')
          }}
        />
      )}
      {currentScreen === 'cart' && (
        <ShoppingCartPage
          onNavigateBack={() => setCurrentScreen('products')}
          onNavigateToProduct={(productId) => {
            setSelectedProductId(productId)
            setCurrentScreen('product-detail')
          }}
          onNavigateToCheckout={() => setCurrentScreen('checkout')}
        />
      )}
      {currentScreen === 'checkout' && (
        <CheckoutPage
          onNavigateBack={() => setCurrentScreen('cart')}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onConfirmOrder={(order) => {
            // Store order data and navigate to confirmation
            if (order) {
              localStorage.setItem('lastOrder', JSON.stringify(order))
              // Small delay to ensure localStorage is written before navigation
              setTimeout(() => {
                setCurrentScreen('order-confirmation')
              }, 100)
            } else {
              // If no order data, try to get from localStorage
              const lastOrder = localStorage.getItem('lastOrder')
              if (lastOrder) {
                setCurrentScreen('order-confirmation')
              } else {
                console.error('No order data available for confirmation')
                setCurrentScreen('home')
              }
            }
          }}
        />
      )}
      {currentScreen === 'order-confirmation' && (
        <OrderConfirmationPage
          onNavigateToHome={() => setCurrentScreen('home')}
          onNavigateToTrackOrder={() => setCurrentScreen('track-order')}
          onNavigateToProducts={() => {
            setSelectedCategory(null)
            setCurrentScreen('products')
          }}
          orderData={(() => {
            try {
              const lastOrder = localStorage.getItem('lastOrder')
              return lastOrder ? JSON.parse(lastOrder) : null
            } catch (e) {
              return null
            }
          })()}
        />
      )}
      {currentScreen === 'track-order' && (
        <TrackOrderPage
          onNavigateBack={() => setCurrentScreen('home')}
          onNavigateToSupport={() => setCurrentScreen('chat-support')}
          onNavigateToProducts={() => {
            setSelectedCategory(null)
            setCurrentScreen('products')
          }}
          onNavigateToWriteReview={(productId) => {
            setSelectedProductId(productId)
            setCurrentScreen('write-review')
          }}
          orderId={(() => {
            try {
              const lastOrder = localStorage.getItem('lastOrder')
              if (lastOrder) {
                const parsed = JSON.parse(lastOrder)
                return parsed._id || parsed.orderId
              }
            } catch (e) {
              return null
            }
            return null
          })()}
        />
      )}
      {currentScreen === 'chat-support' && (
        <ChatSupportPage
          onNavigateBack={() => setCurrentScreen('track-order')}
          onNavigateToHome={() => setCurrentScreen('home')}
        />
      )}
      {currentScreen === 'write-review' && (
        <WriteReviewPage
          productId={selectedProductId}
          orderId={selectedOrderId}
          onNavigateBack={() => setCurrentScreen('product-detail')}
          onSubmitReview={(reviewData) => {
            console.log('Review submitted:', reviewData)
            // Navigate back to product detail to see the new review
            setCurrentScreen('product-detail')
          }}
        />
      )}
      {currentScreen === 'account-settings' && (
        <AccountSettingsPage
          onNavigateBack={() => setCurrentScreen('home')}
          onLogout={handleLogout}
        />
      )}
      {currentScreen === 'vr' && (
        <VRProductViewer
          product={selectedProductForVR}
          onClose={() => {
            setSelectedProductForVR(null)
            setCurrentScreen(previousScreen || 'home')
            setPreviousScreen(null)
          }}
          onSelectProduct={(product) => {
            setSelectedProductForVR(product)
          }}
          onAddToCart={async (product, quantity) => {
            try {
              addToCart(product, quantity)
              
              // Sync with server if it's a real product
              const productId = product.id || product._id
              if (productId && typeof productId === 'string' && !productId.startsWith('demo_')) {
                const token = localStorage.getItem('sportify_token')
                if (token) {
                  try {
                    await apiService.addToCart(productId, quantity)
                  } catch (apiErr) {
                    console.error('Failed to sync with server cart:', apiErr)
                  }
                }
              }

              // Show success feedback
              const toast = document.createElement('div')
              toast.className = 'fixed top-4 right-4 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg z-[200] flex items-center gap-2 animate-fade-in'
              toast.innerHTML = `
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                <span>Added to Cart!</span>
              `
              document.body.appendChild(toast)
              setTimeout(() => {
                toast.remove()
              }, 3000)
            } catch (err) {
              console.error('Failed to add to cart:', err)
              alert(err.message || 'Failed to add product to cart')
            }
          }}
          onNavigateToCart={() => setCurrentScreen('cart')}
        />
      )}
      {currentScreen === 'live-auctions' && (
        <LiveAuctionsPage
          onNavigateToHome={() => setCurrentScreen('home')}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onNavigateToAuctionWin={(item) => {
            setWonAuctionItem(item)
            setHasAuctionNotification(true)
            setCurrentScreen('auction-win')
          }}
          onAuctionWon={(item) => {
            // This callback is no longer used - notifications are created by backend when auction ends
            // Keeping for backward compatibility but not creating notifications here
          }}
          notificationCount={unreadNotificationCount}
          onNotificationClick={async (notification) => {
            // Mark notification as read when clicked
            if (notification && !notification.read && notification.id) {
              try {
                await apiService.markNotificationAsRead(notification.id)
                // Update local state
                setNotifications(prev => 
                  prev.map(n => n.id === notification.id ? { ...n, read: true } : n)
                )
              } catch (error) {
                console.error('Failed to mark notification as read:', error)
              }
            }

            if (notification && notification.type === 'auction-win') {
              setCurrentScreen('auction-win')
            }
          }}
          notifications={notifications}
          onNavigateToAuctionDetail={(productId) => {
            setSelectedProductId(productId)
            setCurrentScreen('auction-detail')
          }}
        />
      )}
      {currentScreen === 'auction-detail' && (
        <AuctionDetailPage
          productId={selectedProductId}
          onNavigateBack={() => setCurrentScreen('live-auctions')}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onNavigateToAuctionWin={(item) => {
            setWonAuctionItem(item)
            setHasAuctionNotification(true)
            setCurrentScreen('auction-win')
          }}
          onAuctionWon={(item) => {
            // Handle auction won
          }}
          onNavigateToChat={(sellerId, sellerName, productId, productName) => {
            setChatOtherUserId(sellerId)
            setChatOtherUserName(sellerName)
            setChatProductId(productId)
            setChatProductName(productName)
            setChatOfferId(null) // Not an exchange offer
            setChatConversationId(null) // Will be created by ExchangeChat
            setCurrentScreen('exchange-chat')
          }}
        />
      )}
      {currentScreen === 'donation-screen' && (
        <DonationScreen
          onNavigateBack={() => setCurrentScreen('home')}
          onNavigateToHome={() => setCurrentScreen('home')}
          onNavigateToProducts={(category) => {
            setSelectedCategory(category)
            setCurrentScreen('products')
          }}
          onNavigateToProductDetail={(productId) => {
            console.log('DonationScreen: Navigating to donation-detail with productId:', productId)
            setSelectedProductId(productId)
            setCurrentScreen('donation-detail')
          }}
          onNavigateToAuctionDetail={(productId) => {
            setSelectedProductId(productId)
            setCurrentScreen('auction-detail')
          }}
          onNavigateToChat={(chatData) => {
            setChatOtherUserId(chatData.otherUserId)
            setChatOtherUserName(chatData.otherUserName)
            setChatProductId(chatData.productId)
            setChatProductName(chatData.productName)
            setChatOfferId(null)
            setChatConversationId(chatData.conversationId)
            setCurrentScreen('exchange-chat')
          }}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onNavigateToSignUp={() => {
            // Sign up handled by router
          }}
          onNavigateToSignIn={() => {
            // Sign in handled by router
          }}
          onNavigateToMyAcceptedDonations={() => setCurrentScreen('my-accepted-donations')}
          onLogout={handleLogout}
          notificationCount={unreadNotificationCount}
          onNotificationClick={async (notification) => {
            // Mark notification as read when clicked
            if (notification && !notification.read && notification.id) {
              try {
                await apiService.markNotificationAsRead(notification.id)
                setNotifications(prev => 
                  prev.map(n => n.id === notification.id ? { ...n, read: true } : n)
                )
              } catch (error) {
                console.error('Failed to mark notification as read:', error)
              }
            }

            if (notification && notification.type === 'auction-win') {
              setCurrentScreen('auction-win')
            } else if (notification && (
              notification.type === 'order-placed' ||
              notification.type === 'order-updated' ||
              notification.type === 'order-shipped' ||
              notification.type === 'order-delivered' ||
              notification.type === 'order-cancelled'
            )) {
              const orderId = notification.metadata?.orderIdForDetails || 
                             notification.relatedEntityId || 
                             notification.metadata?.orderId
              if (orderId) {
                localStorage.setItem('selectedOrderId', orderId)
                setSelectedOrderId(orderId)
                setCurrentScreen('order-details')
              }
            } else if (notification && (
              notification.type === 'exchange-offer' ||
              notification.type === 'exchange-accepted' ||
              notification.type === 'exchange-rejected'
            )) {
              const offerId = notification.metadata?.offerId || notification.relatedEntityId
              if (offerId) {
                setSelectedExchangeOfferId(offerId)
                setCurrentScreen('exchange-offer-response')
              } else {
                setCurrentScreen('exchange')
              }
            } else if (notification && notification.type === 'donation-accepted') {
              // Navigate to donation request detail page
              // Check multiple possible locations for requestId
              // The notification.data field contains the requestId
              const requestId = notification.data?.requestId || 
                               notification.data?.relatedEntityId ||
                               notification.metadata?.requestId || 
                               notification.relatedEntityId
              
              console.log('Donation accepted notification clicked:', {
                notification,
                requestId,
                data: notification.data,
                metadata: notification.metadata,
                relatedEntityId: notification.relatedEntityId,
                fullNotification: JSON.stringify(notification, null, 2)
              })
              
              if (requestId) {
                setSelectedDonationRequestId(String(requestId))
                setCurrentScreen('donation-request-detail')
              } else {
                // Fallback: navigate to accepted donations page
                console.log('No requestId found, navigating to accepted donations page')
                setCurrentScreen('my-accepted-donations')
              }
            } else if (notification && notification.type === 'donation-request') {
              // Navigate to donor requests page for donors
              setCurrentScreen('donor-requests')
            }
          }}
          notifications={notifications}
          onMarkAllNotificationsAsRead={async () => {
            try {
              await apiService.markAllNotificationsAsRead()
              setNotifications(prev => prev.map(n => ({ ...n, read: true })))
              setTimeout(() => {
                fetchNotifications()
              }, 500)
            } catch (error) {
              console.error('Failed to mark all notifications as read:', error)
            }
          }}
          onNavigateToProductExchange={() => setCurrentScreen('product-exchange-marketplace')}
          onNavigateToDonationProductListing={() => setCurrentScreen('donation-product-listing')}
          onNavigateToDonorRequests={() => setCurrentScreen('donor-requests')}
        />
      )}
      {currentScreen === 'donation-product-listing' && (
        <DonationProductListing
          onNavigateBack={() => setCurrentScreen('donation-screen')}
          onNavigateToHome={() => setCurrentScreen('home')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
        />
      )}
      {currentScreen === 'donation-detail' && (
        <DonationDetailPage
          donationId={selectedProductId}
          key={`donation-detail-${selectedProductId}`}
          onNavigateBack={() => setCurrentScreen('donation-screen')}
          onNavigateToChat={(chatData) => {
            setChatOtherUserId(chatData.otherUserId)
            setChatOtherUserName(chatData.otherUserName)
            setChatProductId(chatData.productId)
            setChatProductName(chatData.productName)
            setChatOfferId(null)
            setChatConversationId(chatData.conversationId)
            setCurrentScreen('exchange-chat')
          }}
        />
      )}
      {currentScreen === 'donor-requests' && (
        <DonorRequestsPage
          onNavigateBack={() => setCurrentScreen('donation-screen')}
        />
      )}
      {currentScreen === 'donation-request-detail' && (
        <DonationRequestDetailPage
          requestId={selectedDonationRequestId}
          onNavigateBack={() => {
            setSelectedDonationRequestId(null)
            setCurrentScreen('donation-screen')
          }}
          onNavigateToChat={(chatData) => {
            setChatOtherUserId(chatData.otherUserId)
            setChatOtherUserName(chatData.otherUserName)
            setChatProductId(chatData.productId)
            setChatProductName(chatData.productName)
            setChatOfferId(null)
            setChatConversationId(chatData.conversationId)
            // Store the previous screen so we can return to it
            setCurrentScreen('exchange-chat')
          }}
        />
      )}
      {currentScreen === 'my-accepted-donations' && (
        <MyAcceptedDonationsPage
          onNavigateBack={() => setCurrentScreen('donation-screen')}
          onNavigateToRequestDetail={(requestId) => {
            setSelectedDonationRequestId(requestId)
            setCurrentScreen('donation-request-detail')
          }}
        />
      )}
      {currentScreen === 'community-feed' && (
        <CommunityFeedPage
          onNavigateBack={() => setCurrentScreen('home')}
          onNavigateToDiscussionDetail={(discussionId) => {
            setSelectedDiscussionId(discussionId)
            setCurrentScreen('discussion-detail')
          }}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onLogout={logout}
        />
      )}
      {currentScreen === 'discussion-detail' && (
        <DiscussionDetailPage
          discussionId={selectedDiscussionId}
          onNavigateBack={() => {
            setSelectedDiscussionId(null)
            setCurrentScreen('community-feed')
          }}
          onNavigateToDiscussionDetail={(discussionId) => {
            setSelectedDiscussionId(discussionId)
            // Stay on discussion-detail screen, just update the discussion
          }}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onLogout={logout}
        />
      )}
      {currentScreen === 'live-events' && (
        <LiveEventsPage
          onNavigateToHome={() => setCurrentScreen('home')}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onNavigateToEventDetail={(eventId, category) => {
            setSelectedEventId(eventId)
            setSelectedEventCategory(category) // Store category for API call
            setCurrentScreen('event-detail')
          }}
          notificationCount={unreadNotificationCount}
          onNotificationClick={async (notification) => {
            // Mark notification as read when clicked
            if (notification && !notification.read && notification.id) {
              try {
                await apiService.markNotificationAsRead(notification.id)
                // Update local state
                setNotifications(prev => 
                  prev.map(n => n.id === notification.id ? { ...n, read: true } : n)
                )
                // Refresh notifications to ensure sync with backend
                setTimeout(() => {
                  fetchNotifications()
                }, 500)
              } catch (error) {
                console.error('Failed to mark notification as read:', error)
              }
            }
          }}
          notifications={notifications}
          onMarkAllNotificationsAsRead={async () => {
            try {
              await apiService.markAllNotificationsAsRead()
              // Update local state - mark all as read
              setNotifications(prev => prev.map(n => ({ ...n, read: true })))
              // Refresh notifications to ensure sync with backend
              setTimeout(() => {
                fetchNotifications()
              }, 500)
            } catch (error) {
              console.error('Failed to mark all notifications as read:', error)
            }
          }}
          onLogout={handleLogout}
        />
      )}
      {currentScreen === 'event-detail' && (
        <EventDetailPage
          eventId={selectedEventId}
          category={selectedEventCategory}
          onNavigateBack={() => setCurrentScreen('live-events')}
          onNavigateToEventDetail={(eventId, category) => {
            setSelectedEventId(eventId)
            setSelectedEventCategory(category)
            // Stay on event-detail screen, just update the event
          }}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onNavigateToCheckout={(checkoutData) => {
            setEventCheckoutData(checkoutData)
            setCurrentScreen('event-checkout')
          }}
          notificationCount={unreadNotificationCount}
          onNotificationClick={async (notification) => {
            if (notification && !notification.read && notification.id) {
              try {
                await apiService.markNotificationAsRead(notification.id)
                setNotifications(prev => 
                  prev.map(n => n.id === notification.id ? { ...n, read: true } : n)
                )
                setTimeout(() => {
                  fetchNotifications()
                }, 500)
              } catch (error) {
                console.error('Failed to mark notification as read:', error)
              }
            }
          }}
          notifications={notifications}
          onMarkAllNotificationsAsRead={async () => {
            try {
              await apiService.markAllNotificationsAsRead()
              setNotifications(prev => prev.map(n => ({ ...n, read: true })))
              setTimeout(() => {
                fetchNotifications()
              }, 500)
            } catch (error) {
              console.error('Failed to mark all notifications as read:', error)
            }
          }}
          onLogout={handleLogout}
        />
      )}
      {currentScreen === 'event-checkout' && (
        <EventCheckoutPage
          eventData={eventCheckoutData}
          onNavigateBack={() => setCurrentScreen('event-detail')}
          onConfirmOrder={(orderData) => {
            setEventOrderData(orderData)
            setCurrentScreen('event-confirmation')
          }}
        />
      )}
      {currentScreen === 'event-confirmation' && (
        <EventConfirmationPage
          orderData={eventOrderData}
          onNavigateToHome={() => {
            setEventOrderData(null)
            setEventCheckoutData(null)
            setCurrentScreen('home')
          }}
          onNavigateToEvents={() => {
            setEventOrderData(null)
            setEventCheckoutData(null)
            setCurrentScreen('live-events')
          }}
          onNavigateToEventDetail={(eventId, category) => {
            setSelectedEventId(eventId)
            setSelectedEventCategory(category)
            setCurrentScreen('event-detail')
          }}
        />
      )}
      {currentScreen === 'auction-win' && (
        <AuctionWinPage
          item={wonAuctionItem}
          onNavigateToHome={() => {
            setWonAuctionItem(null)
            setHasAuctionNotification(false)
            setCurrentScreen('home')
          }}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onPayNow={() => setCurrentScreen('checkout')}
          onContactSeller={() => setCurrentScreen('chat-support')}
          notificationCount={unreadNotificationCount}
          onNotificationClick={async (notification) => {
            // Mark notification as read when clicked
            if (notification && !notification.read && notification.id) {
              try {
                await apiService.markNotificationAsRead(notification.id)
                // Update local state
                setNotifications(prev => 
                  prev.map(n => n.id === notification.id ? { ...n, read: true } : n)
                )
              } catch (error) {
                console.error('Failed to mark notification as read:', error)
              }
            }

            // Already on auction-win page, clear notification
            setHasAuctionNotification(false)
          }}
          notifications={notifications}
        />
      )}
      {currentScreen === 'exchange' && (
        <ExchangePortal
          onNavigateToHome={() => setCurrentScreen('home')}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          notificationCount={unreadNotificationCount}
          onNotificationClick={(notification) => {
            if (notification && notification.type === 'auction-win') {
              setCurrentScreen('auction-win')
            } else if (notification && (
              notification.type === 'order-placed' ||
              notification.type === 'order-updated' ||
              notification.type === 'order-shipped' ||
              notification.type === 'order-delivered' ||
              notification.type === 'order-cancelled'
            )) {
              const orderId = notification.metadata?.orderIdForDetails || 
                             notification.relatedEntityId || 
                             notification.metadata?.orderId
              if (orderId) {
                setSelectedOrderId(orderId)
                setShowOrderDetailsModal(true)
              }
            }
          }}
          notifications={notifications}
          onNavigateToSwapNegotiation={(swapData) => {
            setSwapItems(swapData)
            setCurrentScreen('swap-negotiation')
          }}
          onNavigateToProductExchange={() => setCurrentScreen('product-exchange-marketplace')}
          onNavigateToExchangeOfferResponse={(offerId) => {
            setSelectedExchangeOfferId(offerId)
            setCurrentScreen('exchange-offer-response')
          }}
          onNavigateToChat={(chatInfo) => {
            setChatData(chatInfo)
            setCurrentScreen('exchange-chat')
          }}
          onNavigateToSwapSuccess={(data) => {
            setSwapSuccessData(data)
            setCurrentScreen('swap-success')
          }}
        />
      )}
      {currentScreen === 'swap-negotiation' && (
        <SwapNegotiation
          yourItem={swapItems?.yourItem}
          theirItem={swapItems?.theirItem}
          onNavigateToHome={() => {
            setSwapItems(null)
            setCurrentScreen('home')
          }}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onConfirmSwap={() => {
            if (!swapItems || !swapItems.yourItem || !swapItems.theirItem) {
              alert('Select items to swap first')
              setSwapItems(null)
              setCurrentScreen('exchange')
              return
            }
            const confirmationData = {
              yourItem: swapItems.yourItem,
              theirItem: swapItems.theirItem,
              referenceId: `#SWAP${Math.floor(Math.random() * 100000)}`
            }
            setSwapConfirmationData(confirmationData)
            const newNotification = {
              type: 'swap-confirmation',
              title: 'Swap Confirmed!',
              message: `Your swap for ${confirmationData.yourItem.name} has been confirmed`,
              time: 'Just now',
              read: false,
              swapData: confirmationData
            }
            setNotifications(prev => [newNotification, ...prev])
            setHasSwapNotification(true)
            setSwapItems(null)
            setCurrentScreen('swap-confirmation')
          }}
          onNavigateToChat={(chatInfo) => {
            setChatData(chatInfo)
            setCurrentScreen('exchange-chat')
          }}
          onReportIssue={() => {
            console.log('Issue reported')
            setSwapItems(null)
            setCurrentScreen('exchange')
          }}
        />
      )}
      {currentScreen === 'exchange-chat' && chatData && (
        <ExchangeChat
          conversationId={chatData.conversationId}
          otherUserId={chatData.otherUserId}
          otherUserName={chatData.otherUserName}
          productId={chatData.productId}
          productName={chatData.productName}
          onBack={() => {
            setChatData(null)
            setCurrentScreen('exchange')
          }}
        />
      )}
      {currentScreen === 'swap-success' && swapSuccessData && (
        <SwapSuccessful
          yourItem={swapSuccessData.yourItem}
          theirItem={swapSuccessData.theirItem}
          onNavigateToHome={() => {
            setSwapSuccessData(null)
            setCurrentScreen('home')
          }}
          onNavigateToExchangePortal={() => {
            setSwapSuccessData(null)
            setCurrentScreen('exchange')
          }}
        />
      )}
      {currentScreen === 'product-exchange' && (
        <ProductExchange
          onNavigateToHome={() => setCurrentScreen('home')}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onNavigateToExchangePortal={() => setCurrentScreen('exchange')}
          onNavigateToProducts={() => setCurrentScreen('products')}
          onNavigateToMarketplaceSuccess={(listingData) => {
            setMarketplaceListingData(listingData)
            setCurrentScreen('marketplace-success')
          }}
          onNavigateToExchangeOfferSent={(data) => {
            setExchangeOfferSentData(data)
            setCurrentScreen('exchange-offer-sent')
          }}
          fromMarketplace={false}
        />
      )}
      {currentScreen === 'product-exchange-marketplace' && (
        <ProductExchange
          onNavigateToHome={() => setCurrentScreen('home')}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onNavigateToExchangePortal={() => setCurrentScreen('exchange')}
          onNavigateToProducts={() => setCurrentScreen('products')}
          onNavigateToMarketplaceSuccess={(listingData) => {
            setMarketplaceListingData(listingData)
            setCurrentScreen('marketplace-success')
          }}
          onNavigateToExchangeOfferSent={(data) => {
            setExchangeOfferSentData(data)
            setCurrentScreen('exchange-offer-sent')
          }}
          fromMarketplace={true}
        />
      )}

      {currentScreen === 'exchange-offer-sent' && exchangeOfferSentData && (
        <ExchangeOfferSent
          offerDetails={exchangeOfferSentData}
          receiverName={exchangeOfferSentData.receiverName}
          receiverId={exchangeOfferSentData.receiverId}
          onChatWithReceiver={(receiverId, receiverName) => {
            // Navigate to chat screen (you can implement chat later)
            alert(`Chat with ${receiverName} - Chat feature coming soon!`)
            // setCurrentScreen('chat')
            // setChatUserId(receiverId)
          }}
          onBack={() => {
            setExchangeOfferSentData(null)
            setCurrentScreen('product-exchange')
          }}
          onViewMyOffers={() => {
            setExchangeOfferSentData(null)
            setCurrentScreen('exchange')
          }}
        />
      )}

      {currentScreen === 'exchange-offer-response' && (
        <ExchangeOfferResponse
          offerId={selectedExchangeOfferId}
          onAccept={(offer) => {
            // Success modal is handled in ExchangeOfferResponse component
            // Don't navigate away immediately - let user see the success modal
          }}
          onDecline={(offer) => {
            setSelectedExchangeOfferId(null)
            setCurrentScreen('exchange')
          }}
          onChatWithOfferer={(offererId, offererName, offerId) => {
            setChatOtherUserId(offererId)
            setChatOtherUserName(offererName)
            setChatOfferId(offerId)
            setCurrentScreen('exchange-chat')
          }}
          onBack={() => {
            setSelectedExchangeOfferId(null)
            setCurrentScreen('exchange')
          }}
          onNavigateToExchange={() => {
            setSelectedExchangeOfferId(null)
            setCurrentScreen('exchange')
          }}
        />
      )}
      {currentScreen === 'swap-confirmation' && (
        <SwapConfirmation
          swapDetails={swapConfirmationData}
          onNavigateToHome={() => {
            setSwapConfirmationData(null)
            setCurrentScreen('home')
          }}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onNavigateToExchangePortal={() => {
            setSwapConfirmationData(null)
            setCurrentScreen('exchange')
          }}
          onNavigateToTrackSwap={() => {
            // Navigate to track order or swap tracking page
            setSwapConfirmationData(null)
            setCurrentScreen('track-order')
          }}
        />
      )}
      {currentScreen === 'marketplace-success' && (
        <MarketplaceSuccess
          listingData={marketplaceListingData}
          onNavigateToHome={() => {
            setMarketplaceListingData(null)
            setCurrentScreen('home')
          }}
          onNavigateToCart={() => setCurrentScreen('cart')}
          onNavigateToAccountSettings={() => setCurrentScreen('account-settings')}
          onNavigateToExchangePortal={() => {
            setMarketplaceListingData(null)
            setCurrentScreen('exchange')
          }}
          onNavigateToProducts={() => setCurrentScreen('products')}
        />
      )}

      {/* Order Details Page */}
      {currentScreen === 'order-details' && (
        <CustomerOrderDetailsPage
          orderId={selectedOrderId || localStorage.getItem('selectedOrderId')}
          onNavigateBack={() => {
            setCurrentScreen('home')
            setSelectedOrderId(null)
            localStorage.removeItem('selectedOrderId')
          }}
          onNavigateToHome={() => {
            setCurrentScreen('home')
            setSelectedOrderId(null)
            localStorage.removeItem('selectedOrderId')
          }}
        />
      )}

      {/* Order Details Modal (for other contexts like Exchange Portal) */}
      {showOrderDetailsModal && (
        <CustomerOrderDetailsModal
          orderId={selectedOrderId}
          isOpen={showOrderDetailsModal}
          onClose={() => {
            setShowOrderDetailsModal(false)
            setSelectedOrderId(null)
          }}
        />
      )}

      {/* Auction Order Exists Modal */}
      <AuctionOrderExistsModal
        isOpen={showAuctionOrderExistsModal}
        onClose={() => {
          setShowAuctionOrderExistsModal(false)
          setAuctionOrderExistsProductName('')
          setAuctionOrderExistsData(null)
        }}
        onViewOrderHistory={() => {
          setCurrentScreen('account-settings')
        }}
        productName={auctionOrderExistsProductName}
        orderId={auctionOrderExistsData?.orderId}
        orderDate={auctionOrderExistsData?.orderDate}
        orderStatus={auctionOrderExistsData?.orderStatus}
      />
      {currentScreen === 'exchange-chat' && (
        <ExchangeChat
          conversationId={chatConversationId}
          otherUserId={chatOtherUserId}
          otherUserName={chatOtherUserName}
          offerId={chatOfferId}
          productId={chatProductId}
          productName={chatProductName}
          onBack={() => {
            // Store context before clearing
            const hadOfferId = chatOfferId
            const hadDonationRequestId = selectedDonationRequestId
            const donationRequestId = localStorage.getItem('lastDonationRequestId')
            const donationId = localStorage.getItem('lastDonationDetailId')
            
            // Clear chat state
            setChatConversationId(null)
            setChatOtherUserId(null)
            setChatOtherUserName(null)
            setChatProductId(null)
            setChatProductName(null)
            setChatOfferId(null)
            
            // Clear stored IDs
            localStorage.removeItem('lastDonationRequestId')
            localStorage.removeItem('lastDonationDetailId')
            
            // Navigate back based on context
            if (hadOfferId) {
              setCurrentScreen('exchange-offer-response')
            } else if (hadDonationRequestId || donationRequestId) {
              // Return to donation request detail page
              if (donationRequestId && !hadDonationRequestId) {
                setSelectedDonationRequestId(donationRequestId)
              }
              setCurrentScreen('donation-request-detail')
            } else if (donationId) {
              // Return to donation detail page
              setSelectedProductId(donationId)
              setCurrentScreen('donation-detail')
            } else if (hadProductId) {
              setCurrentScreen('product-detail')
            } else {
              // Default fallback
              setCurrentScreen('donation-screen')
            }
          }}
        />
      )}
    </>
  )
}

export default CustomerApp
