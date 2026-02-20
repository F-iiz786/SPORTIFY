/**
 * API Service Usage Examples
 * 
 * This file contains comprehensive examples showing how to use the API service in your components.
 * 
 * IMPORTANT: This is a documentation/reference file only - it is NOT imported in production code.
 * Use these examples as a guide when implementing API calls in your components.
 * 
 * To use the API service:
 * 1. Import: import apiService from './services/api'
 * 2. Call methods: const response = await apiService.methodName(params)
 * 3. Check response: if (response.success) { ... }
 * 
 * All API methods return a promise that resolves to:
 * { success: boolean, data: any, error?: string }
 */

import apiService from './api'

// ============================================================================
// AUTHENTICATION & USER MANAGEMENT
// ============================================================================

/**
 * Example 1: Register a new user
 * Usage: On signup screen after user fills registration form
 */
export const registerUserExample = async () => {
  try {
    const response = await apiService.register({
      fullName: 'John Doe',
      email: 'john@example.com',
      phoneNumber: { 
        countryCode: '+92', 
        number: '1234567890' 
      },
      password: 'SecurePass123!',
      confirmPassword: 'SecurePass123!',
      role: 'customer', // 'customer', 'seller', or 'admin'
      termsAccepted: true,
    })
    
    if (response.success) {
      console.log('Registration successful:', response.data)
      // Store user data if needed
      if (response.data.user) {
        localStorage.setItem('sportify_user', JSON.stringify(response.data.user))
      }
      return response
    } else {
      throw new Error(response.error || 'Registration failed')
    }
  } catch (error) {
    console.error('Registration error:', error.message)
    throw error
  }
}

/**
 * Example 2: Login user
 * Usage: On login screen when user submits credentials
 */
export const loginExample = async (emailOrUsername, password) => {
  try {
    const response = await apiService.login(emailOrUsername, password)
    
    // Token and user data are automatically stored in localStorage by the API service
    if (response.success || response.user || response.token) {
      console.log('Login successful:', response)
      return response
    } else {
      throw new Error(response.error || 'Login failed')
    }
  } catch (error) {
    console.error('Login error:', error.message)
    throw error
  }
}

/**
 * Example 3: Verify email with OTP
 * Usage: After registration, verify email with OTP code
 */
export const verifyEmailExample = async (email, otp) => {
  try {
    const response = await apiService.verifyEmail(email, otp)
    if (response.success) {
      console.log('Email verified:', response.data)
      return response
    } else {
      throw new Error(response.error || 'Email verification failed')
    }
  } catch (error) {
    console.error('Verification error:', error.message)
    throw error
  }
}

/**
 * Example 4: Resend verification OTP
 * Usage: Allow user to request new OTP if expired
 */
export const resendOTPExample = async (email) => {
  try {
    const response = await apiService.resendVerification(email)
    if (response.success) {
      console.log('OTP resent:', response.data)
      return response
    } else {
      throw new Error(response.error || 'Failed to resend OTP')
    }
  } catch (error) {
    console.error('Resend OTP error:', error.message)
    throw error
  }
}

/**
 * Example 5: Forgot password
 * Usage: Send password reset link to user's email
 */
export const forgotPasswordExample = async (email) => {
  try {
    const response = await apiService.forgotPassword(email)
    if (response.success) {
      console.log('Password reset email sent:', response.data)
      return response
    } else {
      throw new Error(response.error || 'Failed to send reset email')
    }
  } catch (error) {
    console.error('Forgot password error:', error.message)
    throw error
  }
}

/**
 * Example 6: Get user profile
 * Usage: Load user profile data in profile/settings page
 */
export const getProfileExample = async (userId) => {
  try {
    const response = await apiService.getProfile(userId)
    if (response.success) {
      console.log('User profile:', response.data)
      return response.data.profile || response.data
    } else {
      throw new Error(response.error || 'Failed to load profile')
    }
  } catch (error) {
    console.error('Get profile error:', error.message)
    throw error
  }
}

/**
 * Example 7: Update user profile
 * Usage: Save profile changes in settings page
 */
