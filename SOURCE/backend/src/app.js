const express = require('express')
const morgan = require('morgan')
const cors = require('cors')
const path = require('path')
const env = require('./config/env')
const mongoose = require('mongoose')
const routes = require('./routes')
const errorHandler = require('./middlewares/error')
const swaggerUi = require('swagger-ui-express')
const swaggerSpec = require('./docs/swagger')
const app = express()
// CORS configuration - localhost only
const allowedOrigins = [
  // Include origins from environment variables
  ...env.corsOrigins
].filter((value, index, self) => self.indexOf(value) === index) // Remove duplicates

// Add localhost for local development
allowedOrigins.push('http://localhost:5173', 'http://localhost:3000', 'http://localhost:5174')

app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return cb(null, true)
    
    // Allow all origins if '*' is specified in env
    if (env.corsOrigin === '*' || env.corsOrigins.includes('*')) {
      return cb(null, true)
    }
    
    // Check if origin is in allowed list
    if (allowedOrigins.includes(origin)) {
      return cb(null, true)
    }
    
    // In development, allow all localhost ports (for Vite's dynamic port assignment)
    if (process.env.NODE_ENV !== 'production') {
      const localhostRegex = /^https?:\/\/localhost(:\d+)?$/
      if (localhostRegex.test(origin)) return cb(null, true)
    }
    
    // Log blocked origin for debugging
    console.warn(`[CORS] Blocked origin: ${origin}. Allowed origins:`, allowedOrigins)
    cb(null, false)
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-User-Id', 'x-user-id']
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(morgan('dev'))
app.get('/', (req, res) => {
  res.redirect('/api-docs')
})
app.get('/health', (req, res) => res.json({ success: true, message: 'ok' }))
app.use('/uploads', express.static(path.join(process.cwd(), env.uploadDir)))

// Swagger UI setup with options (using serveFiles for v5.x compatibility)
const swaggerOptions = {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'SPORTIFY API Documentation',
  explorer: true
}

// Swagger UI routes - use serveFiles for proper static file handling in production
app.use('/api-docs', swaggerUi.serveFiles(swaggerSpec, swaggerOptions), swaggerUi.setup(swaggerSpec, swaggerOptions))
app.get('/api-docs/swagger.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json')
  res.json(swaggerSpec)
})
app.use((req, res, next) => {
  const ready = mongoose.connection && mongoose.connection.readyState === 1
  if (!ready && req.path.startsWith('/api') && !req.path.startsWith('/api/categories')) {
    return res.status(503).json({ success: false, error: 'Service unavailable' })
  }
  next()
})
app.use('/api', routes)
app.use(errorHandler)
module.exports = app
