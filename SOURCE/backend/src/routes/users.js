const express = require('express')
const { auth } = require('../middlewares/auth')
const c = require('../controllers/userController')
const r = express.Router()
r.get('/:id/profile', auth, c.getProfile)
r.put('/:id/profile', auth, c.updateProfile)
module.exports = r
