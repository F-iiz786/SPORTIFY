const axios = require('axios');
const PORT = process.env.PORT || 3000;
const API_URL = `http://localhost:${PORT}/api`;

async function testRecommendations() {
  try {
    console.log('Testing Recommendation APIs...');

    // 1. Get Trending Products (Public)
    console.log('\n1. Testing GET /recommendations/trending...');
    try {
      const trendingRes = await axios.get(`${API_URL}/recommendations/trending?limit=2`);
      console.log('✅ Trending Success:', trendingRes.data.length, 'products');
      if (trendingRes.data.length > 0) {
        console.log('   Sample:', trendingRes.data[0].name);
      }
    } catch (err) {
      console.error('❌ Trending Failed:', err.message);
    }

    // 2. Get Similar Products (Public - requires a valid product ID)
    // We need a product ID first. Let's assume the trending call returned some products.
    // If not, we might fail this step.
    let productId = null;
    try {
        const trendingRes = await axios.get(`${API_URL}/recommendations/trending?limit=1`);
        if (trendingRes.data.length > 0) {
            productId = trendingRes.data[0]._id;
        }
    } catch(e) {}

    if (productId) {
        console.log(`\n2. Testing GET /recommendations/similar/${productId}...`);
        try {
            const similarRes = await axios.get(`${API_URL}/recommendations/similar/${productId}?limit=2`);
            console.log('✅ Similar Success:', similarRes.data.length, 'products');
        } catch (err) {
            console.error('❌ Similar Failed:', err.message);
        }
    } else {
        console.log('\n⚠️ Skipping Similar test (no product ID found)');
    }

    // 3. Track Event (Public/Protected - testing public tracking if allowed, or mock auth)
    // The track endpoint usually expects a body.
    console.log('\n3. Testing POST /recommendations/track...');
    try {
      const trackRes = await axios.post(`${API_URL}/recommendations/track`, {
        userId: 'test-user-id', // Mock ID
        productId: productId || '000000000000000000000000',
        eventType: 'view',
        sessionId: 'test-session-id'
      });
      console.log('✅ Track Success:', trackRes.data);
    } catch (err) {
      console.error('❌ Track Failed:', err.response ? err.response.data : err.message);
    }

    // 4. Personal Recommendations (Protected - Needs Auth)
    // We'll skip this unless we have a token, or we can mock it if we disable auth for dev.
    // For now, let's just note it requires auth.
    console.log('\n4. Personal Recommendations require Authentication. Skipping integration test for now.');

  } catch (error) {
    console.error('Test Script Error:', error);
  }
}

testRecommendations();
