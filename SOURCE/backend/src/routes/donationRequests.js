const express = require('express')
const { auth } = require('../middlewares/auth')
const c = require('../controllers/donationRequestController')
const router = express.Router()

// Create a new donation request
router.post('/', auth, c.createRequest)

// Get requests for donor (inbox)
router.get('/donor', auth, c.getDonorRequests)

// Get requests made by receiver
router.get('/receiver', auth, c.getReceiverRequests)

// Get single request by ID
router.get('/:id', auth, c.getRequestById)

// Accept a donation request
router.put('/:id/accept', auth, c.acceptRequest)

// Decline a donation request
router.put('/:id/decline', auth, c.declineRequest)

module.exports = router

