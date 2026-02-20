import { useState, useEffect } from 'react'
import { FaArrowLeft, FaCheckCircle, FaTimes, FaClock, FaSearch, FaUser, FaShoppingBag, FaFilter, FaEnvelope, FaPhone, FaCalendar, FaTrash, FaBuilding } from 'react-icons/fa'
import apiService from '../services/api'
import UserReviewModal from './UserReviewModal'
import appLogo from '../../assets/app-logo.png'

const AdminUserManagement = ({ onBack, currentUser }) => {
  const [selectedTab, setSelectedTab] = useState('users') // Default to 'users' tab
  const [selectedUser, setSelectedUser] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterRole, setFilterRole] = useState('all')
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [showSuccessMessage, setShowSuccessMessage] = useState(null)
  const [showRejectConfirm, setShowRejectConfirm] = useState(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [processingAction, setProcessingAction] = useState(null)
  const [users, setUsers] = useState([])
  const [tabCounts, setTabCounts] = useState({
    users: 0, // Customers count
    pending: 0, // Sellers pending
    approved: 0, // Sellers approved
    rejected: 0, // Sellers rejected
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchUsers()
  }, [selectedTab, filterRole])

  // Fetch tab counts separately
  const fetchTabCounts = async () => {
    try {
      // Fetch customers (users tab) - all customers regardless of status
      const [customersRes, pendingRes, approvedRes, rejectedRes] = await Promise.all([
        apiService.getAdminUsers('customer', null), // All customers
        apiService.getAdminUsers('seller', 'pending'), // Only sellers pending
        apiService.getAdminUsers('seller', 'approved'), // Only sellers approved
        apiService.getAdminUsers('seller', 'rejected'), // Only sellers rejected
      ])
      
      setTabCounts({
        users: customersRes.data?.users?.length || 0,
        pending: pendingRes.data?.users?.length || 0,
        approved: approvedRes.data?.users?.length || 0,
        rejected: rejectedRes.data?.users?.length || 0,
      })
    } catch (error) {
      console.error('Failed to fetch counts:', error)
    }
  }

  useEffect(() => {
    fetchTabCounts()
  }, [users]) // Re-fetch when users change

  const fetchUsers = async () => {
    try {
      setLoading(true)
      
      let role = null
      let status = null
      
      // Handle different tabs
      if (selectedTab === 'users') {
        // Users tab: Show all customers (no approval/rejection needed)
        role = 'customer'
        status = null // Get all customers regardless of status
      } else {
        // Pending/Approved/Rejected tabs: Only show sellers
        role = 'seller'
        status = selectedTab // pending, approved, or rejected
      }
      
      // Apply role filter if specified
      if (filterRole !== 'all') {
        // If we're in users tab and filter is set, still show customers
        if (selectedTab === 'users') {
          role = filterRole === 'customer' ? 'customer' : null
        } else {
          // In seller tabs, only allow seller filter
          if (filterRole === 'seller') {
            role = 'seller'
          }
        }
      }
      
      if (import.meta.env.DEV) {
        console.log('🔍 Fetching users:', { activeTab: selectedTab, status, role })
      }
      
      const response = await apiService.getAdminUsers(role, status)
      
      if (import.meta.env.DEV) {
        console.log('📦 API Response:', {
          success: response.success,
          count: response.count,
          usersLength: response.data?.users?.length,
        })
      }
      
      if (response.success && response.data && response.data.users) {
        const usersList = Array.isArray(response.data.users) 
          ? response.data.users 
          : []
        
        if (import.meta.env.DEV) {
          console.log('✅ Users to display:', usersList.length)
      }
      
        setUsers(usersList)
      } else {
        if (import.meta.env.DEV) {
          console.warn('⚠️ No users in response:', response)
        }
        setUsers([])
      }
    } catch (error) {
      console.error('❌ Failed to fetch users:', error)
      alert('Failed to load users. Please try again.')
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  const handleReview = async (userId) => {
    try {
      // First, get user details
      const userResponse = await apiService.getAdminUserById(userId)
      if (!userResponse.success) {
        alert('Failed to load user details.')
        return
      }

      const user = userResponse.data.user
      
      console.log('📋 User data received:', {
        role: user.role,
        sellerVerificationId: user.sellerVerificationId,
        email: user.email
      })
      
      // If user is a seller, always try to fetch seller verification details (includes documents)
      if (user.role === 'seller') {
        // Try to get sellerVerificationId from user object
        let verificationId = user.sellerVerificationId
        
        if (verificationId) {
          try {
            console.log('🔍 Fetching seller verification details for ID:', verificationId)
            const sellerResponse = await apiService.getSellerById(verificationId)
            if (sellerResponse.success) {
              console.log('✅ Seller verification data received:', {
                hasDocuments: !!sellerResponse.data.seller?.documents,
                hasIdProof: !!sellerResponse.data.seller?.documents?.idProof,
                hasBusinessLicense: !!sellerResponse.data.seller?.documents?.businessLicense,
                hasProductPictures: !!sellerResponse.data.seller?.productPictures
              })
              // Merge seller verification data (including documents) with user data
              setSelectedUser({
                ...user,
                sellerVerification: sellerResponse.data.seller,
              })
            } else {
              console.warn('⚠️ Seller verification fetch returned unsuccessful:', sellerResponse)
              setSelectedUser(user)
            }
          } catch (sellerError) {
            console.error('❌ Failed to fetch seller verification details:', sellerError)
            // Still show user data even if seller verification fetch fails
            setSelectedUser(user)
          }
        } else {
          console.warn('⚠️ No sellerVerificationId found for seller:', user.email)
          setSelectedUser(user)
        }
      } else {
        // For non-sellers, just show user data
        setSelectedUser(user)
      }
      
      setShowReviewModal(true)
    } catch (error) {
      console.error('Failed to fetch user details:', error)
      alert('Failed to load user details.')
    }
  }

  const handleApprove = async (userId, notes) => {
    if (import.meta.env.DEV) {
      console.log('🟢 Approving user:', userId)
    }
    
    try {
      const response = await apiService.approveUser(userId, notes)
      
      if (import.meta.env.DEV) {
        console.log('✅ Approval response:', response)
      }
      
      if (response.success) {
        // Close modal first
        setShowReviewModal(false)
        setSelectedUser(null)
        
        // Refresh user list
        if (import.meta.env.DEV) {
          console.log('🔄 Refreshing user list...')
        }
        await fetchUsers()
        
        if (import.meta.env.DEV) {
          console.log('✅ User list refreshed')
        }
        
        // Refresh tab counts
        await fetchTabCounts()
        
        if (import.meta.env.DEV) {
          console.log('✅ Tab counts refreshed')
        }
        
        setShowSuccessMessage({ message: 'User approved successfully!', type: 'success' })
        setTimeout(() => {
          setShowSuccessMessage(null)
        }, 3000)
        
        // Optionally switch to Approved tab to show the newly approved user
        // Uncomment the line below if you want to auto-switch tabs
        // setSelectedTab('approved')
      }
    } catch (error) {
      console.error('❌ Approval error:', error)
      alert('Failed to approve user. Please try again.')
    }
  }

  const handleReject = async (userId, reason, notes) => {
    if (import.meta.env.DEV) {
      console.log('🔴 Rejecting user:', userId)
    }
    
    try {
      setProcessingAction(userId)
      const response = await apiService.rejectUser(userId, reason || 'User rejected by admin', notes)
      
      if (import.meta.env.DEV) {
        console.log('✅ Rejection response:', response)
      }
      
      if (response.success) {
        // Close modals
        setShowReviewModal(false)
        setShowRejectConfirm(null)
        setRejectionReason('')
        setSelectedUser(null)
        
        // Refresh user list
        if (import.meta.env.DEV) {
          console.log('🔄 Refreshing user list...')
        }
        await fetchUsers()
        
        if (import.meta.env.DEV) {
          console.log('✅ User list refreshed')
        }
        
        // Refresh tab counts
        await fetchTabCounts()
        
        if (import.meta.env.DEV) {
          console.log('✅ Tab counts refreshed')
        }
        
        setShowSuccessMessage({ message: 'User rejected successfully!', type: 'success' })
        setTimeout(() => {
          setShowSuccessMessage(null)
        }, 3000)
      }
    } catch (error) {
      console.error('❌ Rejection error:', error)
      alert('Failed to reject user. Please try again.')
    } finally {
      setProcessingAction(null)
    }
  }

  const handleDelete = async (userId) => {
    try {
      setProcessingAction(userId)
      const response = await apiService.deleteUser(userId)
      
      if (response.success) {
        setShowDeleteConfirm(null)
        
        // Refresh user list
        await fetchUsers()
        await fetchTabCounts()
        
        setShowSuccessMessage({ message: 'User deleted successfully!', type: 'success' })
        setTimeout(() => {
          setShowSuccessMessage(null)
        }, 3000)
      }
    } catch (error) {
      console.error('❌ Delete error:', error)
      const errorMessage = error.response?.data?.error || error.message || 'Failed to delete user. Please try again.'
      alert(errorMessage)
    } finally {
      setProcessingAction(null)
    }
  }

  const confirmReject = async () => {
    if (showRejectConfirm) {
      await handleReject(showRejectConfirm.userId, rejectionReason || 'User rejected by admin', '')
    }
  }

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800'
    }
    return badges[status] || 'bg-gray-100 text-gray-800'
  }

  const getStatusIcon = (status) => {
    if (status === 'approved') return <FaCheckCircle className="w-4 h-4" />
    if (status === 'rejected') return <FaTimes className="w-4 h-4" />
    return <FaClock className="w-4 h-4" />
  }

  const getRoleBadge = (role) => {
    return role === 'seller' 
      ? 'bg-blue-100 text-blue-800' 
      : 'bg-purple-100 text-purple-800'
  }

  const getRoleIcon = (role) => {
    return role === 'seller' 
      ? <FaShoppingBag className="w-4 h-4" /> 
      : <FaUser className="w-4 h-4" />
  }

  const filteredUsers = users.filter(user => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      if (!(
        user.fullName?.toLowerCase().includes(query) ||
        user.email?.toLowerCase().includes(query) ||
        user.username?.toLowerCase().includes(query) ||
        user.userId?.toLowerCase().includes(query) ||
        user._id?.toLowerCase().includes(query)
      )) {
        return false
      }
    }
    
    if (filterRole !== 'all') {
      const userRole = user.role || 'customer'
      if (userRole !== filterRole) {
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
                <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
                <p className="text-sm text-gray-500">Manage customers and approve/reject sellers</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Main Content */}
        <div className="flex-1 w-full">
          <div className="p-6">
            {/* Tabs */}
            <div className="flex gap-4 mb-6 border-b border-gray-200">
              {[
                { id: 'users', label: 'Users', count: tabCounts.users, icon: FaUser },
                { id: 'pending', label: 'Pending', count: tabCounts.pending, icon: FaClock },
                { id: 'approved', label: 'Approved', count: tabCounts.approved, icon: FaCheckCircle },
                { id: 'rejected', label: 'Rejected', count: tabCounts.rejected, icon: FaTimes }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSelectedTab(tab.id)
                    setSelectedUser(null)
                  }}
                  className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                    selectedTab === tab.id
                      ? 'border-[rgb(34,197,94)]'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                  style={selectedTab === tab.id ? { color: 'rgb(34, 197, 94)' } : {}}
                >
                  <tab.icon className="w-4 h-4" style={selectedTab === tab.id ? { color: 'rgb(34, 197, 94)' } : {}} />
                  <span className="font-medium">{tab.label}</span>
                  <span 
                    className="px-2 py-1 rounded-full text-xs"
                    style={selectedTab === tab.id 
                      ? { backgroundColor: 'rgba(34, 197, 94, 0.2)', color: 'rgb(34, 197, 94)' }
                      : { backgroundColor: '#f3f4f6', color: '#4b5563' }
                    }
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Filters and Search */}
            <div className="mb-6 flex gap-4">
              <div className="flex-1 relative">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: '#9ca3af' }} />
                <input
                  type="text"
                  placeholder="Search users by name, email, username, or ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent"
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = ''
                    e.currentTarget.style.borderColor = ''
                  }}
                />
              </div>
              <div className="flex items-center gap-2">
                <FaFilter className="w-5 h-5" style={{ color: '#9ca3af' }} />
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent"
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = ''
                    e.currentTarget.style.borderColor = ''
                  }}
                >
                  <option value="all">All Roles</option>
                  <option value="seller">Sellers</option>
                  <option value="customer">Customers</option>
                </select>
              </div>
            </div>

            {/* Users List */}
            <div className="space-y-4">
              {loading ? (
                <div className="text-center py-12">
                  <div className="w-12 h-12 mx-auto mb-4 animate-spin rounded-full border-b-2" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
                  <p className="text-gray-500">Loading users...</p>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-12">
                  <FaUser className="w-12 h-12 mx-auto mb-4" style={{ color: '#9ca3af' }} />
                  <p className="text-gray-500">
                    {selectedTab === 'users' 
                      ? 'No customers found' 
                      : `No ${selectedTab} sellers found`}
                  </p>
                </div>
              ) : (
                filteredUsers.map((user) => {
                  const userRole = user.role || (user.seller ? 'seller' : 'customer')
                  const userName = user.fullName || user.name || user.email || 'Unknown'
                  const userEmail = user.email || 'N/A'
                  
                  return (
                  <div
                      key={user._id}
                    onClick={() => handleReview(user._id || user.userId)}
                    className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 cursor-pointer hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex gap-4 flex-1">
                        <div className="w-16 h-16 rounded-full flex items-center justify-center text-white font-semibold text-xl flex-shrink-0" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                            {userName.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                  <h3 className="font-semibold text-gray-900">{userName}</h3>
                                  <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getRoleBadge(userRole)}`}>
                                    {getRoleIcon(userRole)}
                                    {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
                                </span>
                                </div>
                                <p className="text-sm text-gray-600 mb-2">{userEmail}</p>
                              </div>
                              {/* Only show status badge for sellers, not customers */}
                              {userRole === 'seller' && (
                                <div className="flex items-center gap-2 flex-wrap">
                                  {/* User Approval Status (Account Status) */}
                                  <span 
                                    className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${user.status === 'approved' || user.verificationStatus === 'approved' ? '' : getStatusBadge(user.status || user.verificationStatus || 'pending')}`}
                                    style={user.status === 'approved' || user.verificationStatus === 'approved' 
                                      ? { backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' }
                                      : {}
                                    }
                                  >
                                    {getStatusIcon(user.status || user.verificationStatus || 'pending')}
                                    Account: {(user.status || user.verificationStatus || 'pending').charAt(0).toUpperCase() + (user.status || user.verificationStatus || 'pending').slice(1)}
                                  </span>
                                  {/* Seller Verification Status */}
                                  {(user.sellerVerified || user.isVerified || user.sellerVerificationStatus === 'approved') && (
                                    <span className="px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' }}>
                                      <FaCheckCircle className="w-3 h-3" style={{ color: 'rgb(34, 197, 94)' }} />
                                      Verified Seller
                                    </span>
                                  )}
                                  {user.sellerVerificationStatus === 'pending' && (
                                    <span className="px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 bg-yellow-100 text-yellow-800">
                                      <FaClock className="w-3 h-3" />
                                      Verification Pending
                                    </span>
                                  )}
                                  {!user.sellerVerified && !user.isVerified && user.sellerVerificationStatus !== 'approved' && user.sellerVerificationStatus !== 'pending' && (
                                    <span className="px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 bg-gray-100 text-gray-600">
                                      <FaClock className="w-3 h-3" />
                                      Not Verified
                                    </span>
                                  )}
                                </div>
                              )}
                              {userRole === 'customer' && (
                                <span className="px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 bg-blue-100 text-blue-800">
                                  <FaUser className="w-3 h-3" />
                                  Customer
                                </span>
                              )}
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div className="flex items-center gap-2 text-gray-600">
                              <FaEnvelope className="w-4 h-4" />
                                <span className="truncate">{userEmail}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <FaPhone className="w-4 h-4" />
                              <span>{user.phone || user.phoneNumber?.number || 'N/A'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <FaCalendar className="w-4 h-4" />
                              <span>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : user.submittedAt ? new Date(user.submittedAt).toLocaleDateString() : 'N/A'}</span>
                            </div>
                            {(user.shopName || user.businessName) && (
                              <div className="flex items-center gap-2 text-gray-600">
                                <FaBuilding className="w-4 h-4" />
                                <span className="truncate">{user.shopName || user.businessName}</span>
                              </div>
                            )}
                          </div>
                          <div className="mt-2">
                            <span className="text-xs text-gray-500">ID: {user._id || user.id}</span>
                          </div>
                        </div>
                      </div>
                      {/* Action Buttons */}
                      <div className="flex gap-2 ml-4">
                        {/* Review button for pending sellers */}
                        {selectedTab === 'pending' && userRole === 'seller' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleReview(user._id || user.userId)
                            }}
                            className="px-4 py-2 text-white rounded-lg transition-colors text-sm font-medium"
                            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgb(22, 163, 74)'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)'}
                          >
                            Review
                          </button>
                        )}
                        
                        {/* Reject button for approved users and all users */}
                        {(selectedTab === 'approved' || selectedTab === 'users') && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setShowRejectConfirm({ userId: user._id || user.userId, userName: userName })
                              setRejectionReason('')
                            }}
                            disabled={processingAction === (user._id || user.userId)}
                            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                          >
                            <FaTimes className="w-4 h-4" />
                            {processingAction === (user._id || user.userId) ? 'Processing...' : 'Reject'}
                          </button>
                        )}
                        
                        {/* Delete button for all users */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setShowDeleteConfirm({ userId: user._id || user.userId, userName: userName, userRole: userRole })
                          }}
                          disabled={processingAction === (user._id || user.userId) || userRole === 'admin'}
                          className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                          title={userRole === 'admin' ? 'Cannot delete admin users' : 'Delete user'}
                        >
                          <FaTrash className="w-4 h-4" />
                          {processingAction === (user._id || user.userId) ? 'Processing...' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  </div>
                  )
                })
              )}
            </div>
          </div>
        </div>

        {/* User Review Modal */}
        {showReviewModal && selectedUser && (
          <UserReviewModal
            user={selectedUser}
            onClose={() => {
              setShowReviewModal(false)
              setSelectedUser(null)
            }}
            onApprove={handleApprove}
            onReject={handleReject}
          />
        )}
      </div>

      {/* Reject Confirmation Modal */}
      {showRejectConfirm && (
        <>
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-50"
            onClick={() => {
              setShowRejectConfirm(null)
              setRejectionReason('')
            }}
          />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div 
              className="bg-white rounded-lg shadow-xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Reject User?</h2>
                <p className="text-gray-600 mb-4">
                  Are you sure you want to reject <strong>"{showRejectConfirm.userName}"</strong>? This will change their status to rejected.
                </p>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rejection Reason (Optional)
                  </label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Please provide a reason for rejection..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent"
                    rows="3"
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(239, 68, 68, 0.5)'
                      e.currentTarget.style.borderColor = 'transparent'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = ''
                      e.currentTarget.style.borderColor = ''
                    }}
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={confirmReject}
                    disabled={processingAction === showRejectConfirm.userId}
                    className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {processingAction === showRejectConfirm.userId ? 'Processing...' : 'Yes, Reject User'}
                  </button>
                  <button
                    onClick={() => {
                      setShowRejectConfirm(null)
                      setRejectionReason('')
                    }}
                    disabled={processingAction === showRejectConfirm.userId}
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
                <h2 className="text-xl font-bold text-gray-900 mb-4">Delete User?</h2>
                <p className="text-gray-600 mb-4">
                  Are you sure you want to permanently delete <strong>"{showDeleteConfirm.userName}"</strong> ({showDeleteConfirm.userRole})? This action cannot be undone and will remove the user from the system.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleDelete(showDeleteConfirm.userId)}
                    disabled={processingAction === showDeleteConfirm.userId}
                    className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {processingAction === showDeleteConfirm.userId ? 'Deleting...' : 'Yes, Delete User'}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(null)}
                    disabled={processingAction === showDeleteConfirm.userId}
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

      {/* Success Message Toast */}
      {showSuccessMessage && (
        <div className="fixed bottom-4 right-4 text-white px-6 py-4 rounded-lg shadow-lg z-50 flex items-center gap-3 animate-slide-up" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
          <FaCheckCircle className="w-5 h-5" />
          <span>{showSuccessMessage.message}</span>
        </div>
      )}
    </div>
  )
}

export default AdminUserManagement