export const updateProfileExample = async (userId, profileData) => {
  try {
    const response = await apiService.updateProfile(userId, {
      fullName: 'Updated Name',
      phoneNumber: {
        countryCode: '+1',
        number: '5551234567'
      },
      // ... other profile fields
      ...profileData
    })
    
    if (response.success) {
      console.log('Profile updated:', response.data)
      // Update localStorage if needed
      if (response.data.user) {
        localStorage.setItem('sportify_user', JSON.stringify(response.data.user))
      }
      return response
    } else {
      throw new Error(response.error || 'Failed to update profile')
    }
  } catch (error) {
    console.error('Update profile error:', error.message)
    throw error
  }
}

// ============================================================================
// PRODUCTS
// ============================================================================

/**
 * Example 8: Get products list
 * Usage: Load products on product listing page
 */
export const getProductsExample = async (filters = {}) => {
  try {
    const response = await apiService.getProducts({
      category: filters.category || undefined,
      search: filters.search || undefined,
      minPrice: filters.minPrice || undefined,
      maxPrice: filters.maxPrice || undefined,
      page: filters.page || 1,
      limit: filters.limit || 20,
      sortBy: filters.sortBy || 'createdAt',
      sortOrder: filters.sortOrder || 'desc'
    })
    
    if (response.success) {
      console.log('Products loaded:', response.data)
      return response.data.products || response.data
    } else {
      throw new Error(response.error || 'Failed to load products')
    }
  } catch (error) {
    console.error('Get products error:', error.message)
    throw error
  }
}

/**
 * Example 9: Get single product details
 * Usage: Load product details on product detail page
 */
export const getProductExample = async (productId) => {
  try {
    const response = await apiService.getProduct(productId)
    if (response.success) {
      console.log('Product details:', response.data)
      return response.data.product || response.data
    } else {
      throw new Error(response.error || 'Failed to load product')
    }
  } catch (error) {
    console.error('Get product error:', error.message)
    throw error
  }
}

/**
 * Example 10: Create product (Seller only)
 * Usage: Seller creates new product listing
 */
export const createProductExample = async (productData, images) => {
  try {
    // Create FormData for file uploads
    const formData = new FormData()
    
    // Add product fields
    formData.append('productTitle', productData.productTitle)
    formData.append('description', productData.description)
    formData.append('price', productData.price)
    formData.append('category', productData.category)
    formData.append('sportType', productData.sportType)
    formData.append('condition', productData.condition)
    formData.append('stock', productData.stock || 1)
    
    // Add images
    if (images && images.length > 0) {
      images.forEach((imageFile, index) => {
        formData.append('productImages', imageFile)
      })
    }
    
    const response = await apiService.createProduct(formData)
    
    if (response.success) {
      console.log('Product created:', response.data)
      return response.data.product || response.data
    } else {
      throw new Error(response.error || 'Failed to create product')
    }
  } catch (error) {
    console.error('Create product error:', error.message)
    throw error
  }
}

// ============================================================================
// CART MANAGEMENT
// ============================================================================

/**
 * Example 11: Get cart items
 * Usage: Load cart on shopping cart page
 */
export const getCartExample = async () => {
  try {
    const response = await apiService.getCart()
    if (response.success) {
      console.log('Cart items:', response.data)
      return response.data.items || response.data.cart?.items || []
    } else {
      throw new Error(response.error || 'Failed to load cart')
    }
  } catch (error) {
    console.error('Get cart error:', error.message)
    throw error
  }
}

/**
 * Example 12: Add product to cart
 * Usage: Add product to cart from product detail page
 */
export const addToCartExample = async (productId, quantity = 1) => {
  try {
    const response = await apiService.addToCart(productId, quantity)
    if (response.success) {
      console.log('Added to cart:', response.data)
      return response
    } else {
      throw new Error(response.error || 'Failed to add to cart')
    }
  } catch (error) {
    console.error('Add to cart error:', error.message)
    throw error
  }
}

/**
 * Example 13: Add auction product to cart
 * Usage: Add winning auction item to cart with bid amount
 */
export const addAuctionToCartExample = async (productId, quantity, bidAmount, bidId) => {
  try {
    const response = await apiService.addAuctionToCart(productId, quantity, bidAmount, bidId)
    if (response.success) {
      console.log('Auction product added to cart:', response.data)
      return response
    } else {
      throw new Error(response.error || 'Failed to add auction to cart')
    }
  } catch (error) {
    console.error('Add auction to cart error:', error.message)
    throw error
  }
}

