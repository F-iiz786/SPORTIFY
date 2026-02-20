import { useState } from 'react'
import { 
  FaEnvelope, 
  FaArrowLeft,
  FaCheckCircle,
  FaExclamationCircle,
  FaSpinner
} from 'react-icons/fa'
import apiService from '../services/api'
import appLogo from '../../assets/app-logo.png'

const ForgotPasswordScreen = ({ onNavigateBack }) => {
  const [email, setEmail] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const handleSend = async () => {
    setError('')
    setMessage('')
    if (!email) {
      setError('Please enter your email')
      return
    }
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address')
      return
    }
    
    setIsSending(true)
    try {
      const res = await apiService.forgotPassword(email)
      if (res?.success) {
        setMessage('Reset instructions sent to your email. Please check your inbox.')
      } else {
        setError(res?.error || 'Failed to send reset instructions')
      }
    } catch (e) {
      const msg = e.response?.data?.error || e.response?.data?.message || e.message || 'Failed to send reset instructions'
      setError(msg)
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
      <div className="bg-white rounded-lg shadow-xl border border-gray-200 w-full max-w-md p-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div 
            className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity duration-200"
            onClick={onNavigateBack}
            style={{ height: '50px', overflow: 'visible' }}
          >
            <img 
              src={appLogo} 
              alt="SPORTIFY Logo" 
              className="object-contain"
              style={{ 
                height: '45px',
                maxHeight: '45px',
                maxWidth: '150px',
                width: 'auto',
                display: 'block',
                background: 'transparent',
                filter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)',
                WebkitFilter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)'
              }}
              onError={(e) => {
                e.target.style.display = 'none'
                const parent = e.target.parentElement
                if (!parent.querySelector('.logo-fallback')) {
                  const fallback = document.createElement('h1')
                  fallback.className = 'logo-fallback text-2xl font-bold'
                  fallback.style.color = 'rgb(34, 197, 94)'
                  fallback.textContent = 'SPORTIFY'
                  parent.appendChild(fallback)
                }
              }}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (window.history.length > 1) {
                window.history.back()
              } else if (onNavigateBack) {
                onNavigateBack()
              }
            }}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            <FaArrowLeft className="w-4 h-4" />
            <span className="text-sm">Back</span>
          </button>
        </div>

        {/* Title */}
        <h2 className="text-3xl font-bold text-gray-800 mb-4">
          Forgot Your Password?
        </h2>

        {/* Instructions */}
        <p className="text-gray-600 mb-8">
          Enter your email and we'll send you a link to reset your password.
        </p>

        {/* Email Input */}
        <div className="mb-6">
          <label
            htmlFor="email"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Email Address
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaEnvelope className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="email"
              id="email"
              name="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError('')
                setMessage('')
              }}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleSend()
                }
              }}
              placeholder="Enter your registered email"
              className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:outline-none transition-colors ${
                error ? 'border-red-500' : 'border-gray-300'
              }`}
              style={{
                '--tw-ring-color': error ? '#ef4444' : 'rgb(34, 197, 94)',
              }}
              onFocus={(e) => {
                e.currentTarget.style.boxShadow = `0 0 0 2px ${error ? 'rgba(239, 68, 68, 0.5)' : 'rgba(34, 197, 94, 0.5)'}`
                e.currentTarget.style.borderColor = error ? '#ef4444' : 'rgb(34, 197, 94)'
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = ''
                if (!error) e.currentTarget.style.borderColor = ''
              }}
            />
          </div>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg flex items-start gap-3">
            <FaExclamationCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-800 mb-1">Error</p>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        )}
        {message && (
          <div className="mb-4 p-4 bg-green-50 border-l-4 border-green-500 rounded-lg flex items-start gap-3">
            <FaCheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-green-800 mb-1">Success</p>
              <p className="text-sm text-green-700">{message}</p>
            </div>
          </div>
        )}
        
        <button
          type="button"
          onClick={handleSend}
          disabled={isSending || !email}
          className={`w-full text-white py-3 px-4 rounded-lg font-medium transition-opacity focus:outline-none mb-6 shadow-md hover:shadow-lg flex items-center justify-center gap-2 ${
            isSending || !email ? 'opacity-50 cursor-not-allowed' : ''
          }`}
          style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          onMouseEnter={(e) => {
            if (!isSending && email) e.currentTarget.style.opacity = '0.9'
          }}
          onMouseLeave={(e) => {
            if (!isSending && email) e.currentTarget.style.opacity = '1'
          }}
        >
          {isSending ? (
            <>
              <FaSpinner className="w-5 h-5 animate-spin" />
              Sending...
            </>
          ) : (
            <>
              <FaEnvelope className="w-5 h-5" />
              Send Reset Instructions
            </>
          )}
        </button>

        {/* Back Link */}
        <button
          type="button"
          onClick={() => {
            if (window.history.length > 1) {
              window.history.back()
            } else if (onNavigateBack) {
              onNavigateBack()
            }
          }}
          className="text-sm text-gray-600 hover:text-gray-800 transition-colors flex items-center gap-2 mx-auto"
        >
          <FaArrowLeft className="w-3 h-3" />
          Back to Login
        </button>
      </div>
    </div>
  )
}

export default ForgotPasswordScreen
