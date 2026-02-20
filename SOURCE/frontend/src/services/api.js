import axios from 'axios'

// Get API base URL from environment variable
// In production (Vercel), use the Vercel backend URL
// In development, use localhost
const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
const API_BASE_URL = String(rawBase).replace(/\/api-docs\/?$/, '')

// Debug logging in development
if (import.meta.env.DEV) {
  console.log('🔧 API Configuration:', {
    mode: import.meta.env.MODE,
    isProd: import.meta.env.PROD,
    baseURL: API_BASE_URL || '(empty - using relative URLs with Vite proxy)',
    envVar: import.meta.env.VITE_API_BASE_URL
  })
}

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 120000, // 120 seconds (2 minutes) - backend registration takes time (email sending, etc.)
})

// Request interceptor - add auth token if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('sportify_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    // Also send user ID in X-User-Id header for backend compatibility
    // Backend can extract user ID from either Authorization header or X-User-Id header
    const storedId = localStorage.getItem('sportify_user_id')
    if (storedId) {
      config.headers['X-User-Id'] = String(storedId)
    } else {
      const tokenStr = token
      if (tokenStr) {
        try {
          const payload = JSON.parse(atob((tokenStr.split('.')[1] || '').replace(/-/g, '+').replace(/_/g, '/')))
          const derivedId = payload && payload.id ? String(payload.id) : null
          if (derivedId) {
            config.headers['X-User-Id'] = derivedId
            localStorage.setItem('sportify_user_id', derivedId)
          }
        } catch (e) { void e }
      }
      if (!config.headers['X-User-Id']) {
        const userStr = localStorage.getItem('sportify_user')
        if (userStr) {
          try {
            const u = JSON.parse(userStr)
            const lid = u?._id || u?.id || u?.userId
            if (lid) {
              const idStr = String(lid)
              config.headers['X-User-Id'] = idStr
              localStorage.setItem('sportify_user_id', idStr)
            }
          } catch (e) { void e }
        }
      }
    }
    
    // If FormData is being sent, let axios handle Content-Type automatically
    // Axios will detect FormData and set Content-Type with boundary
    if (config.data instanceof FormData) {
      // Remove Content-Type header so axios can set it with boundary
      delete config.headers['Content-Type']
    }
    
    // Log request in development for debugging
    if (import.meta.env.DEV) {
      console.log('🚀 API Request:', {
        method: config.method?.toUpperCase(),
        url: config.url,
        baseURL: config.baseURL,
        timeout: config.timeout,
        hasToken: !!token,
        hasUserId: !!config.headers['X-User-Id']
      })
    }
    
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor - handle errors globally
api.interceptors.response.use(
  (response) => {
    // Log successful response in development
    if (import.meta.env.DEV) {
      console.log('✅ API Response:', {
        status: response.status,
        url: response.config?.url,
        data: response.data,
        dataType: typeof response.data,
        isArrayBuffer: response.data instanceof ArrayBuffer,
        byteLength: response.data?.byteLength
      })
    }
    // For arraybuffer responses, return the data directly (it's already the ArrayBuffer)
    // For other responses, return response.data
    return response.data
  },
  async (error) => {
    // Handle common errors
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response
      // Automatic retry for transient gateway errors on GET requests
      const method = (error.config?.method || '').toLowerCase()
      const isTransient = status === 502 || status === 503 || status === 504
      if (isTransient && method === 'get') {
        const cfg = error.config || {}
        cfg.__retryCount = (cfg.__retryCount || 0) + 1
        if (cfg.__retryCount <= 2) {
          const backoffMs = 300 * cfg.__retryCount
          await new Promise((res) => setTimeout(res, backoffMs))
          return api.request(cfg)
        }
      }
      
      // Only redirect on 401 if it's NOT a login request (to avoid redirect loop)
      if (status === 401 && !error.config?.url?.includes('/api/auth/login')) {
        // Unauthorized - clear auth and redirect to login
        localStorage.removeItem('sportify_token')
        localStorage.removeItem('sportify_user')
        localStorage.removeItem('sportify_userType')
        // Only redirect if we're not already on the login page
        if (!window.location.pathname.includes('/login') && window.location.pathname !== '/') {
          window.location.href = '/'
        }
      }
      
      // Create error object with response data for proper error handling
      const errorMessage = data?.message || data?.error || `Request failed with status ${status}`
      const enhancedError = new Error(errorMessage)
      // Preserve response data for proper error handling in components
      enhancedError.response = {
        status: status,
        data: data,
      }
      return Promise.reject(enhancedError)
    } else if (error.request) {
      // Request made but no response received
      // This could be CORS, network timeout, or server not responding
      console.error('Network request failed:', {
        url: error.config?.url,
        method: error.config?.method,
        baseURL: error.config?.baseURL,
        timeout: error.config?.timeout,
        message: error.message
      })
      
      // Check if it's a timeout
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        const baseURL = error.config?.baseURL || API_BASE_URL || 'http://localhost:3000'
        const url = error.config?.url || ''
        return Promise.reject(new Error(`Request timeout. The server at ${baseURL}${url} took too long to respond. Please check if the backend is running and try again.`))
      }
      
      // Check if it's a CORS issue
      if (error.message && error.message.includes('CORS')) {
        return Promise.reject(new Error('CORS error. Please check backend CORS configuration.'))
      }
      
      // Generic network error with more context
      const baseURL = error.config?.baseURL || API_BASE_URL
      return Promise.reject(new Error(`Network error. Could not reach ${baseURL}. Please check your connection and ensure the backend server is running.`))
    } else {
      // Something else happened
      console.error('Unexpected error:', error)
      return Promise.reject(new Error(error.message || 'An unexpected error occurred'))
    }
  }
)

