/**
 * Authentication Context
 * 
 * Provides global authentication state and methods throughout the application.
 * Manages user sessions, login/logout, user roles (customer/seller/admin), and seller verification status.
 * 
 * Usage:
 *   import { useAuth } from './context/AuthContext'
 *   const { user, userType, isAuthenticated, login, logout, isLoading } = useAuth()
 * 
 * @module AuthContext
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../services/api'

// Create Auth Context
const AuthContext = createContext(null)

/**
 * Custom hook to access authentication context
 * @returns {Object} Auth context value with user, userType, isAuthenticated, login, logout, isLoading
 * @throws {Error} If used outside AuthProvider
 */
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

/**
 * Helper function to extract user data from various API response formats
 * Handles different backend response structures for backward compatibility
 */
const extractUserData = (response) => {
  let userData = null
  let token = null
  let role = null

  // Check for admin object first (admin login returns admin object)
  if (response.admin) {
    userData = response.admin
    token = response.data?.token || response.token
    role = userData.role || userData.type || userData.userType
    // Merge with user object if available
    if (response.user && !userData.email) {
      userData = { ...userData, ...response.user }
    }
  } 
  // Check for seller object
  else if (response.seller) {
    userData = response.seller
    token = response.data?.token || response.token
    role = userData.role || userData.type || userData.userType || 'seller'
    // Merge with user object for complete data (fullName, etc.)
    if (response.user) {
      userData = { ...response.user, ...userData }
    }
  } 
  // Check for regular user object
  else if (response.user) {
    userData = response.user
    token = response.data?.token || response.token
    role = userData.role || userData.type || userData.userType || 'customer'
  } 
  // Check for nested data structure
  else if (response.data?.user) {
    userData = response.data.user
    token = response.data.token || response.token
    role = userData.role || userData.type || userData.userType || 'customer'
  } 
  // Check for direct user object
  else if (response.email || response.id || response._id) {
    userData = response
    token = response.data?.token || response.token
    role = response.role || response.type || response.userType || 'customer'
  }

  // If success is true but no userData extracted, use response as userData
  if (!userData && response.success === true) {
    userData = response
    token = response.token
    role = response.role || response.type || response.userType
  }

  return { userData, token, role }
}

/**
 * Helper function to determine user type from role value
 */
const determineUserType = (role, userData, response) => {
  const normalizedRole = role?.toLowerCase()?.trim()
  
  // Check for admin role
  if (normalizedRole === 'admin') {
    return 'admin'
  }
  
  // Check for seller role
  if (normalizedRole === 'seller' || normalizedRole === 'vendor' || normalizedRole === 'merchant') {
    return 'seller'
  }
  
  // Check for customer role
  if (normalizedRole === 'customer' || normalizedRole === 'user' || normalizedRole === 'buyer') {
    return 'customer'
  }
  
  // Check for seller-specific fields if role is missing
  const hasSellerFields = !!(
    userData?.seller || 
    response.seller || 
    response.data?.seller || 
    userData?.shopName || 
    userData?.businessType || 
    userData?.isVerified !== undefined || 
    response.isVerified !== undefined
  )
  
  if (hasSellerFields && !normalizedRole) {
    return 'seller'
  }
  
  // Default to customer
  return 'customer'
}

/**
 * Helper function to extract seller verification status
 */
const extractSellerVerification = (response, userData, userType) => {
  if (userType !== 'seller') {
    return { verificationStatus: null, hasSubmittedVerification: false, isVerified: null }
  }

  const verificationStatus = 
    response.seller?.verificationStatus ??
    userData?.seller?.verificationStatus ??
    response.verificationStatus ??
    userData?.verificationStatus ??
    null

  const hasSubmittedVerification = 
    response.seller?.hasSubmittedVerification ??
    userData?.seller?.hasSubmittedVerification ??
    response.hasSubmittedVerification ??
    false

  // Determine isVerified from verificationStatus
  let isVerified = null
  if (verificationStatus === 'approved') {
    isVerified = true
  } else if (verificationStatus === 'rejected') {
    isVerified = false
    // Store rejection reason if available
    const rejectionReason = 
      response.seller?.rejectionReason || 
      response.sellerRejectionReason ||
      response.rejectionReason ||
      null
    if (rejectionReason) {
      localStorage.setItem('sportify_sellerRejectionReason', rejectionReason)
    }
  } else if (verificationStatus === 'pending' || verificationStatus === 'under-review' || verificationStatus === 'draft' || !verificationStatus) {
    isVerified = false
  }

  // Store verification status in localStorage
  if (verificationStatus) {
    localStorage.setItem('sportify_sellerVerificationStatus', verificationStatus)
  }
  if (isVerified !== null) {
    localStorage.setItem('sportify_sellerVerified', isVerified ? 'true' : 'false')
  }
  if (hasSubmittedVerification) {
    localStorage.setItem('sportify_hasSubmittedVerification', 'true')
  }

  return { verificationStatus, hasSubmittedVerification, isVerified }
}

/**
 * Helper function to format user data for storage
 * @param {Object} sellerVerification - Optional seller verification info (to avoid duplicate extraction)
 */
const formatUserData = (userData, userType, email, response, sellerVerification = null) => {
  const fullNameSource = 
    userData?.fullName || 
    userData?.name || 
    (userType === 'seller' && response.user?.fullName) ||
    (userType === 'seller' && response.user?.name) ||
    response.fullName || 
    response.name

  const resolvedId = 
    userData?.id || 
    userData?.userId || 
    userData?._id || 
    response.id || 
    response.userId || 
    response.user?._id || 
    response.seller?._id || 
    response.admin?._id

  const formatted = {
    email: userData?.email || response.email || email,
    username: userData?.username || userData?.email || response.username || email,
    type: userType,
    fullName: fullNameSource,
    phone: userData?.phone || userData?.phoneNumber || response.phone,
    id: resolvedId,
    _id: resolvedId,
  }

  // Add seller-specific fields
  if (userType === 'seller') {
    const verification = sellerVerification || extractSellerVerification(response, userData, userType)
    if (verification.isVerified !== null) {
      formatted.isVerified = verification.isVerified
      formatted.sellerVerified = verification.isVerified
    }
    formatted.verificationStatus = verification.verificationStatus
  }

  return formatted
}

