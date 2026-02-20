import { useState, useEffect, useRef } from 'react'
import useTracking from '../hooks/useTracking'
import AddToCartModal from './AddToCartModal'
import { useCart } from '../context/CartContext'
import { FaShoppingCart, FaUser, FaSignOutAlt, FaArrowLeft } from 'react-icons/fa'
import apiService from '../services/api'
import { getFirstImageUrl } from '../utils/imageUtils'
import appLogo from '../../assets/app-logo.png'

const ProductListingPage = ({ onNavigateToHome, onNavigateToProductDetail, onNavigateToCart, category, onNavigateToVR, onNavigateToAccountSettings, searchQuery: initialSearchQuery, onNavigateToLiveAuctions, onLogout }) => {
  const { addToCart, getCartCount } = useCart()
  const { trackEvent } = useTracking()
  const [showAddToCartModal, setShowAddToCartModal] = useState(false)
  const [selectedProductForCart, setSelectedProductForCart] = useState(null)
  const [cartItemCount, setCartItemCount] = useState(0)
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const profileDropdownRef = useRef(null)
  const [selectedBrands, setSelectedBrands] = useState([])
  const [selectedConditions, setSelectedConditions] = useState([])
  const [selectedSubcategory, setSelectedSubcategory] = useState(null)
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All Sports') // For dropdown filter
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery || '')
  const [viewMode, setViewMode] = useState('grid') // 'grid' or 'list'
  const [currentPage, setCurrentPage] = useState(1)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [pagination, setPagination] = useState({ total: 0, pages: 0 })
  const [availableCategories, setAvailableCategories] = useState([])
  const [availableBrands, setAvailableBrands] = useState([])
  const [availableConditions, setAvailableConditions] = useState([])

  // Fetch products from API
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true)
      setError(null)
      
      try {
        // Build filters
        const filters = {
          page: currentPage,
          limit: 20,
        }
        
        // Add category filter if provided
        const categoryToUse = category || (selectedCategoryFilter !== 'All Sports' ? selectedCategoryFilter : null)
        if (categoryToUse) {
          filters.category = categoryToUse
        }
        
        // Add brand filter - only send to API if single brand selected
        // Multiple brands will be filtered client-side
        if (selectedBrands.length === 1) {
          filters.brand = selectedBrands[0]
        }
        // If multiple brands selected, don't filter by brand on API side
        // We'll filter client-side instead
        
        // Add price filters (convert to numbers)
        if (minPrice && !isNaN(parseFloat(minPrice))) {
          filters.minPrice = parseFloat(minPrice)
        }
        if (maxPrice && !isNaN(parseFloat(maxPrice))) {
          filters.maxPrice = parseFloat(maxPrice)
        }
        
        // Add condition filter - only send to API if single condition selected
        // Multiple conditions will be filtered client-side
        if (selectedConditions.length === 1) {
          const conditionMap = {
            'New': 'new-with-tags',
            'Used': 'pre-owned',
          }
          const backendCondition = conditionMap[selectedConditions[0]]
          if (backendCondition) {
            filters.condition = backendCondition
          }
        }
        // If multiple conditions selected, don't filter by condition on API side
        // We'll filter client-side instead
        
        // Add search query
        if (searchQuery && searchQuery.trim()) {
          filters.search = searchQuery.trim()
        }
        
        // Call API
        const response = await apiService.browseProducts(filters)
        
        if (response.success) {
          // Transform API products to match frontend format
          const transformedProducts = response.data.products
            .filter((product) => {
              // Filter out ended auctions
              if (product.auction?.isAuction === true) {
                // If auction status is 'ended', exclude it
                if (product.auction.status === 'ended') return false
                // If endTime has passed, exclude it
                if (product.auction.endTime && new Date(product.auction.endTime) < new Date()) return false
              }
              return true
            })
            .map(product => {
              // Handle image URL using utility function
              const imageUrl = getFirstImageUrl(product.productImages, null, null)
              
              // Check if product is an active auction
              const isAuction = product.auction?.isAuction === true && product.auction.status !== 'ended'
              const stockVal = typeof product.stock === 'number' ? product.stock : Number(product.stock || 0)
              const inStockVal = stockVal > 0
              // For auction items, set special status
              const stockStatusVal = isAuction 
                ? 'bidding' 
                : (stockVal > 0 ? 'in-stock' : 'out-of-stock')
              
              // Calculate discount
              const originalPrice = product.price || 0
              const finalPrice = product.finalPrice ?? originalPrice
              const discountValue = product.discount?.value || 0
              const hasDiscount = (discountValue > 0 || finalPrice < originalPrice) && originalPrice > 0
              
              // Calculate discount percentage
              let discountPercent = discountValue
              if (hasDiscount && discountValue === 0 && finalPrice < originalPrice) {
                discountPercent = Math.round(((originalPrice - finalPrice) / originalPrice) * 100)
              }
              
              return {
                id: product._id,
                name: product.productTitle,
                brand: product.brand,
                price: `$${finalPrice.toFixed ? finalPrice.toFixed(2) : finalPrice}`,
                priceNum: finalPrice,
                originalPrice: hasDiscount ? `$${originalPrice.toFixed ? originalPrice.toFixed(2) : originalPrice}` : null,
                discount: hasDiscount ? `-${discountPercent}%` : null,
                addToAuctionBid: product.addToAuctionBid || false,
                rating: product.averageRating ?? null,
                condition: product.condition === 'new-with-tags' ? 'New' : product.condition === 'pre-owned' ? 'Used' : (product.condition || ''),
                imageUrl: imageUrl,
                category: product.category,
                description: product.description,
                seller: product.sellerId?.fullName || 'Seller',
                stock: stockVal,
                inStock: inStockVal,
                stockStatus: stockStatusVal,
                isAuction: isAuction,
              }
            })
          
          setProducts(transformedProducts)
          setPagination(response.data.pagination)
          
          // Always merge brands/conditions with existing ones to preserve all options
          // This ensures checkboxes don't disappear when filters are applied
          setAvailableBrands(prev => {
            const newBrands = Array.from(new Set(transformedProducts.map(p => p.brand).filter(Boolean)))
            const merged = new Set([...prev, ...newBrands])
            return Array.from(merged).sort()
          })
          setAvailableConditions(prev => {
            const newConds = Array.from(new Set(transformedProducts.map(p => p.condition).filter(Boolean)))
            const merged = new Set([...prev, ...newConds])
            return Array.from(merged).sort()
          })
        } else {
          setError(response.error || 'Failed to load products')
          setProducts([])
        }
      } catch (err) {
        console.error('Error fetching products:', err)
        setError(err.message || 'Failed to load products')
        setProducts([])
      } finally {
        setLoading(false)
      }
    }
    
    fetchProducts()
  }, [category, selectedCategoryFilter, selectedBrands, selectedConditions, minPrice, maxPrice, searchQuery, currentPage])
  
  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [category, selectedCategoryFilter, selectedBrands, selectedConditions, minPrice, maxPrice, searchQuery])
  
  // Update search query when initialSearchQuery changes
  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setSearchQuery(initialSearchQuery || '')
    }
  }, [initialSearchQuery])
  
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const resp = await apiService.getCategories()
        const cats = resp?.success ? (resp.data?.categories || []) : []
        setAvailableCategories(cats.map(c => c.name))
      } catch (e) {
        setAvailableCategories([])
      }
    }
    loadCategories()
  }, [])
  
  // Fetch cart count from API
  useEffect(() => {
    const fetchCartCount = async () => {
      try {
        const token = localStorage.getItem('sportify_token')
        const uid = localStorage.getItem('sportify_user_id')
        if (!token && !uid) {
          setCartItemCount(0)
          return
        }
        
        const response = await apiService.getCart()
        if (response.success && response.data?.cart) {
          const cart = response.data.cart
          const items = cart.items || []
          // Count the number of items (not quantities)
          const itemCount = items.length
          setCartItemCount(itemCount)
        } else {
          setCartItemCount(0)
        }
      } catch (error) {
        console.error('Failed to fetch cart:', error)
        setCartItemCount(0)
      }
    }
    
    fetchCartCount()
    // Refresh cart count every 5 seconds to keep it updated
    const interval = setInterval(fetchCartCount, 5000)
    return () => clearInterval(interval)
  }, [])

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
  
  // Get unique subcategories from loaded products (for display)
  const getSubcategories = () => {
    if (!category) return []
    // Extract subcategories from products if needed
    // For now, return empty array as backend doesn't have subcategories
    return []
  }

  const currentSubcategories = category ? getSubcategories() : []
  
  // Apply client-side filters
  const applyClientFilters = (productList) => {
    return productList.filter(product => {
      // Filter out products with known broken images or specific problematic items
      if (product.name === 'Elite Carbon Fiber Bicycle') return false
      
      // Filter by brand (client-side for multiple selections)
      if (selectedBrands.length > 0) {
        if (!selectedBrands.includes(product.brand)) {
          return false
        }
      }
      
      // Filter by condition (client-side for multiple selections)
      if (selectedConditions.length > 0) {
        if (!selectedConditions.includes(product.condition)) {
          return false
        }
      }
      
      // Filter by price (client-side as backup/refinement)
      const productPrice = product.priceNum || 0
      if (minPrice && !isNaN(parseFloat(minPrice))) {
        const min = parseFloat(minPrice)
        // Use <= with small epsilon for floating point comparison
        if (productPrice < min - 0.01) return false
      }
      if (maxPrice && !isNaN(parseFloat(maxPrice))) {
        const max = parseFloat(maxPrice)
        // Use <= with small epsilon for floating point comparison - include items at exact max price
        if (productPrice > max + 0.01) return false
      }
      
      return true
    })
  }

  // Get filtered products (already filtered by API, just apply client-side filters)
  const filteredProducts = applyClientFilters(products)
  
  // Group products by category for "All Sports" view
  const getProductsGroupedByCategory = () => {
    if (selectedCategoryFilter !== 'All Sports') {
      return { [selectedCategoryFilter]: filteredProducts }
    }
    
    const grouped = {}
    filteredProducts.forEach(product => {
      if (!grouped[product.category]) {
        grouped[product.category] = []
      }
      grouped[product.category].push(product)
    })
    return grouped
  }

  const productsByCategory = !category && selectedCategoryFilter === 'All Sports' 
    ? getProductsGroupedByCategory() 
    : null

  const handleBrandToggle = (brand) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    )
  }

  const handleConditionToggle = (condition) => {
    setSelectedConditions((prev) =>
      prev.includes(condition)
        ? prev.filter((c) => c !== condition)
        : [...prev, condition]
    )
  }

  const clearAllFilters = () => {
    setSelectedBrands([])
    setSelectedConditions([])
    setSelectedSubcategory(null) // Clear subcategory filter too
    setSelectedCategoryFilter('All Sports') // Reset category filter
    setMinPrice('')
    setMaxPrice('')
  }

  const handleMinPriceChange = (e) => {
    const value = e.target.value
    // Only allow positive numbers or empty string
    if (value === '' || (parseFloat(value) >= 0 && !isNaN(value))) {
      setMinPrice(value)
    }
  }

  const handleMaxPriceChange = (e) => {
    const value = e.target.value
    // Only allow positive numbers or empty string
    if (value === '' || (parseFloat(value) >= 0 && !isNaN(value))) {
      setMaxPrice(value)
    }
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
                  } else if (onNavigateToHome) {
                    onNavigateToHome()
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="h-6 w-6" />
              </button>
              <div 
                onClick={onNavigateToHome}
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
                    fallback.className = 'logo-fallback text-sportify-green text-2xl font-bold'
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
                      setCurrentPage(1)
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
                {searchQuery.trim() && (
                  <button
                    onClick={() => {
                      setCurrentPage(1)
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-80 transition-opacity"
                    style={{ color: 'rgb(34, 197, 94)' }}
                    aria-label="Search"
                  >
                    <svg
                      className="h-5 w-5"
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
                  </button>
                )}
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
                {cartItemCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {cartItemCount}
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
                    {onLogout && (
                      <button
                        onClick={() => {
                          setShowProfileDropdown(false)
                          if (onLogout) {
                            onLogout()
                          }
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                      >
                        <FaSignOutAlt className="w-4 h-4" />
                        Logout
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 flex gap-6">
        {/* Left Sidebar - Filters */}
        <aside className="w-64 flex-shrink-0">
          <div className="sticky top-24">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-800">Filters</h2>
              <button
                onClick={clearAllFilters}
                className="text-sm hover:underline"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                Clear all
              </button>
            </div>

            {/* Subcategories */}
            {category && currentSubcategories.length > 0 && (
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {category} Subcategories
                </label>
                <div className="space-y-2">
                  <button
                    onClick={() => setSelectedSubcategory(null)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                      selectedSubcategory === null
                        ? 'text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                    style={selectedSubcategory === null ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                  >
                    All {category}
                  </button>
                  {currentSubcategories.map((subcat) => (
                    <button
                      key={subcat}
                      onClick={() => setSelectedSubcategory(subcat)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                        selectedSubcategory === subcat
                          ? 'text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                      style={selectedSubcategory === subcat ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                    >
                      {subcat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Category Filter */}
            {!category && (
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Category
                </label>
                <select 
                  value={selectedCategoryFilter}
                  onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green"
                >
                  {['All Sports', ...availableCategories].map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Price Range Filter */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Price Range
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  min="0"
                  step="0.01"
                  value={minPrice}
                  onChange={handleMinPriceChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green"
                />
                <input
                  type="number"
                  placeholder="Max"
                  min="0"
                  step="0.01"
                  value={maxPrice}
                  onChange={handleMaxPriceChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green"
                />
              </div>
            </div>

            {/* Brand Filter */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Brand
              </label>
              <div className="space-y-2">
                {availableBrands.map(
                  (brand) => (
                    <label
                      key={brand}
                      className="flex items-center cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedBrands.includes(brand)}
                        onChange={() => handleBrandToggle(brand)}
                        className="w-4 h-4 text-sportify-green border-gray-300 rounded focus:ring-sportify-green"
                      />
                      <span className="ml-2 text-sm text-gray-700">{brand}</span>
                    </label>
                  )
                )}
              </div>
            </div>

            {/* Condition Filter */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Condition
              </label>
              <div className="space-y-2">
                {availableConditions.map((condition) => (
                  <label
                    key={condition}
                    className="flex items-center cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedConditions.includes(condition)}
                      onChange={() => handleConditionToggle(condition)}
                      className="w-4 h-4 text-sportify-green border-gray-300 rounded focus:ring-sportify-green"
                    />
                    <span className="ml-2 text-sm text-gray-700">{condition}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1">
          {/* Results Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              {(category || (!category && selectedCategoryFilter !== 'All Sports')) && (
                <h2 className="text-2xl font-bold text-gray-800 mb-2">
                  {category || selectedCategoryFilter}
                  {selectedSubcategory && ` - ${selectedSubcategory}`}
                </h2>
              )}
              {(category || (!category && selectedCategoryFilter !== 'All Sports')) && (
                <span className="text-gray-600">
                  <span className="font-semibold">{pagination.total || filteredProducts.length}</span> Results Found
                </span>
              )}
            </div>
            <div className="flex items-center gap-4">
              <select className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sportify-green">
                <option>Sort by: Featured</option>
                <option>Price: Low to High</option>
                <option>Price: High to Low</option>
                <option>Rating</option>
                <option>Newest</option>
              </select>
              <div className="flex gap-2 border border-gray-300 rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 ${
                    viewMode === 'grid'
                      ? 'text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                  } transition-colors`}
                  style={viewMode === 'grid' ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                    />
                  </svg>
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 ${
                    viewMode === 'list'
                      ? 'text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                  } transition-colors`}
                  style={viewMode === 'list' ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="text-gray-600">Loading products...</div>
            </div>
          )}

          {/* Error State */}
          {error && !loading && (
            <div className="flex items-center justify-center py-12">
              <div className="text-red-600">Error: {error}</div>
            </div>
          )}

          {/* Product Grid */}
          {!loading && !error && !category && productsByCategory && selectedCategoryFilter === 'All Sports' ? (
            // Show products grouped by category (only when "All Sports" is selected)
            <div className="mb-8">
              {Object.keys(productsByCategory).map((categoryName) => (
                <div key={categoryName} className="mb-12">
                  <h2 className="text-2xl font-bold text-gray-800 mb-6">{categoryName}</h2>
                  <div
                    className={`grid gap-6 ${
                      viewMode === 'grid'
                        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                        : 'grid-cols-1'
                    }`}
                  >
                    {productsByCategory[categoryName].map((product) => (
                      <div
                        key={product.id}
                        onClick={() => onNavigateToProductDetail && onNavigateToProductDetail(product.id)}
                        className={`bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow cursor-pointer ${
                          viewMode === 'list' ? 'flex' : ''
                        }`}
                      >
                        <div
                          className={`${
                            viewMode === 'grid'
                              ? 'h-64 bg-gray-100'
                              : 'w-64 h-64 bg-gray-100 flex-shrink-0'
                          } flex items-center justify-center overflow-hidden`}
                        >
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                console.error('Failed to load product image:', product.imageUrl, product.name);
                                e.target.style.display = 'none'
                                const placeholder = e.target.nextElementSibling;
                                if (placeholder) {
                                  placeholder.style.display = 'flex'
                                }
                              }}
                              onLoad={() => {
                                // Hide placeholder when image loads successfully
                                const placeholder = document.querySelector(`[data-product-placeholder="${product.id}"]`);
                                if (placeholder) {
                                  placeholder.style.display = 'none';
                                }
                              }}
                            />
                          ) : null}
                          <div
                            data-product-placeholder={product.id}
                            className={`${
                              product.imageUrl ? 'hidden' : 'flex'
                            } items-center justify-center w-full h-full bg-gray-100`}
                          >
                            <span className="text-gray-400">Product Image</span>
                          </div>
                        </div>
                        <div className={`p-4 ${viewMode === 'list' ? 'flex-1' : ''}`}>
                          <p className="text-sm text-gray-600 mb-1">{product.brand}</p>
                          <h3 className="font-semibold text-gray-800 mb-2">
                            {product.name}
                          </h3>
                          <div className="flex items-center gap-1 mb-2">
                            {[...Array(5)].map((_, i) => {
                              const isFilled = product.rating != null && product.rating > 0 && i < Math.floor(product.rating)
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
                            {product.rating != null && product.rating > 0 ? (
                              <span className="text-sm text-gray-600 ml-1">
                                ({product.rating.toFixed(1)})
                              </span>
                            ) : (
                              <span className="text-sm text-gray-400 ml-1">
                                (No rating)
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <p className="text-xl font-bold text-gray-900">{product.price}</p>
                              {product.originalPrice && (
                                <span className="text-sm text-gray-400 line-through">{product.originalPrice}</span>
                              )}
                              {product.discount && (
                                <span className="bg-red-500 text-white text-xs px-2 py-1 rounded font-semibold">
                                  {product.discount}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {product.stockStatus === 'bidding' || product.isAuction ? (
                                <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded font-semibold">
                                  Bidding Item
                                </span>
                              ) : product.stockStatus === 'out-of-stock' || !product.inStock ? (
                                <span className="bg-red-500 text-white text-xs px-2 py-1 rounded font-semibold">
                                  Out of Stock
                                </span>
                              ) : (
                                <span className="text-white text-xs px-2 py-1 rounded" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                                  {product.condition}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                            {product.stockStatus === 'bidding' || product.isAuction ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  if (onNavigateToLiveAuctions) {
                                    onNavigateToLiveAuctions()
                                  }
                                }}
                                className="flex-1 py-2 px-4 rounded-lg font-medium bg-blue-500 text-white hover:opacity-90 transition-opacity"
                              >
                                View Auction
                              </button>
                            ) : (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setSelectedProductForCart(product)
                                  setShowAddToCartModal(true)
                                }}
                                disabled={product.stockStatus === 'out-of-stock' || !product.inStock}
                                className={`flex-1 py-2 px-4 rounded-lg font-medium transition-opacity ${
                                  product.stockStatus === 'out-of-stock' || !product.inStock
                                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    : 'text-white hover:opacity-90'
                                }`}
                                style={product.stockStatus !== 'out-of-stock' && product.inStock ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                              >
                                {product.stockStatus === 'out-of-stock' || !product.inStock ? 'Out of Stock' : 'Add to Cart'}
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                if (onNavigateToVR) {
                                  onNavigateToVR(product)
                                }
                              }}
                              className="flex-1 bg-white border-2 py-2 px-4 rounded-lg font-medium hover:text-white transition-colors"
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
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : !loading && !error ? (
            // Show regular product list for specific category or when a category is selected from dropdown
            <div
              className={`grid gap-6 mb-8 ${
                viewMode === 'grid'
                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                  : 'grid-cols-1'
              }`}
            >
              {filteredProducts.length === 0 ? (
                <div className="col-span-full text-center py-12">
                  <p className="text-gray-600">No products found. Try adjusting your filters.</p>
                </div>
              ) : (
                filteredProducts.map((product) => (
                <div
                  key={product.id}
                  onClick={() => onNavigateToProductDetail && onNavigateToProductDetail(product.id)}
                  className={`bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow cursor-pointer ${
                    viewMode === 'list' ? 'flex' : ''
                  }`}
                >
                  <div
                    className={`${
                      viewMode === 'grid'
                        ? 'h-64 bg-gray-100'
                        : 'w-64 h-64 bg-gray-100 flex-shrink-0'
                    } flex items-center justify-center overflow-hidden`}
                  >
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          console.error('Failed to load product image:', product.imageUrl, product.name);
                          e.target.style.display = 'none'
                          const placeholder = e.target.nextElementSibling;
                          if (placeholder) {
                            placeholder.style.display = 'flex'
                          }
                        }}
                        onLoad={() => {
                          // Hide placeholder when image loads successfully
                          const placeholder = document.querySelector(`[data-product-placeholder="${product.id}"]`);
                          if (placeholder) {
                            placeholder.style.display = 'none';
                          }
                        }}
                      />
                    ) : null}
                    <div
                      data-product-placeholder={product.id}
                      className={`${
                        product.imageUrl ? 'hidden' : 'flex'
                      } items-center justify-center w-full h-full bg-gray-100`}
                    >
                      <span className="text-gray-400">Product Image</span>
                    </div>
                  </div>
                  <div className={`p-4 ${viewMode === 'list' ? 'flex-1' : ''}`}>
                    <p className="text-sm text-gray-600 mb-1">{product.brand}</p>
                    <h3 className="font-semibold text-gray-800 mb-2">
                      {product.name}
                    </h3>
                    <div className="flex items-center gap-1 mb-2">
                      {[...Array(5)].map((_, i) => {
                        const isFilled = product.rating != null && product.rating > 0 && i < Math.floor(product.rating)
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
                      {product.rating != null && product.rating > 0 ? (
                        <span className="text-sm text-gray-600 ml-1">
                          ({product.rating.toFixed(1)})
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400 ml-1">
                          (No rating)
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <p className="text-xl font-bold text-gray-900">{product.price}</p>
                        {product.originalPrice && (
                          <span className="text-sm text-gray-400 line-through">{product.originalPrice}</span>
                        )}
                        {product.discount && (
                          <span className="bg-red-500 text-white text-xs px-2 py-1 rounded font-semibold">
                            {product.discount}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {product.stockStatus === 'bidding' || product.isAuction ? (
                          <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded font-semibold">
                            Bidding Item
                          </span>
                        ) : product.stockStatus === 'out-of-stock' || !product.inStock ? (
                          <span className="bg-red-500 text-white text-xs px-2 py-1 rounded font-semibold">
                            Out of Stock
                          </span>
                        ) : (
                          <span className="text-white text-xs px-2 py-1 rounded" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                            {product.condition}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                      {product.stockStatus === 'bidding' || product.isAuction ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            if (onNavigateToLiveAuctions) {
                              onNavigateToLiveAuctions()
                            }
                          }}
                          className="flex-1 py-2 px-4 rounded-lg font-medium bg-blue-500 text-white hover:opacity-90 transition-opacity"
                        >
                          View Auction
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedProductForCart(product)
                            setShowAddToCartModal(true)
                          }}
                          disabled={product.stockStatus === 'out-of-stock' || !product.inStock}
                          className={`flex-1 py-2 px-4 rounded-lg font-medium transition-opacity ${
                            product.stockStatus === 'out-of-stock' || !product.inStock
                              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                              : 'text-white hover:opacity-90'
                          }`}
                          style={product.stockStatus !== 'out-of-stock' && product.inStock ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                        >
                          {product.stockStatus === 'out-of-stock' || !product.inStock ? 'Out of Stock' : 'Add to Cart'}
                        </button>
                      )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            if (onNavigateToVR) {
                              onNavigateToVR(product)
                            }
                          }}
                          className="flex-1 bg-white border-2 py-2 px-4 rounded-lg font-medium hover:text-white transition-colors"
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
                    </div>
                  </div>
                </div>
                ))
              )}
            </div>
          ) : null}

          {/* Pagination */}
          {!loading && !error && pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-4 py-2 border rounded-lg ${
                    currentPage === page
                      ? 'text-white'
                      : 'border-gray-300 hover:bg-gray-50'
                  } transition-colors`}
                  style={currentPage === page ? { 
                    backgroundColor: 'rgb(34, 197, 94)',
                    borderColor: 'rgb(34, 197, 94)'
                  } : {}}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage((prev) => Math.min(pagination.pages, prev + 1))}
                disabled={currentPage >= pagination.pages}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Add to Cart Modal */}
      <AddToCartModal
        product={selectedProductForCart}
        isOpen={showAddToCartModal}
        onClose={() => {
          setShowAddToCartModal(false)
          setSelectedProductForCart(null)
        }}
        onAddToCart={(product, quantity) => {
          console.log('Added to cart:', product, quantity)
        }}
      />
    </div>
  )
}

export default ProductListingPage
