import { useState } from 'react'
import { FaTimes, FaCheckCircle, FaUser, FaEnvelope, FaPhone, FaCalendar, FaShoppingBag, FaFileAlt, FaExternalLinkAlt } from 'react-icons/fa'
import apiService from '../services/api'

const UserReviewModal = ({ user, onClose, onApprove, onReject }) => {
  const [approvalNotes, setApprovalNotes] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')
  const [rejectionNotes, setRejectionNotes] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  const handleApproveClick = async () => {
    if (isProcessing) return
    
    setIsProcessing(true)
    try {
      if (onApprove) {
        await onApprove(user._id || user.userId, approvalNotes)
      } else {
        await apiService.approveUser(user._id || user.userId, approvalNotes)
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
        await onReject(user._id || user.userId, rejectionReason, rejectionNotes)
      } else {
        await apiService.rejectUser(user._id || user.userId, rejectionReason, rejectionNotes)
      }
    } finally {
      setIsProcessing(false)
    }
  }

  const getRoleBadge = (role) => {
    return role === 'seller' 
      ? 'bg-blue-100 text-blue-800' 
      : role === 'admin'
      ? 'bg-purple-100 text-purple-800'
      : 'bg-gray-100 text-gray-800'
  }

  const getRoleIcon = (role) => {
    return role === 'seller' 
      ? <FaShoppingBag className="w-4 h-4" /> 
      : <FaUser className="w-4 h-4" />
  }

  const userRole = user.role || 'customer'
  const userName = user.fullName || user.name || user.email || 'Unknown'
  const userEmail = user.email || 'N/A'
  const userPhone = user.phone || user.phoneNumber?.number || 'N/A'
  const phoneCountryCode = user.phoneCountryCode || user.phoneNumber?.countryCode || ''

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Review User</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <FaTimes className="w-6 h-6" style={{ color: '#6b7280' }} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {/* User Header */}
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-200">
            <div className="w-20 h-20 rounded-full flex items-center justify-center text-white font-semibold text-2xl flex-shrink-0" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{userName}</h2>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getRoleBadge(userRole)}`}>
                  {getRoleIcon(userRole)}
                  {userRole === 'customer' ? 'Customer' : userRole === 'seller' ? 'Seller' : 'Admin'}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  user.status === 'approved' ? '' :
                  user.status === 'rejected' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}
                style={user.status === 'approved' ? { backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' } : {}}
              >
                  {user.status || 'pending'}
                </span>
              </div>
            </div>
          </div>

          {/* Personal Information */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <FaUser className="w-5 h-5" />
              Personal Information
            </h3>
            <div className="bg-gray-50 rounded-lg p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600 block mb-1">Full Name</label>
                  <p className="text-gray-900 font-medium">{userName}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600 block mb-1">Email</label>
                  <p className="text-gray-900">{userEmail}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600 block mb-1">Username</label>
                  <p className="text-gray-900">{user.username || userEmail.split('@')[0] || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600 block mb-1">Phone</label>
                  <p className="text-gray-900">{phoneCountryCode ? `${phoneCountryCode} ${userPhone}` : userPhone}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600 block mb-1">Registration Date</label>
                  <p className="text-gray-900">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600 block mb-1">User ID</label>
                  <p className="text-gray-900 font-mono text-sm">{user.userId || user._id || 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Verification Status */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <FaCheckCircle className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
              Verification Status
            </h3>
            <div className="bg-gray-50 rounded-lg p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600 block mb-2">Email Verified</label>
                <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
                      user.emailVerified ? '' : 'bg-red-100 text-red-800'
                    }`}
                    style={user.emailVerified ? { backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' } : {}}
                  >
                    {user.emailVerified ? '✅ Yes' : '❌ No'}
                  </span>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600 block mb-2">Phone Verified</label>
                    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
                      user.phoneVerified ? '' : 'bg-red-100 text-red-800'
                    }`}
                    style={user.phoneVerified ? { backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' } : {}}
                  >
                    {user.phoneVerified ? '✅ Yes' : '❌ No'}
                  </span>
                </div>
                {userRole === 'seller' && (
                  <div>
                    <label className="text-sm font-medium text-gray-600 block mb-2">Seller Verified</label>
                    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
                      user.sellerVerified || user.isVerified ? '' : 'bg-red-100 text-red-800'
                    }`}
                    style={user.sellerVerified || user.isVerified ? { backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' } : {}}
                  >
                      {user.sellerVerified || user.isVerified ? '✅ Yes' : '❌ No'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Seller Verification Documents - Only show for sellers */}
          {userRole === 'seller' && user.sellerVerification && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FaFileAlt className="w-5 h-5" />
                Seller Verification Documents
              </h3>
              <div className="bg-gray-50 rounded-lg p-6 space-y-6">
                {/* Shop Information */}
                <div>
                  <h4 className="text-md font-semibold text-gray-800 mb-3">Shop Information</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-600 block mb-1">Shop Name</label>
                      <p className="text-gray-900">{user.sellerVerification.shopName || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600 block mb-1">Shop Category</label>
                      <p className="text-gray-900">{user.sellerVerification.shopCategory || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600 block mb-1">Business Type</label>
                      <p className="text-gray-900">{user.sellerVerification.businessType || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600 block mb-1">Tax ID</label>
                      <p className="text-gray-900 font-mono text-sm">{user.sellerVerification.taxId || 'N/A'}</p>
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-sm font-medium text-gray-600 block mb-1">Address</label>
                      <p className="text-gray-900">{user.sellerVerification.address || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                {/* ID Proof Document */}
                {user.sellerVerification.documents?.idProof && (
                  <div>
                    <h4 className="text-md font-semibold text-gray-800 mb-3">ID Proof</h4>
                    <div className="bg-white rounded-lg p-4 border border-gray-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <FaFileAlt className="w-8 h-8" style={{ color: '#2563eb' }} />
                          <div>
                            <p className="font-medium text-gray-900">{user.sellerVerification.documents.idProof.filename}</p>
                            <p className="text-sm text-gray-500">
                              Uploaded: {new Date(user.sellerVerification.documents.idProof.uploadedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <a
                          href={user.sellerVerification.documents.idProof.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          <FaExternalLinkAlt className="w-4 h-4" />
                          View Document
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                {/* Business License Document */}
                {user.sellerVerification.documents?.businessLicense && (
                  <div>
                    <h4 className="text-md font-semibold text-gray-800 mb-3">Business License</h4>
                    <div className="bg-white rounded-lg p-4 border border-gray-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <FileText className="w-8 h-8 text-green-600" />
                          <div>
                            <p className="font-medium text-gray-900">{user.sellerVerification.documents.businessLicense.filename}</p>
                            <p className="text-sm text-gray-500">
                              Uploaded: {new Date(user.sellerVerification.documents.businessLicense.uploadedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <a
                          href={user.sellerVerification.documents.businessLicense.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                        >
                          <FaExternalLinkAlt className="w-4 h-4" />
                          View Document
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                {/* CNIC Documents */}
                {(user.sellerVerification.cnicFront || user.sellerVerification.cnicBack) && (
                  <div>
                    <h4 className="text-md font-semibold text-gray-800 mb-3">CNIC Documents</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {user.sellerVerification.cnicFront && (
                        <div className="bg-white rounded-lg p-4 border border-gray-200">
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-medium text-gray-900">CNIC Front</h5>
                            <a
                              href={user.sellerVerification.cnicFront.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-700"
                            >
                              <FaExternalLinkAlt className="w-4 h-4" />
                            </a>
                          </div>
                          <p className="text-sm text-gray-500">{user.sellerVerification.cnicFront.filename}</p>
                        </div>
                      )}
                      {user.sellerVerification.cnicBack && (
                        <div className="bg-white rounded-lg p-4 border border-gray-200">
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-medium text-gray-900">CNIC Back</h5>
                            <a
                              href={user.sellerVerification.cnicBack.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-700"
                            >
                              <FaExternalLinkAlt className="w-4 h-4" />
                            </a>
                          </div>
                          <p className="text-sm text-gray-500">{user.sellerVerification.cnicBack.filename}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Additional Documents */}
                {user.sellerVerification.documents?.additionalDocuments && user.sellerVerification.documents.additionalDocuments.length > 0 && (
                  <div>
                    <h4 className="text-md font-semibold text-gray-800 mb-3">Additional Documents</h4>
                    <div className="space-y-3">
                      {user.sellerVerification.documents.additionalDocuments.map((doc, index) => (
                        <div key={index} className="bg-white rounded-lg p-4 border border-gray-200">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <FaFileAlt className="w-6 h-6" style={{ color: '#4b5563' }} />
                              <div>
                                <p className="font-medium text-gray-900">{doc.filename}</p>
                                {doc.documentType && (
                                  <p className="text-sm text-gray-500">Type: {doc.documentType}</p>
                                )}
                              </div>
                            </div>
                            <a
                              href={doc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                            >
                              <FaExternalLinkAlt className="w-4 h-4" />
                              View
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Shop Images */}
                {user.sellerVerification.shopImages && user.sellerVerification.shopImages.length > 0 && (
                  <div>
                    <h4 className="text-md font-semibold text-gray-800 mb-3">Shop Images</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {user.sellerVerification.shopImages.map((image, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={image.url}
                            alt={image.filename}
                            className="w-full h-32 object-cover rounded-lg border border-gray-200"
                          />
                          <a
                            href={image.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-opacity rounded-lg"
                          >
                            <FaExternalLinkAlt className="w-6 h-6 text-white opacity-0 group-hover:opacity-100" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Product Pictures */}
                {user.sellerVerification.productPictures && user.sellerVerification.productPictures.length > 0 && (
                  <div>
                    <h4 className="text-md font-semibold text-gray-800 mb-3">Product Pictures</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {user.sellerVerification.productPictures.map((image, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={image.url}
                            alt={image.filename}
                            className="w-full h-32 object-cover rounded-lg border border-gray-200"
                          />
                          <a
                            href={image.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-opacity rounded-lg"
                          >
                            <FaExternalLinkAlt className="w-6 h-6 text-white opacity-0 group-hover:opacity-100" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Notes */}
          {user.notes && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Notes</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-gray-700">{user.notes}</p>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Approval Section */}
            <div className="space-y-3">
              <h4 className="font-semibold text-gray-900">Approve User</h4>
              <textarea
                placeholder="Add notes about this approval (optional)..."
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent"
                        onFocus={(e) => {
                          e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                          e.currentTarget.style.borderColor = 'transparent'
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.boxShadow = ''
                          e.currentTarget.style.borderColor = ''
                        }}
                rows="3"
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
                {isProcessing ? 'Processing...' : '✅ Approve User'}
              </button>
            </div>

            {/* Rejection Section */}
            <div className="space-y-3">
              <h4 className="font-semibold text-gray-900">Reject User</h4>
              <textarea
                placeholder="Rejection reason (required)..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent"
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(239, 68, 68, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = ''
                  e.currentTarget.style.borderColor = ''
                }}
                rows="2"
                required
              />
              <textarea
                placeholder="Additional notes (optional)..."
                value={rejectionNotes}
                onChange={(e) => setRejectionNotes(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent"
                onFocus={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(239, 68, 68, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = ''
                  e.currentTarget.style.borderColor = ''
                }}
                rows="2"
              />
              <button
                className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handleRejectClick}
                disabled={isProcessing || !rejectionReason.trim()}
              >
                <FaTimes className="w-5 h-5" />
                {isProcessing ? 'Processing...' : '❌ Reject User'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default UserReviewModal