/**
 * AuthProvider Component
 * 
 * Provides authentication context to the entire application.
 * Wraps the app in main.jsx and manages global auth state.
 * 
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - Child components
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [userType, setUserType] = useState(null) // 'customer', 'seller', or 'admin'
  const [isLoading, setIsLoading] = useState(true)

  /**
   * Initialize auth state from localStorage on mount
   */
  useEffect(() => {
    const initializeAuth = () => {
      try {
        const storedUser = localStorage.getItem('sportify_user')
        const storedUserType = localStorage.getItem('sportify_userType')
        
        if (storedUser && storedUserType) {
          setUser(JSON.parse(storedUser))
          setUserType(storedUserType)
        }
      } catch (error) {
        console.error('Failed to initialize auth from localStorage:', error)
        // Clear corrupted data
        localStorage.removeItem('sportify_user')
        localStorage.removeItem('sportify_userType')
      } finally {
        setIsLoading(false)
      }
    }

    initializeAuth()
  }, [])

  /**
   * Login function
   * Authenticates user with backend API and stores session data
   * 
   * @param {string} emailOrUsername - User email or username
   * @param {string} password - User password
   * @returns {Promise<Object>} Login result with success status, userType, user data, and seller info (if applicable)
   */
  const login = useCallback(async (emailOrUsername, password) => {
    setIsLoading(true)
    
    try {
      // Normalize and validate inputs
      const email = String(emailOrUsername || '').trim().toLowerCase()
      const cleanPassword = String(password || '')
      
      if (!email) {
        setIsLoading(false)
        return {
          success: false,
          error: 'Email is required'
        }
      }
      
      if (!cleanPassword) {
        setIsLoading(false)
        return {
          success: false,
          error: 'Password is required'
        }
      }
      
      // Call backend API for authentication
      const response = await api.login(email, cleanPassword)
      
      // Extract user data from response (handles various formats)
      const { userData, token, role } = extractUserData(response)
      
      // Validate that we have user data
      if (!userData && response.success !== true) {
        const errorMsg = 
          response.error || 
          response.message || 
          response.data?.error ||
          response.data?.message ||
          'Login failed. Invalid credentials.'
        
        setIsLoading(false)
        return {
          success: false,
          error: errorMsg
        }
      }
      
      // If we don't have userData but success is true, use response as userData
      const finalUserData = userData || response
      
      // Determine user type
      const determinedUserType = determineUserType(role, finalUserData, response)
      
      // Extract seller verification details (if seller) - do this once
      const sellerInfo = determinedUserType === 'seller' 
        ? extractSellerVerification(response, finalUserData, determinedUserType)
        : null
      
      // Format and store user data (pass sellerInfo to avoid duplicate extraction)
      const formattedUserData = formatUserData(finalUserData, determinedUserType, email, response, sellerInfo)
      
      // Store in state
      setUser(formattedUserData)
      setUserType(determinedUserType)
      
      // Store in localStorage
      localStorage.setItem('sportify_user', JSON.stringify(formattedUserData))
      localStorage.setItem('sportify_userType', determinedUserType)
      
      // Store user ID for API authentication
      if (formattedUserData._id || formattedUserData.id) {
        localStorage.setItem('sportify_user_id', String(formattedUserData._id || formattedUserData.id))
      }
      
      // Store token if provided
      if (token) {
        localStorage.setItem('sportify_token', token)
      }
      
      setIsLoading(false)
      
      return {
        success: true,
        userType: determinedUserType,
        user: formattedUserData,
        ...(sellerInfo && {
          seller: {
            isVerified: sellerInfo.isVerified,
            verificationStatus: sellerInfo.verificationStatus,
            hasSubmittedVerification: sellerInfo.hasSubmittedVerification
          }
        })
      }
    } catch (error) {
      console.error('Login error:', error)
      
      // Extract error message from different possible locations
      let errorMessage = 'Login failed. Please check your credentials.'
      
      if (error.response?.data) {
        errorMessage = 
          error.response.data.error || 
          error.response.data.message || 
          error.message ||
          errorMessage
      } else if (error.message) {
        errorMessage = error.message
      }
      
      setIsLoading(false)
      return {
        success: false,
        error: errorMessage
      }
    }
  }, [])

  /**
   * Logout function
   * Clears user session and all auth-related data from localStorage
   */
  const logout = useCallback(() => {
    setUser(null)
    setUserType(null)
    
    // Clear all auth-related localStorage items
    const itemsToRemove = [
      'sportify_user',
      'sportify_userType',
      'sportify_token',
      'sportify_user_id',
      'sportify_sellerVerified',
      'sportify_sellerVerificationStatus',
      'sportify_hasSubmittedVerification',
      'sportify_sellerRejectionReason',
      'adminRememberedUser',
      'sportify_cart', // Clear cart on logout
    ]
    
    itemsToRemove.forEach(item => localStorage.removeItem(item))
    
    console.log('✅ User logged out - all auth data cleared')
  }, [])

  /**
   * Update user data (useful when profile is updated)
   * 
   * @param {Object} updatedUserData - Updated user data
   */
  const updateUser = useCallback((updatedUserData) => {
    if (updatedUserData) {
      setUser(prev => ({ ...prev, ...updatedUserData }))
      localStorage.setItem('sportify_user', JSON.stringify({ ...user, ...updatedUserData }))
    }
  }, [user])

  // Context value
  const value = {
    user,
    userType,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    updateUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
