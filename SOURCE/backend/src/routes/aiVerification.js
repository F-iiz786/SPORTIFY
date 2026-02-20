const express = require('express')
const { auth, allowRoles } = require('../middlewares/auth')
const c = require('../controllers/aiVerificationController')
const verificationController = require('../controllers/verificationController')
const r = express.Router()

// Image verification endpoint (sellers and admins)
r.post('/verify', auth, c.verifyImage)

// Training endpoints (admin only)
r.post('/training/upload', auth, allowRoles('admin'), c.uploadTrainingImage)
r.get('/training/data', auth, allowRoles('admin'), c.getTrainingData)
r.post('/training/incorrect', auth, allowRoles('admin'), c.markIncorrectVerification)
r.get('/training/incorrect', auth, allowRoles('admin'), c.getIncorrectVerifications)
r.put('/training/review/:id', auth, allowRoles('admin'), c.reviewTrainingData)
r.post('/training/retrain', auth, allowRoles('admin'), c.retrainModel)

// Legacy training endpoints (sellers and admins)
r.post('/train', auth, c.trainModel)
r.get('/training-status', auth, c.getTrainingStatus)

// Seller verification status endpoint (for backward compatibility)
r.get('/status', auth, verificationController.status)

module.exports = r
