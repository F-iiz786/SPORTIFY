const multer = require('multer')
const path = require('path')
const fs = require('fs')
const env = require('../config/env')
const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true })
  }
}
const makeStorage = (subdir) => {
  const dest = path.join(process.cwd(), env.uploadDir, subdir)
  ensureDir(dest)
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dest),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname)
      const base = path.basename(file.originalname, ext).replace(/\s+/g, '-').toLowerCase()
      const ts = Date.now()
      cb(null, `${base}-${ts}${ext}`)
    }
  })
}
const imageFilter = (req, file, cb) => {
  const ok = /^image\//.test(file.mimetype)
  cb(null, ok)
}

const videoFilter = (req, file, cb) => {
  const ok = /^video\//.test(file.mimetype)
  cb(null, ok)
}

const mediaFilter = (req, file, cb) => {
  const ok = /^(image|video)\//.test(file.mimetype)
  cb(null, ok)
}

const productFilter = (req, file, cb) => {
  // Allow images
  if (/^image\//.test(file.mimetype)) return cb(null, true)
  // Allow 3D models
  const ext = path.extname(file.originalname).toLowerCase()
  if (['.glb', '.gltf', '.fbx', '.obj', '.bin'].includes(ext)) return cb(null, true)
  cb(null, false)
}

let productUpload
let reviewUpload
let verificationUpload
let exchangeUpload
let charityUpload
let isCloudinary = false
try {
  if (env.uploadProvider === 'cloudinary' && env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret) {
    const cloudinary = require('cloudinary').v2
    const { CloudinaryStorage } = require('multer-storage-cloudinary')
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret
    })
    const base = env.cloudinary.baseFolder || 'sportify'
    const makeCloudStorage = (folder) => new CloudinaryStorage({
      cloudinary,
      params: {
        folder: `${base}/${folder}`,
        resource_type: 'image',
        upload_preset: env.cloudinary.uploadPreset || undefined
      }
    })
    const makeCloudStorageVideo = (folder) => new CloudinaryStorage({
      cloudinary,
      params: {
        folder: `${base}/${folder}`,
        resource_type: 'video',
        upload_preset: env.cloudinary.uploadPreset || undefined
      }
    })
    const makeCloudStorageMedia = (folder) => new CloudinaryStorage({
      cloudinary,
      params: async (req, file) => {
        // Determine resource type based on file extension
        const ext = path.extname(file.originalname).toLowerCase()
        let resourceType = 'auto'
        
        // 3D files often need 'raw' or 'image' depending on Cloudinary config, 
        // but 'auto' can be tricky for some GLB files. 
        // We'll default to 'auto' but allow 'raw' if needed.
        if (['.glb', '.gltf', '.fbx', '.obj', '.bin'].includes(ext)) {
          resourceType = 'raw' // Use raw for 3D files to avoid transformation errors
        }
        
        return {
          folder: `${base}/${folder}`,
          resource_type: resourceType,
          upload_preset: env.cloudinary.uploadPreset || undefined,
          public_id: path.basename(file.originalname, ext).replace(/\s+/g, '-').toLowerCase() + '-' + Date.now()
        }
      }
    })
    productUpload = multer({ storage: makeCloudStorageMedia('products'), fileFilter: productFilter })
    reviewUpload = multer({ storage: makeCloudStorage('reviews'), fileFilter: imageFilter })
    verificationUpload = multer({ storage: makeCloudStorage('verification'), fileFilter: imageFilter })
    exchangeUpload = multer({ storage: makeCloudStorage('exchange'), fileFilter: imageFilter })
    charityUpload = multer({ storage: makeCloudStorage('charities'), fileFilter: imageFilter })
    storeImageUpload = multer({ storage: makeCloudStorage('store-images'), fileFilter: imageFilter })
    storeMediaUpload = multer({ storage: makeCloudStorageMedia('store-images'), fileFilter: mediaFilter })
    trainingUpload = multer({ storage: makeCloudStorage('training'), fileFilter: imageFilter })
    isCloudinary = true
  } else {
    productUpload = multer({ storage: makeStorage('products'), fileFilter: productFilter })
    reviewUpload = multer({ storage: makeStorage('reviews'), fileFilter: imageFilter })
    verificationUpload = multer({ storage: makeStorage('verification'), fileFilter: imageFilter })
    exchangeUpload = multer({ storage: makeStorage('exchange'), fileFilter: imageFilter })
    charityUpload = multer({ storage: makeStorage('charities'), fileFilter: imageFilter })
    storeImageUpload = multer({ storage: makeStorage('store-images'), fileFilter: imageFilter })
    storeMediaUpload = multer({ storage: makeStorage('store-images'), fileFilter: mediaFilter })
    trainingUpload = multer({ storage: makeStorage('training'), fileFilter: imageFilter })
  }
} catch (e) {
  productUpload = multer({ storage: makeStorage('products'), fileFilter: productFilter })
  reviewUpload = multer({ storage: makeStorage('reviews'), fileFilter: imageFilter })
  verificationUpload = multer({ storage: makeStorage('verification'), fileFilter: imageFilter })
  exchangeUpload = multer({ storage: makeStorage('exchange'), fileFilter: imageFilter })
  charityUpload = multer({ storage: makeStorage('charities'), fileFilter: imageFilter })
  storeImageUpload = multer({ storage: makeStorage('store-images'), fileFilter: imageFilter })
  storeMediaUpload = multer({ storage: makeStorage('store-images'), fileFilter: mediaFilter })
  trainingUpload = multer({ storage: makeStorage('training'), fileFilter: imageFilter })
}
const filesToImages = (type, files = []) => {
  if (isCloudinary) {
    return files.map(f => ({ url: f.path }))
  }
  return files.map(f => ({ path: `/uploads/${type}/${f.filename}` }))
}
module.exports = { 
  productUpload, 
  reviewUpload, 
  verificationUpload, 
  exchangeUpload,
  charityUpload,
  storeImageUpload, 
  storeMediaUpload,
  trainingUpload,
  filesToImages,
  mediaFilter,
  videoFilter
}
