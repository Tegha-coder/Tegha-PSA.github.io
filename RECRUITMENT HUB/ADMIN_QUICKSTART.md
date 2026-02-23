# Admin Backend — Quick Start

## TL;DR — Get Running in 3 Steps

### 1. Setup
```bash
# Windows PowerShell
.\start-admin.ps1

# Windows Command Prompt
start-admin.bat
```

Or manually:
```bash
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and admin credentials
node create-admin.js
node server.js
```

### 2. Login
- Open `http://localhost:3000/admin`
- Login with credentials from your `.env` file
- Dashboard auto-loads at `/admin/app.html`

### 3. Test the Flow
1. User goes to `http://localhost:3000/register.html`
2. User clicks "I've Paid" (opens external payment link)
3. POST sent to `/api/payments` — payment shows in admin dashboard (real-time SSE)
4. Admin clicks "Approve" button
5. User status updates to "approved" — they can now complete registration

---

## What's Included

| File | Purpose |
|------|---------|
| `server.js` | Express server entry point |
| `routes.js` | All API endpoints |
| `middleware/auth.js` | JWT verification |
| `User.js` | Mongoose schema (updated with `role` field) |
| `create-admin.js` | Seed script for admin account |
| `admin/index.html` | Admin login page |
| `admin/app.html` | Protected admin dashboard |
| `.env.example` | Environment template |
| `ADMIN_SETUP.md` | Full documentation |
| `start-admin.ps1` / `start-admin.bat` | Quick startup scripts |

---

## API Endpoints

### Public
- `POST /api/payments` — Record payment
- `GET /api/payments/status` — Check status
- `POST /api/register` — Register (requires approved payment)

### Admin-Only (Bearer token required)
- `POST /api/admin/login` — Get JWT token
- `GET /api/payments` — List pending payments
- `PUT /api/payments/:id/approve` — Approve payment
- `GET /api/payments/stream` — SSE for real-time updates

---

## Environment Variables

```env
MONGODB_URI=mongodb://localhost:27017/recruitment
JWT_SECRET=your-secret-key-here
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=strongpass123
PORT=3000
```

---

## Troubleshooting

**"Cannot find module 'express'"**
→ Run `npm install`

**"MongoDB connection error"**
→ Ensure MongoDB is running or update `MONGODB_URI` in `.env`

**"Admin not created"**
→ Check `.env` settings, then run `node create-admin.js`

**"SSE connection failed"**
→ Check browser console; token may have expired. Login again.

---

## Production Checklist

- [ ] Change `JWT_SECRET` to a strong random string
- [ ] Set up MongoDB Atlas instead of local MongoDB
- [ ] Enable HTTPS/SSL
- [ ] Add CORS configuration
- [ ] Hash user passwords with bcrypt
- [ ] Add rate limiting
- [ ] Set up proper logging
- [ ] Configure ADMIN_EMAIL and ADMIN_PASSWORD securely
- [ ] Add environment-based configuration (dev/prod)
- [ ] Test SSE fallback for older browsers

---

## Need Help?

See `ADMIN_SETUP.md` for detailed documentation of all endpoints and architecture.
