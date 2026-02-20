import { useState, useEffect } from 'react'
import { FaArrowLeft, FaSearch, FaFilter, FaStar, FaUser, FaBox, FaCalendar, FaImage, FaCheckCircle, FaTimes, FaClock, FaTrash, FaExclamationTriangle } from 'react-icons/fa'
import apiService from '../services/api'
import appLogo from '../../assets/app-logo.png'

const AdminReviews = ({ onBack, currentUser }) => {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedReview, setSelectedReview] = useState(null)
  const [showRejectConfirm, setShowRejectConfirm] = useState(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null)
  const [showActionMenu, setShowActionMenu] = useState(null)
  const [processingAction, setProcessingAction] = useState(null)
  const [showSuccessMessage, setShowSuccessMessage] = useState(null)

  useEffect(() => {
    fetchReviews()
  }, [currentPage, filterStatus])

  const fetchReviews = async () => {
    try {
      setLoading(true)
      const params = {
        page: currentPage,
        limit: 20,
      }
      if (filterStatus !== 'all') {
        params.status = filterStatus
      }
      
      const response = await apiService.getAdminReviews(params)
      if (response.success && response.data) {
        setReviews(response.data.reviews || [])
        setTotalPages(response.data.pagination?.pages || 1)
      }
    } catch (error) {
      console.error('Failed to fetch reviews:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredReviews = reviews

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'approved':
        return <span className="px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' }}><FaCheckCircle className="w-3 h-3" style={{ color: 'rgb(34, 197, 94)' }} /> Approved</span>
      case 'rejected':
        return <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium flex items-center gap-1"><FaTimes className="w-3 h-3" /> Rejected</span>
      case 'pending':
        return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium flex items-center gap-1"><FaClock className="w-3 h-3" /> Pending</span>
      default:
        return <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-medium">{status}</span>
    }
  }

  const renderStars = (rating) => {
    if (!rating || rating === 0) {
      return (
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <FaStar
              key={star}
              className="w-4 h-4"
              style={{ color: '#d1d5db' }}
            />
          ))}
          <span className="ml-1 text-sm text-gray-400">(No rating)</span>
        </div>
      )
    }
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <FaStar
            key={star}
            className="w-4 h-4"
            style={star <= rating ? { color: '#fbbf24' } : { color: '#d1d5db' }}
          />
        ))}
        <span className="ml-1 text-sm text-gray-600">({rating})</span>
      </div>
    )
  }

  const handleApprove = async (reviewId) => {
    try {
      setProcessingAction(reviewId)
      const response = await apiService.approveReview(reviewId)
      if (response.success) {
        setShowSuccessMessage({ message: 'Review approved successfully!', type: 'success' })
        setShowActionMenu(null)
        // Update selected review if modal is open
        if (selectedReview && selectedReview._id === reviewId) {
          const updatedReview = { ...selectedReview, status: 'approved' }
          setSelectedReview(updatedReview)
        }
        fetchReviews()
        setTimeout(() => setShowSuccessMessage(null), 3000)
      }
    } catch (error) {
      console.error('Failed to approve review:', error)
      alert('Failed to approve review. Please try again.')
    } finally {
      setProcessingAction(null)
    }
  }

  const handleReject = async (reviewId) => {
    try {
      setProcessingAction(reviewId)
      const response = await apiService.rejectReview(reviewId)
      if (response.success) {
        setShowSuccessMessage({ message: 'Review rejected successfully!', type: 'success' })
        setShowRejectConfirm(null)
        setShowActionMenu(null)
        // Update selected review if modal is open
        if (selectedReview && selectedReview._id === reviewId) {
          const updatedReview = { ...selectedReview, status: 'rejected' }
          setSelectedReview(updatedReview)
        }
        fetchReviews()
        setTimeout(() => setShowSuccessMessage(null), 3000)
      }
    } catch (error) {
      console.error('Failed to reject review:', error)
      alert('Failed to reject review. Please try again.')
    } finally {
      setProcessingAction(null)
    }
  }

  const handleDelete = async (reviewId) => {
    try {
      setProcessingAction(reviewId)
      const response = await apiService.deleteReview(reviewId)
      if (response.success) {
        setShowSuccessMessage({ message: 'Review deleted successfully!', type: 'success' })
        setShowDeleteConfirm(null)
        setShowActionMenu(null)
        // Close modal if this review was selected
        if (selectedReview && selectedReview._id === reviewId) {
          setSelectedReview(null)
        }
        fetchReviews()
        setTimeout(() => setShowSuccessMessage(null), 3000)
      }
    } catch (error) {
      console.error('Failed to delete review:', error)
      alert('Failed to delete review. Please try again.')
    } finally {
      setProcessingAction(null)
    }
  }

  const [showWarnSellerConfirm, setShowWarnSellerConfirm] = useState(null)
  const [showWarnProductConfirm, setShowWarnProductConfirm] = useState(null)
  const [showDeleteSellerConfirm, setShowDeleteSellerConfirm] = useState(null)
  const [showDeleteProductConfirm, setShowDeleteProductConfirm] = useState(null)
  const [warningReason, setWarningReason] = useState('')

  const handleWarnSeller = async (review) => {
    try {
      setProcessingAction(review._id)
      const reason = warningReason || `Bad review (Rating: ${review.rating}/5)`
      const response = await apiService.warnSeller(
        review.product?.seller?._id,
        reason,
        review._id,
        review.product?._id
      )
      if (response.success) {
        setShowSuccessMessage({ 
          message: response.deleted 
            ? `Seller deleted automatically (${response.warnings} warnings)` 
            : `Warning issued. Seller now has ${response.warnings}/3 warnings`,
          type: 'success' 
        })
        setShowWarnSellerConfirm(null)
        setWarningReason('')
        // Update selected review if modal is open
        if (selectedReview && selectedReview._id === review._id) {
          const updatedReview = { 
            ...selectedReview, 
            product: {
              ...selectedReview.product,
              seller: response.deleted ? null : {
                ...selectedReview.product.seller,
                warnings: response.warnings
              }
            }
          }
          setSelectedReview(updatedReview)
        }
        fetchReviews()
        setTimeout(() => setShowSuccessMessage(null), 5000)
      }
    } catch (error) {
      console.error('Failed to warn seller:', error)
      alert('Failed to warn seller. Please try again.')
    } finally {
      setProcessingAction(null)
    }
  }

  const handleWarnProduct = async (review) => {
    try {
      setProcessingAction(review._id)
      const reason = warningReason || `Bad review (Rating: ${review.rating}/5)`
      const response = await apiService.warnProduct(
        review.product?._id,
        reason,
        review._id
      )
      if (response.success) {
        setShowSuccessMessage({ 
          message: response.deleted 
            ? `Product deleted automatically (${response.warnings} warnings)` 
            : `Warning issued. Product now has ${response.warnings}/4 warnings`,
          type: 'success' 
        })
        setShowWarnProductConfirm(null)
        setWarningReason('')
        // Update selected review if modal is open
        if (selectedReview && selectedReview._id === review._id) {
          const updatedReview = { 
            ...selectedReview, 
            product: response.deleted ? null : {
              ...selectedReview.product,
              warnings: response.warnings
            }
          }
          setSelectedReview(updatedReview)
        }
        fetchReviews()
        setTimeout(() => setShowSuccessMessage(null), 5000)
      }
    } catch (error) {
      console.error('Failed to warn product:', error)
      alert('Failed to warn product. Please try again.')
    } finally {
      setProcessingAction(null)
    }
  }

  const handleDeleteSeller = async (review) => {
    try {
      setProcessingAction(review._id)
      const response = await apiService.deleteUser(review.product?.seller?._id)
      if (response.success) {
        setShowSuccessMessage({ message: 'Seller deleted successfully!', type: 'success' })
        setShowDeleteSellerConfirm(null)
        // Update selected review if modal is open
        if (selectedReview && selectedReview._id === review._id) {
          const updatedReview = { 
            ...selectedReview, 
            product: {
              ...selectedReview.product,
              seller: null
            }
          }
          setSelectedReview(updatedReview)
        }
        fetchReviews()
        setTimeout(() => setShowSuccessMessage(null), 3000)
      }
    } catch (error) {
      console.error('Failed to delete seller:', error)
      alert('Failed to delete seller. Please try again.')
    } finally {
      setProcessingAction(null)
    }
  }

  const handleDeleteProduct = async (review) => {
    try {
      setProcessingAction(review._id)
      const response = await apiService.deleteAdminProduct(review.product?._id)
      if (response.success) {
        setShowSuccessMessage({ message: 'Product deleted successfully!', type: 'success' })
        setShowDeleteProductConfirm(null)
        // Update selected review if modal is open
        if (selectedReview && selectedReview._id === review._id) {
          const updatedReview = { 
            ...selectedReview, 
            product: null
          }
          setSelectedReview(updatedReview)
        }
        fetchReviews()
        setTimeout(() => setShowSuccessMessage(null), 3000)
      }
    } catch (error) {
      console.error('Failed to delete product:', error)
      alert('Failed to delete product. Please try again.')
    } finally {
      setProcessingAction(null)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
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
            >
              <FaArrowLeft className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
            </button>
            <div 
              className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity"
              style={{ height: '60px', overflow: 'visible' }}
            >
              <img 
                src={appLogo} 
                alt="SPORTIFY Logo" 
                className="object-contain transition-opacity duration-200"
                style={{ 
                  height: '120px',
                  maxHeight: '130px',
                  maxWidth: '150px',
                  width: 'auto',
                  display: 'block',
                  background: 'transparent',
                  marginTop: '-30px',
                  marginBottom: '-30px',
                  filter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)',
                  WebkitFilter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)'
                }}
                onError={(e) => {
                  e.target.style.display = 'none'
                  const parent = e.target.parentElement
                  if (!parent.querySelector('.logo-fallback')) {
                    const fallback = document.createElement('h1')
                    fallback.className = 'logo-fallback text-2xl font-bold'
                    fallback.textContent = 'SPORTIFY'
                    fallback.style.color = 'rgb(34, 197, 94)'
                    parent.appendChild(fallback)
                  }
                }}
              />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Product Reviews</h1>
              <p className="text-sm text-gray-600">Manage and view all product reviews</p>
            </div>
          </div>
        </div>
      </div>


      {/* Reviews List */}
      <div className="p-6">
        {loading ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 mx-auto mb-4 animate-spin rounded-full border-b-2" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
            <p className="text-gray-500">Loading reviews...</p>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <FaBox className="w-12 h-12 mx-auto mb-4" style={{ color: '#9ca3af' }} />
            <p className="text-gray-600">No reviews found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredReviews.map((review) => (
              <div
                key={review._id}
                className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelectedReview(review)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {/* Customer Info */}
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                        {review.customer?.name?.charAt(0)?.toUpperCase() || 'C'}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{review.customer?.name || 'Customer'}</p>
                        <p className="text-sm text-gray-500">{review.customer?.email || ''}</p>
                      </div>
                      {review.verifiedPurchase && (
                        <span className="px-2 py-1 rounded text-xs font-medium" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' }}>
                          Verified Purchase
                        </span>
                      )}
                    </div>

                    {/* Product and Seller Info */}
                    <div className="mb-3">
                      {/* Product Image Preview */}
                      {review.product?.images && review.product.images.length > 0 && (
                        <div className="mb-2">
                          <img
                            src={review.product.images[0].url || (review.product.images[0].path ? `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}${review.product.images[0].path.startsWith('/') ? review.product.images[0].path : '/' + review.product.images[0].path}` : null)}
                            alt={review.product.title}
                            className="w-20 h-20 object-cover rounded-lg border border-gray-200"
                            onError={(e) => {
                              e.target.src = 'https://via.placeholder.com/80?text=Image'
                            }}
                          />
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                        <FaBox className="w-4 h-4" />
                        <span className="font-medium text-gray-900">{review.product?.title || 'Product'}</span>
                        {review.product?.warnings > 0 && (
                          <span className="px-2 py-0.5 bg-orange-100 text-orange-800 rounded-full text-xs font-medium">
                            {review.product.warnings}/4 Warnings
                          </span>
                        )}
                      </div>
                      {review.product?.seller && (
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <FaUser className="w-4 h-4" />
                          <span>Seller: {review.product.seller.name || 'Unknown'}</span>
                          {review.product.seller.email && (
                            <span className="text-gray-400">({review.product.seller.email})</span>
                          )}
                          {review.product.seller.warnings > 0 && (
                            <span className="px-2 py-0.5 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                              {review.product.seller.warnings}/3 Warnings
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Rating and Comment */}
                    <div className="mb-3">
                      {renderStars(review.rating)}
                    </div>
                    <p className="text-gray-700 mb-3 line-clamp-2">{review.comment}</p>

                    {/* Review Images */}
                    {review.images && review.images.length > 0 && (
                      <div className="flex gap-2 mb-3">
                        {review.images.slice(0, 3).map((img, idx) => (
                          <div key={idx} className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200">
                            <img
                              src={img.url || img.path}
                              alt={`Review image ${idx + 1}`}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src = 'https://via.placeholder.com/64?text=Image'
                              }}
                            />
                          </div>
                        ))}
                        {review.images.length > 3 && (
                          <div className="w-16 h-16 rounded-lg border border-gray-200 bg-gray-100 flex items-center justify-center text-xs text-gray-600">
                            +{review.images.length - 3}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Date and Status */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <FaCalendar className="w-4 h-4" />
                          <span>{formatDate(review.createdAt)}</span>
                        </div>
                        {getStatusBadge(review.status)}
                      </div>
                      
                      {/* Action Buttons */}
                      <div className="relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setShowActionMenu(showActionMenu === review._id ? null : review._id)
                          }}
                          className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          Actions
                        </button>
                        
                        {showActionMenu === review._id && (
                          <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                            {review.status !== 'approved' && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleApprove(review._id)
                                }}
                                disabled={processingAction === review._id}
                                className="w-full px-4 py-2 text-left text-sm text-green-700 hover:bg-green-50 flex items-center gap-2 disabled:opacity-50"
                              >
                                <FaCheckCircle className="w-4 h-4" />
                                Approve Review
                              </button>
                            )}
                            {review.status !== 'rejected' && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setShowRejectConfirm(review._id)
                                  setShowActionMenu(null)
                                }}
                                disabled={processingAction === review._id}
                                className="w-full px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50 flex items-center gap-2 disabled:opacity-50"
                              >
                                <FaTimes className="w-4 h-4" />
                                Reject Review
                              </button>
                            )}
                            {(review.rating <= 2 || review.status === 'rejected') && (
                              <>
                                <div className="border-t border-gray-200 my-1"></div>
                                {review.product?.seller && (
                                  <>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setShowWarnSellerConfirm(review)
                                        setWarningReason(`Bad review (Rating: ${review.rating}/5)`)
                                        setShowActionMenu(null)
                                      }}
                                      className="w-full px-4 py-2 text-left text-sm text-orange-700 hover:bg-orange-50 flex items-center gap-2"
                                    >
                                      <FaExclamationTriangle className="w-4 h-4" />
                                      Warn Seller ({review.product.seller.warnings || 0}/3)
                                    </button>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setShowDeleteSellerConfirm(review)
                                        setShowActionMenu(null)
                                      }}
                                      className="w-full px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50 flex items-center gap-2"
                                    >
                                      <FaTrash className="w-4 h-4" />
                                      Delete Seller
                                    </button>
                                  </>
                                )}
                                {review.product && (
                                  <>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setShowWarnProductConfirm(review)
                                        setWarningReason(`Bad review (Rating: ${review.rating}/5)`)
                                        setShowActionMenu(null)
                                      }}
                                      className="w-full px-4 py-2 text-left text-sm text-orange-700 hover:bg-orange-50 flex items-center gap-2"
                                    >
                                      <FaExclamationTriangle className="w-4 h-4" />
                                      Warn Product ({review.product.warnings || 0}/4)
                                    </button>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setShowDeleteProductConfirm(review)
                                        setShowActionMenu(null)
                                      }}
                                      className="w-full px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50 flex items-center gap-2"
                                    >
                                      <FaTrash className="w-4 h-4" />
                                      Delete Product
                                    </button>
                                  </>
                                )}
                              </>
                            )}
                            <div className="border-t border-gray-200 my-1"></div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                setShowDeleteConfirm(review._id)
                                setShowActionMenu(null)
                              }}
                              disabled={processingAction === review._id}
                              className="w-full px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50 flex items-center gap-2 disabled:opacity-50"
                            >
                              <FaTrash className="w-4 h-4" />
                              Delete Review
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Previous
            </button>
            <span className="px-4 py-2 text-sm text-gray-600">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Reject Confirmation Modal */}
      {showRejectConfirm && (
        <>
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-50"
            onClick={() => setShowRejectConfirm(null)}
          />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div 
              className="bg-white rounded-lg shadow-xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Reject Review?</h2>
                <p className="text-gray-600 mb-4">
                  Are you sure you want to reject this review? This will hide it from public view.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleReject(showRejectConfirm)}
                    disabled={processingAction === showRejectConfirm}
                    className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {processingAction === showRejectConfirm ? 'Processing...' : 'Yes, Reject'}
                  </button>
                  <button
                    onClick={() => setShowRejectConfirm(null)}
                    disabled={processingAction === showRejectConfirm}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <>
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-50"
            onClick={() => setShowDeleteConfirm(null)}
          />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div 
              className="bg-white rounded-lg shadow-xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Delete Review?</h2>
                <p className="text-gray-600 mb-4">
                  Are you sure you want to permanently delete this review? This action cannot be undone.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleDelete(showDeleteConfirm)}
                    disabled={processingAction === showDeleteConfirm}
                    className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {processingAction === showDeleteConfirm ? 'Deleting...' : 'Yes, Delete'}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(null)}
                    disabled={processingAction === showDeleteConfirm}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Warn Seller Confirmation Modal */}
      {showWarnSellerConfirm && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setShowWarnSellerConfirm(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Warn Seller</h2>
                <p className="text-gray-600 mb-4">
                  Seller: <strong>{showWarnSellerConfirm.product?.seller?.name}</strong> ({showWarnSellerConfirm.product?.seller?.warnings || 0}/3 warnings)
                </p>
                <p className="text-sm text-orange-600 mb-4">
                  ⚠️ After 3 warnings, the seller will be automatically deleted.
                </p>
                <textarea
                  value={warningReason}
                  onChange={(e) => setWarningReason(e.target.value)}
                  placeholder="Reason for warning..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4 focus:outline-none focus:border-transparent"
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(249, 115, 22, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = ''
                    e.currentTarget.style.borderColor = ''
                  }}
                  rows="3"
                />
                <div className="flex gap-3">
                  <button
                    onClick={() => handleWarnSeller(showWarnSellerConfirm)}
                    disabled={processingAction === showWarnSellerConfirm._id}
                    className="flex-1 bg-orange-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-orange-700 transition-colors disabled:opacity-50"
                  >
                    {processingAction === showWarnSellerConfirm._id ? 'Processing...' : 'Issue Warning'}
                  </button>
                  <button
                    onClick={() => {
                      setShowWarnSellerConfirm(null)
                      setWarningReason('')
                    }}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Warn Product Confirmation Modal */}
      {showWarnProductConfirm && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setShowWarnProductConfirm(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Warn Product</h2>
                <p className="text-gray-600 mb-4">
                  Product: <strong>{showWarnProductConfirm.product?.title}</strong> ({showWarnProductConfirm.product?.warnings || 0}/4 warnings)
                </p>
                <p className="text-sm text-orange-600 mb-4">
                  ⚠️ After 4 warnings, the product will be automatically deleted.
                </p>
                <textarea
                  value={warningReason}
                  onChange={(e) => setWarningReason(e.target.value)}
                  placeholder="Reason for warning..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4 focus:outline-none focus:border-transparent"
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(249, 115, 22, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = ''
                    e.currentTarget.style.borderColor = ''
                  }}
                  rows="3"
                />
                <div className="flex gap-3">
                  <button
                    onClick={() => handleWarnProduct(showWarnProductConfirm)}
                    disabled={processingAction === showWarnProductConfirm._id}
                    className="flex-1 bg-orange-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-orange-700 transition-colors disabled:opacity-50"
                  >
                    {processingAction === showWarnProductConfirm._id ? 'Processing...' : 'Issue Warning'}
                  </button>
                  <button
                    onClick={() => {
                      setShowWarnProductConfirm(null)
                      setWarningReason('')
                    }}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Delete Seller Confirmation Modal */}
      {showDeleteSellerConfirm && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setShowDeleteSellerConfirm(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Delete Seller?</h2>
                <p className="text-gray-600 mb-4">
                  Are you sure you want to permanently delete <strong>{showDeleteSellerConfirm.product?.seller?.name}</strong>? This will delete all their products and cannot be undone.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleDeleteSeller(showDeleteSellerConfirm)}
                    disabled={processingAction === showDeleteSellerConfirm._id}
                    className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
                  >
                    {processingAction === showDeleteSellerConfirm._id ? 'Deleting...' : 'Yes, Delete Seller'}
                  </button>
                  <button
                    onClick={() => setShowDeleteSellerConfirm(null)}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Delete Product Confirmation Modal */}
      {showDeleteProductConfirm && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setShowDeleteProductConfirm(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Delete Product?</h2>
                <p className="text-gray-600 mb-4">
                  Are you sure you want to permanently delete <strong>{showDeleteProductConfirm.product?.title}</strong>? This action cannot be undone.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleDeleteProduct(showDeleteProductConfirm)}
                    disabled={processingAction === showDeleteProductConfirm._id}
                    className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
                  >
                    {processingAction === showDeleteProductConfirm._id ? 'Deleting...' : 'Yes, Delete Product'}
                  </button>
                  <button
                    onClick={() => setShowDeleteProductConfirm(null)}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Success Message Toast */}
      {showSuccessMessage && (
        <div className="fixed bottom-4 right-4 text-white px-6 py-4 rounded-lg shadow-lg z-50 flex items-center gap-3 animate-slide-up" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
          <FaCheckCircle className="w-5 h-5" />
          <span>{showSuccessMessage.message}</span>
        </div>
      )}

      {/* Review Detail Modal */}
      {selectedReview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedReview(null)}>
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-200 sticky top-0 bg-white">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">Review Details</h2>
                <button
                  onClick={() => setSelectedReview(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <FaTimes className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-6">
              {/* Customer Info */}
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full flex items-center justify-center text-white font-semibold text-xl" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                  {selectedReview.customer?.name?.charAt(0)?.toUpperCase() || 'C'}
                </div>
                <div>
                  <p className="font-semibold text-gray-900 text-lg">{selectedReview.customer?.name || 'Customer'}</p>
                  <p className="text-sm text-gray-500">{selectedReview.customer?.email || ''}</p>
                  {selectedReview.verifiedPurchase && (
                    <span className="inline-block mt-1 px-2 py-1 rounded text-xs font-medium" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' }}>
                      Verified Purchase
                    </span>
                  )}
                </div>
              </div>

              {/* Product and Seller Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <FaBox className="w-5 h-5" style={{ color: '#4b5563' }} />
                  <p className="font-semibold text-gray-900">{selectedReview.product?.title || 'Product'}</p>
                </div>
                {selectedReview.product?.seller && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <FaUser className="w-4 h-4" />
                    <span>Seller: <span className="font-medium">{selectedReview.product.seller.name || 'Unknown'}</span></span>
                    {selectedReview.product.seller.email && (
                      <span className="text-gray-400">({selectedReview.product.seller.email})</span>
                    )}
                  </div>
                )}
              </div>

              {/* Rating */}
              <div>
                <p className="text-sm text-gray-600 mb-2">Rating</p>
                {renderStars(selectedReview.rating)}
              </div>

              {/* Comment */}
              <div>
                <p className="text-sm text-gray-600 mb-2">Review</p>
                <p className="text-gray-900 bg-gray-50 rounded-lg p-4">{selectedReview.comment}</p>
              </div>

              {/* Review Images */}
              {selectedReview.images && selectedReview.images.length > 0 && (
                <div>
                  <p className="text-sm text-gray-600 mb-2 flex items-center gap-2">
                    <FaImage className="w-4 h-4" />
                    Review Images ({selectedReview.images.length})
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    {selectedReview.images.map((img, idx) => (
                      <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200">
                        <img
                          src={img.url || img.path}
                          alt={`Review image ${idx + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.src = 'https://via.placeholder.com/300?text=Image'
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Metadata */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-6 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <FaCalendar className="w-4 h-4" />
                    <span>Submitted: {formatDate(selectedReview.createdAt)}</span>
                  </div>
                  {getStatusBadge(selectedReview.status)}
                </div>
                
                {/* Action Buttons in Modal */}
                <div className="flex flex-wrap gap-2">
                  {selectedReview.status !== 'approved' && (
                    <button
                      onClick={async () => {
                        await handleApprove(selectedReview._id)
                        // Refresh the selected review to update status
                        const updatedReviews = await apiService.getAdminReviews({ page: currentPage, limit: 20, status: filterStatus === 'all' ? '' : filterStatus })
                        if (updatedReviews.success && updatedReviews.data?.reviews) {
                          const updatedReview = updatedReviews.data.reviews.find(r => r._id === selectedReview._id)
                          if (updatedReview) {
                            setSelectedReview(updatedReview)
                          }
                        }
                      }}
                      disabled={processingAction === selectedReview._id}
                      className="px-4 py-2 text-white rounded-lg transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                      onMouseEnter={(e) => {
                        if (processingAction !== selectedReview._id) e.currentTarget.style.backgroundColor = 'rgb(22, 163, 74)'
                      }}
                      onMouseLeave={(e) => {
                        if (processingAction !== selectedReview._id) e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)'
                      }}
                    >
                      <FaCheckCircle className="w-4 h-4" />
                      Approve
                    </button>
                  )}
                  {selectedReview.status !== 'rejected' && (
                    <button
                      onClick={() => {
                        setShowRejectConfirm(selectedReview._id)
                      }}
                      disabled={processingAction === selectedReview._id}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      <FaTimes className="w-4 h-4" />
                      Reject
                    </button>
                  )}
                  {selectedReview.product?.seller && (
                    <>
                      <button
                        onClick={() => {
                          setShowWarnSellerConfirm(selectedReview)
                          setWarningReason(`Bad review (Rating: ${selectedReview.rating}/5)`)
                        }}
                        disabled={processingAction === selectedReview._id || !selectedReview.product?.seller?._id}
                        className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        <FaExclamationTriangle className="w-4 h-4" />
                        Warn Seller ({selectedReview.product.seller.warnings || 0}/3)
                      </button>
                      <button
                        onClick={() => setShowDeleteSellerConfirm(selectedReview)}
                        disabled={processingAction === selectedReview._id || !selectedReview.product?.seller?._id}
                        className="px-4 py-2 bg-red-700 text-white rounded-lg hover:bg-red-800 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        <FaTrash className="w-4 h-4" />
                        Delete Seller
                      </button>
                    </>
                  )}
                  {selectedReview.product && (
                    <>
                      <button
                        onClick={() => {
                          setShowWarnProductConfirm(selectedReview)
                          setWarningReason(`Bad review (Rating: ${selectedReview.rating}/5)`)
                        }}
                        disabled={processingAction === selectedReview._id || !selectedReview.product?._id}
                        className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        <FaExclamationTriangle className="w-4 h-4" />
                        Warn Product ({selectedReview.product.warnings || 0}/4)
                      </button>
                      <button
                        onClick={() => setShowDeleteProductConfirm(selectedReview)}
                        disabled={processingAction === selectedReview._id || !selectedReview.product?._id}
                        className="px-4 py-2 bg-red-700 text-white rounded-lg hover:bg-red-800 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        <FaTrash className="w-4 h-4" />
                        Delete Product
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => {
                      setShowDeleteConfirm(selectedReview._id)
                    }}
                    disabled={processingAction === selectedReview._id}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    <FaTrash className="w-4 h-4" />
                    Delete Review
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminReviews



