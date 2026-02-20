const mongoose = require('mongoose')

const AITrainingDataSchema = new mongoose.Schema({
  imageUrl: {
    type: String,
    required: true
  },
  imagePath: {
    type: String,
    required: false
  },
  label: {
    type: String,
    enum: ['sports', 'non-sports'],
    required: true,
    index: true
  },
  category: {
    type: String,
    required: false
  },
  detectedObjects: [{
    class: String,
    confidence: Number
  }],
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'used_for_training'],
    default: 'pending',
    index: true
  },
  notes: {
    type: String
  },
  // For incorrect verifications that need review
  isIncorrectVerification: {
    type: Boolean,
    default: false
  },
  originalVerification: {
    verified: Boolean,
    confidence: Number,
    message: String
  }
}, {
  timestamps: true
})

AITrainingDataSchema.index({ label: 1, status: 1 })
AITrainingDataSchema.index({ isIncorrectVerification: 1, status: 1 })

module.exports = mongoose.model('AITrainingData', AITrainingDataSchema)

