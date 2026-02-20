const express = require('express')
const { auth, allowRoles } = require('../middlewares/auth')
const { verificationUpload } = require('../utils/upload')
const c = require('../controllers/verificationController')
const r = express.Router()
r.post('/', auth, allowRoles('seller'), verificationUpload.array('documents', 10), c.submit)
r.get('/status', auth, allowRoles('seller'), c.status)
module.exports = r
