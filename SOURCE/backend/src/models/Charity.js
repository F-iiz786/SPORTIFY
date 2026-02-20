const mongoose = require('mongoose')

const CharitySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  website: { type: String, default: '' },
  contactEmail: { type: String, default: '' },
  status: { type: String, enum: ['active', 'inactive', 'deleted'], default: 'active' },
  order: { type: Number, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true })

CharitySchema.index({ status: 1 })
CharitySchema.index({ order: 1 })

module.exports = mongoose.model('Charity', CharitySchema)

