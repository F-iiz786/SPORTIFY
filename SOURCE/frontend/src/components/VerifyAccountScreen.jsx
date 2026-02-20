import { useState, useRef, useEffect } from 'react'
import api from '../services/api'

const VerifyAccountScreen = ({ email, verificationCode, onNavigateBack, onVerifyComplete }) => {
  const [codes, setCodes] = useState(['', '', '', '', '', ''])
  const [timeLeft, setTimeLeft] = useState(600) // 10 minutes
  const [resendTimeLeft, setResendTimeLeft] = useState(45)
  const [error, setError] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [showOTP, setShowOTP] = useState(true)
  const inputRefs = useRef([])
  
  // Note: OTP is displayed but NOT auto-filled - user must manually enter it

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const resendTimer = setInterval(() => {
      setResendTimeLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)

    return () => clearInterval(resendTimer)
  }, [])

  const handleCodeChange = (index, value) => {
    if (value.length > 1) return
    const newCodes = [...codes]
    newCodes[index] = value
    setCodes(newCodes)

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !codes[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleVerify = async () => {
    // Check if all codes are filled
    if (codes.some(code => !code)) {
      setError(true)
      return
    }

    const otp = codes.join('')
    
    // Validate OTP format (6 digits)
    if (otp.length !== 6 || !/^\d{6}$/.test(otp)) {
      setError(true)
      return
    }

    setIsVerifying(true)
    setError(false)

    try {
      // Call API to verify email with OTP
      const res = await api.verifyEmail(email, otp)
      
      // Log response data safely
      console.log('Verification response:', res)
      
      // Check if verification was successful
      const isSuccess = res?.success === true || res?.data?.success === true
      
      if (isSuccess) {
        console.log('✅ Email verified successfully')
        
        // Store user ID and token if available in response
        // This allows the user to proceed without logging in again
        // For sellers, we'll handle auth data in handleVerifyComplete to ensure proper flow
        const userRole = res?.data?.user?.role || res?.data?.user?.type
        
        if (res?.data?.user?._id || res?.data?.user?.userId) {
          const userId = res.data.user._id || res.data.user.userId
          localStorage.setItem('sportify_user_id', userId)
          console.log('✅ User ID stored in localStorage:', userId)
        }
        
        if (res?.data?.token) {
          localStorage.setItem('sportify_token', res.data.token)
          console.log('✅ Token stored in localStorage')
        }
        
        // Store user data if available
        // For sellers, this will be used after email verification completes
        if (res?.data?.user) {
          localStorage.setItem('sportify_user', JSON.stringify(res.data.user))
          if (userRole) {
            localStorage.setItem('sportify_userType', userRole)
          }
        }
        
        // Only navigate on successful verification
        if (onVerifyComplete) {
          onVerifyComplete()
        }
      } else {
        // Verification failed - show error
        setError(true)
        setIsVerifying(false)
        setCodes(['', '', '', '', '', ''])
        inputRefs.current[0]?.focus()
      }
    } catch (err) {
      // Enhanced error handling
      console.error('Verification error:', err.response?.data || err)
      
      // Verification failed
      setError(true)
      setIsVerifying(false)
      // Clear codes on error
      setCodes(['', '', '', '', '', ''])
      inputRefs.current[0]?.focus()
    }
  }

  const handleResendCode = async () => {
    if (resendTimeLeft > 0) return

    try {
      const res = await api.resendVerification(email)
      
      // Log response data safely
      console.log('Resend verification response:', res)
      if (res?.data) {
        console.log('Response data:', res.data)
        
        // Check fields safely with optional chaining
        if (res?.data?.message) {
          console.log('Response message:', res.data.message)
        }
      }
      
      setResendTimeLeft(45) // Reset resend timer
      setCodes(['', '', '', '', '', ''])
      setError(false)
      inputRefs.current[0]?.focus()
    } catch (err) {
      // Enhanced error handling
      console.error('Failed to resend code:', err.response?.data || err)
    }
  }

  // Removed auto-submit - user must manually click "Verify Account" button

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4 py-8">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-sportify-green text-3xl font-bold mb-6">SPORTIFY</h1>
          
          {/* Progress Indicator */}
          <div className="flex items-center mb-6">
            <span className="text-sm text-gray-600">Step 2 of 2</span>
            <div className="flex-1 mx-4 h-0.5 bg-gray-200 relative">
              <div className="absolute left-0 top-0 h-full w-full bg-sportify-green"></div>
            </div>
            <span className="text-sm font-medium text-gray-800">Verify your account</span>
          </div>
        </div>

        {/* Title */}
        <h2 className="text-3xl font-bold text-gray-800 mb-4">
          Verify Your Account
        </h2>

        {/* Instructions */}
        <p className="text-gray-600 mb-4">
          We've sent a verification code to {email}
        </p>

        {/* OTP Display Box - Show verification code from backend */}
        {verificationCode && (
          <div className="mb-6 p-4 bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-300 rounded-lg shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-green-700 bg-green-200 px-2 py-1 rounded">
                  YOUR VERIFICATION CODE
                </span>
              </div>
              <button
                onClick={() => setShowOTP(!showOTP)}
                className="text-gray-500 hover:text-gray-700"
                type="button"
                title={showOTP ? 'Hide code' : 'Show code'}
              >
                {showOTP ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex-1">
                {showOTP ? (
                  <div className="flex items-center gap-3">
                    <span className="text-3xl font-bold text-green-700 font-mono tracking-wider">
                      {verificationCode}
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(verificationCode)
                        // You could add a toast notification here
                      }}
                      className="text-gray-500 hover:text-gray-700"
                      type="button"
                      title="Copy to clipboard"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <div className="text-gray-500 text-sm">Click to reveal code</div>
                )}
              </div>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              This code expires in 10 minutes. Enter it in the fields below.
            </p>
          </div>
        )}

        {/* Verification Code Input */}
        <div className="mb-6">
          <div className="flex gap-3 justify-center">
            {codes.map((code, index) => (
              <input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={code}
                onChange={(e) => handleCodeChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="w-12 h-12 text-center text-xl font-bold border-2 border-gray-300 rounded-full focus:outline-none focus:border-sportify-green focus:ring-2 focus:ring-sportify-green/20"
              />
            ))}
          </div>
        </div>

        {/* Timer */}
        {verificationCode && (
          <div className="text-center text-gray-600 mb-4">
            Code expires in: <span className="font-semibold">{formatTime(timeLeft)}</span>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="flex items-center gap-2 text-red-600 mb-6">
            <svg
              className="w-5 h-5"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <span className="text-sm">
              Invalid verification code. Please try again.
            </span>
          </div>
        )}

        {/* Verify Button */}
        <button
          type="button"
          onClick={handleVerify}
          disabled={isVerifying || codes.some(code => !code)}
          className="w-full bg-sportify-green text-white py-3 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-sportify-green focus:ring-offset-2 mb-4 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isVerifying ? 'Verifying...' : 'Verify Account'}
        </button>

        {/* Resend Code */}
        <div className="text-center mb-6">
          {resendTimeLeft > 0 ? (
            <span className="text-sm text-gray-600">
              Resend code in {formatTime(resendTimeLeft)}
            </span>
          ) : (
            <button
              type="button"
              onClick={handleResendCode}
              className="text-sm text-sportify-green hover:underline font-medium"
            >
              Resend code
            </button>
          )}
        </div>

        {/* Back Link */}
        <button
          type="button"
          onClick={onNavigateBack}
          className="text-sm text-gray-600 hover:text-gray-800 flex items-center gap-1"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Back to Sign up
        </button>
      </div>
    </div>
  )
}

export default VerifyAccountScreen
