const UserActivity = require('../models/UserActivity');
const Product = require('../models/Product');
const mongoose = require('mongoose');
const redisClient = {
  isOpen: false,
  get: async () => null,
  set: async () => null,
  del: async () => null
}; // Mock redis if module missing

// Helper to safely access Redis
const getCache = async (key) => {
  try {
    if (redisClient.isOpen) {
      const data = await redisClient.get(key);
      return data ? JSON.parse(data) : null;
    }
  } catch (e) {
    return null;
  }
};

const setCache = async (key, value, ttl = 3600) => {
  try {
    if (redisClient.isOpen) {
      await redisClient.set(key, JSON.stringify(value), { EX: ttl });
    }
  } catch (e) {
    // Ignore cache errors
  }
};

// Helper to get trending products (cached)
const fetchTrendingProducts = async (limit = 10) => {
  const cacheKey = `trending_products_${limit}`;
  const cached = await getCache(cacheKey);
  if (cached) return cached;

  // 1. Get most viewed/interacted products in last 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const trendingActivities = await UserActivity.aggregate([
    {
      $match: {
        timestamp: { $gte: sevenDaysAgo },
        eventType: { $in: ['view', 'purchase', 'add_to_cart'] }
      }
    },
    {
      $group: {
        _id: '$productId',
        score: {
          $sum: {
            $switch: {
              branches: [
                { case: { $eq: ['$eventType', 'purchase'] }, then: 5 },
                { case: { $eq: ['$eventType', 'add_to_cart'] }, then: 3 },
                { case: { $eq: ['$eventType', 'view'] }, then: 1 }
              ],
              default: 0
            }
          }
        }
      }
    },
    { $sort: { score: -1 } },
    { $limit: limit * 2 } // Fetch more to filter
  ]);

  const productIds = trendingActivities.map(a => a._id).filter(id => id);
  
  const products = await Product.find({ _id: { $in: productIds } })
    .select('name price images category brand rating numReviews countInStock')
    .lean();

  // Sort back to match score order
  const sortedProducts = products.sort((a, b) => {
    const scoreA = trendingActivities.find(t => t._id.toString() === a._id.toString())?.score || 0;
    const scoreB = trendingActivities.find(t => t._id.toString() === b._id.toString())?.score || 0;
    return scoreB - scoreA;
  }).slice(0, limit);

  await setCache(cacheKey, sortedProducts, 3600);
  return sortedProducts;
};

exports.trackEvent = async (req, res) => {
  try {
    const { userId, productId, eventType, metadata, sessionId, deviceType, pageUrl } = req.body;

    if (!eventType) {
      return res.status(400).json({ message: 'Event type is required' });
    }

    const activity = new UserActivity({
      userId: userId || req.user?._id,
      sessionId,
      productId,
      eventType,
      metadata,
      deviceType,
      pageUrl
    });

    await activity.save();
    
    // Invalidate user recommendations cache
    if (userId && ['purchase', 'add_to_cart', 'view'].includes(eventType)) {
        try {
            const commonLimits = [4, 6, 8, 10, 12, 20];
            const keys = commonLimits.map(limit => `recommendations_${userId}_${limit}`);
            if (redisClient.isOpen) {
                await redisClient.del(keys);
            }
        } catch (e) {}
    }

    res.status(201).json({ success: true, message: 'Event tracked' });
  } catch (error) {
    console.error('Track event error:', error);
    res.status(500).json({ message: 'Server error tracking event' });
  }
};

