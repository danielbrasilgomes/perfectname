// Config-driven guided chat. One engine, six tools (5 name generators + logo).
// Each tool declares its own question steps; the engine walks the user
// through them as chat bubbles, then calls the backend and renders results.

(function () {
  'use strict';

  // ────────────────────────────────────────────────────────────────
  // TOOL CONFIG — add/edit a tool by editing this object only.
  // step.type: 'pills' | 'text' | 'toggles'
  // step.optional: if true, a "Skip" button is shown
  // ────────────────────────────────────────────────────────────────
  var TOOLS = {
    logo: {
      label: 'Logo Generator',
      icon: '🎨',
      featured: true,
      wide: true,
      requiresAuth: true,
      tagline: 'AI logo in seconds — our flagship tool',
      intro: "Let's design your logo. What's your brand or business name, and what does it do?",
      steps: [
        { key: 'desc', type: 'text', question: "What's your brand name and what does it do?", placeholder: 'e.g. "Solara" — a solar panel installation company', required: true },
        { key: 'industry', type: 'pills', question: 'What industry is it in?', optional: true, options: [
          'Technology','E-commerce / Retail','Health & Wellness','Food & Beverage','Finance & Consulting',
          'Beauty & Fashion','Education','Real Estate','Marketing & Agency','Creative & Design','Travel & Hospitality','Other'
        ]},
        { key: 'style', type: 'pills', question: 'What visual style do you want?', options: [
          { l: 'Any', v: 'any' }, { l: 'Flat vector', v: 'flat' },
          { l: 'Black & White', v: 'bw' },
          { l: 'Colorful', v: 'colorful' },
          { l: '3D / Metallic', v: 'metallic' }
        ]},
        { key: 'tone', type: 'pills', question: 'What brand tone?', options: [
          { l: 'Professional', v: 'professional' }, { l: 'Playful', v: 'playful' }, { l: 'Bold', v: 'bold & edgy' },
          { l: 'Minimal', v: 'minimal & elegant' }, { l: 'Trustworthy', v: 'trustworthy' },
          { l: 'Innovative', v: 'innovative' }, { l: 'Warm', v: 'warm & friendly' }
        ]},
        { key: 'colors', type: 'text', optional: true, question: 'Any specific colors you want in the palette?', placeholder: 'e.g. "navy blue and gold" or "shades of green" — up to 2-3 colors works best, leave blank and we\'ll choose' },
        { key: 'slogan', type: 'text', question: 'Any slogan or tagline to include? (optional)', optional: true, placeholder: 'e.g. "Power the future"' },
        { key: 'details', type: 'text', long: true, optional: true, question: 'Anything else we should know? (colors you love or hate, brands you admire, symbols that matter to you…)', placeholder: 'Optional — the more you tell us, the more on-target the result' }
      ],
      // Logo generation is handled separately (background job + polling +
      // watermarked preview + paid unlock) — see LogoFlow below.
      isLogo: true
    },
    business: {
      label: 'Business Name Generator',
      icon: '🏢',
      tagline: 'Brandable names for your company',
      intro: "Let's find the perfect name for your business. What does your business do?",
      steps: [
        { key: 'desc', type: 'text', question: 'What does your business do?', placeholder: 'e.g. handmade candles sold online, a legal consulting firm…', required: true },
        { key: 'industry', type: 'pills', question: 'Which industry fits best?', optional: true, options: [
          'Technology','E-commerce / Retail','Health & Wellness','Food & Beverage','Finance & Consulting',
          'Beauty & Fashion','Education','Real Estate','Marketing & Agency','Creative & Design','Travel & Hospitality','Other'
        ]},
        { key: 'style', type: 'pills', question: 'What name style do you like?', options: [
          { l: 'Mixed styles', v: 'mixed' }, { l: 'Single word', v: 'single word' },
          { l: 'Two words combined', v: 'two words combined' }, { l: 'Invented word', v: 'invented word' },
          { l: '.com-friendly suffix', v: '.com-friendly suffix' }
        ]},
        { key: 'tone', type: 'pills', question: 'What brand tone are you going for?', options: [
          { l: 'Professional', v: 'professional' }, { l: 'Playful', v: 'playful' }, { l: 'Bold', v: 'bold & edgy' },
          { l: 'Minimal', v: 'minimal & elegant' }, { l: 'Trustworthy', v: 'trustworthy' },
          { l: 'Innovative', v: 'innovative' }, { l: 'Warm', v: 'warm & friendly' }
        ]}
      ],
      // Prompt is built on the server (functions/_lib/naming.js).
      run: function (a, lang) {
        return callNames(this.id, a, lang).then(function (names) { return { kind: 'names', names: names }; });
      }
    },

    baby: {
      label: 'Baby Name Generator',
      icon: '👶',
      tagline: 'Trending, meaningful names',
      intro: "Let's find a beautiful name. Who's it for?",
      steps: [
        { key: 'gender', type: 'pills', question: "Who's this name for?", options: [
          { l: 'Any / Surprise me', v: 'any' }, { l: 'Girl', v: 'girl' }, { l: 'Boy', v: 'boy' }, { l: 'Unisex', v: 'unisex' }
        ]},
        { key: 'origin', type: 'pills', question: 'Any preferred origin?', optional: true, options: [
          'Brazilian / Portuguese','Spanish / Latin American','Indigenous Brazilian (Tupi-Guarani)','African-Brazilian',
          'English','Latin','Greek','Hebrew','French','Italian','Scandinavian','Celtic / Irish','Slavic','German',
          'Arabic','Japanese','Sanskrit / Indian','African','Persian'
        ]},
        { key: 'length', type: 'pills', question: 'Preferred name length?', options: [
          { l: 'Any length', v: 'any' }, { l: 'Short (1–4 letters)', v: 'short' },
          { l: 'Medium (5–7 letters)', v: 'medium' }, { l: 'Long (8+ letters)', v: 'long' }
        ]},
        { key: 'vibe', type: 'pills', question: 'What vibe are you feeling?', options: [
          { l: 'Classic', v: 'classic & timeless' }, { l: 'Modern', v: 'modern & trendy' }, { l: 'Nature', v: 'nature-inspired' },
          { l: 'Royal', v: 'royal & elegant' }, { l: 'Short & Strong', v: 'short & strong' },
          { l: 'Mythological', v: 'mythological' }, { l: 'Unique & Rare', v: 'unique & rare' }
        ]},
        { key: 'letter', type: 'text', question: 'Should it start with a specific letter? (optional)', optional: true, placeholder: 'e.g. A, M, S…', maxlength: 1 }
      ],
      // Prompt is built on the server (functions/_lib/naming.js).
      run: function (a, lang) {
        return callNames(this.id, a, lang).then(function (names) { return { kind: 'baby-names', names: names }; });
      }
    },

    project: {
      label: 'Project Name Generator',
      icon: '🚀',
      tagline: 'Apps, startups, campaigns, teams',
      intro: "What are you building? Describe your project.",
      steps: [
        { key: 'desc', type: 'text', question: 'Describe your project', placeholder: 'e.g. a mobile app to track daily habits, an internal HR tool…', required: true },
        { key: 'type', type: 'pills', question: 'What type of project is it?', optional: true, options: [
          'Mobile app','Web app / SaaS','Internal tool','Marketing campaign','Open source project','Game',
          'Research project','Event / Conference','Product launch','Other'
        ]},
        { key: 'style', type: 'pills', question: 'What name style?', options: [
          { l: 'Mixed', v: 'mixed' }, { l: 'Single punchy word', v: 'single punchy word' },
          { l: 'Two words combined', v: 'two words combined' }, { l: 'Acronym', v: 'acronym' },
          { l: 'Metaphorical / Abstract', v: 'metaphorical / abstract' }, { l: 'Codename style', v: 'codename style' }
        ]},
        { key: 'tone', type: 'pills', question: 'What tone?', options: [
          { l: 'Professional', v: 'professional' }, { l: 'Bold', v: 'bold & energetic' }, { l: 'Technical', v: 'technical & precise' },
          { l: 'Creative', v: 'creative & quirky' }, { l: 'Minimal', v: 'minimal & clean' }, { l: 'Inspiring', v: 'inspiring & motivational' }
        ]}
      ],
      // Prompt is built on the server (functions/_lib/naming.js).
      run: function (a, lang) {
        return callNames(this.id, a, lang).then(function (names) { return { kind: 'names', names: names }; });
      }
    },

    username: {
      label: 'Username Generator',
      icon: '@',
      tagline: 'Instagram, TikTok, X, gaming…',
      intro: "Let's build you a username. What are you about? (optional — you can skip)",
      steps: [
        { key: 'desc', type: 'text', question: 'What are you about? (optional)', optional: true, placeholder: 'e.g. fitness, photography, gaming, cooking, music producer…' },
        { key: 'uname', type: 'text', question: 'Your name or nickname to include? (optional)', optional: true, placeholder: 'e.g. Alex, Sam, Mike…' },
        { key: 'platform', type: 'pills', question: 'Which platform is this for?', options: [
          { l: 'Any / Universal', v: 'any platform' }, { l: 'Instagram', v: 'Instagram' }, { l: 'TikTok', v: 'TikTok' },
          { l: 'X (Twitter)', v: 'X (Twitter)' }, { l: 'YouTube', v: 'YouTube' }, { l: 'Twitch / Gaming', v: 'Twitch / gaming' },
          { l: 'LinkedIn', v: 'LinkedIn' }, { l: 'Reddit', v: 'Reddit' }
        ]},
        { key: 'style', type: 'pills', question: 'Any style preference?', options: [
          { l: 'Mixed', v: 'mixed' }, { l: 'Short & Punchy', v: 'short & punchy (under 12 chars)' }, { l: 'With numbers', v: 'with numbers' },
          { l: 'With underscores', v: 'with underscores' }, { l: 'All lowercase', v: 'all lowercase' }, { l: 'Creative / Invented', v: 'creative / invented word' }
        ]},
        { key: 'vibe', type: 'pills', question: 'What vibe?', options: [
          { l: 'Cool', v: 'cool & modern' }, { l: 'Funny', v: 'funny & playful' }, { l: 'Professional', v: 'professional' },
          { l: 'Mysterious', v: 'mysterious & edgy' }, { l: 'Cute', v: 'cute & friendly' }, { l: 'Powerful', v: 'powerful & bold' }, { l: 'Minimalist', v: 'minimalist' }
        ]}
      ],
      // Prompt is built on the server (functions/_lib/naming.js).
      run: function (a, lang) {
        return callNames(this.id, a, lang).then(function (names) { return { kind: 'names', names: names }; });
      }
    },

    password: {
      label: 'Password Generator',
      icon: '🔐',
      tagline: '100% local — nothing sent anywhere',
      intro: "Let's generate a strong password. How long should it be?",
      steps: [
        { key: 'length', type: 'pills', question: 'How long should the password be?', options: [
          { l: '12 characters', v: '12' }, { l: '16 characters', v: '16' }, { l: '20 characters', v: '20' },
          { l: '24 characters', v: '24' }, { l: '32 characters', v: '32' }
        ]},
        { key: 'types', type: 'toggles', question: 'Which character types should it include?', options: [
          { l: 'Uppercase (A–Z)', v: 'upper', on: true }, { l: 'Lowercase (a–z)', v: 'lower', on: true },
          { l: 'Numbers (0–9)', v: 'numbers', on: true }, { l: 'Symbols (!@#$…)', v: 'symbols', on: false }
        ]}
      ],
      // 100% client-side — Web Crypto, nothing ever reaches the server.
      run: function (a) {
        var len = Math.max(8, Math.min(64, parseInt(a.length, 10) || 16));
        var types = a.types || ['upper', 'lower', 'numbers'];
        var charset = '';
        if (types.indexOf('upper') > -1) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (types.indexOf('lower') > -1) charset += 'abcdefghijklmnopqrstuvwxyz';
        if (types.indexOf('numbers') > -1) charset += '0123456789';
        if (types.indexOf('symbols') > -1) charset += '!@#$%^&*()_+-=[]{}|;:,.<>?';
        if (!charset) charset = 'abcdefghijklmnopqrstuvwxyz';
        var arr = new Uint32Array(len);
        crypto.getRandomValues(arr);
        var pw = '';
        for (var i = 0; i < len; i++) pw += charset[arr[i] % charset.length];
        return Promise.resolve({ kind: 'password', password: pw });
      }
    },

    // Shown as "Soon…" until the avatar engine ships; selecting it only shows a note.
    avatar: {
      label: 'Avatar Generator',
      icon: '🧑‍🎨',
      tagline: 'AI profile pictures for socials and brands',
      wide: true,
      soon: true,
      steps: []
    }
  };

  Object.keys(TOOLS).forEach(function (id) { TOOLS[id].id = id; });
  window.PN_TOOLS = TOOLS;
})();

