/* 词匠 WordCraft · 页面：今日 / 背单词 / 词库 / 小测 / 设置 */
(function (global) {
  'use strict';

  const $ = WC.$, $$ = WC.$$, icon = WC.icon, esc = WC.esc, toast = WC.toast;
  const store = WCStore;
  const data = WCData;
  const wdata = WCWords;

  function deckName(id) {
    if (id === 'custom') return '自建';
    const d = wdata.deckMap[id];
    return d ? d.name : id;
  }
  function highlight(sentence, word) {
    const safe = esc(sentence);
    if (!word) return safe;
    const stem = word.replace(/[^A-Za-z]/g, '').replace(/(e)$/i, '');
    const re = new RegExp('\\b(' + stem + '[a-z]{0,4})\\b', 'gi');
    return safe.replace(re, '<mark>$1</mark>');
  }

  /* ============================================================
   * 今日
   * ============================================================ */
  WCViews.today = {
    render: function (host) {
      const s = store.load();
      const c = store.counts();
      const sum = store.todaySummary();
      const days = store.lastDays(7);
      const due = c.due;
      const freshLeft = Math.max(0, c.fresh);
      const newToday = Math.min(freshLeft, s.settings.newPerDay || 10);
      const planCount = Math.min(s.settings.sessionSize || 20, due + newToday);

      const R = 52, C = 2 * Math.PI * R;
      const off = C * (1 - sum.pct / 100);

      const quote = data.QUOTES[new Date().getDate() % data.QUOTES.length];
      const maxDay = Math.max.apply(null, days.map(function (d) { return d.count; }).concat([sum.goal || 10]));

      host.innerHTML =
        '<div class="hero card">' +
          '<div class="hero-main">' +
            '<p class="eyebrow">' + esc(WC.fmtDate()) + '</p>' +
            '<h1>' + WC.greeting() + '，<span class="accent-text">今天也来两个词。</span></h1>' +
            '<p class="muted">' + (sum.streak > 0 ? '已连续学习 <b class="ink">' + sum.streak + '</b> 天 · ' : '') +
              '今日目标 ' + sum.goal + ' 词 · 已完成 ' + sum.done + ' 词</p>' +
            '<div class="hero-actions">' +
              '<button class="btn primary" data-route="study">' + icon('cards') + (planCount ? '开始今日学习' : '复习一下') + '</button>' +
              '<button class="btn ghost" data-route="writing">' + icon('pen') + '写点什么</button>' +
            '</div>' +
          '</div>' +
          '<div class="ring-wrap">' +
            '<svg class="ring" viewBox="0 0 120 120">' +
              '<circle class="ring-track" cx="60" cy="60" r="' + R + '"/>' +
              '<circle class="ring-bar" cx="60" cy="60" r="' + R + '" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/>' +
            '</svg>' +
            '<div class="ring-label"><b>' + sum.done + '</b><span>/ ' + sum.goal + ' 词</span></div>' +
          '</div>' +
        '</div>' +

        '<div class="stat-grid">' +
          '<div class="stat card" data-route="study">' +
            '<div class="stat-icon">' + icon('clock') + '</div>' +
            '<div class="stat-num">' + due + '</div><div class="stat-label">待复习</div>' +
          '</div>' +
          '<div class="stat card" data-route="study">' +
            '<div class="stat-icon">' + icon('book2') + '</div>' +
            '<div class="stat-num">' + freshLeft + '</div><div class="stat-label">未学新词</div>' +
          '</div>' +
          '<div class="stat card" data-route="words">' +
            '<div class="stat-icon">' + icon('check') + '</div>' +
            '<div class="stat-num">' + c.mastered + '</div><div class="stat-label">已掌握</div>' +
          '</div>' +
          '<div class="stat card" data-route="writing">' +
            '<div class="stat-icon">' + icon('pen') + '</div>' +
            '<div class="stat-num">' + (sum.write || 0) + '</div><div class="stat-label">今日批改</div>' +
          '</div>' +
        '</div>' +

        '<div class="two-col">' +
          '<div class="card feature-card">' +
            '<div class="feature-head">' + icon('cards') + '<span>今日一组</span></div>' +
            '<h3>' + (planCount ? '还有 ' + planCount + ' 个词在等你' : '今天的词都过了一遍') + '</h3>' +
            '<p class="muted">' + (planCount
              ? '其中 ' + due + ' 个是到期复习，' + newToday + ' 个是新词。大约需要 ' + Math.max(3, Math.round(planCount * 0.25)) + ' 分钟。'
              : '可以再来一组新词，或者去写两句英文让 AI 帮你看看。') + '</p>' +
            '<button class="btn primary wide" data-route="study">' + (planCount ? '开始学习' : '再来一组') + icon('arrow') + '</button>' +
          '</div>' +

          '<div class="card feature-card alt">' +
            '<div class="feature-head">' + icon('sparkle') + '<span>写作批改</span></div>' +
            '<h3>把作文贴进来，逐句帮你改</h3>' +
            '<p class="muted">拼写、语法、中式表达、用词升级，附高考评分维度与修改稿。</p>' +
            '<button class="btn ghost wide" data-route="writing">去批改一篇' + icon('arrow') + '</button>' +
          '</div>' +
        '</div>' +

        '<div class="card chart-card">' +
          '<div class="card-head"><h3>最近七天</h3><span class="muted small">每日学习词数</span></div>' +
          '<div class="bars">' +
            days.map(function (d) {
              const h = Math.max(4, Math.round(d.count / maxDay * 100));
              const isToday = d.key === store.today();
              return '<div class="bar-col">' +
                '<div class="bar-value">' + (d.count || '') + '</div>' +
                '<div class="bar-track"><div class="bar ' + (isToday ? 'on' : '') + '" style="height:' + h + '%"></div></div>' +
                '<div class="bar-label">' + (isToday ? '今天' : '周' + '日一二三四五六'[new Date(d.key.replace(/-/g, '/')).getDay()]) + '</div>' +
                '</div>';
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="quote-card card">' +
          '<p class="quote-en">“' + esc(quote[0]) + '”</p>' +
          '<p class="quote-cn">' + esc(quote[1]) + ' <span class="quote-by">— ' + esc(quote[2]) + '</span></p>' +
        '</div>';
    }
  };

  /* ============================================================
   * 背单词（答题式）
   * 每张卡就是一道题：英选中 / 中选英 / 拼写，答完立刻给解析并自动排复习
   * ============================================================ */
  const session = {
    queue: [], idx: 0, q: null, answered: false, picked: -1, correct: 0,
    wrong: [], started: 0, elapsed: 0, active: false, done: false,
    seen: {}, totalWords: 0, firstOk: 0, answers: 0,
    requeued: {}, keyHandler: null
  };

  function newSession(opts) {
    const size = store.load().settings.sessionSize || 20;
    session.queue = store.buildQueue(Object.assign({ limit: size }, opts || {}));
    session.idx = 0;
    session.q = null;
    session.answered = false;
    session.picked = -1;
    session.started = Date.now();
    session.correct = 0;
    session.wrong = [];
    session.elapsed = 0;
    session.active = session.queue.length > 0;
    session.done = false;
    session.requeued = {};
    session.seen = {};
    session.totalWords = 0;
    session.firstOk = 0;
    session.answers = 0;
  }

  function deckChips() {
    const s = store.load();
    return wdata.decks.map(function (d) {
      const on = s.settings.deckIds.indexOf(d.id) !== -1;
      return '<button class="deck-chip ' + (on ? 'on' : '') + '" data-deck="' + d.id + '">' +
        '<b>' + esc(d.name) + '</b><span>' + esc(d.tag) + ' · ' + d.items.length + ' 条</span></button>';
    }).join('');
  }

  function describeUpcoming() {
    const due = store.dueWords();
    if (!due.length) return '暂无到期单词，可以学新词了。';
    return '最近一张：' + due[0].word + ' · ' + WC.fmtDue(store.card(due[0].id).due);
  }

  WCViews.study = {
    render: function (host) {
      if (session.active && !session.done) return renderRun(host);
      if (session.done) return renderDone(host);
      return renderSetup(host);
    },
    leave: function () {
      if (session.keyHandler) {
        document.removeEventListener('keydown', session.keyHandler);
        session.keyHandler = null;
      }
    }
  };

  function renderSetup(host) {
    const s = store.load();
    const c = store.counts();
    const size = s.settings.sessionSize || 20;
    const newToday = Math.min(c.fresh, s.settings.newPerDay || 20);
    const plan = store.buildQueue({ limit: size });
    const preview = plan.slice(0, 3);
    host.innerHTML =
      '<div class="setup-grid">' +
        '<div class="card setup-card">' +
          '<div class="card-head"><h3>学习范围</h3><span class="muted small">可多选</span></div>' +
          '<div class="deck-chips">' + deckChips() + '</div>' +
          '<div class="field-block"><span class="field-label">每组多少条</span>' +
            '<div class="seg soft" id="size-seg">' +
              [10, 15, 20, 30].map(function (n) {
                return '<button class="seg-item ' + (size === n ? 'on' : '') + '" data-size="' + n + '">' + n + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="setup-note">' +
            '<div class="mini-stat"><b>' + c.due + '</b><span>到期复习</span></div>' +
            '<div class="mini-stat"><b>' + newToday + '</b><span>今日新词</span></div>' +
            '<div class="mini-stat"><b>' + c.mastered + '</b><span>累计掌握</span></div>' +
          '</div>' +
          '<button class="btn primary wide lg" id="start-study">' + icon('target') + '开始这一组' +
            (plan.length ? ' · ' + plan.length + ' 题' : '') + icon('arrow') + '</button>' +
          '<p class="hint">每题四选一或拼写 · 答完立刻出解析 · 答错的词会在这组末尾再出现一次</p>' +
        '</div>' +
        '<div class="side-stack">' +
          '<div class="card preview-card">' +
            '<div class="feature-head">' + icon('eye') + '<span>这一组会遇到</span></div>' +
            (preview.length
              ? '<div class="preview-list">' + preview.map(function (w) {
                  return '<div class="preview-item"><b>' + esc(w.word) + '</b>' +
                    (w.phonetic ? '<span class="phon">' + esc(w.phonetic) + '</span>' : '') +
                    '<em>' + esc(w.cn) + '</em></div>';
                }).join('') + '</div>' +
                '<p class="hint">' + (c.due ? describeUpcoming() : '还没有到期的复习词，先学新词。') + '</p>'
              : '<p class="hint">这个词库里的词都学完了，去设置里再选一个词库吧。</p>') +
          '</div>' +
          '<div class="card tip-card">' +
            '<div class="feature-head">' + icon('bulb') + '<span>答题式怎么记</span></div>' +
            '<ul class="tips">' +
              '<li>先自己回忆，再点选项；猜对了也算过，但下次会来得更早。</li>' +
              '<li>拼写题出现说明这个词你快掌握了，别急着跳。</li>' +
              '<li>每天 20 条，比周末一口气背 200 条有效得多。</li>' +
            '</ul>' +
          '</div>' +
        '</div>' +
      '</div>';

    $('#start-study').addEventListener('click', function () {
      newSession({});
      if (!session.active) { toast('这个词库里暂时没有可学的词'); return; }
      WC.renderRoute();
    });

    $$('.deck-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.dataset.deck;
        const list = store.load().settings.deckIds.slice();
        const i = list.indexOf(id);
        if (i === -1) list.push(id); else list.splice(i, 1);
        if (!list.length) { toast('至少保留一个词库'); return; }
        store.setSetting('deckIds', list);
        renderSetup(host);
      });
    });

    $$('#size-seg .seg-item').forEach(function (b) {
      b.addEventListener('click', function () {
        store.setSetting('sessionSize', +b.dataset.size);
        renderSetup(host);
      });
    });
  }

  /* ---------- 出题 ---------- */
  function pickDistractors(word, n) {
    const all = store.allWords();
    const sameDeck = all.filter(function (x) {
      return x.id !== word.id && x.deck === word.deck && x.cn !== word.cn;
    });
    const otherDeck = all.filter(function (x) {
      return x.id !== word.id && x.deck !== word.deck && x.cn !== word.cn;
    });
    // 先挑长度接近的，选项看起来才像真的
    const near = sameDeck.sort(function (a, b) {
      return Math.abs(a.cn.length - word.cn.length) - Math.abs(b.cn.length - word.cn.length);
    }).slice(0, 500);
    const pool = shuffle(near).concat(shuffle(otherDeck));
    const out = [];
    const seen = {};
    seen[word.cn] = 1;
    for (let i = 0; i < pool.length && out.length < n; i++) {
      const cand = pool[i];
      if (seen[cand.cn]) continue;
      if (cand.word.toLowerCase() === word.word.toLowerCase()) continue;
      seen[cand.cn] = 1;
      out.push(cand);
    }
    return out;
  }

  function buildQuestion(word) {
    const reps = (store.load().progress[word.id] || {}).reps || 0;
    let type;
    if (word.deck === 'phrases') {
      type = Math.random() < 0.6 ? 'en2cn' : 'cn2en';
    } else if (reps === 0) {
      type = 'en2cn';
    } else {
      const r = Math.random();
      type = r < 0.45 ? 'en2cn' : r < 0.72 ? 'cn2en' : 'spell';
    }
    const options = type === 'spell' ? [] : shuffle([word].concat(pickDistractors(word, 3)));
    return { type: type, word: word, options: options };
  }

  function optionButtons(q, picked, answered) {
    const correctIndex = q.options.findIndex(function (o) { return o.id === q.word.id; });
    return q.options.map(function (o, i) {
      let cls = 'option';
      if (answered) {
        if (i === correctIndex) cls += ' right';
        else if (i === picked) cls += ' wrong';
      }
      const text = q.type === 'en2cn' ? esc(o.cn) : '<span class="opt-en">' + esc(o.word) + '</span>';
      return '<button class="' + cls + '" data-opt="' + i + '" ' + (answered ? 'disabled' : '') + '>' +
        '<span class="opt-key">' + 'ABCD'[i] + '</span><span>' + text + '</span></button>';
    }).join('');
  }

  function wordDetailHTML(w) {
    return '<div class="fb-word">' +
        '<div class="fb-word-line"><b>' + esc(w.word) + '</b>' +
          (w.phonetic ? '<span class="phon">' + esc(w.phonetic) + '</span>' : '') +
          '<button class="icon-btn sm" data-speak="' + esc(w.word) + '">' + icon('speaker') + '</button>' +
        '</div>' +
        '<p class="fb-meaning">' + (w.pos ? '<em>' + esc(w.pos) + '</em> ' : '') + esc(w.cn) + '</p>' +
        (w.forms ? '<p class="fb-forms">变形：' + esc(w.forms) + '</p>' : '') +
        (w.swap ? '<p class="fb-swap">写作文时可替换：<b>' + esc(w.swap) + '</b></p>' : '') +
        (w.example ? '<p class="fb-ex">' + highlight(w.example, w.word) + '</p>' +
          (w.exampleCn ? '<p class="fb-ex-cn">' + esc(w.exampleCn) + '</p>' : '') : '') +
      '</div>';
  }

  /* ---------- 答题界面 ---------- */
  function renderRun(host) {
    if (!session.q) session.q = buildQuestion(session.queue[session.idx]);
    const q = session.q;
    const w = q.word;
    const pct = Math.round(session.idx / session.queue.length * 100);
    const typeLabel = { en2cn: '英 → 中', cn2en: '中 → 英', spell: '拼写' }[q.type];

    let body = '';
    if (q.type === 'en2cn') {
      body = '<div class="q-word-row"><span class="q-word">' + esc(w.word) + '</span>' +
        '<button class="icon-btn sm" data-speak="' + esc(w.word) + '">' + icon('speaker') + '</button></div>' +
        (w.phonetic ? '<div class="q-sub"><span class="phon">' + esc(w.phonetic) + '</span></div>' : '');
    } else {
      body = '<div class="q-cn">' + (w.pos ? '<em>' + esc(w.pos) + '</em> ' : '') + esc(w.cn) + '</div>';
    }

    if (q.type === 'spell') {
      body += '<p class="hint">首字母 ' + esc(w.word[0]) + ' · 共 ' + w.word.length + ' 个字母' +
        (w.phonetic ? ' · ' + esc(w.phonetic) : '') + '</p>' +
        '<div class="spell-row"><input id="spell-input" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="输入英文单词"' + (session.answered ? ' disabled' : '') + '>' +
        '<button class="btn primary" id="spell-ok"' + (session.answered ? ' disabled' : '') + '>确定</button></div>';
    } else {
      body += '<div class="options" id="opts">' + optionButtons(q, session.picked, session.answered) + '</div>';
    }

    let feedback = '';
    if (session.answered) {
      const ok = session.picked === 'ok' || session.lastOk;
      const correctWord = q.word.word;
      feedback = '<div class="fb ' + (ok ? 'ok' : 'no') + '">' +
          '<b>' + (ok ? '答对了' : '答案是 ' + esc(correctWord)) + '</b>' +
          wordDetailHTML(w) +
        '</div>' +
        '<div class="q-actions"><button class="btn primary" id="q-next">' +
          (session.idx + 1 >= session.queue.length ? '看结果' : '下一题') + icon('arrow') + '</button></div>' +
        '<p class="hint center">回车继续</p>';
    }

    host.innerHTML =
      '<div class="run-top">' +
        '<div class="run-progress"><div class="run-bar" style="width:' + pct + '%"></div></div>' +
        '<div class="run-meta"><span>第 ' + (session.idx + 1) + ' / ' + session.queue.length + ' 题</span>' +
          '<span class="chip">答对 ' + session.correct + '</span>' +
          '<button class="btn tiny ghost" id="end-session">结束</button></div>' +
      '</div>' +
      '<div class="quiz-card card study-card">' +
        '<div class="q-type">' + typeLabel + '</div>' +
        body +
        '<div class="q-feedback">' + feedback + '</div>' +
      '</div>';

    bindRun(host, q);
  }

  function bindRun(host, q) {
    const w = q.word;

    $$('[data-speak]', host).forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); WC.speak(b.dataset.speak); });
    });

    function choose(i) {
      if (session.answered) return;
      const pickedWord = q.options[i];
      if (!pickedWord) return;
      const ok = pickedWord.id === w.id;
      session.picked = i;
      session.lastOk = ok;
      recordAnswer(host, ok);
    }

    function submitSpell() {
      if (session.answered) return;
      const input = $('#spell-input');
      if (!input) return;
      const val = input.value.trim().toLowerCase();
      if (!val) return;
      const ok = val === w.word.toLowerCase();
      session.lastOk = ok;
      recordAnswer(host, ok);
    }

    if (!session.answered) {
      $$('.option', host).forEach(function (btn) {
        btn.addEventListener('click', function () { choose(+btn.dataset.opt); });
      });
      const spellOk = $('#spell-ok');
      if (spellOk) {
        spellOk.addEventListener('click', submitSpell);
        const input = $('#spell-input');
        input.focus();
        input.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { e.preventDefault(); submitSpell(); }
        });
      }
    } else {
      const next = $('#q-next');
      if (next) next.addEventListener('click', function () { goNext(host); });
    }

    $('#end-session').addEventListener('click', function () {
      WC.confirmBox({ title: '结束这一组？', text: '已经答过的题会照常记录。', okText: '结束' }).then(function (ok) {
        if (ok) finishSession(host);
      });
    });

    if (session.keyHandler) document.removeEventListener('keydown', session.keyHandler);
    session.keyHandler = function (e) {
      const tag = (e.target.tagName || '').toUpperCase();
      if (tag === 'INPUT' && e.key === 'Enter') {
        if (!session.answered) submitSpell();
        return;
      }
      if (session.answered) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goNext(host); }
        return;
      }
      if (q.type === 'spell') return;
      const k = e.key.toLowerCase();
      let i = 'abcd'.indexOf(k);
      if (i === -1 && /^[1-4]$/.test(k)) i = +k - 1;
      if (i >= 0 && i < 4) { e.preventDefault(); choose(i); }
    };
    document.addEventListener('keydown', session.keyHandler);
  }

  function recordAnswer(host, ok) {
    const w = session.q.word;
    session.answered = true;
    session.answers++;
    if (ok) session.correct++;
    else session.wrong.push(w);

    if (!session.seen[w.id]) {
      session.seen[w.id] = true;
      session.totalWords++;
      if (ok) session.firstOk++;
    }

    store.rate(w.id, ok ? 2 : 0);
    store.recordStudy(w.id, ok);
    WC.updateChrome();
    renderRun(host);
  }

  function goNext(host) {
    session.idx++;
    session.q = null;
    session.answered = false;
    session.picked = -1;
    session.lastOk = false;
    if (session.idx >= session.queue.length) finishSession(host);
    else renderRun(host);
  }

  function finishSession(host) {
    if (session.keyHandler) { document.removeEventListener('keydown', session.keyHandler); session.keyHandler = null; }
    session.elapsed = Math.max(1, Math.round((Date.now() - session.started) / 1000));
    session.active = false;
    session.done = true;
    renderDone(host);
  }

  function renderDone(host) {
    const words = session.totalWords;
    const acc = words ? Math.round(session.firstOk / words * 100) : 0;
    const secs = session.elapsed || Math.max(1, Math.round((Date.now() - session.started) / 1000));
    const wrongList = session.wrong.filter(function (w, i, a) { return a.findIndex(function (x) { return x.id === w.id; }) === i; });

    host.innerHTML =
      '<div class="done-card card">' +
        '<div class="done-icon">' + icon('check') + '</div>' +
        '<h2>' + (words ? '这一组完成了' : '词库里的词都过了一遍') + '</h2>' +
        '<p class="muted">' + (words
          ? (acc >= 80 ? '状态不错，继续保持。' : acc >= 50 ? '有难度，但错过的词已经排进复习了。' : '陌生的词有点多，明天它们会再来找你。')
          : '去写两句英文，或者明天再来。') + '</p>' +
        (words ? '<div class="done-stats">' +
          '<div><b>' + session.firstOk + ' / ' + words + '</b><span>答对</span></div>' +
          '<div><b>' + acc + '%</b><span>正确率</span></div>' +
          '<div><b>' + WC.fmtClock(secs) + '</b><span>用时</span></div>' +
        '</div>' : '') +
        (wrongList.length ? '<div class="wrong-block"><div class="wrong-title">这组错过的词（10 分钟后会再出现）</div>' +
          '<div class="wrong-chips">' + wrongList.slice(0, 20).map(function (w) {
            return '<span class="wrong-chip"><b>' + esc(w.word) + '</b>' + esc(w.cn) + '</span>';
          }).join('') + '</div></div>' : '') +
        '<div class="done-actions">' +
          '<button class="btn primary" id="again">' + icon('refresh') + '再学一组</button>' +
          '<button class="btn ghost" data-route="today">回到今日</button>' +
          '<button class="btn ghost" data-route="writing">' + icon('pen') + '去写两句</button>' +
        '</div>' +
      '</div>';

    $('#again').addEventListener('click', function () {
      session.done = false;
      newSession({});
      if (!session.active) {
        session.done = true;
        toast('没有更多可学的词了，可以在设置里多选词库或添加单词');
        renderDone(host);
        return;
      }
      renderRun(host);
    });
  }

  /* ============================================================
   * 词库
   * ============================================================ */
  const wordFilter = { q: '', deck: 'all', status: 'all', letter: 'all', limit: 60, open: {} };

  WCViews.words = {
    render: function (host) {
      const s = store.load();
      const c = store.counts();
      host.innerHTML =
        '<div class="card toolbar">' +
          '<div class="search-box">' + icon('search') +
            '<input id="word-q" type="search" placeholder="搜索单词或中文释义" value="' + esc(wordFilter.q) + '">' +
          '</div>' +
          '<div class="toolbar-row">' +
            '<div class="seg" id="deck-seg">' +
              ['all'].concat(wdata.decks.map(function (d) { return d.id; })).concat(['custom']).map(function (id) {
                const label = id === 'all' ? '全部' : deckName(id);
                return '<button class="seg-item ' + (wordFilter.deck === id ? 'on' : '') + '" data-deck="' + id + '">' + esc(label) + '</button>';
              }).join('') +
            '</div>' +
            '<button class="btn ghost sm" id="add-word">' + icon('plus') + '添加单词</button>' +
          '</div>' +
          '<div class="toolbar-row">' +
            '<div class="seg soft" id="status-seg">' +
              [['all', '全部'], ['new', '新词'], ['learning', '学习中'], ['review', '复习中'], ['mastered', '已掌握']].map(function (x) {
                return '<button class="seg-item ' + (wordFilter.status === x[0] ? 'on' : '') + '" data-status="' + x[0] + '">' + x[1] + '</button>';
              }).join('') +
            '</div>' +
            '<div class="toolbar-tools">' +
              '<select class="mini-select" id="letter-sel" title="按首字母筛选">' +
                ['all'].concat('ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('')).map(function (L) {
                  return '<option value="' + L + '" ' + (wordFilter.letter === L ? 'selected' : '') + '>' + (L === 'all' ? '全部字母' : L === '#' ? '其他' : L) + '</option>';
                }).join('') +
              '</select>' +
              '<span class="muted small">共 ' + c.total + ' 条 · 已掌握 ' + c.mastered + ' · 待复习 ' + c.due + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div id="word-list" class="word-list"></div>' +
        '<div id="add-word-panel"></div>';

      renderWordList();

      $('#word-q').addEventListener('input', WC.debounce(function (e) {
        wordFilter.q = e.target.value.trim().toLowerCase();
        wordFilter.limit = 60;
        renderWordList();
      }, 120));

      $$('#deck-seg .seg-item').forEach(function (b) {
        b.addEventListener('click', function () {
          wordFilter.deck = b.dataset.deck;
          wordFilter.limit = 60;
          $$('#deck-seg .seg-item').forEach(function (x) { x.classList.toggle('on', x === b); });
          renderWordList();
        });
      });
      $$('#status-seg .seg-item').forEach(function (b) {
        b.addEventListener('click', function () {
          wordFilter.status = b.dataset.status;
          wordFilter.limit = 60;
          $$('#status-seg .seg-item').forEach(function (x) { x.classList.toggle('on', x === b); });
          renderWordList();
        });
      });
      $('#letter-sel').addEventListener('change', function (e) {
        wordFilter.letter = e.target.value;
        wordFilter.limit = 60;
        renderWordList();
      });
      $('#add-word').addEventListener('click', showAddWord);
    }
  };

  function renderWordList() {
    const host = $('#word-list');
    if (!host) return;
    let list = store.allWords();
    if (wordFilter.deck !== 'all') list = list.filter(function (w) { return w.deck === wordFilter.deck; });
    if (wordFilter.status !== 'all') list = list.filter(function (w) { return store.statusOf(w.id) === wordFilter.status; });
    if (wordFilter.q) {
      list = list.filter(function (w) {
        return w.word.toLowerCase().indexOf(wordFilter.q) !== -1 || (w.cn || '').indexOf(wordFilter.q) !== -1;
      });
    }
    if (wordFilter.letter !== 'all') {
      list = list.filter(function (w) {
        const ch = w.word.charAt(0).toUpperCase();
        if (wordFilter.letter === '#') return !/[A-Z]/.test(ch);
        return ch === wordFilter.letter;
      });
    }

    if (!list.length) {
      host.innerHTML = '<div class="empty card">' + icon('search') + '<p>没有符合条件的单词</p></div>';
      return;
    }

    const total = list.length;
    const shown = list.slice(0, wordFilter.limit);

    host.innerHTML = shown.map(function (w) {
      const st = store.statusOf(w.id);
      const c = store.load().progress[w.id] || { reps: 0, ease: 2.5, due: 0 };
      const due = st === 'new' ? '未学' : (store.isDue(w.id) ? '待复习' : WC.fmtDue(c.due));
      const open = !!wordFilter.open[w.id];
      return '<div class="word-item ' + (open ? 'open' : '') + '" data-id="' + esc(w.id) + '">' +
        '<div class="word-row">' +
          '<div class="word-main">' +
            '<div class="word-head">' +
              '<b class="word-text">' + esc(w.word) + '</b>' +
              '<span class="phon">' + esc(w.phonetic || '') + '</span>' +
              '<button class="icon-btn sm" data-speak="' + esc(w.word) + '" title="朗读">' + icon('speaker') + '</button>' +
            '</div>' +
            '<div class="word-cn"><em>' + esc(w.pos || '') + '</em> ' + esc(w.cn) + '</div>' +
          '</div>' +
          '<div class="word-side">' +
            '<span class="chip st-' + st + '">' + store.STATUS_LABEL[st] + '</span>' +
            '<span class="due small muted">' + esc(due) + '</span>' +
          '</div>' +
        '</div>' +
        (open ? '<div class="word-detail">' +
          (w.example ? '<p class="ex">' + highlight(w.example, w.word) + '</p><p class="ex-cn">' + esc(w.exampleCn || '') + '</p>' : '<p class="muted small">这个词还没有例句。</p>') +
          (w.forms ? '<p class="forms-line">变形：<b>' + esc(w.forms) + '</b></p>' : '') +
          (w.swap ? '<p class="swap-line">写作文时可替换：<b>' + esc(w.swap) + '</b></p>' : '') +
          '<div class="detail-meta muted small">复习 ' + c.reps + ' 次 · 难度系数 ' + c.ease.toFixed(2) + ' · 下次 ' + (st === 'new' ? '未安排' : WC.fmtDue(c.due)) + '</div>' +
          '<div class="detail-actions">' +
            '<button class="btn tiny ghost" data-act="speak">' + icon('speaker') + '朗读</button>' +
            '<button class="btn tiny ghost" data-act="master">' + icon('check') + '标记已掌握</button>' +
            '<button class="btn tiny ghost" data-act="reset">' + icon('refresh') + '重新学习</button>' +
            (w.custom ? '<button class="btn tiny danger-ghost" data-act="delete">' + icon('trash') + '删除</button>' : '') +
          '</div>' +
        '</div>' : '') +
      '</div>';
    }).join('') +
    '<div class="list-foot">' +
      (total > shown.length
        ? '<button class="btn ghost sm" id="load-more">再显示 ' + Math.min(80, total - shown.length) + ' 条（还剩 ' + (total - shown.length) + '）</button>'
        : '<span class="muted small">共 ' + total + ' 条</span>') +
    '</div>';

    const moreBtn = $('#load-more');
    if (moreBtn) moreBtn.addEventListener('click', function () {
      wordFilter.limit += 80;
      renderWordList();
    });

    $$('.word-row', host).forEach(function (row) {
      row.addEventListener('click', function (e) {
        if (e.target.closest('[data-speak]')) return;
        const id = row.parentElement.dataset.id;
        wordFilter.open[id] = !wordFilter.open[id];
        renderWordList();
      });
    });
    $$('[data-speak]', host).forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); WC.speak(b.dataset.speak); });
    });
    $$('.word-detail [data-act]', host).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        const id = b.closest('.word-item').dataset.id;
        const act = b.dataset.act;
        if (act === 'speak') WC.speak(store.getWord(id).word);
        if (act === 'master') {
          const c = store.card(id);
          c.state = 'mastered'; c.interval = 30; c.due = Date.now() + 30 * store.DAY; c.reps = Math.max(c.reps, 4);
          store.save(); toast('已标记为掌握'); renderWordList();
        }
        if (act === 'reset') {
          delete store.load().progress[id];
          store.save(); toast('已重置，下次会当作新词'); renderWordList();
        }
        if (act === 'delete') {
          WC.confirmBox({ title: '删除这个单词？', text: store.getWord(id).word, danger: true, okText: '删除' }).then(function (ok) {
            if (ok) { store.removeCustomWord(id); delete wordFilter.open[id]; renderWordList(); toast('已删除'); }
          });
        }
      });
    });
  }

  function showAddWord() {
    const panel = $('#add-word-panel');
    panel.innerHTML =
      '<dialog class="dialog wide" id="add-dialog">' +
        '<h3>添加自己的单词</h3>' +
        '<div class="form-grid">' +
          '<label>单词 <input id="aw-word" placeholder="例如 resilient"></label>' +
          '<label>音标 <input id="aw-phonetic" placeholder="/rɪˈzɪliənt/"></label>' +
          '<label>词性 <input id="aw-pos" placeholder="adj."></label>' +
          '<label>中文释义 <input id="aw-cn" placeholder="有韧性的；能恢复的"></label>' +
        '</div>' +
        '<label class="full">例句（可选）<input id="aw-example" placeholder="She is resilient in the face of setbacks."></label>' +
        '<div class="dialog-actions">' +
          '<button class="btn ghost" data-act="cancel">取消</button>' +
          '<button class="btn primary" data-act="ok">添加</button>' +
        '</div>' +
      '</dialog>';
    const dlg = $('#add-dialog');
    dlg.showModal();
    $('#aw-word').focus();
    dlg.addEventListener('click', function (e) {
      const act = e.target.getAttribute && e.target.getAttribute('data-act');
      if (act === 'cancel' || e.target === dlg) { dlg.close(); dlg.remove(); return; }
      if (act === 'ok') {
        const res = store.addCustomWord({
          word: $('#aw-word').value, phonetic: $('#aw-phonetic').value, pos: $('#aw-pos').value,
          cn: $('#aw-cn').value, example: $('#aw-example').value
        });
        if (!res.ok) { toast(res.msg); return; }
        dlg.close(); dlg.remove();
        toast('已加入词库，下一组就会遇到它');
        WC.renderRoute();
      }
    });
    dlg.addEventListener('close', function () { dlg.remove(); }, { once: true });
  }

  /* ============================================================
   * 小测
   * ============================================================ */
  const quiz = { list: [], idx: 0, score: 0, wrong: [], answered: false, started: 0, active: false, done: false, keyHandler: null };

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function buildQuiz(count) {
    let pool = store.allWords().filter(function (w) { return store.statusOf(w.id) !== 'new'; });
    if (pool.length < count) {
      pool = pool.concat(store.allWords().filter(function (w) { return store.statusOf(w.id) === 'new'; }));
    }
    pool = shuffle(pool).slice(0, count);
    const types = ['en2cn', 'cn2en', 'spell', 'en2cn', 'cn2en'];
    return pool.map(function (w, i) {
      const type = types[i % types.length];
      let options = [];
      if (type !== 'spell') {
        const others = shuffle(store.allWords().filter(function (x) { return x.id !== w.id && x.cn !== w.cn; })).slice(0, 3);
        options = shuffle([w].concat(others));
      }
      return { word: w, type: type, options: options };
    });
  }

  WCViews.quiz = {
    render: function (host) {
      if (quiz.active && !quiz.done) return renderQuizQuestion(host);
      if (quiz.done) return renderQuizDone(host);
      return renderQuizStart(host);
    },
    leave: function () {
      if (quiz.keyHandler) { document.removeEventListener('keydown', quiz.keyHandler); quiz.keyHandler = null; }
    }
  };

  function renderQuizStart(host) {
    const c = store.counts();
    host.innerHTML =
      '<div class="quiz-start card">' +
        '<div class="quiz-emoji">' + icon('target') + '</div>' +
        '<h2>十道题，看看记住了多少</h2>' +
        '<p class="muted">从学过的词里出题：英译中、中译英、拼写填空。答错的词会重新进入复习。</p>' +
        '<div class="quiz-facts">' +
          '<div><b>' + (c.learning + c.review + c.mastered) + '</b><span>可出题的词</span></div>' +
          '<div><b>' + c.due + '</b><span>待复习</span></div>' +
        '</div>' +
        '<button class="btn primary lg" id="quiz-go">' + icon('target') + '开始小测</button>' +
      '</div>';
    $('#quiz-go').addEventListener('click', function () {
      quiz.list = buildQuiz(10);
      quiz.idx = 0; quiz.score = 0; quiz.wrong = []; quiz.answered = false;
      quiz.started = Date.now(); quiz.active = true; quiz.done = false;
      renderQuizQuestion(host);
    });
  }

  function renderQuizQuestion(host) {
    const q = quiz.list[quiz.idx];
    if (!q) return finishQuiz(host);
    const w = q.word;
    const pct = Math.round(quiz.idx / quiz.list.length * 100);

    let body = '';
    if (q.type === 'en2cn') {
      body = '<div class="q-word">' + esc(w.word) + '</div>' +
        '<div class="q-sub"><span class="phon">' + esc(w.phonetic || '') + '</span>' +
        '<button class="icon-btn sm" data-speak="' + esc(w.word) + '">' + icon('speaker') + '</button></div>' +
        '<div class="options">' + q.options.map(function (o, i) {
          return '<button class="option" data-opt="' + i + '"><span class="opt-key">' + 'ABCD'[i] + '</span><span>' + esc(o.cn) + '</span></button>';
        }).join('') + '</div>';
    } else if (q.type === 'cn2en') {
      body = '<div class="q-cn"><em>' + esc(w.pos || '') + '</em> ' + esc(w.cn) + '</div>' +
        '<div class="options">' + q.options.map(function (o, i) {
          return '<button class="option" data-opt="' + i + '"><span class="opt-key">' + 'ABCD'[i] + '</span><span class="opt-en">' + esc(o.word) + '</span></button>';
        }).join('') + '</div>';
    } else {
      body = '<div class="q-cn"><em>' + esc(w.pos || '') + '</em> ' + esc(w.cn) + '</div>' +
        '<p class="hint">首字母 ' + esc(w.word[0]) + ' · 共 ' + w.word.length + ' 个字母</p>' +
        '<div class="spell-row"><input id="spell-input" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="输入英文单词">' +
        '<button class="btn primary" id="spell-ok">确定</button></div>';
    }

    host.innerHTML =
      '<div class="run-top">' +
        '<div class="run-progress"><div class="run-bar" style="width:' + pct + '%"></div></div>' +
        '<div class="run-meta"><span>第 ' + (quiz.idx + 1) + ' / ' + quiz.list.length + ' 题</span><span class="chip">得分 ' + quiz.score + '</span></div>' +
      '</div>' +
      '<div class="quiz-card card">' +
        '<div class="q-type">' + ({ en2cn: '英 → 中', cn2en: '中 → 英', spell: '拼写' })[q.type] + '</div>' +
        body +
        '<div class="q-feedback" id="q-feedback"></div>' +
        '<div class="q-actions"><button class="btn primary" id="q-next" hidden>下一题' + icon('arrow') + '</button></div>' +
      '</div>';

    $$('[data-speak]', host).forEach(function (b) {
      b.addEventListener('click', function () { WC.speak(b.dataset.speak); });
    });

    if (q.type === 'spell') {
      const input = $('#spell-input');
      input.focus();
      $('#spell-ok').addEventListener('click', function () { submitSpell(input.value); });
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submitSpell(input.value); });
    } else {
      $$('.option', host).forEach(function (btn) {
        btn.addEventListener('click', function () { submitChoice(+btn.dataset.opt); });
      });
      if (quiz.keyHandler) document.removeEventListener('keydown', quiz.keyHandler);
      quiz.keyHandler = function (e) {
        const i = 'abcd'.indexOf(e.key.toLowerCase());
        if (i === -1) return;
        const btn = host.querySelectorAll('.option')[i];
        if (btn) btn.click();
      };
      document.addEventListener('keydown', quiz.keyHandler);
    }
    $('#q-next').addEventListener('click', nextQuestion);
  }

  function submitChoice(pick) {
    if (quiz.answered) return;
    quiz.answered = true;
    const q = quiz.list[quiz.idx];
    const w = q.word;
    const correctIndex = q.options.findIndex(function (o) { return o.id === w.id; });
    const ok = pick === correctIndex;
    $$('.option').forEach(function (btn, i) {
      if (i === correctIndex) btn.classList.add('right');
      else if (i === pick) btn.classList.add('wrong');
      btn.disabled = true;
    });
    afterAnswer(ok);
  }

  function submitSpell(val) {
    if (quiz.answered) return;
    const q = quiz.list[quiz.idx];
    const ok = val.trim().toLowerCase() === q.word.word.toLowerCase();
    quiz.answered = true;
    $('#spell-input').disabled = true;
    $('#spell-ok').disabled = true;
    $('#spell-input').classList.add(ok ? 'right' : 'wrong');
    afterAnswer(ok);
  }

  function afterAnswer(ok) {
    const q = quiz.list[quiz.idx];
    const w = q.word;
    if (ok) { quiz.score++; } else { quiz.wrong.push(w); }
    store.rate(w.id, ok ? 2 : 0);
    store.recordStudy(w.id, ok);
    WC.updateChrome();

    const scoreChip = document.querySelector('.view-quiz .run-meta .chip');
    if (scoreChip) scoreChip.textContent = '得分 ' + quiz.score;

    const fb = $('#q-feedback');
    fb.innerHTML =
      '<div class="fb ' + (ok ? 'ok' : 'no') + '">' +
        '<b>' + (ok ? '对了' : '答案是 ' + esc(w.word)) + '</b>' +
        '<p><em>' + esc(w.pos) + '</em> ' + esc(w.cn) + '</p>' +
        (w.example ? '<p class="ex">' + highlight(w.example, w.word) + '</p>' : '') +
      '</div>';
    const next = $('#q-next');
    next.hidden = false;
    next.focus();
    if (ok) {
      setTimeout(function () {
        if (quiz.answered && $('#q-next') && !$('#q-next').hidden) nextQuestion();
      }, 1100);
    }
  }

  function nextQuestion() {
    quiz.answered = false;
    quiz.idx++;
    const host = $('#view');
    if (quiz.idx >= quiz.list.length) finishQuiz(host);
    else renderQuizQuestion(host);
  }

  function finishQuiz(host) {
    quiz.active = false;
    quiz.done = true;
    if (quiz.keyHandler) { document.removeEventListener('keydown', quiz.keyHandler); quiz.keyHandler = null; }
    const total = quiz.list.length;
    const pct = Math.round(quiz.score / total * 100);
    host.innerHTML =
      '<div class="done-card card">' +
        '<div class="done-icon">' + icon('target') + '</div>' +
        '<h2>' + quiz.score + ' / ' + total + ' 题</h2>' +
        '<p class="muted">' + (pct === 100 ? '全对，这组词可以放心了。' : pct >= 60 ? '大部分记住了，错的那几个明天再见。' : '错得多没关系——这些词已经自动排进复习了。') + '</p>' +
        (quiz.wrong.length ? '<div class="wrong-list">' + quiz.wrong.map(function (w) {
          return '<div class="wrong-item"><b>' + esc(w.word) + '</b> <span class="muted">' + esc(w.cn) + '</span></div>';
        }).join('') + '</div>' : '') +
        '<div class="done-actions">' +
          '<button class="btn primary" id="quiz-again">' + icon('refresh') + '再测一次</button>' +
          '<button class="btn ghost" data-route="study">去背单词</button>' +
        '</div>' +
      '</div>';
    $('#quiz-again').addEventListener('click', function () {
      quiz.done = false; quiz.list = buildQuiz(10);
      quiz.idx = 0; quiz.score = 0; quiz.wrong = []; quiz.answered = false;
      quiz.started = Date.now(); quiz.active = true;
      renderQuizQuestion(host);
    });
  }

  /* ============================================================
   * 设置
   * ============================================================ */
  WCViews.settings = {
    render: function (host) {
      const s = store.load();
      const st = s.settings;
      const providers = [
        { id: 'deepseek', name: 'DeepSeek', base: 'https://api.deepseek.com', model: 'deepseek-chat' },
        { id: 'openai', name: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
        { id: 'custom', name: '自定义', base: '', model: '' }
      ];
      let provider = 'custom';
      if (st.apiBase.indexOf('deepseek') !== -1) provider = 'deepseek';
      else if (st.apiBase.indexOf('openai') !== -1) provider = 'openai';

      host.innerHTML =
        '<div class="settings-grid">' +
          '<div class="card">' +
            '<div class="card-head"><h3>' + icon('key') + ' AI 接口</h3>' +
              '<span class="chip ' + (st.apiKey ? 'st-mastered' : 'st-new') + '">' + (st.apiKey ? '已配置' : '未配置') + '</span></div>' +
            '<div class="api-layout">' +
              '<div>' +
                '<p class="muted small">写作批改需要一个支持 OpenAI 格式的接口。Key 只保存在这台电脑的浏览器里，不会发到别处。</p>' +
                '<div class="prov-row">' + providers.map(function (p) {
                  return '<button class="seg-item ' + (provider === p.id ? 'on' : '') + '" data-provider="' + p.id + '">' + p.name + '</button>';
                }).join('') + '</div>' +
                '<div class="form-stack">' +
                  '<label>接口地址 <input id="set-base" value="' + esc(st.apiBase) + '" placeholder="https://api.deepseek.com"></label>' +
                  '<label>模型 <input id="set-model" value="' + esc(st.model) + '" placeholder="deepseek-chat"></label>' +
                  '<label>API Key <input id="set-key" type="password" value="' + esc(st.apiKey) + '" placeholder="sk-..."></label>' +
                '</div>' +
                '<div class="row-between">' +
                  '<button class="btn ghost sm" id="test-api">' + icon('sparkle') + '测试连接</button>' +
                  '<span class="muted small" id="api-status"></span>' +
                '</div>' +
              '</div>' +
              '<aside class="api-help">' +
                '<h4>怎么拿到 Key</h4>' +
                '<ol>' +
                  '<li>打开 <code>platform.deepseek.com</code>，注册并登录</li>' +
                  '<li>在「API keys」页面点「创建 API key」，复制生成的字符串</li>' +
                  '<li>粘贴到左边的输入框，点「测试连接」看到成功就行</li>' +
                '</ol>' +
                '<p>一次作文批改大约消耗 2–3 千 token，花费通常不到一分钱。</p>' +
                '<p>也支持任何 OpenAI 兼容接口：Kimi、智谱、通义、Ollama 本地模型等，把地址和模型名换成对应的即可。</p>' +
              '</aside>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-head"><h3>' + icon('target') + ' 学习设置</h3></div>' +
            '<div class="form-grid">' +
              '<label>每日目标（词）<input id="set-goal" type="number" min="5" max="200" value="' + st.dailyGoal + '"></label>' +
              '<label>每天最多新词<input id="set-new" type="number" min="1" max="80" value="' + st.newPerDay + '"></label>' +
            '</div>' +
            '<div class="field-block"><span class="field-label">参与学习的词库</span>' +
              '<div class="check-row">' + wdata.decks.map(function (d) {
                const on = st.deckIds.indexOf(d.id) !== -1;
                return '<label class="check"><input type="checkbox" data-deck="' + d.id + '" ' + (on ? 'checked' : '') + '><span>' + esc(d.name) + '</span></label>';
              }).join('') + '</div>' +
            '</div>' +
            '<div class="field-block"><span class="field-label">外观</span>' +
              '<div class="seg soft" id="theme-seg">' +
                '<button class="seg-item ' + (st.theme !== 'dark' ? 'on' : '') + '" data-theme="light">浅色</button>' +
                '<button class="seg-item ' + (st.theme === 'dark' ? 'on' : '') + '" data-theme="dark">深色</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-head"><h3>' + icon('download') + ' 数据</h3></div>' +
            '<p class="muted small">共 ' + Object.keys(s.progress).length + ' 条学习记录 · ' + s.custom.length + ' 个自建单词 · ' + s.writing.length + ' 篇批改记录。</p>' +
            '<div class="btn-row">' +
              '<button class="btn ghost sm" id="export">' + icon('download') + '导出备份</button>' +
              '<button class="btn ghost sm" id="import">' + icon('upload') + '导入备份</button>' +
              '<button class="btn danger-ghost sm" id="reset">' + icon('trash') + '清空数据</button>' +
            '</div>' +
            '<input type="file" id="import-file" accept="application/json,.json" hidden>' +
          '</div>' +

          '<div class="card about">' +
            '<div class="card-head"><h3>' + icon('info') + ' 关于</h3><span class="muted small">v1.0</span></div>' +
            '<p class="muted small">词匠 WordCraft 是一个纯本地的英语学习小应用：高中 3500 词 + 高频短语、答题式背单词、间隔重复复习、高考文体写作批改。没有账号、没有服务器，所有数据都在你自己的浏览器里。</p>' +
            '<p class="muted small">没有 API Key 时，写作页可以用“本地演示”跑一遍，它会检查 30 类中国人常见错误。</p>' +
          '</div>' +
        '</div>';

      /* API 配置 */
      const saveApi = WC.debounce(function () {
        store.setSetting('apiBase', $('#set-base').value.trim());
        store.setSetting('model', $('#set-model').value.trim());
        store.setSetting('apiKey', $('#set-key').value.trim());
      }, 400);
      ['set-base', 'set-model', 'set-key'].forEach(function (id) {
        $('#' + id).addEventListener('input', saveApi);
      });
      $$('[data-provider]').forEach(function (b) {
        b.addEventListener('click', function () {
          const p = providers.filter(function (x) { return x.id === b.dataset.provider; })[0];
          $$('[data-provider]').forEach(function (x) { x.classList.toggle('on', x === b); });
          if (p.base) { $('#set-base').value = p.base; store.setSetting('apiBase', p.base); }
          if (p.model) { $('#set-model').value = p.model; store.setSetting('model', p.model); }
        });
      });
      $('#test-api').addEventListener('click', function () {
        const status = $('#api-status');
        status.textContent = '正在连接…';
        status.className = 'muted small';
        WCWriting.testApi().then(function (res) {
          status.textContent = res.ok ? '连接成功 · ' + res.model : '失败：' + res.msg;
          status.className = res.ok ? 'ok-text small' : 'err-text small';
        });
      });

      /* 学习设置 */
      $('#set-goal').addEventListener('change', function (e) {
        store.setSetting('dailyGoal', Math.max(5, Math.min(200, +e.target.value || 20)));
        toast('每日目标已更新');
      });
      $('#set-new').addEventListener('change', function (e) {
        store.setSetting('newPerDay', Math.max(1, Math.min(80, +e.target.value || 10)));
        toast('每天新词数已更新');
      });
      $$('.check input').forEach(function (cb) {
        cb.addEventListener('change', function () {
          const list = store.load().settings.deckIds.slice();
          const id = cb.dataset.deck;
          const i = list.indexOf(id);
          if (cb.checked && i === -1) list.push(id);
          if (!cb.checked && i !== -1) list.splice(i, 1);
          if (!list.length) { cb.checked = true; toast('至少保留一个词库'); return; }
          store.setSetting('deckIds', list);
        });
      });
      $$('#theme-seg .seg-item').forEach(function (b) {
        b.addEventListener('click', function () {
          store.setSetting('theme', b.dataset.theme);
          WC.applyTheme(b.dataset.theme);
          $$('#theme-seg .seg-item').forEach(function (x) { x.classList.toggle('on', x === b); });
        });
      });

      /* 数据 */
      $('#export').addEventListener('click', function () {
        const blob = new Blob([store.exportJSON()], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'wordcraft-' + store.today() + '.json';
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
        toast('已导出备份');
      });
      $('#import').addEventListener('click', function () { $('#import-file').click(); });
      $('#import-file').addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function () {
          const res = store.importJSON(String(reader.result));
          if (!res.ok) { toast(res.msg); return; }
          toast('导入成功');
          WC.applyTheme(store.load().settings.theme);
          WC.renderRoute();
        };
        reader.readAsText(file);
      });
      $('#reset').addEventListener('click', function () {
        WC.confirmBox({ title: '清空所有数据？', text: '学习进度、自建单词和批改记录都会被删除，无法恢复。', danger: true, okText: '全部清空' }).then(function (ok) {
          if (!ok) return;
          store.reset();
          WC.applyTheme('light');
          toast('已清空');
          WC.renderRoute();
        });
      });
    }
  };
})(window);
