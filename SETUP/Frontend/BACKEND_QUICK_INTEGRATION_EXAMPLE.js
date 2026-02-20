/**
 * Quick Integration Example
 * 
 * This is a simplified example showing how to add verification code
 * to your existing registration endpoint.
 * 
 * Copy and paste the relevant parts into your existing route file.
 */

// ============================================
// OPTION 1: Simple Inline Implementation
// ============================================

// In your registration route (e.g., routes/auth.js):

router.post('/register', async (req, res) => {
  try {
    const { fullName, email, phoneNumber, password, confirmPassword, role, termsAccepted } = req.body

    // ... your existing validation ...

    // Generate 6-digit verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date()
    expiresAt.setMinutes(expiresAt.getMinutes() + 10) // 10 minutes expiry

    // Create user with verification code
    const newUser = new User({
      fullName,
      email: email.toLowerCase(),
      phoneNumber,
      password: hashedPassword, // Use hashed password
      role: role || 'customer',
      emailVerified: false,
      isActive: false,
      // Store verification code
      emailVerificationCode: verificationCode,
      emailVerificationCodeExpiresAt: expiresAt,
      emailVerificationCodeCreatedAt: new Date()
    })

    await newUser.save()

    // Return response WITH verification code
    res.status(201).json({
      success: true,
      message: 'Account created successfully. Please verify your email.',
      data: {
        user: {
          _id: newUser._id,
          email: newUser.email,
          fullName: newUser.fullName,
          role: newUser.role
        },
        // ✅ Include verification code in response
        verificationCode: verificationCode,
        expiresAt: expiresAt,
        expiresInMinutes: 10
      }
    })
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message || 'Registration failed'
    })
  }
})

// ============================================
// OPTION 2: Using the Service File
// ============================================

const { registerUserWithVerificationCode } = require('./services/emailVerificationService')
const User = require('./models/User')

router.post('/register', async (req, res) => {
  try {
    const result = await registerUserWithVerificationCode(req.body, User)
    res.status(201).json(result) // Response includes verificationCode
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    })
  }
})

// ============================================
// EMAIL VERIFICATION ROUTE
// ============================================

router.post('/verify-email', async (req, res) => {
  try {
    const { email, otp } = req.body

    const user = await User.findOne({ email: email.toLowerCase() })

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      })
    }

    // Check if already verified
    if (user.emailVerified) {
      return res.status(200).json({
        success: true,
        message: 'Email is already verified'
      })
    }

    // Check if code exists and is valid
    if (!user.emailVerificationCode) {
      return res.status(400).json({
        success: false,
        error: 'Verification code not found. Please request a new code.'
      })
    }

    // Check if code is expired
    if (user.emailVerificationCodeExpiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        error: 'Verification code has expired. Please request a new code.'
      })
    }

    // Verify code
    if (user.emailVerificationCode !== otp) {
      return res.status(400).json({
        success: false,
        error: 'Invalid verification code'
      })
    }

    // Mark email as verified and activate account
    user.emailVerified = true
    user.isActive = true
    user.emailVerificationCode = null
    user.emailVerificationCodeExpiresAt = null
    user.emailVerificationCodeCreatedAt = null
    user.emailVerifiedAt = new Date()

    await user.save()

    res.status(200).json({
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
    })
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message || 'Email verification failed'
    })
  }
})

// ============================================
// RESEND VERIFICATION CODE ROUTE
// ============================================

router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body

    const user = await User.findOne({ email: email.toLowerCase() })

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      })
    }

    if (user.emailVerified) {
      return res.status(200).json({
        success: true,
        message: 'Email is already verified'
      })
    }

    // Generate new code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date()
    expiresAt.setMinutes(expiresAt.getMinutes() + 10)

    // Update user
    user.emailVerificationCode = verificationCode
    user.emailVerificationCodeExpiresAt = expiresAt
    user.emailVerificationCodeCreatedAt = new Date()

    await user.save()

    res.status(200).json({
      success: true,
      message: 'Verification code sent successfully',
      data: {
        user: {
          _id: user._id,
          email: user.email
        },
        // ✅ Include new verification code in response
        verificationCode: verificationCode,
        expiresAt: expiresAt,
        expiresInMinutes: 10
      }
    })
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message || 'Failed to resend verification code'
    })
  }
})

// ============================================
// USER MODEL FIELDS TO ADD
// ============================================

/**
 * Add these fields to your User model/schema:
 * 
 * emailVerificationCode: String
 * emailVerificationCodeExpiresAt: Date
 * emailVerificationCodeCreatedAt: Date
 * emailVerifiedAt: Date
 * emailVerified: Boolean (default: false)
 * isActive: Boolean (default: false) // User inactive until email verified
 */

