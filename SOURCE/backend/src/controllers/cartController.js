const Cart = require('../models/Cart')
const Product = require('../models/Product')
const { ok } = require('../utils/response')

// Helper function to ensure finalPrice is correctly calculated
const ensureFinalPrice = (product) => {
  if (!product || !product.price) return product
  
  const discountValue = product.discount?.value || 0
  const expectedFinalPrice = discountValue > 0 
    ? Math.round((product.price * (1 - discountValue / 100)) * 100) / 100
    : product.price
  
  // If finalPrice is missing or incorrect, recalculate it
  if (!product.finalPrice || Math.abs(product.finalPrice - expectedFinalPrice) > 0.01) {
    product.finalPrice = expectedFinalPrice
  }
  
  return product
}
const getCart = async (req, res) => {
  let cart = await Cart.findOne({ userId: req.user.id }).lean()
  if (!cart) {
    cart = await Cart.create({ userId: req.user.id, items: [] })
    cart = cart.toObject()
  }
  ok(res, { cart })
}
const addItem = async (req, res) => {
  const { productId, quantity = 1, bidAmount, bidId, isAuction } = req.body
  const product = await Product.findById(productId).lean()
  if (!product) return res.status(404).json({ success: false, error: 'Product not found' })
  
  // Ensure finalPrice is correctly calculated
  const productWithFinalPrice = ensureFinalPrice(product)
  
  // For auction products, use bidAmount if provided, otherwise use currentBid or startPrice
  let priceSnapshot = productWithFinalPrice.finalPrice || productWithFinalPrice.price
  if (isAuction && bidAmount) {
    priceSnapshot = Number(bidAmount)
  } else if (isAuction && productWithFinalPrice.auction) {
    priceSnapshot = productWithFinalPrice.auction.currentBid || productWithFinalPrice.auction.startPrice || productWithFinalPrice.price
  }
  
  const cartItem = { productId, quantity, priceSnapshot }
  if (bidId) cartItem.bidId = bidId
  if (isAuction) cartItem.isAuction = true
  
  const cart = await Cart.findOneAndUpdate(
    { userId: req.user.id },
    { $setOnInsert: { userId: req.user.id }, $push: { items: cartItem } },
    { new: true, upsert: true }
  ).lean()
  ok(res, { cart })
}
const updateItem = async (req, res) => {
  const { quantity } = req.body
  const cart = await Cart.findOne({ userId: req.user.id })
  if (!cart) return res.status(404).json({ success: false, error: 'Cart not found' })
  const item = cart.items.id(req.params.itemId)
  if (!item) return res.status(404).json({ success: false, error: 'Item not found' })
  item.quantity = quantity
  await cart.save()
  ok(res, { cart: cart.toObject() })
}
const removeItem = async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user.id })
  if (!cart) return res.status(404).json({ success: false, error: 'Cart not found' })
  cart.items.id(req.params.itemId)?.deleteOne()
  await cart.save()
  ok(res, { cart: cart.toObject() })
}
const clear = async (req, res) => {
  const cart = await Cart.findOneAndUpdate({ userId: req.user.id }, { items: [] }, { new: true })
  ok(res, { cart })
}
module.exports = { getCart, addItem, updateItem, removeItem, clear }
