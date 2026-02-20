import { useState, useEffect } from 'react'
import { X, ArrowLeft } from 'lucide-react'
import apiService from '../services/api'

const RequestFormModal = ({ productId, productName, donorId, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    address: '',
    description: ''
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [userProfile, setUserProfile] = useState(null)

  // Fetch user profile to pre-fill form
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const userId = localStorage.getItem('sportify_user_id')
        if (userId) {
          const response = await apiService.getProfile(userId)
          if (response.success && response.data) {
            const user = response.data.user || response.data
            setUserProfile(user)
            setFormData(prev => ({
              fullName: prev.fullName || user.fullName || '',
              email: prev.email || user.email || '',
              phoneNumber: prev.phoneNumber || (user.phoneNumber?.number ? `${user.phoneNumber.countryCode || ''} ${user.phoneNumber.number}`.trim() : ''),
              address: prev.address || (user.address ? `${user.address.street || ''}, ${user.address.city || ''}, ${user.address.state || ''}`.trim().replace(/^,\s*|,\s*$/g, '') : ''),
              description: prev.description
            }))
          }
        }
      } catch (err) {
        console.error('Error fetching user profile:', err)
      }
    }
    fetchUserProfile()
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const validate = () => {
    const newErrors = {}
    
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required'
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address'
    }
    
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'Phone number is required'
    }
    
    if (!formData.address.trim()) {
      newErrors.address = 'Address is required'
    }
    
    if (!formData.description.trim()) {
      newErrors.description = 'Please provide a reason for requesting this donation'
    } else if (formData.description.trim().length < 10) {
      newErrors.description = 'Description must be at least 10 characters'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validate()) {
      return
    }

    setLoading(true)
    try {
      const response = await apiService.createDonationRequest({
        productId,
        receiverDetails: {
          fullName: formData.fullName.trim(),
          email: formData.email.trim(),
          phoneNumber: formData.phoneNumber.trim(),
          address: formData.address.trim()
        },
        description: formData.description.trim()
      })

      if (response.success) {
        onSuccess()
      } else {
        alert(response.error || 'Failed to send request. Please try again.')
      }
    } catch (err) {
      console.error('Error creating donation request:', err)
      const errorMessage = err.response?.data?.error || err.message || 'Failed to send request. Please try again.'
      alert(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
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
              <ArrowLeft className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
            </button>
            <h2 className="text-xl font-bold text-gray-900">Request Donation</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Product Info */}
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
          <p className="text-sm text-gray-600 mb-1">Requesting donation for:</p>
          <p className="font-semibold text-gray-900">{productName}</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Full Name */}
          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-1">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              className={`w-full px-4 py-2 border rounded-lg focus:outline-none ${
                errors.fullName ? 'border-red-500' : 'border-gray-300'
              }`}
              onFocus={(e) => {
                if (!errors.fullName) {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none'
                if (!errors.fullName) {
                  e.currentTarget.style.borderColor = '#d1d5db'
                }
              }}
              placeholder="Enter your full name"
            />
            {errors.fullName && (
              <p className="mt-1 text-sm text-red-500">{errors.fullName}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className={`w-full px-4 py-2 border rounded-lg focus:outline-none ${
                errors.email ? 'border-red-500' : 'border-gray-300'
              }`}
              onFocus={(e) => {
                if (!errors.email) {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none'
                if (!errors.email) {
                  e.currentTarget.style.borderColor = '#d1d5db'
                }
              }}
              placeholder="Enter your email address"
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-500">{errors.email}</p>
            )}
          </div>

          {/* Phone Number */}
          <div>
            <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              id="phoneNumber"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleChange}
              className={`w-full px-4 py-2 border rounded-lg focus:outline-none ${
                errors.phoneNumber ? 'border-red-500' : 'border-gray-300'
              }`}
              onFocus={(e) => {
                if (!errors.phoneNumber) {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none'
                if (!errors.phoneNumber) {
                  e.currentTarget.style.borderColor = '#d1d5db'
                }
              }}
              placeholder="Enter your phone number"
            />
            {errors.phoneNumber && (
              <p className="mt-1 text-sm text-red-500">{errors.phoneNumber}</p>
            )}
          </div>

          {/* Address */}
          <div>
            <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
              Address <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="address"
              name="address"
              value={formData.address}
              onChange={handleChange}
              className={`w-full px-4 py-2 border rounded-lg focus:outline-none ${
                errors.address ? 'border-red-500' : 'border-gray-300'
              }`}
              onFocus={(e) => {
                if (!errors.address) {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none'
                if (!errors.address) {
                  e.currentTarget.style.borderColor = '#d1d5db'
                }
              }}
              placeholder="Enter your full address"
            />
            {errors.address && (
              <p className="mt-1 text-sm text-red-500">{errors.address}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Reason for Request <span className="text-red-500">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={4}
              className={`w-full px-4 py-2 border rounded-lg focus:outline-none resize-none ${
                errors.description ? 'border-red-500' : 'border-gray-300'
              }`}
              onFocus={(e) => {
                if (!errors.description) {
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                  e.currentTarget.style.borderColor = 'transparent'
                }
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none'
                if (!errors.description) {
                  e.currentTarget.style.borderColor = '#d1d5db'
                }
              }}
              placeholder="Please explain why you need this donation and how it will help you..."
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-500">{errors.description}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              {formData.description.length} / 500 characters
            </p>
          </div>

          {/* Hidden Fields */}
          <input type="hidden" name="productId" value={productId} />
          <input type="hidden" name="productName" value={productName} />
          <input type="hidden" name="donorId" value={donorId} />

          {/* Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 text-white rounded-lg hover:opacity-90 font-medium transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              disabled={loading}
            >
              {loading ? 'Sending...' : 'Send Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default RequestFormModal

