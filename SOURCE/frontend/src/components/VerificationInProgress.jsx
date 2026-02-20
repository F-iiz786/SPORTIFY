import { Shield, CheckCircle2, AlertTriangle, HelpCircle, FileCheck, Loader2 } from 'lucide-react'
import { ShoppingBag } from 'lucide-react'
import { useEffect, useState } from 'react'
import api from '../services/api'

const VerificationInProgress = ({ onLogoClick, onComplete }) => {
  const [progress, setProgress] = useState(50) // Start at 50% - submitted, waiting for admin
  const [verificationStatus, setVerificationStatus] = useState('pending')
  const [verificationSteps, setVerificationSteps] = useState([
    {
      name: 'Brand Authenticity',
      description: 'AI has verified product authenticity against our brand database',
      status: 'completed'
    },
    {
      name: 'Material Validation',
      description: 'Product descriptions and materials validated successfully',
      status: 'completed'
    },
    {
      name: 'Legal Compliance',
      description: 'Cross-checking business credentials with government databases',
      status: 'completed'
    }
  ])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [aiStarted, setAiStarted] = useState(true)
  
  // Check verification status from backend
  useEffect(() => {
    const checkStatus = async () => {
      setIsLoading(true)
      try {
        const res = await api.getAIVerificationStatus()
        const status = res?.data?.verificationStatus || 'pending'
        const progressValue = res?.data?.progress || 50
        
        setVerificationStatus(status)
        setProgress(progressValue)
        setIsLoading(false)
        
        // Update localStorage with actual status from backend
        localStorage.setItem('sportify_sellerVerificationStatus', status)
        localStorage.setItem('sportify_hasSubmittedVerification', 'true')
        
        // Only mark as verified if status is actually approved
        if (status === 'approved') {
          localStorage.setItem('sportify_sellerVerified', 'true')
          // Only call onComplete if actually approved by admin
          if (onComplete) {
            onComplete('approved')
          }
        } else {
          // If pending or under-review, keep checking status periodically
          localStorage.setItem('sportify_sellerVerified', 'false')
        }
      } catch (err) {
        console.error('Error checking verification status:', err)
        setError('Failed to check verification status. Please refresh the page.')
        setIsLoading(false)
        // Default to pending if error
        setVerificationStatus('pending')
        setProgress(50)
      }
    }
    
    // Check immediately
    checkStatus()
    
    // Poll for status updates every 10 seconds if still pending
    const interval = setInterval(() => {
      checkStatus()
    }, 10000)
    
    return () => {
      clearInterval(interval)
    }
  }, [onComplete])
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="max-w-7xl mx-auto px-6 py-6">
        <div className="flex justify-between items-center">
          <button 
            onClick={onLogoClick}
            className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
          >
            <h1 className="text-sportify-green text-3xl font-bold">SPORTIFY</h1>
          </button>
          <div className="flex gap-6">
            <a href="#" className="text-sm text-gray-900 hover:text-sportify-green transition-colors">Help Center</a>
            <a href="#" className="text-sm text-gray-900 hover:text-sportify-green transition-colors">Contact Support</a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-12">
        {/* Title and Subtitle */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-3">Verification in Progress</h1>
          <p className="text-gray-600 text-lg">Our AI system is analyzing your submission</p>
        </div>

        {/* Circular Progress Indicator */}
        <div className="flex flex-col items-center mb-12">
          <div className="relative w-48 h-48 mb-6">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 192 192">
              <circle
                cx="96"
                cy="96"
                r="88"
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="8"
              />
              <circle
                cx="96"
                cy="96"
                r="88"
                fill="none"
                stroke="#22c55e"
                strokeWidth="8"
                strokeDasharray={`${2 * Math.PI * 88 * (progress / 100)} ${2 * Math.PI * 88}`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <Shield className="w-12 h-12 mb-2" style={{ color: '#22c55e' }} />
              <div className="text-3xl font-bold text-gray-900">{progress}%</div>
            </div>
          </div>
          <p className="text-gray-600">Verification in Progress</p>
        </div>

        {/* Verification Steps */}
        <div className="space-y-4 mb-8">
          {isLoading && verificationSteps.length === 0 ? (
            <div className="text-center py-8">
              <Loader2 className="w-8 h-8 text-sportify-green animate-spin mx-auto mb-4" />
              <p className="text-gray-600">Loading verification status...</p>
            </div>
          ) : (
            verificationSteps.map((step, index) => {
              const isCompleted = step.status === 'completed'
              const isInProgress = step.status === 'in-progress' || step.status === 'in_progress'
              const isPending = step.status === 'pending'
              
              // Determine icon and colors based on status
              // Use green (#22c55e) for completed, green for in-progress, gray for pending
              const Icon = isCompleted ? CheckCircle2 : FileCheck
              const iconColor = isCompleted ? '#22c55e' : (isInProgress ? '#22c55e' : '#9ca3af')
              const statusText = isCompleted ? 'Completed' : (isInProgress ? 'In Progress' : 'Pending')
              const statusColor = isCompleted ? '#22c55e' : (isInProgress ? '#22c55e' : '#9ca3af')
              // Progress bar: 100% for completed, current progress for in-progress, 0 for pending
              const progressWidth = isCompleted ? 100 : (isInProgress ? Math.min(progress, 100) : 0)
              
              return (
                <div key={index} className="border border-gray-200 rounded-lg p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-start gap-3">
                      <Icon className="w-6 h-6 mt-0.5 flex-shrink-0" style={{ color: iconColor }} />
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-1">{step.name}</h3>
                        <p className="text-sm text-gray-600">{step.description}</p>
                      </div>
                    </div>
                    <span 
                      className="text-sm font-medium whitespace-nowrap ml-4"
                      style={{ color: statusColor }}
                    >
                      {statusText}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-500"
                      style={{ 
                        width: `${progressWidth}%`,
                        backgroundColor: isCompleted ? '#22c55e' : (isInProgress ? '#22c55e' : '#9ca3af')
                      }}
                    ></div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <p className="text-sm text-red-600">{error}</p>
            </div>
          </div>
        )}

        {/* Approval Complete Section - Only show if actually approved */}
        {verificationStatus === 'approved' && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-5 mb-8">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              <h3 className="font-semibold text-green-800">Verification Approved!</h3>
            </div>
            <p className="text-sm ml-8 text-green-700">
              Your seller account has been verified and approved. Redirecting to dashboard...
            </p>
          </div>
        )}
        
        {/* Pending Review Section */}
        {(verificationStatus === 'pending' || verificationStatus === 'under-review') && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 mb-8">
            <div className="flex items-center gap-3 mb-2">
              <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
              <h3 className="font-semibold text-blue-800">Waiting for Admin Review</h3>
            </div>
            <p className="text-sm ml-8 text-blue-700">
              Your verification has been submitted and is currently under review by our admin team. 
              You will be notified once the review is complete. This typically takes 2-3 business days.
            </p>
          </div>
        )}

        {/* What's Next Section */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">What's Next?</h2>
          {verificationStatus === 'approved' ? (
            <p className="text-gray-700">
              Your verification is complete! You'll receive an email confirmation and can now access your seller dashboard.
            </p>
          ) : (
            <p className="text-gray-700">
              Your verification is pending admin review. Once approved, you'll receive an email confirmation and your dashboard will be updated automatically. This typically takes 2-3 business days.
            </p>
          )}
        </div>

        {/* Assistance Section */}
        <div className="mb-12 text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Need assistance?</h3>
          <div className="flex gap-4 justify-center flex-wrap">
            <button 
              className="px-6 py-3 bg-sportify-green text-white rounded-lg font-medium hover:bg-sportify-green-dark transition-colors"
              onClick={() => window.open('mailto:support@sportify.com', '_blank')}
            >
              Contact Support Team
            </button>
            <button 
              className="px-6 py-3 border border-gray-300 rounded-lg text-gray-900 font-medium hover:bg-gray-50 transition-colors bg-white"
              onClick={() => window.open('#', '_blank')}
            >
              View Verification FAQ
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Legal Information */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-3 text-sm">Legal Information</h4>
              <p className="text-sm text-gray-600">
                Sportify Verification Service Terms and Conditions. All rights reserved.
              </p>
            </div>

            {/* Quick Links */}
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

            {/* Support */}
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

export default VerificationInProgress

