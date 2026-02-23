// Determine API base: when served by Live Server (port 5500) use mock server
const API_BASE = (location.port === '5500') ? 'http://localhost:3000' : '';

// Client-side scripts (copied from root scripts.js)
// Payment flow: user clicks 'I've Paid' to mark payment as reviewing
const paymentForm = document.getElementById('paymentForm');
if (paymentForm) {
    paymentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const paidBtn = document.getElementById('paidBtn');
        const name = document.getElementById('payName').value.trim();
        const email = document.getElementById('payEmail').value.trim();
        const msg = document.getElementById('paymentStatusMsg');
        const paymentLinkEl = document.getElementById('paymentLink');

        if (!name || !email) {
            msg.innerText = 'Please enter name and email before submitting.';
            return;
        }

        // Do NOT open the payment link here. The "Pay Now" button/link should
        // open the payment provider. This submit handler only records the
        // "I've paid" action so admins can review and approve the payment.

        if (paidBtn) paidBtn.disabled = true;
        msg.innerText = 'Submitting payment record...';

        try {
            const res = await fetch(API_BASE + '/api/payments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email })
            });

            if (res.ok) {
                msg.innerText = 'Payment submitted. Status: Reviewing.';
                startStatusPolling(email);
            } else {
                const text = await res.text().catch(()=>null);
                let parsed = null;
                try{ parsed = JSON.parse(text); }catch(e){}
                const desc = (parsed && (parsed.error || parsed.message)) || text || 'Unknown error';
                msg.innerText = `Error ${res.status}: ${desc}`;
                if (paidBtn) paidBtn.disabled = false;
            }
        } catch (error) {
            console.error('Network error submitting payment:', error);
            msg.innerText = 'Network error: could not submit payment. Please try again.';
            if (paidBtn) paidBtn.disabled = false;
        }
    });
}

// Registration: only allowed if payment approved
const regForm = document.getElementById('registrationForm');
if (regForm) {
    regForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(regForm);
        const data = Object.fromEntries(formData.entries());
        const res = await fetch(API_BASE + '/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (res.ok) {
            alert('Registration successful!');
            window.location.href = 'dashboard.html';
        } else {
            const err = await res.json();
            alert('Registration failed: ' + (err.error || 'Unknown'));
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
            // show and enable registration form
            const regForm = document.getElementById('registrationForm');
            const regName = document.getElementById('regName');
            const regEmail = document.getElementById('regEmail');
            const regPassword = document.getElementById('regPassword');
            const registerBtn = document.getElementById('registerBtn');
            if (regForm) regForm.style.display = 'block';
            if (regName) regName.disabled = false;
            if (regEmail) regEmail.disabled = false;
            if (regPassword) regPassword.disabled = false;
            if (registerBtn) registerBtn.disabled = false;
            if (regEmail) regEmail.value = document.getElementById('payEmail').value;
            if (regName) regName.value = document.getElementById('payName').value;
            const note = document.getElementById('regNote');
            if (note) note.innerText = 'Payment approved! Please create your account below.';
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
