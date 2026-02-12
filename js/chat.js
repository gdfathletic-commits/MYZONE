/* Myzone Caribbean Chat Widget | Version 2.0 (Fixed) */
(function () {
  // CONFIGURATION
  const WEBHOOK_URL = 'https://n8n.srv1152156.hstgr.cloud/webhook/gdfchat'; 
  const CONTAINER_ID = 'gdf-chat-container';
  
  // STATE
  let greeted = false;
  
  // Session Logic
  if (!sessionStorage.getItem('mzChatSession')) {
    sessionStorage.setItem('mzChatSession', 'user-' + Date.now());
  }
  const userId = sessionStorage.getItem('mzChatSession');

  // --- 1. The Builder ---
  function injectHTML() {
    const host = document.getElementById(CONTAINER_ID);
    
    // Safety Check: If container is missing or already built, stop.
    if (!host) {
      console.warn('Myzone Chat: Container #gdf-chat-container not found.');
      return false;
    }
    if (host.dataset.ready === '1') return true;

    // Injecting HTML
    // Note: Added style="pointer-events: auto" to ensure clicks work!
    host.innerHTML = `
      <div class="mz-chat-launcher" id="mzChatOpen" aria-label="Open Support" style="pointer-events: auto;">
        <span class="mz-chat-ping"></span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
      </div>

      <div class="mz-chat-wrap" id="mzChatWrap" style="pointer-events: auto;">
        <div class="mz-chat-window">
          
          <div class="mz-chat-header">
            <div class="mz-brand">
              <img src="assets/logo.png" alt="Myzone Logo">
              <div class="mz-status-dot"></div>
              <span style="font-size: 0.65rem; font-weight: 700; color: #999; text-transform: uppercase; letter-spacing: 0.05em;">Support</span>
            </div>
            <button id="mzChatClose" class="mz-close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <div class="mz-chat-body" id="mzChatBody"></div>

          <div class="mz-chat-input">
            <input id="mzChatInput" type="text" placeholder="Type your question..." />
            <button id="mzChatSend" class="mz-send">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </div>

        </div>
      </div>
    `;

    host.dataset.ready = '1';
    console.log('Myzone Chat: Interface Injected');
    return true;
  }

  // --- 2. The Logic ---
  function appendMessage(body, role, text) {
    const msg = document.createElement('div');
    msg.className = `mz-msg ${role}`;
    
    const bubble = document.createElement('div');
    bubble.className = 'mz-bubble';
    
    // Parse links and newlines safely
    bubble.innerHTML = String(text || '')
      .replace(/(?:\r\n|\r|\n)/g, '<br>')
      .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" style="text-decoration: underline; color: inherit;">$1</a>');

    msg.appendChild(bubble);
    body.appendChild(msg);
    body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' });
  }

  async function postMessage(message) {
    // Timeout Controller (15s limit)
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);

    try {
      const res = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, userId }),
        signal: controller.signal
      });
      clearTimeout(timer);
      
      const text = await res.text();
      try {
        const data = JSON.parse(text);
        return data.reply || data.message || "Message received.";
      } catch {
        return text; 
      }
    } catch (err) {
      console.error('Chat Error:', err);
      return "Connection issues. Please check your internet.";
    }
  }

  function bindBehavior() {
    // Selectors
    const openBtn = document.getElementById('mzChatOpen');
    const closeBtn = document.getElementById('mzChatClose');
    const wrap = document.getElementById('mzChatWrap');
    const body = document.getElementById('mzChatBody');
    const input = document.getElementById('mzChatInput');
    const sendBtn = document.getElementById('mzChatSend');

    if (!openBtn || !wrap) {
      console.error('Myzone Chat: Critical elements missing. Check HTML injection.');
      return;
    }

    // Handlers
    function toggleChat(isOpen) {
      if (isOpen) {
        wrap.classList.add('open');
        input.focus();
        if (!greeted) {
          greeted = true;
          // Initial greeting
          appendMessage(body, 'bot', "Welcome to Myzone Caribbean. <br>How can I help you today?");
        }
      } else {
        wrap.classList.remove('open');
      }
    }

    async function handleSend() {
      const txt = input.value.trim();
      if (!txt) return;

      // 1. User Message
      appendMessage(body, 'user', txt);
      input.value = '';

      // 2. Typing Indicator
      const typing = document.createElement('div');
      typing.className = 'mz-msg bot';
      typing.innerHTML = `<div class="mz-typing"><span></span><span></span><span></span></div>`;
      body.appendChild(typing);
      body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' });

      // 3. API Call
      const reply = await postMessage(txt);

      // 4. Response
      typing.remove();
      appendMessage(body, 'bot', reply);
    }

    // Events
    openBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // Stop event from bubbling to background
      toggleChat(true);
    });
    
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleChat(false);
    });

    sendBtn.addEventListener('click', handleSend);
    
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSend();
    });
    
    console.log('Myzone Chat: Behavior Bound');
  }

  // --- 3. The Initialization (Robust) ---
  function init() {
    const success = injectHTML();
    if (success) bindBehavior();
  }

  // Handle all loading states (Fixes the "click not working" if script loads late)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init(); // Run immediately if DOM is already ready
  }

})();