// ────────────────────────────────────────────────────────────────
// CHAT ENGINE — drives the DOM built by index.html using TOOL config
// above. Auth-gated: nothing is generated until the user is signed in.
// ────────────────────────────────────────────────────────────────
(function () {
  'use strict';

  var TOOLS = window.PN_TOOLS;
  var I18N = window.PN_I18N || { lang: 'en', t: function (s, v) { return s.replace(/\{(\w+)\}/g, function (m, k) { return v && k in v ? v[k] : m; }); } };
  var LANG = I18N.lang;
  var tr = I18N.t;

  // Tool texts are written in English above; show them in the visitor's
  // language. Option VALUES stay in English because the server validates them.
  Object.keys(TOOLS).forEach(function (id) {
    var tool = TOOLS[id];
    tool.label = tr(tool.label);
    if (tool.tagline) tool.tagline = tr(tool.tagline);
    if (tool.intro) tool.intro = tr(tool.intro);
    (tool.steps || []).forEach(function (step) {
      step.question = tr(step.question);
      if (step.placeholder) step.placeholder = tr(step.placeholder);
      if (step.options) {
        step.options = step.options.map(function (opt) {
          if (typeof opt === 'string') return { l: tr(opt), v: opt };
          return Object.assign({}, opt, { l: tr(opt.l) });
        });
      }
    });
  });

  var sb = null;
  var currentUser = null;
  var cfgCache = null;

  var state = {
    toolId: null,
    stepIndex: -1,
    answers: {},
    messages: [],      // {role:'assistant'|'user', html}
    pendingAction: null, // fn to run once authenticated
    // attempts: generation attempts made so far this conversation (display
    // only). freeRemaining: free generations left on the ACCOUNT (lifetime
    // total, from the server — see functions/start-logo.js and _lib/pricing.js
    // LOGO_LIFETIME_FREE_GENERATIONS), not per-conversation.
    logo: { jobId: null, previewToken: null, unlocked: false, attempts: 0, freeRemaining: null, lastAnswers: null },
    // Once a name tool's first batch is shown, the composer stays live for
    // free-text follow-ups ("more like this", "shorter", …) instead of the
    // conversation just ending — see NameChat below.
    chatMode: false,
    chatAnswers: null,
    chatAvoid: [],
    // Shows once per conversation, right after the first result batch, to
    // an anonymous visitor — see maybeShowSignupInvite(). Resets on new
    // chat / new tool so a fresh conversation can show it again.
    signupInviteShown: false
  };

  // ── Supabase init (mirrors logo-generator/index.html pattern) ──
  function initSupabase() {
    if (sb) return Promise.resolve(sb);
    return fetch('/api/get-config').then(function (r) { return r.json(); })
      .then(function (cfg) {
        cfgCache = cfg;
        sb = supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
        return sb.auth.getSession();
      })
      .then(function (s) {
        currentUser = (s.data && s.data.session) ? s.data.session.user : null;
        sb.auth.onAuthStateChange(function (_evt, session) {
          var wasAnon = !currentUser;
          currentUser = session ? session.user : null;
          updateAuthUI();
          if (currentUser && wasAnon) {
            closeAuth();
            refreshTokenCount();
            loadHistory();
            if (state.pendingAction) { var fn = state.pendingAction; state.pendingAction = null; fn(); }
          }
        });
        updateAuthUI();
        if (currentUser) { refreshTokenCount(); loadHistory(); }
        return sb;
      })
      .catch(function (e) { console.error('Supabase init failed', e); });
  }

  // POST with the user's Supabase access token. The server reads the user id
  // from this verified token; the browser never sends a userId.
  function authFetch(url, body, signal) {
    return sb.auth.getSession().then(function (s) {
      var token = s.data && s.data.session ? s.data.session.access_token : null;
      var headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = 'Bearer ' + token;
      return fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body || {}), signal: signal });
    });
  }

  function requireAuth(action) {
    if (currentUser) { action(); return; }
    state.pendingAction = action;
    openAuth();
  }

  // Google gives us a real name; magic-link users only have an email —
  // fall back to a capitalized version of the local part.
  function getDisplayName(user) {
    if (!user) return '';
    var meta = user.user_metadata || {};
    var name = meta.full_name || meta.name || (user.email || '').split('@')[0];
    return name.charAt(0).toUpperCase() + name.slice(1);
  }
  window.PN_getDisplayName = getDisplayName;

  function updateAuthUI() {
    var loginBtn = document.getElementById('nav-login-btn');
    var logoutBtn = document.getElementById('logout-btn');
    var tokenBar = document.getElementById('token-bar');
    var historyEmpty = document.getElementById('history-empty');
    if (currentUser) {
      var name = getDisplayName(currentUser);
      if (loginBtn) { loginBtn.textContent = name; loginBtn.classList.add('signed-in'); loginBtn.onclick = function () { location.href = 'logo-generator/dashboard/index.html'; }; }
      if (logoutBtn) logoutBtn.style.display = 'inline-flex';
      if (tokenBar) tokenBar.style.display = logoOn() ? 'flex' : 'none';
      if (historyEmpty) historyEmpty.style.display = 'none';
    } else {
      if (loginBtn) { loginBtn.textContent = tr('Login'); loginBtn.classList.remove('signed-in'); loginBtn.onclick = function () { openAuth(); return false; }; }
      if (logoutBtn) logoutBtn.style.display = 'none';
      if (tokenBar) tokenBar.style.display = 'none';
      if (historyEmpty) historyEmpty.style.display = 'block';
    }
  }

  function refreshTokenCount() {
    if (!currentUser || !sb) return;
    sb.from('profiles').select('tokens_balance').eq('id', currentUser.id).single()
      .then(function (r) {
        var el = document.getElementById('token-count');
        if (el) el.textContent = (r.data && r.data.tokens_balance) || 0;
      });
  }

  // ── Auth modal ──
  window.openAuth = function () {
    var m = document.getElementById('pn-auth-modal');
    if (m) m.style.display = 'flex';
    initSupabase();
  };
  window.closeAuth = function () {
    var m = document.getElementById('pn-auth-modal');
    if (m) m.style.display = 'none';
  };
  window.pnGoogle = function () {
    initSupabase().then(function () {
      sessionStorage.setItem('pn_chat_state', JSON.stringify({ toolId: state.toolId, answers: state.answers, stepIndex: state.stepIndex }));
      sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/', queryParams: { prompt: 'select_account' } } });
    });
  };
  window.pnEmail = function () {
    initSupabase().then(function () {
      var e = document.getElementById('auth-email').value.trim();
      if (!e) return;
      sb.auth.signInWithOtp({ email: e, options: { emailRedirectTo: location.origin + '/' } }).then(function (r) {
        var el = document.getElementById('auth-msg');
        el.style.display = 'block';
        el.style.background = r.error ? '#FEE2E2' : '#DCFCE7';
        el.style.color = r.error ? '#DC2626' : '#16A34A';
        el.textContent = r.error ? (tr('Error: ') + r.error.message) : tr('Check your inbox for the magic link ✓');
      });
    });
  };
  window.pnLogout = function () {
    if (sb) sb.auth.signOut();
    location.reload();
  };

  // ── Thread rendering ──
  function thread() { return document.getElementById('chat-thread'); }

  function scrollToEnd() {
    var s = document.getElementById('chat-scroll');
    if (s) s.scrollTop = s.scrollHeight;
  }

  function addBubble(role, node) {
    var wrap = document.createElement('div');
    wrap.className = 'msg ' + role;
    var bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    if (typeof node === 'string') bubble.innerHTML = node; else bubble.appendChild(node);
    wrap.appendChild(bubble);
    thread().appendChild(wrap);
    scrollToEnd();
    return bubble;
  }

  function addUserText(text) {
    thread().classList.remove('centered');
    var d = document.createElement('div');
    d.textContent = text;
    addBubble('user', d);
    state.messages.push({ role: 'user', text: text });
  }

  // The bottom composer is only shown when free typing is useful: before a
  // tool is picked and in follow-up chat mode. Guided steps render their own
  // inputs inside the chat bubble. The footer links stay visible either way.
  function updateComposerVisibility() {
    var wrap = document.getElementById('composer-wrap');
    if (!wrap) return;
    var useful = !state.toolId || state.chatMode;
    wrap.style.display = useful ? '' : 'none';
  }

  // The logo generator can be switched off on the server (LOGO_GENERATOR_ENABLED).
  // While it is off the tool is shown as "coming soon" and nothing is charged.
  function logoOn() { return !!(cfgCache && cfgCache.logoEnabled); }

  // A tool is "soon" when it has not shipped yet (avatar) or when the logo
  // generator is switched off on the server.
  function isSoon(tool) { return !!tool.soon || (!!tool.isLogo && !logoOn()); }

  function showSoon(tool) {
    var p = document.createElement('p');
    p.className = 'soon-note';
    p.innerHTML = tr(tool.isLogo ? 'logo_soon_html' : 'avatar_soon_html');
    addBubble('assistant', p);
  }

  function applyLogoAvailability() {
    var pill = document.getElementById('token-bar');
    if (pill) pill.style.display = logoOn() ? '' : 'none';
  }

  // ── Tool picker (first assistant message) ──
  function renderWelcome() {
    thread().innerHTML = '';
    thread().classList.add('centered');
    var greeting = currentUser
      ? tr('Welcome back, {name}. What are we naming today?', { name: getDisplayName(currentUser) })
      : tr("Business names, baby names, usernames and more. Pick a tool and I'll guide you step by step.");
    var hero = document.createElement('section');
    hero.className = 'welcome';
    hero.innerHTML =
      '<span class="welcome-eyebrow">' + tr('AI naming studio') + '</span>' +
      '<h1 class="welcome-title">' + tr('Name it.') + ' <span class="grad-text">' + tr('Perfectly.') + '</span></h1>' +
      '<p class="welcome-sub"></p>' +
      '<div class="tool-grid" id="tool-grid"></div>';
    hero.querySelector('.welcome-sub').textContent = greeting;
    thread().appendChild(hero);

    var grid = document.getElementById('tool-grid');
    Object.keys(TOOLS).forEach(function (id) {
      var t = TOOLS[id];
      var card = document.createElement('button');
      card.type = 'button';
      var soon = isSoon(t);
      card.className = 'tool-card-chat' + (t.featured ? ' featured' : '') + (t.wide ? ' wide' : '') + (soon ? ' soon' : '');
      if (soon) card.setAttribute('aria-disabled', 'true');
      card.innerHTML =
        (soon ? '<span class="tool-card-badge">' + tr('Soon…') + '</span>' : (t.featured ? '<span class="tool-card-badge">' + tr('★ Flagship') + '</span>' : '')) +
        '<span class="tcc-icon">' + t.icon + '</span>' +
        '<span class="tcc-name">' + t.label + '</span>' +
        '<span class="tcc-tag">' + t.tagline + '</span>';
      card.addEventListener('click', function () { selectTool(id); });
      grid.appendChild(card);
    });
    updateComposerVisibility();
  }

  function selectTool(id) {
    var t = TOOLS[id];
    if (isSoon(t)) { showSoon(t); return; }
    function proceed() {
      state.toolId = id;
      state.stepIndex = -1;
      state.answers = {};
      state.logo = { jobId: null, previewToken: null, unlocked: false, attempts: 0, freeRemaining: null, lastAnswers: null };
      state.signupInviteShown = false;
      addUserText(t.icon + ' ' + t.label);
      var intro = document.createElement('p');
      intro.textContent = t.intro;
      addBubble('assistant', intro);
      state.messages.push({ role: 'assistant', text: t.intro });
      updateComposerVisibility();
      nextStep();
    }
    // Only the Logo Generator requires an account — the name/password
    // tools are free to use, matching the pricing model (logo is the
    // only paid tool, so it's the only one gated behind login).
    if (t.requiresAuth) { requireAuth(proceed); } else { proceed(); }
  }
  window.PN_selectTool = selectTool;

  // ── Guided steps ──
  function currentTool() { return state.toolId ? TOOLS[state.toolId] : null; }

  function nextStep() {
    var t = currentTool();
    if (!t) return;
    state.stepIndex++;
    if (state.stepIndex >= t.steps.length) { runGeneration(); return; }
    renderStep(t.steps[state.stepIndex]);
  }

  function renderStep(step) {
    var box = document.createElement('div');
    var q = document.createElement('p');
    q.style.margin = '0 0 10px';
    q.textContent = step.question;
    box.appendChild(q);

    if (step.type === 'pills') {
      var pillWrap = document.createElement('div');
      pillWrap.className = 'step-pills';
      step.options.forEach(function (opt) {
        var label = typeof opt === 'string' ? opt : opt.l;
        var value = typeof opt === 'string' ? opt : opt.v;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'step-pill';
        b.textContent = label;
        b.addEventListener('click', function () { answerStep(step, value, label); });
        pillWrap.appendChild(b);
      });
      box.appendChild(pillWrap);
      if (step.optional) box.appendChild(skipBtn(step));
    } else if (step.type === 'toggles') {
      var togWrap = document.createElement('div');
      togWrap.className = 'step-toggles';
      var picked = {};
      step.options.forEach(function (opt) { if (opt.on) picked[opt.v] = true; });
      step.options.forEach(function (opt) {
        var lab = document.createElement('label');
        lab.className = 'toggle-chip' + (opt.on ? ' on' : '');
        lab.innerHTML = '<input type="checkbox" ' + (opt.on ? 'checked' : '') + '/> ' + opt.l;
        var input = lab.querySelector('input');
        input.addEventListener('change', function () {
          if (input.checked) picked[opt.v] = true; else delete picked[opt.v];
          lab.classList.toggle('on', input.checked);
        });
        togWrap.appendChild(lab);
      });
      var goBtn = document.createElement('button');
      goBtn.type = 'button'; goBtn.className = 'step-go-btn'; goBtn.textContent = tr('Continue →');
      goBtn.addEventListener('click', function () {
        var keys = Object.keys(picked);
        var labels = step.options.filter(function (o) { return picked[o.v]; }).map(function (o) { return o.l; });
        answerStep(step, keys, labels.join(', ') || tr('default'));
      });
      box.appendChild(togWrap); box.appendChild(goBtn);
    } else { // text
      var inputWrap = document.createElement('div');
      inputWrap.className = 'step-text-wrap';
      var input = document.createElement(step.long ? 'textarea' : 'input');
      if (!step.long) input.type = 'text';
      input.className = 'step-text-input';
      input.placeholder = step.placeholder || '';
      if (step.maxlength) input.maxLength = step.maxlength;
      var go = document.createElement('button');
      go.type = 'button'; go.className = 'step-go-btn'; go.textContent = tr('Continue →');
      go.addEventListener('click', function () {
        var v = input.value.trim();
        if (step.required && !v) { input.style.borderColor = '#EF4444'; setTimeout(function () { input.style.borderColor = ''; }, 1200); return; }
        answerStep(step, v, v || tr('(skipped)'));
      });
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !step.long) go.click(); });
      inputWrap.appendChild(input); inputWrap.appendChild(go);
      box.appendChild(inputWrap);
      if (step.optional && !step.required) box.appendChild(skipBtn(step));
    }

    addBubble('assistant', box);
    state.activeStepBubble = box;
  }

  function skipBtn(step) {
    var s = document.createElement('button');
    s.type = 'button'; s.className = 'step-skip-btn'; s.textContent = tr('Skip');
    s.addEventListener('click', function () { answerStep(step, '', tr('(skipped)')); });
    return s;
  }

  function answerStep(step, value, label) {
    state.answers[step.key] = value;
    // freeze the step UI so it can't be re-answered
    if (state.activeStepBubble) state.activeStepBubble.querySelectorAll('button, input, textarea').forEach(function (el) { el.disabled = true; });
    addUserText(label);
    nextStep();
  }

  // ── Generation ──
  // Follow-ups resend the validated answers; the server rebuilds the compact
  // brief from them (functions/_lib/naming.js buildBrief()).
  function runGeneration() {
    var t = currentTool();
    if (t.isLogo) { LogoFlow.checkAndStart(state.answers); return; }

    var thinking = addBubble('assistant', thinkingNode());
    t.run(state.answers, LANG).then(function (res) {
      thinking.parentNode.remove();
      renderResult(res);
      // Password is a one-shot local action — everything else stays in an
      // open conversation: the composer keeps working for follow-ups like
      // "give me more" or "shorter ones" instead of the chat just ending.
      if (state.toolId !== 'password') {
        state.chatMode = true;
        state.chatAnswers = Object.assign({}, state.answers);
        state.chatAvoid = (res.names || []).map(function (n) { return n.name; });
        var composerEl = document.getElementById('composer-input');
        if (composerEl) composerEl.placeholder = tr('Ask for more, a different style, shorter ones…');
        // The password tool is 100% local: its result is never saved to the
        // conversations table.
        saveConversation();
      }
      updateComposerVisibility();
      maybeShowSignupInvite();
    }).catch(function (e) {
      thinking.parentNode.remove();
      addBubble('assistant', '<p style="color:#DC2626">' + tr('Something went wrong generating that.') + ' <button class="step-go-btn" onclick="PN_retryTool()">' + tr('Try again') + '</button></p>');
    });
  }
  window.PN_retryTool = function () { state.stepIndex = currentTool().steps.length - 1; runGeneration(); };

  function thinkingNode() {
    var d = document.createElement('div');
    d.className = 'thinking'; d.innerHTML = '<span></span><span></span><span></span>';
    return d;
  }

  function renderResult(res) {
    if (res.kind === 'password') {
      var box = document.createElement('div');
      box.innerHTML =
        '<p style="margin:0 0 10px">' + tr("Here's your new password:") + '</p>' +
        '<div class="pw-result"><code id="pw-out"></code>' +
        '<button class="step-go-btn" id="pw-copy">' + tr('Copy') + '</button></div>' +
        '<p style="margin-top:10px;font-size:.8rem;color:var(--muted)">' + tr('Generated entirely in your browser — never sent to any server.') + '</p>' +
        restartRow();
      box.querySelector('#pw-out').textContent = res.password;
      box.querySelector('#pw-copy').addEventListener('click', function (e) {
        navigator.clipboard.writeText(res.password);
        e.target.textContent = tr('Copied!');
      });
      addBubble('assistant', box);
      return;
    }
    // names / baby-names share a grid of cards
    var wrap = document.createElement('div');
    var grid = document.createElement('div');
    grid.className = 'names-grid-chat';
    // Domain check (dns.google) and the Namecheap affiliate link are shown only
    // for business and project names.
    var showDomainCheck = (state.toolId === 'business' || state.toolId === 'project');
    (res.names || []).forEach(function (item) {
      var card = document.createElement('div');
      card.className = 'name-card-chat';
      var extra = '';
      if (res.kind === 'baby-names') {
        extra = '<span class="nc-badge">' + escapeHtml(tr(item.gender)) + '</span><div class="nc-origin">' + escapeHtml(item.origin || '') + '</div>' + (item.trending ? '<span class="nc-trending">' + tr('🔥 Trending') + '</span>' : '');
      }
      if (showDomainCheck) {
        extra += '<button type="button" class="nc-domain-btn" title="' + tr('Check .com availability') + '" aria-label="' + tr('Check .com availability') + '">🌐</button>';
      }
      card.innerHTML = '<span class="nc-copy">' + tr('Copy') + '</span>' + extra + '<div class="nc-name">' + escapeHtml(item.name) + '</div><div class="nc-hint">' + escapeHtml(item.hint || item.meaning || '') + '</div>';
      card.addEventListener('click', function () {
        navigator.clipboard.writeText(item.name);
        card.classList.add('copied');
        card.querySelector('.nc-copy').textContent = tr('Copied!');
        setTimeout(function () { card.classList.remove('copied'); card.querySelector('.nc-copy').textContent = tr('Copy'); }, 1500);
      });
      if (showDomainCheck) {
        card.querySelector('.nc-domain-btn').addEventListener('click', function (e) {
          e.stopPropagation();
          checkDomainForCard(card, item.name);
        });
      }
      grid.appendChild(card);
    });
    wrap.appendChild(grid);
    // Quick-reply chips so an open text box doesn't feel intimidating —
    // one tap keeps the conversation going with a common follow-up.
    var chipsWrap = document.createElement('div');
    chipsWrap.className = 'chat-suggest-row';
    ['More like this', 'Shorter ones', 'More playful', 'Something different'].forEach(function (label) {
      var chip = document.createElement('button');
      chip.type = 'button'; chip.className = 'chat-suggest-chip'; chip.textContent = tr(label);
      chip.addEventListener('click', function () { NameChat.followUp(tr(label)); });
      chipsWrap.appendChild(chip);
    });
    wrap.appendChild(chipsWrap);
    if (showDomainCheck && res.names && res.names[0]) {
      var affWrap = document.createElement('div');
      var topSlug = res.names[0].name.toLowerCase().replace(/[^a-z0-9]/g, '');
      affWrap.innerHTML =
        '<a class="aff-card-chat" href="https://namecheap.pxf.io/perfectname?query=' + encodeURIComponent(topSlug + '.com') + '" target="_blank" rel="noopener sponsored">' +
          '<span class="aff-title">' + tr('🌐 Check domain availability') + '</span>' +
          '<span class="aff-desc">' + tr('See if your name is available as a .com — from $8.88/yr on Namecheap.') + '</span>' +
        '</a>' +
        (!logoOn() ? '' : '<a class="aff-card-chat" href="#" onclick="PN_newChat();PN_selectTool(\'logo\');return false;">' +
          '<span class="aff-title">' + tr('🎨 Create a matching logo') + '</span>' +
          '<span class="aff-desc">' + tr('Turn this name into a brand — generate a logo to go with it.') + '</span>' +
        '</a>');
      affWrap.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;margin-top:12px';
      wrap.appendChild(affWrap);
    }
    var restart = document.createElement('div');
    restart.innerHTML = restartRow();
    wrap.appendChild(restart);
    addBubble('assistant', wrap);
  }

  // ── Domain availability check (Business/Project names only) ──
  var _domCache = {};
  function checkDomainForCard(card, name) {
    var slug = name.toLowerCase().replace(/[^a-z0-9]/g, '');
    var domain = slug + '.com';
    if (_domCache[domain]) { showDomainBadge(card, _domCache[domain], slug); return; }
    showDomainBadge(card, 'checking', slug);
    fetch('https://dns.google/resolve?name=' + domain + '&type=A')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var status = d.Status === 3 ? 'available' : 'taken'; // NXDOMAIN (3) = nothing registered there
        _domCache[domain] = status;
        setTimeout(function () { delete _domCache[domain]; }, 300000); // 5 min cache
        showDomainBadge(card, status, slug);
      })
      .catch(function () { showDomainBadge(card, 'error', slug); });
  }
  function showDomainBadge(card, status, slug) {
    var existing = card.querySelector('.nc-domain-badge');
    if (existing) existing.remove();
    var badge = document.createElement('div');
    badge.className = 'nc-domain-badge ' + status;
    if (status === 'available') {
      badge.innerHTML = '✅ ' + escapeHtml(tr('{domain} available — ', { domain: slug + '.com' })) + '<span class="nc-domain-link">' + tr('register →') + '</span>';
      badge.addEventListener('click', function (e) {
        e.stopPropagation();
        window.open('https://namecheap.pxf.io/perfectname?query=' + encodeURIComponent(slug + '.com'), '_blank', 'noopener');
      });
    } else if (status === 'taken') {
      badge.textContent = '❌ ' + tr('{domain} taken', { domain: slug + '.com' });
    } else if (status === 'checking') {
      badge.textContent = '⏳ ' + tr('Checking .com…');
    } else {
      badge.textContent = '⚠️ ' + tr('Could not check domain');
    }
    var hintEl = card.querySelector('.nc-hint');
    if (hintEl) hintEl.after(badge); else card.appendChild(badge);
  }

  function restartRow() {
    return '<div style="margin-top:14px"><button class="step-go-btn" onclick="PN_newChat()">' + tr('✨ Start a new one') + '</button></div>';
  }

  // Invite anonymous visitors to create an account right after their first
  // result so the conversation can be saved. Shown once per conversation,
  // always dismissable.
  function maybeShowSignupInvite() {
    if (currentUser || state.signupInviteShown) return;
    state.signupInviteShown = true;
    var box = document.createElement('div');
    box.className = 'signup-invite-box';
    box.innerHTML =
      '<span class="si-icon">💾</span>' +
      '<div class="si-text"><strong>' + tr('Like what you see?') + '</strong> ' + tr('Create a free account to save this conversation and pick it up again later.') + '</div>' +
      '<div class="si-actions"><button type="button" class="si-cta">' + tr('Create free account') + '</button><button type="button" class="si-dismiss" aria-label="' + tr('Dismiss') + '">✕</button></div>';
    box.querySelector('.si-cta').addEventListener('click', function () { openAuth(); });
    box.querySelector('.si-dismiss').addEventListener('click', function () { box.remove(); });
    addBubble('assistant', box);
  }
  window.PN_newChat = function () {
    state.toolId = null; state.stepIndex = -1; state.answers = {}; state.messages = [];
    state.logo = { jobId: null, previewToken: null, unlocked: false, attempts: 0, freeRemaining: null, lastAnswers: null };
    state.chatMode = false; state.chatAnswers = null; state.chatAvoid = [];
    state.signupInviteShown = false;
    renderWelcome();
  };

  // ── Open-ended follow-up chat for the 4 name tools (not password/logo) ──
  // Powers "give me more", "shorter", chip taps, etc. after the first batch
  // — see functions/chat-continue.js for the server side of this.
  var NameChat = {
    followUp: function (text) {
      var toolId = state.toolId;
      addUserText(text);
      var thinking = addBubble('assistant', thinkingNode());
      fetch('/api/chat-continue', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: toolId, answers: state.chatAnswers || {}, avoidNames: state.chatAvoid, request: text, lang: LANG })
      }).then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'HTTP ' + r.status); return d; }); })
        .then(function (data) {
          thinking.parentNode.remove();
          var names = data.names;
          if (!names || !names.length) throw new Error('No names returned');
          var kind = toolId === 'baby' ? 'baby-names' : 'names';
          state.chatAvoid = state.chatAvoid.concat(names.map(function (n) { return n.name; })).slice(-60);
          renderResult({ kind: kind, names: names });
          saveConversation();
        })
        .catch(function () {
          thinking.parentNode.remove();
          // User text never goes into inline HTML handlers.
          var errBox = document.createElement('p');
          errBox.style.color = '#DC2626';
          errBox.textContent = tr('Something went wrong with that follow-up. ');
          var retry = document.createElement('button');
          retry.className = 'step-go-btn'; retry.textContent = tr('Try again');
          retry.addEventListener('click', function () { NameChat.followUp(text); });
          errBox.appendChild(retry);
          addBubble('assistant', errBox);
        });
    }
  };
  window.NameChat = NameChat;

  // ── Free-typed composer (before/without a tool) ──
  function handleComposerSubmit() {
    var input = document.getElementById('composer-input');
    var text = input.value.trim();
    if (!text) return;
    // Only the Logo Generator tool requires an account — auth (when
    // needed) is already gated at selectTool()/LogoFlow.start(), so
    // typing into the composer never needs its own auth check here.
    if (!state.toolId) {
      addUserText(text);
      var hint = document.createElement('div');
      hint.innerHTML = tr("Pick a tool above and I'll guide you step by step ↑") + ' <div class="tool-grid" id="tool-grid-inline"></div>';
      addBubble('assistant', hint);
      var grid = document.getElementById('tool-grid-inline');
      Object.keys(TOOLS).forEach(function (id) {
        var t = TOOLS[id];
        var card = document.createElement('button');
        var soonInline = isSoon(t);
        card.type = 'button'; card.className = 'tool-card-chat' + (t.featured ? ' featured' : '') + (t.wide ? ' wide' : '') + (soonInline ? ' soon' : '');
        if (soonInline) card.setAttribute('aria-disabled', 'true');
        card.innerHTML = (soonInline ? '<span class="tool-card-badge">' + tr('Soon…') + '</span>' : '') + '<span class="tcc-icon">' + t.icon + '</span><span class="tcc-name">' + t.label + '</span>';
        card.addEventListener('click', function () { selectTool(id); });
        grid.appendChild(card);
      });
    } else {
      var step = currentTool().steps[state.stepIndex];
      if (step && (step.type === 'text')) {
        answerStep(step, text, text);
      } else if (state.chatMode) {
        // Steps are done and results are showing — free typing here is a
        // follow-up in the same conversation, not a new tool selection.
        NameChat.followUp(text);
      }
    }
    input.value = '';
  }
  window.PN_composerSubmit = handleComposerSubmit;

  // ── Conversation persistence (Supabase, RLS-protected) ──
  var currentConversationId = null;
  function saveConversation() {
    if (!currentUser || !sb || !state.toolId) return;
    var title = TOOLS[state.toolId].label + ': ' + (state.answers.desc || state.answers.gender || state.answers.platform || '').toString().slice(0, 60);
    // meta is what makes a saved conversation actually RESUMABLE (not just
    // viewable): the compact brief + names already shown, so a follow-up
    // typed after reopening it picks up right where things left off.
    var meta = state.chatMode ? { chatMode: true, answers: state.chatAnswers, avoidNames: state.chatAvoid } : null;
    var payload = { user_id: currentUser.id, tool: state.toolId, title: title || TOOLS[state.toolId].label, messages: state.messages, meta: meta, updated_at: new Date().toISOString() };
    var q = currentConversationId
      ? sb.from('conversations').update(payload).eq('id', currentConversationId)
      : sb.from('conversations').insert(payload).select().single();
    q.then(function (r) {
      // Log save errors so they are visible in devtools.
      if (r.error) { console.error('saveConversation failed:', r.error.message || r.error); return; }
      if (!currentConversationId && r.data) currentConversationId = r.data.id;
      loadHistory();
    });
  }

  function loadHistory() {
    var panel = document.getElementById('history-list');
    if (!panel || !currentUser || !sb) return;
    sb.from('conversations').select('id, tool, title, updated_at').eq('user_id', currentUser.id).order('updated_at', { ascending: false }).limit(30)
      .then(function (r) {
        // Log load errors so they are visible in devtools.
        if (r.error) { console.error('loadHistory failed:', r.error.message || r.error); return; }
        panel.innerHTML = '';
        (r.data || []).forEach(function (c) {
          var it = document.createElement('button');
          it.type = 'button'; it.className = 'history-item';
          it.innerHTML = '<span>' + (TOOLS[c.tool] ? TOOLS[c.tool].icon : '💬') + '</span><span class="hi-title">' + escapeHtml(c.title || tr('Conversation')) + '</span>';
          it.addEventListener('click', function () { loadConversation(c.id); closeSidebar(); });
          panel.appendChild(it);
        });
      });
  }

  function loadConversation(id) {
    sb.from('conversations').select('*').eq('id', id).single().then(function (r) {
      if (!r.data) return;
      currentConversationId = r.data.id;
      state.toolId = r.data.tool; state.messages = r.data.messages || []; state.answers = {}; state.stepIndex = -1;
      var meta = r.data.meta || null;
      state.chatMode = !!(meta && meta.chatMode);
      state.chatAnswers = (meta && meta.answers) || null;
      state.chatAvoid = (meta && meta.avoidNames) || [];
      thread().innerHTML = '';
      thread().classList.remove('centered');
      state.messages.forEach(function (m) {
        var d = document.createElement('div'); d.textContent = m.text;
        addBubble(m.role, d);
      });
      var cont = document.createElement('div');
      cont.innerHTML = state.chatMode
        ? '<p style="font-size:.8rem;color:var(--muted);margin-bottom:2px">' + tr('This is a saved conversation — keep typing below to continue it, or') + '</p>' + restartRow()
        : '<p style="font-size:.8rem;color:var(--muted);margin-bottom:8px">' + tr('This is a saved conversation.') + '</p>' + restartRow();
      addBubble('assistant', cont);
      var composerEl = document.getElementById('composer-input');
      if (composerEl && state.chatMode) composerEl.placeholder = tr('Ask for more, a different style, shorter ones…');
      updateComposerVisibility();
    });
  }

  // ── Logo flow: background job + polling + watermarked preview + paid unlock ──
  // The Ideogram prompt is built on the server from the validated answers
  // (functions/_lib/logo.js) — the browser never sees or sends it.
  var LogoFlow = {
    // Entry point from the guided steps: run the one-round brief-quality
    // check first (see logo-brief-check.js), then generate. Capped to a
    // single clarifying question so this can never turn into an endless
    // back-and-forth before the client sees anything.
    checkAndStart: function (a) {
      requireAuth(function () {
        if (a.__briefChecked) { LogoFlow.start(a); return; }
        var thinking = addBubble('assistant', thinkingNode());
        authFetch('/api/logo-brief-check', { answers: a })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            thinking.parentNode.remove();
            a.__briefChecked = true;
            if (res.ready === false && res.question) { LogoFlow.askClarifyingQuestion(a, res.question); }
            else { LogoFlow.start(a); }
          })
          .catch(function () { thinking.parentNode.remove(); a.__briefChecked = true; LogoFlow.start(a); }); // fail open
      });
    },
    askClarifyingQuestion: function (a, question) {
      var box = document.createElement('div');
      var q = document.createElement('p');
      q.style.margin = '0 0 10px';
      q.textContent = question;
      box.appendChild(q);
      var inputWrap = document.createElement('div');
      inputWrap.className = 'step-text-wrap';
      var input = document.createElement('input');
      input.type = 'text'; input.className = 'step-text-input'; input.placeholder = tr('Your answer…');
      var go = document.createElement('button');
      go.type = 'button'; go.className = 'step-go-btn'; go.textContent = tr('Continue →');
      function submit(v) {
        box.querySelectorAll('button, input').forEach(function (el) { el.disabled = true; });
        addUserText(v || tr('(skipped)'));
        if (v) a.details = (a.details ? a.details + ' ' : '') + v;
        LogoFlow.start(a);
      }
      go.addEventListener('click', function () { submit(input.value.trim()); });
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(input.value.trim()); });
      inputWrap.appendChild(input); inputWrap.appendChild(go);
      box.appendChild(inputWrap);
      var skip = document.createElement('button');
      skip.type = 'button'; skip.className = 'step-skip-btn'; skip.textContent = tr('Skip');
      skip.addEventListener('click', function () { submit(''); });
      box.appendChild(skip);
      addBubble('assistant', box);
    },
    // Every attempt (free or paid) goes through /api/start-logo, which decides
    // free vs paid on the server (lifetime per-account allowance).
    start: function (a) {
      requireAuth(function () { LogoFlow.gateThenGenerate(a); });
    },
    // One server call does everything: validates the answers, builds the
    // prompt, spends the attempt (free allowance first, then 1 token) in a
    // single database transaction, creates the job and starts the
    // background generation. See functions/start-logo.js.
    gateThenGenerate: function (a) {
      var thinking = addBubble('assistant', logoThinkingNode());
      authFetch('/api/start-logo', { answers: a })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (res.ok) {
            if (!res.data.free) refreshTokenCount();
            state.logo.attempts++;
            state.logo.freeRemaining = res.data.free ? res.data.freeRemaining : 0;
            state.logo.jobId = res.data.jobId;
            state.logo.lastAnswers = a;
            pollJob(res.data.jobId, thinking);
            return;
          }
          thinking.parentNode.remove();
          if (res.data.code === 'NO_TOKENS') {
            var boxId = 'buy-tokens-' + (state.logo.attempts + 1);
            var wrap = document.createElement('div');
            wrap.innerHTML =
              '<p>' + tr("You're out of free generations and tokens.") + '</p>' +
              '<p style="font-size:.85rem;color:var(--muted);margin:6px 0 12px">' + tr('Buy tokens to keep generating.') + '</p>' +
              '<div id="' + boxId + '"></div>';
            addBubble('assistant', wrap);
            renderBuyTokens(boxId, null);
          } else {
            addBubble('assistant', errorNode(tr('Could not start your logo.'), res.data.error));
          }
        })
        .catch(function () {
          thinking.parentNode.remove();
          addBubble('assistant', errorNode(tr('Could not reach the server. Please check your connection.')));
        });
    },
    // "Generate a different version" from the preview — same answers,
    // goes back through the free/paid attempt gate (not the brief-check,
    // that already ran once for this conversation).
    regenerate: function () {
      LogoFlow.start(state.logo.lastAnswers || state.answers);
    },
    resumeUnlock: function (jobId) {
      // Just came back from a Stripe checkout — the page reloaded fresh,
      // so first rebuild the preview bubble from the saved job, then
      // retry the unlock a few times while the webhook catches up.
      initSupabase().then(function () {
        requireAuth(function () {
          sb.from('logo_jobs').select('*').eq('id', jobId).single().then(function (r) {
            if (!r.data || r.data.status !== 'done') {
              addBubble('assistant', errorNode(tr('Could not find that logo job — it may have expired.')));
              return;
            }
            thread().innerHTML = '';
            thread().classList.remove('centered');
            renderLogoPreview(jobId, r.data.preview_base64);
            unlockLogo(jobId, 5);
          });
        });
      });
    }
  };

  function logoThinkingNode() {
    var d = document.createElement('div');
    d.innerHTML = '<div class="thinking"></div><p style="margin:8px 0 0;font-size:.82rem;color:var(--muted)">' + tr('Designing your logo — this can take up to a minute…') + '</p>';
    return d;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // msg: user-facing headline. detail: optional raw error text (Supabase/Ideogram
  // message) shown as a small technical line underneath, to help debugging without
  // digging through devtools/logs — plus a real retry AND an escape hatch back to
  // the tool picker, so a repeated failure never leaves the chat feeling stuck.
  function errorNode(msg, detail) {
    var extra = detail ? '<br><span style="font-size:.72rem;color:var(--muted)">' + escapeHtml(detail) + '</span>' : '';
    return '<p style="color:#DC2626;margin:0 0 10px">' + msg + extra + '</p>' +
      '<div style="display:flex;gap:8px"><button class="step-go-btn" onclick="PN_retryTool()">' + tr('Try again') + '</button>' +
      '<button class="step-skip-btn" onclick="PN_newChat()">' + tr('Start over') + '</button></div>';
  }

  function pollJob(jobId, thinkingBubble) {
    var attempts = 0;
    var iv = setInterval(function () {
      attempts++;
      sb.from('logo_jobs').select('*').eq('id', jobId).single().then(function (r) {
        if (!r.data) return;
        if (r.data.status === 'done') {
          clearInterval(iv);
          thinkingBubble.parentNode.remove();
          renderLogoPreview(jobId, r.data.preview_base64);
          // Save as soon as there is a preview to show, so it appears in "Recent".
          saveConversation();
        } else if (r.data.status === 'error') {
          clearInterval(iv);
          thinkingBubble.parentNode.remove();
          addBubble('assistant', errorNode(tr('Something went wrong generating your logo.'), r.data.error));
        } else if (attempts > 60) { // ~90s
          clearInterval(iv);
          thinkingBubble.parentNode.remove();
          addBubble('assistant', errorNode(tr('This is taking longer than expected.')));
        }
      });
    }, 1500);
  }

  // "Brand Essentials" grid: one clickable card per scene, each with a
  // thumbnail and a title/subtitle.
  var MOCKUP_SCENES = [
    { cls: 'mockup-card', title: 'Business Card', sub: 'How it looks printed' },
    { cls: 'mockup-email', title: 'Email Signature', sub: 'How it looks in your inbox' },
    { cls: 'mockup-social', title: 'Social Media', sub: 'How it looks as a profile pic' }
  ];
  window.openMockupLightbox = function (cls, src) {
    var overlay = document.createElement('div');
    overlay.className = 'mockup-lightbox-overlay';
    overlay.innerHTML =
      '<div class="mockup-lightbox-box mockup-thumb ' + cls + '"><img class="mockup-logo-img" draggable="false" src="' + src + '"/><div class="img-shield"></div></div>' +
      '<button class="mockup-lightbox-close" aria-label="Close">✕</button>';
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.classList.contains('mockup-lightbox-close')) overlay.remove();
    });
    // Deterrent only (see chat.css .img-shield comment) — blocks the
    // right-click menu on the enlarged preview too.
    overlay.querySelector('.img-shield').addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.body.appendChild(overlay);
  };

  function renderLogoPreview(jobId, base64) {
    var src = 'data:image/png;base64,' + base64;
    // Element ids are suffixed with jobId because several preview bubbles can
    // be on screen at once. freeRemaining is the lifetime per-account count
    // returned by the server; null (unknown) is treated as 0.
    var remaining = typeof state.logo.freeRemaining === 'number' ? state.logo.freeRemaining : 0;
    var gridHtml = MOCKUP_SCENES.map(function (s) {
      return '<div class="mockup-item" tabindex="0" role="button" aria-label="' + tr('View {title} preview larger', { title: tr(s.title) }) + '" data-cls="' + s.cls + '">' +
        '<div class="mockup-thumb ' + s.cls + '"><img class="mockup-logo-img" draggable="false" src="' + src + '"/><div class="img-shield"></div></div>' +
        '<div class="mockup-caption"><span class="mt">' + tr(s.title) + '</span><span class="ms">' + tr(s.sub) + '</span></div>' +
      '</div>';
    }).join('');
    var wrap = document.createElement('div');
    wrap.className = 'logo-preview-wrap';
    wrap.innerHTML =
      '<p style="margin:0 0 12px">' + tr("Here's a preview — see how it looks in context (tap any card to see it bigger):") + '</p>' +
      '<div class="mockup-grid">' + gridHtml + '</div>' +
      '<div class="logo-cta-row">' +
        '<button class="logo-cta-primary" id="logo-unlock-btn-' + jobId + '">' + secureLabel() + '</button>' +
        '<span class="logo-cta-note">' + tr('${price} ({tokens} tokens) · saved for 3 days · add permanent storage at checkout', { price: unlockPriceUsd(), tokens: unlockCostTokens() }) + '</span>' +
      '</div>' +
      '<div style="margin-top:8px">' +
        '<button class="step-skip-btn" id="logo-regen-btn-' + jobId + '">' + tr('🔁 Generate a different version') + '</button>' +
        '<span style="font-size:.72rem;color:var(--muted);margin-left:8px">' +
          (remaining > 0 ? tr(remaining === 1 ? '{n} free generation left on your account' : '{n} free generations left on your account', { n: remaining }) : tr('Next generation uses 1 token')) +
        '</span>' +
      '</div>' +
      '<div id="logo-unlock-area-' + jobId + '"></div>';
    addBubble('assistant', wrap);
    wrap.querySelectorAll('.mockup-item').forEach(function (item) {
      function open() { openMockupLightbox(item.getAttribute('data-cls'), src); }
      item.addEventListener('click', open);
      item.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      // Deterrent against right-click "Save image as" on the watermarked
      // preview. The click still bubbles up to `open`, so the card still opens
      // the lightbox.
      var shield = item.querySelector('.img-shield');
      if (shield) shield.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });
    wrap.querySelector('#logo-unlock-btn-' + jobId).addEventListener('click', function () { unlockLogo(jobId); });
    wrap.querySelector('#logo-regen-btn-' + jobId).addEventListener('click', function (e) {
      e.target.disabled = true;
      LogoFlow.regenerate();
    });
  }

  function unlockLogo(jobId, retriesLeft) {
    var btn = document.getElementById('logo-unlock-btn-' + jobId);
    if (btn) { btn.disabled = true; btn.textContent = tr('Securing your logo…'); }
    authFetch('/api/unlock-logo', { jobId: jobId }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, status: r.status, data: d }; }); })
      .then(function (res) {
        if (res.ok) {
          refreshTokenCount();
          var area = document.getElementById('logo-unlock-area-' + jobId);
          if (area) area.innerHTML =
            '<div class="logo-unlocked"><img src="' + escapeHtml(res.data.url) + '"/><p>' + tr('secured_html') + '</p></div>';
          if (btn) btn.style.display = 'none';
          saveConversation();
        } else if (res.data.code === 'NO_TOKENS') {
          if (retriesLeft && retriesLeft > 0) {
            // Coming back from checkout — the Stripe webhook may still be
            // in flight. Wait a moment and try again before giving up.
            setTimeout(function () { unlockLogo(jobId, retriesLeft - 1); }, 2000);
          } else {
            // Explain why the unlock stopped and point at the recharge box.
            if (btn) {
              btn.textContent = (typeof res.data.tokensHave === 'number')
                ? tr('Need {need} tokens (you have {have}) — recharge below ↓', { need: res.data.tokensNeeded, have: res.data.tokensHave })
                : tr('Not enough tokens — recharge below ↓');
            }
            renderBuyTokens('logo-unlock-area-' + jobId, jobId);
          }
        } else {
          if (btn) { btn.disabled = false; btn.textContent = secureLabel(); }
          var area2 = document.getElementById('logo-unlock-area-' + jobId);
          if (area2) area2.innerHTML = '<p style="color:#DC2626;font-size:.85rem">' + escapeHtml(res.data.error || tr('Could not unlock right now.')) + '</p>';
        }
      }).catch(function () {
        if (btn) { btn.disabled = false; btn.textContent = secureLabel(); }
      });
  }
  function secureLabel() { return tr('🔓 Secure Your Logo — ${price}', { price: unlockPriceUsd() }); }

  // containerId: element to render the recharge UI into (each preview bubble
  // has its own). jobId: the logo job to resume after checkout, or null.
  // "Pay what you want": the user picks a dollar amount and sees how many
  // tokens it buys. The rate comes from /api/get-config (cfgCache); the
  // server recomputes it at checkout. Used by the inline bubble (rechargeUI)
  // and the header modal (openTokensModal).
  function pricePerToken() { return (cfgCache && cfgCache.pricePerToken) || 0.5; }
  function suggestedAmounts() { return (cfgCache && cfgCache.suggestedAmountsUsd) || [5, 10, 20]; }
  function minRecharge() { return (cfgCache && cfgCache.minRechargeUsd) || 5; }
  function maxRecharge() { return (cfgCache && cfgCache.maxRechargeUsd) || 300; }
  function tokensForAmount(usd) { return Math.floor(usd / pricePerToken()); }
  // What unlocking a chosen logo (removing the watermark) costs — see
  // functions/_lib/pricing.js. Read from the server via /api/get-config so the
  // displayed cost always matches what unlock-logo.js actually charges.
  function unlockCostTokens() { return (cfgCache && cfgCache.unlockCostTokens) || 30; }
  function unlockPriceUsd() { return (cfgCache && cfgCache.unlockPriceUsd) || 15; }

  function rechargeUIHTML() {
    var suggestHtml = suggestedAmounts().map(function (usd) {
      return '<button class="recharge-suggest-btn" data-amount="' + usd + '">$' + usd + '<br><small>' + tr('≈{n} tokens', { n: tokensForAmount(usd) }) + '</small></button>';
    }).join('');
    return '<div class="recharge-suggest-row">' + suggestHtml + '</div>' +
      '<div class="recharge-custom-row">' +
        '<span class="recharge-dollar">$</span>' +
        '<input type="number" class="recharge-amount-input" min="' + minRecharge() + '" max="' + maxRecharge() + '" step="1" placeholder="' + tr('Custom amount') + '" aria-label="' + tr('Custom amount') + '"/>' +
        '<button type="button" class="recharge-go-btn" disabled>' + tr('Recharge') + '</button>' +
      '</div>' +
      '<p class="recharge-estimate">' + tr("Enter an amount between ${min} and ${max} to see how many tokens you'll get.", { min: minRecharge(), max: maxRecharge() }) + '</p>';
  }

  function startRecharge(amountUsd, jobId, btn) {
    // Restore the button's original label (it may contain HTML) on failure.
    var originalBtnHtml = btn ? btn.innerHTML : null;
    if (btn) { btn.disabled = true; btn.textContent = tr('Redirecting…'); }
    // Every failure path (network error, non-JSON response, 12s timeout via
    // AbortController) resets the button and shows an error.
    var controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timeoutId = controller ? setTimeout(function () { controller.abort(); }, 12000) : null;
    // Redirect URLs are built on the server (no open redirect).
    authFetch('/api/create-checkout', { amountUsd: amountUsd, jobId: jobId }, controller ? controller.signal : undefined).then(function (r) {
        return r.json().then(function (d) { return { ok: r.ok, data: d }; })
          .catch(function () { throw new Error('Checkout returned an unexpected response (status ' + r.status + ').'); });
      })
      .then(function (res) {
        if (timeoutId) clearTimeout(timeoutId);
        if (res.ok && res.data && res.data.url) { location.href = res.data.url; }
        else {
          console.error('startRecharge failed:', res.data);
          alert((res.data && res.data.error) || tr('Checkout error. Please try again.'));
          if (btn) { btn.disabled = false; btn.innerHTML = originalBtnHtml !== null ? originalBtnHtml : tr('Recharge'); }
        }
      })
      .catch(function (err) {
        if (timeoutId) clearTimeout(timeoutId);
        console.error('startRecharge failed:', err);
        alert(err && err.name === 'AbortError'
          ? tr('Checkout is taking too long to respond. Please try again in a moment.')
          : tr('Could not reach checkout right now. Please check your connection and try again.'));
        if (btn) { btn.disabled = false; btn.innerHTML = originalBtnHtml !== null ? originalBtnHtml : tr('Recharge'); }
      });
  }

  function wireRechargeUI(area, jobId) {
    area.querySelectorAll('.recharge-suggest-btn').forEach(function (b) {
      b.addEventListener('click', function () { startRecharge(Number(b.getAttribute('data-amount')), jobId, b); });
    });
    var input = area.querySelector('.recharge-amount-input');
    var goBtn = area.querySelector('.recharge-go-btn');
    var estimate = area.querySelector('.recharge-estimate');
    input.addEventListener('input', function () {
      var v = Number(input.value);
      var min = minRecharge(), max = maxRecharge();
      if (input.value && isFinite(v) && v >= min && v <= max) {
        goBtn.disabled = false;
        estimate.textContent = tr('= {n} tokens (~${p}/token)', { n: tokensForAmount(v), p: pricePerToken().toFixed(2) });
      } else {
        goBtn.disabled = true;
        estimate.textContent = input.value
          ? tr('Enter an amount between ${min} and ${max}.', { min: min, max: max })
          : tr("Enter an amount between ${min} and ${max} to see how many tokens you'll get.", { min: min, max: max });
      }
    });
    goBtn.addEventListener('click', function () { startRecharge(Number(input.value), jobId, goBtn); });
  }

  function renderBuyTokens(containerId, jobId) {
    var area = document.getElementById(containerId);
    if (!area) return;
    area.innerHTML = '<div class="buy-tokens-box"><p>' + tr('Recharge to continue:') + '</p>' + rechargeUIHTML() + '</div>';
    wireRechargeUI(area, jobId);
  }

  // Header "buy more tokens" entry point. Not tied to a logo job, so a
  // purchase returns to the homepage.
  window.openTokensModal = function () {
    if (!currentUser) { openAuth(); return; }
    var modal = document.getElementById('pn-tokens-modal');
    var btnArea = document.getElementById('tokens-modal-buttons');
    if (!modal || !btnArea) return;
    btnArea.innerHTML = rechargeUIHTML();
    wireRechargeUI(btnArea, null);
    modal.style.display = 'flex';
    if (sb) {
      sb.from('profiles').select('tokens_balance').eq('id', currentUser.id).single().then(function (r) {
        var el = document.getElementById('tokens-modal-balance');
        if (el) el.textContent = (r.data && r.data.tokens_balance) || 0;
      });
    }
  };
  window.closeTokensModal = function () {
    var modal = document.getElementById('pn-tokens-modal');
    if (modal) modal.style.display = 'none';
  };

  // ── Boot ──
  window.addEventListener('DOMContentLoaded', function () {
    initSupabase().then(function () {
      // Resume state after an OAuth redirect (Google login mid-flow)
      var saved = sessionStorage.getItem('pn_chat_state');
      if (saved && currentUser) {
        try {
          var s = JSON.parse(saved);
          if (s.toolId) { state.toolId = s.toolId; state.answers = s.answers || {}; state.stepIndex = s.stepIndex || -1; }
        } catch (e) {}
        sessionStorage.removeItem('pn_chat_state');
      }
      applyLogoAvailability();
      renderWelcome();
      if (state.toolId && TOOLS[state.toolId] && !isSoon(TOOLS[state.toolId])) { nextStep(); }

      var params = new URLSearchParams(location.search);

      // Resume a pending logo unlock after a Stripe checkout redirect
      if (params.get('resume') === 'unlock' && params.get('job')) {
        LogoFlow.resumeUnlock(params.get('job'));
        history.replaceState({}, '', '/');
      }

      // Deep link to a tool (?tool=…, see netlify.toml redirects)
      var deepTool = params.get('tool');
      if (deepTool && TOOLS[deepTool] && !state.toolId) {
        history.replaceState({}, '', '/');
        selectTool(deepTool);
      }
    });

    var sendBtn = document.getElementById('composer-send');
    if (sendBtn) sendBtn.addEventListener('click', handleComposerSubmit);
    var input = document.getElementById('composer-input');
    if (input) input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleComposerSubmit(); } });

    var newChatBtn = document.getElementById('new-chat-btn');
    if (newChatBtn) newChatBtn.addEventListener('click', function () { window.PN_newChat(); closeSidebar(); });

    var tokenPill = document.getElementById('token-bar');
    if (tokenPill) tokenPill.addEventListener('click', function (e) { e.preventDefault(); openTokensModal(); });

    var menuBtn = document.getElementById('mobile-menu-btn');
    var overlay = document.getElementById('side-overlay');
    if (menuBtn) menuBtn.addEventListener('click', function () { openSidebar(); });
    if (overlay) overlay.addEventListener('click', function () { closeSidebar(); });
  });

  function openSidebar() {
    var rail = document.getElementById('side-rail'), overlay = document.getElementById('side-overlay');
    if (rail) rail.classList.add('open');
    if (overlay) overlay.classList.add('show');
  }
  function closeSidebar() {
    var rail = document.getElementById('side-rail'), overlay = document.getElementById('side-overlay');
    if (rail) rail.classList.remove('open');
    if (overlay) overlay.classList.remove('show');
  }

  window.PN_requireAuth = requireAuth;
  window.PN_getCurrentUser = function () { return currentUser; };
  window.PN_getSb = function () { return sb; };
  window.PN_state = state;
})();

