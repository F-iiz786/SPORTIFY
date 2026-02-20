const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const UserSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, index: true },
  username: { type: String, lowercase: true, index: true },
  phoneNumber: {
    countryCode: String,
    number: String
  },
  password: { type: String, required: true },
  role: { type: String, enum: ['customer', 'seller', 'admin'], default: 'customer', index: true },
  address: {
    street: String,
    city: String,
    state: String,
    postalCode: String,
    country: String
  },
  isVerified: { type: Boolean, default: false },
  verificationStatus: { type: String, enum: ['draft', 'pending', 'under-review', 'approved', 'rejected', null], default: null },
  hasSubmittedVerification: { type: Boolean, default: false },
  registrationNumber: { type: String, unique: true, sparse: true, index: true },
  warnings: { type: Number, default: 0 },
  warningHistory: [{
    reason: String,
    reviewId: { type: mongoose.Schema.Types.ObjectId, ref: 'Review' },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true })
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next()
  const salt = await bcrypt.genSalt(10)
  this.password = await bcrypt.hash(this.password, salt)
  next()
})
UserSchema.methods.comparePassword = async function(candidate) {
  return bcrypt.compare(candidate, this.password)
}
module.exports = mongoose.model('User', UserSchema)
