const mongoose = require('mongoose')
const EventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String },
  category: { type: String, index: true },
  status: { type: String, enum: ['draft', 'published', 'cancelled'], default: 'published', index: true },
  date: { type: Date },
  venue: { type: String },
  featured: { type: Boolean, default: false },
  source: { type: String },
  externalUrl: { type: String }
}, { timestamps: true })
module.exports = mongoose.model('Event', EventSchema)
