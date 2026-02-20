import { useState, useEffect } from 'react'
import { User, Mail, Phone, MapPin, Package, Calendar, CheckCircle2, Heart, ArrowLeft } from 'lucide-react'
import apiService from '../services/api'
import { getImageUrls, getFirstImageUrl } from '../utils/imageUtils'
import appLogo from '../../assets/app-logo.png'

const DonationRequestDetailPage = ({ requestId, onNavigateBack, onNavigateToChat }) => {
  const [request, setRequest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedImage, setSelectedImage] = useState(0)

  useEffect(() => {
    if (requestId) {
      fetchRequestDetails()
    }
  }, [requestId])

  const fetchRequestDetails = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiService.getDonationRequest(requestId)
      
      if (response.success && response.data?.request) {
        const requestData = response.data.request
        
        // Only show accepted requests
        if (requestData.status !== 'accepted') {
          setError('This request is not accepted yet. Only accepted donation requests can be viewed here.')
          setLoading(false)
          return
        }
        
        setRequest({
          id: requestData._id,
          status: requestData.status,
          description: requestData.description,
          createdAt: requestData.createdAt,
          acceptedAt: requestData.acceptedAt,
          product: {
            id: requestData.productId?._id || requestData.productId,
            title: requestData.productId?.title || 'Product',
            description: requestData.productId?.description || '',
            sportType: requestData.productId?.sportType || '',
            condition: requestData.productId?.condition || '',
            images: getImageUrls(requestData.productId?.images) || [],
            status: requestData.productId?.status || 'available'
          },
          donor: {
            id: requestData.donorId?._id || requestData.donorId,
            name: requestData.donorId?.fullName || 'Unknown Donor',
            email: requestData.donorId?.email || 'N/A',
            phoneNumber: requestData.donorId?.phoneNumber || null,
            address: requestData.donorId?.address || null
          },
          receiver: {
            id: requestData.receiverId?._id || requestData.receiverId,
            name: requestData.receiverId?.fullName || requestData.receiverDetails?.fullName || 'Unknown',
            email: requestData.receiverId?.email || requestData.receiverDetails?.email || 'N/A',
            phoneNumber: requestData.receiverId?.phoneNumber || requestData.receiverDetails?.phoneNumber || null,
            address: requestData.receiverId?.address || requestData.receiverDetails?.address || null
          }
        })
      } else {
        setError(response.error || 'Request not found')
      }
    } catch (err) {
      console.error('Error fetching request details:', err)
      setError(err.message || 'Failed to load request details')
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
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatPhoneNumber = (phone) => {
    if (!phone) return 'N/A'
    if (typeof phone === 'string') return phone
    if (typeof phone === 'object') {
      const countryCode = phone.countryCode || ''
      const number = phone.number || ''
      return [countryCode, number].filter(Boolean).join(' ').trim() || 'N/A'
    }
    return 'N/A'
  }

  const formatAddress = (address) => {
    if (!address) return 'N/A'
    if (typeof address === 'string') return address
    if (typeof address === 'object') {
      const parts = []
      if (address.street) parts.push(address.street)
      if (address.city) parts.push(address.city)
      if (address.state) parts.push(address.state)
      if (address.zipCode) parts.push(address.zipCode)
      return parts.length > 0 ? parts.join(', ') : 'N/A'
    }
    return 'N/A'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
          <p className="text-gray-600">Loading request details...</p>
        </div>
      </div>
    )
  }

  if (error || !request) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">{error || 'Request not found'}</p>
          <button
            onClick={onNavigateBack}
            className="text-white px-6 py-2 rounded-lg hover:opacity-90"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  const productImages = request.product.images || []
  const mainImage = productImages[selectedImage] || getFirstImageUrl(request.product.images) || '/placeholder-image.png'

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
          <div className="flex items-center justify-between">
            {/* Back + Logo */}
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
                <ArrowLeft className="w-5 h-5" />
              </button>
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
        <h1 className="text-2xl font-bold text-gray-900">Donation Request Details</h1>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status Banner */}
        {request.status === 'accepted' && (
          <div 
            className="border rounded-lg p-4 mb-6"
            style={{
              backgroundColor: 'rgba(34, 197, 94, 0.1)',
              borderColor: 'rgb(34, 197, 94)'
            }}
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
              <div>
                <h3 className="font-semibold" style={{ color: 'rgb(34, 197, 94)' }}>Request Accepted!</h3>
                <p className="text-sm" style={{ color: 'rgb(28, 163, 78)' }}>
                  Your donation request has been accepted. You will receive the product.
                </p>
                {request.acceptedAt && (
                  <p className="text-xs mt-1" style={{ color: 'rgb(34, 197, 94)' }}>
                    Accepted on {formatDate(request.acceptedAt)}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Product Images */}
          <div>
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              {/* Main Image */}
              <div className="aspect-square bg-gray-100 overflow-hidden">
                <img
                  src={mainImage}
                  alt={request.product.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.src = '/placeholder-image.png'
                  }}
                />
              </div>

              {/* Thumbnail Gallery */}
              {productImages.length > 1 && (
                <div className="p-4 border-t border-gray-200">
                  <div className="flex gap-2 overflow-x-auto">
                    {productImages.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedImage(idx)}
                        className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors"
                        style={{
                          borderColor: selectedImage === idx ? 'rgb(34, 197, 94)' : '#e5e7eb'
                        }}
                        onMouseEnter={(e) => {
                          if (selectedImage !== idx) {
                            e.currentTarget.style.borderColor = '#d1d5db'
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (selectedImage !== idx) {
                            e.currentTarget.style.borderColor = '#e5e7eb'
                          }
                        }}
                      >
                        <img
                          src={img}
                          alt={`${request.product.title} ${idx + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.src = '/placeholder-image.png'
                          }}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Details */}
          <div className="space-y-6">
            {/* Product Information */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{request.product.title}</h2>
              
              <div className="space-y-3 mb-6">
                {request.product.sportType && (
                  <div className="flex items-center gap-2 text-gray-700">
                    <Package className="w-5 h-5 text-gray-400" />
                    <span className="font-medium">Sport Type:</span>
                    <span>{request.product.sportType}</span>
                  </div>
                )}
                {request.product.condition && (
                  <div className="flex items-center gap-2 text-gray-700">
                    <span className="font-medium">Condition:</span>
                    <span className="px-3 py-1 bg-gray-100 rounded-full text-sm">
                      {request.product.condition}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-gray-700">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <span className="font-medium">Requested on:</span>
                  <span>{formatDate(request.createdAt)}</span>
                </div>
              </div>

              {request.product.description && (
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-900 mb-2">Product Description</h3>
                  <p className="text-gray-700">{request.product.description}</p>
                </div>
              )}

              {/* Request Description */}
              <div className="border-t border-gray-200 pt-4">
                <h3 className="font-semibold text-gray-900 mb-2">Your Request Description</h3>
                <p className="text-gray-700 bg-gray-50 rounded-lg p-3">{request.description}</p>
              </div>
            </div>

            {/* Donor Information */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Heart className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                Donor Information
              </h2>
              
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                  >
                    {request.donor.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-gray-900">{request.donor.name}</p>
                      <CheckCircle2 className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                    </div>
                    <p className="text-sm text-gray-600">{request.donor.email}</p>
                  </div>
                </div>

                <div className="space-y-2 pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span>{request.donor.email}</span>
                  </div>
                  {request.donor.phoneNumber && (
                    <div className="flex items-center gap-2 text-sm text-gray-700">
                      <Phone className="w-4 h-4 text-gray-400" />
                      <span>{formatPhoneNumber(request.donor.phoneNumber)}</span>
                    </div>
                  )}
                  {request.donor.address && (
                    <div className="flex items-start gap-2 text-sm text-gray-700">
                      <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <span className="break-words">{formatAddress(request.donor.address)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Receiver Information (Your Information) */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-gray-600" />
                Your Information
              </h2>
              
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-gray-700">
                  <span className="font-medium">Name:</span>
                  <span>{request.receiver.name}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <span>{request.receiver.email}</span>
                </div>
                {request.receiver.phoneNumber && (
                  <div className="flex items-center gap-2 text-gray-700">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span>{formatPhoneNumber(request.receiver.phoneNumber)}</span>
                  </div>
                )}
                {request.receiver.address && (
                  <div className="flex items-start gap-2 text-gray-700">
                    <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <span className="break-words">{formatAddress(request.receiver.address)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Contact Donor Button */}
            {request.status === 'accepted' && onNavigateToChat && (
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <button
                  onClick={async () => {
                    if (!request.donor?.id) {
                      alert('Donor information not available')
                      return
                    }

                    try {
                      // Store the request ID so we can return to it
                      if (request.id) {
                        localStorage.setItem('lastDonationRequestId', request.id)
                      }
                      
                      // Create or get conversation with donor
                      const conversationResponse = await apiService.getOrCreateConversation(
                        request.donor.id,
                        'exchange', // relatedEntityType
                        request.product.id // relatedEntityId (donation product ID)
                      )

                      if (conversationResponse.success && onNavigateToChat) {
                        onNavigateToChat({
                          conversationId: conversationResponse.data?.conversation?._id || conversationResponse.data?._id,
                          otherUserId: request.donor.id,
                          otherUserName: request.donor.name,
                          productId: request.product.id,
                          productName: request.product.title
                        })
                      } else {
                        alert('Failed to start conversation. Please try again.')
                      }
                    } catch (err) {
                      console.error('Error creating conversation:', err)
                      const errorMessage = err.response?.data?.error || err.message || 'Failed to contact donor. Please try again.'
                      alert(errorMessage)
                    }
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors"
                >
                  Contact Donor
                </button>
              </div>
            )}

            {/* Pickup/Delivery Information */}
            {request.status === 'accepted' && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <h3 className="font-semibold text-blue-900 mb-3">Next Steps</h3>
                <ul className="space-y-2 text-sm text-blue-800">
                  <li className="flex items-start gap-2">
                    <span className="font-semibold">1.</span>
                    <span>Contact the donor using the information provided above to arrange pickup or delivery.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-semibold">2.</span>
                    <span>Confirm the pickup/delivery location and time with the donor.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-semibold">3.</span>
                    <span>Once you receive the product, you can mark the request as completed.</span>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default DonationRequestDetailPage

