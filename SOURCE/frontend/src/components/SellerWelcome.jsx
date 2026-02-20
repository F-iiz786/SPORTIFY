import { ShoppingBag, CheckCircle2, Store, FileText, Lightbulb, HelpCircle, Home, Settings } from 'lucide-react'
import { useEffect, useState } from 'react'
import appLogo from '../../assets/app-logo.png'
import api from '../services/api'

const SellerWelcome = ({ onAddProduct, onSetupShop, onBack, onLogoClick }) => {
  const [sellerId, setSellerId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true)
        setError('')
        const res = await api.getSellerProfile()
        if (res?.success && res?.data?.user) {
          const u = res.data.user
          const id = u._id || u.id || ''
          setSellerId(id)
        } else {
          const raw = localStorage.getItem('sportify_user')
          if (raw) {
            try {
              const u = JSON.parse(raw)
              const id = u?._id || u?.id || u?.userId || ''
              setSellerId(id)
            } catch { void 0 }
          }
        }
      } catch (e) {
        setError(e?.message || 'Failed to load seller profile')
      } finally {
        setLoading(false)
      }
    }
    fetchProfile()
  }, [])
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <button 
              onClick={onLogoClick || onBack}
              className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
            >
              <div 
                className="cursor-pointer flex items-center justify-center flex-shrink-0"
                style={{ height: '60px', overflow: 'visible' }}
              >
                <img 
                  src={appLogo} 
                  alt="SPORTIFY Logo" 
                  className="object-contain transition-opacity duration-200"
                  style={{ 
                    height: '180px',
                    maxHeight: '190px',
                    maxWidth: '220px',
                    width: 'auto',
                    display: 'block',
                    background: 'transparent',
                    marginTop: '-60px',
                    marginBottom: '-60px',
                    filter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)',
                    WebkitFilter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)'
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none'
                    const parent = e.target.parentElement
                    if (!parent.querySelector('.logo-fallback')) {
                      const fallback = document.createElement('h1')
                      fallback.className = 'logo-fallback text-3xl font-bold'
                      fallback.textContent = 'SPORTIFY'
                      fallback.style.color = 'rgb(34, 197, 94)'
                      parent.appendChild(fallback)
                    }
                  }}
                />
              </div>
            </button>
            <nav className="flex items-center gap-6">
              <button
                onClick={onBack}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium"
              >
                <Home className="w-4 h-4" />
                Dashboard
              </button>
              <a href="#" className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium">
                <HelpCircle className="w-4 h-4" />
                Help
              </a>
              <a href="#" className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium">
                <Settings className="w-4 h-4" />
                Settings
              </a>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-12">
        {/* Verification Confirmation Banner */}
        <div className="bg-green-50 border border-green-200 rounded-lg p-8 mb-8 text-center">
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mb-4 shadow-sm">
              <CheckCircle2 className="w-12 h-12" style={{ color: '#22c55e' }} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Congratulations! Your seller account is verified.</h1>
            <p className="text-lg text-gray-700">
              You're now ready to start selling on Sportify.
            </p>
          </div>
        </div>

        {/* Seller Registration Details */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Your Seller Registration Details</h2>
          <p className="text-gray-600">
            Registration Number:{' '}
            <span className="font-medium text-gray-900">
              {loading ? 'Loading...' : (sellerId || 'Unavailable')}
            </span>
          </p>
          {error && (
            <p className="text-sm text-red-600 mt-2">{error}</p>
          )}
        </div>

        {/* Let's Get Started Section */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Let's Get Started</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Add Your First Product Card */}
            <div className="bg-white border border-gray-200 rounded-lg p-8 hover:shadow-md transition-shadow">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-green-50 rounded-lg flex items-center justify-center mb-4">
                  <ShoppingBag className="w-8 h-8" style={{ color: '#22c55e' }} />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Add Your First Product</h3>
                <p className="text-gray-600 mb-6">Start listing your products to reach millions of customers</p>
                <button
                  onClick={onAddProduct}
                  className="w-full px-6 py-3 text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: '#22c55e' }}
                >
                  Add Product
                </button>
              </div>
            </div>

            {/* Customize Your Shop Card */}
            <div className="bg-white border border-gray-200 rounded-lg p-8 hover:shadow-md transition-shadow">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-green-50 rounded-lg flex items-center justify-center mb-4">
                  <Store className="w-8 h-8" style={{ color: '#22c55e' }} />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Customize Your Shop</h3>
                <p className="text-gray-600 mb-6">Make your shop stand out with a unique profile</p>
                <button
                  onClick={onSetupShop}
                  className="w-full px-6 py-3 border-2 rounded-lg font-medium hover:bg-gray-50 transition-colors bg-white"
                  style={{ borderColor: '#22c55e', color: '#22c55e' }}
                >
                  Setup Shop
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Helpful Resources Section */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Helpful Resources</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Seller Guidelines Card */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center mb-4">
                  <FileText className="w-6 h-6" style={{ color: '#22c55e' }} />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Seller Guidelines</h3>
                <p className="text-sm text-gray-600">Learn about our policies and requirements</p>
              </div>
            </div>

            {/* Best Practices Card */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center mb-4">
                  <Lightbulb className="w-6 h-6" style={{ color: '#22c55e' }} />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Best Practices</h3>
                <p className="text-sm text-gray-600">Tips for successful selling</p>
              </div>
            </div>

            {/* FAQ Card */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center mb-4">
                  <HelpCircle className="w-6 h-6" style={{ color: '#22c55e' }} />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">FAQ</h3>
                <p className="text-sm text-gray-600">Common questions and answers</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex gap-6">
              <a href="#" className="text-sm text-gray-600 hover:text-green-600 transition-colors">Terms of Service</a>
              <a href="#" className="text-sm text-gray-600 hover:text-green-600 transition-colors">Privacy Policy</a>
              <a href="#" className="text-sm text-gray-600 hover:text-green-600 transition-colors">Help Center</a>
            </div>
            <div className="text-sm text-gray-500">
              © 2024 Sportify. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default SellerWelcome
