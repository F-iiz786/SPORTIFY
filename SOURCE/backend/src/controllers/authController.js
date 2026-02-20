const jwt = require('jsonwebtoken')
const { validationResult } = require('express-validator')
const env = require('../config/env')
const User = require('../models/User')
const { ok, created, error } = require('../utils/response')
const signToken = (id) => jwt.sign({ id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn })

// Generate unique registration number for sellers
// Reuses freed registration numbers from deleted sellers
// This function is exported so it can be used by adminController
const generateRegistrationNumber = async () => {
  try {
    // Get all sellers with registration numbers (only active sellers)
    const sellersWithRegNumbers = await User.find({ 
      registrationNumber: { $exists: true, $ne: null },
      role: 'seller'
    })
    .select('registrationNumber')
    .lean()
    
    // Extract all used numbers into a Set for quick lookup
    const usedNumbers = new Set()
    let maxNumber = 0
    
    sellersWithRegNumbers.forEach(seller => {
      if (seller.registrationNumber) {
        const match = seller.registrationNumber.match(/SPORTIFY_SELLER-(\d+)/)
        if (match) {
          const num = parseInt(match[1], 10)
          usedNumbers.add(num)
          if (num > maxNumber) {
            maxNumber = num
          }
        }
      }
    })
    
    // Find the lowest available number (reuse freed numbers from deleted sellers)
    let nextNumber = 1
    while (nextNumber <= maxNumber && usedNumbers.has(nextNumber)) {
      nextNumber++
    }
    
    // If all numbers up to max are used, use max + 1
    if (nextNumber > maxNumber) {
      nextNumber = maxNumber + 1
    }
    
    console.log(`✅ Generated registration number: SPORTIFY_SELLER-${nextNumber} (reused freed number: ${nextNumber <= maxNumber})`)
    return `SPORTIFY_SELLER-${nextNumber}`
  } catch (err) {
    console.error('Error generating registration number:', err)
    // Fallback: use timestamp-based number
    return `SPORTIFY_SELLER-${Date.now()}`
  }
}

const register = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return error(res, 400, 'Validation failed', { details: errors.array() })
    const { fullName, email, phoneNumber, password, role } = req.body
    const exists = await User.findOne({ email })
    if (exists) return error(res, 409, 'Email already registered')
    
    // Don't assign registration number on creation - it will be assigned when seller is approved
    // Registration numbers are only assigned to approved sellers
    let registrationNumber = null
    // if (role === 'seller') {
    //   registrationNumber = await generateRegistrationNumber()
    // }
    
    // Create user (no email verification required)
    const user = await User.create({ 
      fullName, 
      email, 
      phoneNumber, 
      password, 
      role,
      registrationNumber // Will be null initially, assigned on approval
    })
    // Generate token for immediate login
    const token = signToken(String(user._id))
    created(res, { 
      user,
      token  // Include token so user can be logged in immediately
    })
  } catch (e) {
    console.error('Registration error:', e)
    error(res, 503, 'Service unavailable')
  }
}
const login = async (req, res) => {
  try {
    const { email, password } = req.body
    let user = await User.findOne({ $or: [{ email }, { username: email }] })
    if (!user) return error(res, 401, 'Invalid credentials')
    const okPass = await user.comparePassword(password)
    if (!okPass) return error(res, 401, 'Invalid credentials')
    
    // Don't assign registration number on login - only assign when seller is approved
    // Registration numbers are only for approved sellers
    // if (user.role === 'seller' && !user.registrationNumber) {
    //   try {
    //     user.registrationNumber = await generateRegistrationNumber()
    //     await user.save()
    //     console.log('✅ Assigned registration number to seller:', user.registrationNumber)
    //   } catch (err) {
    //     console.error('Failed to assign registration number to existing seller:', err)
    //     // Continue with login even if registration number assignment fails
    //   }
    // }
    
    // Refresh user to get latest data including registrationNumber
    user = await User.findById(user._id).lean()
    
    const token = signToken(String(user._id))
    const payload = { token }
    if (user.role === 'admin') payload.admin = user
    else if (user.role === 'seller') {
      payload.seller = user
      console.log('✅ Login response seller data:', { 
        id: user._id, 
        email: user.email, 
        registrationNumber: user.registrationNumber 
      })
    }
    else payload.user = user
    ok(res, payload)
  } catch (e) {
    console.error('Login error:', e)
    error(res, 503, 'Service unavailable')
  }
}
const verifyEmail = async (req, res) => {
  ok(res, { verified: true })
}
const resendVerification = async (req, res) => {
  ok(res, { sent: true })
}
const forgotPassword = async (req, res) => {
  ok(res, { sent: true })
}
const resetPassword = async (req, res) => {
  const { token, password } = req.body
  ok(res, { reset: true })
}
module.exports = { register, login, verifyEmail, resendVerification, forgotPassword, resetPassword, generateRegistrationNumber }
