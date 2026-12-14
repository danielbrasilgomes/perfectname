// FAQ page: renders public/faq-data.js in the visitor's language and runs the
// help assistant, which answers only from that text (functions/help-chat.js).
(function () {
  'use strict';
  var LANG = (window.PN_I18N && window.PN_I18N.lang) || 'en';
  var DATA = window.PN_FAQ[LANG] || window.PN_FAQ.en;
  var UI = DATA.ui;
  var MAX_TURNS = 6;          // questions per conversation (the server enforces it too)
  var loadedAt = Date.now();
  var turns = [];
  var byId = {};
  DATA.items.forEach(function (it) { byId[it.id] = it; });

  function $(id) { return document.getElementById(id); }

  // Text with e-mail addresses turned into mailto links (no innerHTML).
  function richText(parent, text) {
    String(text).split(/([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/).forEach(function (part, i) {
      if (i % 2) {
        var a = document.createElement('a');
        a.href = 'mailto:' + part; a.textContent = part;
        parent.appendChild(a);
      } else if (part) {
        parent.appendChild(document.createTextNode(part));
      }
    });
  }

  // ── Page text ──
  document.title = UI.metaTitle;
  var meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute('content', UI.metaDescription);
  $('faq-title').textContent = UI.title;
  $('faq-intro').textContent = UI.intro;
  $('faq-back').textContent = UI.back;
  $('help-title').textContent = UI.askTitle;
  $('help-label').textContent = UI.label;
  $('help-q').placeholder = UI.placeholder;
  $('help-send').textContent = UI.send;
  $('help-note').textContent = UI.disclaimer;

  // ── Questions ──
  var list = $('faq-list');
  DATA.items.forEach(function (it) {
    var d = document.createElement('details');
    d.className = 'faq-item';
    d.id = 'q-' + it.id;
    var s = document.createElement('summary');
    s.textContent = it.q;
    var p = document.createElement('p');
    richText(p, it.a);
    d.appendChild(s); d.appendChild(p);
    list.appendChild(d);
  });

  // Structured data for search engines (FAQPage), in the shown language.
  var ld = document.createElement('script');
  ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: DATA.items.map(function (it) {
      return { '@type': 'Question', name: it.q, acceptedAnswer: { '@type': 'Answer', text: it.a } };
    }),
  });
  document.head.appendChild(ld);

  function openItem(id) {
    var d = $('q-' + id);
    if (!d) return;
    d.open = true;
    d.scrollIntoView({ behavior: 'smooth', block: 'start' });
    d.classList.add('flash');
    setTimeout(function () { d.classList.remove('flash'); }, 1600);
    d.querySelector('summary').focus({ preventScroll: true });
  }
  if (location.hash.indexOf('#q-') === 0) openItem(location.hash.slice(3));

  // ── Help assistant ──
  var log = $('help-log');
  function bubble(kind, text) {
    var b = document.createElement('div');
    b.className = 'help-msg ' + kind;
    richText(b, text);
    log.appendChild(b);
    return b;
  }
  function addRefs(b, ids) {
    var refs = (ids || []).filter(function (id) { return byId[id]; });
    if (!refs.length) return;
    var box = document.createElement('div');
    box.className = 'help-refs';
    box.appendChild(document.createTextNode(UI.related));
    var ul = document.createElement('ul');
    refs.forEach(function (id) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#q-' + id;
      a.textContent = byId[id].q;
      a.addEventListener('click', function (e) { e.preventDefault(); window.history.replaceState(null, '', '#q-' + id); openItem(id); });
      li.appendChild(a); ul.appendChild(li);
    });
    box.appendChild(ul);
    b.appendChild(box);
  }

  var form = $('help-form');
  var input = $('help-q');
  var send = $('help-send');
  function userTurns() { return turns.filter(function (m) { return m.role === 'user'; }).length; }
  function lockIfDone() {
    if (userTurns() < MAX_TURNS) return false;
    input.disabled = true; send.disabled = true;
    bubble('bot', UI.limit);
    return true;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = input.value.trim().slice(0, 300);
    if (!q || send.disabled) return;
    input.value = '';
    bubble('user', q);
    turns.push({ role: 'user', content: q });
    var wait = bubble('bot wait', UI.thinking);
    send.disabled = true;

    fetch('/api/help-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang: LANG, messages: turns, website: $('help-website').value, elapsedMs: Date.now() - loadedAt }),
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        wait.remove();
        if (!res.ok || !res.d.answer) throw new Error('unavailable');
        var b = bubble('bot', res.d.answer);
        addRefs(b, res.d.faq);
        turns.push({ role: 'assistant', content: res.d.answer });
      })
      .catch(function () {
        if (wait.parentNode) wait.remove();
        turns.pop(); // the question was not answered; it does not use a turn
        bubble('bot', UI.busy);
      })
      .then(function () {
        if (!lockIfDone()) { send.disabled = false; input.focus(); }
      });
  });
})();
