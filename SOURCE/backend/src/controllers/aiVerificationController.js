const { ok, error } = require('../utils/response')
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const { spawn } = require('child_process')
const axios = require('axios')
const AITrainingData = require('../models/AITrainingData')
const { trainingUpload } = require('../utils/upload')

// In-memory storage for multer (we'll process and delete files)
const storage = multer.memoryStorage()
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    // Check file extension (more lenient - includes JFIF which is a JPEG variant)
    const allowedExtensions = /\.(jpeg|jpg|jfif|png|webp)$/i
    const extname = allowedExtensions.test(path.extname(file.originalname))
    
    // Check MIME type (be lenient - some browsers don't set mimetype correctly)
    // JFIF files often have image/jpeg MIME type
    const hasValidExtension = extname
    const hasValidMimeType = !file.mimetype || file.mimetype.startsWith('image/')
    
    // If MIME type is image/jpeg but extension is not in list, still allow if it's a known JPEG variant
    const isJpegVariant = file.mimetype === 'image/jpeg' && /\.(jpeg|jpg|jfif)$/i.test(path.extname(file.originalname))
    
    if ((hasValidExtension && hasValidMimeType) || isJpegVariant) {
      return cb(null, true)
    } else {
      console.error('File filter rejected:', {
        originalname: file.originalname,
        mimetype: file.mimetype || 'not set',
        extname: path.extname(file.originalname)
      })
      cb(new Error(`Only image files are allowed (JPEG, JPG, JFIF, PNG, WebP). File: ${file.originalname}, Type: ${file.mimetype || 'unknown'}`))
    }
  }
})

// Sports-Only Object Detection Verification
// Uses custom YOLO model to detect ONLY sports-related objects
// Verification Rules:
// - Run YOLO detection on image
// - Filter detections to sports whitelist
// - Apply confidence threshold (>= 0.30)
// - If ≥1 valid detection → VERIFIED
// - Else → REJECT

