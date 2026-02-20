import { useState, useEffect } from 'react'
import apiService from '../services/api'
import { getImageUrls, getFirstImageUrl } from '../utils/imageUtils'
import { Mail, Phone, MapPin, User, Heart, Package, Calendar, CheckCircle2, ArrowLeft } from 'lucide-react'
import RequestFormModal from './RequestFormModal'
import appLogo from '../../assets/app-logo.png'

const DonationDetailPage = ({ 
  donationId, 
  onNavigateBack, 
  onNavigateToChat
}) => {
  const [donation, setDonation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedImage, setSelectedImage] = useState(0)
  const [showRequestModal, setShowRequestModal] = useState(false)

  useEffect(() => {
    if (donationId) {
      fetchDonationDetails()
    }
  }, [donationId])

  const fetchDonationDetails = async () => {
    setLoading(true)
    setError(null)
    try {
      // Fetch single donation product by ID
      const response = await apiService.getExchangeProduct(donationId)
      
      if (response.success && response.data?.product) {
        const donationProduct = response.data.product
        
        if (donationProduct) {
          setDonation({
            id: donationProduct._id,
            title: donationProduct.title,
            description: donationProduct.description,
            sportType: donationProduct.sportType,
            condition: donationProduct.condition,
            location: donationProduct.location || 
              (donationProduct.userId?.address 
                ? `${donationProduct.userId.address.city || ''}, ${donationProduct.userId.address.state || ''}`.trim().replace(/^,\s*|,\s*$/g, '')
                : 'Location not specified'),
            images: getImageUrls(donationProduct.images) || [],
            donor: {
              id: donationProduct.userId?._id || donationProduct.userId?.id || donationProduct.userId || null,
              name: donationProduct.userId?.fullName || 'Unknown',
              email: donationProduct.email || donationProduct.userId?.email || 'N/A',
              contact: donationProduct.contactNumber || 
                (donationProduct.userId?.phoneNumber?.number 
                  ? `${donationProduct.userId.phoneNumber.countryCode || ''} ${donationProduct.userId.phoneNumber.number}`.trim()
                  : 'N/A'),
              address: donationProduct.userId?.address || null
            },
            charity: donationProduct.charityId ? {
              id: donationProduct.charityId._id || donationProduct.charityId,
              name: donationProduct.charityId.name || donationProduct.charityName || 'Unknown Charity',
              description: donationProduct.charityId.description || '',
              image: donationProduct.charityId.imageUrl || ''
            } : null,
            status: donationProduct.status || 'available',
            createdAt: donationProduct.createdAt
          })
        } else {
          setError('Donation product not found')
        }
      } else {
        const errorMsg = response.error || response.message || 'Donation product not found'
        console.error('Failed to fetch donation product:', {
          donationId,
          response,
          error: errorMsg
        })
        setError(errorMsg)
      }
    } catch (err) {
      console.error('Error fetching donation details:', {
        donationId,
        error: err,
        message: err.message,
        response: err.response
      })
      setError(err.message || 'Failed to load donation details. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleContactDonor = async () => {
    if (!donation?.donor?.id) {
      alert('Donor information not available')
      return
    }

    try {
      // Store the donation ID so we can return to it
      if (donation.id) {
        localStorage.setItem('lastDonationDetailId', donation.id)
      }
      
      // Create or get conversation with donor
      // relatedEntityType: 'exchange' for exchange/donation products
      // relatedEntityId: the donation product ID
      const conversationResponse = await apiService.getOrCreateConversation(
        donation.donor.id,
        'exchange', // relatedEntityType
        donation.id // relatedEntityId (donation product ID)
      )

      if (conversationResponse.success && onNavigateToChat) {
        onNavigateToChat({
          conversationId: conversationResponse.data?.conversation?._id || conversationResponse.data?._id,
          otherUserId: donation.donor.id,
          otherUserName: donation.donor.name,
          productId: donation.id,
          productName: donation.title
        })
      } else {
        alert('Failed to start conversation. Please try again.')
      }
    } catch (err) {
      console.error('Error creating conversation:', err)
      const errorMessage = err.response?.data?.error || err.message || 'Failed to contact donor. Please try again.'
      alert(errorMessage)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
          <p className="text-gray-600">Loading donation details...</p>
        </div>
      </div>
    )
  }

  if (error || !donation) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">{error || 'Donation not found'}</p>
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

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 bg-white border-b border-gray-200 z-50">
        <div className="container mx-auto px-4 py-2">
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
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Left Column - Product Images */}
          <div>
            {/* Main Image */}
            <div className="relative bg-gray-100 rounded-lg overflow-hidden mb-4" style={{ aspectRatio: '1/1' }}>
              {donation.images && donation.images.length > 0 ? (
                <>
                  <img
                    src={donation.images[selectedImage] || donation.images[0]}
                    alt={donation.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = '/placeholder-image.png'
                    }}
                  />
                  {donation.images.length > 1 && (
                    <div className="absolute bottom-4 right-4 bg-black/50 text-white px-3 py-1 rounded">
                      {selectedImage + 1}/{donation.images.length}
                    </div>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  {donation.title}
                </div>
              )}
            </div>

            {/* Thumbnail Images */}
            {donation.images && donation.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {donation.images.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors"
                    style={{
                      borderColor: selectedImage === index ? 'rgb(34, 197, 94)' : '#e5e7eb'
                    }}
                    onMouseEnter={(e) => {
                      if (selectedImage !== index) {
                        e.currentTarget.style.borderColor = '#d1d5db'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (selectedImage !== index) {
                        e.currentTarget.style.borderColor = '#e5e7eb'
                      }
                    }}
                  >
                    <img
                      src={img}
                      alt={`${donation.title} ${index + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.src = '/placeholder-image.png'
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column - Product Details */}
          <div>
            {/* Title and Status */}
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{donation.title}</h1>
              <div className="flex items-center gap-3">
                <span 
                  className="px-3 py-1 rounded-full text-sm font-medium"
                  style={{
                    backgroundColor: donation.status === 'available' 
                      ? 'rgba(34, 197, 94, 0.1)' 
                      : donation.status === 'exchanged'
                      ? 'rgba(59, 130, 246, 0.1)'
                      : 'rgba(156, 163, 175, 0.1)',
                    color: donation.status === 'available' 
                      ? 'rgb(34, 197, 94)' 
                      : donation.status === 'exchanged'
                      ? 'rgb(37, 99, 235)'
                      : '#374151'
                  }}
                >
                  {donation.status === 'available' ? 'Available' : donation.status === 'exchanged' ? 'Exchanged' : 'Removed'}
                </span>
                {donation.charity && (
                  <span 
                    className="px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1"
                    style={{
                      backgroundColor: 'rgba(34, 197, 94, 0.1)',
                      color: 'rgb(34, 197, 94)'
                    }}
                  >
                    <Heart className="w-4 h-4" />
                    Donated to {donation.charity.name}
                  </span>
                )}
              </div>
            </div>

            {/* Product Information */}
            <div className="bg-gray-50 rounded-lg p-6 mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Product Information</h2>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Package className="w-5 h-5 text-gray-400" />
                  <div>
                    <span className="text-sm text-gray-500">Sport Type</span>
                    <p className="font-medium text-gray-900">{donation.sportType || 'N/A'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-gray-400" />
                  <div>
                    <span className="text-sm text-gray-500">Condition</span>
                    <p className="font-medium text-gray-900">{donation.condition || 'N/A'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                  <div>
                    <span className="text-sm text-gray-500">Donated On</span>
                    <p className="font-medium text-gray-900">
                      {donation.createdAt ? new Date(donation.createdAt).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric'
                      }) : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Description */}
            {donation.description && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-2">Description</h2>
                <p className="text-gray-600 leading-relaxed">{donation.description}</p>
              </div>
            )}

            {/* Donor Information */}
            <div className="border-t border-gray-200 pt-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Donor Information</h2>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                  >
                    {donation.donor.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-gray-900">{donation.donor.name}</p>
                      <CheckCircle2 className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                    </div>
                    <p className="text-sm text-gray-600">{donation.donor.email}</p>
                  </div>
                </div>
              </div>
              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <Phone className="w-4 h-4 text-gray-400" />
                  <span>{donation.donor.contact}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  <span>{donation.location}</span>
                </div>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={handleContactDonor}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-medium"
                >
                  Contact Donor
                </button>
                <button 
                  onClick={() => setShowRequestModal(true)}
                  className="flex-1 px-4 py-2 text-white rounded-lg hover:opacity-90 text-sm font-medium"
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                >
                  Request Now
                </button>
              </div>
            </div>

            {/* Charity Information */}
            {donation.charity && (
              <div 
                className="rounded-lg p-6 mb-6 border"
                style={{
                  backgroundColor: 'rgba(34, 197, 94, 0.1)',
                  borderColor: 'rgb(34, 197, 94)'
                }}
              >
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Heart className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                  Donated to Charity
                </h2>
                <div className="flex items-start gap-4">
                  {donation.charity.image && (
                    <img
                      src={donation.charity.image}
                      alt={donation.charity.name}
                      className="w-16 h-16 object-cover rounded-lg"
                      onError={(e) => {
                        e.target.style.display = 'none'
                      }}
                    />
                  )}
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">{donation.charity.name}</p>
                    {donation.charity.description && (
                      <p className="text-sm text-gray-600 mt-1">{donation.charity.description}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* Request Form Modal */}
      {showRequestModal && donation && (
        <RequestFormModal
          productId={donation.id}
          productName={donation.title}
          donorId={donation.donor.id}
          onClose={() => setShowRequestModal(false)}
          onSuccess={() => {
            setShowRequestModal(false)
            alert('Request sent successfully!')
          }}
        />
      )}
    </div>
  )
}

export default DonationDetailPage

