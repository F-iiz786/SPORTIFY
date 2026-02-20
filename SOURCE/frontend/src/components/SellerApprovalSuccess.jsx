import { 
  FaCheckCircle, 
  FaBox, 
  FaArrowRight,
  FaClipboardList,
  FaEye,
  FaShoppingBag,
  FaArrowLeft
} from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'

const SellerApprovalSuccess = ({ onContinue, onLogoClick }) => {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white rounded-lg shadow-xl border border-gray-200 p-8 animate-fade-in relative">
        <button
          aria-label="Back"
          onClick={() => {
            if (window.history.length > 1) {
              window.history.back()
            } else if (onLogoClick) {
              onLogoClick()
            }
          }}
          className="absolute top-4 left-4 w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-100 transition-colors"
          style={{ color: 'rgb(34, 197, 94)' }}
        >
          <FaArrowLeft className="w-5 h-5" />
        </button>
        {/* Success Icon */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-20 h-20 rounded-full flex items-center justify-center mb-4 shadow-lg" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
            <FaCheckCircle className="w-12 h-12" style={{ color: 'rgb(34, 197, 94)' }} />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Congratulations!</h1>
          <p className="text-lg text-gray-600 text-center">
            Your seller account has been approved
          </p>
        </div>

        {/* Message */}
        <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-6 mb-6">
          <div className="flex items-start gap-4">
            <FaBox className="w-6 h-6 flex-shrink-0 mt-1" style={{ color: 'rgb(34, 197, 94)' }} />
            <div>
              <h2 className="font-semibold text-gray-900 mb-2">Your products are now under review</h2>
              <p className="text-gray-700">
                All products you've added have been sent to the admin for verification. 
                Once approved, they will be visible to customers on the platform.
              </p>
            </div>
          </div>
        </div>

        {/* Next Steps */}
        <div className="mb-6 bg-gray-50 rounded-lg p-6 border border-gray-200">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FaClipboardList className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
            What's next?
          </h3>
          <ul className="space-y-3 text-gray-600">
            <li className="flex items-start gap-3">
              <FaCheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: 'rgb(34, 197, 94)' }} />
              <span>Continue adding more products to your inventory</span>
            </li>
            <li className="flex items-start gap-3">
              <FaCheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: 'rgb(34, 197, 94)' }} />
              <span>Monitor your product verification status in the dashboard</span>
            </li>
            <li className="flex items-start gap-3">
              <FaCheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: 'rgb(34, 197, 94)' }} />
              <span>Start managing your inventory and orders</span>
            </li>
          </ul>
        </div>

        {/* Action Button */}
        <div className="flex gap-3">
          <button
            onClick={onContinue}
            className="flex-1 flex items-center justify-center gap-2 text-white py-3 px-6 rounded-lg font-medium transition-opacity shadow-md hover:shadow-lg"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
          >
            <FaShoppingBag className="w-5 h-5" />
            Go to Dashboard
            <FaArrowRight className="w-5 h-5" />
          </button>
        </div>

        {/* Logo */}
        <div className="mt-6 text-center">
          <div 
            onClick={onLogoClick}
            className="cursor-pointer flex items-center justify-center mx-auto hover:opacity-80 transition-opacity duration-200"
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
        </div>
      </div>
    </div>
  )
}

export default SellerApprovalSuccess

