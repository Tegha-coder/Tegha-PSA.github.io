require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./User');

async function run(){
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/recruitment';
  await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
  const email = process.env.ADMIN_EMAIL || 'admin@example.com';
  const pass = process.env.ADMIN_PASSWORD || 'adminpass';
  const hash = await bcrypt.hash(pass, 10);
  const user = await User.findOneAndUpdate({ email }, { name: 'Admin', email, password: hash, role: 'admin', paymentStatus: 'approved' }, { upsert: true, new: true });
  console.log('Admin created:', user.email);
  process.exit(0);
}
run().catch(e=>{ console.error(e); process.exit(1); });
