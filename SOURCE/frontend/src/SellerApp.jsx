import { useState } from 'react'
import { useAuth } from './context/AuthContext'
import SellerVerification from './components/SellerVerification'
import VerificationInProgress from './components/VerificationInProgress'
import ListProduct from './components/ListProduct'
import ProductVerificationStatus from './components/ProductVerificationStatus'
import ProductPendingScreen from './components/ProductPendingScreen'
import VerificationRejected from './components/VerificationRejected'
import SellerDashboard from './components/SellerDashboard'
import UserProfile from './components/UserProfile'
import SellerWelcome from './components/SellerWelcome'
import AuctionDashboard from './components/AuctionDashboard'
import Analytics from './components/Analytics'
import ManageInventory from './components/ManageInventory'
import SellerOrders from './components/SellerOrders'
import SellerOrderDetails from './components/SellerOrderDetails'
import ProductExchange from './components/ProductExchange'
import ExchangeOfferSent from './components/ExchangeOfferSent'
import ExchangeOfferResponse from './components/ExchangeOfferResponse'
import ExchangePortal from './components/ExchangePortal'
import ExchangeChat from './components/ExchangeChat'

function SellerApp() {
  const { logout } = useAuth()
  const [currentScreen, setCurrentScreen] = useState('dashboard')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [pendingProductId, setPendingProductId] = useState(null)
  const [marketplaceListingData, setMarketplaceListingData] = useState(null)
  const [selectedExchangeOfferId, setSelectedExchangeOfferId] = useState(null)
  const [exchangeOfferSentData, setExchangeOfferSentData] = useState(null)
  const [currentExchangeScreen, setCurrentExchangeScreen] = useState(null)
  const [chatConversationId, setChatConversationId] = useState(null)
  const [chatOtherUserId, setChatOtherUserId] = useState(null)
  const [chatOtherUserName, setChatOtherUserName] = useState(null)
  const [chatOfferId, setChatOfferId] = useState(null)

  const goToDashboard = () => setCurrentScreen('dashboard')
  
  const handleLogout = () => {
    logout()
  }

  if (currentScreen === 'list') {
    return <ListProduct 
      onSubmit={(response) => {
        // Extract productId from response
        const productId = response?.productId || 
                          response?.data?.product?._id || 
                          response?.data?.product?.id ||
                          response?.product?._id ||
                          response?.product?.id ||
                          response?._id ||
                          response?.id
        setPendingProductId(productId)
        setCurrentScreen('product-pending')
      }} 
      onCancel={() => setCurrentScreen('dashboard')}
      onLogoClick={goToDashboard}
      onProfileClick={() => setCurrentScreen('profile')}
      onLogout={handleLogout}
      onManageInventory={() => setCurrentScreen('inventory')}
      onAuctionDashboard={() => setCurrentScreen('auction')}
      onViewOrderDetails={(order) => {
        // If order is an object with _id or orderId, use it directly
        // Otherwise, treat it as orderId string
        if (order && (order._id || order.orderId)) {
          setSelectedOrder(order)
        } else if (order && typeof order === 'string') {
          // If it's just a string (orderId), create object with _id
          setSelectedOrder({ _id: order, orderId: order })
        } else {
          setSelectedOrder(order)
        }
        setCurrentScreen('order-details')
      }}
      onNavigateToProductExchange={() => setCurrentScreen('product-exchange')}
    />
  } else if (currentScreen === 'product-pending') {
    return <ProductPendingScreen
      productId={pendingProductId}
      onBack={() => setCurrentScreen('dashboard')}
      onLogoClick={goToDashboard}
      onContactSupport={() => {
        // Could navigate to support page or show modal
        alert('Contact Support - This would open a support form or chat')
      }}
      onViewRejected={() => setCurrentScreen('verification-rejected')}
    />
  } else if (currentScreen === 'progress') {
    return <VerificationInProgress onLogoClick={goToDashboard} />
  } else if (currentScreen === 'verification') {
    return <SellerVerification 
      onContinue={() => setCurrentScreen('progress')} 
      onLogoClick={goToDashboard}
    />
  } else if (currentScreen === 'product-status') {
    return <ProductVerificationStatus 
      onCompletedClick={() => setCurrentScreen('verification-rejected')}
      onBack={() => setCurrentScreen('dashboard')}
      onLogoClick={goToDashboard}
    />
  } else if (currentScreen === 'verification-rejected') {
    return <VerificationRejected onBack={() => setCurrentScreen('product-pending')} />
  } else if (currentScreen === 'dashboard') {
    return <SellerDashboard 
      onProfileClick={() => setCurrentScreen('profile')} 
      onVerifiedSellerClick={() => setCurrentScreen('welcome')}
      onAddProduct={() => setCurrentScreen('list')}
      onAuctionDashboard={() => setCurrentScreen('auction')}
      onViewAnalytics={() => setCurrentScreen('analytics')}
      onManageInventory={() => setCurrentScreen('inventory')}
      onViewOrders={() => setCurrentScreen('orders')}
      onViewOrderDetails={(order) => {
        // If order is an object with _id or orderId, use it directly
        // Otherwise, treat it as orderId string
        if (order && (order._id || order.orderId)) {
          setSelectedOrder(order)
        } else if (order && typeof order === 'string') {
          // If it's just a string (orderId), create object with _id
          setSelectedOrder({ _id: order, orderId: order })
        } else {
          setSelectedOrder(order)
        }
        setCurrentScreen('order-details')
      }}
      onViewDetails={() => setCurrentScreen('inventory')}
      onReview={() => setCurrentScreen('list')}
      onRestock={() => setCurrentScreen('inventory')}
      onLogout={handleLogout}
      onLogoClick={goToDashboard}
      onNavigateToProductExchange={() => setCurrentScreen('product-exchange')}
      onNavigateToExchangeOfferResponse={(offerId) => {
        setSelectedExchangeOfferId(offerId)
        setCurrentScreen('exchange-offer-response')
      }}
      onNavigateToExchangePortal={() => setCurrentScreen('exchange-portal')}
      onNavigateToChat={(conversationId, otherUserId, otherUserName, offerId) => {
        setChatConversationId(conversationId)
        setChatOtherUserId(otherUserId)
        setChatOtherUserName(otherUserName)
        setChatOfferId(offerId)
        setCurrentScreen('exchange-chat')
      }}
    />
  } else if (currentScreen === 'analytics') {
    return <Analytics 
      onBack={() => setCurrentScreen('dashboard')}
      onLogoClick={goToDashboard}
      onProfileClick={() => setCurrentScreen('profile')}
      onLogout={handleLogout}
    />
  } else if (currentScreen === 'inventory') {
    return <ManageInventory 
      onBack={() => setCurrentScreen('dashboard')}
      onLogoClick={goToDashboard}
      onProfileClick={() => setCurrentScreen('profile')}
      onLogout={handleLogout}
    />
  } else if (currentScreen === 'profile') {
    return <UserProfile 
      onBack={() => setCurrentScreen('dashboard')} 
      onLogoClick={goToDashboard}
      onProfileClick={() => setCurrentScreen('profile')}
      onLogout={handleLogout}
      onManageInventory={() => setCurrentScreen('inventory')}
      onAuctionDashboard={() => setCurrentScreen('auction')}
      onViewOrderDetails={(order) => {
        // If order is an object with _id or orderId, use it directly
        // Otherwise, treat it as orderId string
        if (order && (order._id || order.orderId)) {
          setSelectedOrder(order)
        } else if (order && typeof order === 'string') {
          // If it's just a string (orderId), create object with _id
          setSelectedOrder({ _id: order, orderId: order })
        } else {
          setSelectedOrder(order)
        }
        setCurrentScreen('order-details')
      }}
    />
  } else if (currentScreen === 'welcome') {
    return <SellerWelcome 
      onAddProduct={() => setCurrentScreen('list')}
      onSetupShop={() => setCurrentScreen('dashboard')}
      onBack={() => setCurrentScreen('dashboard')}
      onLogoClick={goToDashboard}
    />
  } else if (currentScreen === 'auction') {
    return <AuctionDashboard 
      onBack={() => setCurrentScreen('dashboard')}
      onEndAuction={(auctionId, productName) => {
        // In real app, this would update the auction status
        // Success message is handled by the AuctionDashboard component's toast notification
      }}
      onProfileClick={() => setCurrentScreen('profile')}
      onLogout={handleLogout}
    />
  } else if (currentScreen === 'orders') {
    return <SellerOrders 
      onBack={() => setCurrentScreen('dashboard')}
      onLogoClick={goToDashboard}
      onViewOrderDetails={(order) => {
        // If order is an object with _id or orderId, use it directly
        // Otherwise, treat it as orderId string
        if (order && (order._id || order.orderId)) {
          setSelectedOrder(order)
        } else if (order && typeof order === 'string') {
          // If it's just a string (orderId), create object with _id
          setSelectedOrder({ _id: order, orderId: order })
        } else {
          setSelectedOrder(order)
        }
        setCurrentScreen('order-details')
      }}
    />
  } else if (currentScreen === 'order-details') {
    // Pass orderId if selectedOrder is an object with _id, otherwise pass the order object
    const orderId = selectedOrder?._id || selectedOrder?.id || selectedOrder?.orderData?._id || selectedOrder?.orderData?.id
    return <SellerOrderDetails
      order={selectedOrder?.orderData || selectedOrder}
      orderId={orderId}
      onBack={() => setCurrentScreen('orders')}
      onLogoClick={goToDashboard}
      onUpdateStatus={(orderId, newStatus, updatedOrder) => {
        // Refresh orders list after status update
        // The component handles the API call, this is just for any additional logic
        if (updatedOrder) {
          setSelectedOrder(updatedOrder)
        }
      }}
      onNavigateToProductExchange={() => setCurrentScreen('product-exchange')}
    />
  } else if (currentScreen === 'product-exchange') {
    return <ProductExchange
      onNavigateToHome={() => setCurrentScreen('dashboard')}
      onNavigateToCart={() => {}}
      onNavigateToAccountSettings={() => setCurrentScreen('profile')}
      onNavigateToExchangePortal={() => setCurrentScreen('dashboard')}
      onNavigateToProducts={() => setCurrentScreen('inventory')}
      onNavigateToMarketplaceSuccess={(listingData) => {
        setMarketplaceListingData(listingData)
        // Show success message and navigate back
        alert('Product added to exchange successfully!')
        setCurrentScreen('dashboard')
      }}
    />
  } else if (currentScreen === 'exchange-portal') {
    return <ExchangePortal
      onNavigateToHome={() => setCurrentScreen('dashboard')}
      onNavigateToCart={() => {}}
      onNavigateToAccountSettings={() => setCurrentScreen('profile')}
      onNavigateToExchangePortal={() => setCurrentScreen('exchange-portal')}
      onNavigateToProducts={() => setCurrentScreen('inventory')}
      onNavigateToProductExchange={() => setCurrentScreen('product-exchange')}
      onNavigateToAuctionWin={() => {}}
      onNavigateToSwapNegotiation={() => {}}
      onNavigateToSwapConfirmation={() => {}}
      onNavigateToExchangeOfferResponse={(offerId) => {
        setSelectedExchangeOfferId(offerId)
        setCurrentScreen('exchange-offer-response')
      }}
    />
  } else if (currentScreen === 'exchange-offer-response') {
    return <ExchangeOfferResponse
      offerId={selectedExchangeOfferId}
      onAccept={(offer) => {
        // Success modal is handled in ExchangeOfferResponse component
        // Don't navigate away immediately - let user see the success modal
      }}
      onDecline={(offer) => {
        setSelectedExchangeOfferId(null)
        setCurrentScreen('exchange-portal')
      }}
      onChatWithOfferer={(offererId, offererName, offerId) => {
        setChatOtherUserId(offererId)
        setChatOtherUserName(offererName)
        setChatOfferId(offerId)
        setCurrentScreen('exchange-chat')
      }}
      onBack={() => {
        setSelectedExchangeOfferId(null)
        setCurrentScreen('exchange-portal')
      }}
      onNavigateToExchange={() => {
        setSelectedExchangeOfferId(null)
        setCurrentScreen('exchange-portal')
      }}
    />
  } else if (currentScreen === 'exchange-chat') {
    return <ExchangeChat
      conversationId={chatConversationId}
      otherUserId={chatOtherUserId}
      otherUserName={chatOtherUserName}
      offerId={chatOfferId}
      onBack={() => {
        setCurrentScreen('exchange-offer-response')
      }}
    />
  }
  
  return <SellerDashboard 
    onProfileClick={() => setCurrentScreen('profile')} 
    onVerifiedSellerClick={() => setCurrentScreen('welcome')}
    onAddProduct={() => setCurrentScreen('list')}
    onAuctionDashboard={() => setCurrentScreen('auction')}
    onViewAnalytics={() => setCurrentScreen('analytics')}
    onManageInventory={() => setCurrentScreen('inventory')}
    onViewOrders={() => setCurrentScreen('orders')}
    onViewOrderDetails={(order) => {
      setSelectedOrder(order)
      setCurrentScreen('order-details')
    }}
    onViewDetails={() => setCurrentScreen('inventory')}
    onReview={() => setCurrentScreen('list')}
    onRestock={() => setCurrentScreen('inventory')}
    onLogout={handleLogout}
    onLogoClick={goToDashboard}
    onNavigateToProductExchange={() => setCurrentScreen('product-exchange')}
    onNavigateToExchangePortal={() => setCurrentScreen('exchange-portal')}
    onNavigateToExchangeOfferResponse={(offerId) => {
      setSelectedExchangeOfferId(offerId)
      setCurrentScreen('exchange-offer-response')
    }}
  />
}

export default SellerApp

