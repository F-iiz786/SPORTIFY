import { 
  FaTimesCircle, 
  FaExclamationCircle, 
  FaCheckCircle, 
  FaEnvelope, 
  FaCreditCard, 
  FaUser, 
  FaArrowLeft, 
  FaQuestionCircle,
  FaSpinner
} from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'

const SellerVerificationFailed = ({ 
  onResubmit, 
  onViewHelp, 
  onLogoClick,
  rejectionReason = 'Your seller verification application did not meet our requirements. Please review the feedback and resubmit your application.'
}) => {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div 
              onClick={onLogoClick}
              className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity duration-200"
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
            <div className="flex gap-6">
              <a href="#" className="text-sm text-gray-900 hover:opacity-80 transition-colors flex items-center gap-1" style={{ color: 'rgb(34, 197, 94)' }}>
                <FaQuestionCircle className="w-4 h-4" />
                Help Center
              </a>
              <a href="#" className="text-sm text-gray-900 hover:opacity-80 transition-colors flex items-center gap-1" style={{ color: 'rgb(34, 197, 94)' }}>
                <FaEnvelope className="w-4 h-4" />
                Contact Support
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-12">
        {/* Rejection Banner */}
        <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-8 mb-8 shadow-md">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 shadow-md">
              <FaTimesCircle className="w-8 h-8 text-red-500" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-red-600 mb-3">Seller Verification Failed</h1>
              <p className="text-gray-700 mb-2 text-lg">
                We're sorry, but your seller verification application has been rejected by our admin team.
              </p>
              <p className="text-sm text-gray-600 flex items-center gap-2">
                <FaExclamationCircle className="w-4 h-4" />
                Last updated: {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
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
            <span className="text-xs text-gray-600 text-center font-medium">Account Registration</span>
          </div>
          <div className="flex flex-col items-center bg-white rounded-lg p-4 border-2 border-red-200 shadow-sm">
            <FaTimesCircle className="w-8 h-8 text-red-500 mb-2" />
            <span className="text-xs text-gray-600 text-center font-medium">Seller Verification</span>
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
                  <p className="text-xs text-gray-500">Status: Verified</p>
                </div>
              </div>
              <span className="text-sm font-medium" style={{ color: 'rgb(34, 197, 94)' }}>Completed</span>
            </div>
          </div>

          {/* Account Registration Card */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <FaUser className="w-6 h-6 mt-1" style={{ color: 'rgb(34, 197, 94)' }} />
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Account Registration</h3>
                  <p className="text-sm text-gray-600 mb-2">Account created successfully.</p>
                  <p className="text-xs text-gray-500">Status: Completed</p>
                </div>
              </div>
              <span className="text-sm font-medium" style={{ color: 'rgb(34, 197, 94)' }}>Completed</span>
            </div>
          </div>

          {/* Seller Verification Card */}
          <div className="bg-white border-2 border-red-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <FaTimesCircle className="w-6 h-6 text-red-500 mt-1" />
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Seller Verification</h3>
                  <p className="text-sm text-gray-600 mb-2">Verification documents submitted.</p>
                  <p className="text-xs text-gray-500">Status: Rejected</p>
                </div>
              </div>
              <span className="text-sm font-medium text-red-600">Rejected</span>
            </div>
          </div>

          {/* Admin Review Card */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <FaExclamationCircle className="w-6 h-6 text-orange-500 mt-1" />
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Admin Review</h3>
                  <p className="text-sm text-gray-600 mb-2">Final verification review.</p>
                  <p className="text-xs text-gray-500">Status: Rejected</p>
                </div>
              </div>
              <span className="text-sm font-medium text-red-600">Rejected</span>
            </div>
          </div>
        </div>

        {/* Admin Feedback Section */}
        <div className="bg-white border-2 border-red-200 rounded-lg p-6 mb-8 shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FaTimesCircle className="w-5 h-5 text-red-500" />
            Admin Feedback
          </h3>
          <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4">
            <p className="text-sm text-gray-700 leading-relaxed">
              {rejectionReason}
            </p>
          </div>
        </div>

        {/* What Happens Next Section */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">What Happens Next?</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-semibold text-gray-600">1</span>
              </div>
              <p className="text-sm text-gray-700">
                Review the admin feedback above to understand why your verification was rejected.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-semibold text-gray-600">2</span>
              </div>
              <p className="text-sm text-gray-700">
                Update your verification documents and information based on the feedback.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-semibold text-gray-600">3</span>
              </div>
              <p className="text-sm text-gray-700">
                Resubmit your verification application for review.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <button
            onClick={onResubmit}
            className="flex-1 px-6 py-3 text-white rounded-lg font-medium transition-opacity shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
          >
            <FaFileAlt className="w-5 h-5" />
            Resubmit Verification
          </button>
          <button
            onClick={onViewHelp}
            className="flex-1 px-6 py-3 border-2 rounded-lg font-medium hover:bg-opacity-10 transition-colors flex items-center justify-center gap-2"
            style={{ 
              borderColor: 'rgb(34, 197, 94)',
              color: 'rgb(34, 197, 94)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent'
            }}
          >
            <FaQuestionCircle className="w-5 h-5" />
            View Help Center
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h4 className="font-semibold text-gray-900 mb-3 text-sm">Legal Information</h4>
              <p className="text-sm text-gray-600">
                Sportify Verification Service Terms and Conditions. All rights reserved.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-3 text-sm">Quick Links</h4>
              <ul className="space-y-2">
                <li>
                  <a href="#" className="text-sm text-gray-600 hover:text-sportify-green transition-colors">Privacy Policy</a>
                </li>
                <li>
                  <a href="#" className="text-sm text-gray-600 hover:text-sportify-green transition-colors">Terms of Service</a>
                </li>
                <li>
                  <a href="#" className="text-sm text-gray-600 hover:text-sportify-green transition-colors">Verification Guidelines</a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-3 text-sm">Support</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>Email: support@sportify.com</li>
                <li>Phone: 1-800-SPORTIFY</li>
                <li>Hours: 24/7 Support</li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default SellerVerificationFailed