// Verify image using Sports-Only YOLO Detection
const verifyImage = async (req, res) => {
  try {
    // Category parameter is no longer required - sports-only detection doesn't need it
    // Keeping it for backward compatibility but not using it
    
    if (!req.file) {
      return error(res, 400, 'No image file provided')
    }
    
    // Save file temporarily
    const tempDir = path.join(__dirname, '../../temp')
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true })
    }
    
    const tempFilePath = path.join(tempDir, `verify_${Date.now()}_${req.file.originalname}`)
    fs.writeFileSync(tempFilePath, req.file.buffer)
    
    try {
      // Run Sports-Only YOLO Detection (Python script)
      // Uses custom sports-only verification logic
      const pythonScript = path.join(__dirname, '../../scripts/sports_verify.py')
      // Try 'python3' first, fallback to 'python' for Windows
      const pythonCmd = process.platform === 'win32' ? 'python' : 'python3'
      
      // Check for custom trained sports model
      const customModelPath = path.join(__dirname, '../../models/sports_detector.pt')
      const modelPath = fs.existsSync(customModelPath) ? customModelPath : null
      
      // Check if Python is available
      const pythonCheck = spawn(pythonCmd, ['--version'])
      pythonCheck.on('error', (err) => {
        console.error('Python not found:', err)
        return error(res, 500, 'Python is not installed or not available. Please install Python 3.8+ and required dependencies.')
      })
      
      const pythonProcess = spawn(pythonCmd, [
        pythonScript,
        tempFilePath,
        ...(modelPath ? [modelPath] : [])
      ])
      
      // Handle spawn errors (Python not found)
      pythonProcess.on('error', (err) => {
        console.error('Failed to spawn Python process:', err)
        // Clean up temp file
        try {
          if (fs.existsSync(tempFilePath)) {
            fs.unlinkSync(tempFilePath)
          }
        } catch (cleanupErr) {
          console.error('Failed to cleanup temp file:', cleanupErr)
        }
        return error(res, 500, `Python execution failed: ${err.message}. Please ensure Python 3.8+ and dependencies (Pillow, ultralytics) are installed.`)
      })
      
      let output = ''
      let errorOutput = ''
      
      pythonProcess.stdout.on('data', (data) => {
        output += data.toString()
      })
      
      pythonProcess.stderr.on('data', (data) => {
        errorOutput += data.toString()
        // Log stderr output for debugging (Python script logs to stderr)
        console.log('Python script stderr:', data.toString())
      })
      
      const result = await new Promise((resolve, reject) => {
        pythonProcess.on('close', (code) => {
          // Clean up temp file
          try {
            if (fs.existsSync(tempFilePath)) {
              fs.unlinkSync(tempFilePath)
            }
          } catch (e) {
            console.error('Error deleting temp file:', e)
          }
          
          // Log output for debugging
          console.log('Python script exit code:', code)
          console.log('Python script stdout:', output)
          console.log('Python script stderr:', errorOutput)
          
          if (code !== 0) {
            // STRICT MODE: Reject if sports verification fails
            console.warn('Sports verification failed:', errorOutput)
            resolve({
              verified: false, // Reject by default if verification fails
              confidence: 0.0,
              detectedObjects: [],
              sportsObjects: [],
              message: `Sports verification failed (exit code ${code}). Error: ${errorOutput.substring(0, 200)}`,
              fallback: true,
              reason: 'verification_service_unavailable'
            })
          } else {
            try {
              const outputTrimmed = output.trim()
              if (!outputTrimmed) {
                console.warn('Python script returned empty output')
                resolve({
                  verified: false,
                  confidence: 0.0,
                  detectedObjects: [],
                  sportsObjects: [],
                  message: 'Verification script returned no result, image rejected',
                  fallback: true,
                  reason: 'empty_output'
                })
                return
              }
              const parsed = JSON.parse(outputTrimmed)
              console.log('Parsed verification result:', JSON.stringify(parsed, null, 2))
              resolve(parsed)
            } catch (e) {
              // STRICT MODE: Reject if parsing fails
              console.error('Failed to parse Python script output:', e)
              console.error('Raw output:', output)
              resolve({
                verified: false,
                confidence: 0.0,
                detectedObjects: [],
                sportsObjects: [],
                message: `Could not parse verification result: ${e.message}. Output: ${output.substring(0, 200)}`,
                fallback: true,
                reason: 'parse_error'
              })
            }
          }
        })
      })
      
      ok(res, {
        verified: result.verified,
        confidence: result.confidence || 0,
        detectedObjects: result.detectedObjects || [],
        sportsObjects: result.sportsObjects || [],
        message: result.message || (result.verified ? 'Sports image verified' : 'Non-sports image detected'),
        sportsObjectCount: result.sportsObjectCount || 0,
        totalObjectCount: result.totalObjectCount || 0
      })
    } catch (err) {
      // Clean up temp file on error
      try {
        if (fs.existsSync(tempFilePath)) {
          fs.unlinkSync(tempFilePath)
        }
      } catch (e) {
        console.error('Error deleting temp file:', e)
      }
      
      console.error('Sports verification error:', err)
      // STRICT MODE: Reject image if verification fails
      ok(res, {
        verified: false,
        confidence: 0.0,
        detectedObjects: [],
        sportsObjects: [],
        message: 'Sports verification service unavailable, image rejected. Please ensure sports detection model is properly configured.',
        fallback: true,
        reason: 'verification_error'
      })
    }
  } catch (e) {
    console.error('Verify image error:', e)
    error(res, 500, 'Failed to verify image')
  }
}

// Train YOLO11 model with new images
const trainModel = async (req, res) => {
  try {
    const { category, images } = req.body // images: array of base64 or URLs
    
    if (!category) {
      return error(res, 400, 'Category is required')
    }
    
    if (!images || images.length === 0) {
      return error(res, 400, 'At least one training image is required')
    }
    
    // Save training images
    const trainDir = path.join(__dirname, '../../training_data', category.replace(/[^a-zA-Z0-9]/g, '_'))
    if (!fs.existsSync(trainDir)) {
      fs.mkdirSync(trainDir, { recursive: true })
    }
    
    const savedImages = []
    for (let i = 0; i < images.length; i++) {
      const imageData = images[i]
      let imageBuffer
      
      if (imageData.startsWith('data:')) {
        // Base64 image
        const base64Data = imageData.split(',')[1]
        imageBuffer = Buffer.from(base64Data, 'base64')
      } else if (imageData.startsWith('http')) {
        // URL - would need to download
        // For now, skip URLs
        continue
      } else {
        continue
      }
      
      const imagePath = path.join(trainDir, `train_${Date.now()}_${i}.jpg`)
      fs.writeFileSync(imagePath, imageBuffer)
      savedImages.push(imagePath)
    }
    
    // Run training script
    const pythonScript = path.join(__dirname, '../../scripts/yolo_train.py')
    // Try 'python3' first, fallback to 'python' for Windows
    const pythonCmd = process.platform === 'win32' ? 'python' : 'python3'
    const pythonProcess = spawn(pythonCmd, [
      pythonScript,
      category,
      trainDir,
      JSON.stringify(savedImages)
    ])
    
    let output = ''
    let errorOutput = ''
    
    pythonProcess.stdout.on('data', (data) => {
      output += data.toString()
    })
    
    pythonProcess.stderr.on('data', (data) => {
      errorOutput += data.toString()
    })
    
    const result = await new Promise((resolve, reject) => {
      pythonProcess.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(errorOutput || 'Training failed'))
        } else {
          try {
            const parsed = JSON.parse(output.trim())
            resolve(parsed)
          } catch (e) {
            resolve({ success: true, message: 'Training completed' })
          }
        }
      })
    })
    
    ok(res, {
      success: true,
      message: 'Model training completed successfully',
      category: category,
      imagesProcessed: savedImages.length,
      ...result
    })
  } catch (e) {
    console.error('Train model error:', e)
    error(res, 500, 'Failed to train model: ' + e.message)
  }
}

