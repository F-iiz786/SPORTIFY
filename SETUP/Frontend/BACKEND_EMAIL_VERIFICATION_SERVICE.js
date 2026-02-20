/**
 * Backend Email Verification Service
 * 
 * This service handles email verification code generation and management
 * for user registration (sellers and customers).
 * 
 * Integration:
 * 1. Copy this code to your backend project
 * 2. Import and use in your registration route
 * 3. The verification code will be included in the registration response
 */

// ============================================
// VERIFICATION CODE GENERATOR
// ============================================

/**
 * Generate a 6-digit verification code
 * @returns {string} 6-digit code (e.g., "123456")
 */
function generateVerificationCode() {
  // Generate a random 6-digit code
  const code = Math.floor(100000 + Math.random() * 900000).toString()
  return code
}

/**
 * Generate a verification code with expiration time
 * @param {number} expirationMinutes - Code expiration time in minutes (default: 10)
 * @returns {Object} { code, expiresAt }
 */
function generateVerificationCodeWithExpiry(expirationMinutes = 10) {
  const code = generateVerificationCode()
  const expiresAt = new Date()
  expiresAt.setMinutes(expiresAt.getMinutes() + expirationMinutes)
  
  return {
    code,
    expiresAt,
    createdAt: new Date()
  }
}

// ============================================
// USER REGISTRATION WITH VERIFICATION CODE
// ============================================

/**
 * Register a new user (seller or customer) with email verification code
 * 
 * @param {Object} userData - User registration data
 * @param {string} userData.fullName - User's full name
 * @param {string} userData.email - User's email
 * @param {Object} userData.phoneNumber - Phone number object
 * @param {string} userData.phoneNumber.countryCode - Country code (e.g., "+92")
 * @param {string} userData.phoneNumber.number - Phone number
 * @param {string} userData.password - Password
 * @param {string} userData.role - User role ("customer" or "seller")
 * @param {Object} User - User model/schema
 * @returns {Promise<Object>} Registration response with verification code
 */
async function registerUserWithVerificationCode(userData, User) {
  try {
    const { fullName, email, phoneNumber, password, role } = userData

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [
        { email: email.toLowerCase() },
        { 'phoneNumber.number': phoneNumber.number }
      ]
    })

    if (existingUser) {
      if (existingUser.email === email.toLowerCase()) {
        throw new Error('Email is already registered')
      }
      if (existingUser.phoneNumber?.number === phoneNumber.number) {
        throw new Error('Phone number is already registered')
      }
    }

    // Generate verification code
    const verificationData = generateVerificationCodeWithExpiry(10) // 10 minutes expiry

    // Hash password (use bcrypt or your preferred hashing library)
    // const hashedPassword = await bcrypt.hash(password, 10)

    // Create new user with verification code
    const newUser = new User({
      fullName,
      email: email.toLowerCase(),
      phoneNumber: {
        countryCode: phoneNumber.countryCode || '+92',
        number: phoneNumber.number
      },
      password, // Use hashed password in production
      role: role || 'customer',
      emailVerified: false,
      phoneVerified: false,
      isActive: false, // User is inactive until email is verified
      // Store verification code
      emailVerificationCode: verificationData.code,
      emailVerificationCodeExpiresAt: verificationData.expiresAt,
      emailVerificationCodeCreatedAt: verificationData.createdAt,
      // Additional fields
      createdAt: new Date(),
      updatedAt: new Date()
    })

    // Save user to database
    await newUser.save()

    // Return success response with verification code
    return {
      success: true,
      message: 'Account created successfully. Please verify your email.',
      data: {
        user: {
          _id: newUser._id,
          email: newUser.email,
          fullName: newUser.fullName,
          role: newUser.role
        },
        // Include verification code in response
        verificationCode: verificationData.code,
        expiresAt: verificationData.expiresAt,
        expiresInMinutes: 10
      }
    }
  } catch (error) {
    console.error('Registration error:', error)
    throw error
  }
}

// ============================================
// EMAIL VERIFICATION
// ============================================

/**
 * Verify user email with verification code
 * 
 * @param {string} email - User's email
 * @param {string} code - Verification code
 * @param {Object} User - User model/schema
 * @returns {Promise<Object>} Verification response
 */
