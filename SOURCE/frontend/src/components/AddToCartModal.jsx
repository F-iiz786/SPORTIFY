import { useState, useEffect } from 'react'
import apiService from '../services/api'

const AddToCartModal = ({ product, isOpen, onClose, onAddToCart }) => {
  const [quantity, setQuantity] = useState(1)
  const [showSuccess, setShowSuccess] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (isOpen) {
      setQuantity(1)
      setShowSuccess(false)
      setError(null)
    }
  }, [isOpen])

  const handleAddToCart = () => {
    if (!product) {
      setError('Product information is missing')
      return
    }

    const run = async () => {
      try {
        setError(null)
        const id = product.id || product.productId
        if (!id) throw new Error('Missing product ID')
        await apiService.addToCart(id, quantity)
        setShowSuccess(true)
        if (onAddToCart) {
          onAddToCart(product, quantity)
        }
        setTimeout(() => {
          setShowSuccess(false)
          onClose()
        }, 2000)
      } catch (err) {
        setError(err.message || 'Failed to add product to cart')
      }
    }
    run()
  }

  // Get available stock
  const availableStock = product?.stock || 0
  const maxQuantity = availableStock

  if (!isOpen) return null

  // Calculate discount from product data
  const calculateDiscount = (prod) => {
    if (!prod) return null
    
    // If discount is already provided as string, use it
    if (prod.discount && typeof prod.discount === 'string') {
      return prod.discount
    }
    
    // If originalPrice and currentPrice are provided, calculate discount
    if (prod.originalPrice && prod.currentPrice) {
      const orig = parseFloat(prod.originalPrice.replace(/[^0-9.]/g, ''))
      const curr = parseFloat(prod.currentPrice.replace(/[^0-9.]/g, ''))
      if (orig > curr) {
        const discountPercent = Math.round(((orig - curr) / orig) * 100)
        return `-${discountPercent}%`
      }
    }
    
    // If priceNum and originalPriceNum exist, calculate
    if (prod.originalPriceNum && prod.priceNum && prod.originalPriceNum > prod.priceNum) {
      const discountPercent = Math.round(((prod.originalPriceNum - prod.priceNum) / prod.originalPriceNum) * 100)
      return `-${discountPercent}%`
    }
    
    return null
  }

  const productData = product
    ? {
        name: product.name || 'Nike Air Zoom SuperRep',
        brand: product.brand || 'Nike',
        sku: product.sku || `#${product.id || 'NK2023-SR'}`,
        currentPrice: product.currentPrice || product.price || '$129.99',
        originalPrice: product.originalPrice || null,
        discount: calculateDiscount(product),
        condition: product.condition || 'New',
        inStock: product.inStock !== undefined ? product.inStock : true,
      }
    : {
        name: 'Nike Air Zoom SuperRep',
        brand: 'Nike',
        sku: '#NK2023-SR',
        currentPrice: '$129.99',
        originalPrice: '$159.99',
        discount: '-20%',
        condition: 'New',
        inStock: true,
      }

  return (
    <>
      {/* Modal Overlay */}
      <div
        className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        {/* Modal */}
        <div
          className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else {
                    onClose()
                  }
                }}
                className="text-gray-500 hover:text-gray-700 transition-colors p-1 rounded-full hover:bg-gray-100"
                title="Back"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor"><path d="M15 19l-7-7 7-7"/></svg>
              </button>
              <h2 className="text-2xl font-bold text-gray-800">Add to Cart</h2>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Modal Content */}
          <div className="p-6">
            <div className="flex gap-6">
              {/* Product Image */}
              <div className="w-32 h-32 bg-gray-100 rounded-lg flex-shrink-0 flex items-center justify-center overflow-hidden">
                {product?.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={productData.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none'
                      if (e.target.nextSibling) {
                        e.target.nextSibling.style.display = 'flex'
                      }
                    }}
                  />
                ) : null}
                <div
                  className={`${
                    product?.imageUrl ? 'hidden' : 'flex'
                  } items-center justify-center w-full h-full bg-gray-100`}
                >
                  <span className="text-gray-400 text-sm text-center px-2">
                    {productData.name}
                  </span>
                </div>
              </div>

              {/* Product Details */}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-xl font-bold text-gray-800">
                    {productData.name}
                  </h3>
                  <span className="text-xs px-2 py-1 rounded text-white" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                    {productData.condition}
                  </span>
                </div>
                <p className="text-gray-600 mb-1">{productData.brand}</p>
                <p className="text-sm text-gray-500 mb-4">SKU: {productData.sku}</p>

                {/* Price */}
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-3xl font-bold text-gray-900">
                    {productData.currentPrice}
                  </span>
                  {productData.originalPrice && (
                    <span className="text-xl text-gray-400 line-through">
                      {productData.originalPrice}
                    </span>
                  )}
                  {productData.discount && (
                    <span className="bg-red-500 text-white text-sm px-2 py-1 rounded">
                      {productData.discount}
                    </span>
                  )}
                </div>

                {/* Error Message */}
                {error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-600">{error}</p>
                  </div>
                )}

                {/* Quantity and Stock */}
                <div className="flex items-center gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantity
                    </label>
                    <div className="flex items-center gap-2 border border-gray-300 rounded-lg">
                      <button
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        disabled={quantity <= 1}
                        className="px-3 py-2 text-gray-600 hover:bg-gray-100 transition-colors rounded-l-lg disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        -
                      </button>
                      <span className="px-4 py-2 font-medium min-w-[3rem] text-center">
                        {quantity}
                      </span>
                      <button
                        onClick={() => {
                          if (quantity < maxQuantity) {
                            setQuantity(quantity + 1)
                          }
                        }}
                        disabled={quantity >= maxQuantity}
                        className="px-3 py-2 text-gray-600 hover:bg-gray-100 transition-colors rounded-r-lg disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        +
                      </button>
                    </div>
                    {maxQuantity > 0 && (
                      <p className="text-xs text-gray-500 mt-1">
                        {maxQuantity} available in stock
                      </p>
                    )}
                  </div>
                  {productData.inStock && maxQuantity > 0 ? (
                    <div className="mt-8">
                      <span className="font-medium" style={{ color: 'rgb(34, 197, 94)' }}>In Stock</span>
                    </div>
                  ) : (
                    <div className="mt-8">
                      <span className="text-red-600 font-medium">Out of Stock</span>
                    </div>
                  )}
                </div>

                {/* Add to Cart Button */}
                <button
                  onClick={handleAddToCart}
                  disabled={!productData.inStock || maxQuantity === 0 || quantity > maxQuantity}
                  className="mt-6 w-full text-white py-3 px-6 rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                >
                  {!productData.inStock || maxQuantity === 0 ? 'Out of Stock' : 'Add to Cart'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success Toast Notification */}
      {showSuccess && (
        <div className="fixed bottom-6 right-6 text-white px-6 py-4 rounded-lg shadow-lg z-[60] flex items-center gap-3 animate-slide-up" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
          <svg
            className="w-6 h-6"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
          <span className="font-medium">Added to Cart Successfully!</span>
        </div>
      )}
    </>
  )
}

export default AddToCartModal
