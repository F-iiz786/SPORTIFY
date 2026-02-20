const mongoose = require('mongoose')

const CategorySchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
  name: { type: String, required: true, trim: true },
  group: { type: String, default: 'other' },
  iconKey: { type: String, default: null },
  order: { type: Number, default: 0 },
  description: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'deleted'], default: 'pending' }
}, { timestamps: true })

// slug index is already created by unique: true, so we don't need to index it again
CategorySchema.index({ status: 1 })

module.exports = mongoose.model('Category', CategorySchema)

