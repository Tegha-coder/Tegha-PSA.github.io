const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: String,
    email: String,
    password: String,
    role: {
        type: String,
        enum: ['user','admin'],
        default: 'user'
    },
    progress: Array,
    paymentStatus: {
        type: String,
        enum: ['pending','reviewing','approved'],
        default: 'pending'
    },
    active: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);

