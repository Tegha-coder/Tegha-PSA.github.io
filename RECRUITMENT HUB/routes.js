const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const User = require('./User');
const Audit = require('./Audit');
const auth = require('./middleware/auth');

const router = express.Router();

// Simple SSE clients list for admin real-time updates
const sseClients = [];

function sendSSEEvent(eventName, data){
    const payload = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
    sseClients.forEach(client => {
        try {
            client.write(payload);
        } catch (e) {
            // ignore write errors
        }
    });
}

async function createAudit(req, action, targetType, targetId, details){
    try {
        const actor = (req && req.user && req.user.email) ? req.user.email : 'system';
        const a = new Audit({ actor, action, targetType, targetId, details });
        await a.save();
    } catch(err){ console.warn('Audit error', err && err.message); }
}

// List all users (admin only)
router.get('/users', auth('admin'), async (req, res) => {
    try {
        const { page = 1, limit = 30, role, paymentStatus, search } = req.query;
        const q = {};
        if (role) q.role = role;
        if (paymentStatus) q.paymentStatus = paymentStatus;
        if (search) q.$or = [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }];

        const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.max(1, parseInt(limit, 10));
        const users = await User.find(q).sort({ createdAt: -1 }).skip(skip).limit(Math.max(1, parseInt(limit, 10)));
        const total = await User.countDocuments(q);
        res.json({ users, total, page: parseInt(page, 10), limit: parseInt(limit, 10) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// CSV export of users (respecting same filters)
router.get('/users/export', auth('admin'), async (req, res) => {
    try {
        const { role, paymentStatus, search } = req.query;
        const q = {};
        if (role) q.role = role;
        if (paymentStatus) q.paymentStatus = paymentStatus;
        if (search) q.$or = [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }];
        const users = await User.find(q).sort({ createdAt: -1 });

        // build CSV
        const header = ['_id','name','email','role','paymentStatus','active','createdAt'];
        const lines = [header.join(',')];
        users.forEach(u => {
            const row = [u._id, `"${(u.name||'').replace(/"/g,'""')}"`, `"${(u.email||'').replace(/"/g,'""')}"`, u.role, u.paymentStatus, u.active ? 'true' : 'false', u.createdAt.toISOString()];
            lines.push(row.join(','));
        });
        const csv = lines.join('\n');
        res.setHeader('Content-Type','text/csv');
        res.setHeader('Content-Disposition','attachment; filename="users_export.csv"');
        res.send(csv);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create a payment record (user indicates they've paid)
router.post('/payments', async (req, res) => {
    const { name, email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required' });
    try {
        let user = await User.findOne({ email });
        if (!user) {
            user = new User({ name, email, paymentStatus: 'reviewing' });
        } else {
            user.paymentStatus = 'reviewing';
        }
        await user.save();
        // notify admin clients of new payment
        sendSSEEvent('payment:new', user);
        res.status(200).json({ message: 'Payment recorded', paymentStatus: user.paymentStatus, userId: user._id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Check payment status by email
router.get('/payments/status', async (req, res) => {
    const { email } = req.query;
    if (!email) return res.status(400).json({ error: 'Email required' });
    try {
        const user = await User.findOne({ email });
        if (!user) return res.json({ paymentStatus: 'pending' });
        return res.json({ paymentStatus: user.paymentStatus });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: list all payments/users (with statuses)
router.get('/payments/all', auth('admin'), async (req, res) => {
    try {
        const users = await User.find().sort({ createdAt: -1 });
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: approve a payment (set to approved)
router.put('/payments/:id/approve', auth('admin'), async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        const previous = { paymentStatus: user.paymentStatus };
        user.paymentStatus = 'approved';
        await user.save();
        // notify admin clients (and optionally staff) about approval
        sendSSEEvent('payment:approved', user);
        await createAudit(req, 'approve_payment', 'User', user._id, { previous, now: { paymentStatus: user.paymentStatus } });
        res.json({ message: 'Payment approved', paymentStatus: user.paymentStatus });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: update user fields (role, paymentStatus, active)
router.put('/users/:id', auth('admin'), async (req, res) => {
    try {
        const { role, paymentStatus, active, name, email } = req.body;
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        const previous = { name: user.name, email: user.email, role: user.role, paymentStatus: user.paymentStatus, active: user.active };
        if (role) user.role = role;
        if (typeof active !== 'undefined') user.active = active;
        if (paymentStatus) user.paymentStatus = paymentStatus;
        if (name) user.name = name;
        if (email) user.email = email;
        await user.save();

        // broadcast relevant events
        if (paymentStatus === 'approved') sendSSEEvent('payment:approved', user);
        if (paymentStatus === 'reviewing') sendSSEEvent('payment:new', user);

        await createAudit(req, 'update_user', 'User', user._id, { previous, updates: req.body });

        res.json({ message: 'User updated', user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: delete user
router.delete('/users/:id', auth('admin'), async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        sendSSEEvent('user:deleted', { _id: req.params.id });
        await createAudit(req, 'delete_user', 'User', req.params.id, { deletedEmail: user.email });
        res.json({ message: 'User deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: view audits (paginated)
router.get('/audits', auth('admin'), async (req, res) => {
    try {
        const { page = 1, limit = 50 } = req.query;
        const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.max(1, parseInt(limit, 10));
        const audits = await Audit.find().sort({ createdAt: -1 }).skip(skip).limit(Math.max(1, parseInt(limit, 10)));
        const total = await Audit.countDocuments();
        res.json({ audits, total, page: parseInt(page,10), limit: parseInt(limit,10) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// SSE endpoint for admin to receive real-time payment events
router.get('/payments/stream', (req, res) => {
    // allow only admins via token query or Bearer header
    const token = req.query.token || (req.headers.authorization && req.headers.authorization.split(' ')[1]);
    const secret = process.env.JWT_SECRET || 'change_this_secret';
    try {
        const payload = jwt.verify(token, secret);
        if (payload.role !== 'admin') return res.status(403).end('Forbidden');
    } catch (e) {
        return res.status(401).end('Unauthorized');
    }
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive'
    });
    res.write('\n');
    sseClients.push(res);
    req.on('close', () => {
        const idx = sseClients.indexOf(res);
        if (idx !== -1) sseClients.splice(idx, 1);
    });
});

// Admin login route
router.post('/admin/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    try {
        const user = await User.findOne({ email });
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });
        // support hashed or plaintext passwords (for backward compatibility)
        const isMatch = await bcrypt.compare(password, user.password).catch(()=>false) || user.password === password;
        if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });
        const secret = process.env.JWT_SECRET || 'change_this_secret';
        const token = jwt.sign({ id: user._id, email: user.email, role: user.role || 'admin' }, secret, { expiresIn: '12h' });
        res.json({ token });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Register endpoint: only allow registration if payment approved
router.post('/register', async (req, res) => {
    const { name, email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    try {
        let user = await User.findOne({ email });
        if (!user || user.paymentStatus !== 'approved') {
            return res.status(403).json({ error: 'Payment not approved yet' });
        }
        user.name = name || user.name;
        user.password = password;
        await user.save();
        const token = jwt.sign({ userId: user._id, email: user.email }, 'secret_key');
        res.status(201).json({ message: 'Registration complete', userId: user._id, token });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// User login route
router.post('/user/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    try {
        const user = await User.findOne({ email });
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });
        if (user.paymentStatus !== 'approved') return res.status(403).json({ error: 'Payment not approved yet' });
        const isMatch = await bcrypt.compare(password, user.password).catch(()=>false) || user.password === password;
        if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });
        const secret = process.env.JWT_SECRET || 'change_this_secret';
        const token = jwt.sign({ userId: user._id, email: user.email, role: user.role || 'user' }, secret, { expiresIn: '24h' });
        res.json({ token, userId: user._id, paymentStatus: user.paymentStatus });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;