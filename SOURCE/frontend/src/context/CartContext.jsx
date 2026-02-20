import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import apiService from '../services/api'

const CartContext = createContext()

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    // Load cart from localStorage on mount
    const savedCart = localStorage.getItem('sportify_cart')
    if (savedCart) {
      try {
        const parsedCart = JSON.parse(savedCart)
        
        // Filter out old dummy data - check for items without productId or with numeric IDs (old dummy data)
        const validCart = parsedCart.filter(item => {
          // Remove items that look like old dummy data:
          // - Items with numeric IDs (1, 2, 3) are likely dummy data
          // - Items without productId are likely old dummy data
          // - Items with names matching old dummy products
          const isDummyData = 
            (typeof item.id === 'number' && item.id <= 10) || // Old dummy IDs were 1, 2, 3
            (typeof item.id === 'string' && /^[0-9]+$/.test(item.id) && parseInt(item.id) <= 10) || // String IDs that are small numbers
            (!item.productId && (typeof item.id === 'number' || (typeof item.id === 'string' && /^[0-9]+$/.test(item.id) && parseInt(item.id) <= 10))) || // No productId with numeric ID
            (item.name === 'Nike Air Max 270') || // Old dummy product (checking name only to be safe)
            (item.name === 'Adidas Ultraboost 21') || // Old dummy product
            (item.name === 'Under Armour Curry Flow') // Old dummy product
          
          return !isDummyData
        })
        
        // If we filtered out items, update localStorage
        if (validCart.length !== parsedCart.length) {
          localStorage.setItem('sportify_cart', JSON.stringify(validCart))
        }
        
        return validCart
      } catch (e) {
        // If parsing fails, clear localStorage and return empty cart
        localStorage.removeItem('sportify_cart')
        return []
      }
    }
    // Start with empty cart (no dummy data)
    return []
  })

  // Validate cart items on mount - remove auction products that have been ordered
  useEffect(() => {
    const validateCartItems = async () => {
      const currentCartItems = JSON.parse(localStorage.getItem('sportify_cart') || '[]')
      const auctionItems = currentCartItems.filter(item => item.isAuction && item.productId)
      
      if (auctionItems.length > 0) {
        try {
          const userId = localStorage.getItem('sportify_user_id')
          if (userId) {
            // Get user's orders to check if auction products were already ordered
            const ordersResponse = await apiService.getOrders()
            if (ordersResponse.success && ordersResponse.data?.orders) {
              const orderedProductIds = new Set()
              ordersResponse.data.orders.forEach(order => {
                order.items?.forEach(item => {
                  if (item.isAuction && item.productId) {
                    orderedProductIds.add(item.productId.toString())
                  }
                })
              })
              
              // Remove auction products that have been ordered
              const validItems = currentCartItems.filter(item => {
                if (item.isAuction && item.productId) {
                  return !orderedProductIds.has(item.productId.toString())
                }
                return true
              })
              
              if (validItems.length !== currentCartItems.length) {
                setCartItems(validItems)
                localStorage.setItem('sportify_cart', JSON.stringify(validItems))
              }
            }
          }
        } catch (error) {
          console.error('Failed to validate cart items:', error)
        }
      }
    }
    
    validateCartItems()
  }, []) // Only run on mount

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('sportify_cart', JSON.stringify(cartItems))
  }, [cartItems])

  const addToCart = (product, quantity = 1) => {
    // Validate stock availability
    const availableStock = product.stock || 0
    const requestedQuantity = quantity
    
    // Check if product is out of stock
    if (availableStock === 0 || !product.inStock) {
      throw new Error('Product is out of stock')
    }
    
    setCartItems((prevItems) => {
      // Check if product already exists in cart
      const existingItemIndex = prevItems.findIndex(
        (item) => item.productId === product.id || item.id === product.id
      )

      if (existingItemIndex >= 0) {
        // Update quantity if item exists, but check stock limit
        const updatedItems = [...prevItems]
        const currentQuantity = updatedItems[existingItemIndex].quantity
        const newQuantity = currentQuantity + requestedQuantity
        
        // Validate total quantity doesn't exceed stock
        if (newQuantity > availableStock) {
          throw new Error(`Only ${availableStock} items available in stock. You already have ${currentQuantity} in your cart.`)
        }
        
        updatedItems[existingItemIndex] = {
          ...updatedItems[existingItemIndex],
          quantity: newQuantity,
        }
        return updatedItems
      } else {
        // Validate quantity doesn't exceed stock for new item
        if (requestedQuantity > availableStock) {
          throw new Error(`Only ${availableStock} items available in stock`)
        }
        
        // Add new item to cart - use finalPrice (discounted price) if available, otherwise use price
        let priceValue = 0
        if (typeof product.price === 'string') {
          priceValue = parseFloat(product.price.replace('$', '').replace(',', '') || 0)
        } else if (typeof product.price === 'number') {
          priceValue = product.price
        }
        
        // If finalPrice is available (discounted price), use it instead
        if (product.finalPrice != null) {
          priceValue = typeof product.finalPrice === 'string'
            ? parseFloat(product.finalPrice.replace('$', '').replace(',', '') || 0)
            : (typeof product.finalPrice === 'number' ? product.finalPrice : priceValue)
        }
        
        // Construct image URL - prioritize imageUrl, then images array, then image
        let imageUrl = product.imageUrl || null
        if (!imageUrl && product.images && product.images.length > 0) {
          // If images is an array of URLs, use first one
          imageUrl = typeof product.images[0] === 'string' ? product.images[0] : product.images[0]?.url || null
        }
        if (!imageUrl && product.image && product.image !== 'default') {
          imageUrl = product.image
        }
        
        const newItem = {
          id: product.id || Date.now(),
          productId: product.id, // Store product ID for reference
          name: product.name || product.productTitle || 'Product',
          image: imageUrl || 'default', // Keep for backward compatibility
          size: product.size || 'N/A',
          color: product.color || 'N/A',
          condition: product.condition || 'New',
          seller: product.seller?.name || product.sellerId?.fullName || product.seller?.fullName || 'Seller',
          sellerId: product.sellerId?._id || product.sellerId,
          rating: product.seller?.rating || 4.8,
          delivery: 'Feb 15-17', // Default delivery
          price: priceValue,
          quantity: requestedQuantity,
          imageUrl: imageUrl, // Store full image URL for display
          stock: availableStock, // Store available stock for validation
          maxQuantity: availableStock, // Maximum quantity allowed
        }
        return [...prevItems, newItem]
      }
    })
  }

  const updateQuantity = (id, change) => {
    setCartItems((items) =>
      items.map((item) => {
        if (item.id === id) {
          const newQuantity = item.quantity + change
          const maxQuantity = item.maxQuantity || item.stock || 999
          
          // Validate quantity doesn't exceed stock
          if (newQuantity > maxQuantity) {
            throw new Error(`Only ${maxQuantity} items available in stock`)
          }
          
          return {
            ...item,
            quantity: newQuantity > 0 ? newQuantity : 1,
          }
        }
        return item
      })
    )
  }
  
  const setQuantity = (id, quantity) => {
    setCartItems((items) =>
      items.map((item) => {
        if (item.id === id) {
          const maxQuantity = item.maxQuantity || item.stock || 999
          
          // Validate quantity doesn't exceed stock
          if (quantity > maxQuantity) {
            throw new Error(`Only ${maxQuantity} items available in stock`)
          }
          
          return {
            ...item,
            quantity: quantity > 0 ? quantity : 1,
          }
        }
        return item
      })
    )
  }

  const removeItem = (id) => {
    setCartItems((items) => items.filter((item) => item.id !== id))
  }

  const clearCart = () => {
    setCartItems([])
  }

  // Special method to add auction products to cart (skips stock validation)
  const addAuctionProductToCart = (product, bidAmount, quantity = 1, bidId = null) => {
    setCartItems((prevItems) => {
      // Check if product already exists in cart
      const existingItemIndex = prevItems.findIndex(
        (item) => item.productId === product.id || item.id === product.id
      )

      if (existingItemIndex >= 0) {
        // Update quantity if item exists
        const updatedItems = [...prevItems]
        updatedItems[existingItemIndex] = {
          ...updatedItems[existingItemIndex],
          quantity: updatedItems[existingItemIndex].quantity + quantity,
        }
        return updatedItems
      } else {
        // Add new auction item to cart with winning bid amount
        const priceValue = bidAmount || 0
        
        // Construct image URL
        let imageUrl = product.imageUrl || null
        if (!imageUrl && product.images && product.images.length > 0) {
          imageUrl = typeof product.images[0] === 'string' ? product.images[0] : product.images[0]?.url || null
        }
        if (!imageUrl && product.image) {
          imageUrl = product.image
        }
        
        const newItem = {
          id: product.id || product._id,
          productId: product.id || product._id,
          name: product.name || product.productTitle,
          price: priceValue,
          quantity: quantity,
          imageUrl: imageUrl,
          seller: product.seller || (product.sellerId?.fullName || 'Seller'),
          sellerId: product.sellerId?._id || product.sellerId,
          isAuction: true, // Mark as auction product
          bidAmount: bidAmount, // Store winning bid amount
          bidId: bidId, // Store bid ID for order creation
        }
        
        return [...prevItems, newItem]
      }
    })
  }

  const getCartCount = () => {
    // Return the number of unique items in cart, not the total quantity
    return cartItems.length
  }

  const getCartTotal = () => {
    return cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  }

  const updateItemStock = useCallback((productId, stock) => {
    setCartItems((items) =>
      items.map((item) => {
        if (item.productId === productId || item.id === productId) {
          return {
            ...item,
            stock: stock,
            maxQuantity: stock,
            inStock: stock > 0,
          }
        }
        return item
      })
    )
  }, [])

  const value = {
    cartItems,
    addToCart,
    addAuctionProductToCart, // Special method for auction products
    updateQuantity,
    setQuantity,
    removeItem,
    clearCart,
    getCartCount,
    getCartTotal,
    updateItemStock,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
