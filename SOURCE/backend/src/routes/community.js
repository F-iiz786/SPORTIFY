const express = require('express')
const { auth } = require('../middlewares/auth')
const c = require('../controllers/communityController')
const router = express.Router()

// Public routes
router.get('/posts', c.getPosts)
router.get('/posts/:id', c.getPostById)
router.get('/posts/:id/replies', c.getReplies)

// Protected routes (require authentication)
router.post('/posts', auth, c.createPost)
router.put('/posts/:id/upvote', auth, c.upvotePost)
router.delete('/posts/:id', auth, c.deletePost)
router.post('/posts/:id/replies', auth, c.createReply)
router.put('/replies/:id/upvote', auth, c.upvoteReply)
router.delete('/replies/:id', auth, c.deleteReply)

module.exports = router

