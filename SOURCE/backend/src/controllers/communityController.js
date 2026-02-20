const mongoose = require('mongoose')
const CommunityPost = require('../models/CommunityPost')
const CommunityReply = require('../models/CommunityReply')
const User = require('../models/User')
const Category = require('../models/Category')
const { ok, created, error } = require('../utils/response')

// Get all posts with filters
const getPosts = async (req, res) => {
  try {
    const { categoryId, sortBy = 'createdAt', sortOrder = 'desc', limit = 20, page = 1 } = req.query
    
    console.log('📥 getPosts called with query params:', { 
      categoryId, 
      categoryIdType: typeof categoryId,
      categoryIdValue: categoryId,
      sortBy, 
      sortOrder, 
      limit, 
      page,
      allQueryParams: Object.keys(req.query)
    })
    
    const query = { status: 'active' }
    
    // Check if categoryId exists and is valid
    if (categoryId !== undefined && categoryId !== null && categoryId !== 'all' && String(categoryId).trim() !== '' && String(categoryId) !== 'undefined') {
      const categoryIdStr = String(categoryId).trim()
      if (mongoose.Types.ObjectId.isValid(categoryIdStr)) {
        query.categoryId = categoryIdStr
        console.log('✅ Filtering by categoryId:', categoryIdStr)
      } else {
        console.warn('❌ Invalid categoryId format:', categoryIdStr)
      }
    } else {
      console.log('ℹ️ No category filter applied (categoryId:', categoryId, ', type:', typeof categoryId, ')')
    }
    
    console.log('🔍 Final MongoDB query:', JSON.stringify(query, null, 2))
    
    const skip = (Number(page) - 1) * Number(limit)
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 }
    
    // For trending, sort by upvotes + replies count, then by createdAt
    if (sortBy === 'trending') {
      const posts = await CommunityPost.find(query)
        .populate('authorId', 'fullName email role')
        .populate('categoryId', 'name iconKey')
        .select('+upvotedBy')
        .sort({ createdAt: -1 })
        .limit(Number(limit) * 2)
        .lean()
      
      // Get reply counts for each post
      const postsWithReplies = await Promise.all(posts.map(async (post) => {
        const replyCount = await CommunityReply.countDocuments({ 
          postId: post._id, 
          status: 'active' 
        })
        return {
          ...post,
          replies: replyCount,
          trendingScore: (post.upvotes || 0) + replyCount
        }
      }))
      
      // Sort by trending score
      postsWithReplies.sort((a, b) => b.trendingScore - a.trendingScore)
      
      const paginatedPosts = postsWithReplies.slice(skip, skip + Number(limit))
      
      return ok(res, { 
        posts: paginatedPosts,
        pagination: {
          page: Number(page),
          pages: Math.ceil(postsWithReplies.length / Number(limit)),
          total: postsWithReplies.length
        }
      })
    }
    
    const [posts, total] = await Promise.all([
      CommunityPost.find(query)
        .populate('authorId', 'fullName email role')
        .populate('categoryId', 'name iconKey')
        .select('+upvotedBy')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      CommunityPost.countDocuments(query)
    ])
    
    // Get reply counts for each post
    const postsWithReplies = await Promise.all(posts.map(async (post) => {
      const replyCount = await CommunityReply.countDocuments({ 
        postId: post._id, 
        status: 'active' 
      })
      return {
        ...post,
        replies: replyCount
      }
    }))
    
    ok(res, { 
      posts: postsWithReplies,
      pagination: {
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
        total
      }
    })
  } catch (err) {
    console.error('Error fetching posts:', err)
    error(res, 500, 'Failed to fetch posts')
  }
}

// Get single post by ID
const getPostById = async (req, res) => {
  try {
    const post = await CommunityPost.findOne({ 
      _id: req.params.id, 
      status: 'active' 
    })
      .populate('authorId', 'fullName email role')
      .populate('categoryId', 'name iconKey')
      .lean()
    
    if (!post) {
      return error(res, 404, 'Post not found')
    }
    
    // Increment view count
    await CommunityPost.findByIdAndUpdate(req.params.id, { 
      $inc: { views: 1 } 
    })
    
    post.views = (post.views || 0) + 1
    
    // Get reply count
    const replyCount = await CommunityReply.countDocuments({ 
      postId: post._id, 
      status: 'active' 
    })
    post.replies = replyCount
    
    ok(res, { post })
  } catch (err) {
    console.error('Error fetching post:', err)
    error(res, 500, 'Failed to fetch post')
  }
}

