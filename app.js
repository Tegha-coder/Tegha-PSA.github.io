const router = {
    current: 'home',
    pages: ['home', 'inventory', 'about', 'contact'],
    init() {
        window.addEventListener('popstate', e => e.state && this.show(e.state.page, false));
        const p = new URLSearchParams(window.location.search).get('page');
        if (p && this.pages.includes(p)) this.show(p, false);
    },
    show(name, hist = true) {
        document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
        const el = document.getElementById(`page-${name}`);
        if (el) {
            el.classList.remove('hidden');
            this.current = name;
            if (hist) window.history.pushState({page: name}, '', `?page=${name}`);
            window.scrollTo(0, 0);
            this.load(name);
        }
    },
    load(name) {
        if (name === 'home') {
            const f = document.getElementById('featuredVehicles');
            if (f && app.inventory) {
                f.innerHTML = app.inventory.getAll().slice(0, 6).map(v => createCard(v)).join('');
                attachListeners();
            }
            document.getElementById('totalVehicles').textContent = app.inventory.getAll().length;
        } else if (name === 'inventory') {
            displayVehicles();
        }
    }
};

function navigateTo(page) { router.show(page, true); return false; }

const app = {
    inventory: new InventoryManager(),
    session: new SessionManager(),
    filters: { make: '', type: '', maxPrice: 100000, year: '', search: '' }
};

function initApp() {
    vehicleData.forEach(v => app.inventory.add(v));
    setupListeners();
    router.load('home');
    console.log('✓ App ready');
}

function setupListeners() {
    document.getElementById('loginBtn').onclick = showAuth;
    document.getElementById('searchInput').oninput = e => { app.filters.search = e.target.value; displayVehicles(); };
    document.getElementById('makeFilter').onchange = e => { app.filters.make = e.target.value; displayVehicles(); };
    document.getElementById('typeFilter').onchange = e => { app.filters.type = e.target.value; displayVehicles(); };
    document.getElementById('priceFilter').oninput = e => {
        app.filters.maxPrice = parseInt(e.target.value);
        document.getElementById('priceDisplay').textContent = 'Max: ₦' + new Intl.NumberFormat('en-NG').format(app.filters.maxPrice);
        displayVehicles();
    };
    document.getElementById('contactForm').onsubmit = e => { e.preventDefault(); saveContact(); };
    document.getElementById('logoutBtn').onclick = () => { app.session.logout(); updateUI(); };
    document.querySelectorAll('.close-btn').forEach(btn => btn.onclick = closeModals);
    document.querySelectorAll('.modal').forEach(m => m.onclick = e => e.target === m && closeModals());
}

function displayVehicles() {
    const c = document.getElementById('vehiclesContainer');
    const v = app.inventory.filter(app.filters);
    c.innerHTML = v.length ? v.map(x => createCard(x)).join('') : '<p class="loading">No vehicles found</p>';
    attachListeners();
}

function createCard(v) {
    const carImages = { 'Sedan': 'https://images.unsplash.com/photo-1552820728-8ac41f1ce891?w=300&h=200&fit=crop', 'SUV': 'https://images.unsplash.com/photo-1553882900-d174edf69280?w=300&h=200&fit=crop', 'Truck': 'https://images.unsplash.com/photo-1500595046891-2d9afc5a314c?w=300&h=200&fit=crop', 'Coupe': 'https://images.unsplash.com/photo-1552820728-8ac41f1ce891?w=300&h=200&fit=crop' };
    const img = carImages[v.type] || 'https://images.unsplash.com/photo-1552820728-8ac41f1ce891?w=300&h=200&fit=crop';
    return `<div class="vehicle-card"><div class="vehicle-image"><img src="${img}" alt="${v.type}"></div><div class="vehicle-info"><h4>${v.getName()}</h4><span class="vehicle-type">${v.type}</span><p>${v.getMileageStr()} | ${v.color}</p><div class="vehicle-price">${v.getPriceStr()}</div><div class="vehicle-actions"><button class="details-btn" data-id="${v.id}">Details</button><button class="inquiry-btn" data-id="${v.id}">Inquire</button></div></div></div>`;
}

function attachListeners() {
    document.querySelectorAll('.details-btn').forEach(btn => btn.onclick = e => { e.stopPropagation(); showDetails(parseInt(e.target.dataset.id)); });
    document.querySelectorAll('.inquiry-btn').forEach(btn => btn.onclick = e => { e.stopPropagation(); if (!app.session.isLoggedIn()) { alert('Login first'); return; } showInquiryModal(parseInt(e.target.dataset.id)); });
}

