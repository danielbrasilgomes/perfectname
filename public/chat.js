// Config-driven guided chat. One engine, five tools (4 name generators + password).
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
    business: {
      label: 'Business Name Generator',
      icon: '🏢',
      tagline: 'Brandable names for your company',
      intro: "Let's find the perfect name for your business. What does your business do?",
      steps: [
        { key: 'desc', type: 'text', question: 'What does your business do?', placeholder: 'e.g. handmade candles sold online, a legal consulting firm…', required: true },
        { key: 'audience', type: 'text', question: 'Who is it for? Describe your ideal customer.', placeholder: 'e.g. women aged 25–45 who want to slow down after work', required: true },
        { key: 'diff', type: 'text', question: 'What makes you different from competitors? (optional)', optional: true, placeholder: 'e.g. soy wax, scents inspired by places in Minas Gerais' },
        { key: 'founders', type: 'text', question: 'Want to use your name, surname or a family name? (optional)', optional: true, placeholder: 'e.g. Almeida, Prado (common for law firms, clinics and family businesses)', maxlength: 80 },
        { key: 'feelings', type: 'toggles', max: 3, question: 'What should the name make people feel? Pick up to 3.', options: [
          { l: 'Calm', v: 'calm' }, { l: 'Warmth', v: 'warmth' }, { l: 'Sophistication', v: 'sophistication' }, { l: 'Trust', v: 'trust' },
          { l: 'Fun', v: 'fun' }, { l: 'Boldness', v: 'boldness' }, { l: 'Nature', v: 'nature' }, { l: 'Innovation', v: 'innovation' },
          { l: 'Tradition', v: 'tradition' }, { l: 'Freedom', v: 'freedom' }, { l: 'Exclusivity', v: 'exclusivity' }, { l: 'Energy', v: 'energy' }
        ]},
        { key: 'sound', type: 'pills', question: 'How should the name sound?', options: [
          { l: 'In my language', v: 'native' }, { l: 'In English', v: 'english' },
          { l: 'Invented word', v: 'invented' }, { l: "Doesn't matter", v: 'any' }
        ]},
        { key: 'notes', type: 'text', question: 'Anything else? Brands you admire, words to use or avoid (optional)', optional: true, placeholder: 'e.g. I like Nubank and Havaianas; avoid "studio"', maxlength: 200 }
      ],
      // Prompt is built on the server (functions/_lib/naming.js).
      run: function (a, lang) {
        return callNames(this.id, a, lang).then(function (r) { return { kind: 'names', names: r.names, intro: r.intro }; });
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
        return callNames(this.id, a, lang).then(function (r) { return { kind: 'baby-names', names: r.names, intro: r.intro }; });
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
        return callNames(this.id, a, lang).then(function (r) { return { kind: 'names', names: r.names, intro: r.intro }; });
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
        return callNames(this.id, a, lang).then(function (r) { return { kind: 'names', names: r.names, intro: r.intro }; });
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

  // ── Supabase init ──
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
            loadHistory();
            if (state.pendingAction) { var fn = state.pendingAction; state.pendingAction = null; fn(); }
          }
        });
        updateAuthUI();
        if (currentUser) { loadHistory(); }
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
    var historyEmpty = document.getElementById('history-empty');
    if (currentUser) {
      var name = getDisplayName(currentUser);
      if (loginBtn) { loginBtn.textContent = name; loginBtn.classList.add('signed-in'); loginBtn.onclick = null; }
      if (logoutBtn) logoutBtn.style.display = 'inline-flex';
      if (historyEmpty) historyEmpty.style.display = 'none';
    } else {
      if (loginBtn) { loginBtn.textContent = tr('Login'); loginBtn.classList.remove('signed-in'); loginBtn.onclick = function () { openAuth(); return false; }; }
      if (logoutBtn) logoutBtn.style.display = 'none';
      if (historyEmpty) historyEmpty.style.display = 'block';
    }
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
  // Sign-out must finish before the page reloads: reloading at once cancels
  // it and the saved session survives. If the server call fails (offline,
  // expired token), the session is still removed from this browser.
  window.pnLogout = function () {
    var btn = document.getElementById('logout-btn');
    if (btn) btn.disabled = true;
    function clearLocal() {
      try {
        Object.keys(localStorage).forEach(function (k) { if (/^sb-.*-auth-token/.test(k)) localStorage.removeItem(k); });
        sessionStorage.removeItem('pn_chat_state');
      } catch (e) { /* storage blocked: nothing saved there either */ }
    }
    initSupabase()
      .then(function () { return sb.auth.signOut(); })
      .then(function (r) { if (r && r.error) return sb.auth.signOut({ scope: 'local' }); })
      .catch(function () { /* fall through to the local cleanup */ })
      .then(function () { clearLocal(); location.reload(); });
  };

  // ── Thread rendering ──
  function thread() { return document.getElementById('chat-thread'); }

  // After a new message: a gentle scroll that brings it into view. A message
  // taller than the screen (e.g. a list of names) is shown from its start, so
  // it is read from the top instead of landing on its last line.
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function revealMessage(el) {
    var s = document.getElementById('chat-scroll');
    if (!s || !el) return;
    var behavior = reduceMotion ? 'auto' : 'smooth';
    // Leave room for the floating brand bar on small screens.
    var topGap = window.innerWidth <= 860 ? 76 : 16;
    var elTop = el.getBoundingClientRect().top - s.getBoundingClientRect().top + s.scrollTop;
    var toEnd = s.scrollHeight - s.clientHeight;
    var target = Math.min(toEnd, Math.max(0, elTop - topGap));
    if (Math.abs(target - s.scrollTop) < 2) return;
    s.scrollTo({ top: target, behavior: behavior });
  }

  function addBubble(role, node) {
    var wrap = document.createElement('div');
    wrap.className = 'msg ' + role;
    var bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    if (typeof node === 'string') bubble.innerHTML = node; else bubble.appendChild(node);
    wrap.appendChild(bubble);
    thread().appendChild(wrap);
    revealMessage(wrap);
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
      card.className = 'tool-card-chat';
      card.innerHTML =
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
    if (!t) return;
    state.toolId = id;
    state.stepIndex = -1;
    state.answers = {};
    state.signupInviteShown = false;
    // Every tool pick starts a fresh conversation: nothing from an earlier
    // brief (answers, names shown, saved record) carries over.
    state.messages = [];
    state.chatMode = false; state.chatAnswers = null; state.chatAvoid = [];
    state.stepTrail = []; state.ratings = {};
    currentConversationId = null;
    addUserText(t.icon + ' ' + t.label);
    var intro = document.createElement('p');
    intro.textContent = t.intro;
    addBubble('assistant', intro);
    state.messages.push({ role: 'assistant', text: t.intro });
    updateComposerVisibility();
    nextStep();
  }
  window.PN_selectTool = selectTool;

  // ── Guided steps ──
  function currentTool() { return state.toolId ? TOOLS[state.toolId] : null; }

  // Short, varied reactions between questions so the guided chat feels like
  // talking to a person. Picked locally (no AI call, no delay); never the
  // same phrase twice in a row.
  var REACTIONS = {
    pick: ['Good choice!', 'Makes sense.', 'Love that.', "Great — let's go that way.", 'Nice pick.', 'Perfect.'],
    text: ['Got it.', 'Sounds great.', 'Nice — that helps a lot.', 'Love the idea.'],
    skip: ['No problem, moving on.', 'All good — we can skip that.']
  };
  var lastReaction = '';
  function pickReaction(kind) {
    var list = REACTIONS[kind] || REACTIONS.pick;
    var choice = list[Math.floor(Math.random() * list.length)];
    if (choice === lastReaction && list.length > 1) choice = list[(list.indexOf(choice) + 1) % list.length];
    lastReaction = choice;
    return tr(choice);
  }

  function nextStep(reaction) {
    var t = currentTool();
    if (!t) return;
    state.stepIndex++;
    if (state.stepIndex >= t.steps.length) { runGeneration(reaction); return; }
    renderStep(t.steps[state.stepIndex], reaction);
  }

  function reactionNode(text) {
    var r = document.createElement('span');
    r.className = 'step-react';
    r.textContent = text + ' ';
    return r;
  }

  function renderStep(step, reaction) {
    var box = document.createElement('div');
    var q = document.createElement('p');
    q.style.margin = '0 0 10px';
    if (reaction) q.appendChild(reactionNode(reaction));
    q.appendChild(document.createTextNode(step.question));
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
          if (input.checked && step.max && Object.keys(picked).length >= step.max) { input.checked = false; return; }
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
        answerStep(step, keys, labels.join(', ') || (step.max ? tr('(skipped)') : tr('default')));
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

    // Back: undo the previous answer before anything is generated. On the
    // first question it returns to the tool picker.
    var back = document.createElement('button');
    back.type = 'button'; back.className = 'step-back-btn'; back.textContent = tr('← Back');
    back.addEventListener('click', goBack);
    box.appendChild(back);

    var bubble = addBubble('assistant', box);
    state.activeStepBubble = box;
    state.stepTrail = state.stepTrail || [];
    state.stepTrail[state.stepIndex] = { q: bubble.parentNode };
  }

  function goBack() {
    var t = currentTool();
    var i = state.stepIndex;
    if (!t || i < 0) return;
    if (i === 0) { window.PN_newChat(); return; }
    var trail = state.stepTrail || [];
    var prev = trail[i - 1] || {};
    [trail[i] && trail[i].q, prev.q, prev.a].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); });
    delete state.answers[t.steps[i - 1].key];
    // drop the undone answer from the saved transcript
    for (var k = state.messages.length - 1; k >= 0; k--) { if (state.messages[k].role === 'user') { state.messages.splice(k, 1); break; } }
    trail.length = i - 1;
    state.stepIndex = i - 2;
    nextStep();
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
    var answers = thread().querySelectorAll('.msg.user');
    if (state.stepTrail && state.stepTrail[state.stepIndex]) state.stepTrail[state.stepIndex].a = answers[answers.length - 1];
    var empty = value === '' || (Array.isArray(value) && !value.length);
    nextStep(pickReaction(empty ? 'skip' : (step.type === 'text' ? 'text' : 'pick')));
  }

  // ── Generation ──
  // Follow-ups resend the validated answers; the server rebuilds the compact
  // brief from them (functions/_lib/naming.js buildBrief()).
  function runGeneration(reaction) {
    var t = currentTool();
    if (reaction) {
      var lead = document.createElement('p');
      lead.style.margin = '0';
      lead.appendChild(reactionNode(reaction));
      lead.appendChild(document.createTextNode(t.id === 'password' ? tr('Here it comes.') : tr('Give me a second — thinking of names for you…')));
      addBubble('assistant', lead);
    }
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
        rememberSeen(state.toolId, state.chatAvoid);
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
  window.PN_retryTool = function () { state.stepIndex = currentTool().steps.length; runGeneration(); };

  // Business names take two AI steps (~15 s): say what is happening so the
  // wait reads as work being done, not as a frozen chat.
  var PROGRESS = ['Understanding your business…', 'Exploring directions for the name…', 'Brainstorming candidates…', 'Picking the strongest ones…'];
  function thinkingNode() {
    var wrap = document.createElement('div');
    var d = document.createElement('div');
    d.className = 'thinking'; d.innerHTML = '<span></span><span></span><span></span>';
    wrap.appendChild(d);
    if (state.toolId === 'business') {
      var label = document.createElement('span');
      label.className = 'thinking-label';
      label.textContent = tr(PROGRESS[0]);
      wrap.appendChild(label);
      var k = 0;
      var timer = setInterval(function () {
        if (!wrap.isConnected) { clearInterval(timer); return; }
        k = Math.min(k + 1, PROGRESS.length - 1);
        label.textContent = tr(PROGRESS[k]);
      }, 4000);
    }
    return wrap;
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
    if (res.intro) {
      var introP = document.createElement('p');
      introP.className = 'names-intro';
      introP.textContent = res.intro;
      wrap.appendChild(introP);
    }
    var grid = document.createElement('div');
    grid.className = 'names-grid-chat';
    // Domain check (official registries, see functions/check-domain.js) and
    // the partner buttons are shown only for business and project names.
    var showDomainCheck = (state.toolId === 'business' || state.toolId === 'project');
    (res.names || []).forEach(function (item) {
      var card = document.createElement('div');
      card.className = 'name-card-chat';
      var extra = '';
      if (res.kind === 'baby-names') {
        extra = '<span class="nc-badge">' + escapeHtml(tr(item.gender)) + '</span><div class="nc-origin">' + escapeHtml(item.origin || '') + '</div>' + (item.trending ? '<span class="nc-trending">' + tr('🔥 Trending') + '</span>' : '');
      }
      if (showDomainCheck) {
        extra += '<button type="button" class="nc-domain-btn" aria-label="' + escapeHtml(tr('See domains for {name}', { name: item.name })) + '">🌐 ' + tr('Domain') + '</button>';
      }
      var domBtn = '';
      if (showDomainCheck) { domBtn = extra; extra = ''; }
      if (item.territory) extra = '<span class="nc-territory">' + escapeHtml(item.territory) + '</span>' + extra;
      // "[Sobrenome] Advogados": a structure to fill in, not a name to rate or register.
      var isTemplate = /\[/.test(item.name);
      if (isTemplate) domBtn = '';
      var rateRow = state.toolId === 'business' && !isTemplate
        ? '<div class="nc-rate" role="group" aria-label="' + escapeHtml(tr('Rate {name}', { name: item.name })) + '">'
          + RATES.map(function (r) { return '<button type="button" data-rate="' + r.v + '" aria-pressed="false" title="' + escapeHtml(tr(r.l)) + '">' + r.icon + ' <span>' + tr(r.l) + '</span></button>'; }).join('')
          + '</div>'
        : '';
      card.innerHTML = '<span class="nc-copy">' + tr('Copy') + '</span>' + extra + '<div class="nc-name">' + escapeHtml(item.name) + '</div>' + (item.storefront ? '<div class="nc-storefront">' + escapeHtml(tr('On the sign: {name}', { name: item.storefront })) + '</div>' : '') + '<div class="nc-hint">' + escapeHtml(item.hint || item.meaning || '') + '</div>' + domBtn + rateRow;
      card.querySelectorAll('.nc-rate button').forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          var v = b.getAttribute('data-rate');
          state.ratings = state.ratings || {};
          if (state.ratings[item.name] === v) delete state.ratings[item.name]; else state.ratings[item.name] = v;
          card.querySelectorAll('.nc-rate button').forEach(function (o) {
            var on = state.ratings[item.name] === o.getAttribute('data-rate');
            o.classList.toggle('on', on); o.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
        });
      });
      card.addEventListener('click', function () {
        navigator.clipboard.writeText(item.name);
        card.classList.add('copied');
        card.querySelector('.nc-copy').textContent = tr('Copied!');
        setTimeout(function () { card.classList.remove('copied'); card.querySelector('.nc-copy').textContent = tr('Copy'); }, 1500);
      });
      if (showDomainCheck && !isTemplate) {
        card.querySelector('.nc-domain-btn').addEventListener('click', function (e) {
          e.stopPropagation();
          showDomains(item.name, true);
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
    var domainPanel = null;
    if (showDomainCheck && res.names && res.names[0]) {
      domainPanel = document.createElement('div');
      domainPanel.className = 'domain-panel';
      domainPanel.setAttribute('aria-live', 'polite');
      wrap.appendChild(domainPanel);
    }
    var restart = document.createElement('div');
    restart.innerHTML = restartRow();
    wrap.appendChild(restart);
    addBubble('assistant', wrap);
    // The panel shows the top name right away; the 🌐 on any card switches it.
    function showDomains(name, scroll) {
      renderDomainPanel(domainPanel, name, res.names);
      if (scroll) domainPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (domainPanel) showDomains(res.names[0].name, false);
  }

  // ── Domain availability (Business/Project names only) ──
  // The server asks the official registries (Verisign for .com, Registro.br
  // for .com.br). Three honest states: free, taken, or "could not check".
  // Partner buttons come from partners.js; only partners with an affiliate
  // link are shown, always with the disclosure line.
  var _domCache = {};
  function domainTlds() { return LANG === 'pt' ? ['com', 'com.br'] : ['com']; }

  function fetchDomains(name) {
    var key = name.toLowerCase() + '|' + domainTlds().join(',');
    if (_domCache[key]) return _domCache[key];
    var p = fetch('/api/check-domain?name=' + encodeURIComponent(name) + '&tlds=' + domainTlds().join(','))
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) { return d.results || []; });
    _domCache[key] = p;
    setTimeout(function () { delete _domCache[key]; }, 300000); // 5 min
    p.catch(function () { delete _domCache[key]; });
    return p;
  }

  function partnerLinks(tld, domain) {
    var list = (window.PN_PARTNERS && window.PN_PARTNERS[tld]) || [];
    return list.filter(function (p) { return p.affiliate; }).map(function (p) {
      var search = p.search.replace('{domain}', domain);
      return { name: p.name, url: p.affiliate.replace('{url}', encodeURIComponent(search)) };
    });
  }

  var _dpSeq = 0;
  // Strip a TLD the user may have typed: "meunome.com.br" -> "meunome".
  function baseName(text) { return String(text || '').trim().replace(/\.(com\.br|com|net|org|br)\s*$/i, ''); }

  // The panel lets the user pick any generated name, or type their own, and
  // always ends in a partner search for exactly that domain.
  function renderDomainPanel(panel, name, names) {
    if (!panel) return;
    if (!panel._list) buildDomainPanel(panel, names || []);
    var opt = Array.prototype.find.call(panel._select.options, function (o) { return o.value === name; });
    panel._select.value = opt ? name : '';
    if (opt) panel._input.value = '';
    checkDomainsInto(panel, name);
  }

  function buildDomainPanel(panel, names) {
    var id = 'dp' + (++_dpSeq);
    panel.innerHTML = '';
    var title = document.createElement('p');
    title.className = 'dp-title';
    title.textContent = tr('Check the domain of the name you like');
    var pick = document.createElement('div');
    pick.className = 'dp-pick';
    var selWrap = document.createElement('div');
    var selLab = document.createElement('label');
    selLab.htmlFor = id + '-sel'; selLab.textContent = tr('Name');
    var sel = document.createElement('select');
    sel.id = id + '-sel';
    names.forEach(function (n) { var o = document.createElement('option'); o.value = n.name; o.textContent = n.name; sel.appendChild(o); });
    var other = document.createElement('option'); other.value = ''; other.textContent = tr('Another name…'); other.disabled = true; other.hidden = true;
    sel.appendChild(other);
    sel.addEventListener('change', function () { if (sel.value) { input.value = ''; checkDomainsInto(panel, sel.value); } });
    selWrap.appendChild(selLab); selWrap.appendChild(sel);
    var form = document.createElement('form');
    var inLab = document.createElement('label');
    inLab.htmlFor = id + '-in'; inLab.textContent = tr('Or type your own');
    var row = document.createElement('div');
    row.className = 'dp-own';
    var input = document.createElement('input');
    input.id = id + '-in'; input.type = 'text'; input.maxLength = 63; input.autocomplete = 'off';
    input.setAttribute('autocapitalize', 'off'); input.spellcheck = false;
    input.placeholder = tr('e.g. mybrand');
    var go = document.createElement('button');
    go.type = 'submit'; go.textContent = tr('Check');
    row.appendChild(input); row.appendChild(go);
    form.appendChild(inLab); form.appendChild(row);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var typed = baseName(input.value);
      if (typed.replace(/[^a-z0-9]/gi, '').length < 2) { input.focus(); return; }
      sel.value = '';
      checkDomainsInto(panel, typed);
    });
    pick.appendChild(selWrap); pick.appendChild(form);
    var list = document.createElement('ul');
    list.className = 'dp-list';
    list.setAttribute('aria-live', 'polite');
    var note = document.createElement('p');
    note.className = 'dp-note';
    note.hidden = true;
    note.textContent = tr('Partner links: we may earn a commission, at no extra cost to you.');
    panel.appendChild(title); panel.appendChild(pick); panel.appendChild(list); panel.appendChild(note);
    panel._list = list; panel._select = sel; panel._input = input; panel._note = note;
  }

  function checkDomainsInto(panel, name) {
    var list = panel._list;
    panel.dataset.name = name;
    list.innerHTML = '';
    var waiting = document.createElement('li');
    waiting.className = 'dp-row checking';
    waiting.textContent = tr('Checking with the official registries…');
    list.appendChild(waiting);

    fetchDomains(name).then(function (results) {
      if (panel.dataset.name !== name) return; // the user picked another name meanwhile
      list.innerHTML = '';
      var anyPartner = false;
      results.forEach(function (r) {
        var li = document.createElement('li');
        li.className = 'dp-row ' + r.status;
        var dom = document.createElement('span');
        dom.className = 'dp-domain';
        dom.textContent = r.domain;
        var st = document.createElement('span');
        st.className = 'dp-status';
        st.textContent = r.status === 'free' ? '✓ ' + tr('Available')
          : r.status === 'taken' ? '✕ ' + tr('Already has an owner')
          : '? ' + tr('Could not check right now');
        li.appendChild(dom); li.appendChild(st);
        // Every state ends in a partner search for this exact domain: register
        // it, check it there, or see the partner's alternatives when taken.
        var links = partnerLinks(r.tld, r.domain);
        if (links.length) {
          anyPartner = true;
          var buy = document.createElement('span');
          buy.className = 'dp-buy';
          links.forEach(function (l) {
            var a = document.createElement('a');
            a.href = l.url; a.target = '_blank'; a.rel = 'sponsored noopener';
            a.textContent = r.status === 'free' ? tr('Register at {partner}', { partner: l.name })
              : r.status === 'taken' ? tr('See alternatives at {partner}', { partner: l.name })
              : tr('Check at {partner}', { partner: l.name });
            if (r.status === 'taken') a.className = 'alt';
            a.setAttribute('aria-label', a.textContent + ': ' + r.domain + ' ' + tr('(opens in a new tab)'));
            buy.appendChild(a);
          });
          li.appendChild(buy);
        }
        list.appendChild(li);
      });
      panel._note.hidden = !anyPartner;
    }).catch(function () {
      if (panel.dataset.name !== name) return;
      list.innerHTML = '';
      var li = document.createElement('li');
      li.className = 'dp-row unknown';
      li.textContent = tr('Could not check domains right now. Please try again in a moment.');
      list.appendChild(li);
    });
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
  // Good / OK / Bad on each business name. Sent with every follow-up so the
  // next batch learns from what the client liked and disliked.
  var RATES = [{ v: 'good', l: 'Good', icon: '👍' }, { v: 'ok', l: 'OK', icon: '😐' }, { v: 'bad', l: 'Bad', icon: '👎' }];
  function ratingLists() {
    var out = { good: [], ok: [], bad: [] };
    Object.keys(state.ratings || {}).forEach(function (name) { var v = state.ratings[name]; if (out[v]) out[v].push(name); });
    return out;
  }

  window.PN_newChat = function () {
    state.ratings = {};
    state.toolId = null; state.stepIndex = -1; state.answers = {}; state.messages = [];
    state.chatMode = false; state.chatAnswers = null; state.chatAvoid = [];
    state.signupInviteShown = false; state.stepTrail = [];
    currentConversationId = null; // a new chat never overwrites the previous one
    renderWelcome();
  };

  // ── Open-ended follow-up chat for the 4 name tools (not password) ──
  // Powers "give me more", "shorter", chip taps, etc. after the first batch
  // — see functions/chat-continue.js for the server side of this.
  var NameChat = {
    followUp: function (text) {
      var toolId = state.toolId;
      addUserText(text);
      var thinking = addBubble('assistant', thinkingNode());
      fetch('/api/chat-continue', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: toolId, answers: state.chatAnswers || {}, avoidNames: state.chatAvoid, request: text, lang: LANG, ratings: ratingLists() })
      }).then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'HTTP ' + r.status); return d; }); })
        .then(function (data) {
          thinking.parentNode.remove();
          var names = data.names;
          if (!names || !names.length) throw new Error('No names returned');
          var kind = toolId === 'baby' ? 'baby-names' : 'names';
          var shown = names.map(function (n) { return n.name; });
          // The message described a different business / gender: the
          // conversation now follows the new brief, so later chips
          // ("shorter ones"…) refine the new one, not the old one.
          if (data.brief && state.chatAnswers) {
            Object.assign(state.chatAnswers, data.brief);
            state.chatAvoid = [];
          }
          state.chatAvoid = state.chatAvoid.concat(shown).slice(-60);
          rememberSeen(toolId, shown);
          renderResult({ kind: kind, names: names, intro: data.intro || '' });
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
    // Every tool is free to use without an account.
    if (!state.toolId) {
      addUserText(text);
      var hint = document.createElement('div');
      hint.innerHTML = tr("Pick a tool above and I'll guide you step by step ↑") + ' <div class="tool-grid" id="tool-grid-inline"></div>';
      addBubble('assistant', hint);
      var grid = document.getElementById('tool-grid-inline');
      Object.keys(TOOLS).forEach(function (id) {
        var t = TOOLS[id];
        var card = document.createElement('button');
        card.type = 'button'; card.className = 'tool-card-chat';
        card.innerHTML = '<span class="tcc-icon">' + t.icon + '</span><span class="tcc-name">' + t.label + '</span>';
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

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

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
      renderWelcome();
      if (state.toolId && TOOLS[state.toolId]) { nextStep(); }

      var params = new URLSearchParams(location.search);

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