/**
 * Example 14: Update cart item quantity
 * Usage: Change quantity in cart
 */
export const updateCartItemExample = async (itemId, quantity) => {
  try {
    const response = await apiService.updateCartItem(itemId, quantity)
    if (response.success) {
      console.log('Cart item updated:', response.data)
      return response
    } else {
      throw new Error(response.error || 'Failed to update cart item')
    }
  } catch (error) {
    console.error('Update cart item error:', error.message)
    throw error
  }
}

/**
 * Example 15: Remove item from cart
 * Usage: Remove item from cart
 */
export const removeCartItemExample = async (itemId) => {
  try {
    const response = await apiService.removeCartItem(itemId)
    if (response.success) {
      console.log('Item removed from cart:', response.data)
      return response
    } else {
      throw new Error(response.error || 'Failed to remove item')
    }
  } catch (error) {
    console.error('Remove cart item error:', error.message)
    throw error
  }
}

/**
 * Example 16: Clear entire cart
 * Usage: Clear all items from cart
 */
export const clearCartExample = async () => {
  try {
    const response = await apiService.clearCart()
    if (response.success) {
      console.log('Cart cleared:', response.data)
      return response
    } else {
      throw new Error(response.error || 'Failed to clear cart')
    }
  } catch (error) {
    console.error('Clear cart error:', error.message)
    throw error
  }
}

// ============================================================================
// ORDERS
// ============================================================================

/**
 * Example 17: Create order
 * Usage: Place order from checkout page
 */
export const createOrderExample = async (orderData) => {
  try {
    const response = await apiService.createOrder({
      items: orderData.items, // Array of { productId, quantity, price }
      shippingAddress: orderData.shippingAddress,
      paymentMethod: orderData.paymentMethod || 'card',
      subtotal: orderData.subtotal,
      shipping: orderData.shipping || 0,
      tax: orderData.tax || 0,
      total: orderData.total
    })
    
    if (response.success) {
      console.log('Order created:', response.data)
      // Store order in localStorage for confirmation page
      if (response.data.order) {
        localStorage.setItem('lastOrder', JSON.stringify(response.data.order))
      }
      return response.data.order || response.data
    } else {
      throw new Error(response.error || 'Failed to create order')
    }
  } catch (error) {
    console.error('Create order error:', error.message)
    throw error
  }
}

/**
 * Example 18: Get user orders
 * Usage: Load order history in account/orders page
 */
export const getOrdersExample = async () => {
  try {
    const response = await apiService.getOrders()
    if (response.success) {
      console.log('Orders loaded:', response.data)
      return response.data.orders || response.data
    } else {
      throw new Error(response.error || 'Failed to load orders')
    }
  } catch (error) {
    console.error('Get orders error:', error.message)
    throw error
  }
}

/**
 * Example 19: Get single order details
 * Usage: Load order details on order detail/tracking page
 */
export const getOrderExample = async (orderId) => {
  try {
    const response = await apiService.getOrder(orderId)
    if (response.success) {
      console.log('Order details:', response.data)
      return response.data.order || response.data
    } else {
      throw new Error(response.error || 'Failed to load order')
    }
  } catch (error) {
    console.error('Get order error:', error.message)
    throw error
  }
}

// ============================================================================
// AUCTIONS
// ============================================================================

/**
 * Example 20: Get live auctions
 * Usage: Load auctions on auctions page
 */
export const getLiveAuctionsExample = async () => {
  try {
    const response = await apiService.getLiveAuctions()
    if (response.success) {
      console.log('Live auctions:', response.data)
      return response.data.auctions || response.data.products || response.data
    } else {
      throw new Error(response.error || 'Failed to load auctions')
    }
  } catch (error) {
    console.error('Get auctions error:', error.message)
    throw error
  }
}

/**
 * Example 21: Place bid on auction
 * Usage: Submit bid on auction detail page
 */
