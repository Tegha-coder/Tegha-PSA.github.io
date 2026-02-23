const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const path = require('path');
const routes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Disable caching for development
app.use((req, res, next) => {
    res.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.header('Pragma', 'no-cache');
    res.header('Expires', '0');
    if (req.method === 'OPTIONS') {
        res.sendStatus(200);
        return;
    }
    next();
});

app.use(express.static(path.join(__dirname)));

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Database Connection with better error handling
const mongoURI = 'mongodb://localhost:27017/recruitment';
console.log(`[${new Date().toISOString()}] Connecting to MongoDB at ${mongoURI}...`);

mongoose.connect(mongoURI, { 
    useNewUrlParser: true, 
    useUnifiedTopology: true,
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 10000
})
    .then(() => {
        console.log(`[${new Date().toISOString()}] ✅ Connected to MongoDB`);
        console.log(`[${new Date().toISOString()}] Database: recruitment`);
    })
    .catch(err => {
        console.error(`[${new Date().toISOString()}] ❌ MongoDB connection error:`, err.message);
        console.error('Make sure MongoDB is running. Attempting to continue...');
        console.error('Run: mongod (or on Windows: net start MongoDB)');
    });

// Routes
app.use('/api', routes);

// Serve admin index explicitly (helps when requesting /admin without trailing slash)
app.get('/admin*', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin', 'index.html'));
});

// Handle 404 - API not found
app.use('/api/*', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found', path: req.path });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error(`[${new Date().toISOString()}] ❌ Server error:`, err);
    res.status(500).json({ error: 'Internal server error', message: err.message });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n==========================================`);
    console.log(`[${new Date().toISOString()}] 🚀 Recruitment Hub Server`);
    console.log(`Listening on: http://localhost:${PORT}`);
    console.log(`API Base: http://localhost:${PORT}/api`);
    console.log(`Health Check: http://localhost:${PORT}/health`);
    console.log(`==========================================\n`);
});
