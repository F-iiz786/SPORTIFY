import { useState, useEffect } from 'react'
import { Package, Calendar, CheckCircle2, Eye } from 'lucide-react'
import apiService from '../services/api'
import { getFirstImageUrl } from '../utils/imageUtils'
import appLogo from '../../assets/app-logo.png'

const MyAcceptedDonationsPage = ({ onNavigateBack, onNavigateToRequestDetail }) => {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchAcceptedRequests()
  }, [])

  const fetchAcceptedRequests = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiService.getReceiverRequests({ status: 'accepted' })
      
      if (response.success && response.data?.requests) {
        setRequests(response.data.requests)
      } else {
        setError(response.error || 'Failed to load accepted donations')
      }
    } catch (err) {
      console.error('Error fetching accepted requests:', err)
      setError(err.message || 'Failed to load accepted donations')
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
          <p className="text-gray-600">Loading accepted donations...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateBack) {
                    onNavigateBack()
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor"><path d="M15 19l-7-7 7-7"/></svg>
              </button>
            {/* Logo */}
            <div 
              onClick={onNavigateBack}
              className="cursor-pointer flex items-center justify-center flex-shrink-0"
              style={{ height: '60px', overflow: 'visible' }}
            >
              <img 
                src={appLogo} 
                alt="SPORTIFY Logo" 
                className="object-contain hover:opacity-80 transition-opacity duration-200"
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
      </div>

      {/* Page Title Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <h1 className="text-2xl font-bold text-gray-900">My Accepted Donations</h1>
        <p className="text-sm text-gray-600 mt-1">View details of your accepted donation requests</p>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {requests.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No accepted donations</h3>
            <p className="text-gray-600">
              You don't have any accepted donation requests yet.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => {
              const product = request.productId
              const donor = request.donorId
              const productImage = getFirstImageUrl(product?.images) || '/placeholder-image.png'
              
              return (
                <div
                  key={request._id}
                  className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
                >
                  <div className="p-6">
                    <div className="flex gap-6">
                      {/* Product Image */}
                      <div className="flex-shrink-0">
                        <img
                          src={productImage}
                          alt={product?.title || 'Product'}
                          className="w-24 h-24 object-cover rounded-lg"
                          onError={(e) => {
                            e.target.src = '/placeholder-image.png'
                          }}
                        />
                      </div>

                      {/* Request Details */}
                      <div className="flex-1 min-w-0">
                        {/* Header */}
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold text-gray-900 mb-1">
                              {product?.title || 'Product'}
                            </h3>
                            <div className="flex items-center gap-4 text-sm text-gray-600">
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4" />
                                <span>Accepted on {formatDate(request.acceptedAt)}</span>
                              </div>
                            </div>
                          </div>
                          <div 
                            className="flex items-center gap-2 px-3 py-1 rounded-full"
                            style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}
                          >
                            <CheckCircle2 className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                            <span className="text-xs font-semibold" style={{ color: 'rgb(34, 197, 94)' }}>Accepted</span>
                          </div>
                        </div>

                        {/* Donor Information */}
                        <div className="bg-gray-50 rounded-lg p-4 mb-4">
                          <h4 className="text-sm font-semibold text-gray-900 mb-2">Donor Information</h4>
                          <p className="text-sm text-gray-700">
                            <span className="font-medium">Name:</span> {donor?.fullName || 'Unknown'}
                          </p>
                          <p className="text-sm text-gray-700">
                            <span className="font-medium">Email:</span> {donor?.email || 'N/A'}
                          </p>
                        </div>

                        {/* Request Description */}
                        <div className="mb-4">
                          <h4 className="text-sm font-semibold text-gray-900 mb-2">Your Request</h4>
                          <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">
                            {request.description}
                          </p>
                        </div>

                        {/* Action Button */}
                        <button
                          onClick={() => {
                            if (onNavigateToRequestDetail) {
                              onNavigateToRequestDetail(request._id)
                            }
                          }}
                          className="w-full px-4 py-2 text-white rounded-lg hover:opacity-90 font-medium transition-opacity flex items-center justify-center gap-2"
                          style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                        >
                          <Eye className="w-4 h-4" />
                          <span>View Details</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default MyAcceptedDonationsPage

