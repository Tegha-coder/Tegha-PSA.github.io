// Determine API base: if page served from Live Server (port 5500) use mock server
const API_BASE = (location.port === '5500') ? 'http://localhost:3000' : '';

// Payment flow: user clicks 'I've Paid' to mark payment as reviewing
const paymentForm = document.getElementById('paymentForm');
if (paymentForm) {
    paymentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('payName').value;
        const email = document.getElementById('payEmail').value;
        const msg = document.getElementById('paymentStatusMsg');
        const paidBtn = document.getElementById('paidBtn');
        
        if (paidBtn) paidBtn.disabled = true;
        msg.innerText = 'Submitting payment record...';
        
        try {
            const res = await fetch(API_BASE + '/api/payments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email })
            });
            
            if (res.ok) {
                msg.innerText = 'Payment submitted. Status: Reviewing. Waiting for admin approval...';
                msg.style.color = '#16a34a';
                startStatusPolling(email);
            } else {
                const text = await res.text().catch(() => null);
                let parsed = null;
                try { parsed = JSON.parse(text); } catch (e) { }
                const desc = (parsed && (parsed.error || parsed.message)) || text || 'Unknown error';
                msg.innerText = `Error ${res.status}: ${desc}`;
                msg.style.color = '#dc2626';
                if (paidBtn) paidBtn.disabled = false;
            }
        } catch (error) {
            console.error('Network error submitting payment:', error);
            msg.innerText = 'Network error: could not submit payment. Please try again.';
            msg.style.color = '#dc2626';
            if (paidBtn) paidBtn.disabled = false;
        }
    });
}

// Registration: only allowed if payment approved
const regForm = document.getElementById('registrationForm');
if (regForm) {
    regForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('regName').value.trim();
        const email = document.getElementById('regEmail').value.trim();
        const password = document.getElementById('regPassword').value;
        const msg = document.getElementById('regStatusMsg');
        const registerBtn = document.getElementById('registerBtn');
        
        if (!name || !email || !password) {
            msg.innerText = 'Please fill all fields';
            msg.style.color = '#dc2626';
            return;
        }
        
        if (registerBtn) registerBtn.disabled = true;
        msg.innerText = 'Creating account...';
        msg.style.color = '#6b7280';
        
        try {
            const res = await fetch(API_BASE + '/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });
            
            if (res.ok) {
                const data = await res.json();
                localStorage.setItem('user_token', data.token);
                localStorage.setItem('user_email', email);
                localStorage.setItem('user_id', data.userId);
                msg.innerText = 'Registration successful! Redirecting to dashboard...';
                msg.style.color = '#16a34a';
                setTimeout(() => window.location.href = '/user-dashboard.html', 1000);
            } else {
                const text = await res.text().catch(() => null);
                let parsed = null;
                try { parsed = JSON.parse(text); } catch (e) { }
                const desc = (parsed && (parsed.error || parsed.message)) || text || 'Unknown error';
                msg.innerText = `Error ${res.status}: ${desc}`;
                msg.style.color = '#dc2626';
                if (registerBtn) registerBtn.disabled = false;
            }
        } catch (error) {
            console.error('Network error during registration:', error);
            msg.innerText = 'Network error: could not register. Please try again.';
            msg.style.color = '#dc2626';
            if (registerBtn) registerBtn.disabled = false;
        }
    });
}

let statusInterval = null;
function startStatusPolling(email){
    if (statusInterval) clearInterval(statusInterval);
    checkStatus(email); // immediate
    statusInterval = setInterval(()=>checkStatus(email), 5000);
}

async function checkStatus(email){
    if (!email) return;
    try {
        const res = await fetch(API_BASE + '/api/payments/status?email=' + encodeURIComponent(email));
        const json = await res.json();
        const status = json.paymentStatus || 'pending';
        const msgEl = document.getElementById('paymentStatusMsg');
        if (msgEl) msgEl.innerText = 'Status: ' + status.toUpperCase();
        
        if (status === 'approved') {
            // enable registration form
            const regForm = document.getElementById('registrationForm');
            const regName = document.getElementById('regName');
            const regEmail = document.getElementById('regEmail');
            const regPassword = document.getElementById('regPassword');
            const registerBtn = document.getElementById('registerBtn');
            const regNote = document.getElementById('regNote');
            
            if (regForm) regForm.style.display = 'block';
            if (regName) regName.disabled = false;
            if (regEmail) regEmail.disabled = false;
            if (regPassword) regPassword.disabled = false;
            if (registerBtn) registerBtn.disabled = false;
            if (regEmail) regEmail.value = email;
            if (regName) regName.value = document.getElementById('payName').value;
            if (regNote) regNote.innerText = 'Payment approved! Please create your account below.';
            
            if (statusInterval) clearInterval(statusInterval);
        }
    } catch (err) {
        console.error('Status check failed', err);
    }
}

// Dashboard helper: fetch progress (placeholder) — keep safe if element missing
async function fetchProgress() {
    const el = document.getElementById('progressRecord');
    if (!el) return;
    const userId = 'user_id_here';
    try {
        const response = await fetch(`/api/progress/${userId}`);
        if (response.ok) {
            const records = await response.json();
            el.innerText = JSON.stringify(records);
        } else {
            el.innerText = 'No progress data.';
        }
    } catch (e) {
        el.innerText = 'Failed to fetch progress.';
    }
}

fetchProgress();

