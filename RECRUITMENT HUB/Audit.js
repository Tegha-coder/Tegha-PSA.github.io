const mongoose = require('mongoose');

const auditSchema = new mongoose.Schema({
  actor: { type: String }, // admin email or id
  action: { type: String },
  targetType: { type: String },
  targetId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  details: { type: mongoose.Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Audit', auditSchema);
