/* 词匠 WordCraft · 状态与间隔重复
 * 全部数据存在 localStorage（文件路径 origin），不上传任何服务器。
 */
(function (global) {
  'use strict';

  const KEY = 'wordcraft.v1';
  const DAY = 86400000;
  const MIN = 60000;

  const DEFAULTS = {
    version: 1,
    settings: {
      apiBase: 'https://api.deepseek.com',
      apiKey: '',
      model: 'deepseek-chat',
      deckIds: ['hs', 'phrases'],
      dailyGoal: 20,
      newPerDay: 20,
      sessionSize: 20,
      theme: 'light'
    },
    progress: {},
    custom: [],
    customPrompts: [],
    days: {},
    streak: { days: 0, last: '' },
    writing: [],
    ui: { genre: 'letter', lastPrompt: 'p-invite' }
  };

  let state = null;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function deepMerge(base, patch) {
    if (!patch || typeof patch !== 'object') return base;
    Object.keys(patch).forEach(function (k) {
      if (patch[k] && typeof patch[k] === 'object' && !Array.isArray(patch[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
        deepMerge(base[k], patch[k]);
      } else if (patch[k] !== undefined) {
        base[k] = patch[k];
      }
    });
    return base;
  }

  function load() {
    if (state) return state;
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { /* 隐私模式 */ }
    state = clone(DEFAULTS);
    if (raw) {
      try { deepMerge(state, JSON.parse(raw)); } catch (e) { console.warn('存档损坏，已重置', e); }
    }
    migrate(state);
    return state;
  }

  /* 旧版（core/plus/upgrade 三个小词库）升级到 3500 词库 */
  function migrate(s) {
    let changed = false;
    const oldPrefix = /^(core|plus|upgrade):(.+)$/;
    Object.keys(s.progress || {}).forEach(function (k) {
      const m = k.match(oldPrefix);
      if (!m) return;
      const nk = 'hs:' + m[2];
      if (global.WCWords && !global.WCWords.words.some(function (w) { return w.id === nk; })) return;
      if (!s.progress[nk]) s.progress[nk] = s.progress[k];
      delete s.progress[k];
      changed = true;
    });
    if (Array.isArray(s.settings.deckIds) && s.settings.deckIds.some(function (d) { return d === 'core' || d === 'plus' || d === 'upgrade'; })) {
      s.settings.deckIds = ['hs', 'phrases'];
      changed = true;
    }
    if (!s.settings.sessionSize) { s.settings.sessionSize = 20; changed = true; }
    if (!s.settings.deckIds || !s.settings.deckIds.length) { s.settings.deckIds = ['hs', 'phrases']; changed = true; }
    if (changed) save(true);
  }

  let saveTimer = null;
  function save(now) {
    if (now) {
      clearTimeout(saveTimer);
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('保存失败', e); }
      return;
    }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { save(true); }, 250);
  }

  /* ---------------- 日期 ---------------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function dayKey(d) {
    const t = d || new Date();
    return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  }
  function shiftDay(key, delta) {
    const p = key.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2]);
    d.setDate(d.getDate() + delta);
    return dayKey(d);
  }
  function today() { return dayKey(new Date()); }

  /* ---------------- 词表 ---------------- */
  function builtinWords() {
    return (global.WCWords && global.WCWords.words) || [];
  }

  function allWords() {
    const custom = load().custom.map(function (w) { return Object.assign({ deck: 'custom', custom: true }, w); });
    return custom.concat(builtinWords());
  }

  const wordIndex = {};
  function indexWords() {
    allWords().forEach(function (w) {
      if (!wordIndex[w.id]) wordIndex[w.id] = w;
    });
  }
  function getWord(id) {
    if (!Object.keys(wordIndex).length) indexWords();
    return wordIndex[id] || null;
  }
  function reindex() { Object.keys(wordIndex).forEach(function (k) { delete wordIndex[k]; }); indexWords(); }

  function deckWords(deckIds) {
    const ids = deckIds || load().settings.deckIds;
    return allWords().filter(function (w) { return ids.indexOf(w.deck) !== -1 || w.deck === 'custom'; });
  }

  /* ---------------- 学习进度 ---------------- */
  function card(id) {
    const s = load();
    if (!s.progress[id]) {
      s.progress[id] = { state: 'new', ease: 2.5, interval: 0, due: 0, reps: 0, lapses: 0, last: 0 };
    }
    return s.progress[id];
  }

  function statusOf(id) {
    const p = load().progress[id];
    if (!p || p.state === 'new') return 'new';
    return p.state;
  }

  const STATUS_LABEL = { new: '新词', learning: '学习中', review: '复习中', mastered: '已掌握' };

  /**
   * 评分：0 忘记 / 1 模糊 / 2 记得 / 3 太简单
   */
  function rate(id, grade) {
    const s = load();
    const c = card(id);
    const now = Date.now();
    c.reps += 1;
    c.last = now;

    if (grade === 0) {
      c.lapses += 1;
      c.ease = Math.max(1.3, c.ease - 0.2);
      c.interval = 0;
      c.due = now + 10 * MIN;
      c.state = 'learning';
    } else if (grade === 1) {
      c.ease = Math.max(1.3, c.ease - 0.15);
      c.interval = c.interval < 1 ? 1 : Math.max(1, Math.round(c.interval * 1.2));
      c.due = now + c.interval * DAY;
      c.state = 'learning';
    } else if (grade === 2) {
      c.ease = Math.min(3, c.ease + 0.02);
      c.interval = c.interval < 1 ? 1 : Math.round(c.interval * c.ease);
      c.due = now + c.interval * DAY;
      c.state = c.interval >= 21 && c.reps >= 4 ? 'mastered' : 'review';
    } else {
      c.ease = Math.min(3, c.ease + 0.08);
      c.interval = c.interval < 1 ? 3 : Math.round(c.interval * c.ease * 1.3);
      c.due = now + c.interval * DAY;
      c.state = c.interval >= 15 ? 'mastered' : 'review';
    }
    save();
    return c;
  }

  function isDue(id, now) {
    const p = load().progress[id];
    if (!p || p.state === 'new') return false;
    return (p.due || 0) <= (now || Date.now());
  }

  function dueWords(deckIds, now) {
    return deckWords(deckIds)
      .filter(function (w) { return isDue(w.id, now); })
      .sort(function (a, b) { return (load().progress[a.id].due || 0) - (load().progress[b.id].due || 0); });
  }

  function newWords(deckIds) {
    return deckWords(deckIds)
      .filter(function (w) { return statusOf(w.id) === 'new'; })
      .sort(function (a, b) { return wordHash(a.id) - wordHash(b.id); });
  }

  /* 固定打散：新词按 id 哈希排序，每次顺序一致，但不会永远从 "a" 开始 */
  function wordHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function counts(deckIds) {
    const s = load();
    const list = deckWords(deckIds);
    let fresh = 0, learning = 0, review = 0, mastered = 0, due = 0;
    const now = Date.now();
    list.forEach(function (w) {
      const st = statusOf(w.id);
      if (st === 'new') fresh++;
      else if (st === 'learning') learning++;
      else if (st === 'review') review++;
      else mastered++;
      if (isDue(w.id, now)) due++;
    });
    return { total: list.length, fresh: fresh, learning: learning, review: review, mastered: mastered, due: due };
  }

  /* ---------------- 每日统计 ---------------- */
  function dayStats(key) {
    const s = load();
    const k = key || today();
    if (!s.days[k]) s.days[k] = { ids: [], correct: 0, total: 0, write: 0 };
    return s.days[k];
  }

  function recordStudy(id, correct) {
    const s = load();
    const d = dayStats();
    if (d.ids.indexOf(id) === -1) { d.ids.push(id); d.count = d.ids.length; }
    d.total += 1;
    if (correct) d.correct += 1;
    bumpStreak();
    save();
  }

  function recordWriting() {
    const d = dayStats();
    d.write = (d.write || 0) + 1;
    bumpStreak();
    save();
  }

  function bumpStreak() {
    const s = load();
    const t = today();
    if (s.streak.last === t) return;
    s.streak.days = s.streak.last === shiftDay(t, -1) ? (s.streak.days || 0) + 1 : 1;
    s.streak.last = t;
  }

  function todaySummary() {
    const d = dayStats();
    const goal = load().settings.dailyGoal || 20;
    const done = d.ids.length;
    return {
      done: done,
      goal: goal,
      pct: Math.min(100, Math.round(done / goal * 100)),
      correct: d.correct,
      total: d.total,
      write: d.write || 0,
      streak: load().streak.days || 0
    };
  }

  function lastDays(n) {
    const s = load();
    const out = [];
    const t = today();
    for (let i = n - 1; i >= 0; i--) {
      const k = shiftDay(t, -i);
      const d = s.days[k];
      out.push({ key: k, count: d ? (d.ids ? d.ids.length : 0) : 0, write: d ? (d.write || 0) : 0 });
    }
    return out;
  }

  /**
   * 生成一组学习卡：到期复习词 + 新词，交替排列
   */
  function buildQueue(opts) {
    opts = opts || {};
    const s = load();
    const deckIds = opts.deckIds || s.settings.deckIds;
    const limit = opts.limit || 20;
    const newLimit = opts.newLimit != null ? opts.newLimit : (s.settings.newPerDay || 10);

    let due = dueWords(deckIds);
    let fresh = newWords(deckIds);
    if (opts.mode === 'new') due = [];
    if (opts.mode === 'due') fresh = [];

    fresh = fresh.slice(0, newLimit);
    const total = Math.min(limit, due.length + fresh.length);

    const queue = [];
    let di = 0, fi = 0, turn = 0;
    while (queue.length < total) {
      const wantNew = (turn % 3 === 2) || (di >= due.length);
      if (wantNew && fi < fresh.length) { queue.push(fresh[fi++]); turn++; }
      else if (di < due.length) { queue.push(due[di++]); turn++; }
      else if (fi < fresh.length) { queue.push(fresh[fi++]); turn++; }
      else break;
    }
    return queue;
  }

  /* ---------------- 自定义单词 ---------------- */
  function addCustomWord(w) {
    const s = load();
    const word = (w.word || '').trim();
    if (!word) return { ok: false, msg: '请填写单词' };
    if (allWords().some(function (x) { return x.word.toLowerCase() === word.toLowerCase(); })) {
      return { ok: false, msg: '词库里已经有这个词了' };
    }
    const item = {
      id: 'custom:' + word.toLowerCase() + ':' + Math.random().toString(36).slice(2, 6),
      word: word,
      phonetic: (w.phonetic || '').trim(),
      pos: (w.pos || '').trim(),
      cn: (w.cn || '').trim() || '（未填写释义）',
      example: (w.example || '').trim(),
      exampleCn: '',
      swap: ''
    };
    s.custom.unshift(item);
    reindex();
    save();
    return { ok: true, item: item };
  }

  function removeCustomWord(id) {
    const s = load();
    s.custom = s.custom.filter(function (w) { return w.id !== id; });
    delete s.progress[id];
    reindex();
    save();
  }

  /* ---------------- 写作历史 ---------------- */
  function addWriting(entry) {
    const s = load();
    s.writing.unshift(entry);
    s.writing = s.writing.slice(0, 20);
    recordWriting();
    save();
  }
  function removeWriting(id) {
    const s = load();
    s.writing = s.writing.filter(function (x) { return x.id !== id; });
    save();
  }

  /* ---------------- AI 生成的题目 ---------------- */
  function addPrompt(p) {
    const s = load();
    const item = {
      id: 'ai-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000),
      genre: p.genre,
      title: String(p.title || 'AI 题目').slice(0, 40),
      text: String(p.text || ''),
      source: 'ai',
      at: Date.now()
    };
    s.customPrompts.unshift(item);
    save(true);
    return item;
  }
  function removePrompt(id) {
    const s = load();
    s.customPrompts = (s.customPrompts || []).filter(function (x) { return x.id !== id; });
    save(true);
  }

  /* ---------------- 数据导入导出 ---------------- */
  function exportJSON() {
    return JSON.stringify({ app: 'wordcraft', exportedAt: new Date().toISOString(), data: load() }, null, 2);
  }
  function importJSON(text) {
    let obj;
    try { obj = JSON.parse(text); } catch (e) { return { ok: false, msg: '不是合法的 JSON 文件' }; }
    const data = obj && obj.data ? obj.data : obj;
    if (!data || typeof data !== 'object' || !data.settings) return { ok: false, msg: '文件结构不对' };
    state = deepMerge(clone(DEFAULTS), data);
    reindex();
    save(true);
    return { ok: true };
  }
  function reset() {
    state = clone(DEFAULTS);
    reindex();
    save(true);
  }

  function setSetting(k, v) {
    load().settings[k] = v;
    save();
  }

  global.WCStore = {
    DAY: DAY,
    load: load,
    save: save,
    today: today,
    dayKey: dayKey,
    shiftDay: shiftDay,
    allWords: allWords,
    getWord: getWord,
    deckWords: deckWords,
    card: card,
    rate: rate,
    statusOf: statusOf,
    STATUS_LABEL: STATUS_LABEL,
    isDue: isDue,
    dueWords: dueWords,
    newWords: newWords,
    counts: counts,
    dayStats: dayStats,
    recordStudy: recordStudy,
    recordWriting: recordWriting,
    todaySummary: todaySummary,
    lastDays: lastDays,
    buildQueue: buildQueue,
    addCustomWord: addCustomWord,
    removeCustomWord: removeCustomWord,
    addWriting: addWriting,
    removeWriting: removeWriting,
    addPrompt: addPrompt,
    removePrompt: removePrompt,
    exportJSON: exportJSON,
    importJSON: importJSON,
    reset: reset,
    setSetting: setSetting,
    reindex: reindex
  };
})(window);
