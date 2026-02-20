const Notification = require('../models/Notification')
const { ok } = require('../utils/response')
const list = async (req, res) => {
  const { limit = 50, unreadOnly = false } = req.query
  const q = { userId: req.user.id }
  if (String(unreadOnly) === 'true') q.read = false
  const notifications = await Notification.find(q).sort({ createdAt: -1 }).limit(Number(limit)).lean()
  ok(res, { notifications })
}
const markRead = async (req, res) => {
  await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { read: true })
  ok(res, { read: true })
}
const markAllRead = async (req, res) => {
  await Notification.updateMany({ userId: req.user.id, read: false }, { read: true })
  ok(res, { read: true })
}
const deleteNotification = async (req, res) => {
  const deleted = await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user.id })
  if (!deleted) {
    return res.status(404).json({ success: false, error: 'Notification not found' })
  }
  ok(res, { deleted: true })
}
module.exports = { list, markRead, markAllRead, deleteNotification }
