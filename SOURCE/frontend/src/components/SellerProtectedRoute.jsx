import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import SellerVerification from './SellerVerification'
import VerificationInProgress from './VerificationInProgress'
import SellerVerificationFailed from './SellerVerificationFailed'
import SellerApprovalSuccess from './SellerApprovalSuccess'
import SellerRejectionModal from './SellerRejectionModal'
import SellerApp from '../SellerApp'
import api from '../services/api'

/**
 * Protected route wrapper for seller routes
 * Checks if seller is verified before allowing access to SellerApp
 */
function SellerProtectedRoute() {
  const { user, logout } = useAuth()
  const [verificationStatus, setVerificationStatus] = useState(null)
  const [isChecking, setIsChecking] = useState(true)
  const [currentScreen, setCurrentScreen] = useState('verification') // 'verification', 'progress', 'approval-success', or 'app'
  const [showApprovalSuccess, setShowApprovalSuccess] = useState(false)
  const [showRejectionModal, setShowRejectionModal] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const goBack = () => {
    if (window.history.length > 1) {
      window.history.back()
    } else {
      logout()
      window.location.href = '/'
    }
  }

  const checkVerification = async () => {
    try {
      setIsChecking(true)
      const res = await api.getAIVerificationStatus()
      const status = res?.data?.verificationStatus || null
      const hasSubmitted = res?.data?.hasSubmittedVerification || false
      
      // Store hasSubmitted for use in render
      if (hasSubmitted) {
        localStorage.setItem('sportify_hasSubmittedVerification', 'true')
      }
      
      if (status === 'approved') {
        setVerificationStatus('verified')
        localStorage.setItem('sportify_sellerVerified', 'true')
        localStorage.setItem('sportify_sellerVerificationStatus', 'approved')
        const hasSeenApproval = localStorage.getItem('sportify_hasSeenApproval')
        if (!hasSeenApproval) {
          setShowApprovalSuccess(true)
          setCurrentScreen('approval-success')
          localStorage.setItem('sportify_hasSeenApproval', 'true')
        } else {
          setCurrentScreen('app')
        }
      } else if (status === 'rejected') {
        setVerificationStatus('rejected')
        const storedRejectionReason = localStorage.getItem('sportify_sellerRejectionReason') || 
                                      localStorage.getItem('sportify_rejectionReason') || 
                                      'Your seller verification application did not meet our requirements.'
        setRejectionReason(storedRejectionReason)
        setShowRejectionModal(true)
      } else if (status === 'under-review' || status === 'pending') {
        setVerificationStatus('pending')
        localStorage.setItem('sportify_sellerVerificationStatus', status)
        localStorage.setItem('sportify_sellerVerified', 'false')
        // Show progress screen if verification was submitted
        if (hasSubmitted) {
          setCurrentScreen('progress')
        } else {
          setCurrentScreen('verification')
        }
      } else {
        // No status - check if submitted
        if (hasSubmitted) {
          setVerificationStatus('pending')
          setCurrentScreen('progress')
        } else {
          setVerificationStatus('pending')
          setCurrentScreen('verification')
        }
      }
    } catch {
      const isVerified = user?.isVerified || user?.sellerVerified
      setVerificationStatus(isVerified ? 'verified' : 'pending')
      if (isVerified) {
        const hasSeenApproval = localStorage.getItem('sportify_hasSeenApproval')
        if (!hasSeenApproval) {
          setShowApprovalSuccess(true)
          setCurrentScreen('approval-success')
          localStorage.setItem('sportify_hasSeenApproval', 'true')
        } else {
          setCurrentScreen('app')
        }
      } else {
        setCurrentScreen('verification')
      }
    } finally {
      setIsChecking(false)
    }
  }

  useEffect(() => {
    checkVerification()
    
    // Poll for status updates every 30 seconds if pending
    const interval = setInterval(() => {
      const currentStatus = localStorage.getItem('sportify_sellerVerificationStatus')
      if (currentStatus === 'pending' || currentStatus === 'under-review') {
        checkVerification()
      }
    }, 30000) // Check every 30 seconds
    
    return () => clearInterval(interval)
  }, [user])

  // Show loading while checking
  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sportify-green mx-auto mb-4"></div>
          <p className="text-gray-600">Checking verification status...</p>
        </div>
      </div>
    )
  }

  // Show rejection modal if seller was rejected
  if (showRejectionModal && verificationStatus === 'rejected') {
    return (
      <>
        <SellerRejectionModal
          isOpen={showRejectionModal}
          onClose={() => setShowRejectionModal(false)}
          rejectionReason={rejectionReason}
          onLogout={() => {
            logout()
            window.location.href = '/'
          }}
          onGoToVerification={() => {
            // Clear rejection status and navigate to verification
            localStorage.removeItem('sportify_sellerVerified')
            localStorage.removeItem('sportify_sellerRejectionReason')
            localStorage.removeItem('sportify_sellerRejectedDate')
            localStorage.removeItem('sportify_sellerVerificationStatus')
            setVerificationStatus('pending')
            setShowRejectionModal(false)
            setCurrentScreen('verification')
            // Logout and redirect to login, then verification
            logout()
            setTimeout(() => {
              window.location.href = '/'
              localStorage.setItem('sportify_sellerSignUpIntent', 'true')
            }, 100)
          }}
        />
        {/* Keep the failed screen in background but modal will overlay */}
      <SellerVerificationFailed
        onResubmit={() => {
          // Clear rejection status and allow resubmission
          localStorage.removeItem('sportify_sellerVerified')
          localStorage.removeItem('sportify_sellerRejectionReason')
          localStorage.removeItem('sportify_sellerRejectedDate')
          setVerificationStatus('pending')
            setShowRejectionModal(false)
        }}
        onViewHelp={() => {
          window.open('#', '_blank')
        }}
        onLogoClick={() => {
          logout()
          window.location.href = '/'
        }}
          rejectionReason={rejectionReason}
      />
      </>
    )
  }

  // If not verified, show verification screen or progress screen
  if (verificationStatus === 'pending' || verificationStatus === 'under-review') {
    // Show verification progress screen if verification was submitted (pending admin review)
    const hasSubmitted = localStorage.getItem('sportify_hasSubmittedVerification') === 'true'
    
    if (currentScreen === 'progress' || hasSubmitted) {
      return (
        <VerificationInProgress
          onLogoClick={() => {
            goBack()
          }}
          onComplete={(status) => {
            // Only navigate to dashboard if status is actually 'approved'
            if (status === 'approved') {
              console.log('✅ Verification approved by admin - navigating to dashboard')
              // Re-check verification status from backend to update state
              checkVerification()
            } else {
              console.log('⏳ Verification still pending admin review')
              // Stay on progress screen - will poll for updates automatically
            }
          }}
        />
      )
    }
    
    // Show verification form if not yet submitted
    return (
      <SellerVerification
        onContinue={() => {
          // After submitting verification, navigate to progress screen
          setCurrentScreen('progress')
          localStorage.setItem('sportify_hasSubmittedVerification', 'true')
          // Re-check verification status
          checkVerification()
        }}
        onLogoClick={() => {
          goBack()
        }}
      />
    )
  }

  // Show approval success screen if seller was just approved
  if (showApprovalSuccess && currentScreen === 'approval-success') {
    return (
      <SellerApprovalSuccess
        onContinue={() => {
          setShowApprovalSuccess(false)
          setCurrentScreen('app')
        }}
        onLogoClick={() => {
          goBack()
        }}
      />
    )
  }

  // Seller is verified - navigate directly to dashboard (skip welcome screen)
  if (verificationStatus === 'verified') {
    // Always go to dashboard when verified
    return <SellerApp />
  }

  // Fallback (shouldn't reach here)
  return <SellerApp />
}

export default SellerProtectedRoute
