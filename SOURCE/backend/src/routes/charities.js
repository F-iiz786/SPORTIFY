const express = require('express')
const { auth, allowRoles } = require('../middlewares/auth')
const { charityUpload } = require('../utils/upload')
const c = require('../controllers/charitiesController')
const router = express.Router()

// Public endpoint - get active charities
router.get('/', c.list)

// Admin endpoints
router.get('/admin', auth, allowRoles('admin'), c.adminList)
router.post('/', auth, allowRoles('admin'), charityUpload.single('image'), c.create)
router.put('/:id', auth, allowRoles('admin'), charityUpload.single('image'), c.update)
router.delete('/:id', auth, allowRoles('admin'), c.remove)

module.exports = router

