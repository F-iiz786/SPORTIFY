import { useState } from 'react'
import { 
  FaStar, 
  FaCheckCircle, 
  FaExclamationCircle, 
  FaUpload, 
  FaTimesCircle, 
  FaSpinner,
  FaCamera
} from 'react-icons/fa'
import apiService from '../services/api'

const WriteReviewPage = ({ onNavigateBack, onSubmitReview, productId, orderId }) => {
  const [rating, setRating] = useState(0)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [reviewText, setReviewText] = useState('')
  const [photos, setPhotos] = useState([])
  const [errors, setErrors] = useState({
    rating: false,
    comment: false,
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  const handleRatingClick = (value) => {
    setRating(value)
    setErrors((prev) => ({ ...prev, rating: false }))
  }

  const handleReviewChange = (e) => {
    const text = e.target.value
    setReviewText(text)
    if (text.length >= 20) {
      setErrors((prev) => ({ ...prev, comment: false }))
    }
  }

  const handlePhotoUpload = (e, index) => {
    const file = e.target.files[0]
    if (file) {
      if (file.type === 'image/jpeg' || file.type === 'image/png') {
        if (photos.length < 2) {
          const reader = new FileReader()
          reader.onload = (event) => {
            const newPhotos = [...photos]
            newPhotos[index] = {
              file,
              preview: event.target.result,
            }
            setPhotos(newPhotos.slice(0, 2))
          }
          reader.readAsDataURL(file)
        }
      }
    }
  }

  const handleRemovePhoto = (index) => {
    const newPhotos = photos.filter((_, i) => i !== index)
    setPhotos(newPhotos)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const newErrors = {
      rating: rating === 0,
      comment: reviewText.length < 20,
    }
    setErrors(newErrors)

    if (!newErrors.rating && !newErrors.comment) {
      if (!productId) {
        setSubmitError('Product ID is missing. Please try again.')
        return
      }

      setSubmitting(true)
      setSubmitError(null)

      try {
        const reviewData = {
          rating,
          review: reviewText,
          comment: reviewText,
          photos: photos.map((p) => p.file).filter(Boolean),
        }

        const response = await apiService.submitReview(productId, reviewData, orderId)
        
        if (response.success) {
          // Call the callback if provided
          if (onSubmitReview) {
            onSubmitReview(response.data.review)
          }
          // Navigate back
          if (onNavigateBack) {
            onNavigateBack()
          }
        } else {
          setSubmitError(response.error || 'Failed to submit review. Please try again.')
        }
      } catch (error) {
        console.error('Failed to submit review:', error)
        setSubmitError(error.message || 'Failed to submit review. Please try again.')
      } finally {
        setSubmitting(false)
      }
    }
  }

  const handleCancel = () => {
    if (onNavigateBack) {
      onNavigateBack()
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl p-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-2">
              Write a Review
            </h2>
            <p className="text-gray-600">
              Share your experience with this product
            </p>
          </div>
          <div className="flex items-center gap-2" style={{ color: 'rgb(34, 197, 94)' }}>
            <FaCheckCircle className="w-5 h-5" />
            <span className="text-sm font-medium">Verified Purchase</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Overall Rating */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Overall Rating
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => handleRatingClick(value)}
                  onMouseEnter={() => setHoveredRating(value)}
                  onMouseLeave={() => setHoveredRating(0)}
                  className="focus:outline-none"
                >
                  <FaStar
                    className={`w-8 h-8 transition-colors ${
                      value <= (hoveredRating || rating)
                        ? 'text-yellow-400'
                        : 'text-gray-300'
                    }`}
                    style={value <= (hoveredRating || rating) ? { fill: 'currentColor' } : {}}
                  />
                </button>
              ))}
            </div>
            {rating === 0 && (
              <p className="text-sm text-gray-500 mt-2">Select your rating</p>
            )}
            {errors.rating && (
              <div className="flex items-center gap-2 text-red-600 mt-2">
                <FaExclamationCircle className="w-4 h-4" />
                <span className="text-sm">Please rate the product</span>
              </div>
            )}
          </div>

          {/* Your Review */}
          <div>
            <label
              htmlFor="review"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Your Review
            </label>
            <div className="relative">
              <textarea
                id="review"
                value={reviewText}
                onChange={handleReviewChange}
                placeholder="Share your thoughts about this product... (minimum 20 characters)"
                rows={6}
                maxLength={500}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent resize-none transition-colors"
                style={{
                  '--tw-ring-color': 'rgb(34, 197, 94)'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                  e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = ''
                  e.currentTarget.style.boxShadow = ''
                }}
              />
              <div className="absolute bottom-2 right-2 text-xs text-gray-500">
                {reviewText.length}/500
              </div>
            </div>
            {errors.comment && (
              <div className="flex items-center gap-2 text-red-600 mt-2">
                <FaExclamationCircle className="w-4 h-4" />
                <span className="text-sm">
                  Comment must be at least 20 characters
                </span>
              </div>
            )}
          </div>

          {/* Add Photos */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Add Photos <span className="text-gray-500">(Optional)</span>
            </label>
            <div className="grid grid-cols-2 gap-4">
              {[0, 1].map((index) => (
                <div key={index}>
                  {photos[index] ? (
                    <div className="relative">
                      <img
                        src={photos[index].preview}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg border border-gray-300"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(index)}
                        className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors shadow-md"
                        aria-label="Remove photo"
                      >
                        <FaTimesCircle className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="block w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer transition-colors flex flex-col items-center justify-center hover:shadow-md"
                      style={{
                        '--hover-border-color': 'rgb(34, 197, 94)'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = ''
                      }}
                    >
                      <input
                        type="file"
                        accept="image/jpeg,image/png"
                        onChange={(e) => handlePhotoUpload(e, index)}
                        className="hidden"
                        disabled={photos.length >= 2}
                      />
                      <FaCamera className="w-8 h-8 mb-2" style={{ color: 'rgb(34, 197, 94)' }} />
                      <span className="text-sm text-gray-600 font-medium">Upload</span>
                    </label>
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Max 2 images (JPG/PNG)
            </p>
          </div>

          {/* Error Message */}
          {submitError && (
            <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4 flex items-start gap-3">
              <FaExclamationCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-600">{submitError}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-4 pt-4">
            <button
              type="button"
              onClick={handleCancel}
              disabled={submitting}
              className="flex-1 bg-gray-200 text-gray-700 py-3 px-6 rounded-lg font-medium hover:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 text-white py-3 px-6 rounded-lg font-medium transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg flex items-center justify-center gap-2"
              style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              onMouseEnter={(e) => {
                if (!submitting) e.currentTarget.style.opacity = '0.9'
              }}
              onMouseLeave={(e) => {
                if (!submitting) e.currentTarget.style.opacity = '1'
              }}
            >
              {submitting ? (
                <>
                  <FaSpinner className="w-5 h-5 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <FaCheckCircle className="w-5 h-5" />
                  Submit Review
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default WriteReviewPage