exports.getRecommendations = async (req, res) => {
  try {
    const userId = req.params.userId || req.user?._id;
    const limit = parseInt(req.query.limit) || 6;

    // Cold Start: If no user, return trending
    if (!userId) {
      const trending = await fetchTrendingProducts(limit);
      return res.json(trending);
    }

    const cacheKey = `recommendations_${userId}_${limit}`;
    const cached = await getCache(cacheKey);
    if (cached) return res.json(cached);

    // 1. Build User Profile from Recent Activity
    const recentActivity = await UserActivity.find({ userId })
      .sort({ timestamp: -1 })
      .limit(50)
      .populate('productId');

    if (recentActivity.length === 0) {
      const trending = await fetchTrendingProducts(limit);
      return res.json(trending);
    }

    const viewedProductIds = new Set();
    const categoryScores = {};
    const brandScores = {};
    let totalPrice = 0;
    let priceCount = 0;

    recentActivity.forEach(act => {
      if (!act.productId) return;
      
      const pid = act.productId._id.toString();
      viewedProductIds.add(pid);
      
      // Weight events
      let weight = 1;
      if (act.eventType === 'add_to_cart') weight = 3;
      if (act.eventType === 'purchase') weight = 5;

      // Category Affinity
      const cat = act.productId.category;
      if (cat) categoryScores[cat] = (categoryScores[cat] || 0) + weight;

      // Brand Affinity
      const brand = act.productId.brand;
      if (brand) brandScores[brand] = (brandScores[brand] || 0) + weight;

      // Price Sensitivity
      if (act.productId.price) {
        totalPrice += act.productId.price;
        priceCount++;
      }
    });

    const avgPrice = priceCount > 0 ? totalPrice / priceCount : 0;
    const topCategories = Object.keys(categoryScores).sort((a, b) => categoryScores[b] - categoryScores[a]).slice(0, 3);
    const topBrands = Object.keys(brandScores).sort((a, b) => brandScores[b] - brandScores[a]).slice(0, 3);

    // 2. Candidate Generation

    // A. Collaborative Filtering (Users who bought what you bought)
    // Find similar users
    const similarUsers = await UserActivity.distinct('userId', {
      productId: { $in: Array.from(viewedProductIds) },
      userId: { $ne: userId }
    });

    let collabCandidates = [];
    if (similarUsers.length > 0) {
      collabCandidates = await UserActivity.aggregate([
        { 
          $match: { 
            userId: { $in: similarUsers },
            eventType: { $in: ['purchase', 'add_to_cart'] }, // Strong signals only
            productId: { $nin: Array.from(viewedProductIds).map(id => new mongoose.Types.ObjectId(id)) }
          } 
        },
        {
          $group: {
            _id: '$productId',
            score: { $sum: 1 }
          }
        },
        { $sort: { score: -1 } },
        { $limit: limit * 2 }
      ]);
    }

    // B. Content-Based Filtering
    // Find products in top categories/brands similar to price range
    const contentCandidates = await Product.find({
      category: { $in: topCategories },
      _id: { $nin: Array.from(viewedProductIds) },
      price: { $gte: avgPrice * 0.5, $lte: avgPrice * 1.5 } // Price range filter
    })
    .sort({ rating: -1 })
    .limit(limit * 2)
    .select('_id rating numReviews price category brand');

    // 3. Scoring & Ranking
    const candidates = new Map();

    // Helper to add/update score
    const addScore = (id, score) => {
      const pid = id.toString();
      if (!candidates.has(pid)) candidates.set(pid, 0);
      candidates.set(pid, candidates.get(pid) + score);
    };

    // Process Collab Candidates (Weight: High)
    collabCandidates.forEach(c => addScore(c._id, c.score * 2));

    // Process Content Candidates (Weight: Medium)
    contentCandidates.forEach(c => {
      let score = 10; // Base score for content match
      if (topBrands.includes(c.brand)) score += 5;
      score += (c.rating || 0) * 2; // Add rating boost
      addScore(c._id, score);
    });

    // 4. Fetch Details & Final Sort
    const candidateIds = Array.from(candidates.keys());
    const finalProducts = await Product.find({ _id: { $in: candidateIds } })
      .select('name price images category brand rating numReviews countInStock')
      .lean();

    const rankedProducts = finalProducts.map(p => ({
      ...p,
      finalScore: candidates.get(p._id.toString()) || 0
    })).sort((a, b) => b.finalScore - a.finalScore);

    // 5. Fallback if not enough
    let results = rankedProducts;
    if (results.length < limit) {
      const trending = await fetchTrendingProducts(limit - results.length);
      const currentIds = new Set(results.map(p => p._id.toString()));
      const newTrending = trending.filter(p => !currentIds.has(p._id.toString()));
      results = [...results, ...newTrending];
    }

    const finalRecs = results.slice(0, limit);
    await setCache(cacheKey, finalRecs, 600);

    res.json(finalRecs);

  } catch (error) {
    console.error('Recommendation error:', error);
    res.status(500).json({ message: 'Server error fetching recommendations' });
  }
};

exports.getTrending = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const products = await fetchTrendingProducts(limit);
    res.json(products);
  } catch (error) {
    console.error('Trending error:', error);
    res.status(500).json({ message: 'Server error fetching trending products' });
  }
};

exports.getSimilarProducts = async (req, res) => {
  try {
    const { productId } = req.params;
    const limit = parseInt(req.query.limit) || 4;

    if (!productId) {
      return res.status(400).json({ message: 'Product ID is required' });
    }

    const cacheKey = `similar_products_${productId}_${limit}`;
    const cached = await getCache(cacheKey);
    if (cached) return res.json(cached);

    // 1. Item-Based Collaborative Filtering (People who bought X also bought Y)
    const usersWhoBought = await UserActivity.distinct('userId', {
      productId: productId,
      eventType: { $in: ['purchase', 'add_to_cart'] }
    });

    let similarProductIds = [];
    if (usersWhoBought.length > 0) {
      const similarActivities = await UserActivity.aggregate([
        {
          $match: {
            userId: { $in: usersWhoBought },
            productId: { $ne: new mongoose.Types.ObjectId(productId) },
            eventType: { $in: ['purchase', 'add_to_cart', 'view'] }
          }
        },
        {
          $group: {
            _id: '$productId',
            score: { $sum: 1 }
          }
        },
        { $sort: { score: -1 } },
        { $limit: limit }
      ]);
      similarProductIds = similarActivities.map(a => a._id);
    }

    let similarProducts = [];
    if (similarProductIds.length > 0) {
      similarProducts = await Product.find({ _id: { $in: similarProductIds } })
        .select('name price images category brand rating numReviews countInStock')
        .lean();
    }

    // 2. Content-Based Fallback
    if (similarProducts.length < limit) {
      const sourceProduct = await Product.findById(productId).select('category brand price');
      if (sourceProduct) {
        const remainingLimit = limit - similarProducts.length;
        const currentIds = [new mongoose.Types.ObjectId(productId), ...similarProducts.map(p => p._id)];
        
        const fallbackProducts = await Product.find({
          category: sourceProduct.category,
          _id: { $nin: currentIds }
        })
        .sort({ rating: -1, numReviews: -1 })
        .limit(remainingLimit)
        .select('name price images category brand rating numReviews countInStock')
        .lean();

        similarProducts = [...similarProducts, ...fallbackProducts];
      }
    }

    await setCache(cacheKey, similarProducts, 3600);
    res.json(similarProducts);

  } catch (error) {
    console.error('Similar products error:', error);
    res.status(500).json({ message: 'Server error fetching similar products' });
  }
};