// Get training status
const getTrainingStatus = async (req, res) => {
  try {
    const trainDir = path.join(__dirname, '../../training_data')
    const categories = []
    
    if (fs.existsSync(trainDir)) {
      const dirs = fs.readdirSync(trainDir, { withFileTypes: true })
      dirs.forEach(dir => {
        if (dir.isDirectory()) {
          const categoryDir = path.join(trainDir, dir.name)
          const images = fs.readdirSync(categoryDir).filter(f => 
            /\.(jpg|jpeg|png|webp)$/i.test(f)
          )
          categories.push({
            category: dir.name.replace(/_/g, ' '),
            imageCount: images.length,
            lastTrained: fs.statSync(categoryDir).mtime
          })
        }
      })
    }
    
    ok(res, { categories })
  } catch (e) {
    console.error('Get training status error:', e)
    error(res, 500, 'Failed to get training status')
  }
}

// Upload training image (sports or non-sports)
const uploadTrainingImage = async (req, res) => {
  try {
    const { label, category, notes } = req.body
    
    if (!req.file) {
      return error(res, 400, 'No image file provided')
    }
    
    if (!label || !['sports', 'non-sports'].includes(label)) {
      return error(res, 400, 'Label must be either "sports" or "non-sports"')
    }
    
    // Get image URL (Cloudinary or local)
    let imageUrl
    if (req.file.secure_url) {
      // Cloudinary secure URL (HTTPS)
      imageUrl = req.file.secure_url
    } else if (req.file.url) {
      // Cloudinary regular URL
      imageUrl = req.file.url
    } else if (req.file.path) {
      // Check if path is already a full URL (Cloudinary)
      if (req.file.path.startsWith('http://') || req.file.path.startsWith('https://')) {
        imageUrl = req.file.path
      } else {
        // Local storage - normalize path
        let normalizedPath = req.file.path
        
        // Handle Windows absolute paths (C:\path\to\file)
        if (normalizedPath.match(/^[A-Za-z]:\\/)) {
          // Extract relative path from uploads directory
          const uploadsMatch = normalizedPath.match(/uploads[\\/](.+)$/i)
          if (uploadsMatch) {
            normalizedPath = `/uploads/${uploadsMatch[1].replace(/\\/g, '/')}`
          } else {
            // Fallback: use filename
            normalizedPath = `/uploads/training/${req.file.filename}`
          }
        } else if (!normalizedPath.startsWith('/')) {
          // Relative path - make it absolute
          normalizedPath = `/uploads/training/${normalizedPath}`
        }
        
        imageUrl = normalizedPath
      }
    } else if (req.file.filename) {
      // Fallback: use filename
      imageUrl = `/uploads/training/${req.file.filename}`
    } else {
      return error(res, 400, 'Failed to process uploaded image')
    }
    
    console.log('Training image upload details:', {
      hasSecureUrl: !!req.file.secure_url,
      hasUrl: !!req.file.url,
      path: req.file.path,
      filename: req.file.filename,
      finalImageUrl: imageUrl
    })
    
    // Verify the image with Sports-Only Detection to get detected objects
    let detectedObjects = []
    try {
      const tempFilePath = path.join(__dirname, '../../temp', `train_${Date.now()}_${req.file.originalname}`)
      const tempDir = path.dirname(tempFilePath)
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true })
      }
      fs.writeFileSync(tempFilePath, req.file.buffer)
      
      const pythonScript = path.join(__dirname, '../../scripts/sports_verify.py')
      const pythonCmd = process.platform === 'win32' ? 'python' : 'python3'
      
      // Check for custom trained sports model
      const customModelPath = path.join(__dirname, '../../models/sports_detector.pt')
      const modelPath = fs.existsSync(customModelPath) ? customModelPath : null
      
      const pythonProcess = spawn(pythonCmd, [
        pythonScript,
        tempFilePath,
        ...(modelPath ? [modelPath] : [])
      ])
      
      let output = ''
      pythonProcess.stdout.on('data', (data) => {
        output += data.toString()
      })
      
      await new Promise((resolve) => {
        pythonProcess.on('close', () => {
          try {
            const parsed = JSON.parse(output.trim())
            detectedObjects = parsed.detectedObjects || []
          } catch (e) {
            // Ignore parse errors
          }
          if (fs.existsSync(tempFilePath)) {
            fs.unlinkSync(tempFilePath)
          }
          resolve()
        })
      })
    } catch (e) {
      console.error('Error detecting objects for training image:', e)
    }
    
    // Auto-approve training data - AI should handle verification automatically
    // Admin only needs to take action when AI makes mistakes
    const trainingData = await AITrainingData.create({
      imageUrl,
      imagePath: req.file.path || req.file.filename,
      label,
      category: category || null,
      detectedObjects,
      verifiedBy: req.user.id,
      status: 'approved', // Auto-approve by default
      notes: notes || null
    })
    
    ok(res, {
      success: true,
      message: 'Training image uploaded successfully',
      trainingData: trainingData
    })
  } catch (e) {
    console.error('Upload training image error:', e)
    error(res, 500, 'Failed to upload training image: ' + e.message)
  }
}

