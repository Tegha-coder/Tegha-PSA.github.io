// UI micro-interactions: typing headline, scroll reveal, AI assistant modal
document.addEventListener('DOMContentLoaded', ()=>{
    // Typing effect for headline
    const el = document.getElementById('typed');
    if (el) {
        const text = el.textContent.trim();
        el.textContent = '';
        let i = 0;
        const t = setInterval(()=>{
            el.textContent += text[i++]||'';
            if (i >= text.length) clearInterval(t);
        }, 20);
    }

    // Scroll reveal
    const obs = new IntersectionObserver((entries)=>{
        entries.forEach(ent=>{
            if(ent.isIntersecting) ent.target.classList.add('in-view');
        });
    }, {threshold: 0.12});
    document.querySelectorAll('.reveal').forEach(n=>obs.observe(n));

    // AI assistant panel
    const fab = document.createElement('div');
    fab.className = 'ai-fab';
    fab.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2C6.477 2 2 6.477 2 12c0 3.866 2.238 7.217 5.5 8.82V22l3.1-1.64" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 2c5.523 0 10 4.477 10 10 0 3.866-2.238 7.217-5.5 8.82V22l-3.1-1.64" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    document.body.appendChild(fab);

    const panel = document.createElement('div');
    panel.className = 'ai-panel';
    panel.innerHTML = `<header>Assistant</header><div class="messages"><div class="muted">Hi — ask me about scripts, qualifying questions, or how payment works.</div></div><div class="compose"><input placeholder="Ask a question"><button class="btn">Send</button></div>`;
    document.body.appendChild(panel);

    fab.addEventListener('click', ()=>{
        panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
    });

    panel.querySelector('button')?.addEventListener('click', ()=>{
        const input = panel.querySelector('input');
        const messages = panel.querySelector('.messages');
        if (!input || !input.value.trim()) return;
        const user = document.createElement('div'); user.style.margin='8px 0'; user.innerHTML = `<strong>You:</strong> ${input.value}`;
        messages.appendChild(user);
        input.value = '';
        const bot = document.createElement('div'); bot.style.margin='8px 0'; bot.className='muted'; bot.innerText = 'Thinking...'; messages.appendChild(bot);
        messages.scrollTop = messages.scrollHeight;
        setTimeout(()=>{ bot.innerText = 'Here is a quick tip: Ask open questions, confirm availability, then secure the appointment.'; messages.scrollTop = messages.scrollHeight; }, 900);
    });

    // Open assistant from page button
    document.getElementById('openAi')?.addEventListener('click', ()=>{ fab.click(); });
});
