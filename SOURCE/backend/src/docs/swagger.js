const env = require('../config/env')

module.exports = {
  openapi: '3.0.0',
  info: {
    title: 'SPORTIFY API',
    version: '1.0.0',
    description: 'API documentation for SPORTIFY backend'
  },
  servers: process.env.NODE_ENV === 'production' 
    ? [
        { url: '/', description: 'Current Server' }
      ]
    : [
        { url: `http://localhost:${env.port}`, description: 'Local Development' },
        { url: '/', description: 'Current Server' }
      ],
  tags: [
    { name: 'auth' },
    { name: 'users' },
    { name: 'catalog' },
    { name: 'cart' },
    { name: 'orders' },
    { name: 'customer' },
    { name: 'seller' },
    { name: 'admin' },
    { name: 'reviews' },
    { name: 'notifications' },
    { name: 'bids' },
    { name: 'exchange' },
    { name: 'chat' },
    { name: 'events' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          fullName: { type: 'string' },
          email: { type: 'string' },
          username: { type: 'string' },
          phoneNumber: { type: 'string' },
          role: { type: 'string', enum: ['admin', 'seller', 'customer'] }
        }
      },
      Pagination: {
        type: 'object',
        properties: {
          page: { type: 'integer' },
          pages: { type: 'integer' },
          total: { type: 'integer' }
        }
      },
      ProductImage: {
        type: 'object',
        properties: {
          url: { type: 'string' },
          path: { type: 'string' }
        }
      },
      Product: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          productTitle: { type: 'string' },
          description: { type: 'string' },
          brand: { type: 'string' },
          category: { type: 'string' },
          condition: { type: 'string' },
          price: { type: 'number' },
          finalPrice: { type: 'number' },
          discount: { type: 'object' },
          productImages: { type: 'array', items: { $ref: '#/components/schemas/ProductImage' } },
          status: { type: 'string' },
          stock: { type: 'number' }
        }
      },
      CartItem: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          productId: { type: 'string' },
          quantity: { type: 'number' },
          priceSnapshot: { type: 'number' }
        }
      },
      Cart: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          userId: { type: 'string' },
          items: { type: 'array', items: { $ref: '#/components/schemas/CartItem' } }
        }
      },
      OrderItem: {
        type: 'object',
        properties: {
          productId: { type: 'string' },
          quantity: { type: 'number' },
          price: { type: 'number' }
        }
      },
      Order: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          userId: { type: 'string' },
          sellerId: { type: 'string' },
          items: { type: 'array', items: { $ref: '#/components/schemas/OrderItem' } },
          total: { type: 'number' },
          status: { type: 'string' }
        }
      },
      Review: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          productId: { type: 'string' },
          userId: { type: 'string' },
          rating: { type: 'number' },
          comment: { type: 'string' }
        }
      },
      Event: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
          category: { type: 'string' },
          status: { type: 'string' },
          date: { type: 'string', format: 'date-time' },
          featured: { type: 'boolean' }
        }
      },
      Notification: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          userId: { type: 'string' },
          title: { type: 'string' },
          body: { type: 'string' },
          read: { type: 'boolean' }
        }
      },
      Bid: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          productId: { type: 'string' },
          bidderId: { type: 'string' },
          amount: { type: 'number' },
          paymentMethod: { type: 'string' }
        }
      },
      ExchangeProduct: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          userId: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
          sportType: { type: 'string' },
          condition: { type: 'string' },
          images: { type: 'array', items: { $ref: '#/components/schemas/ProductImage' } },
          status: { type: 'string' }
        }
      },
      ExchangeOffer: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          offeredProductId: { type: 'string' },
          requestedProductId: { type: 'string' },
          senderId: { type: 'string' },
          receiverId: { type: 'string' },
          status: { type: 'string' },
          message: { type: 'string' }
        }
      },
      Conversation: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          participants: { type: 'array', items: { type: 'string' } },
          relatedEntityType: { type: 'string' },
          relatedEntityId: { type: 'string' }
        }
      },
      Message: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          conversationId: { type: 'string' },
          senderId: { type: 'string' },
          content: { type: 'string' }
        }
      }
    }
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': {
      get: {
        tags: ['auth'],
        summary: 'Health check',
        responses: { '200': { description: 'ok' } }
      }
    },
    '/api/auth/register': {
      post: {
        tags: ['auth'],
        summary: 'Register user',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { fullName: { type: 'string' }, email: { type: 'string' }, phoneNumber: { type: 'string' }, password: { type: 'string' }, role: { type: 'string' } }, required: ['fullName', 'email', 'password'] } } } },
        responses: { '201': { description: 'Created', content: { 'application/json': { schema: { type: 'object', properties: { user: { $ref: '#/components/schemas/User' } } } } } } }
      }
    },
    '/api/auth/login': {
      post: {
        tags: ['auth'],
        summary: 'Login',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string' }, password: { type: 'string' } }, required: ['email', 'password'] } } } },
        responses: { '200': { description: 'OK' } }
      }
    },
    '/api/auth/verify-email': {
      post: { tags: ['auth'], summary: 'Verify email', responses: { '200': { description: 'OK' } } }
    },
    '/api/auth/resend-verification': {
      post: { tags: ['auth'], summary: 'Resend verification email', responses: { '200': { description: 'OK' } } }
    },
    '/api/auth/forgot-password': {
      post: { tags: ['auth'], summary: 'Forgot password', responses: { '200': { description: 'OK' } } }
    },
    '/api/auth/reset-password': {
      post: { tags: ['auth'], summary: 'Reset password', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { token: { type: 'string' }, password: { type: 'string' } }, required: ['token', 'password'] } } } }, responses: { '200': { description: 'OK' } } }
    },
    '/api/products': {
      get: {
        tags: ['catalog'],
        summary: 'List products',
        parameters: [
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'brand', in: 'query', schema: { type: 'string' } },
          { name: 'minPrice', in: 'query', schema: { type: 'number' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'limit', in: 'query', schema: { type: 'integer' } }
        ],
        responses: { '200': { description: 'OK', content: { 'application/json': { schema: { type: 'object', properties: { products: { type: 'array', items: { $ref: '#/components/schemas/Product' } } } } } } } }
      },
      post: {
        tags: ['catalog'],
        summary: 'Create product',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', properties: { productTitle: { type: 'string' }, brand: { type: 'string' }, category: { type: 'string' }, condition: { type: 'string' }, price: { type: 'number' }, images: { type: 'array', items: { type: 'string', format: 'binary' } } } } } } },
        responses: { '201': { description: 'Created' } }
      }
    },
    '/api/products/{id}': {
      get: {
        tags: ['catalog'],
        summary: 'Get product',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'OK', content: { 'application/json': { schema: { type: 'object', properties: { product: { $ref: '#/components/schemas/Product' } } } } } }, '404': { description: 'Not found' } }
      }
    },
    '/api/products/latest': {
      get: { tags: ['catalog'], summary: 'Latest product by status', security: [{ bearerAuth: [] }], parameters: [{ name: 'status', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/products/auctions': {
      get: { tags: ['catalog'], summary: 'List auction products', parameters: [{ name: 'status', in: 'query', schema: { type: 'string' } }, { name: 'sellerId', in: 'query', schema: { type: 'string' } }, { name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/products/inventory': {
      get: { tags: ['catalog'], summary: 'Seller inventory', security: [{ bearerAuth: [] }], parameters: [{ name: 'category', in: 'query', schema: { type: 'string' } }, { name: 'search', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/products/{id}/stock': {
      put: { tags: ['catalog'], summary: 'Update stock', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { stock: { type: 'number' } }, required: ['stock'] } } } }, responses: { '200': { description: 'OK' } } }
    },
    '/api/products/{id}': {
      put: { tags: ['catalog'], summary: 'Update product', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Product' } } } }, responses: { '200': { description: 'OK' } } }
    },
    '/api/products/{id}': {
      delete: { tags: ['catalog'], summary: 'Delete product', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/cart': {
      get: {
        tags: ['cart'],
        summary: 'Get cart',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'OK', content: { 'application/json': { schema: { type: 'object', properties: { cart: { $ref: '#/components/schemas/Cart' } } } } } } }
      },
      delete: {
        tags: ['cart'],
        summary: 'Clear cart',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'OK' } }
      }
    },
    '/api/cart/items': {
      post: {
        tags: ['cart'],
        summary: 'Add cart item',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { productId: { type: 'string' }, quantity: { type: 'number' } }, required: ['productId'] } } } },
        responses: { '200': { description: 'OK' } }
      }
    },
    '/api/cart/items/{id}': {
      put: {
        tags: ['cart'],
        summary: 'Update cart item',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { quantity: { type: 'number' } }, required: ['quantity'] } } } },
        responses: { '200': { description: 'OK' } }
      },
      delete: {
        tags: ['cart'],
        summary: 'Remove cart item',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'OK' } }
      }
    },
    '/api/orders': {
      post: {
        tags: ['orders'],
        summary: 'Create order',
        security: [{ bearerAuth: [] }],
        requestBody: { required: false, content: { 'application/json': { schema: { type: 'object', properties: { items: { type: 'array', items: { $ref: '#/components/schemas/OrderItem' } }, paymentMethod: { type: 'string' } } } } } },
        responses: { '201': { description: 'Created', content: { 'application/json': { schema: { type: 'object', properties: { order: { $ref: '#/components/schemas/Order' } } } } } } }
      }
    },
    '/api/orders/customer': {
      get: { tags: ['orders'], summary: 'Customer orders', security: [{ bearerAuth: [] }], parameters: [{ name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/orders/seller': {
      get: { tags: ['orders'], summary: 'Seller orders', security: [{ bearerAuth: [] }], parameters: [{ name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/orders/{id}': {
      get: { tags: ['orders'], summary: 'Get order', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/orders/{id}/status': {
      put: { tags: ['orders'], summary: 'Update order status', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { status: { type: 'string' } }, required: ['status'] } } } }, responses: { '200': { description: 'OK' } } }
    },
    '/api/reviews': {
      post: {
        tags: ['reviews'],
        summary: 'Submit review',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', properties: { productId: { type: 'string' }, rating: { type: 'number' }, comment: { type: 'string' }, images: { type: 'array', items: { type: 'string', format: 'binary' } } }, required: ['productId', 'rating'] } } } },
        responses: { '201': { description: 'Created' } }
      }
    },
    '/api/reviews/product/{productId}': {
      get: { tags: ['reviews'], summary: 'Product reviews', parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }, { name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/reviews/seller': {
      get: { tags: ['reviews'], summary: 'Seller reviews', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/reviews': {
      get: { tags: ['admin'], summary: 'Admin reviews', security: [{ bearerAuth: [] }], parameters: [{ name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }, { name: 'status', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/notifications': {
      get: {
        tags: ['notifications'],
        summary: 'List notifications',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'OK' } }
      }
    },
    '/api/notifications/{id}/read': {
      put: { tags: ['notifications'], summary: 'Mark read', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/notifications/read-all': {
      put: { tags: ['notifications'], summary: 'Mark all read', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/bids': {
      post: {
        tags: ['bids'],
        summary: 'Place bid',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { productId: { type: 'string' }, amount: { type: 'number' }, paymentMethod: { type: 'string' } }, required: ['productId', 'amount'] } } } },
        responses: { '201': { description: 'Created' } }
      }
    },
    '/api/bids/product/{productId}': {
      get: { tags: ['bids'], summary: 'Current bid', parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/bids/seller/auctions': {
      get: { tags: ['bids'], summary: 'Seller auctions', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/bids/product/{productId}/end': {
      post: { tags: ['bids'], summary: 'End auction', security: [{ bearerAuth: [] }], parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/bids/seller/stats': {
      get: { tags: ['bids'], summary: 'Seller auction stats', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/exchange/products': {
      post: {
        tags: ['exchange'],
        summary: 'Add exchange product',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', properties: { title: { type: 'string' }, sportType: { type: 'string' }, condition: { type: 'string' }, images: { type: 'array', items: { type: 'string', format: 'binary' } } }, required: ['title'] } } } },
        responses: { '201': { description: 'Created' } }
      }
    },
    '/api/exchange/products/my': {
      get: { tags: ['exchange'], summary: 'My exchange products', security: [{ bearerAuth: [] }], parameters: [{ name: 'status', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/exchange/products/direct': {
      get: { tags: ['exchange'], summary: 'Direct list', security: [{ bearerAuth: [] }], parameters: [{ name: 'sportType', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/exchange/products/marketplace': {
      get: { tags: ['exchange'], summary: 'Marketplace', parameters: [{ name: 'sportType', in: 'query', schema: { type: 'string' } }, { name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/exchange/offers': {
      post: { tags: ['exchange'], summary: 'Make offer', security: [{ bearerAuth: [] }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { offeredProductId: { type: 'string' }, requestedProductId: { type: 'string' }, message: { type: 'string' }, exchangeType: { type: 'string' } }, required: ['offeredProductId', 'requestedProductId'] } } } }, responses: { '201': { description: 'Created' } } },
      get: { tags: ['exchange'], summary: 'List offers', security: [{ bearerAuth: [] }], parameters: [{ name: 'type', in: 'query', schema: { type: 'string', enum: ['received', 'sent'] } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/exchange/offers/{id}': {
      get: { tags: ['exchange'], summary: 'Get offer', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } },
      put: { tags: ['exchange'], summary: 'Respond offer', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { action: { type: 'string', enum: ['accept', 'reject'] } }, required: ['action'] } } } }, responses: { '200': { description: 'OK' } } }
    },
    '/api/chat/conversations': {
      post: {
        tags: ['chat'],
        summary: 'Get or create conversation',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { otherUserId: { type: 'string' }, relatedEntityType: { type: 'string' }, relatedEntityId: { type: 'string' } }, required: ['otherUserId'] } } } },
        responses: { '200': { description: 'OK' } }
      }
    },
    '/api/chat/conversations': {
      get: { tags: ['chat'], summary: 'List conversations', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/chat/conversations/{conversationId}/messages': {
      get: { tags: ['chat'], summary: 'Conversation messages', security: [{ bearerAuth: [] }], parameters: [{ name: 'conversationId', in: 'path', required: true, schema: { type: 'string' } }, { name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/chat/messages/mark-all-read': {
      post: { tags: ['chat'], summary: 'Mark all messages read', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/chat/messages': {
      post: { tags: ['chat'], summary: 'Send message', security: [{ bearerAuth: [] }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { conversationId: { type: 'string' }, content: { type: 'string' } }, required: ['conversationId', 'content'] } } } }, responses: { '201': { description: 'Created' } } }
    },
    '/api/events': {
      get: {
        tags: ['events'],
        summary: 'List events',
        responses: { '200': { description: 'OK', content: { 'application/json': { schema: { type: 'object', properties: { events: { type: 'array', items: { $ref: '#/components/schemas/Event' } } } } } } } }
      },
      post: {
        tags: ['events'],
        summary: 'Create event',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Event' } } } },
        responses: { '201': { description: 'Created' } }
      }
    },
    '/api/events/featured': {
      get: { tags: ['events'], summary: 'Featured events', responses: { '200': { description: 'OK' } } }
    },
    '/api/events/sync/live': {
      get: { tags: ['events'], summary: 'Sync live events', parameters: [{ name: 'category', in: 'query', schema: { type: 'string' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }, { name: 'source', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/events/{id}': {
      get: { tags: ['events'], summary: 'Get event', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } },
      put: { tags: ['events'], summary: 'Update event', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Event' } } } }, responses: { '200': { description: 'OK' } } },
      delete: { tags: ['events'], summary: 'Delete event', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/customer/profile': {
      get: { tags: ['customer'], summary: 'Get customer profile', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } },
      put: { tags: ['customer'], summary: 'Update customer profile', security: [{ bearerAuth: [] }], requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } }, responses: { '200': { description: 'OK' } } }
    },
    '/api/customer/dashboard': {
      get: { tags: ['customer'], summary: 'Customer dashboard stats', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/customer/verify-status': {
      get: { tags: ['customer'], summary: 'Customer verification status', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/customer/favorites': {
      get: { tags: ['customer'], summary: 'Customer favorites', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/customer/products': {
      get: { tags: ['customer'], summary: 'Browse approved products', parameters: [{ name: 'category', in: 'query', schema: { type: 'string' } }, { name: 'brand', in: 'query', schema: { type: 'string' } }, { name: 'minPrice', in: 'query', schema: { type: 'number' } }, { name: 'maxPrice', in: 'query', schema: { type: 'number' } }, { name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/customer/products/{id}': {
      get: { tags: ['customer'], summary: 'Approved product detail', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/customer/recommendations': {
      get: { tags: ['customer'], summary: 'Recommended products', security: [{ bearerAuth: [] }], parameters: [{ name: 'limit', in: 'query', schema: { type: 'integer' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/seller/profile': {
      get: { tags: ['seller'], summary: 'Get seller profile', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } },
      put: { tags: ['seller'], summary: 'Update seller profile', security: [{ bearerAuth: [] }], requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } }, responses: { '200': { description: 'OK' } } }
    },
    '/api/seller/dashboard': {
      get: { tags: ['seller'], summary: 'Seller dashboard stats', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/seller/analytics': {
      get: { tags: ['seller'], summary: 'Seller analytics', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/seller/verification': {
      post: { tags: ['seller'], summary: 'Upload verification documents', security: [{ bearerAuth: [] }], requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', properties: { documents: { type: 'array', items: { type: 'string', format: 'binary' } } } } } } }, responses: { '200': { description: 'OK' } } }
    },
    '/api/ai-verification/start': {
      post: { tags: ['seller'], summary: 'Start AI verification', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/ai-verification/status': {
      get: { tags: ['seller'], summary: 'AI verification status', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/stats': {
      get: { tags: ['admin'], summary: 'System stats', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/sellers': {
      get: { tags: ['admin'], summary: 'List sellers', security: [{ bearerAuth: [] }], parameters: [{ name: 'status', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/sellers/{id}': {
      get: { tags: ['admin'], summary: 'Get seller by id', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/products': {
      get: { tags: ['admin'], summary: 'List products by status', security: [{ bearerAuth: [] }], parameters: [{ name: 'status', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/products/{id}': {
      get: { tags: ['admin'], summary: 'Get product by id', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/products/{id}/approve': {
      put: { tags: ['admin'], summary: 'Approve product', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/products/{id}/reject': {
      put: { tags: ['admin'], summary: 'Reject product', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/users': {
      get: { tags: ['admin'], summary: 'List users', security: [{ bearerAuth: [] }], parameters: [{ name: 'role', in: 'query', schema: { type: 'string' } }, { name: 'status', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/users/{id}': {
      get: { tags: ['admin'], summary: 'Get user', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/users/{id}/approve': {
      put: { tags: ['admin'], summary: 'Approve user', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/users/{id}/reject': {
      put: { tags: ['admin'], summary: 'Reject user', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/analytics': {
      get: { tags: ['admin'], summary: 'Analytics', security: [{ bearerAuth: [] }], parameters: [{ name: 'period', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/analytics/export': {
      get: { tags: ['admin'], summary: 'Export analytics', security: [{ bearerAuth: [] }], parameters: [{ name: 'period', in: 'query', schema: { type: 'string' } }, { name: 'format', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'OK', content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } } } } }
    },
    '/api/admin/reports': {
      post: { tags: ['admin'], summary: 'Create report', security: [{ bearerAuth: [] }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { period: { type: 'string' }, format: { type: 'string' } }, required: ['period'] } } } }, responses: { '201': { description: 'Created' } } },
      get: { tags: ['admin'], summary: 'List reports', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } }
    },
    '/api/admin/reports/{id}/download': {
      get: { tags: ['admin'], summary: 'Download report', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK', content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } } } } }
    },
    '/api/admin/exchange-offers': {
      get: { tags: ['admin'], summary: 'Admin exchange offers', security: [{ bearerAuth: [] }], parameters: [{ name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }, { name: 'status', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } }
    }
  }
}
