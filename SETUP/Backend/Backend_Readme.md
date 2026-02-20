# SPORTIFY Backend

## Stack
- Node.js, Express.js
- MongoDB (Mongoose)
- Cloudinary uploads
- Swagger UI for API docs

## Setup
Create `./.env`:
```
PORT=3000
MONGODB_URI=replace_with_your_mongodb_uri
JWT_SECRET=replace_with_strong_secret
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
UPLOAD_PROVIDER=cloudinary
UPLOAD_DIR=uploads
CLOUDINARY_CLOUD_NAME=thugish
CLOUDINARY_API_KEY=replace_with_cloudinary_api_key
CLOUDINARY_API_SECRET=replace_with_cloudinary_api_secret
CLOUDINARY_UPLOAD_PRESET=THUGISH
CLOUDINARY_BASE_FOLDER=THUGISH
```

## Commands
```
npm install
npm run seed
npm run dev
```
Health: `GET /health`  
Docs: `GET /api-docs`  
JSON: `GET /api-docs/swagger.json`

## Seeded Accounts
- Admin: `admin@sportify.local` / `Admin123!`
- Seller: `seller@sportify.local` / `Seller123!`
- Customer: `customer@sportify.local` / `Customer123!`

## Uploads
- Products: `THUGISH/products`
- Reviews: `THUGISH/reviews`
- Exchange: `THUGISH/exchange`
- Verification: `THUGISH/verification`

## Important Routes
- Auth: `/api/auth/*`
- Products: `/api/products/*`
- Cart: `/api/cart/*`
- Orders: `/api/orders/*`
- Reviews: `/api/reviews/*`
- Notifications: `/api/notifications/*`
- Bids: `/api/bids/*`
- Exchange: `/api/exchange/*`
- Chat: `/api/chat/*`
- Events: `/api/events/*`
- Admin: `/api/admin/*`
