const SwapSuccessful = ({ 
  yourItem,
  theirItem,
  onNavigateToHome,
  onNavigateToExchangePortal
}) => {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="mb-6">
          <div 
            className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
            style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}
          >
            <svg
              className="w-12 h-12"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              style={{ color: 'rgb(34, 197, 94)' }}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Swap Successful!</h2>
          <p className="text-gray-600">
            You have successfully swapped <span className="font-semibold">{yourItem || 'your item'}</span> for <span className="font-semibold">{theirItem || 'their item'}</span>.
          </p>
        </div>

        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <p className="text-sm text-gray-600 mb-2">Next Steps:</p>
          <ul className="text-sm text-gray-600 text-left space-y-1">
            <li>• Arrange a meeting place with the other party</li>
            <li>• Bring your item and verify the condition</li>
            <li>• Complete the swap in person</li>
            <li>• Mark the swap as completed after meeting</li>
          </ul>
        </div>

        <div className="flex gap-4">
          <button
            onClick={onNavigateToExchangePortal || onNavigateToHome}
            className="flex-1 text-white py-3 px-6 rounded-lg font-medium hover:opacity-90 transition-opacity"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            Back to Marketplace
          </button>
          <button
            onClick={onNavigateToHome}
            className="flex-1 bg-white border-2 py-3 px-6 rounded-lg font-medium transition-colors"
            style={{ 
              borderColor: 'rgb(34, 197, 94)',
              color: 'rgb(34, 197, 94)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'white'
            }}
          >
            Go Home
          </button>
        </div>
      </div>
    </div>
  )
}

export default SwapSuccessful

