import { useState, useEffect } from 'react'
import apiService from '../services/api'
import { toast } from '../utils/toast'

const PlaceBidModal = ({ isOpen, onClose, item, onConfirmBid, onBidPlaced }) => {
  const [bidAmount, setBidAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('1')
  const [agreeToTerms, setAgreeToTerms] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [currentBid, setCurrentBid] = useState(0)
  const [minIncrement, setMinIncrement] = useState(5)

  const minimumBid = currentBid + minIncrement
  const defaultBidAmount = minimumBid.toFixed(0)

  useEffect(() => {
    if (isOpen && item) {
      const loadBid = async () => {
        try {
          const resp = await apiService.getCurrentBid(item.id || item._id || item.productId)
          const amount = resp?.data?.currentBid ?? resp?.currentBid ?? 0
          const increment = resp?.data?.minIncrement ?? resp?.minIncrement ?? 5
          const amt = Number(amount) || 0
          const inc = Number(increment) || 5
          setCurrentBid(amt)
          setMinIncrement(inc)
          setBidAmount((amt + inc).toFixed(0))
        } catch {
          const parsed = item.currentBid ? parseFloat(String(item.currentBid).replace('$', '')) || 0 : 0
          setCurrentBid(parsed)
          setMinIncrement(5)
          setBidAmount((parsed + 5).toFixed(0))
        }
      }
      loadBid()
      setAgreeToTerms(false)
      setPaymentMethod('1')
    }
  }, [isOpen, item])

  if (!isOpen || !item) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    try {
      const response = await apiService.placeBid(
        item.id || item._id || item.productId,
        parseFloat(bidAmount),
        paymentMethod === '1' ? 'credit-card' : 
        paymentMethod === '2' ? 'paypal' :
        paymentMethod === '3' ? 'bank-transfer' : 'digital-wallet'
      )
      
      if (response.success) {
        // Show success message
        setShowSuccess(true)
        
        // Call onBidPlaced callback if provided
        if (onBidPlaced) {
          onBidPlaced({
            itemId: item.id || item._id || item.productId,
            bidAmount: parseFloat(bidAmount),
            paymentMethod
          })
        }
        
        // Call onConfirmBid callback if provided
        if (onConfirmBid) {
          onConfirmBid({
            itemId: item.id || item._id || item.productId,
            bidAmount: parseFloat(bidAmount),
            paymentMethod
          })
        }
        
        // Close modal after 1.5 seconds
        setTimeout(() => {
          setShowSuccess(false)
          setBidAmount(defaultBidAmount)
          setPaymentMethod('1')
          setAgreeToTerms(false)
          onClose()
        }, 1500)
      } else {
        toast.error(response.error || 'Failed to place bid')
      }
    } catch (error) {
      console.error('Failed to place bid:', error)
      toast.error(error.response?.data?.error || 'Failed to place bid. Please try again.')
    }
  }

  const handleClose = () => {
    setShowSuccess(false)
    setBidAmount(defaultBidAmount)
    setPaymentMethod('1')
    setAgreeToTerms(false)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 animate-slide-up relative">
        <button
          onClick={() => {
            if (window.history.length > 1) {
              window.history.back()
            } else {
              handleClose()
            }
          }}
          className="absolute top-4 left-4 text-gray-600 hover:text-gray-800 transition-colors p-2 rounded-full hover:bg-gray-100"
          aria-label="Back"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M15 19l-7-7 7-7"/></svg>
        </button>
        {showSuccess ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
              <svg
                className="w-8 h-8"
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
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Bid Placed!</h3>
            <p className="text-gray-600">Your bid has been successfully placed.</p>
          </div>
        ) : (
          <>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Place Your Bid</h2>
            <p className="text-gray-600 mb-6">Current Bid: <span className="font-semibold" style={{ color: 'rgb(34, 197, 94)' }}>${currentBid.toFixed(2)}</span></p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <label htmlFor="bidAmount" className="block text-sm font-medium text-gray-700">
                Bid Amount
              </label>
              <div className="relative group">
                <svg
                  className="w-4 h-4 cursor-help"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  style={{ color: 'rgb(34, 197, 94)' }}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
              <input
                type="number"
                id="bidAmount"
                value={bidAmount}
                onChange={(e) => setBidAmount(e.target.value)}
                min={minimumBid}
                step="5"
                className="w-full pl-8 pr-4 py-3 border rounded-lg focus:outline-none transition-colors"
                style={{
                  borderColor: 'rgb(34, 197, 94)'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = 'none'
                  e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                }}
                placeholder={defaultBidAmount}
                required
              />
            </div>
            <p className="mt-2 text-xs text-gray-500">Minimum bid increment: <span style={{ color: 'rgb(34, 197, 94)', fontWeight: '600' }}>${minIncrement}</span></p>
          </div>

          <div className="relative">
            <label htmlFor="paymentMethod" className="block text-sm font-medium text-gray-700 mb-2">
              Payment Method
            </label>
            <select
              id="paymentMethod"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full px-4 py-3 border rounded-lg focus:outline-none appearance-none bg-white pr-10 transition-colors"
              style={{
                borderColor: 'rgb(34, 197, 94)'
              }}
              onFocus={(e) => {
                e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                e.currentTarget.style.borderColor = 'transparent'
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none'
                e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
              }}
              required
            >
              <option value="1">Credit Card</option>
              <option value="2">PayPal</option>
              <option value="3">Bank Transfer</option>
              <option value="4">Digital Wallet</option>
            </select>
            <div className="pointer-events-none absolute right-3 top-[42px] flex items-center">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
          </div>

          <div className="flex items-start">
            <input
              type="checkbox"
              id="agreeToTerms"
              checked={agreeToTerms}
              onChange={(e) => setAgreeToTerms(e.target.checked)}
              className="w-4 h-4 border-gray-300 rounded focus:ring-2 focus:ring-offset-0 mt-1"
              style={{
                accentColor: 'rgb(34, 197, 94)',
                borderColor: 'rgb(34, 197, 94)'
              }}
              required
            />
            <label htmlFor="agreeToTerms" className="ml-2 text-sm text-gray-700">
              I agree to the{' '}
              <a
                href="#"
                className="font-medium hover:underline transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
                onMouseEnter={(e) => e.target.style.color = 'rgb(28, 163, 78)'}
                onMouseLeave={(e) => e.target.style.color = 'rgb(34, 197, 94)'}
              >
                auction terms
              </a>
            </label>
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="submit"
              disabled={!agreeToTerms || parseFloat(bidAmount) < minimumBid}
              className="w-full text-white py-3 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
              Confirm Bid
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="w-full bg-white border-2 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-50 transition-colors"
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
              Cancel
            </button>
          </div>
        </form>
          </>
        )}
      </div>
    </div>
  )
}

export default PlaceBidModal