async function verifyEmailWithCode(email, code, User) {
  try {
    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() })

    if (!user) {
      throw new Error('User not found')
    }

    // Check if email is already verified
    if (user.emailVerified) {
      return {
        success: true,
        message: 'Email is already verified',
        data: {
          user: {
            _id: user._id,
            email: user.email,
            emailVerified: true
          }
        }
      }
    }

    // Check if verification code exists
    if (!user.emailVerificationCode) {
      throw new Error('Verification code not found. Please request a new code.')
    }

    // Check if code is expired
    if (user.emailVerificationCodeExpiresAt < new Date()) {
      throw new Error('Verification code has expired. Please request a new code.')
    }

    // Verify code
    if (user.emailVerificationCode !== code) {
      throw new Error('Invalid verification code')
    }

    // Update user: mark email as verified and activate account
    user.emailVerified = true
    user.isActive = true
    user.emailVerificationCode = null // Clear verification code
    user.emailVerificationCodeExpiresAt = null
    user.emailVerificationCodeCreatedAt = null
    user.emailVerifiedAt = new Date()
    user.updatedAt = new Date()

    await user.save()

    return {
      success: true,
      message: 'Email verified successfully',
      data: {
        user: {
          _id: user._id,
          email: user.email,
          emailVerified: true,
          isActive: true
        }
      }
    }
  } catch (error) {
    console.error('Email verification error:', error)
    throw error
  }
}

// ============================================
// RESEND VERIFICATION CODE
// ============================================

/**
 * Resend verification code to user's email
 * 
 * @param {string} email - User's email
 * @param {Object} User - User model/schema
 * @returns {Promise<Object>} Response with new verification code
 */
async function resendVerificationCode(email, User) {
  try {
    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() })

    if (!user) {
      throw new Error('User not found')
    }

    // Check if email is already verified
    if (user.emailVerified) {
      return {
        success: true,
        message: 'Email is already verified',
        data: {
          user: {
            _id: user._id,
            email: user.email,
            emailVerified: true
          }
        }
      }
    }

    // Generate new verification code
    const verificationData = generateVerificationCodeWithExpiry(10)

    // Update user with new verification code
    user.emailVerificationCode = verificationData.code
    user.emailVerificationCodeExpiresAt = verificationData.expiresAt
    user.emailVerificationCodeCreatedAt = verificationData.createdAt
    user.updatedAt = new Date()

    await user.save()

    return {
      success: true,
      message: 'Verification code sent successfully',
      data: {
        user: {
          _id: user._id,
          email: user.email
        },
        // Include verification code in response
        verificationCode: verificationData.code,
        expiresAt: verificationData.expiresAt,
        expiresInMinutes: 10
      }
    }
  } catch (error) {
    console.error('Resend verification code error:', error)
    throw error
  }
}

// ============================================
// EXPRESS ROUTE HANDLERS
// ============================================

/**
 * Registration Route Handler
 * 
 * POST /api/auth/register
 * 
 * Example usage in Express:
 * 
 * router.post('/register', async (req, res) => {
 *   try {
 *     const result = await registerUserWithVerificationCode(req.body, User)
 *     res.status(201).json(result)
 *   } catch (error) {
 *     res.status(400).json({
 *       success: false,
 *       error: error.message
 *     })
 *   }
 * })
 */
const registerHandler = async (req, res) => {
  try {
    const { fullName, email, phoneNumber, password, confirmPassword, role, termsAccepted } = req.body

    // Validation
    if (!fullName || !email || !phoneNumber || !password) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      })
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        error: 'Passwords do not match'
      })
    }

    if (!termsAccepted) {
      return res.status(400).json({
        success: false,
        error: 'Please accept the terms and conditions'
      })
    }

    // Import User model (adjust path as needed)
    const User = require('./models/User') // Adjust path to your User model

    // Register user with verification code
    const result = await registerUserWithVerificationCode({
      fullName,
      email,
      phoneNumber,
      password,
      role: role || 'customer'
    }, User)

    // Return response with verification code
    res.status(201).json(result)
  } catch (error) {
    console.error('Registration error:', error)
    res.status(400).json({
      success: false,
      error: error.message || 'Registration failed'
    })
  }
}

/**
 * Email Verification Route Handler
 * 
 * POST /api/auth/verify-email
 * 
 * Example usage in Express:
 * 
 * router.post('/verify-email', async (req, res) => {
 *   try {
 *     const { email, otp } = req.body
 *     const result = await verifyEmailWithCode(email, otp, User)
 *     res.status(200).json(result)
 *   } catch (error) {
 *     res.status(400).json({
 *       success: false,
 *       error: error.message
 *     })
 *   }
 * })
 */
