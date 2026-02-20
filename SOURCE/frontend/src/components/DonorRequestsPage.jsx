import { useState, useEffect } from 'react'
import { User, Mail, Phone, MapPin, Calendar, CheckCircle2, X, Package } from 'lucide-react'
import apiService from '../services/api'
import { getFirstImageUrl } from '../utils/imageUtils'
import appLogo from '../../assets/app-logo.png'

const DonorRequestsPage = ({ onNavigateBack }) => {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('pending') // 'pending', 'accepted', 'declined', 'all'
  const [processingId, setProcessingId] = useState(null)

  useEffect(() => {
    fetchRequests()
  }, [statusFilter])

  const fetchRequests = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = statusFilter !== 'all' ? { status: statusFilter } : {}
      const response = await apiService.getDonorRequests(params)
      
      if (response.success && response.data?.requests) {
        setRequests(response.data.requests)
      } else {
        setError(response.error || 'Failed to load requests')
      }
    } catch (err) {
      console.error('Error fetching donor requests:', err)
      setError(err.message || 'Failed to load requests')
    } finally {
      setLoading(false)
    }
  }

  const handleAccept = async (requestId) => {
    if (!window.confirm('Are you sure you want to accept this request? The product will be marked as donated and removed from the donation screen.')) {
      return
    }

    setProcessingId(requestId)
    try {
      const response = await apiService.acceptDonationRequest(requestId)
      
      if (response.success) {
        // Refresh requests
        await fetchRequests()
        alert('Request accepted successfully! The receiver has been notified.')
      } else {
        alert(response.error || 'Failed to accept request')
      }
    } catch (err) {
      console.error('Error accepting request:', err)
      const errorMessage = err.response?.data?.error || err.message || 'Failed to accept request'
      alert(errorMessage)
    } finally {
      setProcessingId(null)
    }
  }

  const handleDecline = async (requestId) => {
    if (!window.confirm('Are you sure you want to decline this request?')) {
      return
    }

    setProcessingId(requestId)
    try {
      const response = await apiService.declineDonationRequest(requestId)
      
      if (response.success) {
        // Refresh requests
        await fetchRequests()
        alert('Request declined successfully.')
      } else {
        alert(response.error || 'Failed to decline request')
      }
    } catch (err) {
      console.error('Error declining request:', err)
      const errorMessage = err.response?.data?.error || err.message || 'Failed to decline request'
      alert(errorMessage)
    } finally {
      setProcessingId(null)
    }
  }

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { bg: 'rgba(234, 179, 8, 0.1)', text: 'rgb(161, 98, 7)', label: 'Pending' },
      accepted: { bg: 'rgba(34, 197, 94, 0.1)', text: 'rgb(34, 197, 94)', label: 'Accepted' },
      declined: { bg: 'rgba(239, 68, 68, 0.1)', text: 'rgb(185, 28, 28)', label: 'Declined' }
    }
    
    const config = statusConfig[status] || statusConfig.pending
    return (
      <span 
        className="px-3 py-1 rounded-full text-xs font-semibold"
        style={{
          backgroundColor: config.bg,
          color: config.text
        }}
      >
        {config.label}
      </span>
    )
  }

  const formatDate = (dateString) => {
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
          <p className="text-gray-600">Loading requests...</p>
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
        <h1 className="text-2xl font-bold text-gray-900">Donation Requests</h1>
        <p className="text-sm text-gray-600 mt-1">Manage requests for your donated items</p>
      </div>

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex gap-2 mb-6">
          {['all', 'pending', 'accepted', 'declined'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className="px-4 py-2 rounded-lg font-medium transition-colors"
              style={{
                backgroundColor: statusFilter === status ? 'rgb(34, 197, 94)' : 'white',
                color: statusFilter === status ? 'white' : '#374151',
                border: statusFilter === status ? 'none' : '1px solid #d1d5db'
              }}
              onMouseEnter={(e) => {
                if (statusFilter !== status) {
                  e.currentTarget.style.backgroundColor = '#f3f4f6'
                }
              }}
              onMouseLeave={(e) => {
                if (statusFilter !== status) {
                  e.currentTarget.style.backgroundColor = 'white'
                }
              }}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Requests List */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {requests.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No requests found</h3>
            <p className="text-gray-600">
              {statusFilter === 'pending' 
                ? 'You don\'t have any pending requests at the moment.'
                : `You don't have any ${statusFilter} requests.`}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => {
              const product = request.productId
              const receiver = request.receiverId || request.receiverDetails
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
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Calendar className="w-4 h-4" />
                              <span>Requested on {formatDate(request.createdAt)}</span>
                            </div>
                          </div>
                          {getStatusBadge(request.status)}
                        </div>

                        {/* Receiver Information */}
                        <div className="bg-gray-50 rounded-lg p-4 mb-4">
                          <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                            <User className="w-4 h-4" />
                            Receiver Information
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2 text-gray-700">
                              <span className="font-medium">Name:</span>
                              <span>{receiver?.fullName || receiver?.name || 'N/A'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-700">
                              <Mail className="w-4 h-4 text-gray-400" />
                              <span>{receiver?.email || request.receiverDetails?.email || 'N/A'}</span>
                            </div>
                            {(receiver?.phoneNumber || request.receiverDetails?.phoneNumber) && (
                              <div className="flex items-center gap-2 text-gray-700">
                                <Phone className="w-4 h-4 text-gray-400" />
                                <span>
                                  {(() => {
                                    const phone = receiver?.phoneNumber || request.receiverDetails?.phoneNumber
                                    if (typeof phone === 'string') {
                                      return phone
                                    } else if (phone && typeof phone === 'object') {
                                      // Handle object with countryCode and number
                                      const countryCode = phone.countryCode || ''
                                      const number = phone.number || ''
                                      return [countryCode, number].filter(Boolean).join(' ').trim() || 'N/A'
                                    }
                                    return 'N/A'
                                  })()}
                                </span>
                              </div>
                            )}
                            {(receiver?.address || request.receiverDetails?.address) && (
                              <div className="flex items-start gap-2 text-gray-700">
                                <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                                <span className="break-words">
                                  {(() => {
                                    const addr = receiver?.address || request.receiverDetails?.address
                                    if (typeof addr === 'string') {
                                      return addr
                                    } else if (addr && typeof addr === 'object') {
                                      // Handle address object with street, city, state, etc.
                                      const parts = []
                                      if (addr.street) parts.push(addr.street)
                                      if (addr.city) parts.push(addr.city)
                                      if (addr.state) parts.push(addr.state)
                                      if (addr.zipCode) parts.push(addr.zipCode)
                                      return parts.length > 0 ? parts.join(', ') : 'N/A'
                                    }
                                    return 'N/A'
                                  })()}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Request Description */}
                        <div className="mb-4">
                          <h4 className="text-sm font-semibold text-gray-900 mb-2">Request Description</h4>
                          <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">
                            {request.description}
                          </p>
                        </div>

                        {/* Actions */}
                        {request.status === 'pending' && (
                          <div className="flex gap-3">
                            <button
                              onClick={() => handleAccept(request._id)}
                              disabled={processingId === request._id}
                              className="flex-1 px-4 py-2 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                              onMouseEnter={(e) => {
                                if (!e.currentTarget.disabled) {
                                  e.currentTarget.style.backgroundColor = 'rgb(28, 163, 78)'
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (!e.currentTarget.disabled) {
                                  e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)'
                                }
                              }}
                            >
                              {processingId === request._id ? (
                                <>
                                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                  <span>Processing...</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-4 h-4" />
                                  <span>Accept</span>
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => handleDecline(request._id)}
                              disabled={processingId === request._id}
                              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                              {processingId === request._id ? (
                                <>
                                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                  <span>Processing...</span>
                                </>
                              ) : (
                                <>
                                  <X className="w-4 h-4" />
                                  <span>Decline</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        {request.status === 'accepted' && (
                          <div 
                            className="border rounded-lg p-3"
                            style={{
                              backgroundColor: 'rgba(34, 197, 94, 0.1)',
                              borderColor: 'rgb(34, 197, 94)'
                            }}
                          >
                            <p className="text-sm flex items-center gap-2" style={{ color: 'rgb(34, 197, 94)' }}>
                              <CheckCircle2 className="w-4 h-4" />
                              Request accepted on {request.acceptedAt ? formatDate(request.acceptedAt) : 'N/A'}
                            </p>
                          </div>
                        )}

                        {request.status === 'declined' && (
                          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                            <p className="text-sm text-red-800 flex items-center gap-2">
                              <X className="w-4 h-4" />
                              Request declined on {request.declinedAt ? formatDate(request.declinedAt) : 'N/A'}
                            </p>
                          </div>
                        )}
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

export default DonorRequestsPage

