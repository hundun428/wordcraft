/* 词匠 WordCraft · 内核：DOM 助手、图标、路由、主题、toast、diff */
(function (global) {
  'use strict';

  /* ---------------- DOM ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, attrs, html) {
    const node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') node.className = attrs[k];
      else if (k === 'dataset') Object.assign(node.dataset, attrs[k]);
      else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
    });
    if (html != null) node.innerHTML = html;
    return node;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function debounce(fn, ms) {
    let t = null;
    return function () {
      const args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms || 200);
    };
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  /* ---------------- 图标 ---------------- */
  const ICONS = {
    home: '<path d="M3 9.6 12 3l9 6.6V20a1 1 0 0 1-1 1h-5v-6.6H9V21H4a1 1 0 0 1-1-1z"/>',
    cards: '<rect x="2.6" y="6.4" width="12" height="14" rx="2.2"/><path d="M7 3.4h10.4a2 2 0 0 1 2 2V17"/>',
    book: '<path d="M4 5.2A2.7 2.7 0 0 1 6.7 2.5H20V17H6.7A2.7 2.7 0 0 0 4 19.7z"/><path d="M4 19.7A2.7 2.7 0 0 1 6.7 17H20v4.5H6.7"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/>',
    pen: '<path d="M15.6 3.6 20.4 8.4 8.8 20H4v-4.8z"/><path d="m13.6 5.6 4.8 4.8"/>',
    sliders: '<circle cx="12" cy="12" r="3.3"/><path d="M19.4 12c0-.4 0-.8-.1-1.2l1.9-1.4-1.9-3.3-2.2.9a7.4 7.4 0 0 0-2-1.2L14.7 3.4h-3.8l-.4 2.4a7.4 7.4 0 0 0-2 1.2l-2.2-.9-1.9 3.3 1.9 1.4a7.2 7.2 0 0 0 0 2.4l-1.9 1.4 1.9 3.3 2.2-.9c.6.5 1.3 1 2 1.2l.4 2.4h3.8l.4-2.4c.7-.3 1.4-.7 2-1.2l2.2.9 1.9-3.3-1.9-1.4c.1-.4.1-.8.1-1.2z"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.2v2.4M12 19.4v2.4M4.4 4.4l1.7 1.7M17.9 17.9l1.7 1.7M2.2 12h2.4M19.4 12h2.4M4.4 19.6l1.7-1.7M17.9 6.1l1.7-1.7"/>',
    moon: '<path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1z"/>',
    speaker: '<path d="M11.2 4.8 6.6 8.8H3.2v6.4h3.4l4.6 4z"/><path d="M15.4 8.4a5.1 5.1 0 0 1 0 7.2M18.4 5.6a9 9 0 0 1 0 12.8"/>',
    check: '<path d="M4.5 12.5 9.5 17.5 20 6.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrow: '<path d="M4.5 12h14M13 5.5 19.5 12 13 18.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m16.4 16.4 4.1 4.1"/>',
    trash: '<path d="M4 7h16M9.5 7V4.4h5V7M6.4 7l1 13.1h9.2l1-13.1"/>',
    copy: '<rect x="8.8" y="8.8" width="12" height="12" rx="2.2"/><path d="M4.6 15V6.2a2.2 2.2 0 0 1 2.2-2.2H15"/>',
    sparkle: '<path d="M11.6 3.2 13.3 8l4.8 1.7-4.8 1.7-1.7 4.8-1.7-4.8L5.1 9.7 9.9 8z"/><path d="M18.4 14.8l.6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6z"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20.2 3.8v4.6h-4.6"/>',
    chevron: '<path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.2V12l3.2 2"/>',
    flame: '<path d="M12 3.2s4.9 4.3 4.9 8.8a4.9 4.9 0 0 1-9.8 0c0-2 1-3.5 1-3.5s.9 2.4 2.4 2.9C9.9 8.7 12 5.7 12 3.2z"/>',
    upload: '<path d="M12 15.5V4.2M7.2 9 12 4.2 16.8 9"/><path d="M4.5 15.8v3.4a1.2 1.2 0 0 0 1.2 1.2h12.6a1.2 1.2 0 0 0 1.2-1.2v-3.4"/>',
    download: '<path d="M12 4.2v11.3M7.2 10.7 12 15.5l4.8-4.8"/><path d="M4.5 15.8v3.4a1.2 1.2 0 0 0 1.2 1.2h12.6a1.2 1.2 0 0 0 1.2-1.2v-3.4"/>',
    bulb: '<path d="M9.2 17.5h5.6M10 20.5h4"/><path d="M12 3.2a5.8 5.8 0 0 1 3.4 10.5c-.6.5-1 1.2-1 2H9.6c0-.8-.4-1.5-1-2A5.8 5.8 0 0 1 12 3.2z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.2M12 7.8v.2"/>',
    book2: '<path d="M4 4.5h6.4a2 2 0 0 1 2 2V21a2.4 2.4 0 0 0-2.4-2.4H4z"/><path d="M20 4.5h-6.4a2 2 0 0 0-2 2V21a2.4 2.4 0 0 1 2.4-2.4H20z"/>',
    write: '<path d="M4 20h16"/><path d="M6.5 16.5 16 7a2.1 2.1 0 0 1 3 3l-9.5 9.5-4 1z"/>',
    eye: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    key: '<circle cx="8" cy="15.5" r="4.5"/><path d="m11.2 12.3 8-8M15.6 7.9l2.4 2.4M17.8 5.7l2.4 2.4"/>'
  };
  function icon(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* ---------------- Toast ---------------- */
  let toastTimer = null;
  function toast(msg, kind) {
    let box = $('#toast');
    if (!box) { box = el('div', { id: 'toast' }); document.body.appendChild(box); }
    box.innerHTML = '<div class="toast-item ' + (kind || '') + '">' + esc(msg) + '</div>';
    box.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.classList.remove('show'); }, 2600);
  }

  /* ---------------- 确认框 ---------------- */
  function confirmBox(opts) {
    return new Promise(function (resolve) {
      const dlg = el('dialog', { class: 'dialog' },
        '<h3>' + esc(opts.title || '确认') + '</h3>' +
        '<p class="muted">' + esc(opts.text || '') + '</p>' +
        '<div class="dialog-actions">' +
        '<button class="btn ghost" data-act="cancel">' + esc(opts.cancelText || '取消') + '</button>' +
        '<button class="btn ' + (opts.danger ? 'danger' : 'primary') + '" data-act="ok">' + esc(opts.okText || '确定') + '</button>' +
        '</div>');
      document.body.appendChild(dlg);
      dlg.showModal();
      dlg.addEventListener('click', function (e) {
        const act = e.target.getAttribute && e.target.getAttribute('data-act');
        if (act === 'ok') { dlg.close(); resolve(true); }
        if (act === 'cancel' || e.target === dlg) { dlg.close(); resolve(false); }
      });
      dlg.addEventListener('close', function () { dlg.remove(); resolve(false); }, { once: true });
    });
  }

  /* ---------------- 主题 ---------------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#14150f' : '#f7f4ec');
  }
  function toggleTheme() {
    const next = WCStore.load().settings.theme === 'dark' ? 'light' : 'dark';
    WCStore.setSetting('theme', next);
    applyTheme(next);
    document.dispatchEvent(new CustomEvent('wc:theme'));
  }

  /* ---------------- 时间格式 ---------------- */
  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return '夜深了';
    if (h < 11) return '早上好';
    if (h < 14) return '中午好';
    if (h < 18) return '下午好';
    return '晚上好';
  }
  function fmtDate(d) {
    d = d || new Date();
    const w = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 · 周' + w;
  }
  function fmtDue(ts) {
    const diff = ts - Date.now();
    if (diff <= 0) return '现在';
    const min = Math.round(diff / 60000);
    if (min < 60) return min + ' 分钟后';
    const hr = Math.round(min / 60);
    if (hr < 24) return hr + ' 小时后';
    const day = Math.round(hr / 24);
    if (day === 1) return '明天';
    if (day < 30) return day + ' 天后';
    return Math.round(day / 30) + ' 个月后';
  }
  function fmtClock(sec) {
    const m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function fmtTime(ts) {
    const d = new Date(ts);
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  /* ---------------- 单词朗读 ---------------- */
  function speak(text) {
    if (!('speechSynthesis' in window)) { toast('当前浏览器不支持朗读'); return; }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.88;
      const voices = window.speechSynthesis.getVoices();
      const en = voices.filter(function (v) { return /en(-|_)(US|GB)/i.test(v.lang); });
      if (en.length) u.voice = en[0];
      window.speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }

  /* ---------------- 文本 diff ---------------- */
  function tokenize(str) {
    return String(str || '').match(/\s+|[A-Za-z0-9'’\-]+|[^\sA-Za-z0-9]/g) || [];
  }
  function diffWords(a, b) {
    let A = tokenize(a), B = tokenize(b);
    const MAX = 900;
    if (A.length > MAX) A = A.slice(0, MAX);
    if (B.length > MAX) B = B.slice(0, MAX);

    let start = 0;
    while (start < A.length && start < B.length && A[start] === B[start]) start++;
    let endA = A.length, endB = B.length;
    while (endA > start && endB > start && A[endA - 1] === B[endB - 1]) { endA--; endB--; }

    const midA = A.slice(start, endA), midB = B.slice(start, endB);
    const n = midA.length, m = midB.length;
    const dp = [];
    for (let i = 0; i <= n; i++) dp.push(new Int32Array(m + 1));
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        dp[i][j] = midA[i - 1] === midB[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    const ops = [];
    let i = n, j = m;
    while (i > 0 && j > 0) {
      if (midA[i - 1] === midB[j - 1]) { ops.push({ t: 'same', v: midA[i - 1] }); i--; j--; }
      else if (dp[i - 1][j] >= dp[i][j - 1]) { ops.push({ t: 'del', v: midA[i - 1] }); i--; }
      else { ops.push({ t: 'add', v: midB[j - 1] }); j--; }
    }
    while (i > 0) { ops.push({ t: 'del', v: midA[i - 1] }); i--; }
    while (j > 0) { ops.push({ t: 'add', v: midB[j - 1] }); j--; }
    ops.reverse();

    const out = [];
    A.slice(0, start).forEach(function (t) { out.push({ t: 'same', v: t }); });
    ops.forEach(function (o) { out.push(o); });
    A.slice(endA).forEach(function (t) { out.push({ t: 'same', v: t }); });

    return out;
  }
  function diffHTML(a, b) {
    const ops = diffWords(a, b);
    let html = '', buf = '', mode = null;
    function flush() {
      if (!buf) return;
      if (mode === 'same') html += esc(buf);
      else if (mode === 'add') html += '<ins>' + esc(buf) + '</ins>';
      else html += '<del>' + esc(buf) + '</del>';
      buf = '';
    }
    ops.forEach(function (o) {
      if (o.t !== mode) { flush(); mode = o.t; }
      buf += o.v;
    });
    flush();
    return html;
  }

  /* 按句子切分：处理 Mr. / e.g. 之类的缩写，避免误切 */
  const ABBR = /(?:\bMr|\bMrs|\bMs|\bDr|\bProf|\bSt|\bJr|\bSr|etc|vs|e\.g|i\.e|a\.m|p\.m)\.$/i;
  function splitSentences(text) {
    const raw = String(text || '').replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
    if (!raw) return [];
    const parts = raw.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/);
    const merged = [];
    parts.forEach(function (p) {
      if (merged.length && ABBR.test(merged[merged.length - 1].trim())) merged[merged.length - 1] += ' ' + p;
      else merged.push(p);
    });
    return merged.map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function similarity(x, y) {
    const A = String(x).toLowerCase().match(/[a-z']+/g) || [];
    const B = String(y).toLowerCase().match(/[a-z']+/g) || [];
    if (!A.length || !B.length) return 0;
    const setB = {};
    B.forEach(function (w) { setB[w] = (setB[w] || 0) + 1; });
    let hit = 0;
    A.forEach(function (w) { if (setB[w]) { hit++; setB[w]--; } });
    return (2 * hit) / (A.length + B.length);
  }

  /**
   * 句子级智能对照：整句被改写时不逐词交错，而是整句对照，读起来清楚得多
   */
  function diffSmartHTML(oldText, newText) {
    const A = splitSentences(oldText);
    const B = splitSentences(newText);
    const n = A.length, m = B.length;
    const dp = [];
    for (let i = 0; i <= n; i++) dp.push(new Int32Array(m + 1));
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        dp[i][j] = A[i - 1] === B[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    const ops = [];
    let i = n, j = m;
    while (i > 0 && j > 0) {
      if (A[i - 1] === B[j - 1]) { ops.push({ t: 'same', v: A[i - 1] }); i--; j--; }
      else if (dp[i - 1][j] >= dp[i][j - 1]) { ops.push({ t: 'del', v: A[i - 1] }); i--; }
      else { ops.push({ t: 'ins', v: B[j - 1] }); j--; }
    }
    while (i > 0) { ops.push({ t: 'del', v: A[i - 1] }); i--; }
    while (j > 0) { ops.push({ t: 'ins', v: B[j - 1] }); j--; }
    ops.reverse();

    let html = '';
    let dels = [], inss = [];
    function inlinePair(d, s) {
      const tokens = diffWords(d, s);
      let buf = '', mode = null, out = '';
      function flush() {
        if (!buf) return;
        if (mode === 'same' || /^\s+$/.test(buf)) out += esc(buf);
        else if (mode === 'add') out += '<ins>' + esc(buf) + '</ins>';
        else out += '<del>' + esc(buf) + '</del>';
        buf = '';
      }
      tokens.forEach(function (o) {
        if (o.t !== mode) { flush(); mode = o.t; }
        buf += o.v;
      });
      flush();
      return out;
    }
    function flushRun() {
      const len = Math.max(dels.length, inss.length);
      for (let k = 0; k < len; k++) {
        const d = dels[k], s = inss[k];
        if (d && s) {
          if (similarity(d, s) >= 0.62) html += '<div class="diff-pair inline">' + inlinePair(d, s) + '</div>';
          else html += '<div class="diff-pair"><del>' + esc(d) + '</del><ins>' + esc(s) + '</ins></div>';
        } else if (d) {
          html += '<div class="diff-pair"><del>' + esc(d) + '</del></div>';
        } else if (s) {
          html += '<div class="diff-pair"><ins>' + esc(s) + '</ins></div>';
        }
      }
      dels = []; inss = [];
    }
    ops.forEach(function (op) {
      if (op.t === 'same') { flushRun(); html += '<p class="diff-same">' + esc(op.v) + '</p>'; }
      else if (op.t === 'del') dels.push(op.v);
      else inss.push(op.v);
    });
    flushRun();
    return html;
  }

  /* ---------------- 路由 ---------------- */
  const ROUTES = ['today', 'study', 'words', 'quiz', 'writing', 'settings'];
  const ROUTE_META = {
    today: { title: '今日', sub: '看看今天学点什么' },
    study: { title: '背单词', sub: '间隔重复，记得更久' },
    words: { title: '词库', sub: '高中 3500 词 + 高频短语' },
    quiz: { title: '小测', sub: '十道题，检验记忆' },
    writing: { title: '写作批改', sub: 'AI 逐句找错并给出修改稿' },
    settings: { title: '设置', sub: 'API、目标与数据' }
  };

  let current = null;

  function parseHash() {
    const h = (location.hash || '#/today').replace(/^#\/?/, '');
    const parts = h.split('/');
    const name = ROUTES.indexOf(parts[0]) !== -1 ? parts[0] : 'today';
    return { name: name, param: parts[1] || '' };
  }

  function go(name, param) {
    location.hash = '#/' + name + (param ? '/' + param : '');
  }

  function renderRoute() {
    const r = parseHash();
    if (current && current !== r.name && WCViews[current] && WCViews[current].leave) {
      try { WCViews[current].leave(); } catch (e) { console.warn(e); }
    }
    current = r.name;

    const meta = ROUTE_META[r.name];
    const titleEl = $('#page-title'), subEl = $('#page-sub');
    if (titleEl) titleEl.textContent = meta.title;
    if (subEl) subEl.textContent = meta.sub;

    $$('.nav-item, .tab').forEach(function (a) {
      a.classList.toggle('active', a.dataset.route === r.name);
    });

    const host = $('#view');
    host.innerHTML = '';
    host.className = 'view view-' + r.name;
    window.scrollTo(0, 0);
    const view = WCViews[r.name];
    if (view && view.render) view.render(host, r.param);
    else host.innerHTML = '<div class="card">页面不存在</div>';
    updateChrome();
  }

  function updateChrome() {
    const sum = WCStore.todaySummary();
    const bar = $('#side-bar');
    if (bar) bar.style.width = sum.pct + '%';
    const cnt = $('#side-count');
    if (cnt) cnt.textContent = sum.done + ' / ' + sum.goal;
    const st = $('#streak-days');
    if (st) st.textContent = sum.streak;
  }

  window.addEventListener('hashchange', renderRoute);

  /* ---------------- 启动 ---------------- */
  function boot() {
    const s = WCStore.load();
    applyTheme(s.settings.theme);
    if (!location.hash) location.hash = '#/today';

    document.addEventListener('click', function (e) {
      const nav = e.target.closest('[data-route]');
      if (!nav || nav === document.body) return;
      if (nav.matches('a[href]')) return;
      e.preventDefault();
      go(nav.dataset.route, nav.dataset.param || '');
    });

    const themeBtn = $('#theme-toggle');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

    renderRoute();
    document.dispatchEvent(new CustomEvent('wc:ready'));
  }

  global.WC = {
    $: $, $$: $$, el: el, esc: esc, debounce: debounce, clamp: clamp,
    icon: icon, toast: toast, confirmBox: confirmBox,
    applyTheme: applyTheme, toggleTheme: toggleTheme,
    greeting: greeting, fmtDate: fmtDate, fmtDue: fmtDue, fmtClock: fmtClock, fmtTime: fmtTime,
    speak: speak, diffWords: diffWords, diffHTML: diffHTML, diffSmartHTML: diffSmartHTML, splitSentences: splitSentences, tokenize: tokenize,
    go: go, parseHash: parseHash, renderRoute: renderRoute, ROUTE_META: ROUTE_META,
    updateChrome: updateChrome, boot: boot
  };
  global.WCViews = global.WCViews || {};
  global.WC.boot = boot;
})(window);
