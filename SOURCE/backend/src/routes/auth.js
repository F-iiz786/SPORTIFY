const express = require('express')
const { body } = require('express-validator')
const ctrl = require('../controllers/authController')
const router = express.Router()
router.post('/register', [
  body('fullName').isString().notEmpty(),
  body('email').isEmail(),
  body('password').isLength({ min: 6 })
], ctrl.register)
router.post('/login', ctrl.login)
router.post('/verify-email', ctrl.verifyEmail)
router.post('/resend-verification', ctrl.resendVerification)
router.post('/forgot-password', ctrl.forgotPassword)
router.post('/reset-password', ctrl.resetPassword)
module.exports = router
