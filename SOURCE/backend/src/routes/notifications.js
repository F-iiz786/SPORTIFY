const express = require('express')
const { auth } = require('../middlewares/auth')
const c = require('../controllers/notificationsController')
const r = express.Router()
r.get('/', auth, c.list)
r.put('/:id/read', auth, c.markRead)
r.put('/read-all', auth, c.markAllRead)
r.delete('/:id', auth, c.deleteNotification)
module.exports = r