// Get all training data (for admin review)
const getTrainingData = async (req, res) => {
  try {
    const { label, status, isIncorrectVerification } = req.query
    
    const query = {}
    if (label) query.label = label
    if (status) query.status = status
    if (isIncorrectVerification === 'true') query.isIncorrectVerification = true
    
    const trainingData = await AITrainingData.find(query)
      .populate('verifiedBy', 'fullName email')
      .sort({ createdAt: -1 })
      .lean()
    
    ok(res, { trainingData })
  } catch (e) {
    console.error('Get training data error:', e)
    error(res, 500, 'Failed to get training data')
  }
}

// Mark incorrect verification - when AI incorrectly verifies non-sports as sports
const markIncorrectVerification = async (req, res) => {
  try {
    const { imageUrl, detectedObjects, originalVerification, category, productId, imageIndex } = req.body
    
    if (!imageUrl) {
      return error(res, 400, 'Image URL is required')
    }
    
    // Auto-approve incorrect verifications - admin is correcting AI mistake
    // This tells AI "you were wrong, this is non-sports"
    const trainingData = await AITrainingData.create({
      imageUrl,
      label: 'non-sports', // AI incorrectly verified this as sports, so it's non-sports
      category: category || null,
      detectedObjects: detectedObjects || [],
      verifiedBy: req.user.id,
      status: 'approved', // Auto-approve - admin correction is trusted
      isIncorrectVerification: true,
      originalVerification: originalVerification || {},
      notes: `AI incorrectly verified this as sports. Admin correction: This is non-sports.${productId ? ` Product ID: ${productId}` : ''}`
    })
    
    console.log(`Admin corrected AI mistake: Image marked as non-sports (was incorrectly verified as sports)`)
    
    ok(res, {
      success: true,
      message: 'AI mistake recorded. This will help improve the model.',
      trainingData: trainingData
    })
  } catch (e) {
    console.error('Mark incorrect verification error:', e)
    error(res, 500, 'Failed to mark incorrect verification: ' + e.message)
  }
}

// Get incorrect verifications that need admin review
const getIncorrectVerifications = async (req, res) => {
  try {
    // Get products that were verified but admin flagged as incorrect
    // This shows products where AI verified non-sports images as sports
    const incorrectVerifications = await AITrainingData.find({
      isIncorrectVerification: true
    })
      .populate('verifiedBy', 'fullName email')
      .sort({ createdAt: -1 })
      .lean()
    
    ok(res, { incorrectVerifications })
  } catch (e) {
    console.error('Get incorrect verifications error:', e)
    error(res, 500, 'Failed to get incorrect verifications')
  }
}

