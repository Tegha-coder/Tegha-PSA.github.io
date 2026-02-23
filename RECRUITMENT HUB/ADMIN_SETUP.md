# Admin Backend Setup Guide

## Overview
The Recruitment Hub admin backend provides:
- **Payment Processing**: Track user payments and approve them
- **Admin Authentication**: JWT-based login for admin users only
- **Real-time Updates**: SSE (Server-Sent Events) for live payment notifications
- **User Management**: Manage applicant registrations and approval workflow

## Architecture

### Backend Files
- **server.js** — Express server entry point, MongoDB connection
- **routes.js** — All API endpoints (payments, auth, registration, SSE)
- **middleware/auth.js** — JWT verification middleware
- **User.js** — Mongoose schema (users, admins, payments)
- **create-admin.js** — Seed script to create initial admin account

### Frontend Files
- **admin/index.html** — Admin login page
- **admin/app.html** — Protected admin dashboard (shows pending payments, approval buttons, real-time SSE updates)

## Installation & Setup

### 1. Install Dependencies
```bash
npm install
```

If npm fails due to network issues, run from Command Prompt instead of PowerShell, or change PowerShell execution policy:
```powershell
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser -Force
```

### 2. Create `.env` File
Copy the example and fill in your values:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```
MONGODB_URI=mongodb://localhost:27017/recruitment
JWT_SECRET=your-very-secret-key-here
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=strongpassword123
PORT=3000
```

### 3. Start MongoDB
Ensure MongoDB is running on localhost:27017. If using MongoDB locally:
```bash
mongod
```

### 4. Create Admin Account
Run the seed script to create your first admin user:
```bash
node create-admin.js
```

Output should show: `Admin created: admin@yourdomain.com`

### 5. Start the Server
```bash
npm start
# or
node server.js
```

Server will run on `http://localhost:3000`

---

## API Endpoints

### Public Endpoints

#### POST `/api/payments`
User indicates they've paid. Creates a payment record.
```bash
curl -X POST http://localhost:3000/api/payments \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com"}'
```
Response: `{ message: "Payment recorded", paymentStatus: "reviewing", userId: "..." }`

#### GET `/api/payments/status`
Check payment status by email.
```bash
curl "http://localhost:3000/api/payments/status?email=john@example.com"
```
Response: `{ paymentStatus: "reviewing" }` (or "approved", "pending")

#### POST `/api/register`
Register user (only if payment approved).
```bash
curl -X POST http://localhost:3000/api/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","password":"pass123"}'
```
Response: `{ message: "Registration complete", userId: "..." }`

---

### Admin-Only Endpoints (Require JWT Token)

#### POST `/api/admin/login`
Login with admin credentials to get JWT token.
```bash
curl -X POST http://localhost:3000/api/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"adminpass123"}'
```
Response: `{ token: "eyJhbGciOiJIUzI1NiIs..." }`

#### GET `/api/payments`
List all pending payments (requires admin token).
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:3000/api/payments
```
Response: `[ { _id: "...", name: "John", email: "john@example.com", paymentStatus: "reviewing" } ]`

#### PUT `/api/payments/:id/approve`
Approve a payment and update status to "approved" (requires admin token).
```bash
curl -X PUT http://localhost:3000/api/payments/USER_ID/approve \
  -H "Authorization: Bearer YOUR_TOKEN"
```
Response: `{ message: "Payment approved", paymentStatus: "approved" }`

#### GET `/api/payments/stream`
SSE endpoint for real-time payment notifications (admin only).
```bash
curl "http://localhost:3000/api/payments/stream?token=YOUR_TOKEN"
```
Streams events:
- `payment:new` — New payment received
- `payment:approved` — Payment approved by admin

---

## Admin Dashboard Usage

1. **Open** `http://localhost:3000/admin`
2. **Login** with your admin credentials (from `.env`)
3. **View** pending payments in real-time (uses SSE)
4. **Approve** payments by clicking "Approve" button
5. **Monitor** all approvals with live updates

---

## Payment Workflow

```
User pays externally (Raenest link)
         ↓
User clicks "I've Paid" button on register.html
         ↓
POST /api/payments → paymentStatus = "reviewing"
         ↓
Admin sees pending payment in admin dashboard (live SSE update)
         ↓
Admin clicks "Approve" → PUT /api/payments/:id/approve
         ↓
paymentStatus = "approved"
         ↓
User can now complete registration (POST /api/register)
```

---

## Security Notes

- **JWT Secret**: Change `JWT_SECRET` in `.env` to a strong random string in production
- **Password Hashing**: Passwords are hashed with bcrypt (admin accounts). User passwords are plaintext for now — add hashing in production
- **CORS**: Add CORS middleware in production if frontend and backend are on different origins
- **HTTPS**: Use HTTPS in production
- **Rate Limiting**: Add rate limiting to prevent abuse

---

## Troubleshooting

### "Cannot find module 'express'"
Run `npm install` to install dependencies.

### "MongoDB connection error"
Ensure MongoDB is running on localhost:27017, or update `MONGODB_URI` in `.env`.

### "Admin not created"
Check that `.env` file exists and has `ADMIN_EMAIL` and `ADMIN_PASSWORD` set, then run `node create-admin.js` again.

### "Invalid token" when accessing admin endpoints
Token may have expired. Login again at `/api/admin/login` to get a fresh token.

---

## Development vs Production

### Development (Current Setup)
- Local MongoDB
- JWT expires in 12 hours
- Plaintext passwords for users
- Simple SSE broadcasting

### Production Recommendations
- Use managed MongoDB (MongoDB Atlas)
- Shorter JWT expiration (1-2 hours)
- Hash all user passwords with bcrypt
- Add HTTPS/SSL certificates
- Enable CORS properly
- Add rate limiting and logging
- Use environment-specific configurations

---

## Environment Variables Reference

| Variable | Description | Default |
|---|---|---|
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/recruitment` |
| `JWT_SECRET` | Secret key for signing JWTs | `change_this_secret` |
| `ADMIN_EMAIL` | Email for seed admin user | `admin@example.com` |
| `ADMIN_PASSWORD` | Password for seed admin user | `adminpass` |
| `PORT` | Server port | `3000` |