const verifyEmailHandler = async (req, res) => {
  try {
    const { email, otp } = req.body

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        error: 'Email and verification code are required'
      })
    }

    // Import User model (adjust path as needed)
    const User = require('./models/User') // Adjust path to your User model

    const result = await verifyEmailWithCode(email, otp, User)

    res.status(200).json(result)
  } catch (error) {
    console.error('Email verification error:', error)
    res.status(400).json({
      success: false,
      error: error.message || 'Email verification failed'
    })
  }
}

/**
 * Resend Verification Code Route Handler
 * 
 * POST /api/auth/resend-verification
 * 
 * Example usage in Express:
 * 
 * router.post('/resend-verification', async (req, res) => {
 *   try {
 *     const { email } = req.body
 *     const result = await resendVerificationCode(email, User)
 *     res.status(200).json(result)
 *   } catch (error) {
 *     res.status(400).json({
 *       success: false,
 *       error: error.message
 *     })
 *   }
 * })
 */
const resendVerificationHandler = async (req, res) => {
  try {
    const { email } = req.body

    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Email is required'
      })
    }

    // Import User model (adjust path as needed)
    const User = require('./models/User') // Adjust path to your User model

    const result = await resendVerificationCode(email, User)

    res.status(200).json(result)
  } catch (error) {
    console.error('Resend verification error:', error)
    res.status(400).json({
      success: false,
      error: error.message || 'Failed to resend verification code'
    })
  }
}

// ============================================
// USER MODEL SCHEMA EXAMPLE
// ============================================

/**
 * Example User Schema (Mongoose)
 * 
 * Add these fields to your User model:
 * 
 * const userSchema = new mongoose.Schema({
 *   fullName: { type: String, required: true },
 *   email: { type: String, required: true, unique: true, lowercase: true },
 *   phoneNumber: {
 *     countryCode: { type: String, default: '+92' },
 *     number: { type: String, required: true }
 *   },
 *   password: { type: String, required: true },
 *   role: { type: String, enum: ['customer', 'seller', 'admin'], default: 'customer' },
 *   emailVerified: { type: Boolean, default: false },
 *   phoneVerified: { type: Boolean, default: false },
 *   isActive: { type: Boolean, default: false },
 *   
 *   // Email verification fields
 *   emailVerificationCode: { type: String },
 *   emailVerificationCodeExpiresAt: { type: Date },
 *   emailVerificationCodeCreatedAt: { type: Date },
 *   emailVerifiedAt: { type: Date },
 *   
 *   createdAt: { type: Date, default: Date.now },
 *   updatedAt: { type: Date, default: Date.now }
 * })
 */

// ============================================
// EXPORTS
// ============================================

module.exports = {
  // Functions
  generateVerificationCode,
  generateVerificationCodeWithExpiry,
  registerUserWithVerificationCode,
  verifyEmailWithCode,
  resendVerificationCode,
  
  // Route handlers
  registerHandler,
  verifyEmailHandler,
  resendVerificationHandler
}

// ============================================
// USAGE EXAMPLE
// ============================================

/**
 * Example: Using in Express routes
 * 
 * const express = require('express')
 * const router = express.Router()
 * const {
 *   registerHandler,
 *   verifyEmailHandler,
 *   resendVerificationHandler
 * } = require('./services/emailVerificationService')
 * 
 * // Registration route
 * router.post('/register', registerHandler)
 * 
 * // Email verification route
 * router.post('/verify-email', verifyEmailHandler)
 * 
 * // Resend verification code route
 * router.post('/resend-verification', resendVerificationHandler)
 * 
 * module.exports = router
 */

/**
 * Example: Registration Response
 * 
 * {
 *   "success": true,
 *   "message": "Account created successfully. Please verify your email.",
 *   "data": {
 *     "user": {
 *       "_id": "user_id",
 *       "email": "user@example.com",
 *       "fullName": "John Doe",
 *       "role": "customer"
 *     },
 *     "verificationCode": "123456",
 *     "expiresAt": "2024-02-10T10:10:00.000Z",
 *     "expiresInMinutes": 10
 *   }
 * }
 */

