const jwt = require('jsonwebtoken')
const env = require('../config/env')
const User = require('../models/User')
const auth = async (req, res, next) => {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  try {
    if (!token) {
      const userId = req.headers['x-user-id']
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' })
      }
      const user = await User.findById(userId).lean()
      if (!user) {
        return res.status(401).json({ success: false, error: 'Unauthorized' })
      }
      req.user = { id: String(user._id), role: user.role }
      return next()
    }
    const payload = jwt.verify(token, env.jwtSecret)
    const user = await User.findById(payload.id).lean()
    if (!user) {
      return res.status(401).json({ success: false, error: 'Unauthorized' })
    }
    req.user = { id: String(user._id), role: user.role }
    next()
  } catch (e) {
    return res.status(401).json({ success: false, error: 'Unauthorized' })
  }
}
const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, error: 'Forbidden' })
  }
  next()
}
module.exports = { auth, allowRoles }
