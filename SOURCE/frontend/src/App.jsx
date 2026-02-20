import { useState, useEffect } from 'react'
import { useAuth } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import LoginScreen from './components/LoginScreen'
import AdminLoginScreen from './components/AdminLoginScreen'
import SignUpScreen from './components/SignUpScreen'
import VerifyAccountScreen from './components/VerifyAccountScreen'
import ForgotPasswordScreen from './components/ForgotPasswordScreen'
import SellerVerification from './components/SellerVerification'
import VerificationInProgress from './components/VerificationInProgress'
import SellerWelcome from './components/SellerWelcome'
import SellerVerificationFailed from './components/SellerVerificationFailed'
import CustomerApp from './CustomerApp'
import SellerProtectedRoute from './components/SellerProtectedRoute'
import AdminApp from './AdminApp'

function App() {
  const { isAuthenticated, userType, isLoading, logout } = useAuth()
  const [currentAuthScreen, setCurrentAuthScreen] = useState('login')
  const [signupEmail, setSignupEmail] = useState('')
  const [signupRole, setSignupRole] = useState('customer')
  const [verificationCode, setVerificationCode] = useState(null)
  const [isSellerSignUp, setIsSellerSignUp] = useState(false)
  const [loginError, setLoginError] = useState('')

  useEffect(() => {
    // Don't override if we're already on an auth screen (like email verification)
    if (currentAuthScreen && currentAuthScreen !== null && currentAuthScreen !== 'login') {
      // If we're on verify screen (email verification), don't change it
      if (currentAuthScreen === 'verify' || currentAuthScreen === 'seller-verification' || 
          currentAuthScreen === 'verification-progress' || currentAuthScreen === 'seller-welcome') {
        return
      }
    }
    
    // If user is authenticated, check if seller needs verification
    if (isAuthenticated) {
      // For sellers, check if they need to complete verification
      if (userType === 'seller') {
        const verificationStatus = localStorage.getItem('sportify_sellerVerificationStatus')
        const hasSubmittedVerification = localStorage.getItem('sportify_hasSubmittedVerification') === 'true'
        
        // If seller hasn't submitted verification or status is draft/null, show verification screen
        if (!hasSubmittedVerification || verificationStatus === 'draft' || !verificationStatus) {
          // Only set if we're not already on verify screen (email verification)
          if (currentAuthScreen !== 'verify') {
            console.log('🔍 Seller authenticated but needs verification - showing verification screen')
            setCurrentAuthScreen('seller-verification')
          }
          return
        }
        
        // If verification is pending or under-review, they can access dashboard (SellerProtectedRoute handles this)
        // If verification is approved, they can access dashboard
        // If verification is rejected, SellerProtectedRoute will handle it
        setCurrentAuthScreen(null)
      } else {
        // For non-sellers, allow authenticated access
        setCurrentAuthScreen(null)
      }
    } else {
      // Check if there's an intent to show seller signup
      const sellerSignUpIntent = localStorage.getItem('sportify_sellerSignUpIntent')
      if (sellerSignUpIntent === 'true') {
        setIsSellerSignUp(true)
        setCurrentAuthScreen('signup')
        localStorage.removeItem('sportify_sellerSignUpIntent')
      } else if (!currentAuthScreen || currentAuthScreen === null) {
        setCurrentAuthScreen('login')
      }
    }
  }, [isAuthenticated, userType])

  const handleSignUp = (email, role, code = null, skipVerification = false) => {
    setSignupEmail(email)
    setSignupRole(role)
    setVerificationCode(code)
    
    // For sellers, always skip email verification and go directly to seller verification
    // For customers, check skipVerification flag
    if (role === 'seller' || skipVerification) {
      handleVerifyComplete()
    } else {
      setCurrentAuthScreen('verify')
    }
  }

  const handleLoginSuccess = (loginResult) => {
    // loginResult format: { success: true, userType, user, seller: { isVerified, verificationStatus, hasSubmittedVerification } }
    
    let loggedInUserType = null
    let verificationStatus = null
    let hasSubmittedVerification = false
    
    if (typeof loginResult === 'string') {
      // Old format: just userType string (backward compatibility)
      loggedInUserType = loginResult
      // Check localStorage for seller verification
      verificationStatus = localStorage.getItem('sportify_sellerVerificationStatus')
      hasSubmittedVerification = localStorage.getItem('sportify_hasSubmittedVerification') === 'true'
    } else if (loginResult && loginResult.userType) {
      // New format: object with userType and seller info
      loggedInUserType = loginResult.userType
      verificationStatus = loginResult.seller?.verificationStatus
      hasSubmittedVerification = loginResult.seller?.hasSubmittedVerification ?? false
      
      // Fallback to localStorage if not in response
      if (!verificationStatus) {
        verificationStatus = localStorage.getItem('sportify_sellerVerificationStatus')
      }
      if (!hasSubmittedVerification) {
        hasSubmittedVerification = localStorage.getItem('sportify_hasSubmittedVerification') === 'true'
      }
    }
    
    console.log('🔍 Login Success - Navigation Check:', {
      userType: loggedInUserType,
      verificationStatus,
      hasSubmittedVerification
    })
    
    // Navigation logic for admin users
    if (loggedInUserType === 'admin') {
      console.log('✅ Admin login successful → Navigating to Admin Dashboard')
      setLoginError('')
      setCurrentAuthScreen(null) // Allow authenticated flow (AdminApp will be shown)
      return
    }
    
    // Navigation logic for sellers based on verification status
    if (loggedInUserType === 'seller') {
      // If verification is pending or under-review → Go to Seller Dashboard
      if (verificationStatus === 'pending' || verificationStatus === 'under-review') {
        console.log('✅ Seller verification pending/under-review → Navigating to Dashboard')
        setLoginError('')
        setCurrentAuthScreen(null) // Allow authenticated flow (SellerProtectedRoute will show dashboard)
        return
      }
      
      // If verification is approved → Go to Seller Dashboard (will show approval success if first time)
      if (verificationStatus === 'approved') {
        console.log('✅ Seller verification approved → Navigating to Dashboard')
        // Clear the "has seen approval" flag so they see the success screen on first login after approval
        // This will be set by SellerProtectedRoute after showing the success screen
        setLoginError('')
        setCurrentAuthScreen(null) // Allow authenticated flow (SellerProtectedRoute will show approval success or dashboard)
        return
      }
      
      // If verification is rejected → Show rejection message
      if (verificationStatus === 'rejected') {
        console.log('❌ Seller verification rejected → Showing rejection screen')
        // Store rejection status
        localStorage.setItem('sportify_sellerVerified', 'rejected')
        // Logout and show rejection screen (unauthenticated state)
        logout()
        setCurrentAuthScreen('seller-verification-failed')
        return
      }
      
      // If no verification submitted (draft or null) → Go to Verification Form
      if (!hasSubmittedVerification || verificationStatus === 'draft' || !verificationStatus) {
        console.log('📝 No verification submitted or draft → Navigating to Verification Form')
        // Don't logout - keep them logged in but show verification form
        setCurrentAuthScreen('seller-verification')
        return
      }
      
      // Fallback: If verification status is unknown, check legacy isVerified
      const legacyVerified = loginResult.seller?.isVerified
      if (legacyVerified === false || legacyVerified === null) {
        console.log('⚠️ Legacy check: Seller not verified → Navigating to Verification Form')
        setCurrentAuthScreen('seller-verification')
        return
      }
    }
    
    // Clear any previous errors
    setLoginError('')
    // User is now logged in, auth context will handle routing
    // For non-sellers or verified sellers, allow authenticated flow
    setCurrentAuthScreen(null)
  }

  const handleVerifyComplete = () => {
    // If seller signup, navigate directly to seller verification (skip email verification)
    if (signupRole === 'seller') {
      // Auth data is already stored in SignUpScreen, just navigate to seller verification
      // Store that seller verification is required
      localStorage.setItem('sportify_sellerVerificationStatus', 'draft')
      localStorage.setItem('sportify_hasSubmittedVerification', 'false')
      localStorage.setItem('sportify_sellerVerified', 'false')
      
      // Navigate directly to seller verification screen (skip email verification)
      console.log('🔍 Seller signup complete - Navigating directly to AI verification screen')
      setCurrentAuthScreen('seller-verification')
    } else {
      // Customer signup - complete the flow and allow authenticated access
      setCurrentAuthScreen(null)
    }
  }

  // Show loading state while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sportify-green mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  // If not authenticated, show auth screens
  if (!isAuthenticated) {
    return (
      <>
        {currentAuthScreen === 'login' && (
          <LoginScreen
            onNavigateToSignUp={() => {
              setLoginError('')
              setCurrentAuthScreen('signup')
            }}
            onNavigateToForgot={() => setCurrentAuthScreen('forgot')}
            onNavigateToAdminLogin={() => setCurrentAuthScreen('admin-login')}
            onLoginSuccess={handleLoginSuccess}
            error={loginError}
          />
        )}
        {currentAuthScreen === 'admin-login' && (
          <AdminLoginScreen
            onNavigateBack={() => setCurrentAuthScreen('login')}
            onLoginSuccess={handleLoginSuccess}
          />
        )}
        {currentAuthScreen === 'signup' && (
          <SignUpScreen
            onNavigateToLogin={() => {
              setIsSellerSignUp(false)
              localStorage.removeItem('sportify_sellerSignUpIntent')
              setCurrentAuthScreen('login')
            }}
            onSignUpComplete={handleSignUp}
            isSellerSignUp={isSellerSignUp}
          />
        )}
        {currentAuthScreen === 'verify' && (
          <VerifyAccountScreen
            email={signupEmail}
            verificationCode={verificationCode}
            onNavigateBack={() => setCurrentAuthScreen('signup')}
            onVerifyComplete={handleVerifyComplete}
          />
        )}
        {currentAuthScreen === 'seller-verification' && (
          <SellerVerification
            onContinue={() => {
              setCurrentAuthScreen('verification-progress')
            }}
            onLogoClick={() => setCurrentAuthScreen('login')}
          />
        )}
        {currentAuthScreen === 'verification-progress' && (
          <VerificationInProgress
            onLogoClick={() => setCurrentAuthScreen('login')}
            onComplete={() => {
              // Mark seller as verified
              localStorage.setItem('sportify_sellerVerified', 'true')
              setCurrentAuthScreen('seller-welcome')
            }}
          />
        )}
        {currentAuthScreen === 'seller-welcome' && (
          <SellerWelcome
            onAddProduct={() => {
              // After welcome, allow login
              setCurrentAuthScreen('login')
            }}
            onSetupShop={() => {
              // After welcome, allow login
              setCurrentAuthScreen('login')
            }}
            onBack={() => setCurrentAuthScreen('login')}
            onLogoClick={() => setCurrentAuthScreen('login')}
          />
        )}
        {currentAuthScreen === 'seller-verification-failed' && (
          <SellerVerificationFailed
            onResubmit={() => {
              // Clear rejection status and allow resubmission
              localStorage.removeItem('sportify_sellerVerified')
              localStorage.removeItem('sportify_sellerRejectionReason')
              localStorage.removeItem('sportify_sellerRejectedDate')
              // Navigate back to seller verification
              setCurrentAuthScreen('seller-verification')
            }}
            onViewHelp={() => {
              // Could navigate to help center or show help modal
              window.open('#', '_blank')
            }}
            onLogoClick={() => setCurrentAuthScreen('login')}
            rejectionReason={localStorage.getItem('sportify_sellerRejectionReason') || 'Your seller verification application did not meet our requirements. Please review the feedback and resubmit your application.'}
          />
        )}
        {currentAuthScreen === 'forgot' && (
          <ForgotPasswordScreen
            onNavigateBack={() => setCurrentAuthScreen('login')}
          />
        )}
      </>
    )
  }

  // If authenticated, check if seller needs verification before routing
  // For sellers who haven't completed verification, show verification screen
  if (isAuthenticated && userType === 'seller' && currentAuthScreen === 'seller-verification') {
    return (
      <>
        {currentAuthScreen === 'seller-verification' && (
          <SellerVerification
            onContinue={() => {
              // After submitting verification, update status and allow access
              localStorage.setItem('sportify_hasSubmittedVerification', 'true')
              localStorage.setItem('sportify_sellerVerificationStatus', 'pending')
              setCurrentAuthScreen('verification-progress')
            }}
            onLogoClick={() => {
              logout()
              setCurrentAuthScreen('login')
            }}
          />
        )}
        {currentAuthScreen === 'verification-progress' && (
          <VerificationInProgress
            onLogoClick={() => {
              logout()
              setCurrentAuthScreen('login')
            }}
            onComplete={() => {
              // Mark seller as verified (this would typically come from backend)
              localStorage.setItem('sportify_sellerVerified', 'true')
              localStorage.setItem('sportify_sellerVerificationStatus', 'pending')
              // Navigate to dashboard
              setCurrentAuthScreen(null)
            }}
          />
        )}
      </>
    )
  }

  // If authenticated, route based on user type
  // SellerProtectedRoute will handle verification checks
  return (
    <CartProvider>
      {userType === 'customer' && <CustomerApp />}
      {userType === 'seller' && <SellerProtectedRoute />}
      {userType === 'admin' && <AdminApp />}
      {!userType && (
        <div className="min-h-screen flex items-center justify-center bg-white">
          <div className="text-center">
            <p className="text-gray-600">Unknown user type. Please log in again.</p>
          </div>
        </div>
      )}
    </CartProvider>
  )
}

export default App