export const placeBidExample = async (productId, bidAmount) => {
  try {
    const response = await apiService.placeBid(productId, bidAmount)
    if (response.success) {
      console.log('Bid placed:', response.data)
      return response.data.bid || response.data
    } else {
      throw new Error(response.error || 'Failed to place bid')
    }
  } catch (error) {
    console.error('Place bid error:', error.message)
    throw error
  }
}

/**
 * Example 22: Get current bid for product
 * Usage: Show current bid amount on auction detail page
 */
export const getCurrentBidExample = async (productId) => {
  try {
    const response = await apiService.getCurrentBid(productId)
    if (response.success) {
      console.log('Current bid:', response.data)
      return response.data.bid || response.data
    } else {
      throw new Error(response.error || 'Failed to get current bid')
    }
  } catch (error) {
    console.error('Get current bid error:', error.message)
    throw error
  }
}

// ============================================================================
// EXCHANGE/SWAP
// ============================================================================

/**
 * Example 23: Get exchange products
 * Usage: Load products available for exchange
 */
export const getExchangeProductsExample = async (status = 'available') => {
  try {
    const response = await apiService.getExchangeProducts(status)
    if (response.success) {
      console.log('Exchange products:', response.data)
      return response.data.products || response.data
    } else {
      throw new Error(response.error || 'Failed to load exchange products')
    }
  } catch (error) {
    console.error('Get exchange products error:', error.message)
    throw error
  }
}

/**
 * Example 24: Create exchange offer
 * Usage: Send exchange offer to another user
 */
export const createExchangeOfferExample = async (offerData) => {
  try {
    const response = await apiService.createExchangeOffer({
      requestedProductId: offerData.requestedProductId,
      offeredProductId: offerData.offeredProductId,
      message: offerData.message || ''
    })
    
    if (response.success) {
      console.log('Exchange offer created:', response.data)
      return response.data.offer || response.data
    } else {
      throw new Error(response.error || 'Failed to create exchange offer')
    }
  } catch (error) {
    console.error('Create exchange offer error:', error.message)
    throw error
  }
}

/**
 * Example 25: Accept/Reject exchange offer
 * Usage: Respond to exchange offer
 */
export const respondToExchangeOfferExample = async (offerId, action) => {
  try {
    // action: 'accept' or 'reject'
    const response = await apiService.respondToExchangeOffer(offerId, action)
    if (response.success) {
      console.log(`Exchange offer ${action}ed:`, response.data)
      return response.data
    } else {
      throw new Error(response.error || `Failed to ${action} offer`)
    }
  } catch (error) {
    console.error(`Respond to exchange offer error:`, error.message)
    throw error
  }
}

// ============================================================================
// EVENTS
// ============================================================================

/**
 * Example 26: Get live events
 * Usage: Load events on events page
 */
export const getLiveEventsExample = async (category = null) => {
  try {
    const response = await apiService.getLiveEvents(category)
    if (response.success) {
      console.log('Live events:', response.data)
      return response.data.events || response.data
    } else {
      throw new Error(response.error || 'Failed to load events')
    }
  } catch (error) {
    console.error('Get events error:', error.message)
    throw error
  }
}

/**
 * Example 27: Get event details
 * Usage: Load event details on event detail page
 */
export const getEventExample = async (eventId, category = null) => {
  try {
    const response = await apiService.getEvent(eventId, category)
    if (response.success) {
      console.log('Event details:', response.data)
      return response.data.event || response.data
    } else {
      throw new Error(response.error || 'Failed to load event')
    }
  } catch (error) {
    console.error('Get event error:', error.message)
    throw error
  }
}

/**
 * Example 28: Book event
 * Usage: Book event tickets from event detail page
 */
export const bookEventExample = async (eventId, tickets) => {
  try {
    const response = await apiService.bookEvent(eventId, {
      tickets: tickets, // Array of { ticketType, quantity }
      // Additional booking data...
    })
    
    if (response.success) {
      console.log('Event booked:', response.data)
      return response.data.booking || response.data
    } else {
      throw new Error(response.error || 'Failed to book event')
    }
  } catch (error) {
    console.error('Book event error:', error.message)
    throw error
  }
}

// ============================================================================
// NOTIFICATIONS
// ============================================================================

/**
 * Example 29: Get notifications
 * Usage: Load notifications in notification panel
 */
