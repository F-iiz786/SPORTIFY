import { 
  FaArrowLeft, 
  FaQuestionCircle, 
  FaTimes, 
  FaCheckCircle, 
  FaEnvelope, 
  FaCreditCard, 
  FaExclamationCircle, 
  FaUser, 
  FaTimesCircle,
  FaFileAlt,
  FaSpinner
} from 'react-icons/fa'
import { useEffect, useState } from 'react'
import apiService from '../services/api'
import appLogo from '../../assets/app-logo.png'

const VerificationRejected = ({ onBack }) => {
  const [lastUpdated, setLastUpdated] = useState('')
  const [status, setStatus] = useState('rejected')
  useEffect(() => {
      const load = async () => {
      try {
        const [statusRes, profileRes] = await Promise.all([
          apiService.getAIVerificationStatus(),
          apiService.getSellerProfile()
        ])
        const s = statusRes?.verificationStatus || statusRes?.status || 'rejected'
        setStatus(s)
        const updated = profileRes?.data?.user?.updatedAt || profileRes?.updatedAt
        if (updated) {
          const d = new Date(updated)
          setLastUpdated(`${d.toLocaleDateString()} ${d.toLocaleTimeString()}`)
        } else {
          const d = new Date()
          setLastUpdated(`${d.toLocaleDateString()} ${d.toLocaleTimeString()}`)
        }
      } catch {
        const d = new Date()
        setLastUpdated(`${d.toLocaleDateString()} ${d.toLocaleTimeString()}`)
      }
    }
    load()
  }, [])
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <FaArrowLeft className="w-5 h-5" />
                <span className="font-medium">Seller Verification</span>
              </button>
              <div 
                onClick={onBack}
                className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity duration-200 ml-4"
                style={{ height: '40px', overflow: 'visible' }}
              >
                <img 
                  src={appLogo} 
                  alt="SPORTIFY Logo" 
                  className="object-contain"
                  style={{ 
                    height: '35px',
                    maxHeight: '35px',
                    maxWidth: '120px',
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
                      fallback.className = 'logo-fallback text-xl font-bold'
                      fallback.style.color = 'rgb(34, 197, 94)'
                      fallback.textContent = 'SPORTIFY'
                      parent.appendChild(fallback)
                    }
                  }}
                />
              </div>
            </div>
            <button className="text-gray-600 hover:text-gray-900 transition-colors p-2 rounded-full hover:bg-gray-100" aria-label="Help">
              <FaQuestionCircle className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Rejection Banner */}
        <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-6 mb-8 shadow-md">
          <div className="flex items-start gap-4">
            <FaTimesCircle className="w-8 h-8 text-red-500 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-red-600 mb-2">Verification Rejected</h2>
              <p className="text-gray-700 mb-2">
                Your seller verification has been rejected. Please review the feedback below and resubmit your application.
              </p>
              <p className="text-sm text-gray-600 flex items-center gap-2">
                <FaExclamationCircle className="w-4 h-4" />
                Last updated: {lastUpdated || 'Loading...'}
              </p>
            </div>
          </div>
        </div>

        {/* Verification Steps Overview */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="flex flex-col items-center bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
            <FaCheckCircle className="w-8 h-8 mb-2" style={{ color: 'rgb(34, 197, 94)' }} />
            <span className="text-xs text-gray-600 text-center font-medium">Email Verification</span>
          </div>
          <div className="flex flex-col items-center bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
            <FaCheckCircle className="w-8 h-8 mb-2" style={{ color: 'rgb(34, 197, 94)' }} />
            <span className="text-xs text-gray-600 text-center font-medium">ID Verification</span>
          </div>
          <div className="flex flex-col items-center bg-white rounded-lg p-4 border-2 border-red-200 shadow-sm">
            <FaTimesCircle className="w-8 h-8 text-red-500 mb-2" />
            <span className="text-xs text-gray-600 text-center font-medium">Product Approval</span>
          </div>
          <div className="flex flex-col items-center bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
            <FaExclamationCircle className="w-8 h-8 text-orange-500 mb-2" />
            <span className="text-xs text-gray-600 text-center font-medium">Admin Review</span>
          </div>
        </div>

        {/* Verification Steps Cards */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          {/* Email Verification Card */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <FaEnvelope className="w-6 h-6 mt-1" style={{ color: 'rgb(34, 197, 94)' }} />
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Email Verification</h3>
                  <p className="text-sm text-gray-600 mb-2">Email address confirmed.</p>
                  <p className="text-xs text-gray-500">Last updated: Jan 15, 2024</p>
                </div>
              </div>
              <span className="text-sm font-medium" style={{ color: 'rgb(34, 197, 94)' }}>Completed</span>
            </div>
          </div>

          {/* ID Verification Card */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <FaCreditCard className="w-6 h-6 mt-1" style={{ color: 'rgb(34, 197, 94)' }} />
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">ID Verification</h3>
                  <p className="text-sm text-gray-600 mb-2">Identity documents verified.</p>
                  <p className="text-xs text-gray-500">Last updated: Jan 16, 2024</p>
                </div>
              </div>
              <span className="text-sm font-medium" style={{ color: 'rgb(34, 197, 94)' }}>Completed</span>
            </div>
          </div>

          {/* Product Approval Card */}
          <div className="bg-white border-2 border-red-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <FaTimesCircle className="w-6 h-6 text-red-500 mt-1" />
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Product Approval</h3>
                  <p className="text-sm text-gray-600 mb-2">Product listing requirements.</p>
                  <p className="text-xs text-gray-500">Last updated: Jan 17, 2024</p>
                </div>
              </div>
              <span className="text-sm font-medium text-red-600">Rejected</span>
            </div>
          </div>

          {/* Admin Review Card */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <FaUser className="w-6 h-6 text-gray-400 mt-1" />
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Admin Review</h3>
                  <p className="text-sm text-gray-600 mb-2">Final verification review.</p>
                  <p className="text-xs text-gray-500">Last updated: Pending</p>
                </div>
              </div>
              <span className="text-sm font-medium text-orange-500">Pending</span>
            </div>
          </div>
        </div>

        {/* Admin Feedback Section */}
        <div className="bg-white border-2 border-red-200 rounded-lg p-6 mb-8 shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FaTimesCircle className="w-5 h-5 text-red-500" />
            Admin Feedback
          </h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3 bg-red-50 rounded-lg p-3">
              <FaTimesCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-gray-700">
                Product photos do not meet quality requirements. Please ensure clear, well-lit images.
              </p>
            </div>
            <div className="flex items-start gap-3 bg-red-50 rounded-lg p-3">
              <FaTimesCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-gray-700">
                Missing required product details. Please fill in all mandatory fields.
              </p>
            </div>
            <div className="flex items-start gap-3 bg-red-50 rounded-lg p-3">
              <FaTimesCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-gray-700">
                Price not competitive with similar products. Please adjust pricing.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <button className="flex-1 px-6 py-3 text-white rounded-lg font-medium transition-opacity shadow-md hover:shadow-lg flex items-center justify-center gap-2" style={{ backgroundColor: 'rgb(34, 197, 94)' }} onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'} onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}>
            <FaFileAlt className="w-5 h-5" />
            Resubmit Application
          </button>
          <button className="flex-1 px-6 py-3 border-2 rounded-lg font-medium hover:bg-opacity-10 transition-colors flex items-center justify-center gap-2" style={{ borderColor: 'rgb(34, 197, 94)', color: 'rgb(34, 197, 94)' }} onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)' }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent' }}>
            <FaQuestionCircle className="w-5 h-5" />
            View Help Center
          </button>
        </div>
      </main>
    </div>
  )
}

export default VerificationRejected
