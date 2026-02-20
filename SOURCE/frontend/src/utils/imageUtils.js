/**
 * Utility functions for handling image URLs safely
 * Prevents empty blob URLs and ensures proper image URL construction
 */

/**
 * Get a valid image URL from an image object returned by the API
 * Handles both 'url' and 'path' properties correctly
 * 
 * @param {Object} image - Image object with 'url' or 'path' property
 * @param {string} apiBaseUrl - Base URL for the API (defaults to env var)
 * @returns {string|null} - Valid image URL or null if invalid
 */
export function getImageUrl(image, apiBaseUrl = null) {
  if (!image) return null
  
  // If image is already a string URL, validate and return it
  if (typeof image === 'string') {
    // Reject blob URLs - these should only come from file inputs
    if (image.startsWith('blob:')) {
      console.warn('Image URL is a blob URL, this should not happen for server images:', image)
      return null
    }
    // Return valid HTTP/HTTPS URLs
    if (image.startsWith('http://') || image.startsWith('https://')) {
      return image
    }
    // If it's a relative path, construct full URL
    if (image.startsWith('/')) {
      const baseUrl = apiBaseUrl || import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
      return `${baseUrl}${image}`
    }
    return null
  }
  
  // If image has a 'url' property, use it (but validate it's not a blob URL)
  if (image.url) {
    const url = String(image.url)
    // Reject blob URLs - these should only come from file inputs
    if (url.startsWith('blob:')) {
      console.warn('Image object has blob URL, this should not happen for server images:', image)
      return null
    }
    // Return valid HTTP/HTTPS URLs
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url
    }
  }
  
  // If image has a 'path' property, construct URL from it
  if (image.path) {
    let imagePath = String(image.path)
    
    // Handle path formatting - extract relative path from absolute paths
    if (imagePath.includes('uploads/products')) {
      const uploadsIndex = imagePath.indexOf('uploads/products')
      imagePath = imagePath.substring(uploadsIndex)
    } else if (imagePath.includes('uploads/exchange')) {
      const uploadsIndex = imagePath.indexOf('uploads/exchange')
      imagePath = imagePath.substring(uploadsIndex)
    }
    
    // Ensure path starts with /
    if (!imagePath.startsWith('/')) {
      imagePath = `/${imagePath}`
    }
    
    // Construct full URL
    const baseUrl = apiBaseUrl || import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
    return `${baseUrl}${imagePath}`
  }
  
  // If image has a 'filename' property, construct URL from it
  if (image.filename) {
    const filename = String(image.filename)
    const baseUrl = apiBaseUrl || import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
    
    // Determine upload directory based on context (could be products or exchange)
    // Default to products if not specified
    const uploadDir = image.type === 'exchange' ? 'exchange' : 'products'
    return `${baseUrl}/uploads/${uploadDir}/${filename}`
  }
  
  return null
}

/**
 * Get image URLs from an array of image objects
 * 
 * @param {Array} images - Array of image objects
 * @param {string} apiBaseUrl - Base URL for the API
 * @returns {Array<string>} - Array of valid image URLs
 */
export function getImageUrls(images, apiBaseUrl = null) {
  if (!Array.isArray(images)) return []
  return images.map(img => getImageUrl(img, apiBaseUrl)).filter(Boolean)
}

/**
 * Get the first image URL from an array of image objects
 * 
 * @param {Array} images - Array of image objects
 * @param {string} apiBaseUrl - Base URL for the API
 * @param {string} fallback - Fallback URL if no image found (default: placeholder)
 * @returns {string} - Image URL or fallback
 */
export function getFirstImageUrl(images, apiBaseUrl = null, fallback = '/placeholder-image.png') {
  if (!Array.isArray(images) || images.length === 0) {
    return fallback
  }
  
  const url = getImageUrl(images[0], apiBaseUrl)
  return url || fallback
}

/**
 * Validate that a URL is not a blob URL
 * Blob URLs should only be used for File objects from file inputs
 * 
 * @param {string} url - URL to validate
 * @returns {boolean} - True if URL is valid (not a blob URL)
 */
export function isValidImageUrl(url) {
  if (!url || typeof url !== 'string') return false
  // Reject blob URLs - these should never come from the server
  if (url.startsWith('blob:')) {
    console.warn('Invalid image URL (blob URL detected):', url)
    return false
  }
  // Accept HTTP/HTTPS URLs
  if (url.startsWith('http://') || url.startsWith('https://')) return true
  // Accept relative paths
  if (url.startsWith('/')) return true
  // Reject everything else
  return false
}

/**
 * Safely create a blob URL from a File object
 * Only use this for File objects from file inputs, never for server images
 * 
 * @param {File|Blob} file - File or Blob object to create URL from
 * @returns {string|null} - Blob URL or null if invalid
 */
export function createSafeBlobURL(file) {
  // Only allow File or Blob objects
  if (!(file instanceof File) && !(file instanceof Blob)) {
    console.error('createSafeBlobURL: Expected File or Blob object, got:', typeof file, file)
    return null
  }
  
  // Ensure file has content
  if (file.size === 0) {
    console.warn('createSafeBlobURL: File has zero size, may create empty blob URL')
  }
  
  try {
    return URL.createObjectURL(file)
  } catch (error) {
    console.error('createSafeBlobURL: Failed to create blob URL:', error)
    return null
  }
}