function showDetails(id) {
    const v = app.inventory.getById(id);
    if (!v) return;
    const carImages = { 'Sedan': 'https://images.unsplash.com/photo-1552820728-8ac41f1ce891?w=400&h=300&fit=crop', 'SUV': 'https://images.unsplash.com/photo-1553882900-d174edf69280?w=400&h=300&fit=crop', 'Truck': 'https://images.unsplash.com/photo-1500595046891-2d9afc5a314c?w=400&h=300&fit=crop', 'Coupe': 'https://images.unsplash.com/photo-1552820728-8ac41f1ce891?w=400&h=300&fit=crop' };
    const img = carImages[v.type] || 'https://images.unsplash.com/photo-1552820728-8ac41f1ce891?w=400&h=300&fit=crop';
    document.getElementById('vehicleDetailsContent').innerHTML = `<div style="text-align:center"><div style="margin:1rem"><img src="${img}" alt="${v.type}" style="width: 100%; height: 300px; object-fit: cover; border-radius: 6px;"></div><h2>${v.getName()}</h2><p>${v.type}</p><h3>${v.getPriceStr()}</h3><p>${v.getMileageStr()} | ${v.color} | ${v.transmission}</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin:2rem 0"><button class="btn-primary" onclick="alert('Purchase initiated')">Purchase</button><button class="btn-primary" onclick="alert('Test drive scheduled')">Test Drive</button></div></div>`;
    document.getElementById('vehicleModal').classList.remove('hidden');
}

function showInquiryModal(vehicleId) {
    const v = app.inventory.getById(vehicleId);
    if (!v) return;
    const u = app.session.current;
    document.getElementById('inquiryVehicleId').value = vehicleId;
    document.getElementById('inquiryVehicleName').value = v.getName();
    document.getElementById('inquiryUserName').value = u.username;
    document.getElementById('inquiryUserEmail').value = u.email;
    document.getElementById('inquiryMessage').value = '';
    document.getElementById('inquiryModal').classList.remove('hidden');
}

async function submitInquiry() {
    const vehicleId = document.getElementById('inquiryVehicleId').value;
    const vehicleName = document.getElementById('inquiryVehicleName').value;
    const userName = document.getElementById('inquiryUserName').value;
    const userEmail = document.getElementById('inquiryUserEmail').value;
    const message = document.getElementById('inquiryMessage').value;

    if (!vehicleId || !userName || !userEmail) {
        alert('Fill all required fields');
        return;
    }

    try {
        const response = await fetch('http://localhost:5000/api/inquiries', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ vehicleId: parseInt(vehicleId), vehicleName, userName, userEmail, message })
        });
        const result = await response.json();
        if (result.ok) {
            alert('Inquiry sent successfully!');
            closeModals();
        } else {
            alert('Error: ' + result.msg);
        }
    } catch (err) {
        alert('Error sending inquiry: ' + err.message);
    }
}

function showAuth() {
    document.getElementById('authModal').classList.remove('hidden');
}

function handleLogin() {
    const e = document.getElementById('loginEmail').value, p = document.getElementById('loginPassword').value;
    const r = app.session.login(e, p);
    if (r.ok) { updateUI(); closeModals(); alert(`Welcome ${r.user.username}`); router.show('home'); } else alert(r.msg);
}

function handleRegister() {
    const u = document.getElementById('regUser').value, e = document.getElementById('regEmail').value, p = document.getElementById('regPass').value;
    if (!u || !e || !p) { alert('Fill all fields'); return; }
    const r = app.session.register(u, e, p);
    if (r.ok) { app.session.login(e, p); updateUI(); closeModals(); alert(`Welcome ${u}`); router.show('home'); } else alert(r.msg);
}

function updateUI() {
    const loginBtn = document.getElementById('loginBtn'), panel = document.getElementById('userPanel'), greeting = document.getElementById('userGreeting');
    if (app.session.isLoggedIn()) {
        const u = app.session.current;
        loginBtn.style.display = 'none';
        panel.classList.remove('hidden');
        greeting.textContent = `Welcome, ${u.username}!`;
    } else {
        loginBtn.style.display = 'block';
        panel.classList.add('hidden');
    }
}


function saveContact() { const form = document.getElementById('contactForm'); const name = form.querySelector('input[type="text"]').value; const email = form.querySelector('input[type="email"]').value; const message = form.querySelector('textarea').value; if (!name || !email || !message) { alert('Fill all fields'); return; } fetch('http://localhost:5000/api/contacts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, message, timestamp: new Date().toISOString() }) }).then(res => res.json()).then(result => { if (result.ok) { alert('Message sent!'); form.reset(); } else { alert('Error: ' + result.msg); } }).catch(err => alert('Error: ' + err.message)); }

function closeModals() { document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden')); }

document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', initApp) : initApp();

