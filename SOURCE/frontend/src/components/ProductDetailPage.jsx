import { useState, useEffect, useRef } from 'react'
import useTracking from '../hooks/useTracking'
import AddToCartModal from './AddToCartModal'
import { FaShoppingCart, FaUser, FaSignOutAlt, FaArrowLeft } from 'react-icons/fa'
import apiService from '../services/api'
import { useCart } from '../context/CartContext'
import { getImageUrls, getFirstImageUrl } from '../utils/imageUtils'
import appLogo from '../../assets/app-logo.png'

const ProductDetailPage = ({ productId, onNavigateBack, onNavigateToCart, onNavigateToWriteReview, onNavigateToAccountSettings, onNavigateToVR, onNavigateToCheckout, onContactSeller, onNavigateToProductDetail, onNavigateToProducts }) => {
  const { addToCart, getCartCount } = useCart()
  const { trackEvent, usePageTracking } = useTracking()
  const [showAddToCartModal, setShowAddToCartModal] = useState(false)
  const [activeTab, setActiveTab] = useState('description')
  const [selectedImage, setSelectedImage] = useState(0)
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [cartError, setCartError] = useState(null)
  const [reviews, setReviews] = useState([])
  const [reviewsLoading, setReviewsLoading] = useState(false)
  const [relatedProducts, setRelatedProducts] = useState([])
  const [relatedLoading, setRelatedLoading] = useState(false)
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const profileDropdownRef = useRef(null)

  // Tracking
  usePageTracking(product)
  
  // Fetch product data from API
  useEffect(() => {
    const fetchProduct = async () => {
      if (!productId) {
        setError('Product ID is required')
        setLoading(false)
        return
      }

      // Don't fetch if this looks like an exchange/donation product ID
      // Exchange products should use DonationDetailPage or AuctionDetailPage
      // Regular product IDs are typically shorter MongoDB ObjectIds (24 hex chars)
      // But we can't reliably distinguish, so we'll let the API handle it
      // However, if the fetch fails with 404, we should show a better error

      setLoading(true)
      setError(null)

      try {
        const response = await apiService.getCustomerProduct(productId)
        
        if (response.success && response.data.product) {
          const apiProduct = response.data.product
          
          // Transform API product to frontend format
          const transformedProduct = {
            id: apiProduct._id,
            name: apiProduct.productTitle,
            brand: apiProduct.brand,
            model: apiProduct.productTitle,
            category: apiProduct.category,
            condition: apiProduct.condition === 'new-with-tags' ? 'New with Tags' : 'Pre-owned',
            currentPrice: `$${apiProduct.finalPrice || apiProduct.price}`,
            originalPrice: apiProduct.discount?.value > 0 
              ? `$${apiProduct.price}` 
              : null,
            discount: apiProduct.discount?.value > 0
              ? `${apiProduct.discount.value}% OFF`
              : null,
            rating: apiProduct.averageRating || 0,
            reviews: apiProduct.reviewCount || 0,
            seller: {
              name: apiProduct.seller?.name || apiProduct.sellerId?.fullName || 'Seller',
              email: apiProduct.seller?.email || apiProduct.sellerId?.email,
              verified: apiProduct.seller?.isVerifiedSeller || apiProduct.seller?.isVerified || false,
              rating: 4.5, // Default seller rating
              reviews: 0, // Default seller reviews
            },
            description: apiProduct.description,
            images: getImageUrls(apiProduct.productImages) || [],
            specifications: {
              Brand: apiProduct.brand,
              Category: apiProduct.category,
              Condition: apiProduct.condition === 'new-with-tags' ? 'New with Tags' : 'Pre-owned',
              Price: `$${apiProduct.price}`,
              'Final Price': `$${apiProduct.finalPrice || apiProduct.price}`,
            },
            stock: apiProduct.stock || 0,
            inStock: apiProduct.inStock !== undefined ? apiProduct.inStock : (apiProduct.stock || 0) > 0,
            stockStatus: apiProduct.stockStatus || ((apiProduct.stock || 0) > 0 ? 'in-stock' : 'out-of-stock'),
            price: apiProduct.finalPrice || apiProduct.price, // Store numeric price for cart
            sellerId: apiProduct.sellerId?._id || apiProduct.sellerId?.id || apiProduct.sellerId || null, // Store seller ID for cart (extract ID if object)
            imageUrl: getFirstImageUrl(apiProduct.productImages, null, null) || null, // Store first image URL for cart
          }
          
          setProduct(transformedProduct)
        } else {
          setError(response.error || 'Product not found')
        }
      } catch (err) {
        console.error('Error fetching product:', err)
        // Check if it's a 404 - might be an exchange/donation product
        if (err.response?.status === 404 || err.message?.includes('404') || err.message?.includes('Not found')) {
          setError('Product not found. This might be a donation or exchange product. Please use the appropriate page to view it.')
        } else {
          setError(err.message || 'Failed to load product')
        }
      } finally {
        setLoading(false)
      }
    }

    fetchProduct()
  }, [productId])

  // Fetch reviews when product is loaded
  useEffect(() => {
    if (productId && product) {
      fetchReviews()
    }
  }, [productId, product])

  const fetchReviews = async () => {
    if (!productId) return

    setReviewsLoading(true)
    try {
      const response = await apiService.getProductReviews(productId, {
        page: 1,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      })
      
      if (response.success && response.data?.reviews) {
        setReviews(response.data.reviews)
      }
    } catch (error) {
      console.error('Failed to fetch reviews:', error)
    } finally {
      setReviewsLoading(false)
    }
  }

  // Placeholder product for loading/error states
  const placeholderProduct = {
    id: 1,
    name: 'Loading...',
    brand: '',
    model: '',
    color: '',
    size: '',
    currentPrice: '$0.00',
    originalPrice: '$0.00',
    discount: '',
    rating: 0,
    reviews: 0,
    seller: {
      name: 'Loading...',
      rating: 0,
      reviews: 0,
      verified: false,
    },
    description: `The Adidas Predator Edge.1 FG Football Shoes are designed for professional-level performance on firm ground surfaces. These shoes feature advanced technology to enhance your game:

• **FG (Firm Ground) outsole:** Optimized for natural grass surfaces
• **Dynamic Touchskin technology:** Provides superior ball control and touch
• **Lightweight mesh upper:** Ensures breathability and comfort during extended play
• **Responsive Boost midsole:** Delivers exceptional energy return and cushioning
• **Conti Continental outsole:** Offers excellent traction and stability on firm ground

Perfect for players who demand precision, control, and performance excellence.`,
    specifications: {
      Brand: 'Adidas',
      Model: 'Predator Edge.1 FG',
      Color: 'Black/White',
      Size: '42 (EU)',
      Material: 'Mesh Upper, Rubber Outsole',
      Type: 'Firm Ground (FG)',
      Weight: '220g',
      Gender: 'Unisex',
    },
  }

  useEffect(() => {
    const loadRelated = async () => {
      if (!product || !product.id) return
      setRelatedLoading(true)
      try {
        // Try to get related products by category first
        let resp = null
        if (product.category) {
          resp = await apiService.browseProducts({ category: product.category, limit: 12 })
        }
        
        // If no products found by category, try by brand
        if (!resp || !resp.success || !resp.data?.products || resp.data.products.length === 0) {
          if (product.brand) {
            resp = await apiService.browseProducts({ brand: product.brand, limit: 12 })
          }
        }
        
        // If still no products, get any approved products
        if (!resp || !resp.success || !resp.data?.products || resp.data.products.length === 0) {
          resp = await apiService.browseProducts({ limit: 12 })
        }
        
        if (resp && resp.success && resp.data?.products) {
          const items = resp.data.products
            .filter(p => p._id && String(p._id) !== String(product.id)) // Exclude current product
            .slice(0, 4) // Get top 4
            .map(p => {
              let imageUrl = null
              if (p.productImages && p.productImages.length > 0) {
                const img = p.productImages[0]
                if (img.url) {
                  imageUrl = img.url
                } else if (img.path) {
                  let imagePath = img.path
                  if (imagePath.includes('uploads/products')) {
                    const uploadsIndex = imagePath.indexOf('uploads/products')
                    imagePath = imagePath.substring(uploadsIndex)
                  }
                  if (!imagePath.startsWith('/')) {
                    imagePath = `/${imagePath}`
                  }
                  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
                  imageUrl = `${apiBaseUrl}${imagePath}`
                }
              }
              const priceNum = p.finalPrice ?? p.price ?? 0
              return {
                id: p._id,
                name: p.productTitle || p.name || 'Product',
                price: `$${priceNum.toFixed ? priceNum.toFixed(2) : priceNum}`,
                rating: (p.averageRating && p.averageRating > 0) ? p.averageRating : null,
                imageUrl
              }
            })
          setRelatedProducts(items)
        } else {
          setRelatedProducts([])
        }
      } catch (error) {
        console.error('Failed to load related products:', error)
        setRelatedProducts([])
      } finally {
        setRelatedLoading(false)
      }
    }
    loadRelated()
  }, [product])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false)
      }
    }

    if (showProfileDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showProfileDropdown])

  // Use actual product or placeholder
  const displayProduct = product || placeholderProduct

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-gray-600">Loading product...</div>
      </div>
    )
  }

  // Show error state
  if (error || !product) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Product not found'}</p>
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
            {/* Logo */}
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
                <FaArrowLeft className="h-6 w-6" />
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
                  // Fallback to text if image fails to load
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

            {/* Search Bar */}
            <div className="flex-1 mx-8 max-w-2xl">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && searchQuery.trim()) {
                      trackEvent('search', { metadata: { searchKeyword: searchQuery.trim() } })
                      // We don't have onNavigateToProducts prop exposed here but usually search redirects to products page
                      // If onNavigateToProducts is available in props (it is in the destructured props), we use it
                      if (onNavigateToProducts) {
                         onNavigateToProducts(null, searchQuery.trim())
                      }
                    }
                  }}
                  placeholder="Search products, categories, or brands"
                  className="w-full px-4 py-2 pl-10 pr-10 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
                  style={{
                    borderColor: 'rgb(34, 197, 94)',
                    '--focus-ring-color': 'rgb(34, 197, 94)'
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = 'none'
                    e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                  }}
                />
                <svg
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
            </div>

            {/* Right Icons */}
            <div className="flex items-center gap-4">
              {/* Shopping Cart */}
              <div className="relative cursor-pointer" onClick={onNavigateToCart}>
                <FaShoppingCart 
                  className="h-7 w-7 hover:opacity-80 transition-opacity"
                  style={{ color: 'rgb(34, 197, 94)' }}
                />
                {getCartCount() > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {getCartCount()}
                  </span>
                )}
              </div>

              {/* Profile with Dropdown */}
              <div className="relative" ref={profileDropdownRef}>
                <div className="cursor-pointer" onClick={() => setShowProfileDropdown(!showProfileDropdown)}>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                    <FaUser 
                      className="h-7 w-7"
                      style={{ color: 'rgb(34, 197, 94)' }}
                    />
                  </div>
                </div>

                {/* Dropdown Menu */}
                {showProfileDropdown && (
                  <div className="absolute top-12 right-0 bg-white border border-gray-200 rounded-lg shadow-lg py-2 min-w-[160px] z-50">
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false)
                        if (onNavigateToAccountSettings) {
                          onNavigateToAccountSettings()
                        }
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                    >
                      <FaUser className="w-4 h-4" />
                      Profile
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Left Side - Product Images */}
          <div>
            {/* Main Image */}
            <div className="bg-gray-200 rounded-lg mb-4 h-96 flex items-center justify-center overflow-hidden">
              {displayProduct.images && displayProduct.images.length > 0 ? (
                <img
                  src={displayProduct.images[selectedImage] || displayProduct.images[0]}
                  alt={displayProduct.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none'
                    if (e.target.nextSibling) {
                      e.target.nextSibling.style.display = 'flex'
                    }
                  }}
                />
              ) : null}
              <div className={`${displayProduct.images && displayProduct.images.length > 0 ? 'hidden' : 'flex'} items-center justify-center w-full h-full`}>
                <span className="text-gray-500 text-lg">{displayProduct.name}</span>
              </div>
            </div>

          {/* Thumbnails */}
          <div className="grid grid-cols-4 gap-2">
            {displayProduct.images && displayProduct.images.length > 0 ? (
              displayProduct.images.map((imgUrl, index) => (
                <div
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={`h-20 rounded-lg cursor-pointer border-2 ${
                    selectedImage === index
                      ? ''
                      : 'border-gray-200'
                  } bg-gray-100 overflow-hidden transition-colors`}
                style={selectedImage === index ? { borderColor: 'rgb(34, 197, 94)' } : {}}
                onMouseEnter={(e) => {
                  if (selectedImage !== index) {
                    e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedImage !== index) {
                    e.currentTarget.style.borderColor = ''
                  }
                }}
                >
                  <img
                    src={imgUrl}
                    alt={displayProduct.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none'
                    }}
                  />
                </div>
              ))
            ) : (
              Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-20 rounded-lg border-2 border-gray-200 bg-gray-100 flex items-center justify-center"
                >
                  <span className="text-xs text-gray-500">Image</span>
                </div>
              ))
            )}
          </div>
          </div>

          {/* Right Side - Product Info */}
          <div>
            {/* Product Title */}
            <h1 className="text-3xl font-bold text-gray-800 mb-4">
              {displayProduct.name}
            </h1>

            {/* Rating and Reviews */}
            {(displayProduct.rating > 0 || displayProduct.reviews > 0) && (
              <div className="flex items-center gap-2 mb-4">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <svg
                      key={star}
                      className={`w-5 h-5 ${
                        displayProduct.rating > 0 && star <= Math.floor(displayProduct.rating)
                          ? 'text-yellow-400 fill-current'
                          : 'text-gray-300'
                      }`}
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                {displayProduct.rating > 0 && (
                  <span className="text-sm font-medium text-gray-700">
                    {displayProduct.rating.toFixed(1)}
                  </span>
                )}
                {displayProduct.reviews > 0 && (
                  <>
                    <span className="text-sm text-gray-500">•</span>
                    <span className="text-sm text-gray-500">
                      {displayProduct.reviews} {displayProduct.reviews === 1 ? 'review' : 'reviews'}
                    </span>
                  </>
                )}
              </div>
            )}

            {/* Verified Seller Badge */}
            <div className="flex items-center gap-2 mb-4">
              {displayProduct.seller.verified && (
                <>
                  <div className="flex items-center gap-1">
                    <svg
                      className="w-5 h-5"
                      style={{ color: 'rgb(34, 197, 94)' }}
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span className="text-sm font-medium text-gray-700">
                      Verified Seller
                    </span>
                  </div>
                  <span className="text-sm text-gray-500">•</span>
                </>
              )}
              <span className="text-sm text-gray-500">{displayProduct.condition}</span>
            </div>

            {/* Price */}
            <div className="mb-4">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl font-bold text-gray-900">
                  {displayProduct.currentPrice}
                </span>
                {displayProduct.originalPrice && (
                  <span className="text-xl text-gray-400 line-through">
                    {displayProduct.originalPrice}
                  </span>
                )}
                {displayProduct.discount && (
                  <span className="bg-red-500 text-white text-sm px-2 py-1 rounded">
                    {displayProduct.discount}
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-600">Free Shipping</p>
            </div>

            {/* Stock Status */}
            <div className="mb-4">
              {displayProduct.stockStatus === 'out-of-stock' || !displayProduct.inStock ? (
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="font-semibold">Out of Stock</span>
                </div>
              ) : (
                <div 
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg"
                  style={{
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    color: 'rgb(34, 197, 94)'
                  }}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="font-semibold">In Stock</span>
                  {displayProduct.stock && displayProduct.stock > 0 && (
                    <span className="text-sm">({displayProduct.stock} available)</span>
                  )}
                </div>
              )}
            </div>

            {/* Cart Error Message */}
            {cartError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{cartError}</p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 mb-6">
              <button 
                onClick={() => {
                  if (displayProduct.stockStatus === 'out-of-stock' || !displayProduct.inStock) {
                    return
                  }
                  
                  try {
                    setCartError(null)
                    // Add product to cart with quantity 1
                    addToCart(displayProduct, 1)
                    trackEvent('add_to_cart', { 
                      productId: displayProduct.id, 
                      metadata: { 
                        price: displayProduct.price, 
                        category: displayProduct.category 
                      } 
                    })
                    // Navigate to checkout
                    if (onNavigateToCheckout) {
                      onNavigateToCheckout()
                    }
                  } catch (err) {
                    setCartError(err.message || 'Failed to add product to cart')
                  }
                }}
                disabled={displayProduct.stockStatus === 'out-of-stock' || !displayProduct.inStock}
                className={`flex-1 py-3 px-6 rounded-lg font-medium transition-opacity ${
                  displayProduct.stockStatus === 'out-of-stock' || !displayProduct.inStock
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'text-white hover:opacity-90'
                }`}
                style={displayProduct.stockStatus !== 'out-of-stock' && displayProduct.inStock ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
              >
                Buy Now
              </button>
              <button
                onClick={() => {
                  if (displayProduct.stockStatus === 'out-of-stock' || !displayProduct.inStock) {
                    return
                  }
                  setCartError(null)
                  setShowAddToCartModal(true)
                }}
                disabled={displayProduct.stockStatus === 'out-of-stock' || !displayProduct.inStock}
                className={`flex-1 py-3 px-6 rounded-lg font-medium transition-colors ${
                  displayProduct.stockStatus === 'out-of-stock' || !displayProduct.inStock
                    ? 'bg-gray-100 border-2 border-gray-300 text-gray-400 cursor-not-allowed'
                    : 'bg-white border-2 hover:text-white'
                }`}
                style={displayProduct.stockStatus !== 'out-of-stock' && displayProduct.inStock ? { 
                  borderColor: 'rgb(34, 197, 94)',
                  color: 'rgb(34, 197, 94)'
                } : {}}
                onMouseEnter={(e) => {
                  if (displayProduct.stockStatus !== 'out-of-stock' && displayProduct.inStock) {
                    e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (displayProduct.stockStatus !== 'out-of-stock' && displayProduct.inStock) {
                    e.currentTarget.style.backgroundColor = 'white'
                    e.currentTarget.style.color = 'rgb(34, 197, 94)'
                  }
                }}
              >
                Add to Cart
              </button>
            </div>

            {/* TRY VR Button */}
            <button
              onClick={() => {
                if (onNavigateToVR) {
                  onNavigateToVR(displayProduct)
                }
              }}
              className="w-full bg-white border-2 py-3 px-6 rounded-lg font-medium hover:text-white transition-colors mb-6"
              style={{ 
                borderColor: 'rgb(34, 197, 94)',
                color: 'rgb(34, 197, 94)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'white'
                e.currentTarget.style.color = 'rgb(34, 197, 94)'
              }}
            >
              TRY VR
            </button>

            {/* Seller Information */}
            <div className="border-t border-gray-200 pt-6 mb-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-16 h-16 rounded-full bg-gray-300 flex items-center justify-center">
                  <span className="text-gray-600 font-semibold">
                    {displayProduct.seller.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2)}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-800">
                      {displayProduct.seller.name}
                    </h3>
                    {displayProduct.seller.verified && (
                      <svg
                        className="w-5 h-5 text-green-500"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">
                    {displayProduct.seller.rating} ({displayProduct.seller.reviews} reviews)
                  </p>
                </div>
              </div>
              <button 
                onClick={() => {
                  if (onContactSeller && product) {
                    // Extract seller ID - handle both object and string formats
                    const sellerId = product.sellerId?._id || product.sellerId?.id || product.sellerId || null
                    const sellerName = product.seller?.name || product.sellerId?.fullName || 'Seller'
                    if (sellerId) {
                      onContactSeller(sellerId, sellerName, productId, product.name)
                    }
                  }
                }}
                className="w-full text-white py-2 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                Contact Seller
              </button>
            </div>

            {/* Tabs */}
            <div className="border-t border-gray-200">
              <div className="flex gap-4 mb-4 mt-4">
                {[
                  { id: 'description', label: 'Description' },
                  { id: 'specifications', label: 'Specifications' },
                  { id: 'reviews', label: 'Reviews' },
                  { id: 'shipping', label: 'Shipping' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 font-medium transition-colors ${
                      activeTab === tab.id
                        ? 'border-b-2'
                        : 'text-gray-600 hover:text-gray-800'
                    }`}
                    style={activeTab === tab.id ? { 
                      color: 'rgb(34, 197, 94)',
                      borderColor: 'rgb(34, 197, 94)'
                    } : {}}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <div className="py-4">
                {activeTab === 'description' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-sm font-semibold text-gray-700">
                          Brand:
                        </span>{' '}
                        <span className="text-sm text-gray-600">
                          {displayProduct.brand}
                        </span>
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-gray-700">
                          Model:
                        </span>{' '}
                        <span className="text-sm text-gray-600">
                          {displayProduct.model}
                        </span>
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-gray-700">
                          Category:
                        </span>{' '}
                        <span className="text-sm text-gray-600">
                          {displayProduct.category || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-gray-700">
                          Condition:
                        </span>{' '}
                        <span className="text-sm text-gray-600">
                          {displayProduct.condition}
                        </span>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-800 mb-2">
                        Product Description
                      </h4>
                      <p className="text-gray-600 whitespace-pre-line">
                        {displayProduct.description || 'No description available.'}
                      </p>
                    </div>
                  </div>
                )}

                {activeTab === 'specifications' && (
                  <div className="space-y-3">
                    {displayProduct.specifications && Object.entries(displayProduct.specifications).map(([key, value]) => (
                      <div key={key} className="flex justify-between border-b border-gray-100 pb-2">
                        <span className="font-semibold text-gray-700">{key}:</span>
                        <span className="text-gray-600">{value}</span>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'reviews' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h4 className="text-lg font-semibold text-gray-800">
                        Customer Reviews ({displayProduct.reviews || 0})
                      </h4>
                      <button
                        onClick={onNavigateToWriteReview}
                        className="text-white px-6 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity"
                        style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                      >
                        Write a Review
                      </button>
                    </div>
                    
                    {reviewsLoading ? (
                      <div className="text-center py-8 text-gray-500">
                        Loading reviews...
                      </div>
                    ) : reviews.length === 0 ? (
                      <div className="text-center py-8 text-gray-500 border-t border-gray-200">
                        <p className="mb-4">No reviews yet. Be the first to review this product!</p>
                      </div>
                    ) : (
                      <div className="space-y-6 border-t border-gray-200 pt-6">
                        {reviews.map((review) => (
                          <div key={review._id} className="border-b border-gray-200 pb-6 last:border-b-0">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                                  {review.customerId?.fullName?.charAt(0)?.toUpperCase() || 'C'}
                                </div>
                                <div>
                                  <p className="font-medium text-gray-900">
                                    {review.customerId?.fullName || 'Customer'}
                                  </p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <div className="flex items-center">
                                      {[1, 2, 3, 4, 5].map((star) => (
                                        <svg
                                          key={star}
                                          className={`w-4 h-4 ${
                                            star <= review.rating
                                              ? 'text-yellow-400 fill-current'
                                              : 'text-gray-300'
                                          }`}
                                          fill="currentColor"
                                          viewBox="0 0 20 20"
                                        >
                                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                        </svg>
                                      ))}
                                    </div>
                                    {review.verifiedPurchase && (
                                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">
                                        Verified Purchase
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <span className="text-sm text-gray-500">
                                {new Date(review.createdAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>
                            <p className="text-gray-700 mb-3">{review.comment}</p>
                            {review.images && review.images.length > 0 && (
                              <div className="flex gap-2 mt-3">
                                {review.images.map((img, idx) => (
                                  <img
                                    key={idx}
                                    src={img.url || img.path}
                                    alt={`Review image ${idx + 1}`}
                                    className="w-20 h-20 object-cover rounded-lg border border-gray-200"
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'shipping' && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-semibold text-gray-800 mb-2">
                        Shipping Information
                      </h4>
                      <p className="text-gray-600">
                        Free shipping on all orders. Standard delivery takes 3-5
                        business days.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* You May Also Like Section */}
        <section className="mt-12">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">
            You May Also Like
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedLoading ? (
              <div className="col-span-full text-center py-12 text-gray-500">Loading recommendations...</div>
            ) : relatedProducts.length === 0 ? (
              <div className="col-span-full text-center py-12 text-gray-500">No related products found.</div>
            ) : relatedProducts.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  if (onNavigateToProductDetail) {
                    onNavigateToProductDetail(item.id)
                  }
                }}
                className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
              >
                <div className="h-48 bg-gray-100 flex items-center justify-center overflow-hidden">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none'
                      }}
                    />
                  ) : (
                    <span className="text-gray-400">{item.name}</span>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-gray-800 mb-2">
                    {item.name}
                  </h3>
                  <div className="flex items-center gap-1 mb-2">
                    {[...Array(5)].map((_, i) => {
                      const isFilled = item.rating != null && item.rating > 0 && i < Math.floor(item.rating)
                      return (
                        <svg
                          key={i}
                          className={`w-4 h-4 ${isFilled ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                          viewBox="0 0 20 20"
                        >
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      )
                    })}
                    {item.rating != null && item.rating > 0 ? (
                      <span className="text-sm text-gray-600 ml-1">
                        ({item.rating.toFixed(1)})
                      </span>
                    ) : (
                      <span className="text-sm text-gray-400 ml-1">
                        (No rating)
                      </span>
                    )}
                  </div>
                  <p className="text-xl font-bold text-gray-900">{item.price}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="bg-gray-800 text-white mt-12">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* About SPORTIFY */}
            <div>
              <div style={{ margin: 0, padding: 0, lineHeight: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img 
                  src={appLogo} 
                  alt="SPORTIFY Logo" 
                  className="object-contain"
                  style={{ 
                    height: '180px',
                    maxHeight: '190px',
                    maxWidth: '180px',
                    width: 'auto',
                    display: 'block',
                    background: 'transparent',
                    filter: 'brightness(0) invert(1)',
                    margin: 0,
                    padding: 0
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none'
                    const parent = e.target.parentElement
                    if (!parent.querySelector('.logo-fallback')) {
                      const fallback = document.createElement('h5')
                      fallback.className = 'logo-fallback font-semibold text-white text-2xl'
                      fallback.textContent = 'SPORTIFY'
                      parent.appendChild(fallback)
                    }
                  }}
                />
                <div className="text-white text-sm italic opacity-90" style={{ fontStyle: 'italic', whiteSpace: 'nowrap' }}>
                  "Your passion, our platform"
                </div>
              </div>
              <ul className="space-y-2 text-gray-300 mt-4">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Our Story
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Careers
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Press
                  </a>
                </li>
              </ul>
            </div>

            {/* Help & Support */}
            <div className="flex flex-col">
              <div style={{ height: '180px' }}></div>
              <h5 className="font-semibold mb-4">Help & Support</h5>
              <ul className="space-y-2 text-gray-300">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    FAQs
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Contact Us
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Shipping Info
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div className="flex flex-col">
              <div style={{ height: '180px' }}></div>
              <h5 className="font-semibold mb-4">Legal</h5>
              <ul className="space-y-2 text-gray-300">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Cookie Policy
                  </a>
                </li>
              </ul>
            </div>

            {/* Connect with Us */}
            <div className="flex flex-col">
              <div style={{ height: '180px' }}></div>
              <h5 className="font-semibold mb-4">Connect with Us</h5>
              <div className="flex gap-4 mb-4">
                {/* Facebook */}
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="Facebook"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </a>
                
                {/* Twitter */}
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="Twitter"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                  </svg>
                </a>
                
                {/* Instagram */}
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="Instagram"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                    <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z"/>
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                  </svg>
                </a>
                
                {/* LinkedIn */}
                <a
                  href="#"
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:opacity-80 transition-opacity"
                  aria-label="LinkedIn"
                >
                  <svg className="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                </a>
              </div>
              <div className="flex items-center gap-2 bg-gray-700 px-3 py-2 rounded-lg">
                <svg
                  className="w-5 h-5 text-gray-300"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
                  />
                </svg>
                <select className="bg-gray-700 text-gray-300 border-none text-sm focus:outline-none cursor-pointer">
                  <option>English (US)</option>
                  <option>Spanish</option>
                  <option>French</option>
                  <option>German</option>
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-700 pt-8 text-center text-gray-400">
            <p>© 2024 SPORTIFY. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Add to Cart Modal */}
      <AddToCartModal
        product={displayProduct}
        isOpen={showAddToCartModal}
        onClose={() => {
          setShowAddToCartModal(false)
          setCartError(null)
        }}
        onAddToCart={(product, quantity) => {
          try {
            setCartError(null)
            addToCart(product, quantity)
            trackEvent('add_to_cart', { 
              productId: product.id, 
              metadata: { 
                price: product.price, 
                category: product.category,
                quantity
              } 
            })
          } catch (err) {
            setCartError(err.message || 'Failed to add product to cart')
            // Keep modal open if there's an error
          }
        }}
      />
    </div>
  )
}

export default ProductDetailPage
