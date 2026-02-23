const http = require('http');
const fs = require('fs');
const path = require('path');

// simple .env parser (no dependency)
function loadEnv(file){
  const env = {};
  try{
    const txt = fs.readFileSync(file,'utf8');
    txt.split(/\r?\n/).forEach(line=>{
      line = line.trim(); if(!line || line.startsWith('#')) return;
      const idx = line.indexOf('='); if(idx===-1) return;
      const key = line.slice(0,idx).trim();
      let val = line.slice(idx+1).trim();
      if(val.startsWith('"') && val.endsWith('"')) val = val.slice(1,-1);
      env[key]=val;
    });
  }catch(e){}
  return env;
}

const ENV = loadEnv(path.join(__dirname,'.env'));
const PORT = parseInt(ENV.PORT,10) || 3000;
const ADMIN_EMAIL = ENV.ADMIN_EMAIL || 'admin@example.com';
const ADMIN_PASSWORD = ENV.ADMIN_PASSWORD || 'adminpass';
const MOCK_TOKEN = 'mock-admin-token';

const DATA_DIR = path.join(__dirname,'data');
if(!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
const USERS_FILE = path.join(DATA_DIR,'users.json');
const AUDITS_FILE = path.join(DATA_DIR,'audits.json');
if(!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE,'[]');
if(!fs.existsSync(AUDITS_FILE)) fs.writeFileSync(AUDITS_FILE,'[]');

function readJSON(file){ try{return JSON.parse(fs.readFileSync(file,'utf8')||'[]')}catch(e){return []} }
function writeJSON(file,data){ fs.writeFileSync(file,JSON.stringify(data,null,2)); }

// SSE clients
const sseClients = [];
function sendSSE(event, data){
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  sseClients.forEach(res=>{
    try{ res.write(payload); }catch(e){}
  });
}

function createAudit(actor, action, targetType, targetId, details){
  const audits = readJSON(AUDITS_FILE);
  const entry = { actor, action, targetType, targetId, details, createdAt: new Date().toISOString() };
  audits.unshift(entry);
  writeJSON(AUDITS_FILE,audits);
}

function parseBody(req){
  return new Promise((resolve)=>{
    let body=''; req.on('data',c=>body+=c); req.on('end',()=>{
      try{
        // log the parsed body for debugging
        console.log('[mock] parseBody', req.method, req.url, body);
        resolve(JSON.parse(body||'{}'));
      }catch(e){
        console.log('[mock] parseBody JSON error', e && e.message);
        resolve({});
      }
    });
  });
}

function setCorsHeaders(res){
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '3600');
}

const server = http.createServer(async (req,res)=>{
  const url = new URL(req.url, `http://${req.headers.host}`);
  setCorsHeaders(res);
  
  // handle OPTIONS preflight requests
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }
  
  // mock detection endpoint
  if (url.pathname === '/__mock__'){
    return resEnd(res,200,{ mock: true, adminEmail: ADMIN_EMAIL, adminPassword: ADMIN_PASSWORD, token: MOCK_TOKEN });
  }

  // API routes
  if(url.pathname.startsWith('/api/')){
    // auth helper
    const token = (req.headers.authorization && req.headers.authorization.split(' ')[1]) || url.searchParams.get('token');
    const isAdmin = token === MOCK_TOKEN;

    // POST /api/admin/login
    if(req.method==='POST' && url.pathname === '/api/admin/login'){
      const body = await parseBody(req);
      if(body.email===ADMIN_EMAIL && body.password===ADMIN_PASSWORD){
        return resEnd(res,200,{ token: MOCK_TOKEN });
      }
      return resEnd(res,401,{ error: 'Invalid credentials' });
    }

    // POST /api/payments
    if(req.method==='POST' && url.pathname === '/api/payments'){
      const body = await parseBody(req);
      if(!body.email) return resEnd(res,400,{ error:'Email required' });
      const users = readJSON(USERS_FILE);
      let user = users.find(u=>u.email===body.email);
      if(!user){
        user = { _id: String(Date.now())+Math.floor(Math.random()*1000), name: body.name||'', email: body.email, paymentStatus: 'reviewing', role: 'user', active:true, createdAt: new Date().toISOString() };
        users.unshift(user);
      } else { user.paymentStatus = 'reviewing'; }
      writeJSON(USERS_FILE,users);
      sendSSE('payment:new', user);
      createAudit('system','record_payment','User',user._id,{ email: user.email });
      return resEnd(res,200,{ message:'Payment recorded', paymentStatus:user.paymentStatus, userId:user._id });
    }

    // GET /api/payments/status
    if(req.method==='GET' && url.pathname === '/api/payments/status'){
      const email = url.searchParams.get('email'); if(!email) return resEnd(res,400,{ error:'Email required' });
      const users = readJSON(USERS_FILE); const user = users.find(u=>u.email===email);
      return resEnd(res,200,{ paymentStatus: user ? user.paymentStatus : 'pending' });
    }

    // POST /api/register (create account only if payment approved)
    if(req.method==='POST' && url.pathname === '/api/register'){
      const body = await parseBody(req);
      if(!body.email || !body.password) return resEnd(res,400,{ error:'Email and password required' });
      const users = readJSON(USERS_FILE);
      let user = users.find(u=>u.email===body.email);
      if(!user) return resEnd(res,404,{ error:'Email not found. Submit payment first.' });
      if(user.paymentStatus !== 'approved') return resEnd(res,403,{ error:'Payment not approved. Please wait for admin approval.' });
      user.password = body.password;
      user.registeredAt = new Date().toISOString();
      writeJSON(USERS_FILE,users);
      createAudit('system','user_registered','User',user._id,{ email: user.email });
      const userToken = 'user-' + user._id + '-' + Math.random().toString(36).slice(2,11);
      return resEnd(res,200,{ message:'Registration successful', token: userToken, userId: user._id, email: user.email, name: user.name });
    }

    // POST /api/user/login (user login with email/password)
    if(req.method==='POST' && url.pathname === '/api/user/login'){
      const body = await parseBody(req);
      if(!body.email || !body.password) return resEnd(res,400,{ error:'Email and password required' });
      const users = readJSON(USERS_FILE);
      const user = users.find(u=>u.email===body.email);
      if(!user) return resEnd(res,401,{ error:'Invalid email or password' });
      if(user.password !== body.password) return resEnd(res,401,{ error:'Invalid email or password' });
      if(!user.registeredAt) return resEnd(res,403,{ error:'Account not yet registered' });
      const userToken = 'user-' + user._id + '-' + Math.random().toString(36).slice(2,11);
      return resEnd(res,200,{ message:'Login successful', token: userToken, userId: user._id, email: user.email, name: user.name, paymentStatus: user.paymentStatus });
    }

    // GET /api/user/profile (get current user profile)
    if(req.method==='GET' && url.pathname === '/api/user/profile'){
      const email = url.searchParams.get('email');
      if(!email) return resEnd(res,400,{ error:'Email required' });
      const users = readJSON(USERS_FILE);
      const user = users.find(u=>u.email===email);
      if(!user) return resEnd(res,404,{ error:'User not found' });
      return resEnd(res,200,{ _id: user._id, name: user.name, email: user.email, paymentStatus: user.paymentStatus, registeredAt: user.registeredAt, createdAt: user.createdAt });
    }

    // GET /api/payments (reviewing)
    if(req.method==='GET' && url.pathname === '/api/payments'){
      if(!isAdmin) return resEnd(res,401,{ error:'Unauthorized' });
      const users = readJSON(USERS_FILE).filter(u=>u.paymentStatus==='reviewing');
      return resEnd(res,200, users);
    }

    // GET /api/payments/all
    if(req.method==='GET' && url.pathname === '/api/payments/all'){
      if(!isAdmin) return resEnd(res,401,{ error:'Unauthorized' });
      const users = readJSON(USERS_FILE);
      return resEnd(res,200, users);
    }

    // PUT approve
    if(req.method==='PUT' && url.pathname.match(/^\/api\/payments\/[^\/]+\/approve$/)){
      if(!isAdmin) return resEnd(res,401,{ error:'Unauthorized' });
      const id = url.pathname.split('/')[3];
      const users = readJSON(USERS_FILE);
      const user = users.find(u=>u._id===id); if(!user) return resEnd(res,404,{ error:'User not found' });
      const prev = { paymentStatus: user.paymentStatus };
      user.paymentStatus = 'approved'; writeJSON(USERS_FILE,users);
      sendSSE('payment:approved', user);
      createAudit(ADMIN_EMAIL,'approve_payment','User',user._id,{ previous: prev, now: { paymentStatus: user.paymentStatus } });
      return resEnd(res,200,{ message:'Payment approved', paymentStatus:user.paymentStatus });
    }

    // GET /api/users (paginated)
    if(req.method==='GET' && url.pathname === '/api/users'){
      if(!isAdmin) return resEnd(res,401,{ error:'Unauthorized' });
      const page = parseInt(url.searchParams.get('page')||'1',10);
      const limit = parseInt(url.searchParams.get('limit')||'30',10);
      const role = url.searchParams.get('role');
      const paymentStatus = url.searchParams.get('paymentStatus');
      const search = url.searchParams.get('search')||'';
      let users = readJSON(USERS_FILE);
      if(role) users = users.filter(u=>u.role===role);
      if(paymentStatus) users = users.filter(u=>u.paymentStatus===paymentStatus);
      if(search) users = users.filter(u=> (u.name||'').toLowerCase().includes(search.toLowerCase()) || (u.email||'').toLowerCase().includes(search.toLowerCase()));
      const total = users.length; const start = (page-1)*limit; users = users.slice(start,start+limit);
      return resEnd(res,200,{ users, total, page, limit });
    }

    // GET /api/users/export
    if(req.method==='GET' && url.pathname === '/api/users/export'){
      if(!isAdmin) return resEnd(res,401,{ error:'Unauthorized' });
      const users = readJSON(USERS_FILE);
      const header = ['_id','name','email','role','paymentStatus','active','createdAt'];
      const lines = [header.join(',')];
      users.forEach(u=>{
        const row = [u._id, `"${(u.name||'').replace(/"/g,'""')}"`, `"${(u.email||'').replace(/"/g,'""')}"`, u.role, u.paymentStatus, u.active ? 'true' : 'false', u.createdAt];
        lines.push(row.join(','));
      });
      res.writeHead(200,{'Content-Type':'text/csv','Content-Disposition':'attachment; filename="users_export.csv"'});
      return res.end(lines.join('\n'));
    }

    // PUT /api/users/:id
    if(req.method==='PUT' && url.pathname.match(/^\/api\/users\/[^\/]+$/)){
      if(!isAdmin) return resEnd(res,401,{ error:'Unauthorized' });
      const id = url.pathname.split('/')[3]; const body = await parseBody(req);
      const users = readJSON(USERS_FILE); const user = users.find(u=>u._id===id); if(!user) return resEnd(res,404,{ error:'User not found' });
      const previous = { ...user };
      ['role','paymentStatus','active','name','email'].forEach(k=>{ if(typeof body[k] !== 'undefined') user[k]=body[k]; });
      writeJSON(USERS_FILE,users);
      if(body.paymentStatus === 'approved') sendSSE('payment:approved', user);
      if(body.paymentStatus === 'reviewing') sendSSE('payment:new', user);
      createAudit(ADMIN_EMAIL,'update_user','User',user._id,{ previous, updates: body });
      return resEnd(res,200,{ message:'User updated', user });
    }

    // DELETE /api/users/:id
    if(req.method==='DELETE' && url.pathname.match(/^\/api\/users\/[^\/]+$/)){
      if(!isAdmin) return resEnd(res,401,{ error:'Unauthorized' });
      const id = url.pathname.split('/')[3]; let users = readJSON(USERS_FILE); const idx = users.findIndex(u=>u._id===id); if(idx===-1) return resEnd(res,404,{ error:'User not found' });
      const [user] = users.splice(idx,1); writeJSON(USERS_FILE,users); sendSSE('user:deleted',{ _id: id }); createAudit(ADMIN_EMAIL,'delete_user','User',id,{ deletedEmail: user.email });
      return resEnd(res,200,{ message:'User deleted' });
    }

    // GET /api/audits
    if(req.method==='GET' && url.pathname === '/api/audits'){
      if(!isAdmin) return resEnd(res,401,{ error:'Unauthorized' });
      const page = parseInt(url.searchParams.get('page')||'1',10); const limit = parseInt(url.searchParams.get('limit')||'50',10);
      const audits = readJSON(AUDITS_FILE); const total = audits.length; const start=(page-1)*limit; const slice = audits.slice(start,start+limit);
      return resEnd(res,200,{ audits: slice, total, page, limit });
    }

    // SSE endpoint
    if(req.method==='GET' && url.pathname === '/api/payments/stream'){
      if(!isAdmin) return resEnd(res,401,{ error:'Unauthorized' });
      res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive'});
      res.write('\n'); sseClients.push(res);
      req.on('close',()=>{ const i = sseClients.indexOf(res); if(i!==-1) sseClients.splice(i,1); });
      return; // keep connection open
    }

    return resEnd(res,404,{ error:'API route not found' });
  }

  // Static files (serve project files)
  let filePath = url.pathname === '/' ? '/index.html' : url.pathname;
  filePath = path.join(__dirname, filePath);
  if(!filePath.startsWith(__dirname)) return resEnd(res,403,{ error:'Forbidden' });
  if(fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()){
    const idx = path.join(filePath, 'index.html');
    if(fs.existsSync(idx) && fs.statSync(idx).isFile()){
      filePath = idx;
    }
  }

  if(fs.existsSync(filePath) && fs.statSync(filePath).isFile()){
    const ext = path.extname(filePath).toLowerCase();
    const map = { '.html':'text/html', '.css':'text/css', '.js':'application/javascript', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.json':'application/json' };
    res.writeHead(200,{'Content-Type': map[ext]||'application/octet-stream'});
    return fs.createReadStream(filePath).pipe(res);
  }
  return resEnd(res,404,{ error:'Not found' });
});

function resEnd(res,status,obj){ res.writeHead(status,{'Content-Type':'application/json'}); res.end(JSON.stringify(obj)); }
function resText(res,status,text){ res.writeHead(status,{'Content-Type':'text/plain'}); res.end(text); }

server.listen(PORT, ()=>{
  console.log(`Mock server running at http://localhost:${PORT}`);
  console.log('Admin login:', ADMIN_EMAIL, ' / password from .env');
});
