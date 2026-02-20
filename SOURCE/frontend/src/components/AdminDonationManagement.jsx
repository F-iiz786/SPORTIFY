import { useState, useEffect } from 'react'
import { 
  FaArrowLeft,
  FaSearch,
  FaFilter,
  FaTrash,
  FaHeart,
  FaMapMarkerAlt,
  FaEnvelope,
  FaPhone,
  FaUser,
  FaCalendar,
  FaBox,
  FaBuilding,
  FaTimes,
  FaCheckCircle
} from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'
import apiService from '../services/api'
import { getFirstImageUrl } from '../utils/imageUtils'

const AdminDonationManagement = ({ onBack, currentUser }) => {
  const [selectedTab, setSelectedTab] = useState('all') // 'all', 'with', 'without'
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null)
  const [processingAction, setProcessingAction] = useState(null)
  const [donations, setDonations] = useState([])
  const [tabCounts, setTabCounts] = useState({
    all: 0,
    with: 0,
    without: 0
  })
  const [loading, setLoading] = useState(true)
  const [showSuccessMessage, setShowSuccessMessage] = useState(null)

  useEffect(() => {
    fetchDonations()
  }, [selectedTab, statusFilter])

  useEffect(() => {
    fetchTabCounts()
  }, [])

  const fetchTabCounts = async () => {
    try {
      const [allRes, withRes, withoutRes] = await Promise.all([
        apiService.getAdminDonations('all', 'all', 1, 1),
        apiService.getAdminDonations('with', 'all', 1, 1),
        apiService.getAdminDonations('without', 'all', 1, 1)
      ])
      
      setTabCounts({
        all: allRes.data?.total || 0,
        with: withRes.data?.total || 0,
        without: withoutRes.data?.total || 0
      })
    } catch (error) {
      console.error('Failed to fetch counts:', error)
    }
  }

  const fetchDonations = async () => {
    try {
      setLoading(true)
      const charityFilter = selectedTab === 'all' ? 'all' : selectedTab
      const response = await apiService.getAdminDonations(charityFilter, statusFilter, 1, 100)
      
      if (response.success && response.data) {
        setDonations(response.data.donations || [])
      } else {
        setDonations([])
      }
    } catch (error) {
      console.error('Failed to fetch donations:', error)
      setDonations([])
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (donationId) => {
    try {
      setProcessingAction(donationId)
      const response = await apiService.deleteDonation(donationId)
      
      if (response.success) {
        setShowDeleteConfirm(null)
        await fetchDonations()
        await fetchTabCounts()
        
        setShowSuccessMessage({ message: 'Donation deleted successfully!', type: 'success' })
        setTimeout(() => {
          setShowSuccessMessage(null)
        }, 3000)
      }
    } catch (error) {
      console.error('❌ Delete error:', error)
      const errorMessage = error.response?.data?.error || error.message || 'Failed to delete donation. Please try again.'
      alert(errorMessage)
    } finally {
      setProcessingAction(null)
    }
  }

  const getStatusBadge = (status) => {
    const badges = {
      available: '',
      exchanged: 'bg-blue-100 text-blue-800',
      removed: 'bg-red-100 text-red-800'
    }
    if (status === 'available') {
      return { backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' }
    }
    return badges[status] || 'bg-gray-100 text-gray-800'
  }

  const getStatusIcon = (status) => {
    if (status === 'available') return <FaCheckCircle className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
    if (status === 'removed') return <FaTimes className="w-4 h-4" />
    return <FaBox className="w-4 h-4" />
  }

  const filteredDonations = donations.filter(donation => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      if (!(
        donation.title?.toLowerCase().includes(query) ||
        donation.description?.toLowerCase().includes(query) ||
        donation.sportType?.toLowerCase().includes(query) ||
        donation.userId?.fullName?.toLowerCase().includes(query) ||
        donation.userId?.email?.toLowerCase().includes(query) ||
        donation.charityId?.name?.toLowerCase().includes(query) ||
        donation._id?.toLowerCase().includes(query)
      )) {
        return false
      }
    }
    return true
  })

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else {
                    onBack && onBack()
                  }
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="w-5 h-5" />
              </button>
              <img
                src={appLogo}
                alt="SPORTIFY"
                style={{
                  height: '180px',
                  marginTop: '-60px',
                  marginBottom: '-60px',
                  filter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)'
                }}
              />
              <div>
                <p className="text-sm text-gray-500">Manage and overview all donated products</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Main Content */}
        <div className="flex-1 w-full">
          <div className="p-6">
            {/* Success Message */}
            {showSuccessMessage && (
              <div className={`mb-4 p-4 rounded-lg border ${
                showSuccessMessage.type === 'success' 
                  ? '' 
                  : 'bg-red-50 text-red-800 border-red-200'
              }`}
              style={
                showSuccessMessage.type === 'success' 
                  ? { backgroundColor: 'rgba(34, 197, 94, 0.1)', borderColor: 'rgb(34, 197, 94)', color: 'rgb(34, 197, 94)' }
                  : {}
              }>
                {showSuccessMessage.message}
              </div>
            )}

            {/* Tabs */}
            <div className="flex gap-4 mb-6 border-b border-gray-200">
              {[
                { id: 'all', label: 'All Donations', count: tabCounts.all, icon: FaBox },
                { id: 'with', label: 'With Charity', count: tabCounts.with, icon: FaHeart },
                { id: 'without', label: 'Without Charity', count: tabCounts.without, icon: FaTimes }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSelectedTab(tab.id)
                  }}
                  className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                    selectedTab === tab.id
                      ? 'text-gray-900'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                  style={
                    selectedTab === tab.id
                      ? { borderBottomColor: 'rgb(34, 197, 94)', color: 'rgb(34, 197, 94)' }
                      : {}
                  }
                >
                  <tab.icon className="w-4 h-4" />
                  <span className="font-medium">{tab.label}</span>
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    selectedTab === tab.id
                      ? ''
                      : 'bg-gray-100 text-gray-600'
                  }`}
                  style={
                    selectedTab === tab.id
                      ? { backgroundColor: 'rgba(34, 197, 94, 0.2)', color: 'rgb(34, 197, 94)' }
                      : {}
                  }>
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Filters and Search */}
            <div className="mb-6 flex gap-4">
              <div className="flex-1 relative">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search donations by title, description, donor, charity..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent"
                  style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                  onFocus={(e) => {
                    e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.target.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.target.style.boxShadow = ''
                    e.target.style.borderColor = ''
                  }}
                />
              </div>
              <div className="flex items-center gap-2">
                <FaFilter className="w-5 h-5 text-gray-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent"
                  style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                  onFocus={(e) => {
                    e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.target.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.target.style.boxShadow = ''
                    e.target.style.borderColor = ''
                  }}
                >
                  <option value="all">All Status</option>
                  <option value="available">Available</option>
                  <option value="exchanged">Exchanged</option>
                  <option value="removed">Removed</option>
                </select>
              </div>
            </div>

            {/* Donations List */}
            <div className="space-y-4">
              {loading ? (
                <div className="text-center py-12">
                  <FaBox className="w-12 h-12 text-gray-400 mx-auto mb-4 animate-pulse" />
                  <p className="text-gray-500">Loading donations...</p>
                </div>
              ) : filteredDonations.length === 0 ? (
                <div className="text-center py-12">
                  <FaBox className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No donations found</p>
                </div>
              ) : (
                filteredDonations.map((donation) => {
                  const imageUrl = getFirstImageUrl(donation.images, null, '/placeholder-image.png')
                  const donorName = donation.userId?.fullName || 'Unknown'
                  const donorEmail = donation.email || donation.userId?.email || 'N/A'
                  const donorContact = donation.contactNumber || 
                    (donation.userId?.phoneNumber?.number 
                      ? `${donation.userId.phoneNumber.countryCode || ''} ${donation.userId.phoneNumber.number}`.trim()
                      : 'N/A')
                  const location = donation.location || 
                    (donation.userId?.address 
                      ? `${donation.userId.address.city || ''}, ${donation.userId.address.state || ''}`.trim().replace(/^,\s*|,\s*$/g, '')
                      : 'Location not specified')
                  // Get charity name - check multiple possible structures
                  let charityName = null
                  
                  // Check if charityId exists and is not null/undefined
                  if (donation.charityId != null) {
                    // If charityId is populated (object with name property)
                    if (typeof donation.charityId === 'object' && donation.charityId !== null && donation.charityId.name) {
                      charityName = donation.charityId.name
                    } 
                    // If charityId is a string (ObjectId), use charityName field
                    else if (typeof donation.charityId === 'string' && donation.charityName) {
                      charityName = donation.charityName
                    }
                    // If charityId exists but no name in object, check charityName field
                    else if (donation.charityName) {
                      charityName = donation.charityName
                    }
                  }
                  // If no charityId but charityName exists, use it
                  else if (donation.charityName) {
                    charityName = donation.charityName
                  }
                  
                  // Debug logging for troubleshooting
                  if (donation.charityId != null || donation.charityName) {
                    console.log('Donation charity info:', {
                      donationId: donation._id,
                      title: donation.title,
                      charityId: donation.charityId,
                      charityIdType: typeof donation.charityId,
                      charityIdIsObject: typeof donation.charityId === 'object' && donation.charityId !== null,
                      charityIdName: donation.charityId?.name,
                      charityName: donation.charityName,
                      finalCharityName: charityName
                    })
                  }
                  
                  return (
                    <div
                      key={donation._id}
                      className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                    >
                      <div className="flex gap-6">
                        {/* Product Image */}
                        <div className="flex-shrink-0">
                          {imageUrl && imageUrl !== '/placeholder-image.png' ? (
                            <img
                              src={imageUrl}
                              alt={donation.title}
                              className="w-32 h-32 object-cover rounded-lg"
                              onError={(e) => {
                                e.target.src = '/placeholder-image.png'
                              }}
                            />
                          ) : (
                            <div className="w-32 h-32 bg-gray-100 rounded-lg flex items-center justify-center">
                              <FaBox className="w-8 h-8 text-gray-400" />
                            </div>
                          )}
                        </div>

                        {/* Product Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold text-gray-900 mb-1">
                                {donation.title}
                              </h3>
                              <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                                <span className="flex items-center gap-1">
                                  <FaBox className="w-4 h-4" />
                                  {donation.sportType || 'N/A'}
                                </span>
                                <span className="flex items-center gap-1">
                                  <FaCalendar className="w-4 h-4" />
                                  {new Date(donation.createdAt).toLocaleDateString()}
                                </span>
                                <span 
                                  className={`px-2 py-1 rounded-full text-xs font-medium ${typeof getStatusBadge(donation.status) === 'string' ? getStatusBadge(donation.status) : ''}`}
                                  style={typeof getStatusBadge(donation.status) === 'object' ? getStatusBadge(donation.status) : {}}
                                >
                                  <span className="flex items-center gap-1">
                                    {getStatusIcon(donation.status)}
                                    {donation.status || 'N/A'}
                                  </span>
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => setShowDeleteConfirm(donation._id)}
                              disabled={processingAction === donation._id}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                              title="Delete donation"
                            >
                              <FaTrash className="w-5 h-5" />
                            </button>
                          </div>

                          {donation.description && (
                            <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                              {donation.description}
                            </p>
                          )}

                          {/* Donor Information */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                            <div className="flex items-start gap-2 text-sm text-gray-700">
                              <FaUser className="w-4 h-4 mt-0.5 flex-shrink-0" />
                              <span><strong>Donor:</strong> {donorName}</span>
                            </div>
                            <div className="flex items-start gap-2 text-sm text-gray-700">
                              <FaEnvelope className="w-4 h-4 mt-0.5 flex-shrink-0" />
                              <span className="break-words"><strong>Email:</strong> {donorEmail}</span>
                            </div>
                            <div className="flex items-start gap-2 text-sm text-gray-700">
                              <FaPhone className="w-4 h-4 mt-0.5 flex-shrink-0" />
                              <span><strong>Contact:</strong> {donorContact}</span>
                            </div>
                            <div className="flex items-start gap-2 text-sm text-gray-700">
                              <FaMapMarkerAlt className="w-4 h-4 mt-0.5 flex-shrink-0" />
                              <span><strong>Location:</strong> {location}</span>
                            </div>
                          </div>

                          {/* Charity Information */}
                          {charityName ? (
                            <div className="flex items-center gap-2 text-sm px-3 py-2 rounded-lg" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' }}>
                              <FaHeart className="w-4 h-4" />
                              <span><strong>Donated to:</strong> {charityName}</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 text-sm bg-gray-50 text-gray-600 px-3 py-2 rounded-lg">
                              <FaTimes className="w-4 h-4" />
                              <span>No charity selected</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Donation</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to delete this donation? This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(showDeleteConfirm)}
                disabled={processingAction === showDeleteConfirm}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {processingAction === showDeleteConfirm ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminDonationManagement

