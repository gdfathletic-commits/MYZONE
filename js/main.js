document.addEventListener('DOMContentLoaded', () => {
  /* Mobile menu */
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (mobileMenuBtn && mobileMenu) {
    mobileMenuBtn.addEventListener('click', () => mobileMenu.classList.toggle('hidden'));
  }

  /* Scroll reveal */
  const reveals = document.querySelectorAll('.reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('on'); });
  }, { threshold: 0.12 });
  reveals.forEach(el => io.observe(el));

  /* Billing toggle on Plans */
  const monthlyBtn = document.getElementById('mz-monthly');
  const yearlyBtn  = document.getElementById('mz-yearly');
  const priceEls   = document.querySelectorAll('.price');
  function setBilling(mode){
    priceEls.forEach(el => {
      const val = mode === 'year' ? el.dataset.year : el.dataset.month;
      el.textContent = val;
    });
    if(monthlyBtn && yearlyBtn){
      if(mode === 'year'){
        yearlyBtn.classList.add('bg-red-500','text-white');
        monthlyBtn.classList.remove('bg-red-500','text-white');
        monthlyBtn.classList.add('text-white/80');
      }else{
        monthlyBtn.classList.add('bg-red-500','text-white');
        yearlyBtn.classList.remove('bg-red-500','text-white');
        yearlyBtn.classList.add('text-white/80');
      }
    }
  }
  monthlyBtn && monthlyBtn.addEventListener('click', ()=>setBilling('month'));
  yearlyBtn  && yearlyBtn.addEventListener('click', ()=>setBilling('year'));
  if(monthlyBtn) setBilling('month');

  /* Testimonials carousel */
  const track = document.getElementById('t-track');
  const dots  = track ? Array.from(document.querySelectorAll('#t-dots .dot')) : [];
  const prev  = document.getElementById('t-prev');
  const next  = document.getElementById('t-next');
  let idx = 0, total = dots.length;
  function renderCarousel(){
    if(!track) return;
    track.style.transform = 'translateX(' + (-idx * 100) + '%)';
    dots.forEach((d,i)=>d.classList.toggle('active', i===idx));
  }
  function go(i){ if(!track) return; idx = (i + total) % total; renderCarousel(); }
  prev && prev.addEventListener('click', ()=>go(idx-1));
  next && next.addEventListener('click', ()=>go(idx+1));
  dots.forEach(d=>d.addEventListener('click', ()=>go(+d.dataset.i)));
  if(track){
    let startX=0, swiping=false;
    track.addEventListener('touchstart', e=>{ startX=e.touches[0].clientX; swiping=true; }, {passive:true});
    track.addEventListener('touchmove', e=>{
      if(!swiping) return;
      const dx = e.touches[0].clientX - startX;
      if(Math.abs(dx)>50){ swiping=false; go(idx + (dx<0?1:-1)); }
    }, {passive:true});
    track.addEventListener('touchend', ()=> swiping=false);
    renderCarousel();
    /* autoplay */
    setInterval(()=> go(idx+1), 6000);
  }

  /* Contact form mock submit */
  const form = document.getElementById('contact-form-el');
  const formMsg = document.getElementById('form-message');
  form && form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const fd = new FormData(form);
    const name = fd.get('name')?.toString().trim();
    const email = fd.get('email')?.toString().trim();
    const message = fd.get('message')?.toString().trim();
    if(!name || !email || !message){
      if(formMsg){ formMsg.classList.remove('hidden'); formMsg.textContent = 'Please fill all required fields.'; }
      return;
    }
    if(formMsg){
      formMsg.classList.remove('hidden');
      formMsg.textContent = 'Thanks. Your message has been received.';
    }
    form.reset();
  });

  /* Chatbot */
  const chatLaunch = document.getElementById('chat-launch');
  const chatPanel  = document.getElementById('chat-panel');
  const chatClose  = document.getElementById('chat-close');
  const chatSend   = document.getElementById('chat-send');
  const chatInput  = document.getElementById('chat-input');
  const chatOutput = document.getElementById('chat-output');

  // Replace with your production n8n webhook
  const webhookUrl = "https://gdfsite1.app.n8n.cloud/webhook/chatbot";

  function openChat() {
    if (!chatPanel) return;
    chatPanel.classList.add('active');
    if (chatOutput && chatOutput.innerHTML.trim() === '') {
      chatOutput.innerHTML = `<p><b>MyZone:</b> Hi. Ask me about plans, how it works, or app help.</p>`;
    }
    chatInput && chatInput.focus();
  }
  function closeChat(){ chatPanel && chatPanel.classList.remove('active'); }

  chatLaunch && chatLaunch.addEventListener('click', openChat);
  chatClose  && chatClose.addEventListener('click', closeChat);

  async function sendMessage(){
    if(!chatInput || !chatOutput) return;
    const message = chatInput.value.trim();
    if(!message) return;
    chatOutput.innerHTML += `<p><b>You:</b> ${message}</p>`;
    chatInput.value = '';
    try{
      const res = await fetch(webhookUrl, {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ message })
      });
      const text = await res.text();
      let data;
      try{ data = JSON.parse(text); }catch{ throw new Error('Invalid JSON response'); }
      if(data && data.reply){
        chatOutput.innerHTML += `<p><b>MyZone:</b> ${data.reply}</p>`;
      }else{
        chatOutput.innerHTML += `<p><b>MyZone:</b> Sorry, I did not get a proper response.</p>`;
      }
      chatOutput.scrollTop = chatOutput.scrollHeight;
    }catch(err){
      chatOutput.innerHTML += `<p><b>MyZone:</b> Connection issue. (${err.message})</p>`;
      chatOutput.scrollTop = chatOutput.scrollHeight;
    }
  }
  chatSend && chatSend.addEventListener('click', sendMessage);
  chatInput && chatInput.addEventListener('keydown', (e)=>{
    if(e.key==='Enter' && !e.shiftKey){ e.preventDefault(); sendMessage(); }
  });
});
