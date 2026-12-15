// ── PerfectName shared utilities ──

// ── AI ──
// The browser only sends the user's answers. Prompts, validation, rate
// limiting and output parsing all happen on the server
// (functions/generate-names.js + functions/_lib/naming.js).
// Names this browser has already been shown per tool (last 40). Sent with
// each new request so a fresh start never repeats an earlier batch.
function getSeen(tool) {
  try { var v = JSON.parse(localStorage.getItem('pn_seen_' + tool) || '[]'); return Array.isArray(v) ? v.slice(-40) : []; } catch (e) { return []; }
}
function rememberSeen(tool, names) {
  try { localStorage.setItem('pn_seen_' + tool, JSON.stringify(getSeen(tool).concat(names || []).slice(-40))); } catch (e) {}
}

async function callNames(tool, answers, lang) {
  var res = await fetch('/api/generate-names', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tool: tool, answers: answers, lang: lang, avoidNames: getSeen(tool) })
  });
  var data = {};
  try { data = await res.json(); } catch (e) {}
  if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
  return { intro: data.intro || '', names: data.names || [] };
}

// ── PILLS ──
// pnPill: chamada via onclick="pnPill(this)" em cada botão pill.
// O container .pills deve ter data-pill-var="_nomeVariavelGlobal".
function pnPill(el) {
  // Subir até encontrar o container .pills
  var container = el.parentNode;
  while (container && !container.classList.contains('pills')) {
    container = container.parentNode;
  }
  if (!container) return;

  // Desativar todos os pills do container
  var all = container.querySelectorAll('.pill');
  for (var i = 0; i < all.length; i++) {
    all[i].classList.remove('active');
    all[i].style.background  = '';
    all[i].style.color       = '';
    all[i].style.borderColor = '';
    all[i].style.fontWeight  = '';
  }

  // Ativar o clicado com cor roxa garantida
  el.classList.add('active');
  el.style.background  = '#4F46E5';
  el.style.color       = '#ffffff';
  el.style.borderColor = '#4F46E5';
  el.style.fontWeight  = '600';

  // Salvar valor na variável global indicada pelo container
  var varName = container.getAttribute('data-pill-var');
  var value   = el.getAttribute('data-value') || el.textContent.trim();
  if (varName) {
    try { window[varName] = value; } catch(e) {}
  }
}

// Ativa visualmente o pill .active inicial ao carregar
function pnPillsInit(containerId) {
  var container = document.getElementById(containerId);
  if (!container) return;
  var active = container.querySelector('.pill.active');
  if (active) {
    active.style.background  = '#4F46E5';
    active.style.color       = '#ffffff';
    active.style.borderColor = '#4F46E5';
    active.style.fontWeight  = '600';
  }
}

// Compatibilidade com código legado
function pickPill(el, value, type) { pnPill(el); }
function initPills(containerId, callback) { pnPillsInit(containerId); }

// ── CLIPBOARD ──
function copyToClipboard(card, text) {
  navigator.clipboard.writeText(text).then(function() {
    card.classList.add('copied');
    var badge = card.querySelector('.copy-badge');
    if (badge) badge.textContent = 'Copied!';
    setTimeout(function() {
      card.classList.remove('copied');
      if (badge) badge.textContent = 'Copy';
    }, 1800);
  });
}

// ── FAQ ── idempotente via [data-faq-ready]
function initFAQ() {
  var btns = document.querySelectorAll('.faq-q:not([data-faq-ready])');
  for (var i = 0; i < btns.length; i++) {
    (function(btn) {
      btn.setAttribute('data-faq-ready', '1');
      btn.addEventListener('click', function() {
        var item   = btn.closest('.faq-item');
        var isOpen = item.classList.contains('open');
        var all    = document.querySelectorAll('.faq-item');
        for (var j = 0; j < all.length; j++) all[j].classList.remove('open');
        if (!isOpen) item.classList.add('open');
      });
    })(btns[i]);
  }
}

// Auto-inicializa FAQ em todas as páginas
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFAQ);
} else {
  initFAQ();
}

// ── UI HELPERS ──
function setLoading(show) {
  var el = document.getElementById('loading');
  if (el) el.classList.toggle('show', !!show);
  var btn = document.getElementById('genBtn');
  if (btn) btn.disabled = !!show;
}
function showResults() {
  var r = document.getElementById('results'); if (r) r.classList.add('show');
  var a = document.getElementById('aff');     if (a) a.classList.add('show');
}
function hideResults() {
  var r = document.getElementById('results'); if (r) r.classList.remove('show');
  var a = document.getElementById('aff');     if (a) a.classList.remove('show');
  var g = document.getElementById('grid');    if (g) g.innerHTML = '';
}
function showError(msg) {
  var el = document.getElementById('err');
  if (el) { el.textContent = msg || 'Something went wrong. Please try again.'; el.classList.add('show'); }
}
function hideError() {
  var el = document.getElementById('err'); if (el) el.classList.remove('show');
}
function makeNameCard(name, hint) {
  var card  = document.createElement('div');  card.className = 'name-card';
  var badge = document.createElement('span'); badge.className = 'copy-badge'; badge.textContent = 'Copy';
  var n     = document.createElement('div');  n.className = 'n'; n.textContent = name;
  var h     = document.createElement('div');  h.className = 'h'; h.textContent = hint;
  card.appendChild(badge); card.appendChild(n); card.appendChild(h);
  card.addEventListener('click', function() { copyToClipboard(card, name); });
  return card;
}
