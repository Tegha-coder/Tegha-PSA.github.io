const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Database file path
const INQUIRIES_FILE = path.join(__dirname, 'inquiries.json');
const CONTACTS_FILE = path.join(__dirname, 'contacts.json');

// Initialize inquiries file if it doesn't exist
if (!fs.existsSync(INQUIRIES_FILE)) {
    fs.writeFileSync(INQUIRIES_FILE, JSON.stringify([], null, 2));
}

// GET all inquiries (admin endpoint)
app.get('/api/inquiries', (req, res) => {
    try {
        const data = fs.readFileSync(INQUIRIES_FILE, 'utf8');
        const inquiries = JSON.parse(data);
        res.json({ ok: true, inquiries });
    } catch (err) {
        res.status(500).json({ ok: false, msg: 'Error reading inquiries' });
    }
});

// POST new inquiry
app.post('/api/inquiries', (req, res) => {
    try {
        const { vehicleId, vehicleName, userName, userEmail, message } = req.body;

        // Validate input
        if (!vehicleId || !vehicleName || !userName || !userEmail) {
            return res.status(400).json({ ok: false, msg: 'Missing required fields' });
        }

        // Read existing inquiries
        const data = fs.readFileSync(INQUIRIES_FILE, 'utf8');
        const inquiries = JSON.parse(data);

        // Create new inquiry
        const inquiry = {
            id: Date.now(),
            vehicleId,
            vehicleName,
            userName,
            userEmail,
            message: message || '',
            timestamp: new Date().toISOString(),
            status: 'pending'
        };

        // Add to inquiries
        inquiries.push(inquiry);

        // Write back to file
        fs.writeFileSync(INQUIRIES_FILE, JSON.stringify(inquiries, null, 2));

        res.json({ ok: true, msg: 'Inquiry saved successfully', inquiry });
    } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, msg: 'Error saving inquiry' });
    }
});

// GET inquiry by ID
app.get('/api/inquiries/:id', (req, res) => {
    try {
        const data = fs.readFileSync(INQUIRIES_FILE, 'utf8');
        const inquiries = JSON.parse(data);
        const inquiry = inquiries.find(i => i.id == req.params.id);

        if (!inquiry) {
            return res.status(404).json({ ok: false, msg: 'Inquiry not found' });
        }

        res.json({ ok: true, inquiry });
    } catch (err) {
        res.status(500).json({ ok: false, msg: 'Error reading inquiry' });
    }
});

// DELETE inquiry
app.delete('/api/inquiries/:id', (req, res) => {
    try {
        const data = fs.readFileSync(INQUIRIES_FILE, 'utf8');
        let inquiries = JSON.parse(data);
        const initialLength = inquiries.length;

        inquiries = inquiries.filter(i => i.id != req.params.id);

        if (inquiries.length === initialLength) {
            return res.status(404).json({ ok: false, msg: 'Inquiry not found' });
        }

        fs.writeFileSync(INQUIRIES_FILE, JSON.stringify(inquiries, null, 2));

        res.json({ ok: true, msg: 'Inquiry deleted' });
    } catch (err) {
        res.status(500).json({ ok: false, msg: 'Error deleting inquiry' });
    }
});

// UPDATE inquiry status
app.put('/api/inquiries/:id', (req, res) => {
    try {
        const { status } = req.body;
        const data = fs.readFileSync(INQUIRIES_FILE, 'utf8');
        const inquiries = JSON.parse(data);
        const inquiry = inquiries.find(i => i.id == req.params.id);

        if (!inquiry) {
            return res.status(404).json({ ok: false, msg: 'Inquiry not found' });
        }

        if (status) inquiry.status = status;

        fs.writeFileSync(INQUIRIES_FILE, JSON.stringify(inquiries, null, 2));

        res.json({ ok: true, msg: 'Inquiry updated', inquiry });
    } catch (err) {
        res.status(500).json({ ok: false, msg: 'Error updating inquiry' });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ ok: true, msg: 'Server is running' });
});

app.listen(PORT, () => {
    console.log(`✓ Server running on http://localhost:${PORT}`);
    console.log(`✓ Inquiries stored in: ${INQUIRIES_FILE}`);
});
