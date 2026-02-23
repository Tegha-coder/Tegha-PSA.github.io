# 🚀 Recruitment Hub - Complete Startup Guide

## Quick Start (5 minutes)

Follow these steps to get the Recruitment Hub running:

### 1. **Ensure MongoDB is Running**
MongoDB must be running before starting the backend server.

**Windows:**
```powershell
# Start MongoDB service (if installed)
net start MongoDB
```

Or manually run MongoDB:
```powershell
mongod --dbpath "C:\Program Files\MongoDB\Server\7.0\data"
```

**Mac/Linux:**
```bash
brew services start mongodb-community
# or
mongod
```

**Verify MongoDB is running:**
- Open a browser and go to `http://localhost:27017`
- You should see a JSON response (not an HTML error page)

---

### 2. **Start the Node.js Backend Server**

Open a terminal/PowerShell in the project directory and run:

```powershell
node server.js
```

**Expected output:**
```
Connected to MongoDB
Server running on http://localhost:3000
```

✅ **If you see these messages, the backend is ready!**

---

### 3. **Access the Application**

#### **Option A: Using VS Code Live Server (Recommended)**
1. Install the "Live Server" extension in VS Code
2. Right-click on `index.html`
3. Click "Open with Live Server"
4. Automatically opens at `http://localhost:5500`

#### **Option B: Using Python's Simple Server**
```powershell
# In project directory
python -m http.server 8000
```
Then visit `http://localhost:8000`

#### **Option C: Using Node.js Direct Server**
- Just run `node server.js` and visit `http://localhost:3000`

---

## ⚠️ Troubleshooting

### Problem: "Network error: could not submit payment"

**Solution Checklist:**

1. ✅ **Is MongoDB running?**
   - Open PowerShell and run: `mongod --version`
   - If not installed, install MongoDB Community Edition from https://www.mongodb.com/try/download/community

2. ✅ **Is the backend server running?**
   - In a terminal, navigate to the project folder
   - Run: `node server.js`
   - Look for: `Server running on http://localhost:3000`

3. ✅ **Are you accessing from the correct port?**
   - Via Live Server: `http://localhost:5500` ✅
   - Via Python: `http://localhost:8000` ✅
   - Direct: `http://localhost:3000` ✅

4. ✅ **Check browser console for detailed errors**
   - Press `F12` to open Developer Tools
   - Go to the "Console" tab
   - Look for error messages starting with "Network error submitting payment"
   - Copy the full error and share it

---

## 📋 Directory Structure

```
RECRUITMENT HUB/
├── server.js              ← Backend server (node server.js)
├── routes.js              ← API endpoints
├── User.js                ← User database model
├── payment.html           ← Payment page (this file)
├── index.html             ← Home page
├── user-login.html        ← Login page
├── user-dashboard.html    ← User dashboard
├── admin/
│   └── index.html         ← Admin dashboard
├── js/
│   ├── payment.js         ← Payment utilities
│   ├── scripts.js         ← Common scripts
│   └── ui.js              ← UI helpers
├── css/
│   └── styles.css         ← Styling
└── data/
    ├── users.json         ← User database file
    └── audits.json        ← Audit logs
```

---

## 🔧 Running Services

You need **two terminals** open at the same time:

### **Terminal 1: Backend Server**
```powershell
# Navigate to project folder
cd "C:\Users\u\Desktop\RECRUITMENT HUB"

# Start the server
node server.js
```

### **Terminal 2: Frontend Server (Optional)**
```powershell
# Use Live Server extension (preferred)
# OR run Python server:
python -m http.server 8000

# OR use Node Simple Server
npx http-server
```

---

## 📚 API Endpoints

The backend provides these endpoints:

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/payments` | POST | Submit payment record |
| `/api/payments/status` | GET | Check payment status |
| `/api/register` | POST | Create user account |
| `/api/login` | POST | User login |
| `/api/users` | GET | List all users (admin) |

---

## 🎯 Common Tasks

### **Restart Everything**
1. Stop MongoDB (Ctrl+C in terminal)
2. Stop the Node server (Ctrl+C in terminal)
3. Wait 5 seconds
4. Start MongoDB again
5. Start the Node server again
6. Refresh the browser page (F5)

### **Clear User Database**
```powershell
# Delete the database file
Remove-Item "data\users.json"

# Restart server
node server.js
```

### **View Server Logs**
- All console output from `node server.js` shows real-time logs
- Check the Console tab in browser DevTools (F12) for frontend errors

### **Check Ports in Use**
```powershell
# List processes using port 3000
netstat -ano | findstr :3000

# Kill process using that port (replace PID)
taskkill /PID <PID> /F
```

---

## ✅ Verification Checklist

Before reporting issues, verify:

- [ ] MongoDB is running (`mongod` shows no errors)
- [ ] Node server is running (`node server.js` shows "Server running on...")
- [ ] Frontend is accessible (page loads in browser)
- [ ] Browser DevTools Console has no red errors
- [ ] Using correct URL (localhost:5500, 8000, or 3000)
- [ ] Ports are not blocked by firewall

---

## 📞 Still Having Issues?

1. **Check the error message** - It now shows what's wrong
2. **Open DevTools** (F12 → Console) - See detailed error logs
3. **Restart everything** - Stop and restart MongoDB + Node server
4. **Check ports** - Make sure 3000 isn't used by another app
5. **Reinstall dependencies** - `npm install` in project folder

---

## 🚀 Next Steps

Once everything is running:

1. Go to `http://localhost:5500` (or your server URL)
2. Register a new account
3. Submit a test payment
4. Login to admin at `/admin` to approve payments
5. Test the user dashboard

---

**Last Updated:** February 23, 2026  
**Version:** 1.0
