const dotenv = require('dotenv')
dotenv.config()
const env = {
  port: process.env.PORT || 3000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/sportify',
  jwtSecret: process.env.JWT_SECRET || 'dev_secret_change',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173'),
  corsOrigins: (process.env.CORS_ORIGIN || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173')).split(',').map(s => s.trim()).filter(Boolean),
  uploadProvider: process.env.UPLOAD_PROVIDER || 'local',
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    uploadPreset: process.env.CLOUDINARY_UPLOAD_PRESET,
    baseFolder: process.env.CLOUDINARY_BASE_FOLDER || 'sportify'
  },
  ticketmaster: {
    apiKey: process.env.TICKETMASTER_API_KEY
  }
}
module.exports = env
