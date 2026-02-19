# Tap2Help - Backend API

Production-ready REST API for Tap2Help, a location-based mobile application that connects users with helpers and professionals.

## Tech Stack

- **Node.js** (latest LTS)
- **Express.js** - Web framework
- **MongoDB + Mongoose** - Database and ODM
- **JWT** - Authentication tokens
- **bcryptjs** - Password hashing
- **Zod** - Schema validation
- **Winston** - Logging
- **Multer + Cloudinary** - File uploads
- **Firebase Admin SDK** - Push notifications
- **express-rate-limit** - Rate limiting
- **Helmet** - Security headers
- **CORS** - Cross-origin resource sharing

## Project Structure

```
src/
 ├── config/          # Configuration files (database, JWT, Cloudinary, Firebase)
 ├── controllers/     # Request handlers
 ├── models/          # Mongoose schemas
 ├── routes/          # Express routes
 ├── middlewares/     # Custom middleware (auth, error handling, rate limiting)
 ├── services/        # Business logic layer
 ├── validations/     # Zod validation schemas
 ├── utils/           # Utility functions (logger, errors, JWT, OTP)
 ├── app.js           # Express app configuration
 └── server.js        # Server entry point
```

## Features

### ✅ Implemented

- **Authentication Module**
  - Email + password registration/login
  - Phone OTP login (mock implementation)
  - JWT access + refresh tokens
  - Role-based authorization
  - Guest access support

- **User & Profile Module**
  - View and edit profile
  - Upload profile picture (Cloudinary)
  - Credit balance tracking
  - Credit transaction history
  - User statistics

### 🚧 To Be Implemented

- Location Module
- Help Request Module
- Credits System (atomic transactions)
- Professional Services Module
- Ratings & Reviews
- Notifications Module
- Admin Module

## Installation

1. Clone the repository
```bash
git clone <repository-url>
cd backend
```

2. Install dependencies
```bash
npm install
```

3. Create `.env` file (copy from `.env.example`)
```bash
cp .env.example .env
```

4. Configure environment variables in `.env`

5. Start MongoDB (if running locally)
```bash
mongod
```

6. Run the server
```bash
# Development
npm run dev

# Production
npm start
```


Models created
HelpRequest — Help request with location, status flow, credits
Professional — Professional service provider profiles
Review — Ratings and reviews system
Notification — In-app and push notifications
Booking — Professional service bookings


Services implemented
LocationService — Location management and geo queries
CreditService — Atomic credit transactions (earn/spend/refund)
HelpRequestService — Request lifecycle management
ProfessionalService — Professional registration and booking
ReviewService — Review creation and rating aggregation
NotificationService — Notification creation and push notifications
AdminService 
— Admin dashboard and moderation

Controllers created
All 7 new controllers with request/response handling
Validations
Zod schemas for all endpoints with proper validation


## API Endpoints

### Authentication

- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login with email/password
- `POST /api/v1/auth/otp/send` - Send OTP to phone
- `POST /api/v1/auth/otp/verify` - Verify OTP and login
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout user

### Users

- `GET /api/v1/users/me` - Get current user profile (authenticated)
- `PUT /api/v1/users/me` - Update current user profile (authenticated)
- `POST /api/v1/users/me/profile-picture` - Upload profile picture (authenticated)
- `GET /api/v1/users/:id` - Get user by ID (public)
- `GET /api/v1/users/me/credits/history` - Get credit transaction history (authenticated)





### Routes implemented

### Location Module:
POST /api/v1/location/set
GET /api/v1/location/nearby-requests
GET /api/v1/location/nearby-helpers
Help Request Module:
POST /api/v1/requests
GET /api/v1/requests/nearby
GET /api/v1/requests/:id
PUT /api/v1/requests/:id
DELETE /api/v1/requests/:id
POST /api/v1/requests/:id/accept
PUT /api/v1/requests/:id/status

### Credits System:
POST /api/v1/credits/earn (Admin only)
POST /api/v1/credits/spend
GET /api/v1/credits/history

### Professional Services:
POST /api/v1/professionals/register
GET /api/v1/professionals
GET /api/v1/professionals/:id
PUT /api/v1/professionals/:id
POST /api/v1/professionals/:id/book

### Ratings & Reviews:
POST /api/v1/reviews
GET /api/v1/reviews/:userId
DELETE /api/v1/reviews/:id

### Notifications:
GET /api/v1/notifications
POST /api/v1/notifications/read
POST /api/v1/notifications/read-all

## Admin Module:
GET /api/v1/admin/users
GET /api/v1/admin/users/:id
PUT /api/v1/admin/users/:id/block
PUT /api/v1/admin/users/:id/unblock
GET /api/v1/admin/requests
GET /api/v1/admin/requests/:id
DELETE /api/v1/admin/requests/:id
GET /api/v1/admin/dashboard/stats
PUT /api/v1/admin/professionals/:id/verify

Features
Atomic transactions — MongoDB sessions for credit operations
Geo queries — 2dsphere indexes for location-based searches
Status flow — Request lifecycle management
Rating aggregation — Automatic user rating calculation
Push notifications — Firebase Cloud Messaging integration
Soft deletes — Data preservation with deletedAt timestamps
Role-based access — ADMIN, PROFESSIONAL, HELPER, USER
Security — Input validation, rate limiting, error handling
Architecture
Clean separation: Models → Services → Controllers → Routes
No business logic in routes
Centralized error handling
Transaction support for critical operations
Production-ready code with proper error handling


## User Roles

- **USER** - Regular user (default)
- **HELPER** - Volunteer helper
- **PROFESSIONAL** - Paid professional
- **ADMIN** - Administrator

## Authentication

All protected routes require a Bearer token in the Authorization header:

```
Authorization: Bearer <access_token>
```

### Example Request

```bash
curl -X GET http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer <your-access-token>"
```

## Error Handling

The API uses a centralized error handler that returns consistent error responses:

```json
{
  "success": false,
  "message": "Error message",
  "errors": [] // For validation errors
}
```

## Rate Limiting

- **General API**: 100 requests per 15 minutes per IP
- **Auth endpoints**: 5 requests per 15 minutes per IP
- **OTP endpoints**: 3 requests per 15 minutes per IP

## Logging

Logs are written to:
- `logs/combined.log` - All logs
- `logs/error.log` - Error logs only

Console logging is enabled in development mode.

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Rate limiting
- Helmet security headers
- MongoDB injection protection
- CORS configuration
- Input validation with Zod
- Environment-based configuration

## Database Schema

### User Model

- Email/Phone (at least one required)
- Password (required for email auth)
- Profile information
- Location (GeoJSON Point)
- Credits balance
- Role-based access
- Soft delete support

### CreditTransaction Model

- User reference
- Transaction type (EARN, SPEND, REFUND, ADJUSTMENT)
- Amount and balance after
- Related request reference
- Status tracking

## Development

### Running Tests

```bash
npm test
```

### Code Structure

- **Models**: Define database schemas and indexes
- **Services**: Contain business logic (no direct req/res)
- **Controllers**: Handle HTTP requests/responses
- **Routes**: Define API endpoints
- **Middlewares**: Handle cross-cutting concerns
- **Validations**: Schema validation with Zod

## Production Deployment

1. Set `NODE_ENV=production`
2. Use strong JWT secrets
3. Configure MongoDB connection string
4. Set up Cloudinary account
5. Configure Firebase for push notifications
6. Set appropriate CORS origins
7. Enable HTTPS
8. Set up monitoring and logging

## License

ISC

## Author

Tap2Help Development Team
