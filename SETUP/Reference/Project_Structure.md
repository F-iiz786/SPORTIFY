# SPORTIFY Project Structure

## 📁 Complete Project Overview

```
SPORTIFY/
├── backend/                          # Node.js/Express Backend API
│   ├── src/                          # Source code
│   │   ├── app.js                    # Express app configuration
│   │   ├── server.js                 # Server entry point
│   │   ├── config/                   # Configuration files
│   │   │   ├── db.js                 # MongoDB connection
│   │   │   └── env.js                # Environment variables
│   │   ├── controllers/              # Request handlers
│   │   │   ├── adminController.js
│   │   │   ├── aiVerificationController.js
│   │   │   ├── authController.js
│   │   │   ├── bidsController.js
│   │   │   ├── cartController.js
│   │   │   ├── categoriesController.js
│   │   │   ├── charitiesController.js
│   │   │   ├── chatController.js
│   │   │   ├── communityController.js
│   │   │   ├── customerController.js
│   │   │   ├── donationRequestController.js
│   │   │   ├── eventsController.js
│   │   │   ├── exchangeController.js
│   │   │   ├── geocodingController.js
│   │   │   ├── notificationsController.js
│   │   │   ├── ordersController.js
│   │   │   ├── productsController.js
│   │   │   ├── reviewsController.js
│   │   │   ├── sellerController.js
│   │   │   ├── userController.js
│   │   │   └── verificationController.js
│   │   ├── middlewares/              # Express middlewares
│   │   │   ├── auth.js               # Authentication middleware
│   │   │   └── error.js              # Error handling middleware
│   │   ├── models/                   # Mongoose models
│   │   │   ├── AITrainingData.js
│   │   │   ├── Bid.js
│   │   │   ├── Cart.js
│   │   │   ├── Category.js
│   │   │   ├── Charity.js
│   │   │   ├── CommunityPost.js
│   │   │   ├── CommunityReply.js
│   │   │   ├── Conversation.js
│   │   │   ├── DonationRequest.js
│   │   │   ├── Event.js
│   │   │   ├── ExchangeOffer.js
│   │   │   ├── ExchangeProduct.js
│   │   │   ├── Message.js
│   │   │   ├── Notification.js
│   │   │   ├── Order.js
│   │   │   ├── Product.js
│   │   │   ├── Report.js
│   │   │   ├── Review.js
│   │   │   ├── StoreImage.js
│   │   │   ├── User.js
│   │   │   └── Wishlist.js
│   │   ├── routes/                   # API routes
│   │   │   ├── admin.js
│   │   │   ├── aiVerification.js
│   │   │   ├── auth.js
│   │   │   ├── bids.js
│   │   │   ├── cart.js
│   │   │   ├── categories.js
│   │   │   ├── charities.js
│   │   │   ├── chat.js
│   │   │   ├── community.js
│   │   │   ├── customer.js
│   │   │   ├── donationRequests.js
│   │   │   ├── events.js
│   │   │   ├── exchange.js
│   │   │   ├── geocoding.js
│   │   │   ├── index.js              # Main router
│   │   │   ├── notifications.js
│   │   │   ├── orders.js
│   │   │   ├── products.js
│   │   │   ├── reviews.js
│   │   │   ├── seller.js
│   │   │   ├── sellerVerification.js
│   │   │   └── users.js
│   │   ├── docs/                     # API documentation
│   │   │   └── swagger.js            # Swagger configuration
│   │   ├── scripts/                  # Utility scripts
│   │   │   └── fixAuctionProducts.js
│   │   └── seed/                     # Database seeding
│   │       └── seed.js
│   ├── scripts/                      # Python AI scripts
│   │   ├── sports_verify.py          # Sports image verification
│   │   ├── sports_train.py            # Sports model training
│   │   ├── yolo_verify.py            # YOLO verification
│   │   ├── yolo_train.py             # YOLO training
│   │   └── yolo_train_sports.py      # Sports-specific training
│   ├── models/                       # AI model files
│   │   └── sports_detector.pt        # Trained sports detection model
│   ├── temp/                         # Temporary files
│   ├── training_data/                # AI training datasets
│   │   └── sports_classification/
│   ├── uploads/                      # Uploaded files (local)
│   │   ├── analytics-monthly.pdf
│   │   ├── charities/
│   │   ├── exchange/
│   │   ├── products/
│   │   ├── reviews/
│   │   ├── store-images/
│   │   ├── training/
│   │   └── verification/
│   ├── build.sh                      # Build script for Render
│   ├── package.json                  # Node.js dependencies
│   ├── requirements.txt              # Python dependencies
│   ├── requirements-python.txt       # Python dependencies (alternative)
│   ├── runtime.txt                   # Python version
│   ├── .python-version               # Python version
│   ├── eslint.config.js              # ESLint configuration
│   ├── yolo11n.pt                    # YOLO11 pre-trained model
│   ├── YOLO11_SETUP.md               # YOLO setup guide
│   └── README.md                     # Backend documentation
│
├── frontend-sportify-frontend-sportify/  # React Frontend Application
│   ├── src/                          # Source code
│   │   ├── App.jsx                   # Main customer app
│   │   ├── AdminApp.jsx              # Admin application
│   │   ├── CustomerApp.jsx           # Customer application
│   │   ├── SellerApp.jsx              # Seller application
│   │   ├── main.jsx                  # Customer entry point
│   │   ├── main-admin.jsx            # Admin entry point
│   │   ├── index.css                 # Global styles
│   │   ├── components/               # React components (80+ files)
│   │   │   ├── AccountSettingsPage.jsx
│   │   │   ├── AddToCartModal.jsx
│   │   │   ├── AdminAnalytics.jsx
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── AdminDonationManagement.jsx
│   │   │   ├── AdminDynamicStore.jsx
│   │   │   ├── AdminExchangeProducts.jsx
│   │   │   ├── AdminLoginScreen.jsx
│   │   │   ├── AdminProductVerification.jsx
│   │   │   ├── AdminReviews.jsx
│   │   │   ├── AdminSettings.jsx
│   │   │   ├── AdminUserManagement.jsx
│   │   │   ├── Analytics.jsx
│   │   │   ├── AuctionDashboard.jsx
│   │   │   ├── AuctionDetailPage.jsx
│   │   │   ├── AuctionOrderExistsModal.jsx
│   │   │   ├── AuctionWinPage.jsx
│   │   │   ├── ChatSupportPage.jsx
│   │   │   ├── CheckoutPage.jsx
│   │   │   ├── CommunityFeedPage.jsx
│   │   │   ├── CreatePostModal.jsx
│   │   │   ├── CustomerOrderDetailsModal.jsx
│   │   │   ├── CustomerOrderDetailsPage.jsx
│   │   │   ├── DiscussionDetailPage.jsx
│   │   │   ├── DonationDetailPage.jsx
│   │   │   ├── DonationProductListing.jsx
│   │   │   ├── DonationRequestDetailPage.jsx
│   │   │   ├── DonationScreen.jsx
│   │   │   ├── DonorRequestsPage.jsx
│   │   │   ├── EventCheckoutPage.jsx
│   │   │   ├── EventConfirmationPage.jsx
│   │   │   ├── EventDetailPage.jsx
│   │   │   ├── ExchangeChat.jsx
│   │   │   ├── ExchangeOfferExistsModal.jsx
│   │   │   ├── ExchangeOfferResponse.jsx
│   │   │   ├── ExchangeOfferSent.jsx
│   │   │   ├── ExchangePortal.jsx
│   │   │   ├── ForgotPasswordScreen.jsx
│   │   │   ├── HomePage.jsx
│   │   │   ├── ListProduct.jsx
│   │   │   ├── LiveAuctionsPage.jsx
│   │   │   ├── LiveEventsPage.jsx
│   │   │   ├── LoginScreen.jsx
│   │   │   ├── ManageInventory.jsx
│   │   │   ├── MarketplaceSuccess.jsx
│   │   │   ├── MessageInbox.jsx
│   │   │   ├── MyAcceptedDonationsPage.jsx
│   │   │   ├── NotificationPanel.jsx
│   │   │   ├── OrderConfirmationPage.jsx
│   │   │   ├── PlaceBidModal.jsx
│   │   │   ├── ProductDetailPage.jsx
│   │   │   ├── ProductExchange.jsx
│   │   │   ├── ProductListingPage.jsx
│   │   │   ├── ProductPendingScreen.jsx
│   │   │   ├── ProductReviewModal.jsx
│   │   │   ├── ProductVerificationStatus.jsx
│   │   │   ├── RequestFormModal.jsx
│   │   │   ├── SellerApprovalSuccess.jsx
│   │   │   ├── SellerDashboard.jsx
│   │   │   ├── SellerNotificationPanel.jsx
│   │   │   ├── SellerOrderDetails.jsx
│   │   │   ├── SellerOrders.jsx
│   │   │   ├── SellerProtectedRoute.jsx
│   │   │   ├── SellerRejectionModal.jsx
│   │   │   ├── SellerVerification.jsx
│   │   │   ├── SellerVerificationFailed.jsx
│   │   │   ├── SellerWelcome.jsx
│   │   │   ├── ShoppingCartPage.jsx
│   │   │   ├── SignUpScreen.jsx
│   │   │   ├── SwapConfirmation.jsx
│   │   │   ├── SwapNegotiation.jsx
│   │   │   ├── SwapSuccessful.jsx
│   │   │   ├── TrackOrderPage.jsx
│   │   │   ├── UserProfile.jsx
│   │   │   ├── UserReviewModal.jsx
│   │   │   ├── VerificationInProgress.jsx
│   │   │   ├── VerificationRejected.jsx
│   │   │   ├── VerifyAccountScreen.jsx
│   │   │   ├── VRProductViewer.jsx
│   │   │   └── WriteReviewPage.jsx
│   │   ├── context/                  # React Context providers
│   │   │   ├── AuthContext.jsx       # Authentication context
│   │   │   └── CartContext.jsx       # Shopping cart context
│   │   ├── services/                 # API services
│   │   │   ├── api.js                # Main API service
│   │   │   └── api.example.js        # API example
│   │   ├── utils/                    # Utility functions
│   │   │   ├── auth.js               # Auth utilities
│   │   │   ├── imageUtils.js         # Image handling utilities
│   │   │   ├── performance.js        # Performance optimizations
│   │   │   └── toast.js              # Toast notifications
│   │   └── data/                     # Static/mock data
│   │       ├── adminSettingsData.json
│   │       ├── analyticsData.json
│   │       ├── dummyCredentials.json
│   │       ├── flaggedContentData.json
│   │       ├── orderDisputesData.json
│   │       ├── products.json
│   │       ├── productVerificationData.json
│   │       ├── recentActivityData.json
│   │       ├── systemLogsData.json
│   │       └── userManagementData.json
│   ├── assets/                       # Static assets
│   │   ├── app-logo.png
│   │   ├── basketball-ball.svg
│   │   ├── cart.png
│   │   ├── fitness.png
│   │   ├── football.png
│   │   ├── login.png
│   │   ├── notification.png
│   │   ├── outdoor.png
│   │   ├── profile.png
│   │   ├── round-sports-cricket.png
│   │   ├── running.png
│   │   ├── signup.png
│   │   └── tennis.png
│   ├── admin.html                    # Admin HTML entry
│   ├── index.html                    # Main HTML entry
│   ├── package.json                  # Frontend dependencies
│   ├── vite.config.js                # Vite config (customer)
│   ├── vite.config.admin.js          # Vite config (admin)
│   ├── tailwind.config.js            # Tailwind CSS config
│   ├── postcss.config.js             # PostCSS config
│   └── README.md                     # Frontend documentation
│
├── render.yaml                       # Render deployment config
├── render.yml                        # Render deployment config (alt)
└── README.md                         # Main project documentation
```

## 🏗️ Architecture Overview

### Backend Structure

#### **Controllers** (`backend/src/controllers/`)
Handle business logic and API requests:
- **Admin**: Admin operations, user management, analytics
- **Auth**: Authentication, registration, email verification
- **Products**: Product CRUD, search, filtering
- **Orders**: Order processing, tracking, management
- **Cart**: Shopping cart operations
- **Bids**: Auction bidding system
- **Exchange**: Product exchange/swapping
- **Chat**: Real-time messaging, AI chatbot
- **Reviews**: Product reviews and ratings
- **Events**: Sports events management
- **Charities**: Donation system
- **Community**: Social features, posts, discussions
- **AI Verification**: Image verification using YOLO11

#### **Models** (`backend/src/models/`)
Mongoose schemas for MongoDB:
- User, Product, Order, Cart, Review
- Bid, ExchangeOffer, ExchangeProduct
- Conversation, Message, Notification
- Event, Charity, DonationRequest
- CommunityPost, CommunityReply
- AITrainingData, Category, Wishlist

#### **Routes** (`backend/src/routes/`)
API endpoint definitions:
- RESTful routes for all controllers
- Protected routes with authentication
- Admin-only routes
- Public routes

#### **Python Scripts** (`backend/scripts/`)
AI/ML image verification:
- `sports_verify.py` - Sports image verification
- `yolo_verify.py` - YOLO object detection
- Training scripts for custom models

### Frontend Structure

#### **Main Applications**
- **CustomerApp.jsx**: Customer-facing features
- **SellerApp.jsx**: Seller dashboard and tools
- **AdminApp.jsx**: Admin panel

#### **Components** (`src/components/`)
Organized by feature:

**Authentication & Onboarding:**
- LoginScreen.jsx, SignUpScreen.jsx
- AdminLoginScreen.jsx
- ForgotPasswordScreen.jsx
- VerifyAccountScreen.jsx

**Seller Features:**
- SellerDashboard.jsx
- SellerVerification.jsx
- ListProduct.jsx
- ManageInventory.jsx
- AuctionDashboard.jsx
- SellerOrders.jsx, SellerOrderDetails.jsx

**Customer Features:**
- HomePage.jsx
- ProductListingPage.jsx
- ProductDetailPage.jsx
- ShoppingCartPage.jsx
- CheckoutPage.jsx
- OrderConfirmationPage.jsx
- TrackOrderPage.jsx

**Auction System:**
- LiveAuctionsPage.jsx
- AuctionDetailPage.jsx
- PlaceBidModal.jsx
- AuctionWinPage.jsx

**Exchange System:**
- ExchangePortal.jsx
- ProductExchange.jsx
- ExchangeChat.jsx
- SwapConfirmation.jsx, SwapSuccessful.jsx

**Events:**
- LiveEventsPage.jsx
- EventDetailPage.jsx
- EventCheckoutPage.jsx
- EventConfirmationPage.jsx

**Community:**
- CommunityFeedPage.jsx
- CreatePostModal.jsx
- DiscussionDetailPage.jsx

**Donations:**
- DonationScreen.jsx
- DonationDetailPage.jsx
- DonorRequestsPage.jsx
- MyAcceptedDonationsPage.jsx

**Admin:**
- AdminDashboard.jsx
- AdminUserManagement.jsx
- AdminProductVerification.jsx
- AdminReviews.jsx
- AdminAnalytics.jsx
- AdminSettings.jsx

**Utilities:**
- NotificationPanel.jsx
- MessageInbox.jsx
- VRProductViewer.jsx
- Various modals and forms

#### **Context** (`src/context/`)
- **AuthContext.jsx**: Global authentication state
- **CartContext.jsx**: Shopping cart state management

#### **Services** (`src/services/`)
- **api.js**: Centralized API client with interceptors

#### **Utils** (`src/utils/`)
- **auth.js**: Authentication helpers
- **imageUtils.js**: Image processing utilities
- **toast.js**: Toast notification system
- **performance.js**: Performance optimization helpers

## 🔧 Key Technologies

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: MongoDB (Mongoose)
- **Storage**: Cloudinary
- **AI/ML**: Python 3.11, YOLO11, Ultralytics, Pillow
- **Auth**: JWT
- **Docs**: Swagger/OpenAPI

### Frontend
- **Framework**: React 18
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React, React Icons
- **State**: React Context API
- **HTTP**: Axios

## 📦 Dependencies

### Backend (`backend/package.json`)
- express, mongoose, jsonwebtoken
- multer, cloudinary
- swagger-jsdoc, swagger-ui-express
- bcryptjs, cors, dotenv

### Backend Python (`backend/requirements.txt`)
- ultralytics>=8.0.0
- opencv-python>=4.8.0
- numpy>=1.24.0
- pyyaml>=6.0
- Pillow>=10.0.0

### Frontend (`frontend-sportify-frontend-sportify/package.json`)
- react, react-dom
- axios
- lucide-react, react-icons
- qrcode.react, html2canvas, jspdf
- sweetalert2

## 🚀 Deployment

### Render Configuration
- **Backend**: Node.js service with Python dependencies
- **Frontend**: Static site with Vite build
- **Build Commands**: Configured in `render.yaml`

### Environment Variables
- Backend: MongoDB, JWT, Cloudinary, CORS
- Frontend: API base URL

## 📝 File Count Summary

- **Backend Controllers**: 20
- **Backend Models**: 20
- **Backend Routes**: 18
- **Frontend Components**: 80+
- **Python Scripts**: 5
- **Total Source Files**: 150+

## 🎯 Key Features

1. **Multi-User System**: Customer, Seller, Admin roles
2. **E-Commerce**: Products, Cart, Orders, Checkout
3. **Auctions**: Live bidding system
4. **Exchange**: Product swapping
5. **Events**: Sports events booking
6. **Community**: Social features, discussions
7. **Donations**: Charity system
8. **AI Verification**: Image verification with YOLO11
9. **Real-time Chat**: Messaging with AI support
10. **Reviews & Ratings**: Product feedback system

## 📚 Documentation Files

- `README.md` - Main project documentation
- `backend/README.md` - Backend setup guide
- `backend/YOLO11_SETUP.md` - AI setup instructions
- `frontend-sportify-frontend-sportify/README.md` - Frontend guide
- Various integration guides in frontend directory





