const ok = (res, data = {}, extras = {}) => {
  res.status(200).json({ success: true, data, ...extras })
}
const created = (res, data = {}, extras = {}) => {
  res.status(201).json({ success: true, data, ...extras })
}
const error = (res, status, message, extras = {}) => {
  res.status(status).json({ success: false, error: message, ...extras })
}
module.exports = { ok, created, error }
