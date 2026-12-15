/* مساعد الموقع — ويدجت عايم (مولّد من قالب واحد)
   الإجابات من Gemini عبر وسيط Apps Script، ولو الوسيط وقع بيرجع للبحث المحلي في محتوى الموقع. */
(function () {
  'use strict';

  var C = {
  "site": "mizan",
  "endpoint": "https://script.google.com/macros/s/AKfycbxkGXn_EiSAMazoupqMXaziXm1fAynqWAJLkykjrFM-lbs1oxygzWJWPXq8lvGlWgBl/exec",
  "accent": "#1B4B8F",
  "ar": {
    "fab": "مساعد ميزان",
    "title": "مساعد ميزان",
    "sub": "اسأل عن مفهوم أو سؤال محاسبي",
    "placeholder": "اكتب سؤالك…",
    "send": "إرسال",
    "close": "إغلاق",
    "intro": "أهلاً. اسألني عن أي مفهوم محاسبي أو سؤال في بنك الأسئلة، وأنا أشرحلك ببساطة وأدلك على الملخص أو القسم المناسب.",
    "quick": [
      "إيه معادلة المحاسبة؟",
      "الفرق بين القيد البسيط والمركب",
      "إيه هي قيود التسوية؟",
      "إزاي أعمل قائمة المركز المالي؟",
      "الفرق بين الاستحقاق والأساس النقدي",
      "إيه هو مجمع الإهلاك؟"
    ],
    "offline": "المساعد الذكي مش متاح دلوقتي، فالإجابة دي من محتوى الموقع:",
    "nothing": "مالقيتش إجابة مؤكدة في الموقع. جرّب تصيغ السؤال بطريقة تانية.",
    "rate": "وصلت لحد الرسائل دلوقتي. جرب بعد شوية.",
    "srcLabel": "المصدر",
    "localTag": "إجابة من الموقع",
    "foot": "شرح تعليمي. راجع المعايير أو مستشارك قبل التطبيق العملي."
  },
  "en": {
    "fab": "Mizan assistant",
    "title": "Mizan assistant",
    "sub": "Ask about an accounting concept or question",
    "placeholder": "Write your question…",
    "send": "Send",
    "close": "Close",
    "intro": "Hi. Ask me about any accounting concept or a question in the bank, and I'll explain it simply and point you to the right note or section.",
    "quick": [
      "What is the accounting equation?",
      "Simple vs compound journal entry",
      "What are adjusting entries?",
      "How do I build a statement of financial position?",
      "Accrual vs cash basis",
      "What is accumulated depreciation?"
    ],
    "offline": "The smart assistant is not reachable right now, so this answer comes from the site content:",
    "nothing": "I could not find a sure answer on the site. Try rephrasing the question.",
    "rate": "Too many messages for now. Try again shortly.",
    "srcLabel": "Source",
    "localTag": "Answered from the site",
    "foot": "Educational explanation. Check the standards or your advisor before applying."
  }
};

  var SELF = document.currentScript && document.currentScript.src;
  if (!SELF) {
    var all = document.getElementsByTagName('script');
    for (var i = all.length - 1; i >= 0; i--) {
      if (/assistant\/widget\.js/.test(all[i].src)) { SELF = all[i].src; break; }
    }
  }
  var BASE = SELF ? SELF.replace(/assistant\/widget\.js.*$/, '') : '';
  var EN = (document.documentElement.lang || 'ar').toLowerCase().indexOf('en') === 0;
  var T = EN ? C.en : C.ar;
  T.btn = T.btn || (EN ? 'Ask' : 'مساعد');
  var ACCENT = C.accent || '#0F172A';

  /* ---------- style ---------- */
  var CSS = [
    '.mz-navbtn{display:inline-flex;align-items:center;gap:6px;background:' + ACCENT + ';color:#fff;border:0;border-radius:999px;',
    'padding:7px 13px;font:600 13px/1 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;cursor:pointer;flex:0 0 auto;',
    'white-space:nowrap;margin-inline-end:auto;order:-1;box-shadow:none}',
    '.mz-navbtn:hover{filter:brightness(1.08)}',
    '.mz-navbtn svg{flex:0 0 auto}',
    '.mz-navbtn.mz-float{position:fixed;left:12px;top:12px;z-index:9000;box-shadow:0 6px 18px rgba(15,23,42,.25)}',
    '.mz-panel{position:fixed;z-index:9001;width:370px;max-width:calc(100vw - 16px);height:480px;max-height:calc(100vh - 120px);',
    'background:#fff;border:1px solid #E3E0D5;border-radius:16px;box-shadow:0 18px 50px rgba(15,23,42,.24);display:none;flex-direction:column;overflow:hidden;direction:inherit}',
    '.mz-panel.on{display:flex}',
    '.mz-inline{position:static;display:flex;width:100%;max-width:none;height:560px;max-height:none;box-shadow:none;border-radius:14px}',
    '.mz-hd{background:' + ACCENT + ';color:#fff;padding:12px 14px;display:flex;align-items:center;gap:10px}',
    '.mz-hd .mz-dot{width:9px;height:9px;border-radius:50%;background:#3FBF7F;flex:0 0 auto}',
    '.mz-hd .mz-tt{flex:1;min-width:0}',
    '.mz-hd .mz-tt b{display:block;font:700 15px/1.3 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif}',
    '.mz-hd .mz-tt small{display:block;color:rgba(255,255,255,.72);font:400 12px/1.4 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;margin-top:2px}',
    '.mz-hd button{background:transparent;border:1px solid rgba(255,255,255,.22);color:#fff;border-radius:8px;width:30px;height:30px;cursor:pointer;font-size:15px;line-height:1}',
    '.mz-log{flex:1;overflow-y:auto;padding:14px;background:#FCFBF6;display:flex;flex-direction:column;gap:10px;direction:inherit}',
    '.mz-m{max-width:88%;padding:10px 12px;border-radius:12px;font:400 14.5px/1.7 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;white-space:pre-wrap;word-break:break-word}',
    '.mz-m.a{background:#fff;border:1px solid #E3E0D5;align-self:flex-start;color:#16202F}',
    '.mz-m.u{background:' + ACCENT + ';color:#fff;align-self:flex-end}',
    '.mz-m a{color:#0B6B4F;text-decoration:underline}',
    '.mz-src{margin-top:6px;font:400 12px/1.5 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#5A6472}',
    '.mz-src a{color:#0B6B4F}',
    '.mz-tag{display:inline-block;margin-top:6px;font:600 11px/1 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#7A4A00;background:#FFF6E8;border:1px solid #F0D3A3;border-radius:6px;padding:4px 6px}',
    '.mz-quick{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 8px;background:#FCFBF6}',
    '.mz-quick button{background:#fff;border:1px solid #E3E0D5;border-radius:999px;padding:7px 11px;font:500 12.5px/1 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#16202F;cursor:pointer}',
    '.mz-quick button:hover{border-color:' + ACCENT + '}',
    '.mz-typing{display:flex;gap:4px;align-self:flex-start;background:#fff;border:1px solid #E3E0D5;border-radius:12px;padding:12px}',
    '.mz-typing i{width:6px;height:6px;border-radius:50%;background:#8A93A5;animation:mzbl 1.1s infinite}',
    '.mz-typing i:nth-child(2){animation-delay:.18s}.mz-typing i:nth-child(3){animation-delay:.36s}',
    '@keyframes mzbl{0%,60%,100%{opacity:.25}30%{opacity:1}}',
    '.mz-form{display:flex;gap:8px;padding:10px;border-top:1px solid #E3E0D5;background:#fff;align-items:flex-end}',
    '.mz-form textarea{flex:1;resize:none;min-height:42px;max-height:110px;border:1px solid #D8D3C4;border-radius:10px;padding:10px 12px;font:400 14px/1.5 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#16202F;background:#fff}',
    '.mz-form button{background:' + ACCENT + ';color:#fff;border:0;border-radius:10px;padding:0 16px;height:42px;font:600 14px/1 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;cursor:pointer}',
    '.mz-form button[disabled]{opacity:.5;cursor:default}',
    '.mz-foot{font:400 11px/1.4 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#7B8494;padding:0 12px 8px;background:#fff;text-align:center}',
    '@media(max-width:420px){.mz-navbtn{padding:7px 10px;font-size:12px}.mz-navbtn span{display:none}',
    '.mz-panel{left:8px!important;right:8px!important;width:auto!important;height:56vh!important;max-height:56vh!important}}'
  ].join('');

  var style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  var PAGES = null;
  function pageOk(u) {
    if (!PAGES) return false;
    u = String(u || '').replace(/^\.\//, '').replace(/^\//, '');
    return PAGES.indexOf(u) >= 0;
  }
  function linkify(s) {
    s = String(s || '').replace(/<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, function (m, href, txt) {
      txt = String(txt).replace(/<[^>]*>/g, '').trim();
      href = String(href).trim();
      return /^(?:[\w\-]+\/)*[\w\-]+\.html$/.test(href) ? '[' + txt + '](' + href + ')' : txt;
    });
    s = s.replace(/<br\s*\/?>/gi, '\n').replace(/<\/?(?:b|strong|i|em|p|div|span|ul|ol|li)\s*>/gi, '');
    var h = esc(s);
    h = h.replace(/\[([^\]\n]{1,80})\]\(((?:[\w\-]+\/)*[\w\-]+\.html)\)/g, function (m, txt, href) {
      return pageOk(href) ? '<a href="' + BASE + href + '">' + txt + '</a>' : txt;
    });
    h = h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    h = h.replace(/(^|[\s(])((?:[\w\-]+\/)*[\w\-]+\.html)(?=[\s).,،؛:]|$)/g, function (m, p1, p2) {
      return p1 + (pageOk(p2) ? '<a href="' + BASE + p2 + '">' + p2 + '</a>' : p2);
    });
    h = h.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, function (m, p1, p2) {
      return p1 + '<a href="' + p2 + '" target="_blank" rel="noopener">' + p2 + '</a>';
    });
    return h;
  }

  var STOP = {};
  ('في من على عن الى الي او و هل ايه إيه كيف ازاي إزاي انا أنا هو هي دي ده هذا هذه دا عايز عاوز ممكن لو كان كانت مش مفيش ان أن مع بعد قبل كل بعض ليه ليش ايش وشو the and for with what how is are do i my to of a an in on it that this').split(' ').forEach(function (w) { STOP[w] = 1; });

  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647')
      .replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A')
      .replace(/[^\w\u0600-\u06FF]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function tokens(q) {
    return norm(q).split(' ').filter(function (t) { return (t.length > 1 || /^\d+$/.test(t)) && !STOP[t]; });
  }

  var idx = null;
  var IDX_URL = BASE + 'assistant/index-' + (EN ? 'en' : 'ar') + '.json';
  var IDX_KEY = 'mz-idx-' + C.site + '-' + (EN ? 'en' : 'ar');
  function loadIndex(cb) {
    if (idx) return cb(idx);
    try {
      var c = localStorage.getItem(IDX_KEY);
      if (c) { idx = JSON.parse(c); return cb(idx); }
    } catch (e) {}
    fetch(IDX_URL, { cache: 'force-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.items) {
          idx = d;
          var pu = {}, pl = [];
          for (var q2 = 0; q2 < d.items.length; q2++) {
            var uu = d.items[q2].u;
            if (!uu || pu[uu]) continue;
            if (!EN && uu.indexOf('en/') === 0) continue;
            pu[uu] = 1; pl.push(uu);
          }
          PAGES = pl;
          try { localStorage.setItem(IDX_KEY, JSON.stringify(d)); } catch (e) {}
        }
        cb(idx);
      })
      .catch(function () { cb(null); });
  }

  function search(q, n) {
    if (!idx || !idx.items) return [];
    var ts = tokens(q);
    if (!ts.length) return [];
    var scored = [];
    for (var i = 0; i < idx.items.length; i++) {
      var it = idx.items[i];
      var body = norm(it.x), head = norm(it.g || ''), title = norm(it.t || '');
      var sc = 0;
      for (var j = 0; j < ts.length; j++) {
        var t = ts[j];
        if (body.indexOf(t) >= 0) sc += 1;
        if (head.indexOf(t) >= 0) sc += 2;
        if (title.indexOf(t) >= 0) sc += 1;
      }
      if (sc >= 2) scored.push({ sc: sc, it: it });
    }
    var phrase = norm(q);
    if (phrase.length > 6) {
      for (var p2 = 0; p2 < scored.length; p2++) {
        if (norm(scored[p2].it.x + ' ' + (scored[p2].it.g || '')).indexOf(phrase) >= 0) scored[p2].sc += 6;
      }
    }
    scored.sort(function (a, b) { return b.sc - a.sc; });
    var out = [], seen = {};
    for (var k = 0; k < scored.length && out.length < (n || 3); k++) {
      var it2 = scored[k].it;
      if (seen[it2.u + it2.x.slice(0, 40)]) continue;
      seen[it2.u + it2.x.slice(0, 40)] = 1;
      out.push(it2);
    }
    return out;
  }

  /* ---------- state ---------- */
  var msgs = [];
  var busy = false;
  try {
    var saved = sessionStorage.getItem('mz-chat-' + C.site);
    if (saved) msgs = JSON.parse(saved) || [];
  } catch (e) {}
  function persist() {
    try { sessionStorage.setItem('mz-chat-' + C.site, JSON.stringify(msgs.slice(-24))); } catch (e) {}
  }
  function cid() {
    try {
      var k = localStorage.getItem('mz-cid-' + C.site);
      if (!k) {
        k = 'c' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        localStorage.setItem('mz-cid-' + C.site, k);
      }
      return k;
    } catch (e) { return 'anon'; }
  }

  /* ---------- build UI ---------- */
  var inlineHost = document.getElementById('monjez-assistant-inline') || document.getElementById('assistant-inline');
  var panel = document.createElement('div');
  panel.className = 'mz-panel' + (inlineHost ? ' mz-inline on' : '');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', T.title);
  panel.innerHTML =
    '<div class="mz-hd"><span class="mz-dot"></span><div class="mz-tt"><b>' + esc(T.title) + '</b><small>' + esc(T.sub) + '</small></div>' +
    (inlineHost ? '' : '<button type="button" data-mz="close" aria-label="' + esc(T.close) + '">✕</button>') +
    '</div>' +
    '<div class="mz-log" data-mz="log"></div>' +
    '<div class="mz-quick" data-mz="quick"></div>' +
    '<form class="mz-form"><textarea rows="1" data-mz="input" aria-label="' + esc(T.placeholder) + '" placeholder="' + esc(T.placeholder) + '"></textarea>' +
    '<button type="submit" data-mz="send">' + esc(T.send) + '</button></form>' +
    '<div class="mz-foot">' + esc(T.foot) + '</div>';

  var log = panel.querySelector('[data-mz=log]');
  var quick = panel.querySelector('[data-mz=quick]');
  var input = panel.querySelector('[data-mz=input]');
  var sendBtn = panel.querySelector('[data-mz=send]');

  var fab = null;
  if (inlineHost) {
    inlineHost.appendChild(panel);
  } else {
    document.body.appendChild(panel);
    fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'mz-navbtn';
    fab.setAttribute('aria-label', T.title);
    fab.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 9 9 0 0 1-3.8-.8L3 21l1.8-5.2A8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/></svg><span>' + esc(T.btn || T.fab) + '</span>';
    var host = null;
    var sels = ['.xnet', '.xnet-row', '#xnet', '.site-nav', '.mainnav', 'header nav', 'nav', 'header .wrap', 'header', '.topbar', '.navbar'];
    for (var si = 0; si < sels.length && !host; si++) {
      var cand = document.querySelector(sels[si]);
      if (cand && cand.getBoundingClientRect) host = cand;
    }
    if (host) { host.appendChild(fab); } else { fab.classList.add('mz-float'); document.body.appendChild(fab); }
  }

  function renderQuick() {
    quick.innerHTML = '';
    if (msgs.length) return;
    T.quick.forEach(function (q) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = q;
      b.addEventListener('click', function () { ask(q); });
      quick.appendChild(b);
    });
  }

  function bubble(m) {
    var d = document.createElement('div');
    d.className = 'mz-m ' + (m.role === 'user' ? 'u' : 'a');
    d.innerHTML = linkify(m.text || '');
    if (m.role !== 'user') {
      if (m.local) {
        var tag = document.createElement('div');
        tag.innerHTML = '<span class="mz-tag">' + esc(T.localTag) + '</span>';
        d.appendChild(tag);
      }
      if (m.src && m.src.length) {
        var s = document.createElement('div');
        s.className = 'mz-src';
        var seenSrc = {};
        s.innerHTML = T.srcLabel + ': ' + m.src.filter(function (x) {
          if (seenSrc[x.u]) return false;
          seenSrc[x.u] = 1; return true;
        }).map(function (x) {
          return '<a href="' + BASE + x.u + '">' + esc(x.t || x.u) + '</a>';
        }).join(' · ');
        d.appendChild(s);
      }
    }
    return d;
  }

  function render() {
    log.innerHTML = '';
    if (!msgs.length) {
      var hi = document.createElement('div');
      hi.className = 'mz-m a';
      hi.textContent = T.intro;
      log.appendChild(hi);
    }
    msgs.forEach(function (m) { log.appendChild(bubble(m)); });
    renderQuick();
    log.scrollTop = log.scrollHeight;
  }

  function typing(on) {
    var el = log.querySelector('.mz-typing');
    if (on && !el) {
      var t = document.createElement('div');
      t.className = 'mz-typing';
      t.innerHTML = '<i></i><i></i><i></i>';
      log.appendChild(t);
      log.scrollTop = log.scrollHeight;
    } else if (!on && el) {
      el.remove();
    }
  }

  function placePanel() {
    if (inlineHost) return;
    var r = (fab || panel).getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    if (vw <= 420) {
      panel.style.top = Math.round(Math.min(r.bottom + 8, vh * 0.32)) + 'px';
      panel.style.left = '8px'; panel.style.right = '8px';
      panel.style.height = Math.max(240, Math.min(vh * 0.56, vh - r.bottom - 24)) + 'px';
      return;
    }
    var w = Math.min(370, vw - 24);
    panel.style.width = w + 'px';
    panel.style.top = Math.round(r.bottom + 8) + 'px';
    var left = Math.round(r.left + r.width - w);
    if (left < 8) left = 8;
    if (left + w > vw - 8) left = vw - w - 8;
    panel.style.left = left + 'px'; panel.style.right = 'auto';
    panel.style.height = Math.max(300, Math.min(480, vh - r.bottom - 24)) + 'px';
  }
  function setOpen(v) {
    panel.classList.toggle('on', !!v || !!inlineHost);
    if (v) { placePanel(); render(); setTimeout(function () { input.focus(); }, 60); }
  }
  window.addEventListener('resize', function () { if (panel.classList.contains('on')) placePanel(); });
  if (fab) fab.addEventListener('click', function () { setOpen(!panel.classList.contains('on')); });
  var closeBtn = panel.querySelector('[data-mz=close]');
  if (closeBtn) closeBtn.addEventListener('click', function () { setOpen(false); });

  /* ---------- ask ---------- */
  function ask(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    busy = true;
    sendBtn.disabled = true;
    msgs.push({ role: 'user', text: text });
    persist(); render();
    input.value = '';
    typing(true);

    loadIndex(function () {
      var hits = search(text, 3);
      var ctx = hits.map(function (h) { return { t: (h.g ? h.g + ' — ' : '') + (h.t || ''), u: h.u, x: h.x }; });
      if (C.hint) ctx.unshift({ t: '', u: '', x: C.hint });
      if (PAGES && PAGES.length) {
        ctx.unshift({ t: (EN ? 'Pages that exist on this site' : 'صفحات الموقع الموجودة'),
          u: '',
          x: (EN ? 'Allowed links only: ' : 'اللينكات المسموحة بس: ') + PAGES.slice(0, 32).join(' , ') });
      }
      var hist = msgs.slice(-7, -1).map(function (m) { return { role: m.role === 'user' ? 'user' : 'model', text: m.text }; });

      var done = function (answer, local, src) {
        typing(false);
        busy = false;
        sendBtn.disabled = false;
        msgs.push({ role: 'model', text: answer, local: !!local, src: src || [] });
        persist(); render();
      };

      var fallback = function (extra) {
        if (hits.length) {
          var h = hits[0];
          var txt = (extra ? extra + '\n\n' : T.offline + '\n\n') + (h.x || '');
          done(txt, true, [{ u: h.u, t: h.t }]);
        } else {
          done(extra || T.nothing, true, []);
        }
      };

      var body = JSON.stringify({ q: text, cid: cid(), history: hist, ctx: ctx, site: C.site, pages: (PAGES || []).slice(0, 80) });
      var to = setTimeout(function () { fallback(); }, 25000);
      fetch(C.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: body
      }).then(function (r) { return r.json(); }).then(function (d) {
        clearTimeout(to);
        if (d && d.ok && d.answer) {
          var cited = hits.filter(function (h) { return d.answer.indexOf(h.u) >= 0 && pageOk(h.u); });
          var picked = cited.length ? cited : hits.slice(0, 1);
          done(d.answer, false, picked.map(function (h) { return { u: h.u, t: h.t }; }));
        } else if (d && d.error === 'rate_limited') {
          fallback(T.rate);
        } else {
          fallback();
        }
      }).catch(function () {
        clearTimeout(to);
        fallback();
      });
    });
  }

  panel.querySelector('form').addEventListener('submit', function (e) {
    e.preventDefault();
    ask(input.value);
  });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(input.value); }
  });

  render();
  window.MzAssistant = { ask: ask, open: function () { setOpen(true); } };
})();
