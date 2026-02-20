/**
 * AI Chatbot Service
 * Provides intelligent auto-replies for support conversations
 * Uses OpenAI API if available, falls back to rule-based responses
 */

const axios = require('axios')

// Knowledge base for common support questions
const knowledgeBase = {
  'track': {
    keywords: ['track', 'tracking', 'where is', 'order status', 'delivery', 'shipment'],
    response: `To track your order:
1. Go to "Track Your Order" page in your account
2. Enter your Order ID
3. You'll see real-time updates on your order status

You can also check your order status from "My Orders" section in Account Settings. The tracking information includes:
- Order confirmation
- Processing status
- Shipping details with tracking number
- Delivery status

If you need more help, please provide your Order ID and I can assist further!`
  },
  'return': {
    keywords: ['return', 'refund', 'exchange', 'send back', 'cancel'],
    response: `Our Return & Refund Policy:

📦 **Returns:**
- Items can be returned within 30 days of delivery
- Items must be in original condition with tags attached
- Free return shipping is available for eligible items

💰 **Refunds:**
- Refunds are processed within 5-7 business days after we receive your return
- Original payment method will be credited
- Store credit option available for faster processing

🔄 **Exchanges:**
- We offer exchanges for different sizes/colors
- Exchange requests can be made within 30 days of purchase

To initiate a return:
1. Go to "My Orders" in your account
2. Select the order you want to return
3. Click "Return/Exchange"
4. Follow the prompts to complete your request

Need help with a specific return? Share your Order ID!`
  },
  'payment': {
    keywords: ['payment', 'pay', 'credit card', 'debit', 'paypal', 'method', 'billing'],
    response: `We accept the following payment methods:

💳 **Credit & Debit Cards:**
- Visa, Mastercard, American Express
- Secure payment processing via Stripe
- All transactions are encrypted and secure

💵 **Digital Wallets:**
- PayPal
- Apple Pay
- Google Pay

🔒 **Security:**
- All payment information is securely encrypted
- We never store your full credit card details
- PCI DSS compliant payment processing

Your payment information is safe with us. If you encounter any payment issues, please let me know and I'll help resolve it!`
  },
  'shipping': {
    keywords: ['shipping', 'delivery', 'deliver', 'ship', 'carrier', 'when will', 'how long'],
    response: `📦 **Shipping Information:**

🚚 **Standard Shipping:**
- 5-7 business days
- Free on orders over $50
- $5.99 for orders under $50

⚡ **Express Shipping:**
- 2-3 business days
- $14.99

🏃 **Overnight Shipping:**
- Next business day delivery
- $24.99

🌍 **International Shipping:**
- Available to select countries
- 10-15 business days
- Rates vary by destination

**Tracking:**
- You'll receive a tracking number via email once your order ships
- Real-time tracking available on our website

**Delivery:**
- Orders are processed within 1-2 business days
- Weekend and holiday deliveries may be delayed

Questions about a specific shipment? Share your Order ID!`
  },
  'account': {
    keywords: ['account', 'settings', 'profile', 'password', 'email', 'update', 'change'],
    response: `To update your account settings:

⚙️ **Account Settings:**
1. Click on your profile icon/name
2. Select "Account Settings"
3. Update any information:
   - Personal information (name, email, phone)
   - Password
   - Shipping address
   - Notification preferences

🔐 **Security:**
- Change your password anytime
- Enable two-factor authentication for extra security
- Manage email notifications

📧 **Profile Updates:**
- Email address changes require verification
- Phone number can be updated instantly
- Profile picture can be uploaded

💳 **Payment Methods:**
- Add or remove saved payment methods
- Update billing address
- Manage subscriptions

Need help with a specific setting? Let me know what you'd like to update!`
  },
  'general': {
    keywords: ['hello', 'hi', 'hey', 'help', 'support'],
    response: `Hello! 👋 Welcome to SPORTIFY Support!

I'm here to help you with:
- Order tracking and status
- Returns and refunds
- Payment questions
- Shipping information
- Account settings
- Product inquiries

How can I assist you today? Feel free to ask me anything!`
  }
}

/**
 * Generate AI response using OpenAI API (if available) or rule-based system
 */
async function generateAIResponse(userMessage, conversationHistory = []) {
  const message = userMessage.toLowerCase().trim()
  
  // Try OpenAI API first if key is available
  const openaiKey = process.env.OPENAI_API_KEY
  if (openaiKey) {
    try {
      const response = await generateOpenAIResponse(userMessage, conversationHistory, openaiKey)
      if (response) return response
    } catch (error) {
      console.log('OpenAI API error, falling back to rule-based responses:', error.message)
    }
  }
  
  // Fallback to rule-based intelligent responses
  return generateRuleBasedResponse(message, conversationHistory)
}

/**
 * Generate response using OpenAI API
 */
async function generateOpenAIResponse(userMessage, conversationHistory, apiKey) {
  try {
    const messages = [
      {
        role: 'system',
        content: `You are a helpful and friendly customer support agent for SPORTIFY, an e-commerce platform for sports equipment and merchandise. 
Provide clear, concise, and helpful responses. Be professional but warm. 
If you don't have specific information, guide users to the appropriate resources.
Keep responses under 200 words and use emojis sparingly for clarity.`
      }
    ]
    
    // Add conversation history (last 10 messages for context)
    const recentHistory = conversationHistory.slice(-10)
    recentHistory.forEach(msg => {
      messages.push({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.text
      })
    })
    
    // Add current message
    messages.push({
      role: 'user',
      content: userMessage
    })
    
    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-3.5-turbo',
        messages: messages,
        max_tokens: 300,
        temperature: 0.7
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000 // 10 second timeout
      }
    )
    
    return response.data.choices[0]?.message?.content?.trim() || null
  } catch (error) {
    console.error('OpenAI API error:', error.response?.data || error.message)
    return null
  }
}

/**
 * Generate intelligent rule-based response
 */
function generateRuleBasedResponse(message, conversationHistory) {
  // Check for specific topics in the message
  for (const [topic, data] of Object.entries(knowledgeBase)) {
    if (topic === 'general') continue
    
    const matches = data.keywords.filter(keyword => message.includes(keyword))
    if (matches.length > 0) {
      // Return relevant response
      return data.response
    }
  }
  
  // Check if this is a greeting or follow-up
  const greetingMatches = knowledgeBase.general.keywords.filter(keyword => message.includes(keyword))
  if (greetingMatches.length > 0) {
    return knowledgeBase.general.response
  }
  
  // Analyze conversation history for context
  if (conversationHistory.length > 0) {
    const lastUserMessages = conversationHistory
      .filter(msg => msg.sender === 'user')
      .slice(-3)
      .map(msg => msg.text.toLowerCase())
      .join(' ')
    
    // Check if user is asking about a topic mentioned earlier
    for (const [topic, data] of Object.entries(knowledgeBase)) {
      if (topic === 'general') continue
      
      const matches = data.keywords.filter(keyword => 
        lastUserMessages.includes(keyword) || message.includes(keyword)
      )
      
      if (matches.length > 0) {
        return data.response
      }
    }
  }
  
  // Default helpful response
  return `Thank you for contacting SPORTIFY Support! 

I understand you need help. To provide you with the best assistance, could you please provide more details about:
- What specific issue or question do you have?
- Is it related to an order? (If so, please share your Order ID)
- Are you looking for information about returns, shipping, payments, or account settings?

I'm here to help, so feel free to ask me anything! 😊`
}

module.exports = {
  generateAIResponse
}

