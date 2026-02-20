import { useState } from 'react'
import { FaTimes, FaCheckCircle, FaArrowLeft } from 'react-icons/fa'
import apiService from '../services/api'

const ProductReviewModal = ({ product, onClose, onApprove, onReject }) => {
  const [rejectionReason, setRejectionReason] = useState('')
  const [approvalNotes, setApprovalNotes] = useState('')
  const [rejectionNotes, setRejectionNotes] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  const handleApproveClick = async () => {
    if (isProcessing) return
    setIsProcessing(true)
    try {
      if (onApprove) {
        await onApprove(product._id, approvalNotes)
      } else {
        await apiService.approveProduct(product._id, approvalNotes)
      }
    } finally {
      setIsProcessing(false)
    }
  }

  const handleRejectClick = async () => {
    if (!rejectionReason.trim()) {
      alert('Please provide a rejection reason')
      return
    }
    if (isProcessing) return
    setIsProcessing(true)
    try {
      if (onReject) {
        await onReject(product._id, rejectionReason, rejectionNotes)
      } else {
        await apiService.rejectProduct(product._id, rejectionReason, rejectionNotes)
      }
    } finally {
      setIsProcessing(false)
    }
  }

  const formatCondition = (condition) => {
    if (condition === 'new-with-tags') return 'New with Tags'
    if (condition === 'pre-owned') return 'Pre-owned'
    return condition
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (window.history.length > 1) {
                  window.history.back()
                } else {
                  onClose()
                }
              }}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              aria-label="Back"
            >
              <FaArrowLeft className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
            </button>
            <h2 className="text-2xl font-bold text-gray-900">Review Product</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <FaTimes className="w-6 h-6" style={{ color: '#6b7280' }} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {/* Product Images */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Product Images</h3>
            {product.productImages && product.productImages.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {product.productImages.map((img, idx) => {
                  const filename = img.filename || img.path?.split('/').pop()
                  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
                  const path = img.path || (filename ? `/uploads/products/${filename}` : null)
                  const imageUrl = img.url || (path ? `${baseUrl}${path.startsWith('/') ? path : `/${path}`}` : null)
                  
                  return (
                    <div key={idx} className="aspect-square bg-gray-100 rounded-lg overflow-hidden relative">
                      {imageUrl ? (
                        <>
                          <img
                            src={imageUrl}
                            alt={`Product ${idx + 1}`}
                            className="w-full h-full object-cover"
                            style={{ borderRadius: '8px' }}
                            onError={(e) => {
                              console.error('❌ Image failed to load in modal:', {
                                url: imageUrl,
                                productId: product._id,
                                imageIndex: idx
                              })
                              e.target.style.display = 'none'
                              const placeholder = e.target.nextElementSibling
                              if (placeholder) {
                                placeholder.style.display = 'flex'
                              }
                            }}
                            onLoad={() => {
                              if (import.meta.env.DEV) {
                                console.log('✅ Modal image loaded:', imageUrl)
                              }
                            }}
                          />
                          <div 
                            className="no-image-placeholder"
                            style={{
                              display: 'none',
                              width: '100%',
                              height: '100%',
                              backgroundColor: '#e5e7eb',
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderRadius: '8px',
                              color: '#6b7280',
                              fontSize: '12px',
                            }}
                          >
                            <p>No Image</p>
                          </div>
                        </>
                      ) : (
                        <div 
                          className="w-full h-full flex items-center justify-center"
                          style={{
                            backgroundColor: '#e5e7eb',
                            borderRadius: '8px',
                            color: '#6b7280',
                            fontSize: '12px',
                          }}
                        >
                          <p>No Image</p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="bg-gray-100 rounded-lg p-12 text-center">
                <p className="text-gray-500">No images available</p>
              </div>
            )}
          </div>

          {/* Product Details */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Product Details</h3>
            <div className="bg-gray-50 rounded-lg p-6 space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-600">Product Title</label>
                <p className="text-gray-900 font-semibold">{product.productTitle}</p>
              </div>
              
              {product.description && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Description</label>
                  <p className="text-gray-700">{product.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">Brand</label>
                  <p className="text-gray-900">{product.brand || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Category</label>
                  <p className="text-gray-900">{product.category || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Condition</label>
                  <p className="text-gray-900">{formatCondition(product.condition) || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Price</label>
                  <p className="text-gray-900">${product.price?.toFixed(2) || '0.00'}</p>
                </div>
                {product.referenceId && (
                  <div>
                    <label className="text-sm font-medium text-gray-600">Reference ID</label>
                    <p className="text-gray-900">{product.referenceId}</p>
                  </div>
                )}
                {product.usageDuration && (
                  <div>
                    <label className="text-sm font-medium text-gray-600">Usage Duration</label>
                    <p className="text-gray-900">{product.usageDuration}</p>
                  </div>
                )}
              </div>

              {product.allowProductExchange && (
                <div className="flex items-center gap-2">
                  <FaCheckCircle className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                  <span className="text-sm text-gray-700">Product exchange allowed</span>
                </div>
              )}

              {product.donateToSportsCharity && (
                <div className="flex items-center gap-2">
                  <FaCheckCircle className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                  <span className="text-sm text-gray-700">Added to auction bid</span>
                </div>
              )}
            </div>
          </div>

          {/* Seller Information */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Seller Information</h3>
            <div className="bg-gray-50 rounded-lg p-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">Seller Name</label>
                  <p className="text-gray-900">{product.sellerName || product.seller?.fullName || 'Unknown'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Seller Email</label>
                  <p className="text-gray-900">{product.sellerEmail || product.seller?.email || 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Approval Section */}
            <div className="space-y-3">
              <h4 className="font-semibold text-gray-900">Approve & Verify</h4>
              <textarea
                placeholder="Add verification notes (optional)..."
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent"
                rows="3"
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = ''
                  e.currentTarget.style.borderColor = ''
                }}
              />
              <button
                className="w-full px-4 py-3 text-white rounded-lg transition-colors font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                onMouseEnter={(e) => {
                  if (!isProcessing) e.currentTarget.style.backgroundColor = 'rgb(22, 163, 74)'
                }}
                onMouseLeave={(e) => {
                  if (!isProcessing) e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)'
                }}
                onClick={handleApproveClick}
                disabled={isProcessing}
              >
                <FaCheckCircle className="w-5 h-5" />
                {isProcessing ? 'Processing...' : 'Approve & Verify'}
              </button>
            </div>

            {/* Rejection Section */}
            <div className="space-y-3">
              <h4 className="font-semibold text-gray-900">Reject</h4>
              <textarea
                placeholder="Rejection reason (required)..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent"
                rows="2"
                required
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(239, 68, 68, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = ''
                  e.currentTarget.style.borderColor = ''
                }}
              />
              <textarea
                placeholder="Additional notes (optional)..."
                value={rejectionNotes}
                onChange={(e) => setRejectionNotes(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent"
                rows="2"
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(239, 68, 68, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = ''
                  e.currentTarget.style.borderColor = ''
                }}
              />
              <button
                className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handleRejectClick}
                disabled={isProcessing || !rejectionReason.trim()}
              >
                <FaTimes className="w-5 h-5" />
                {isProcessing ? 'Processing...' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductReviewModal
