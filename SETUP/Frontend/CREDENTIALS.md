# Test Credentials (Seeded)

## Customer Accounts

Use these credentials to log in as a customer:

| Email/Username | Password | Type |
|----------------|----------|------|
| customer@sportify.local | Customer123! | Customer |

## Seller Accounts

Use these credentials to log in as a seller:

| Email/Username | Password | Type |
|----------------|----------|------|
| seller@sportify.local | Seller123! | Seller |

## Admin Accounts

Use these credentials to log in as an admin:

| Email/Username | Password | Type |
|----------------|----------|------|
| admin@sportify.local | Admin123! | Admin |

**Admin Dashboard Features:**
- Dashboard Overview
- Product Verification
- User Management
- Analytics & Reports
- System Logs
- Order Disputes
- Flagged Content
- Settings

## Notes

- Backend authentication is used; tokens stored in localStorage
- App routes by role after login:
  - **Customer:** customer home and shopping
  - **Seller:** seller dashboard and inventory
  - **Admin:** admin dashboard and moderation

## Running the Application

- **Command:** `npm run dev`
- **Frontend:** http://localhost:5173
- **Backend:** http://localhost:3000
- **Login Page:** Shows for customers, sellers, and admins
- **Routing:** Automatically routes based on user role after login
