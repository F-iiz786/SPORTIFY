import { useState, useEffect } from 'react'
import { useAuth } from './context/AuthContext'
import AdminDashboard from './components/AdminDashboard'
import AdminProductVerification from './components/AdminProductVerification'
import AdminUserManagement from './components/AdminUserManagement'
import AdminAnalytics from './components/AdminAnalytics'
import AdminSettings from './components/AdminSettings'
import AdminReviews from './components/AdminReviews'
import AdminDynamicStore from './components/AdminDynamicStore'
import AdminDonationManagement from './components/AdminDonationManagement'

function AdminApp() {
  const { user, logout: authLogout } = useAuth()
  const [currentScreen, setCurrentScreen] = useState('dashboard')
  
  // Map user data to currentUser format expected by admin components
  const currentUser = user ? {
    email: user.email,
    username: user.username,
    fullName: user.fullName || 'Admin User',
    phone: user.phone || '',
    role: 'admin'
  } : null

  useEffect(() => {
    // If user is authenticated, go to dashboard
    if (user) {
      setCurrentScreen('dashboard')
    }
  }, [user])

  const handleLogout = () => {
    authLogout()
    localStorage.removeItem('adminRememberedUser')
  }

  // If no user, this shouldn't happen (App.jsx should handle routing)
  if (!user) {
    return null
  }

  return (
    <>
      {currentScreen === 'dashboard' && (
        <AdminDashboard 
          onLogout={handleLogout} 
          currentUser={currentUser}
          onNavigateToProductVerification={() => setCurrentScreen('product-verification')}
          onNavigateToUserManagement={() => setCurrentScreen('user-management')}
          onNavigateToAnalytics={() => setCurrentScreen('analytics')}
          onNavigateToSettings={() => setCurrentScreen('settings')}
          onNavigateToReviews={() => setCurrentScreen('reviews')}
          onNavigateToDynamicStore={() => setCurrentScreen('dynamic-store')}
          onNavigateToDonationManagement={() => setCurrentScreen('donation-management')}
        />
      )}
      {currentScreen === 'product-verification' && (
        <AdminProductVerification 
          onBack={() => setCurrentScreen('dashboard')}
          currentUser={currentUser}
        />
      )}
      {currentScreen === 'user-management' && (
        <AdminUserManagement 
          onBack={() => setCurrentScreen('dashboard')}
          currentUser={currentUser}
        />
      )}
      {currentScreen === 'analytics' && (
        <AdminAnalytics 
          onBack={() => setCurrentScreen('dashboard')}
          currentUser={currentUser}
        />
      )}
      {currentScreen === 'settings' && (
        <AdminSettings 
          onBack={() => setCurrentScreen('dashboard')}
          currentUser={currentUser}
        />
      )}
      {currentScreen === 'reviews' && (
        <AdminReviews 
          onBack={() => setCurrentScreen('dashboard')}
          currentUser={currentUser}
        />
      )}
      {currentScreen === 'dynamic-store' && (
        <AdminDynamicStore 
          onBack={() => setCurrentScreen('dashboard')}
          currentUser={currentUser}
        />
      )}
      {currentScreen === 'donation-management' && (
        <AdminDonationManagement 
          onBack={() => setCurrentScreen('dashboard')}
          currentUser={currentUser}
        />
      )}
    </>
  )
}

export default AdminApp