export const getNotificationsExample = async (limit = 50, unreadOnly = false) => {
  try {
    const response = await apiService.getNotifications(limit, unreadOnly)
    if (response.success) {
      console.log('Notifications loaded:', response.data)
      return response.data.notifications || response.data
    } else {
      throw new Error(response.error || 'Failed to load notifications')
    }
  } catch (error) {
    console.error('Get notifications error:', error.message)
    throw error
  }
}

/**
 * Example 30: Mark notification as read
 * Usage: Mark notification as read when clicked
 */
export const markNotificationAsReadExample = async (notificationId) => {
  try {
    const response = await apiService.markNotificationAsRead(notificationId)
    if (response.success) {
      console.log('Notification marked as read:', response.data)
      return response
    } else {
      throw new Error(response.error || 'Failed to mark notification as read')
    }
  } catch (error) {
    console.error('Mark notification as read error:', error.message)
    throw error
  }
}

/**
 * Example 31: Mark all notifications as read
 * Usage: Mark all notifications as read
 */
export const markAllNotificationsAsReadExample = async () => {
  try {
    const response = await apiService.markAllNotificationsAsRead()
    if (response.success) {
      console.log('All notifications marked as read:', response.data)
      return response
    } else {
      throw new Error(response.error || 'Failed to mark all notifications as read')
    }
  } catch (error) {
    console.error('Mark all notifications as read error:', error.message)
    throw error
  }
}

// ============================================================================
// CHAT/MESSAGING
// ============================================================================

/**
 * Example 32: Get user conversations
 * Usage: Load conversations list in messaging inbox
 */
export const getUserConversationsExample = async () => {
  try {
    const response = await apiService.getUserConversations()
    if (response.success) {
      console.log('Conversations loaded:', response.data)
      return response.data.conversations || response.data
    } else {
      throw new Error(response.error || 'Failed to load conversations')
    }
  } catch (error) {
    console.error('Get conversations error:', error.message)
    throw error
  }
}

/**
 * Example 33: Get conversation messages
 * Usage: Load messages in chat/conversation view
 */
export const getConversationMessagesExample = async (conversationId) => {
  try {
    const response = await apiService.getConversationMessages(conversationId)
    if (response.success) {
      console.log('Messages loaded:', response.data)
      return response.data.messages || response.data
    } else {
      throw new Error(response.error || 'Failed to load messages')
    }
  } catch (error) {
    console.error('Get messages error:', error.message)
    throw error
  }
}

/**
 * Example 34: Send message
 * Usage: Send message in chat
 */
export const sendMessageExample = async (conversationId, content) => {
  try {
    const response = await apiService.sendMessage(conversationId, content)
    if (response.success) {
      console.log('Message sent:', response.data)
      return response.data.message || response.data
    } else {
      throw new Error(response.error || 'Failed to send message')
    }
  } catch (error) {
    console.error('Send message error:', error.message)
    throw error
  }
}

/**
 * Example 35: Create or get conversation
 * Usage: Start new conversation or get existing one
 */
export const getOrCreateConversationExample = async (otherUserId, entityType, entityId) => {
  try {
    const response = await apiService.getOrCreateConversation(otherUserId, entityType, entityId)
    if (response.success) {
      console.log('Conversation:', response.data)
      return response.data.conversation || response.data
    } else {
      throw new Error(response.error || 'Failed to get/create conversation')
    }
  } catch (error) {
    console.error('Get/create conversation error:', error.message)
    throw error
  }
}

// ============================================================================
// REVIEWS
// ============================================================================

/**
 * Example 36: Create product review
 * Usage: Submit review from write review page
 */
export const createReviewExample = async (reviewData) => {
  try {
    const response = await apiService.createReview({
      productId: reviewData.productId,
      orderId: reviewData.orderId, // Optional
      rating: reviewData.rating, // 1-5
      comment: reviewData.comment || '',
      images: reviewData.images || [] // Optional array of image files
    })
    
    if (response.success) {
      console.log('Review created:', response.data)
      return response.data.review || response.data
    } else {
      throw new Error(response.error || 'Failed to create review')
    }
  } catch (error) {
    console.error('Create review error:', error.message)
    throw error
  }
}

/**
 * Example 37: Get product reviews
 * Usage: Load reviews on product detail page
 */
