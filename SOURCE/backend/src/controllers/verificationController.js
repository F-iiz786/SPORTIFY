const User = require('../models/User')
const { verificationUpload, filesToImages } = require('../utils/upload')
const { ok } = require('../utils/response')
const submit = async (req, res) => {
  try {
    const files = req.files || []
    // Set verification status to pending - waiting for admin approval
    await User.findByIdAndUpdate(req.user.id, { 
      hasSubmittedVerification: true, 
      verificationStatus: 'pending',
      isVerified: false,
      sellerVerified: false
    })
    ok(res, { 
      submitted: true, 
      files: filesToImages('verification', files),
      verificationStatus: 'pending',
      progress: 50, // 50% progress - submitted but waiting for admin review
      message: 'Verification submitted successfully. Your application is now pending admin review.'
    })
  } catch (e) {
    res.status(503).json({ success: false, error: 'Service unavailable' })
  }
}
const startAI = async (req, res) => {
  try {
    // Don't auto-approve - keep status as pending for admin review
    // Only update if verification hasn't been submitted yet
    const user = await User.findById(req.user.id)
    if (!user.hasSubmittedVerification) {
      await User.findByIdAndUpdate(req.user.id, { 
        hasSubmittedVerification: true,
        verificationStatus: 'pending',
        isVerified: false,
        sellerVerified: false
      })
    }
    ok(res, { 
      started: true,
      verificationStatus: user.verificationStatus || 'pending',
      progress: 50 // 50% - submitted but waiting for admin review
    })
  } catch (e) {
    res.status(503).json({ success: false, error: 'Service unavailable' })
  }
}
const status = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).lean()
    const status = user.verificationStatus || 'pending'
    
    // Calculate progress based on actual status
    let progress = 0
    if (status === 'approved') {
      progress = 100
    } else if (status === 'rejected') {
      progress = 0
    } else if (status === 'pending' || status === 'under-review') {
      progress = user.hasSubmittedVerification ? 50 : 0 // 50% if submitted, waiting for admin
    }
    
    ok(res, { 
      verificationStatus: status,
      hasSubmittedVerification: user.hasSubmittedVerification || false,
      progress: progress
    })
  } catch (e) {
    res.status(503).json({ success: false, error: 'Service unavailable' })
  }
}
module.exports = { submit, startAI, status }
