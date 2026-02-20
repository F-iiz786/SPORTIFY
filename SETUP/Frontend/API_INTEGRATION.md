# API Integration Guide

## Setup Complete ✅

1. ✅ Environment variable configured in `.env`
2. ✅ API service file created at `src/services/api.js`
3. ✅ Axios installed and configured

## Quick Start

### Import the API service

```javascript
import api from './services/api'
```

### Example: Register a new user

```javascript
const handleRegister = async () => {
  try {
    const response = await api.register({
      fullName: 'John Doe',
      email: 'john@example.com',
      phoneNumber: { 
        countryCode: '+92', 
        number: '1234567890' 
      },
      password: 'SecurePass123!',
      confirmPassword: 'SecurePass123!',
      role: 'customer',
      termsAccepted: true,
    })
    console.log('Success:', response)
  } catch (error) {
    console.error('Error:', error.message)
  }
}
```

## Available API Methods

### Authentication
- `api.healthCheck()` - Test backend connection
- `api.register(userData)` - Register new user
- `api.login(emailOrUsername, password)` - Login user
- `api.verifyEmail(email, otp)` - Verify email with OTP
- `api.resendVerification(email)` - Resend OTP
- `api.forgotPassword(email)` - Request password reset
- `api.resetPassword(token, password)` - Reset password

### User Profile
- `api.getProfile(userId)` - Get user profile
- `api.updateProfile(userId, profileData)` - Update user profile

### Products
- `api.getProducts(params)` - Get products list
- `api.getProduct(productId)` - Get single product
- `api.createProduct(productData)` - Create product (seller)
- `api.updateProduct(productId, productData)` - Update product (seller)
- `api.deleteProduct(productId)` - Delete product (seller)

### Cart
- `api.getCart()` - Get user's cart
- `api.addToCart(productId, quantity)` - Add item to cart
- `api.updateCartItem(itemId, quantity)` - Update cart item
- `api.removeFromCart(itemId)` - Remove item from cart
- `api.clearCart()` - Clear entire cart

### Orders
- `api.createOrder(orderData)` - Create new order
- `api.getOrders(params)` - Get user's orders
- `api.getOrder(orderId)` - Get single order
- `api.updateOrderStatus(orderId, status)` - Update order status (seller/admin)

## Backend Information

- **Base URL**: `http://localhost:3000` (configured in `.env`)
- **API Docs**: `http://localhost:3000/api-docs`
- **Health Check**: `http://localhost:3000/health`
- **CORS**: Allowlist origin `http://localhost:5173`

## Error Handling

The API service automatically handles:
- Network errors
- 401 Unauthorized (auto-logout and redirect)
- Server errors with meaningful messages

All methods return promises that can be caught with try/catch:

```javascript
try {
  const response = await api.someMethod()
  // Handle success
} catch (error) {
  // error.message contains the error message
  console.error(error.message)
}
```

## Authentication

The API service automatically includes the authentication token from `localStorage.getItem('sportify_token')` in all requests.

After login, store the token:
```javascript
const response = await api.login(email, password)
if (response.token) {
  localStorage.setItem('sportify_token', response.token)
}
```

## Examples

See `src/services/api.example.js` for more detailed examples of each API method.

## Environment Variables

The API base URL is configured in `.env`:
```
VITE_API_BASE_URL=http://localhost:3000
```

To change the backend URL, update this value in `.env` and restart the dev server.
