const mongoose = require('mongoose')
const ReportSchema = new mongoose.Schema({
  period: { type: String },
  format: { type: String, default: 'pdf' },
  stats: { type: Object },
  filePath: { type: String }
}, { timestamps: true })
module.exports = mongoose.model('Report', ReportSchema)
