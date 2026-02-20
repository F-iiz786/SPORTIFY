const { ok } = require('../utils/response')
const User = require('../models/User')
const getProfile = async (req, res) => {
  const user = await User.findById(req.params.id)
  ok(res, { user })
}
const updateProfile = async (req, res) => {
  const updates = req.body
  const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true })
  ok(res, { user })
}
module.exports = { getProfile, updateProfile }
