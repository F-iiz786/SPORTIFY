# SPORTIFY - Customer and Seller Platform

A modern, responsive application for SPORTIFY built with React and Tailwind CSS. This platform includes both customer-facing features and seller management tools.

## Features

### Customer Features
- Split layout design with image on left and form on right
- Responsive design that adapts to different screen sizes
- Password visibility toggle
- Remember me checkbox
- Social login options (Google, Apple, Facebook)
- Continue as Guest option
- Product browsing, auctions, shopping cart, and more

### Seller Features
- Seller verification form with all required fields
- Document upload with drag-and-drop functionality
- Progress indicator showing verification steps
- Seller dashboard and analytics
- Product listing and inventory management
- Auction dashboard

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Running backend at `http://localhost:3000`

### Installation

1. Install dependencies:
```bash
npm install
```

2. Create `.env`:
```bash
VITE_API_BASE_URL=http://localhost:3000
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173`

### Build for Production

```bash
npm run build
```

## Tech Stack

- React 18
- Vite
- Tailwind CSS
- Lucide React (icons)

## Backend Integration
- API base URL comes from `.env` (`VITE_API_BASE_URL`)
- Swagger docs available at `http://localhost:3000/api-docs`
- Image paths use Cloudinary URLs or `/uploads/*` served by backend
