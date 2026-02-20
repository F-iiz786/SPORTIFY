const Order = require('../models/Order')
const Cart = require('../models/Cart')
const Product = require('../models/Product')
const { ok, created, error } = require('../utils/response')
const User = require('../models/User')
const create = async (req, res) => {
  const { items, paymentMethod, shippingAddress } = req.body
  let orderItems = items
  if (!orderItems || orderItems.length === 0) {
    const cart = await Cart.findOne({ userId: req.user.id }).lean()
    if (!cart || cart.items.length === 0) return error(res, 400, 'Cart is empty')
    orderItems = cart.items.map(i => ({ productId: i.productId, quantity: i.quantity, price: i.priceSnapshot }))
  }
  const products = await Product.find({ _id: { $in: orderItems.map(i => i.productId) } }).lean()
  const total = orderItems.reduce((sum, i) => {
    const p = products.find(x => String(x._id) === String(i.productId))
    const price = i.price || p.finalPrice || p.price
    return sum + price * i.quantity
  }, 0)
  
  // Get sellerId from products - use the first product's sellerId (assuming single seller per order)
  // If products from multiple sellers, we'll use the first one
  const sellerId = products[0]?.sellerId || null
  
  // Ensure sellerId is properly set - convert to ObjectId if it's a string
  const mongoose = require('mongoose')
  let sellerIdObj = sellerId
  if (sellerId && typeof sellerId === 'string') {
    try {
      sellerIdObj = new mongoose.Types.ObjectId(sellerId)
    } catch (e) {
      console.error('Invalid sellerId format:', sellerId)
    }
  }
  
  // Log order creation for debugging
  console.log('=== ORDER CREATION DEBUG ===')
  console.log('Order created:', {
    userId: req.user.id,
    userIdType: typeof req.user.id,
    sellerId: sellerId ? sellerId.toString() : 'null',
    sellerIdObj: sellerIdObj ? sellerIdObj.toString() : 'null',
    sellerIdType: sellerId ? typeof sellerId : 'null',
    total: total,
    itemCount: orderItems.length,
    status: 'paid',
    products: products.map(p => ({
      id: p._id.toString(),
      sellerId: p.sellerId ? p.sellerId.toString() : 'null',
      title: p.productTitle || p.title
    }))
  })
  
  // Set status to 'paid' when order is created since payment is completed at checkout
  const order = await Order.create({ userId: req.user.id, sellerId: sellerIdObj, items: orderItems, total, paymentMethod, shippingAddress, status: 'paid' })
  
  console.log('Order saved:', {
    orderId: order._id.toString(),
    sellerId: order.sellerId ? order.sellerId.toString() : 'null',
    total: order.total,
    status: order.status
  })
  console.log('=== END ORDER CREATION DEBUG ===')
  // Decrement product stock for each ordered item (clamp at 0)
  for (const item of orderItems) {
    try {
      const p = await Product.findById(item.productId).lean()
      if (p) {
        const newStock = Math.max(0, Number(p.stock || 0) - Number(item.quantity || 0))
        await Product.findByIdAndUpdate(item.productId, { stock: newStock })
      }
    } catch (e) { void e }
  }
  await Cart.findOneAndUpdate({ userId: req.user.id }, { items: [] })
  created(res, { order })
}
const customerOrders = async (req, res) => {
  const { page = 1, limit = 20 } = req.query
  const skip = (Number(page) - 1) * Number(limit)
  const [orders, total] = await Promise.all([
    Order.find({ userId: req.user.id }).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
    Order.countDocuments({ userId: req.user.id })
  ])
  ok(res, { orders, pagination: { page: Number(page), pages: Math.ceil(total / Number(limit)), total } })
}
const sellerOrders = async (req, res) => {
  const { page = 1, limit = 20 } = req.query
  const skip = (Number(page) - 1) * Number(limit)
  const [orders, total] = await Promise.all([
    Order.find({ sellerId: req.user.id }).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
    Order.countDocuments({ sellerId: req.user.id })
  ])
  const enriched = await Promise.all(orders.map(async (o) => {
    try {
      const u = await User.findById(o.userId).lean()
      if (u) {
        o.customerId = { _id: u._id, fullName: u.fullName, email: u.email, phoneNumber: u.phoneNumber }
      }
    } catch {}
    return o
  }))
  ok(res, { orders: enriched, pagination: { page: Number(page), pages: Math.ceil(total / Number(limit)), total } })
}
const getById = async (req, res) => {
  const order = await Order.findById(req.params.id).lean()
  if (!order) return error(res, 404, 'Not found')
  try {
    const u = await User.findById(order.userId).lean()
    if (u) {
      order.customerId = { _id: u._id, fullName: u.fullName, email: u.email, phoneNumber: u.phoneNumber }
    }
  } catch {}
  ok(res, { order })
}
const updateStatus = async (req, res) => {
  const { status } = req.body
  const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true }).lean()
  if (!order) return error(res, 404, 'Not found')
  ok(res, { order })
}
const deleteOrder = async (req, res) => {
  const order = await Order.findById(req.params.id).lean()
  if (!order) return error(res, 404, 'Not found')
  
  // Only allow deletion if order is delivered
  if (order.status?.toLowerCase() !== 'delivered') {
    return error(res, 400, 'Only delivered orders can be deleted')
  }
  
  // Verify seller owns this order
  const sellerId = String(order.sellerId || '')
  const currentUserId = String(req.user.id || '')
  if (sellerId !== currentUserId && req.user.role !== 'admin') {
    return error(res, 403, 'Unauthorized')
  }
  
  // Restore product stock before deleting the order
  // Since the order was delivered, we restore the stock that was decremented when order was created
  if (order.items && order.items.length > 0) {
    for (const item of order.items) {
      try {
        const p = await Product.findById(item.productId).lean()
        if (p) {
          // Restore stock by adding back the quantity that was ordered
          const currentStock = Number(p.stock || 0)
          const quantityToRestore = Number(item.quantity || 0)
          const newStock = currentStock + quantityToRestore
          await Product.findByIdAndUpdate(item.productId, { stock: newStock })
        }
      } catch (e) {
        console.error('Failed to restore stock for product:', item.productId, e)
        // Continue with deletion even if stock restoration fails
      }
    }
  }
  
  await Order.findByIdAndDelete(req.params.id)
  ok(res, { message: 'Order deleted successfully' })
}
module.exports = { create, customerOrders, sellerOrders, getById, updateStatus, deleteOrder }