export const getProductReviewsExample = async (productId) => {
  try {
    const response = await apiService.getProductReviews(productId)
    if (response.success) {
      console.log('Product reviews:', response.data)
      return response.data.reviews || response.data
    } else {
      throw new Error(response.error || 'Failed to load reviews')
    }
  } catch (error) {
    console.error('Get reviews error:', error.message)
    throw error
  }
}

// ============================================================================
// HEALTH CHECK
// ============================================================================

/**
 * Example 38: Health check
 * Usage: Test backend connection on app startup
 */
export const healthCheckExample = async () => {
  try {
    const response = await apiService.healthCheck()
    if (response.success) {
      console.log('Backend is healthy:', response.data)
      return response
    } else {
      throw new Error('Backend health check failed')
    }
  } catch (error) {
    console.error('Health check failed:', error.message)
    throw error
  }
}

// ============================================================================
// COMMON PATTERNS
// ============================================================================

/**
 * Pattern: Handling API responses with consistent structure
 */
export const handleApiResponsePattern = async (apiCall) => {
  try {
    const response = await apiCall()
    
    // Standard response structure: { success: boolean, data?: any, error?: string }
    if (response.success) {
      // Handle success
      return response.data || response
    } else {
      // Handle API-level error
      throw new Error(response.error || 'Request failed')
    }
  } catch (error) {
    // Handle network errors, exceptions, etc.
    console.error('API Error:', error)
    
    // Check if it's a network error
    if (error.response) {
      // Server responded with error status
      const status = error.response.status
      const message = error.response.data?.error || error.response.data?.message || error.message
      
      if (status === 401) {
        // Unauthorized - user needs to login
        console.error('Authentication required')
        // Redirect to login or clear auth state
      } else if (status === 403) {
        // Forbidden - user doesn't have permission
        console.error('Access denied')
      } else if (status === 404) {
        // Not found
        console.error('Resource not found')
      } else if (status >= 500) {
        // Server error
        console.error('Server error occurred')
      }
      
      throw new Error(message || `Request failed with status ${status}`)
    } else if (error.request) {
      // Request made but no response received
      throw new Error('Network error: No response from server')
    } else {
      // Error in request setup
      throw error
    }
  }
}

/**
 * Pattern: Loading state management in component
 */
export const componentUsagePattern = `
// In your React component:
import { useState, useEffect } from 'react'
import apiService from '../services/api'

const MyComponent = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await apiService.getProducts()
        if (response.success) {
          setData(response.data.products || response.data)
        } else {
          setError(response.error || 'Failed to load data')
        }
      } catch (err) {
        setError(err.message || 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) return <div>Loading...</div>
  if (error) return <div>Error: {error}</div>
  if (!data) return <div>No data available</div>

  return (
    <div>
      {/* Render your data */}
    </div>
  )
}
`

// Export all examples for easy reference
export default {
  // Auth
  registerUserExample,
  loginExample,
  verifyEmailExample,
  resendOTPExample,
  forgotPasswordExample,
  getProfileExample,
  updateProfileExample,
  
  // Products
  getProductsExample,
  getProductExample,
  createProductExample,
  
  // Cart
  getCartExample,
  addToCartExample,
  addAuctionToCartExample,
  updateCartItemExample,
  removeCartItemExample,
  clearCartExample,
  
  // Orders
  createOrderExample,
  getOrdersExample,
  getOrderExample,
  
  // Auctions
  getLiveAuctionsExample,
  placeBidExample,
  getCurrentBidExample,
  
  // Exchange
  getExchangeProductsExample,
  createExchangeOfferExample,
  respondToExchangeOfferExample,
  
  // Events
  getLiveEventsExample,
  getEventExample,
  bookEventExample,
  
  // Notifications
  getNotificationsExample,
  markNotificationAsReadExample,
  markAllNotificationsAsReadExample,
  
  // Chat
  getUserConversationsExample,
  getConversationMessagesExample,
  sendMessageExample,
  getOrCreateConversationExample,
  
  // Reviews
  createReviewExample,
  getProductReviewsExample,
  
  // Health
  healthCheckExample,
  
  // Patterns
  handleApiResponsePattern,
}