// API Methods
const apiService = {
  // Health check - test backend connection
  healthCheck: async () => {
    return api.get('/health')
  },

  // Register new user
  register: async (userData) => {
    return api.post('/api/auth/register', userData)
  },

  // Verify email with OTP
  verifyEmail: async (email, otp) => {
    return api.post('/api/auth/verify-email', { email, otp })
  },

  // Resend verification OTP
  resendVerification: async (email) => {
    return api.post('/api/auth/resend-verification', { email })
  },

  // Get user profile
  getProfile: async (userId) => {
    return api.get(`/api/users/${userId}/profile`)
  },

  // Login user
  login: async (emailOrUsername, password) => {
    // Backend expects 'email' field, but accepts both email and username
    const loginData = { email: emailOrUsername, password }
    console.log('🔐 Login request:', { email: emailOrUsername, passwordLength: password?.length })
    const response = await api.post('/api/auth/login', loginData)
    
    // Normalize shape: interceptor returns { success, data } from backend
    const payload = response && response.success === true && response.data ? response.data : response
    
    // Auto-store user data in localStorage if available
    if (typeof window !== 'undefined') {
      const tok = payload.token
      if (tok) {
        localStorage.setItem('sportify_token', tok)
      }
      // Extract user ID from various possible locations
      const userId = payload.user?._id || 
                     payload.user?.id || 
                     payload.user?.userId ||
                     payload.seller?._id ||
                     payload.seller?.id ||
                     payload.admin?._id ||
                     payload.admin?.id ||
                     payload.admin?.userId
      
      // Store user ID separately for easy access
      if (userId) {
        localStorage.setItem('sportify_user_id', userId)
      }
      
      // Store full user object
      const userToStore = payload.user || payload.seller || payload.admin
      if (userToStore) {
        localStorage.setItem('sportify_user', JSON.stringify(userToStore))
        const role = userToStore.role || userToStore.type || userToStore.userType
        if (role) {
          const userType = role === 'admin' ? 'admin' : role === 'seller' ? 'seller' : 'customer'
          localStorage.setItem('sportify_userType', userType)
        }
      }
    }
    
    return payload
  },

  // Forgot password
  forgotPassword: async (email) => {
    return api.post('/api/auth/forgot-password', { email })
  },

  // Reset password
  resetPassword: async (token, password) => {
    return api.post('/api/auth/reset-password', { token, password })
  },

  // Update user profile
  updateProfile: async (userId, profileData) => {
    return api.put(`/api/users/${userId}/profile`, profileData)
  },

  // Get products
  getProducts: async (params = {}) => {
    return api.get('/api/products', { params })
  },

  // Get single product
  getProduct: async (productId) => {
    return api.get(`/api/products/${productId}`)
  },

  // Get product by ID (customer view - approved products only)
  getCustomerProduct: async (productId) => {
    return api.get(`/api/customer/products/${productId}`)
  },

  // Delete product (seller only)
  deleteProduct: async (productId) => {
    const userId = localStorage.getItem('sportify_user_id')
    if (!userId) {
      throw new Error('User ID is required. Please log in again.')
    }
    
    const token = localStorage.getItem('sportify_token')
    const headers = {
      'X-User-Id': userId,
    }
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    
    return api.delete(`/api/products/${productId}`, { headers })
  },

  // Update product (seller) - supports both FormData and JSON
  updateProduct: async (productId, productData) => {
    // Check if productData is FormData
    if (productData instanceof FormData) {
      const userId = localStorage.getItem('sportify_user_id')
      const token = localStorage.getItem('sportify_token')
      
      const headers = {}
      if (userId) {
        headers['X-User-Id'] = userId
      }
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
      
      try {
        const baseURL = API_BASE_URL || (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000')
        const url = `${baseURL}/api/products/${productId}`
        
        const response = await fetch(url, {
          method: 'PUT',
          headers: headers, // Don't set Content-Type - browser sets it automatically for FormData
          body: productData,
        })
        
        const data = await response.json()
        
        if (!response.ok) {
          const error = new Error(data.error || data.message || `Request failed with status ${response.status}`)
          error.response = {
            status: response.status,
            data: data,
          }
          throw error
        }
        
        return data
      } catch (error) {
        if (error.response) {
          throw error
        }
        console.error('API Error:', error)
        throw error
      }
    } else {
      // Regular JSON update
      return api.put(`/api/products/${productId}`, productData)
    }
  },

  // Update product stock (seller)
  updateProductStock: async (productId, stock) => {
    return api.put(`/api/products/${productId}/stock`, { stock })
  },

  // Get cart
  getCart: async () => {
    return api.get('/api/cart')
  },

  // Add to cart
  addToCart: async (productId, quantity = 1) => {
    return api.post('/api/cart/items', { productId, quantity })
  },

  // Add auction product to cart with bid amount
  addAuctionToCart: async (productId, quantity = 1, bidAmount, bidId = null) => {
    return api.post('/api/cart/items', { 
      productId, 
      quantity, 
      bidAmount: Number(bidAmount),
      bidId,
      isAuction: true
    })
  },

  // Update cart item
  updateCartItem: async (itemId, quantity) => {
    return api.put(`/api/cart/items/${itemId}`, { quantity })
  },

  // Remove from cart
  removeFromCart: async (itemId) => {
    return api.delete(`/api/cart/items/${itemId}`)
  },

  // Clear cart
  clearCart: async () => {
    return api.delete('/api/cart')
  },

  // Create order
  createOrder: async (orderData) => {
    return api.post('/api/orders', orderData)
  },

  // Get customer orders
  getOrders: async (params = {}) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    
    return api.get('/api/orders/customer', { 
      params,
      headers 
    })
  },
  
  // Get seller orders
  getSellerOrders: async (params = {}) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    return api.get('/api/orders/seller', { params, headers })
  },

  // Get single order
  getOrder: async (orderId) => {
    return api.get(`/api/orders/${orderId}`)
  },

  // Update order status (seller/admin)
  updateOrderStatus: async (orderId, status) => {
    return api.put(`/api/orders/${orderId}/status`, { status })
  },

  // Delete order (seller/admin, only for delivered orders)
  deleteOrder: async (orderId) => {
    return api.delete(`/api/orders/${orderId}`)
  },

  // Submit seller verification
  submitSellerVerification: async (formData, userId = null) => {
    // Resolve token and userId
    const token = localStorage.getItem('sportify_token')
    if (!userId) {
      userId = localStorage.getItem('sportify_user_id')
    }
    if (!userId) {
      const userRaw = localStorage.getItem('sportify_user')
      if (userRaw) {
        try {
          const parsedUser = JSON.parse(userRaw)
          userId = parsedUser?._id || parsedUser?.id || parsedUser?.userId
        } catch (e) {
          console.error('Failed to parse user from localStorage:', e)
        }
      }
    }
    // Prepare headers - Axios will set proper multipart boundary for FormData
    const headers = {}
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    if (userId) {
      headers['X-User-Id'] = userId
    }
    
    try {
      // Transform provided FormData so all files are sent under 'documents' to match backend multer config
      const fd = new FormData()
      for (const [key, value] of formData.entries()) {
        if (value instanceof File) {
          fd.append('documents', value)
        } else {
          fd.append(key, value)
        }
      }
      const response = await api.post('/api/seller/verification', fd, { headers })
      
      return response
    } catch (error) {
      // Enhanced error handling
      // The response interceptor already extracts response.data
      // But we need to preserve the full error structure for better debugging
      if (error.response) {
        // Create a more detailed error object
        const baseMsg = error.response.data?.error || error.response.data?.message || error.message || 'Verification submission failed'
        const msg = error.response.status === 401 ? 'Unauthorized - please log in with a seller account' : baseMsg
        const enhancedError = new Error(msg)
        enhancedError.response = {
          status: error.response.status,
          data: error.response.data,
        }
        throw enhancedError
      }

      throw error
    }
  },

  // Start AI verification process
  startAIVerification: async (userId = null) => {
    const token = localStorage.getItem('sportify_token')
    if (!userId) {
      userId = localStorage.getItem('sportify_user_id')
    }
    if (!userId) {
      const userRaw = localStorage.getItem('sportify_user')
      if (userRaw) {
        try {
          const parsedUser = JSON.parse(userRaw)
          userId = parsedUser?._id || parsedUser?.id || parsedUser?.userId
        } catch (e) {
          console.error('Failed to parse user from localStorage:', e)
        }
      }
    }
    return api.post('/api/ai-verification/start', {})
  },

  // Get AI verification status
  getAIVerificationStatus: async () => {
    return api.get('/api/ai-verification/status')
  },

  // Create product
  createProduct: async (formData, userId = null) => {
    // Get userId from localStorage if not provided
    if (!userId) {
      userId = localStorage.getItem('sportify_user_id')
    }
    
    // Also try to get from user object in localStorage
    if (!userId) {
      const userRaw = localStorage.getItem('sportify_user')
      if (userRaw) {
        try {
          const parsedUser = JSON.parse(userRaw)
          userId = parsedUser?._id || parsedUser?.id || parsedUser?.userId
        } catch (e) {
          console.error('Failed to parse user from localStorage:', e)
        }
      }
    }
    
    if (!userId) {
      throw new Error('User ID is required. Please log in again.')
    }
    
    // Get auth token if available
    const token = localStorage.getItem('sportify_token')
    
    // Prepare headers - DO NOT set Content-Type for FormData
    // Browser will automatically set it with the correct boundary
    const headers = {
      'X-User-Id': userId,
    }
    
    // Add Authorization header if token exists
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    
    try {
      // Use fetch instead of axios for FormData to have better control
      const baseURL = API_BASE_URL || import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:3000' : '')
      const url = `${baseURL}/api/products`
      const fd = new FormData()
      for (const [key, value] of formData.entries()) {
        if (value instanceof File) {
          fd.append('images', value)
        } else {
          fd.append(key, value)
        }
      }
      const response = await fetch(url, {
        method: 'POST',
        headers: headers, // Don't set Content-Type - browser sets it automatically
        body: fd, // FormData object
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        // Create error object with response data
        const error = new Error(data.error || data.message || `Request failed with status ${response.status}`)
        error.response = {
          status: response.status,
          data: data,
        }
        throw error
      }
      
      return data
    } catch (error) {
      // If it's already our error object, re-throw it
      if (error.response) {
        throw error
      }
      // Otherwise, wrap it
      console.error('API Error:', error)
      throw error
    }
  },

  // Get latest product by status
  getLatestProduct: async (status = 'pending') => {
    // Get userId from localStorage
    let userId = localStorage.getItem('sportify_user_id')
    
    if (!userId) {
      const userRaw = localStorage.getItem('sportify_user')
      if (userRaw) {
        try {
          const parsedUser = JSON.parse(userRaw)
          userId = parsedUser?._id || parsedUser?.id || parsedUser?.userId
        } catch (e) {
          console.error('Failed to parse user from localStorage:', e)
        }
      }
    }
    
    if (!userId) {
      throw new Error('User ID is required. Please log in again.')
    }
    
    // Get auth token if available
    const token = localStorage.getItem('sportify_token')
    
    // Prepare headers
    const headers = {
      'X-User-Id': userId,
    }
    
    // Add Authorization header if token exists
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    
    return api.get(`/api/products/latest?status=${status}`, {
      headers,
    })
  },

  // Get product by ID
  getProductById: async (productId) => {
    // Get userId from localStorage
    let userId = localStorage.getItem('sportify_user_id')
    
    if (!userId) {
      const userRaw = localStorage.getItem('sportify_user')
      if (userRaw) {
        try {
          const parsedUser = JSON.parse(userRaw)
          userId = parsedUser?._id || parsedUser?.id || parsedUser?.userId
        } catch (e) {
          console.error('Failed to parse user from localStorage:', e)
        }
      }
    }
    
    if (!userId) {
      throw new Error('User ID is required. Please log in again.')
    }
    
    // Get auth token if available
    const token = localStorage.getItem('sportify_token')
    
    // Prepare headers
    const headers = {
      'X-User-Id': userId,
    }
    
    // Add Authorization header if token exists
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    
    return api.get(`/api/products/${productId}`, {
      headers,
    })
  },

  // ============================================
  // CUSTOMER ENDPOINTS
  // ============================================

  // Get customer profile
  getCustomerProfile: async () => {
    const token = localStorage.getItem('sportify_token')
    const userId = localStorage.getItem('sportify_user_id')
    const headers = {}
    if (token) headers['Authorization'] = `Bearer ${token}`
    if (userId) headers['X-User-Id'] = userId
    return api.get('/api/customer/profile', { headers })
  },

  // Update customer profile
  updateCustomerProfile: async (profileData) => {
    return api.put('/api/customer/profile', profileData)
  },

  // Delete customer account and all related data
  deleteCustomerAccount: async () => {
    return api.delete('/api/customer/account')
  },

  // Get customer dashboard
  getCustomerDashboard: async () => {
    return api.get('/api/customer/dashboard')
  },

  // Get seller profile
  getSellerProfile: async () => {
    const token = localStorage.getItem('sportify_token')
    const userId = localStorage.getItem('sportify_user_id')
    const headers = {}
    if (token) headers['Authorization'] = `Bearer ${token}`
    if (userId) headers['X-User-Id'] = userId
    return api.get('/api/seller/profile', { headers })
  },

  // Update seller profile
  updateSellerProfile: async (profileData) => {
    return api.put('/api/seller/profile', profileData)
  },

  // Get customer verification status
  getCustomerVerificationStatus: async () => {
    return api.get('/api/customer/verify-status')
  },

  // Get customer favorites (wishlist)
  getCustomerFavorites: async () => {
    return api.get('/api/customer/favorites')
  },

  // Browse products (customer view with filters)
  browseProducts: async (filters = {}) => {
    const params = new URLSearchParams()
    
    if (filters.category) params.append('category', filters.category)
    if (filters.brand) params.append('brand', filters.brand)
    if (filters.minPrice) params.append('minPrice', filters.minPrice)
    if (filters.maxPrice) params.append('maxPrice', filters.maxPrice)
    if (filters.condition) params.append('condition', filters.condition)
    if (filters.search) params.append('search', filters.search)
    if (filters.page) params.append('page', filters.page)
    if (filters.limit) params.append('limit', filters.limit)
    if (filters.sortBy) params.append('sortBy', filters.sortBy)
    if (filters.sortOrder) params.append('sortOrder', filters.sortOrder)
    
    const queryString = params.toString()
    const url = `/api/customer/products${queryString ? `?${queryString}` : ''}`
    
    return api.get(url)
  },

  // Get AI-recommended products
  getRecommendedProducts: async (limit = 4) => {
    const url = `/api/customer/recommendations${limit ? `?limit=${limit}` : ''}`
    return api.get(url)
  },

  // ============================================
  // SELLER ENDPOINTS
  // ============================================

  // Get seller inventory (approved products for inventory management)
  getSellerInventory: async (filters = {}) => {
    // Build query parameters
    const params = new URLSearchParams()
    if (filters.category) params.append('category', filters.category)
    if (filters.search) params.append('search', filters.search)
    if (filters.page) params.append('page', filters.page)
    if (filters.limit) params.append('limit', filters.limit)
    
    const queryString = params.toString()
    const url = `/api/products/inventory${queryString ? `?${queryString}` : ''}`
    return api.get(url)
  },

  // Get auction products (for seller auction dashboard and customer live auctions)
  getAuctionProducts: async (params = {}) => {
    const userId = localStorage.getItem('sportify_user_id')
    
    // Build query parameters
    const queryParams = new URLSearchParams()
    if (params.status) queryParams.append('status', params.status)
    if (params.sellerId) queryParams.append('sellerId', params.sellerId)
    if (params.category) queryParams.append('category', params.category)
    if (params.page) queryParams.append('page', params.page)
    if (params.limit) queryParams.append('limit', params.limit)
    
    const queryString = queryParams.toString()
    const url = `/api/products/auctions${queryString ? `?${queryString}` : ''}`
    
    // Prepare headers (optional auth for seller-specific filtering)
    const headers = {}
    if (userId) {
      headers['X-User-Id'] = userId
      const token = localStorage.getItem('sportify_token')
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
    }
    
    return api.get(url, { headers })
  },

  // Get auction product details with bids and seller info
  getAuctionProduct: async (productId) => {
    return api.get(`/api/products/auctions/${productId}`)
  },

  // ============================================
  // ADMIN ENDPOINTS
  // ============================================

  // Get admin dashboard statistics
  getDashboardStats: async () => {
    return api.get('/api/admin/stats')
  },

  // Get sellers (admin view)
  getSellers: async (status = null) => {
    const url = status ? `/api/admin/sellers?status=${status}` : '/api/admin/sellers'
    return api.get(url)
  },

  // Get seller verification details by ID (includes documents)
  getSellerById: async (sellerId) => {
    return api.get(`/api/admin/sellers/${sellerId}`)
  },

  // Get products (admin view)
  getAdminProducts: async (status = null) => {
    const url = status ? `/api/admin/products?status=${status}` : '/api/admin/products'
    return api.get(url)
  },

  // Get single product by ID (admin view)
  getAdminProductById: async (productId) => {
    return api.get(`/api/admin/products/${productId}`)
  },

  // Approve product (admin)
  approveProduct: async (productId, notes = null) => {
    const body = notes ? { notes } : {}
    return api.put(`/api/admin/products/${productId}/approve`, body)
  },

  // Reject product (admin)
  rejectProduct: async (productId, reason, notes = null) => {
    const body = { reason, ...(notes && { notes }) }
    return api.put(`/api/admin/products/${productId}/reject`, body)
  },

  // Delete product (admin)
  deleteAdminProduct: async (productId) => {
    return api.delete(`/api/admin/products/${productId}`)
  },

  // Get users (admin view)
  getAdminUsers: async (role = null, status = null) => {
    const params = new URLSearchParams()
    if (role) params.append('role', role)
    if (status) params.append('status', status)
    
    const queryString = params.toString()
    const url = `/api/admin/users${queryString ? `?${queryString}` : ''}`
    return api.get(url)
  },

  // Get user by ID (admin view)
  getAdminUserById: async (userId) => {
    return api.get(`/api/admin/users/${userId}`)
  },

  // Approve user (admin)
  approveUser: async (userId, notes = null) => {
    const body = notes ? { notes } : {}
    return api.put(`/api/admin/users/${userId}/approve`, body)
  },

  // Reject user (admin)
  rejectUser: async (userId, reason, notes = null) => {
    const body = { reason, ...(notes && { notes }) }
    return api.put(`/api/admin/users/${userId}/reject`, body)
  },

  // Delete user (admin)
  deleteUser: async (userId) => {
    return api.delete(`/api/admin/users/${userId}`)
  },

  // Get admin reviews
  getAdminReviews: async (params = {}) => {
    const query = new URLSearchParams()
    if (params.page) query.append('page', params.page)
    if (params.limit) query.append('limit', params.limit)
    if (params.status) query.append('status', params.status)
    const qs = query.toString()
    const url = `/api/admin/reviews${qs ? `?${qs}` : ''}`
    return api.get(url)
  },

  // Approve review (admin)
  approveReview: async (reviewId) => {
    return api.put(`/api/admin/reviews/${reviewId}/approve`)
  },

  // Reject review (admin)
  rejectReview: async (reviewId) => {
    return api.put(`/api/admin/reviews/${reviewId}/reject`)
  },

  // Delete review (admin)
  deleteReview: async (reviewId) => {
    return api.delete(`/api/admin/reviews/${reviewId}`)
  },

  // Warn seller (admin)
  warnSeller: async (sellerId, reason, reviewId, productId) => {
    return api.post(`/api/admin/sellers/${sellerId}/warn`, { reason, reviewId, productId })
  },

  // Warn product (admin)
  warnProduct: async (productId, reason, reviewId) => {
    return api.post(`/api/admin/products/${productId}/warn`, { reason, reviewId })
  },

  // Get flagged content (admin view)
  getAdminFlaggedContent: async (params = {}) => {
    const query = new URLSearchParams()
    if (params.page) query.append('page', params.page)
    if (params.limit) query.append('limit', params.limit)
    if (params.status) query.append('status', params.status)
    if (params.type) query.append('type', params.type)
    if (params.reason) query.append('reason', params.reason)
    if (params.search) query.append('search', params.search)
    const qs = query.toString()
    const url = `/api/admin/flagged-content${qs ? `?${qs}` : ''}`
    return api.get(url)
  },

  // ============================================
  // NOTIFICATION ENDPOINTS
  // ============================================

  // Get notifications
  getNotifications: async (limit = 50, unreadOnly = false) => {
    const userId = localStorage.getItem('sportify_user_id')

    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) {
      headers['X-User-Id'] = userId
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const params = new URLSearchParams()
    if (limit) params.append('limit', limit)
    if (unreadOnly) params.append('unreadOnly', unreadOnly)

    const queryString = params.toString()
    const url = `/api/notifications${queryString ? `?${queryString}` : ''}`

    return api.get(url, { headers })
  },

  // Mark notification as read
  markNotificationAsRead: async (notificationId) => {
    const userId = localStorage.getItem('sportify_user_id')

    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) {
      headers['X-User-Id'] = userId
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.put(`/api/notifications/${notificationId}/read`, {}, { headers })
  },

  // Mark all notifications as read
  markAllNotificationsAsRead: async () => {
    const userId = localStorage.getItem('sportify_user_id')

    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) {
      headers['X-User-Id'] = userId
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.put('/api/notifications/read-all', {}, { headers })
  },

  // Delete notification
  deleteNotification: async (notificationId) => {
    const userId = localStorage.getItem('sportify_user_id')

    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) {
      headers['X-User-Id'] = userId
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.delete(`/api/notifications/${notificationId}`, { headers })
  },

  // Get seller dashboard stats
  // Get seller total sales
  getSellerTotalSales: async () => {
    return api.get('/api/seller/total-sales')
  },

  // Get seller pending orders count
  getSellerPendingOrders: async () => {
    return api.get('/api/seller/pending-orders')
  },

  getSellerDashboard: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/seller/dashboard', { headers })
  },

  // Bid-related methods
  placeBid: async (productId, amount, paymentMethod = 'credit-card') => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/bids', {
      productId,
      amount,
      paymentMethod,
    }, { headers })
  },

  getCurrentBid: async (productId) => {
    return api.get(`/api/bids/product/${productId}`)
  },

  getProductBids: async (productId) => {
    return api.get(`/api/bids/product/${productId}/bids`)
  },

  getSellerAuctionProducts: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/bids/seller/auctions', { headers })
  },

  endAuction: async (productId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post(`/api/bids/product/${productId}/end`, {}, { headers })
  },

  getAuctionStats: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/bids/seller/stats', { headers })
  },

  // Get recent auctions (ended/completed)
  getRecentAuctions: async (limit = 20) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get(`/api/bids/seller/recent-auctions?limit=${limit}`, { headers })
  },

  getSellerRecentAuctions: async (limit = 20) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get(`/api/bids/seller/recent-auctions?limit=${limit}`, { headers })
  },

  // Submit review
  submitReview: async (productId, reviewData, orderId = null) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const formData = new FormData()
    formData.append('productId', productId)
    formData.append('rating', reviewData.rating)
    formData.append('comment', reviewData.review || reviewData.comment)
    if (orderId) {
      formData.append('orderId', orderId)
    }
    
    // Append images if provided
    if (reviewData.photos && reviewData.photos.length > 0) {
      reviewData.photos.forEach((photo, index) => {
        formData.append('images', photo)
      })
    }

    return api.post('/api/reviews', formData, {
      headers: {
        ...headers,
        'Content-Type': 'multipart/form-data',
      },
    })
  },

  // Get product reviews
  getProductReviews: async (productId, params = {}) => {
    return api.get(`/api/reviews/product/${productId}`, { params })
  },

  // Get all reviews for admin
  getAdminReviews: async (params = {}) => {
    const userId = localStorage.getItem('sportify_user_id')
    if (!userId) {
      throw new Error('User ID is required. Please log in again.')
    }
    
    const token = localStorage.getItem('sportify_token')
    const headers = {
      'X-User-Id': userId,
    }
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/admin/reviews', { 
      headers,
      params 
    })
  },

  // Get reviews for seller's products
  getSellerReviews: async (params = {}) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/reviews/seller', { 
      headers,
      params 
    })
  },

  getSellerAnalytics: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/seller/analytics', { headers })
  },

  getAdminAnalytics: async (period = 'monthly') => {
    return api.get('/api/admin/analytics', { params: { period } })
  },

  exportAnalyticsReport: async (period = 'monthly', format = 'pdf') => {
    return api.get('/api/admin/analytics/export', { 
      params: { period, format },
      responseType: 'arraybuffer'
    })
  },

  generateAnalyticsReport: async (reportData) => {
    return api.post('/api/admin/reports', reportData)
  },

  getGeneratedReports: async (params = {}) => {
    return api.get('/api/admin/reports', { params })
  },

  downloadReport: async (reportId, format = 'pdf') => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get(`/api/admin/reports/${reportId}/download`, { 
      headers,
      params: { format },
      responseType: 'arraybuffer'
    })
  },

  // Store Images Management
  getStoreImages: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/admin/store-images', { headers })
  },

  uploadStoreImage: async (formData) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {
      'Content-Type': 'multipart/form-data'
    }
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/admin/store-images', formData, { headers })
  },

  deleteStoreImage: async (sectionId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.delete(`/api/admin/store-images/${sectionId}`, { headers })
  },

  getAdminExchangeOffers: async (params = {}) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/admin/exchange-offers', { 
      headers,
      params
    })
  },

  // ============================================
  // EXCHANGE
  // ============================================

  addExchangeProduct: async (formData) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/exchange/products', formData, { headers })
  },

  getMyExchangeProducts: async (status) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/exchange/products/my', { 
      headers,
      params: status ? { status } : {}
    })
  },

  getAvailableItemsForDirectExchange: async (sportType = null) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/exchange/products/direct', { 
      headers,
      params: sportType ? { sportType } : {}
    })
  },

  getMarketplaceListings: async (sportType, page = 1, limit = 20, donationType = null) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const params = { page, limit }
    if (sportType) params.sportType = sportType
    if (donationType) params.donationType = donationType

    return api.get('/api/exchange/products/marketplace', { 
      headers,
      params
    })
  },

  // Get single exchange/donation product by ID
  getExchangeProduct: async (productId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get(`/api/exchange/products/${productId}`, { headers })
  },

  makeExchangeOffer: async (offeredProductId, requestedProductId, message, exchangeType) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/exchange/offers', {
      offeredProductId,
      requestedProductId,
      message,
      exchangeType
    }, { headers })
  },

  getExchangeOffers: async (type = 'received') => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/exchange/offers', { 
      headers,
      params: { type }
    })
  },

  getExchangeOfferById: async (offerId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get(`/api/exchange/offers/${offerId}`, { headers })
  },

  respondToExchangeOffer: async (offerId, action) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.put(`/api/exchange/offers/${offerId}/respond`, {
      action
    }, { headers })
  },

  // ============================================
  // CHAT METHODS
  // ============================================

  getOrCreateConversation: async (otherUserId, relatedEntityType, relatedEntityId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/chat/conversations', {
      otherUserId,
      relatedEntityType,
      relatedEntityId
    }, { headers })
  },

  getUserConversations: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/chat/conversations', { headers })
  },

  getConversationMessages: async (conversationId, page = 1, limit = 50) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get(`/api/chat/conversations/${conversationId}/messages`, {
      headers,
      params: { page, limit }
    })
  },

  deleteConversation: async (conversationId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.delete(`/api/chat/conversations/${conversationId}`, { headers })
  },

  confirmSwap: async (conversationId, yourItemId, theirItemId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post(`/api/exchange/swaps/confirm`, {
      conversationId,
      yourItemId,
      theirItemId
    }, { headers })
  },

  declineSwap: async (conversationId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post(`/api/exchange/swaps/decline`, {
      conversationId
    }, { headers })
  },

  markAllMessagesAsRead: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/chat/messages/mark-all-read', {}, { headers })
  },

  sendMessage: async (conversationId, content) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/chat/messages', {
      conversationId,
      content
    }, { headers })
  },

  // Generate AI response for chat
  generateAIResponse: async (conversationId, message) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/chat/ai/generate-response', {
      conversationId,
      message
    }, { headers })
  },

  // ============================================
  // EVENT METHODS
  // ============================================

  // Get all events with filters
  getEvents: async (params = {}) => {
    const queryParams = new URLSearchParams()
    if (params.category) queryParams.append('category', params.category)
    if (params.status) queryParams.append('status', params.status)
    if (params.search) queryParams.append('search', params.search)
    if (params.featured) queryParams.append('featured', params.featured)
    if (params.page) queryParams.append('page', params.page)
    if (params.limit) queryParams.append('limit', params.limit)
    if (params.sortBy) queryParams.append('sortBy', params.sortBy)
    if (params.sortOrder) queryParams.append('sortOrder', params.sortOrder)

    const queryString = queryParams.toString()
    const url = `/api/events${queryString ? `?${queryString}` : ''}`

    return api.get(url)
  },

  // Get single event by ID
  // Handles both MongoDB ObjectIds and URL-encoded external IDs (from SERP API, Ticketmaster, etc.)
  getEventById: async (eventId, category = null) => {
    // Encode the eventId if it's a URL to prevent issues
    const encodedEventId = eventId && eventId.includes('http') 
      ? encodeURIComponent(eventId) 
      : eventId
    
    // Build query string with category if provided
    const queryParams = new URLSearchParams()
    if (category && category !== '0ther' && category !== 'Other') {
      // Fix common typos/misdetections
      const normalizedCategory = category.trim()
      if (normalizedCategory) {
        queryParams.append('category', normalizedCategory)
      }
    }
    
    const queryString = queryParams.toString()
    const url = `/api/events/${encodedEventId}${queryString ? `?${queryString}` : ''}`
    
    return api.get(url)
  },

  // Get featured events
  getFeaturedEvents: async () => {
    return api.get('/api/events/featured')
  },

  // Create event (Admin/Organizer only)
  createEvent: async (eventData) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/events', eventData, { headers })
  },

  // Update event (Admin/Organizer only)
  updateEvent: async (eventId, eventData) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.put(`/api/events/${eventId}`, eventData, { headers })
  },

  // Delete event (Admin/Organizer only)
  deleteEvent: async (eventId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.delete(`/api/events/${eventId}`, { headers })
  },

  // Sync live events from external APIs
  syncLiveEvents: async (params = {}) => {
    const queryParams = new URLSearchParams()
    if (params.category) queryParams.append('category', params.category)
    if (params.limit) queryParams.append('limit', params.limit)
    if (params.source) queryParams.append('source', params.source)
    if (params.autoSave) queryParams.append('autoSave', params.autoSave)
    // Add cache-busting parameter to force fresh data
    queryParams.append('_t', Date.now())

    const queryString = queryParams.toString()
    const url = `/api/events/sync/live${queryString ? `?${queryString}` : ''}`

    return api.get(url)
  },

  // Categories
  getCategories: async (dbOnly = false, all = false) => {
    const params = {}
    if (dbOnly) {
      params.dbOnly = 'true'
    }
    if (all) {
      params.all = 'true'
    }
    return api.get('/api/categories', { params })
  },

  // Create category (Admin only)
  createCategory: async (categoryData) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/categories', categoryData, { headers })
  },

  // Delete category (Admin only)
  deleteCategory: async (slug) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.delete(`/api/categories/${encodeURIComponent(slug)}`, { headers })
  },

  // ============================================
  // CHARITIES METHODS
  // ============================================

  // Get all active charities (public endpoint)
  getCharities: async () => {
    return api.get('/api/charities')
  },

  // Get all charities (admin only)
  getAdminCharities: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/charities/admin', { headers })
  },

  // Create charity (Admin only)
  createCharity: async (formData) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {
      'Content-Type': 'multipart/form-data'
    }
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/charities', formData, { headers })
  },

  // Update charity (Admin only)
  updateCharity: async (id, formData) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {
      'Content-Type': 'multipart/form-data'
    }
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.put(`/api/charities/${id}`, formData, { headers })
  },

  // Delete charity (Admin only)
  deleteCharity: async (id) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.delete(`/api/charities/${id}`, { headers })
  },

  // ============================================
  // STORE MEDIA METHODS (Admin Dynamic Store)
  // ============================================

  // Get all store images/videos (public endpoint)
  getStoreImages: async () => {
    return api.get('/api/admin/store-images')
  },

  // Upload store media (image or video) - Admin only
  uploadStoreImage: async (formData) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {
      'Content-Type': 'multipart/form-data'
    }
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/admin/store-images', formData, { headers })
  },

  // Delete store media - Admin only
  deleteStoreImage: async (sectionId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.delete(`/api/admin/store-images/${encodeURIComponent(sectionId)}`, { headers })
  },

  // ============================================
  // DONATION MANAGEMENT METHODS (Admin)
  // ============================================

  // Get all donation products - Admin only
  getAdminDonations: async (charityFilter = 'all', status = 'all', page = 1, limit = 50) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const params = new URLSearchParams()
    if (charityFilter !== 'all') params.append('charityFilter', charityFilter)
    if (status !== 'all') params.append('status', status)
    params.append('page', page)
    params.append('limit', limit)

    return api.get(`/api/admin/donations?${params.toString()}`, { headers })
  },

  // Delete donation product - Admin only
  deleteDonation: async (donationId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.delete(`/api/admin/donations/${donationId}`, { headers })
  },

  // ============================================
  // AI VERIFICATION & TRAINING METHODS
  // ============================================

  // Verify product image with Sports-Only Detection
  verifyProductImage: async (file, category) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const formData = new FormData()
    
    // Ensure file is a File object, not a blob URL
    let fileToUpload = file
    if (file instanceof File) {
      fileToUpload = file
    } else if (typeof file === 'string' && file.startsWith('blob:')) {
      // If it's a blob URL, we need to fetch it and convert to File
      // This shouldn't happen, but handle it gracefully
      console.warn('Blob URL detected, cannot verify. Please use File object.')
      throw new Error('Cannot verify blob URL. Please use actual file.')
    }
    
    formData.append('image', fileToUpload)
    if (category) {
      formData.append('category', category)
    }
    
    const headers = {}
    // Don't set Content-Type for FormData - let browser set it with boundary
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/ai-verification/verify', formData, { headers })
  },

  // Upload training image (Admin only)
  uploadTrainingImage: async (formData) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {
      'Content-Type': 'multipart/form-data'
    }
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/ai-verification/training/upload', formData, { headers })
  },

  // Get training data (Admin only)
  getTrainingData: async (params = {}) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/ai-verification/training/data', { headers, params })
  },

  // Mark incorrect verification (Admin only)
  markIncorrectVerification: async (data) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/ai-verification/training/incorrect', data, { headers })
  },

  // Review training data (Admin only)
  reviewTrainingData: async (id, action, notes) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.put(`/api/ai-verification/training/review/${id}`, { action, notes }, { headers })
  },

  // Retrain model (Admin only)
  retrainModel: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/ai-verification/training/retrain', {}, { headers })
  },

  // Get incorrect verifications (Admin only)
  getIncorrectVerifications: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/ai-verification/training/incorrect', { headers })
  },

  // Ticketmaster Events
  getTicketmasterEvents: async (categorySlug) => {
    return api.get(`/api/events/ticketmaster/${encodeURIComponent(categorySlug)}`)
  },

  // Featured Events (for homepage)
  getFeaturedEvents: async () => {
    return api.get('/api/events/featured/list')
  },

  // Upcoming Events (for homepage)
  getUpcomingEvents: async (limit = 12) => {
    return api.get(`/api/events/upcoming/list?limit=${limit}`)
  },

  // AI Verification - YOLO11
  verifyProductImage: async (imageFile, category) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const formData = new FormData()
    formData.append('image', imageFile)
    formData.append('category', category)

    return api.post('/api/ai-verification/verify', formData, { 
      headers: {
        ...headers,
        'Content-Type': 'multipart/form-data'
      }
    })
  },

  trainYOLOModel: async (category, images) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/ai-verification/train', {
      category,
      images
    }, { headers })
  },

  getTrainingStatus: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/ai-verification/training-status', { headers })
  },

  // Submit seller verification
  submitSellerVerification: async (formData, userId) => {
    const token = localStorage.getItem('sportify_token')
    const headers = {
      'Content-Type': 'multipart/form-data'
    }
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/seller-verification', formData, { headers })
  },

  // Get AI verification status (seller verification status)
  getAIVerificationStatus: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/seller-verification/status', { headers })
  },

  // ============================================
  // ADMIN ENDPOINTS
  // ============================================

  // Get admin dashboard stats
  getDashboardStats: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) headers['X-User-Id'] = userId
    if (token) headers['Authorization'] = `Bearer ${token}`
    return api.get('/api/admin/stats', { headers })
  },

  // Get admin sellers
  getSellers: async (status) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) headers['X-User-Id'] = userId
    if (token) headers['Authorization'] = `Bearer ${token}`
    const params = status ? { status } : {}
    return api.get('/api/admin/sellers', { headers, params })
  },

  // Get admin products
  getAdminProducts: async (status) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) headers['X-User-Id'] = userId
    if (token) headers['Authorization'] = `Bearer ${token}`
    const params = status ? { status } : {}
    return api.get('/api/admin/products', { headers, params })
  },

  // Get admin exchange offers
  getAdminExchangeOffers: async (params = {}) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) headers['X-User-Id'] = userId
    if (token) headers['Authorization'] = `Bearer ${token}`
    return api.get('/api/admin/exchange-offers', { headers, params })
  },

  // Get admin reviews
  getAdminReviews: async (params = {}) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) headers['X-User-Id'] = userId
    if (token) headers['Authorization'] = `Bearer ${token}`
    return api.get('/api/admin/reviews', { headers, params })
  },

  // Get admin analytics
  getAdminAnalytics: async (period = 'monthly') => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) headers['X-User-Id'] = userId
    if (token) headers['Authorization'] = `Bearer ${token}`
    return api.get('/api/admin/analytics', { headers, params: { period } })
  },

  // Export analytics report
  exportAnalyticsReport: async (period = 'monthly', format = 'pdf') => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) headers['X-User-Id'] = userId
    if (token) headers['Authorization'] = `Bearer ${token}`
    return api.get('/api/admin/analytics/export', { 
      headers, 
      params: { period, format },
      responseType: 'arraybuffer'
    })
  },

  // Generate analytics report
  generateAnalyticsReport: async (reportData) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) headers['X-User-Id'] = userId
    if (token) headers['Authorization'] = `Bearer ${token}`
    return api.post('/api/admin/reports', reportData, { headers })
  },

  // Get generated reports
  getGeneratedReports: async () => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) headers['X-User-Id'] = userId
    if (token) headers['Authorization'] = `Bearer ${token}`
    return api.get('/api/admin/reports', { headers })
  },

  // Store Images Management
  // GET is public (no auth required) - for homepage display
  getStoreImages: async () => {
    return api.get('/api/admin/store-images')
  },

  uploadStoreImage: async (formData) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) headers['X-User-Id'] = userId
    if (token) headers['Authorization'] = `Bearer ${token}`
    return api.post('/api/admin/store-images', formData, { 
      headers: {
        ...headers,
        'Content-Type': 'multipart/form-data'
      }
    })
  },

  deleteStoreImage: async (sectionId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    if (userId) headers['X-User-Id'] = userId
    if (token) headers['Authorization'] = `Bearer ${token}`
    return api.delete(`/api/admin/store-images/${sectionId}`, { headers })
  },

  // Geocoding - convert address to coordinates
  geocodeAddress: async (address) => {
    return api.get('/api/customer/geocode', { params: { address } })
  },

  // ============================================
  // DONATION REQUEST METHODS
  // ============================================

  // Create a donation request
  createDonationRequest: async (requestData) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/donation-requests', requestData, { headers })
  },

  // Get requests for donor (inbox)
  getDonorRequests: async (params = {}) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/donation-requests/donor', { headers, params })
  },

  // Get requests made by receiver
  getReceiverRequests: async (params = {}) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get('/api/donation-requests/receiver', { headers, params })
  },

  // Get single request by ID
  getDonationRequest: async (requestId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.get(`/api/donation-requests/${requestId}`, { headers })
  },

  // Accept a donation request
  acceptDonationRequest: async (requestId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.put(`/api/donation-requests/${requestId}/accept`, {}, { headers })
  },

  // Decline a donation request
  declineDonationRequest: async (requestId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.put(`/api/donation-requests/${requestId}/decline`, {}, { headers })
  },

  // Get top contributors for community
  getTopContributors: async () => {
    return api.get('/api/customer/top-contributors')
  },

  // ============================================
  // COMMUNITY ENDPOINTS
  // ============================================

  // Get community posts
  getCommunityPosts: async (params = {}) => {
    console.log('🌐 getCommunityPosts called with params:', params)
    console.log('🌐 params.categoryId:', params.categoryId, 'type:', typeof params.categoryId)
    console.log('🌐 All params keys:', Object.keys(params))
    
    // Ensure params are properly formatted
    const requestParams = { ...params }
    if (requestParams.categoryId) {
      requestParams.categoryId = String(requestParams.categoryId).trim()
    }
    
    console.log('🌐 Request params after formatting:', requestParams)
    const response = await api.get('/api/community/posts', { params: requestParams })
    console.log('🌐 getCommunityPosts response received')
    return response
  },

  // Get single post by ID
  getCommunityPost: async (postId) => {
    return api.get(`/api/community/posts/${postId}`)
  },

  // Create a new post
  createCommunityPost: async (data) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post('/api/community/posts', data, { headers })
  },

  // Upvote a post
  upvoteCommunityPost: async (postId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.put(`/api/community/posts/${postId}/upvote`, {}, { headers })
  },

  // Get replies for a post
  getCommunityReplies: async (postId) => {
    return api.get(`/api/community/posts/${postId}/replies`)
  },

  // Create a reply
  createCommunityReply: async (postId, data) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.post(`/api/community/posts/${postId}/replies`, data, { headers })
  },

  // Upvote a reply
  upvoteCommunityReply: async (replyId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.put(`/api/community/replies/${replyId}/upvote`, {}, { headers })
  },

  // Delete a post
  deleteCommunityPost: async (postId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.delete(`/api/community/posts/${postId}`, { headers })
  },

  // Delete a reply
  deleteCommunityReply: async (replyId) => {
    const userId = localStorage.getItem('sportify_user_id')
    const token = localStorage.getItem('sportify_token')
    const headers = {}
    
    if (userId) {
      headers['X-User-Id'] = userId
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return api.delete(`/api/community/replies/${replyId}`, { headers })
  },

  // ============================================
  // STORE IMAGES METHODS
  // ============================================

  // Get store images (public endpoint - for login/signup/admin screens)
  getStoreImages: async () => {
    try {
      return api.get('/api/admin/store-images')
    } catch (error) {
      console.error('Error fetching store images:', error)
      // Return empty array on error so UI can use fallback images
      return { success: false, images: [] }
    }
  }
}

export default apiService
