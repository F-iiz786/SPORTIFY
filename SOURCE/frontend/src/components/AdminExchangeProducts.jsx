import { useState, useEffect } from 'react'
import { ArrowLeft, ArrowLeftRight, CheckCircle2, XCircle, Clock, User, Mail, Package } from 'lucide-react'
import apiService from '../services/api'

const AdminExchangeProducts = ({ onBack }) => {
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedOffer, setSelectedOffer] = useState(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    fetchOffers()
  }, [page])

  const fetchOffers = async () => {
    try {
      setLoading(true)
      const params = { page, limit: 20 }
      const response = await apiService.getAdminExchangeOffers(params)
      if (response.success && response.data) {
        setOffers(response.data.offers || [])
        setTotalPages(response.data.pagination?.pages || 1)
      } else {
        console.error('Failed to fetch exchange offers:', response)
        setOffers([])
      }
    } catch (error) {
      console.error('Failed to fetch exchange offers:', error)
      setOffers([])
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'accepted':
        return (
          <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            Accepted
          </span>
        )
      case 'completed':
      case 'swapped':
        return (
          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            Completed
          </span>
        )
      case 'rejected':
        return (
          <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            Rejected
          </span>
        )
      case 'pending':
        return (
          <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Pending
          </span>
        )
      default:
        return null
    }
  }

  const formatDate = (date) => {
    if (!date) return 'N/A'
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (selectedOffer) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 py-8">
            <button
              onClick={() => {
                if (window.history.length > 1) {
                  window.history.back()
                } else {
                  setSelectedOffer(null)
                }
              }}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Exchange Products
            </button>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Exchange Offer Details</h2>
              {getStatusBadge(selectedOffer.status)}
            </div>

            {/* Users Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <User className="w-5 h-5 text-sportify-green" />
                  Offering User
                </h3>
                <div className="space-y-2">
                  <p className="text-sm">
                    <span className="font-medium">Name:</span> {selectedOffer.fromUserId?.fullName || selectedOffer.senderId?.fullName || 'N/A'}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Email:</span> {selectedOffer.fromUserId?.email || selectedOffer.senderId?.email || 'N/A'}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Role:</span>{' '}
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs capitalize">
                      {selectedOffer.fromUserId?.role || selectedOffer.senderId?.role || 'N/A'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <User className="w-5 h-5 text-sportify-green" />
                  Receiving User
                </h3>
                <div className="space-y-2">
                  <p className="text-sm">
                    <span className="font-medium">Name:</span> {selectedOffer.toUserId?.fullName || selectedOffer.receiverId?.fullName || 'N/A'}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Email:</span> {selectedOffer.toUserId?.email || selectedOffer.receiverId?.email || 'N/A'}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Role:</span>{' '}
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs capitalize">
                      {selectedOffer.toUserId?.role || selectedOffer.receiverId?.role || 'N/A'}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Products Comparison */}
            <div className="mb-8">
              <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <ArrowLeftRight className="w-6 h-6 text-sportify-green" />
                Products Exchange
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Offered Product */}
                <div className="border-2 border-gray-200 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Package className="w-5 h-5 text-blue-600" />
                    Offered Product
                  </h4>
                  {selectedOffer.offeredProductId ? (
                    <>
                      {selectedOffer.offeredProductId.images?.[0] && (() => {
                        const img = selectedOffer.offeredProductId.images[0]
                        const imageUrl = img.url || (img.path ? `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}${img.path.startsWith('/') ? img.path : '/' + img.path}` : null)
                        return imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={selectedOffer.offeredProductId.title}
                            className="w-full h-48 object-cover rounded-lg mb-3"
                            onError={(e) => {
                              e.target.src = 'https://via.placeholder.com/400?text=No+Image'
                            }}
                          />
                        ) : (
                          <div className="w-full h-48 bg-gray-200 rounded-lg mb-3 flex items-center justify-center text-gray-400">
                            No Image
                          </div>
                        )
                      })()}
                      <p className="font-semibold text-gray-900 mb-2">
                        {selectedOffer.offeredProductId.title || 'Product'}
                      </p>
                      {selectedOffer.offeredProductId.description && (
                        <p className="text-sm text-gray-600 mb-2">
                          {selectedOffer.offeredProductId.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {selectedOffer.offeredProductId.sportType && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                            {selectedOffer.offeredProductId.sportType}
                          </span>
                        )}
                        {selectedOffer.offeredProductId.condition && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                            {selectedOffer.offeredProductId.condition}
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="text-gray-500">Product not found</p>
                  )}
                </div>

                {/* Requested Product */}
                <div className="border-2 border-gray-200 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Package className="w-5 h-5 text-green-600" />
                    Requested Product
                  </h4>
                  {selectedOffer.requestedProductId ? (
                    <>
                      {selectedOffer.requestedProductId.images?.[0] && (() => {
                        const img = selectedOffer.requestedProductId.images[0]
                        const imageUrl = img.url || (img.path ? `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}${img.path.startsWith('/') ? img.path : '/' + img.path}` : null)
                        return imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={selectedOffer.requestedProductId.title}
                            className="w-full h-48 object-cover rounded-lg mb-3"
                            onError={(e) => {
                              e.target.src = 'https://via.placeholder.com/400?text=No+Image'
                            }}
                          />
                        ) : (
                          <div className="w-full h-48 bg-gray-200 rounded-lg mb-3 flex items-center justify-center text-gray-400">
                            No Image
                          </div>
                        )
                      })()}
                      <p className="font-semibold text-gray-900 mb-2">
                        {selectedOffer.requestedProductId.title || 'Product'}
                      </p>
                      {selectedOffer.requestedProductId.description && (
                        <p className="text-sm text-gray-600 mb-2">
                          {selectedOffer.requestedProductId.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {selectedOffer.requestedProductId.sportType && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                            {selectedOffer.requestedProductId.sportType}
                          </span>
                        )}
                        {selectedOffer.requestedProductId.condition && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                            {selectedOffer.requestedProductId.condition}
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="text-gray-500">Product not found</p>
                  )}
                </div>
              </div>
            </div>

            {/* Message */}
            {selectedOffer.message && (
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-2">Message</h3>
                <p className="text-gray-700 bg-gray-50 p-4 rounded-lg italic">
                  "{selectedOffer.message}"
                </p>
              </div>
            )}

            {/* Additional Details */}
            <div className="border-t border-gray-200 pt-6">
              <h3 className="font-semibold text-gray-900 mb-4">Additional Details</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Created At</p>
                  <p className="font-medium text-gray-900">{formatDate(selectedOffer.createdAt)}</p>
                </div>
                <div>
                  <p className="text-gray-500">Updated At</p>
                  <p className="font-medium text-gray-900">{formatDate(selectedOffer.updatedAt)}</p>
                </div>
                <div>
                  <p className="text-gray-500">Exchange Type</p>
                  <p className="font-medium text-gray-900 capitalize">
                    {selectedOffer.exchangeType || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">From User Type</p>
                  <p className="font-medium text-gray-900 capitalize">
                    {selectedOffer.fromUserId?.role || 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <button
              onClick={() => {
                if (window.history.length > 1) {
                  window.history.back()
                } else {
                  onBack && onBack()
                }
              }}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Dashboard
            </button>
            <h1 className="text-3xl font-bold text-gray-900">Exchange Products</h1>
            <p className="text-gray-600 mt-2">View confirmed swaps and exchange offers</p>
          </div>
        </div>


        {/* Offers List */}
        {loading ? (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sportify-green mx-auto mb-4"></div>
            <p className="text-gray-600">Loading exchange offers...</p>
          </div>
        ) : offers.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <ArrowLeftRight className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 text-lg">No exchange offers found</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 mb-6">
              {offers.map((offer) => (
                <div
                  key={offer._id}
                  onClick={() => setSelectedOffer(offer)}
                  className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        {getStatusBadge(offer.status)}
                        <span className="text-sm text-gray-500">
                          {formatDate(offer.createdAt)}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-gray-500 mb-1">Offering:</p>
                          <p className="font-semibold text-gray-900">
                            {offer.offeredProductId?.title || offer.offeredProductId || 'Product not found'}
                          </p>
                          <p className="text-sm text-gray-600 mt-1">
                            by {offer.fromUserId?.fullName || offer.senderId?.fullName || 'Unknown'} ({offer.fromUserId?.role || offer.senderId?.role || 'N/A'})
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500 mb-1">Requesting:</p>
                          <p className="font-semibold text-gray-900">
                            {offer.requestedProductId?.title || offer.requestedProductId || 'Product not found'}
                          </p>
                          <p className="text-sm text-gray-600 mt-1">
                            by {offer.toUserId?.fullName || offer.receiverId?.fullName || 'Unknown'} ({offer.toUserId?.role || offer.receiverId?.role || 'N/A'})
                          </p>
                        </div>
                      </div>
                    </div>
                    <ArrowLeftRight className="w-6 h-6 text-sportify-green flex-shrink-0 ml-4" />
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-gray-700">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default AdminExchangeProducts

