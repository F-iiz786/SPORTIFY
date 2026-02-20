# SPORTIFY

SPORTIFY is a full‑stack sports marketplace platform with auctions, exchanges, donations/charity flows, events, chat, and an admin panel. It includes an Express + MongoDB API and a React + Vite frontend.

## Key Features

- Marketplace: list, browse, and purchase sports products
- Auctions: live bidding workflows
- Exchange: swap/offer negotiation flows
- Donations & charities: donation requests and management
- Events: event listings and checkout
- Chat & notifications
- Admin panel for moderation, analytics, and management
- API documentation via Swagger UI

## Tech Stack

- Backend: Node.js, Express, MongoDB (Mongoose)
- Frontend: React, Vite, Tailwind CSS
- Storage: Cloudinary (optional, via env config)

## Project Structure

- SOURCE/
  - backend/ (API server)
  - frontend/ (React + Vite apps)
- DATABASE/mongodb/ (optional sample seeding utilities)
- SETUP/ (setup, deployment, and reference documents)
- PREREQUISITES/ (dependency snapshots and requirements)

## Prerequisites

- Node.js (LTS recommended)
- MongoDB connection (Atlas or local)

## Quick Start (Local)

### 1) Backend (API)

```bash
cd SOURCE/backend
npm install
copy ..\\..\\SETUP\\ConfigTemplates\\backend.env.example .env
npm start
```

API:
- Health: http://localhost:3000/health
- Swagger UI: http://localhost:3000/api-docs

### 2) Frontend (Customer/Seller)

```bash
cd SOURCE/frontend
npm install
copy ..\\..\\SETUP\\ConfigTemplates\\frontend.env.example .env
npm run dev
```

Frontend (default): http://localhost:5173

### 3) Frontend (Admin)

```bash
cd SOURCE/frontend
npm run dev:admin
```

## Environment Variables

Use the templates in [SETUP/ConfigTemplates](file:///c:/Users/HP/Desktop/SPORTIFY/SETUP/ConfigTemplates).

**Backend** (copy template to `SOURCE/backend/.env`)
- `PORT`
- `MONGODB_URI`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `NODE_ENV`
- `CORS_ORIGIN` (or configured origins)
- Cloudinary (if using uploads): `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, optional preset/folder vars

**Frontend** (copy template to `SOURCE/frontend/.env`)
- `VITE_API_BASE_URL` (example: `http://localhost:3000`)

## Sample Database Data (Optional)

There are two seeding options:

- Backend seed script:

```bash
cd SOURCE/backend
npm run seed
```

- Sample demo dataset (from repo root):

```bash
node DATABASE/mongodb/seed_sample_data.js --reset
```

## Deployment

See [SETUP/Deployment](file:///c:/Users/HP/Desktop/SPORTIFY/SETUP/Deployment) for Render configuration and deployment notes.

## Troubleshooting

- If the frontend cannot reach the backend, confirm `VITE_API_BASE_URL` matches your backend URL.
- If you hit CORS issues during local development, ensure your frontend origin is allowed (the backend permits localhost origins in non‑production).