// Create a new post
const createPost = async (req, res) => {
  try {
    const { title, content, categoryId, tags } = req.body
    
    console.log('Create post request:', { 
      title, 
      content: content?.substring(0, 50), 
      categoryId, 
      tags,
      hasUser: !!req.user,
      userId: req.user?.id,
      xUserId: req.headers['x-user-id']
    })
    
    if (!title || !content) {
      return error(res, 400, 'Title and content are required')
    }
    
    // Get user ID from req.user.id or X-User-Id header
    const userId = req.user?.id || req.headers['x-user-id']
    if (!userId) {
      console.error('No user ID found in request')
      return error(res, 401, 'User authentication required')
    }
    
    // Validate categoryId if provided
    let validCategoryId = null
    if (categoryId && String(categoryId).trim() !== '') {
      try {
        const category = await Category.findById(categoryId)
        if (category) {
          validCategoryId = categoryId
        } else {
          console.warn('Invalid categoryId provided:', categoryId)
        }
      } catch (catErr) {
        console.warn('Error validating categoryId:', catErr.message)
      }
    }
    
    const postData = {
      authorId: userId,
      title: title.trim(),
      content: content.trim(),
      tags: Array.isArray(tags) ? tags.map(t => String(t).trim().toLowerCase()).filter(t => t) : [],
      images: []
    }
    
    if (validCategoryId) {
      postData.categoryId = validCategoryId
    }
    
    console.log('Creating post with data:', { ...postData, content: postData.content.substring(0, 50) })
    
    const post = new CommunityPost(postData)
    
    await post.save()
    
    console.log('Post saved successfully:', post._id)
    
    const populatedPost = await CommunityPost.findById(post._id)
      .populate('authorId', 'fullName email role')
      .populate('categoryId', 'name iconKey')
      .lean()
    
    if (!populatedPost) {
      return error(res, 500, 'Post created but could not be retrieved')
    }
    
    populatedPost.replies = 0
    
    created(res, { post: populatedPost })
  } catch (err) {
    console.error('Error creating post:', err)
    console.error('Error stack:', err.stack)
    error(res, 500, `Failed to create post: ${err.message}`)
  }
}

// Upvote a post
const upvotePost = async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id)
    if (!post) {
      return error(res, 404, 'Post not found')
    }
    
    const userId = req.user?.id || req.headers['x-user-id']
    if (!userId) {
      return error(res, 401, 'User authentication required')
    }
    const isUpvoted = post.upvotedBy && post.upvotedBy.includes(userId)
    
    if (isUpvoted) {
      // Remove upvote
      post.upvotes = Math.max(0, (post.upvotes || 0) - 1)
      post.upvotedBy = post.upvotedBy.filter(id => String(id) !== String(userId))
    } else {
      // Add upvote
      post.upvotes = (post.upvotes || 0) + 1
      if (!post.upvotedBy) {
        post.upvotedBy = []
      }
      post.upvotedBy.push(userId)
    }
    
    await post.save()
    
    ok(res, { upvotes: post.upvotes, isUpvoted: !isUpvoted })
  } catch (err) {
    console.error('Error upvoting post:', err)
    error(res, 500, 'Failed to upvote post')
  }
}

// Get replies for a post
const getReplies = async (req, res) => {
  try {
    const replies = await CommunityReply.find({ 
      postId: req.params.id, 
      status: 'active',
      parentReplyId: null // Only top-level replies
    })
      .populate('authorId', 'fullName email role')
      .select('+upvotedBy')
      .sort({ createdAt: 1 })
      .lean()
    
    ok(res, { replies })
  } catch (err) {
    console.error('Error fetching replies:', err)
    error(res, 500, 'Failed to fetch replies')
  }
}

