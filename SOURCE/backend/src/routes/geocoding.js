const express = require('express')
const c = require('../controllers/geocodingController')
const router = express.Router()

// Public endpoint for geocoding (no auth required for delivery tracking)
router.get('/geocode', c.geocode)

module.exports = router

