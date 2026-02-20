const express = require('express')
const { auth, allowRoles } = require('../middlewares/auth')
const { reviewUpload } = require('../utils/upload')
const c = require('../controllers/reviewsController')
const router = express.Router()
router.post('/', auth, reviewUpload.array('images', 5), c.submit)
router.get('/product/:productId', c.productReviews)
router.get('/seller', auth, allowRoles('seller'), c.sellerReviews)
module.exports = router
