const express = require('express')
const { auth, allowRoles } = require('../middlewares/auth')
const c = require('../controllers/categoriesController')
const router = express.Router()
router.get('/', c.list)
// Category create/delete now requires admin-only access
router.post('/', auth, allowRoles('admin'), c.create)
router.delete('/:slug', auth, allowRoles('admin'), c.deleteCategory)
module.exports = router
