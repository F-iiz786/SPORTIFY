# SPORTIFY Monorepo

## Overview
SPORTIFY is a full-stack application with a React frontend and Node.js/Express backend, using MongoDB Atlas and Cloudinary for media storage. API documentation is provided via Swagger.

## Structure
- `backend/` – Express API, Swagger docs, MongoDB models, Cloudinary uploads
- `frontend-sportify-frontend-sportify/` – React app (Vite), customer/seller/admin interfaces

## Prerequisites
- Node.js 18+
- MongoDB Atlas URI
- Cloudinary account and upload preset

## Environment
Create `backend/.env` with:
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
# Optional: OpenAI API key for enhanced AI chatbot (falls back to rule-based if not provided)
OPENAI_API_KEY=your_openai_api_key_here
```

Create `frontend-sportify-frontend-sportify/.env` with:
```
VITE_API_BASE_URL=http://localhost:3000
```
.\venv\Scripts\activate
## Run Locally
Backend:
```
cd backend
npm install
npm run seed
npm run dev
```
Swagger UI: `http://localhost:3000/api-docs`

Frontend:
```
cd frontend-sportify-frontend-sportify
npm install
npm run dev
```
App: `http://localhost:5173`

## Seeded Accounts
- Admin: `admin@sportify.local` / `Admin123!`
- Seller: `seller@sportify.local` / `Seller123!`
- Customer: `customer@sportify.local` / `Customer123!`

## Key Endpoints
- Auth: `/api/auth/register`, `/api/auth/login`, `/api/auth/verify-email`
- Products: `/api/products`, `/api/products/:id`, seller inventory, auctions
- Cart & Orders: `/api/cart`, `/api/orders`
- Reviews: `/api/reviews`
- Exchange: `/api/exchange/products`, `/api/exchange/offers`
- Chat: `/api/chat/conversations`, `/api/chat/messages`, `/api/chat/ai/generate-response`
- Events: `/api/events`
- Admin: approvals, analytics, reports

## AI Chatbot Feature
The chat support system includes an intelligent AI chatbot that provides automatic responses:
- **Auto-Reply**: Automatically responds to user messages in support conversations
- **Smart Responses**: Uses OpenAI GPT-3.5-turbo (if API key provided) or rule-based intelligent responses
- **Context Aware**: Analyzes conversation history to provide relevant answers
- **Knowledge Base**: Pre-configured responses for common topics (tracking, returns, payments, shipping, account settings)
- **Setup**: Add `OPENAI_API_KEY` to `backend/.env` for enhanced AI responses (optional - works without it)

## Notes
- Frontend strictly uses `localhost` base URL configured from `.env`.
- Uploads use Cloudinary THUGISH environment; responses include `url` fields.
