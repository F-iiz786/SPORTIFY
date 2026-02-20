# Backend Email Verification Integration Guide

## Overview

This guide explains how to integrate email verification code generation into your backend registration endpoint.

## Quick Integration Steps

### Step 1: Copy the Service File

Copy `BACKEND_EMAIL_VERIFICATION_SERVICE.js` to your backend project:
```
backend/
  services/
    emailVerificationService.js  (copy the service file here)
```

### Step 2: Update Your User Model

Add these fields to your User schema/model:

```javascript
// Mongoose Example
const userSchema = new mongoose.Schema({
  // ... existing fields ...
  
  // Email verification fields
  emailVerificationCode: { type: String },
  emailVerificationCodeExpiresAt: { type: Date },
  emailVerificationCodeCreatedAt: { type: Date },
  emailVerifiedAt: { type: Date },
  emailVerified: { type: Boolean, default: false },
  isActive: { type: Boolean, default: false }, // User inactive until email verified
})
```

### Step 3: Update Registration Route

**File:** `routes/auth.js` or `controllers/authController.js`

```javascript
const { registerUserWithVerificationCode } = require('../services/emailVerificationService')
const User = require('../models/User')

// POST /api/auth/register
router.post('/register', async (req, res) => {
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

    // Register user with verification code
    const result = await registerUserWithVerificationCode({
      fullName,
      email,
      phoneNumber,
      password,
      role: role || 'customer'
    }, User)

    // Response includes verification code
    res.status(201).json(result)
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message || 'Registration failed'
    })
  }
})
```

### Step 4: Update Email Verification Route

```javascript
const { verifyEmailWithCode } = require('../services/emailVerificationService')

// POST /api/auth/verify-email
router.post('/verify-email', async (req, res) => {
  try {
    const { email, otp } = req.body

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        error: 'Email and verification code are required'
      })
    }

    const result = await verifyEmailWithCode(email, otp, User)

    res.status(200).json(result)
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message || 'Email verification failed'
    })
  }
})
```

### Step 5: Update Resend Verification Route

```javascript
const { resendVerificationCode } = require('../services/emailVerificationService')

// POST /api/auth/resend-verification
router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body

    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Email is required'
      })
    }

    const result = await resendVerificationCode(email, User)

    res.status(200).json(result)
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message || 'Failed to resend verification code'
    })
  }
})
```

## Response Format

### Registration Response (Success)

```json
{
  "success": true,
  "message": "Account created successfully. Please verify your email.",
  "data": {
    "user": {
      "_id": "user_id",
      "email": "user@example.com",
      "fullName": "John Doe",
      "role": "customer"
    },
    "verificationCode": "123456",
    "expiresAt": "2024-02-10T10:10:00.000Z",
    "expiresInMinutes": 10
  }
}
```

### Email Verification Response (Success)

```json
{
  "success": true,
  "message": "Email verified successfully",
  "data": {
    "user": {
      "_id": "user_id",
      "email": "user@example.com",
      "emailVerified": true,
      "isActive": true
    }
  }
}
```

### Resend Verification Code Response (Success)

```json
{
  "success": true,
  "message": "Verification code sent successfully",
  "data": {
    "user": {
      "_id": "user_id",
      "email": "user@example.com"
    },
    "verificationCode": "654321",
    "expiresAt": "2024-02-10T10:20:00.000Z",
    "expiresInMinutes": 10
  }
}
```

## Frontend Usage

The frontend can now access the verification code from the registration response:

```javascript
// In SignUpScreen.jsx or registration component
const response = await api.register(userData)

if (response.success) {
  const verificationCode = response.data.verificationCode
  console.log('Verification code:', verificationCode)
  
  // Store code temporarily (optional - user will enter it manually)
  // Or auto-fill in verification screen
}
```

## Security Considerations

1. **Code Expiration**: Codes expire after 10 minutes (configurable)
2. **One-Time Use**: Code is cleared after successful verification
3. **Rate Limiting**: Consider adding rate limiting to prevent abuse
4. **Email Sending**: In production, send code via email (not in response)
5. **Password Hashing**: Always hash passwords before storing

## Production Recommendations

1. **Send Code via Email**: Don't include code in API response in production
2. **Use Email Service**: Integrate with SendGrid, AWS SES, or similar
3. **Rate Limiting**: Limit verification attempts (e.g., 5 attempts per hour)
4. **Logging**: Log verification attempts for security monitoring
5. **Code Complexity**: Consider using longer codes (8 digits) for better security

## Testing

Test the endpoints:

```bash
# Register user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "John Doe",
    "email": "john@example.com",
    "phoneNumber": {
      "countryCode": "+92",
      "number": "3001234567"
    },
    "password": "Password123!",
    "confirmPassword": "Password123!",
    "role": "customer",
    "termsAccepted": true
  }'

# Verify email
curl -X POST http://localhost:3000/api/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "otp": "123456"
  }'

# Resend code
curl -X POST http://localhost:3000/api/auth/resend-verification \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com"
  }'
```

## Notes

- The verification code is included in the response for development/testing
- In production, send the code via email instead
- Codes expire after 10 minutes (configurable)
- User account is inactive (`isActive: false`) until email is verified
- After verification, `isActive` is set to `true` and `emailVerified` is set to `true`

## Local Setup Notes

- Backend base URL: `http://localhost:3000`
- Frontend config: set `VITE_API_BASE_URL=http://localhost:3000` in `frontend-sportify-frontend-sportify/.env`
- Swagger UI: `http://localhost:3000/api-docs`
- CORS: allowlist `http://localhost:5173` using `CORS_ORIGIN` in backend `.env`
- Email delivery: keep OTP in API response for local testing; do not integrate remote email services
- Seeded accounts available:
  - Admin: `admin@sportify.local` / `Admin123!`
  - Seller: `seller@sportify.local` / `Seller123!`
  - Customer: `customer@sportify.local` / `Customer123!`
- Use only localhost for all API calls; remove any remote deployment URLs