// Create a reply
const createReply = async (req, res) => {
  try {
    const { content, parentReplyId } = req.body
    
    if (!content) {
      return error(res, 400, 'Content is required')
    }
    
    // Verify post exists
    const post = await CommunityPost.findById(req.params.id)
    if (!post) {
      return error(res, 404, 'Post not found')
    }
    
    const userId = req.user?.id || req.headers['x-user-id']
    if (!userId) {
      return error(res, 401, 'User authentication required')
    }
    
    const reply = new CommunityReply({
      postId: req.params.id,
      authorId: userId,
      content: content.trim(),
      parentReplyId: parentReplyId || null
    })
    
    await reply.save()
    
    const populatedReply = await CommunityReply.findById(reply._id)
      .populate('authorId', 'fullName email role')
      .lean()
    
    created(res, { reply: populatedReply })
  } catch (err) {
    console.error('Error creating reply:', err)
    error(res, 500, 'Failed to create reply')
  }
}

// Upvote a reply
const upvoteReply = async (req, res) => {
  try {
    const reply = await CommunityReply.findById(req.params.id)
    if (!reply) {
      return error(res, 404, 'Reply not found')
    }
    
    const userId = req.user?.id || req.headers['x-user-id']
    if (!userId) {
      return error(res, 401, 'User authentication required')
    }
    
    const isUpvoted = reply.upvotedBy && reply.upvotedBy.includes(userId)
    
    if (isUpvoted) {
      // Remove upvote
      reply.upvotes = Math.max(0, (reply.upvotes || 0) - 1)
      reply.upvotedBy = reply.upvotedBy.filter(id => String(id) !== String(userId))
    } else {
      // Add upvote
      reply.upvotes = (reply.upvotes || 0) + 1
      if (!reply.upvotedBy) {
        reply.upvotedBy = []
      }
      reply.upvotedBy.push(userId)
    }
    
    await reply.save()
    
    ok(res, { upvotes: reply.upvotes, isUpvoted: !isUpvoted })
  } catch (err) {
    console.error('Error upvoting reply:', err)
    error(res, 500, 'Failed to upvote reply')
  }
}

// Delete a post
const deletePost = async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id)
    if (!post) {
      return error(res, 404, 'Post not found')
    }
    
    const userId = req.user?.id || req.headers['x-user-id']
    if (!userId) {
      console.error('Delete post: No user ID found', { 
        hasUser: !!req.user, 
        userId: req.user?.id,
        xUserId: req.headers['x-user-id']
      })
      return error(res, 401, 'User authentication required')
    }
    
    console.log('Delete post check:', {
      postId: post._id,
      postAuthorId: post.authorId,
      userId: userId,
      match: String(post.authorId) === String(userId)
    })
    
    // Check if user is the author
    if (String(post.authorId) !== String(userId)) {
      console.error('Delete post: User is not the author', {
        postAuthorId: post.authorId,
        userId: userId
      })
      return error(res, 403, 'You can only delete your own posts')
    }
    
    // Soft delete by setting status to 'deleted'
    post.status = 'deleted'
    await post.save()
    
    // Also delete all replies to this post
    await CommunityReply.updateMany(
      { postId: post._id },
      { status: 'deleted' }
    )
    
    console.log('Post deleted successfully:', post._id)
    ok(res, { message: 'Post deleted successfully' })
  } catch (err) {
    console.error('Error deleting post:', err)
    error(res, 500, 'Failed to delete post')
  }
}

// Delete a reply
const deleteReply = async (req, res) => {
  try {
    const reply = await CommunityReply.findById(req.params.id)
    if (!reply) {
      return error(res, 404, 'Reply not found')
    }
    
    const userId = req.user?.id || req.headers['x-user-id']
    if (!userId) {
      return error(res, 401, 'User authentication required')
    }
    
    // Check if user is the author
    if (String(reply.authorId) !== String(userId)) {
      return error(res, 403, 'You can only delete your own replies')
    }
    
    // Soft delete by setting status to 'deleted'
    reply.status = 'deleted'
    await reply.save()
    
    ok(res, { message: 'Reply deleted successfully' })
  } catch (err) {
    console.error('Error deleting reply:', err)
    error(res, 500, 'Failed to delete reply')
  }
}

module.exports = {
  getPosts,
  getPostById,
  createPost,
  upvotePost,
  deletePost,
  getReplies,
  createReply,
  upvoteReply,
  deleteReply
}