// Approve/reject training data
const reviewTrainingData = async (req, res) => {
  try {
    const { id } = req.params
    const { action, notes } = req.body // action: 'approve' or 'reject'
    
    if (!['approve', 'reject'].includes(action)) {
      return error(res, 400, 'Action must be either "approve" or "reject"')
    }
    
    const trainingData = await AITrainingData.findById(id)
    if (!trainingData) {
      return error(res, 404, 'Training data not found')
    }
    
    trainingData.status = action === 'approve' ? 'approved' : 'rejected'
    if (notes) {
      trainingData.notes = notes
    }
    await trainingData.save()
    
    ok(res, {
      success: true,
      message: `Training data ${action}d successfully`,
      trainingData: trainingData
    })
  } catch (e) {
    console.error('Review training data error:', e)
    error(res, 500, 'Failed to review training data: ' + e.message)
  }
}

// Retrain model with approved training data
const retrainModel = async (req, res) => {
  try {
    // Get all approved training data
    const approvedData = await AITrainingData.find({ 
      status: 'approved',
      label: { $in: ['sports', 'non-sports'] }
    }).lean()
    
    if (approvedData.length === 0) {
      return error(res, 400, 'No approved training data available')
    }
    
    // Organize by label
    const sportsData = approvedData.filter(d => d.label === 'sports')
    const nonSportsData = approvedData.filter(d => d.label === 'non-sports')
    
    // Save training images temporarily
    const trainDir = path.join(__dirname, '../../training_data/sports_classification')
    if (!fs.existsSync(trainDir)) {
      fs.mkdirSync(trainDir, { recursive: true })
    }
    
    const sportsDir = path.join(trainDir, 'sports')
    const nonSportsDir = path.join(trainDir, 'non_sports')
    if (!fs.existsSync(sportsDir)) fs.mkdirSync(sportsDir, { recursive: true })
    if (!fs.existsSync(nonSportsDir)) fs.mkdirSync(nonSportsDir, { recursive: true })
    
    // Helper function to resolve image path/URL to actual file
    const resolveImagePath = (imageUrl) => {
      if (!imageUrl) return null
      
      // Handle Windows absolute paths (C:\path\to\file)
      if (imageUrl.match(/^[A-Za-z]:[\\/]/)) {
        // Extract relative path from uploads directory
        const uploadsMatch = imageUrl.match(/uploads[\\/](.+)$/i)
        if (uploadsMatch) {
          const relativePath = uploadsMatch[1].replace(/\\/g, '/')
          const backendRoot = path.join(__dirname, '../../')
          return path.join(backendRoot, 'uploads', relativePath)
        }
        // If it's already a full Windows path, use it directly
        return imageUrl
      }
      
      // Handle local paths starting with /uploads
      if (imageUrl.startsWith('/uploads')) {
        const backendRoot = path.join(__dirname, '../../')
        return path.join(backendRoot, imageUrl.substring(1).replace(/\//g, path.sep))
      }
      
      // Handle relative paths
      if (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://') && !path.isAbsolute(imageUrl)) {
        const backendRoot = path.join(__dirname, '../../')
        return path.join(backendRoot, 'uploads', 'training', imageUrl)
      }
      
      // For HTTP/HTTPS URLs, return null (will need to download)
      if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
        return null // Will download
      }
      
      return imageUrl
    }
    
    // Helper function to copy or download image
    const copyImageToTrainingDir = async (imageUrl, targetDir, index) => {
      try {
        const localPath = resolveImagePath(imageUrl)
        
        // If it's a local file path
        if (localPath && fs.existsSync(localPath)) {
          const ext = path.extname(localPath) || '.jpg'
          const filename = `train_${Date.now()}_${index}${ext}`
          const targetPath = path.join(targetDir, filename)
          fs.copyFileSync(localPath, targetPath)
          return true
        }
        
        // If it's a URL, download it
        if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
          const response = await axios.get(imageUrl, { responseType: 'arraybuffer' })
          const ext = path.extname(imageUrl) || '.jpg'
          const filename = `train_${Date.now()}_${index}${ext}`
          const targetPath = path.join(targetDir, filename)
          fs.writeFileSync(targetPath, response.data)
          return true
        }
        
        return false
      } catch (err) {
        console.error(`Failed to copy image ${imageUrl}:`, err.message)
        return false
      }
    }
    
    // Copy sports images to training directory
    let sportsCopied = 0
    for (let i = 0; i < sportsData.length; i++) {
      const copied = await copyImageToTrainingDir(sportsData[i].imageUrl, sportsDir, i)
      if (copied) sportsCopied++
    }
    
    // Copy non-sports images to training directory
    let nonSportsCopied = 0
    for (let i = 0; i < nonSportsData.length; i++) {
      const copied = await copyImageToTrainingDir(nonSportsData[i].imageUrl, nonSportsDir, i)
      if (copied) nonSportsCopied++
    }
    
    // Check if we actually copied any images
    if (sportsCopied === 0 && nonSportsCopied === 0) {
      return error(res, 400, 'No training images found. Please upload training images first.')
    }
    
    console.log(`Copied ${sportsCopied} sports images and ${nonSportsCopied} non-sports images to training directories`)
    
    // Run sports model training script
    const pythonScript = path.join(__dirname, '../../scripts/sports_train.py')
    const pythonCmd = process.platform === 'win32' ? 'python' : 'python3'
    
    // Check if training script exists
    if (!fs.existsSync(pythonScript)) {
      return error(res, 500, 'Training script not found. Please create sports_train.py')
    }
    
    // Since we're using YOLO object detection with pre-trained model,
    // we don't need to actually train. The pre-trained model already detects sports objects.
    // Training would require bounding box annotations which we don't have.
    // Instead, we validate the training data and confirm the setup.
    
    const pythonProcess = spawn(pythonCmd, [
      pythonScript,
      trainDir,
      '50', // epochs (not used for validation)
      '640' // imgsz (not used for validation)
    ])
    
    let output = ''
    let errorOutput = ''
    
    pythonProcess.stdout.on('data', (data) => {
      output += data.toString()
    })
    
    pythonProcess.stderr.on('data', (data) => {
      errorOutput += data.toString()
    })
    
    const result = await new Promise((resolve, reject) => {
      pythonProcess.on('close', (code) => {
        // Try to parse output regardless of exit code
        let parsedResult = null
        try {
          const outputTrimmed = output.trim()
          if (outputTrimmed) {
            parsedResult = JSON.parse(outputTrimmed)
          }
        } catch (e) {
          // Output is not JSON, that's okay
          console.log('Python script output (non-JSON):', output)
        }
        
        if (code !== 0) {
          // Script exited with error
          const errorMsg = parsedResult?.error || errorOutput || 'Training script failed'
          console.error('Training script error:', { code, errorOutput, parsedResult })
          reject(new Error(errorMsg))
        } else {
          // Script exited successfully
          if (parsedResult) {
            if (parsedResult.success === false) {
              reject(new Error(parsedResult.error || parsedResult.message || 'Training failed'))
            } else {
              resolve(parsedResult)
            }
          } else {
            // No JSON output, but script succeeded - assume validation passed
            resolve({ 
              success: true, 
              message: 'Training data validated successfully',
              note: 'Using pre-trained YOLO11n model with sports object detection. No custom training needed.',
              sports_images: sportsCopied,
              non_sports_images: nonSportsCopied
            })
          }
        }
      })
    })
    
    // Model versioning info
    const customModelPath = path.join(__dirname, '../../models/sports_detector.pt')
    const hasCustomModel = fs.existsSync(customModelPath)
    const modelVersion = hasCustomModel 
      ? `custom-${fs.statSync(customModelPath).mtime.getTime()}` 
      : 'pre-trained-yolo11n'
    
    // Mark training data as used_for_training after validation
    const updatePromises = approvedData.map(data => {
      return AITrainingData.findByIdAndUpdate(data._id, { 
        status: 'used_for_training' 
      })
    })
    await Promise.all(updatePromises)
    
    ok(res, {
      success: true,
      message: result.message || 'Training data validated. Using pre-trained YOLO11n model for sports object detection.',
      sportsImages: result.sports_images || sportsCopied,
      nonSportsImages: result.non_sports_images || nonSportsCopied,
      totalImages: sportsCopied + nonSportsCopied,
      modelVersion,
      hasCustomModel,
      modelPath: hasCustomModel ? customModelPath : 'yolo11n.pt (pre-trained)',
      note: result.note || 'Pre-trained YOLO11n model detects sports objects automatically. Custom training requires bounding box annotations.',
      ...result
    })
  } catch (e) {
    console.error('Retrain model error:', e)
    error(res, 500, 'Failed to retrain model: ' + e.message)
  }
}

module.exports = {
  verifyImage: [upload.single('image'), verifyImage],
  trainModel,
  getTrainingStatus,
  uploadTrainingImage: [trainingUpload.single('image'), uploadTrainingImage],
  getTrainingData,
  markIncorrectVerification,
  getIncorrectVerifications,
  reviewTrainingData,
  retrainModel
}

