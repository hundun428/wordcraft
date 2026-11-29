/* 词匠 WordCraft · 写作批改：AI 调用、本地演示、结果渲染 */
(function (global) {
  'use strict';

  const $ = WC.$, $$ = WC.$$, icon = WC.icon, esc = WC.esc, toast = WC.toast;
  const store = WCStore, data = WCData;

  const DRAFT_KEY = 'wordcraft.draft.v1';

  const state = {
    text: '',
    genre: 'letter',
    promptId: 'p-invite',
    result: null,
    source: '',
    loading: false,
    startedAt: 0,
    timer: null,
    abort: null,
    live: null
  };

  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        state.text = d.text || '';
        state.genre = d.genre || 'letter';
        state.promptId = d.promptId || 'p-invite';
      }
    } catch (e) { /* ignore */ }
    const s = store.load();
    if (!state.promptId && s.ui.lastPrompt) state.promptId = s.ui.lastPrompt;
  }
  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ text: state.text, genre: state.genre, promptId: state.promptId }));
    } catch (e) { /* ignore */ }
  }

  function countWords(t) {
    const m = String(t || '').trim().match(/[A-Za-z0-9'’\-]+/g);
    return m ? m.length : 0;
  }
  function allPrompts() {
    return data.PROMPTS.concat(store.load().customPrompts || []);
  }
  function promptsOf(genre) {
    return allPrompts().filter(function (p) { return p.genre === genre; });
  }
  function currentPrompt() {
    return allPrompts().filter(function (p) { return p.id === state.promptId; })[0] || promptsOf(state.genre)[0] || data.PROMPTS[0];
  }
  function promptMeta(p) {
    if (!p) return '';
    if (p.source === 'exam') return [p.year, p.exam].filter(Boolean).join(' · ');
    if (p.source === 'ai') return 'AI 生成';
    return '';
  }
  function promptGroups(genre) {
    const list = promptsOf(genre);
    return [
      { label: '高考真题', items: list.filter(function (p) { return p.source === 'exam'; }) },
      { label: '原创练习', items: list.filter(function (p) { return p.source !== 'exam' && p.source !== 'ai'; }) },
      { label: 'AI 生成', items: list.filter(function (p) { return p.source === 'ai'; }) }
    ].filter(function (g) { return g.items.length; });
  }
  function currentGenre() {
    const p = currentPrompt();
    return data.GENRES[p ? p.genre : state.genre] || data.GENRES.letter;
  }

  /* ============================================================
   * 页面骨架
   * ============================================================ */
  WCViews.writing = {
    render: function (host) {
      if (!state.text && !state.result) loadDraft();
      if (state.genre !== currentPrompt().genre) state.genre = currentPrompt().genre;

      const genre = data.GENRES[state.genre] || data.GENRES.letter;
      host.innerHTML =
        '<div class="writing-grid">' +
          '<div class="editor-col">' +
            '<div class="card editor-card">' +
              '<div class="editor-top">' +
                '<div class="seg soft" id="genre-seg">' +
                  Object.keys(data.GENRES).map(function (k) {
                    const g = data.GENRES[k];
                    return '<button class="seg-item ' + (state.genre === k ? 'on' : '') + '" data-genre="' + k + '">' + esc(g.name) + '</button>';
                  }).join('') +
                '</div>' +
                '<span class="chip">满分 ' + (genre.max || '不限') + ' · ' + promptsOf(state.genre).length + ' 题</span>' +
              '</div>' +
              '<div class="prompt-box" id="prompt-box">' +
                '<div class="prompt-head">' + icon('book') + '<span>题目</span>' +
                  '<span class="prompt-actions">' +
                    '<button class="btn tiny ghost" id="gen-prompt">' + icon('sparkle') + 'AI 出题</button>' +
                    '<button class="btn tiny ghost" id="shuffle-prompt">' + icon('refresh') + '换一题</button>' +
                    '<button class="btn tiny ghost" id="expand-prompt">展开</button>' +
                  '</span></div>' +
                '<div class="prompt-select-row">' +
                  '<select id="prompt-select" class="prompt-select">' +
                    promptGroups(state.genre).map(function (g) {
                      return '<optgroup label="' + esc(g.label) + '">' + g.items.map(function (p) {
                        return '<option value="' + esc(p.id) + '" ' + (p.id === state.promptId ? 'selected' : '') + '>' + esc(p.title) + '</option>';
                      }).join('') + '</optgroup>';
                    }).join('') +
                  '</select>' +
                  (currentPrompt().source === 'ai' ? '<button class="icon-btn sm" id="del-prompt" title="删除这道 AI 题目">' + icon('trash') + '</button>' : '') +
                '</div>' +
                (promptMeta(currentPrompt()) ? '<p class="prompt-meta">' + esc(promptMeta(currentPrompt())) + '</p>' : '') +
                '<p class="prompt-text">' + esc(currentPrompt().text).replace(/\n/g, '<br>') + '</p>' +
              '</div>' +
              '<textarea id="essay" spellcheck="true" lang="en" placeholder="在这里写，或者把写好的作文粘贴进来…&#10;&#10;哪怕只有三句话也可以。">' + esc(state.text) + '</textarea>' +
              '<div class="editor-foot">' +
                '<div class="foot-meta">' +
                  '<span id="wc-count"><b>0</b> 词</span>' +
                  '<span class="muted" id="wc-target">建议 ' + genre.words + ' 词左右</span>' +
                  '<span class="muted" id="wc-timer">' + icon('clock') + '<span>0:00</span></span>' +
                '</div>' +
                '<div class="foot-actions">' +
                  '<button class="btn tiny ghost" id="sample">试试示例</button>' +
                  '<button class="btn tiny ghost" id="clear">清空</button>' +
                  '<button class="btn ghost" id="local-check" title="不联网，用内置规则检查常见错误">' + icon('search') + '本地检查</button>' +
                  '<button class="btn primary" id="ai-check">' + icon('sparkle') + 'AI 批改</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div id="history-block"></div>' +
          '</div>' +
          '<div class="result-col" id="result-panel"></div>' +
        '</div>';

      bindEditor(host);
      renderHistory();
      renderResult();
      if (state.text) updateCount();
    },
    leave: function () {
      stopTimer();
      saveDraft();
    }
  };

  function bindEditor(host) {
    const ta = $('#essay');
    const genre = currentGenre();

    ta.addEventListener('input', function () {
      state.text = ta.value;
      if (!state.startedAt) startTimer();
      updateCount();
      saveDraftDebounced();
    });
    ta.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); runAI(); }
    });
    if (state.text) { startTimer(); }
    updateCount();

    $$('#genre-seg .seg-item').forEach(function (b) {
      b.addEventListener('click', function () {
        if (state.genre === b.dataset.genre) return;
        state.genre = b.dataset.genre;
        state.result = null;
        const list = promptsOf(state.genre);
        state.promptId = list.length ? list[0].id : state.promptId;
        saveDraft();
        WC.renderRoute();
      });
    });
    $('#expand-prompt').addEventListener('click', function () {
      const box = $('#prompt-box');
      const open = box.classList.toggle('expanded');
      this.textContent = open ? '收起' : '展开';
    });
    $('#prompt-select').addEventListener('change', function (e) {
      state.promptId = e.target.value;
      store.load().ui.lastPrompt = state.promptId;
      store.save();
      saveDraft();
      WC.renderRoute();
    });
    $('#gen-prompt').addEventListener('click', runGenerate);
    const delPrompt = $('#del-prompt');
    if (delPrompt) delPrompt.addEventListener('click', deletePrompt);
    $('#shuffle-prompt').addEventListener('click', function () {
      const list = promptsOf(state.genre);
      if (list.length < 2) { toast('这个文体只有一道题'); return; }
      const others = list.filter(function (p) { return p.id !== state.promptId; });
      state.promptId = others[Math.floor(Math.random() * others.length)].id;
      saveDraft();
      WC.renderRoute();
    });
    $('#clear').addEventListener('click', function () {
      if (!ta.value) return;
      WC.confirmBox({ title: '清空当前作文？', text: '清空后无法恢复。', okText: '清空' }).then(function (ok) {
        if (!ok) return;
        ta.value = ''; state.text = ''; state.result = null; state.startedAt = 0;
        stopTimer(); saveDraft(); updateCount(); renderResult();
        $('#wc-timer span').textContent = '0:00';
      });
    });
    $('#sample').addEventListener('click', function () {
      ta.value = SAMPLE;
      state.text = SAMPLE;
      startTimer(); updateCount(); saveDraft(); runLocal();
    });
    $('#local-check').addEventListener('click', runLocal);
    $('#ai-check').addEventListener('click', runAI);
  }

  const saveDraftDebounced = WC.debounce(saveDraft, 350);

  let countTimer = null;
  function updateCount() {
    const el = $('#wc-count');
    if (!el) return;
    const n = countWords(state.text);
    el.innerHTML = '<b>' + n + '</b> 词';
    const g = currentGenre();
    $('#wc-target').textContent = g.max ? '建议 ' + g.words + ' 词左右' : '不限字数';
  }

  function startTimer() {
    if (state.timer) return;
    state.startedAt = Date.now();
    state.timer = setInterval(function () {
      const t = $('#wc-timer span');
      if (!t) return;
      t.textContent = WC.fmtClock(Math.round((Date.now() - state.startedAt) / 1000));
    }, 1000);
  }
  function stopTimer() {
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
  }

  /* ============================================================
   * 本地演示检查
   * ============================================================ */
  function runLocal() {
    const text = state.text.trim();
    if (!text) { toast('先写几句再检查吧'); return; }
    setLoading(false);
    state.result = localCheck(text);
    state.source = 'local';
    renderResult();
    scrollToResult();
    store.addWriting({
      id: 'w-' + Date.now(), at: Date.now(), title: currentPrompt().title,
      genre: state.genre, text: text, result: state.result, source: 'local'
    });
    renderHistory();
  }

  function localCheck(text) {
    const errors = [];
    const taken = [];
    const rules = data.DEMO_RULES;

    rules.forEach(function (rule) {
      let re;
      try { re = new RegExp(rule.re.source, rule.re.flags.indexOf('g') === -1 ? rule.re.flags + 'g' : rule.re.flags); }
      catch (e) { return; }
      let m;
      let guard = 0;
      while ((m = re.exec(text)) !== null && guard++ < 40) {
        const s = m.index, e = s + m[0].length;
        if (!m[0].length) { re.lastIndex++; continue; }
        const overlap = taken.some(function (r) { return !(e <= r[0] || s >= r[1]); });
        if (!overlap) {
          taken.push([s, e]);
          let fix = '';
          try { fix = rule.fix ? rule.fix(m[0]) : ''; } catch (err) { fix = ''; }
          errors.push({
            original: m[0],
            correction: fix,
            type: rule.type,
            explanation: rule.msg,
            offset: s
          });
        }
      }
    });

    errors.sort(function (a, b) { return a.offset - b.offset; });

    // 生成修改稿：从后往前替换
    let corrected = text;
    const splices = errors.filter(function (x) { return x.correction; })
      .map(function (x) { return { s: x.offset, e: x.offset + x.original.length, v: x.correction }; })
      .sort(function (a, b) { return b.s - a.s; });
    splices.forEach(function (sp) { corrected = corrected.slice(0, sp.s) + sp.v + corrected.slice(sp.e); });

    const unfixable = errors.filter(function (x) { return !x.correction; }).length;
    const seen = {};
    errors.forEach(function (x) { seen[x.type] = (seen[x.type] || 0) + 1; });
    const typeLine = Object.keys(seen).map(function (k) { return k + ' ' + seen[k] + ' 处'; }).join('、');

    return {
      demo: true,
      summary: errors.length
        ? '本地规则找到 ' + errors.length + ' 处常见问题（' + typeLine + '）。接入 AI 后可以获得逐句分析、评分和更细的表达建议。'
        : '内置规则没有发现这 30 类常见错误。注意：这不是真正的语法检查，接入 AI 才能逐句批改。',
      score: null,
      max: null,
      dims: [],
      corrected: errors.length ? corrected : text,
      errors: errors.map(function (x) {
        return { original: x.original, correction: x.correction, type: x.type, explanation: x.explanation };
      }),
      upgrades: [],
      suggestions: unfixable ? [{ title: '还有 ' + unfixable + ' 处需要你手动改写', detail: '这些结构（如 although…but、spend…to do）不能靠简单替换修正，请按解释自己改一遍。', example: '' }] : [],
      vocab: [],
      encouragement: errors.length ? '先改一遍，再让 AI 看看细节。' : '写得挺干净，试试 AI 批改？'
    };
  }

  /* ============================================================
   * AI 批改
   * ============================================================ */
  const LOADING_TIPS = [
    '正在逐句读你的作文…',
    '检查时态与主谓一致…',
    '找中式表达和搭配问题…',
    '按高考维度打分…',
    '整理一份修改稿…',
    '就快好了…'
  ];

  function setLoading(on, text) {
    state.loading = on;
    const btn = $('#ai-check');
    if (btn) {
      btn.disabled = on;
      btn.innerHTML = on ? '<span class="spinner"></span>' + (text || '批改中') : icon('sparkle') + 'AI 批改';
    }
    if (on) {
      let i = 0;
      const panel = $('#result-panel');
      if (panel) {
        panel.innerHTML =
          '<div class="card loading-card">' +
            '<div class="loading-orb"><span></span><span></span><span></span></div>' +
            '<h3>正在批改</h3>' +
            '<p class="muted" id="loading-tip">' + LOADING_TIPS[0] + '</p>' +
            '<button class="btn tiny ghost" id="cancel-ai">取消</button>' +
          '</div>';
        const cancel = $('#cancel-ai');
        if (cancel) cancel.addEventListener('click', function () {
          if (state.abort) state.abort.abort();
        });
      }
      clearInterval(state.live);
      state.live = setInterval(function () {
        i = (i + 1) % LOADING_TIPS.length;
        const tip = $('#loading-tip');
        if (tip) tip.textContent = LOADING_TIPS[i];
      }, 1700);
    } else {
      clearInterval(state.live);
      state.live = null;
    }
  }

  function runAI() {
    const text = state.text.trim();
    if (countWords(text) < 8) { toast('至少写一两句话再批改吧'); return; }
    const s = store.load().settings;
    if (!s.apiKey) { needKey(); return; }

    setLoading(true);
    state.abort = new AbortController();
    const g = currentGenre();
    const p = currentPrompt();

    requestAnalysis(text, g, p, state.abort.signal)
      .then(function (res) {
        setLoading(false);
        state.result = res;
        state.source = 'ai';
        renderResult();
        scrollToResult();
        store.addWriting({
          id: 'w-' + Date.now(), at: Date.now(), title: p.title,
          genre: state.genre, text: text, result: res, source: 'ai'
        });
        renderHistory();
      })
      .catch(function (err) {
        setLoading(false);
        if (err && err.name === 'AbortError') { toast('已取消'); renderResult(); return; }
        const msg = err && err.message ? err.message : '未知错误';
        state.result = null;
        const panel = $('#result-panel');
        if (panel) {
          panel.innerHTML =
            '<div class="card error-card">' + icon('info') +
              '<h3>批改失败</h3><p class="muted">' + esc(msg) + '</p>' +
              '<div class="btn-row">' +
                '<button class="btn ghost sm" onclick="WC.go(\'settings\')">去检查设置</button>' +
                '<button class="btn ghost sm" onclick="document.getElementById(\'ai-check\').click()">再试一次</button>' +
              '</div>' +
            '</div>';
        }
      });
  }

  function needKey() {
    const panel = $('#result-panel');
    if (!panel) return;
    panel.innerHTML =
      '<div class="card error-card">' + icon('key') +
        '<h3>还没有配置 API Key</h3>' +
        '<p class="muted">AI 批改需要调用一次大模型接口。可以先去设置里填上 DeepSeek 的 Key（一两分钟就好），或者先用“本地检查”试试内置的 30 类常见错误规则。</p>' +
        '<div class="btn-row">' +
          '<button class="btn primary sm" onclick="WC.go(\'settings\')">去设置</button>' +
          '<button class="btn ghost sm" onclick="document.getElementById(\'local-check\').click()">先本地检查</button>' +
        '</div>' +
      '</div>';
  }

  function systemPrompt() {
    return [
      '你是一位有 15 年高考阅卷经验的中国高中英语教师，同时精通英语写作教学。现在你要批改学生的英文习作。',
      '批改要求：',
      '1. 逐句检查：拼写、大小写、标点、时态、主谓一致、单复数、冠词、介词、搭配、语序、中式英语。',
      '2. 只报告真实存在的问题，绝不编造。纯风格性建议放到 suggestions，不要放进 errors。',
      '3. 每条错误中的 original 必须与原文逐字一致（大小写、标点都要一致），以便在前端定位；若错误跨多个词，取尽量短而完整的片段。',
      '4. explanation 用中文，40 字以内，讲清规则，不要只给结论。',
      '5. corrected 是完整修改稿：保留学生原意与全部内容要点，只改语言问题，可做轻微润色；保持原文的分段。',
      '6. 依据中国高考评分标准打分，各维度满分见题目要求，各维度得分之和等于总分。',
      '7. 除原文与例句外，所有点评一律用中文。',
      '8. 只输出一个 JSON 对象，不要输出任何解释性文字或代码块标记。'
    ].join('\n');
  }

  function userPrompt(text, g, p) {
    const dims = g.dims.map(function (d) { return d[0] + '(' + d[1] + '分)'; }).join('、');
    const schema = {
      summary: '一句话总评，中文，60 字以内',
      score: g.max ? '总分（数字，满分 ' + g.max + '）' : 'null',
      max: g.max || 'null',
      dims: [{ name: '维度名', score: '该维度得分', max: '该维度满分', comment: '中文一句话点评' }],
      corrected: '完整修改稿（英文，保留分段）',
      errors: [{ original: '原文片段（逐字一致）', correction: '修改后片段（删掉就留空字符串）', type: '拼写|语法|用词|搭配|标点|中式英语|时态|冠词|语序', explanation: '中文解释，40 字以内' }],
      upgrades: [{ weak: '学生原本的表达', better: '更地道的表达', why: '中文说明为什么更好' }],
      suggestions: [{ title: '建议标题', detail: '中文具体建议', example: '英文示例（可为空）' }],
      vocab: [{ word: '推荐词汇', pos: '词性', cn: '中文', example: '英文例句' }],
      encouragement: '一句中文鼓励，20 字以内'
    };
    return [
      '【文体】' + g.name + (g.max ? '（满分 ' + g.max + ' 分）' : '（不计分）'),
      '【评分维度】' + (g.max ? dims : '不计分，只做语言批改'),
      '【题目】' + (p ? p.text : '自由写作'),
      '【学生习作】',
      '"""',
      text,
      '"""',
      '',
      '请严格按以下 JSON 结构输出（字段名保持一致，不要增删）：',
      JSON.stringify(schema, null, 2),
      '要求：errors 按在原文中出现的先后顺序排列；如果没有任何错误，errors 返回空数组 []。'
    ].join('\n');
  }

  /* ============================================================
   * AI 出题
   * ============================================================ */
  function genreBrief(genreId) {
    if (genreId === 'letter') return '体裁在邀请信、建议信、申请信、感谢信、道歉信、介绍信、咨询信、投诉信、通知、演讲稿、倡议书中随机选一种。题干要给清身份、写作对象和三条内容要点。';
    if (genreId === 'essay') return '议论文：给一个贴近高中生的争议话题，呈现两种对立观点，并要求考生表达自己的看法，词数 120 左右。';
    if (genreId === 'story') return '读后续写：给一段 100–140 词的英文原创故事（有冲突、有画面感、结尾留悬念），最后给出 Paragraph 1 和 Paragraph 2 两句段落开头语，续写总词数 150 左右。';
    return '自由写作：给一个开放话题和两三个提示问题，不限字数，鼓励真实表达。';
  }

  function generatePrompt(genreId) {
    const s = store.load().settings;
    if (!s.apiKey) return Promise.reject(new Error('NO_KEY'));
    const g = data.GENRES[genreId] || data.GENRES.letter;
    const url = normalizeBase(s.apiBase) + '/chat/completions';
    const messages = [
      {
        role: 'system',
        content: '你是中国高中英语教研员和高考英语命题人。你命制的写作题必须符合高考英语命题风格：情境真实、要点具体、难度适中；不要照搬任何已知真题。你只输出一个 JSON 对象，不要输出解释文字。'
      },
      {
        role: 'user',
        content: [
          '请命制一道【' + g.name + '】写作题' + (g.max ? '，满分 ' + g.max + ' 分' : '') + '。',
          genreBrief(genreId),
          '通用要求：',
          '1. 题干用中文（读后续写的英文材料除外），要点写成 1. 2. 3. 的编号；',
          '2. 场景贴近中国高中生的学习与生活，具体可写，避免空泛；',
          '3. title 用「文体 · 主题」格式，不超过 20 个字，例如「邀请信 · 校园科技节」；',
          '4. 只输出 JSON：{"title": "...", "text": "..."}，text 里的换行用 \\n 表示。'
        ].join('\n')
      }
    ];

    function call(useJson) {
      const body = {
        model: s.model || 'deepseek-chat',
        messages: messages,
        temperature: 0.95,
        max_tokens: 1200
      };
      if (useJson) body.response_format = { type: 'json_object' };
      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.apiKey },
        body: JSON.stringify(body)
      });
    }

    return call(true)
      .catch(function (err) {
        throw new Error('网络请求失败：' + (err.message || '请检查网络或接口地址'));
      })
      .then(function (res) {
        if (!res.ok) {
          return serverError(res).catch(function (e) {
            if (/response_format|json_object|400/.test(e.message)) {
              return call(false).then(function (r2) { return r2.ok ? r2 : serverError(r2); });
            }
            throw e;
          });
        }
        return res;
      })
      .then(function (res) { return res.json(); })
      .then(function (json) {
        const content = json && json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
        if (!content) throw new Error('接口没有返回内容');
        const obj = parseJSON(content);
        if (!obj || !obj.title || !obj.text) throw new Error('返回的题目格式不对，再试一次');
        return { title: String(obj.title).slice(0, 40), text: String(obj.text) };
      });
  }

  function runGenerate() {
    const btn = $('#gen-prompt');
    if (!store.load().settings.apiKey) {
      toast('AI 出题需要先配置 API Key');
      WC.go('settings');
      return;
    }
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>出题中';
    generatePrompt(state.genre).then(function (p) {
      const item = store.addPrompt({ genre: state.genre, title: p.title, text: p.text });
      state.promptId = item.id;
      store.load().ui.lastPrompt = item.id;
      store.save();
      saveDraft();
      toast('已生成一道 ' + data.GENRES[state.genre].name + ' 题');
      WC.renderRoute();
    }).catch(function (err) {
      btn.disabled = false;
      btn.innerHTML = icon('sparkle') + 'AI 出题';
      toast('出题失败：' + (err.message || '未知错误'));
    });
  }

  function deletePrompt() {
    const p = currentPrompt();
    if (!p || p.source !== 'ai') return;
    WC.confirmBox({ title: '删除这道 AI 题目？', text: p.title, danger: true, okText: '删除' }).then(function (ok) {
      if (!ok) return;
      store.removePrompt(p.id);
      const list = promptsOf(state.genre);
      state.promptId = list.length ? list[0].id : (promptsOf('letter')[0] || {}).id;
      saveDraft();
      WC.renderRoute();
      toast('已删除');
    });
  }

  function normalizeBase(base) {
    let b = String(base || '').trim().replace(/\/+$/, '');
    if (!b) b = 'https://api.deepseek.com';
    if (/\/chat\/completions$/.test(b)) b = b.replace(/\/chat\/completions$/, '');
    if (/\/v1$/.test(b)) return b;
    if (/api\.deepseek\.com$/.test(b)) return b + '/v1';
    return b;
  }

  function serverError(res) {
    return res.text().then(function (t) {
      let msg = '';
      try { const j = JSON.parse(t); msg = (j.error && (j.error.message || j.error.type)) || j.message || ''; } catch (e) { msg = t.slice(0, 200); }
      let friendly = '';
      if (res.status === 401) friendly = 'API Key 无效或已过期，请到设置里检查。';
      else if (res.status === 402) friendly = '账户余额不足，请先充值。';
      else if (res.status === 404) friendly = '接口地址不正确，检查一下 base url（DeepSeek 用 https://api.deepseek.com）。';
      else if (res.status === 429) friendly = '请求太频繁或额度用完了，稍后再试。';
      else if (res.status >= 500) friendly = '接口服务出错了（' + res.status + '），稍后再试。';
      else friendly = '接口返回错误 ' + res.status + (msg ? '：' + msg : '');
      throw new Error(friendly);
    });
  }

  function requestAnalysis(text, g, p, signal) {
    const s = store.load().settings;
    const url = normalizeBase(s.apiBase) + '/chat/completions';
    const messages = [
      { role: 'system', content: systemPrompt() },
      { role: 'user', content: userPrompt(text, g, p) }
    ];

    function call(useJson) {
      const body = {
        model: s.model || 'deepseek-chat',
        messages: messages,
        temperature: 0.25,
        max_tokens: 3200
      };
      if (useJson) body.response_format = { type: 'json_object' };
      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.apiKey },
        body: JSON.stringify(body),
        signal: signal
      });
    }

    return call(true)
      .catch(function (err) {
        if (err && err.name === 'AbortError') throw err;
        throw new Error('网络请求失败：' + (err.message || '请检查网络或接口地址') + '（如果是浏览器拦截，试试换个网络环境）');
      })
      .then(function (res) {
        if (!res.ok) {
          return serverError(res).catch(function (e) {
            if (/response_format|json_object|400/.test(e.message)) return call(false).then(function (r2) { return r2.ok ? r2 : serverError(r2); });
            throw e;
          });
        }
        return res;
      })
      .then(function (res) { return res.json(); })
      .then(function (json) {
        const content = json && json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
        if (!content) throw new Error('接口没有返回内容，试试换个模型');
        return parseJSON(content);
      })
      .then(function (obj) { return normalizeResult(obj, g); });
  }

  function parseJSON(raw) {
    let t = String(raw).trim();
    t = t.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const first = t.indexOf('{'), last = t.lastIndexOf('}');
    if (first !== -1 && last !== -1) t = t.slice(first, last + 1);
    try { return JSON.parse(t); }
    catch (e) {
      // 常见问题：多余的尾逗号
      const fixed = t.replace(/,\s*([}\]])/g, '$1');
      try { return JSON.parse(fixed); } catch (e2) { throw new Error('AI 返回的格式无法解析，请再试一次'); }
    }
  }

  function normalizeResult(obj, g) {
    const out = {
      demo: false,
      summary: typeof obj.summary === 'string' ? obj.summary : '已完成批改。',
      score: typeof obj.score === 'number' ? obj.score : null,
      max: g.max || (typeof obj.max === 'number' ? obj.max : null),
      dims: Array.isArray(obj.dims) ? obj.dims.filter(function (d) { return d && d.name; }).map(function (d) {
        return {
          name: String(d.name),
          score: typeof d.score === 'number' ? d.score : null,
          max: typeof d.max === 'number' ? d.max : null,
          comment: String(d.comment || '')
        };
      }) : [],
      corrected: typeof obj.corrected === 'string' ? obj.corrected : '',
      errors: Array.isArray(obj.errors) ? obj.errors.filter(function (e) { return e && (e.original || e.explanation); }).map(function (e) {
        return {
          original: String(e.original || ''),
          correction: String(e.correction || ''),
          type: String(e.type || '语法'),
          explanation: String(e.explanation || '')
        };
      }) : [],
      upgrades: Array.isArray(obj.upgrades) ? obj.upgrades.filter(function (u) { return u && u.better; }).map(function (u) {
        return { weak: String(u.weak || ''), better: String(u.better), why: String(u.why || '') };
      }) : [],
      suggestions: Array.isArray(obj.suggestions) ? obj.suggestions.map(function (s) {
        return { title: String(s.title || '建议'), detail: String(s.detail || ''), example: String(s.example || '') };
      }) : [],
      vocab: Array.isArray(obj.vocab) ? obj.vocab.filter(function (v) { return v && v.word; }) : [],
      encouragement: String(obj.encouragement || '')
    };
    if (out.dims.length && out.max) {
      const dimMax = out.dims.reduce(function (a, d) { return a + (d.max || 0); }, 0);
      const dimSum = out.dims.reduce(function (a, d) { return a + (d.score || 0); }, 0);
      if (dimMax === out.max) out.score = dimSum;
    }
    if (out.score == null && out.max && out.dims.length) {
      const sum = out.dims.reduce(function (a, d) { return a + (d.score || 0); }, 0);
      out.score = Math.round(sum);
    }
    if (out.score != null && out.max) {
      out.score = Math.max(0, Math.min(out.max, out.score));
      out.dims.forEach(function (d) { if (d.score != null && d.max) d.score = Math.max(0, Math.min(d.max, d.score)); });
    }
    return out;
  }

  function testApi() {
    const s = store.load().settings;
    if (!s.apiKey) return Promise.resolve({ ok: false, msg: '还没有填 API Key' });
    const url = normalizeBase(s.apiBase) + '/chat/completions';
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.apiKey },
      body: JSON.stringify({
        model: s.model || 'deepseek-chat',
        messages: [{ role: 'user', content: 'Reply with the single word: ok' }],
        max_tokens: 8,
        temperature: 0
      })
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function () {
          if (res.status === 401) return { ok: false, msg: 'API Key 无效' };
          if (res.status === 402) return { ok: false, msg: '余额不足' };
          if (res.status === 404) return { ok: false, msg: '接口地址不对' };
          return { ok: false, msg: 'HTTP ' + res.status };
        });
      }
      return res.json().then(function (j) {
        return { ok: true, model: (j && j.model) || s.model };
      });
    }).catch(function (err) {
      return { ok: false, msg: '网络不可达：' + (err.message || '未知') };
    });
  }

  /* ============================================================
   * 结果渲染
   * ============================================================ */
  function scrollToResult() {
    if (window.innerWidth < 980) {
      const panel = $('#result-panel');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function scoreLabel(pct) {
    if (pct >= 90) return '优秀';
    if (pct >= 75) return '良好';
    if (pct >= 60) return '及格';
    return '待提高';
  }

  function renderResult() {
    const panel = $('#result-panel');
    if (!panel) return;
    const r = state.result;
    if (!r) {
      panel.innerHTML = emptyState();
      bindEmpty();
      return;
    }

    const pct = r.max ? Math.round((r.score || 0) / r.max * 100) : null;

    let html = '';

    if (r.demo) {
      html += '<div class="banner demo-banner">' + icon('info') +
        '<div><b>本地演示检查</b><span>内置 30 类常见错误规则，不联网、不计分。想看逐句分析和评分，去设置里填一个 API Key。</span></div>' +
        '<button class="btn tiny ghost" onclick="WC.go(\'settings\')">去设置</button></div>';
    }

    /* 评分卡 */
    if (r.max) {
      html += '<div class="card score-card">' +
        '<div class="score-main">' +
          '<div class="score-num"><b>' + (r.score != null ? r.score : '–') + '</b><span>/ ' + r.max + '</span></div>' +
          '<div class="score-side"><span class="chip' + (pct >= 75 ? ' good' : pct >= 60 ? ' warn' : ' bad') + '">' + scoreLabel(pct || 0) + '</span>' +
          '<p class="score-summary">' + esc(r.summary) + '</p></div>' +
        '</div>' +
        (r.dims.length ? '<div class="dims">' + r.dims.map(function (d) {
          const p = d.max ? Math.round((d.score || 0) / d.max * 100) : 0;
          return '<div class="dim">' +
            '<div class="dim-top"><span>' + esc(d.name) + '</span><b>' + (d.score != null ? d.score : '–') + (d.max ? '<i>/' + d.max + '</i>' : '') + '</b></div>' +
            '<div class="dim-bar"><span style="width:' + p + '%"></span></div>' +
            (d.comment ? '<p class="dim-comment">' + esc(d.comment) + '</p>' : '') +
            '</div>';
        }).join('') + '</div>' : '') +
        (r.encouragement ? '<p class="score-encourage">' + esc(r.encouragement) + '</p>' : '') +
        '</div>';
    } else {
      html += '<div class="card score-card plain">' +
        '<p class="plain-head">总评</p>' +
        '<p class="score-summary">' + esc(r.summary) + '</p>' +
        (r.encouragement ? '<p class="score-encourage">' + esc(r.encouragement) + '</p>' : '') +
        '</div>';
    }

    /* 修改稿 */
    const correctedText = r.corrected || state.text;
    html += '<div class="card corrected-card">' +
      '<div class="card-head">' +
        '<h3>' + icon('pen') + '修改稿</h3>' +
        '<div class="head-actions">' +
          '<div class="seg soft tiny-seg" id="view-seg">' +
            '<button class="seg-item on" data-view="clean">干净版</button>' +
            '<button class="seg-item" data-view="diff">改动对照</button>' +
          '</div>' +
          '<button class="icon-btn" id="copy-corrected" title="复制修改稿">' + icon('copy') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="corrected-body" id="corrected-body">' +
        correctedText.split(/\n{2,}/).map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('') +
      '</div>' +
      '<div class="diff-legend"><span><ins>新增 / 改写</ins></span><span><del>原句</del></span><span class="muted">按句对照，整句改写分行显示</span></div>' +
      '</div>';

    /* 错误清单 */
    const groups = {};
    r.errors.forEach(function (e) { (groups[e.type] = groups[e.type] || []).push(e); });
    html += '<div class="card errors-card">' +
      '<div class="card-head"><h3>' + icon('search') + '问题清单</h3><span class="chip">' + r.errors.length + ' 处</span></div>' +
      (r.errors.length ? Object.keys(groups).map(function (type) {
        return '<div class="err-group"><div class="err-group-title">' + esc(type) + ' <span class="muted">' + groups[type].length + '</span></div>' +
          groups[type].map(function (e) {
            return '<div class="err-item">' +
              '<div class="err-line"><del>' + esc(e.original) + '</del>' +
                (e.correction ? '<span class="err-arrow">→</span><ins>' + esc(e.correction) + '</ins>' : '') +
              '</div>' +
              '<p class="err-why">' + esc(e.explanation) + '</p>' +
            '</div>';
          }).join('') +
          '</div>';
      }).join('') : '<div class="all-clear">' + icon('check') + '<p>没有发现错误，这篇写得很干净。</p></div>') +
      '</div>';

    /* 表达升级 */
    if (r.upgrades.length) {
      html += '<div class="card upgrade-card">' +
        '<div class="card-head"><h3>' + icon('sparkle') + '表达升级</h3><span class="muted small">同样的意思，更好的写法</span></div>' +
        r.upgrades.map(function (u) {
          return '<div class="upgrade-item">' +
            (u.weak ? '<div class="up-weak">' + esc(u.weak) + '</div>' : '') +
            '<div class="up-better">' + esc(u.better) + '</div>' +
            (u.why ? '<p class="up-why">' + esc(u.why) + '</p>' : '') +
            '</div>';
        }).join('') +
        '</div>';
    }

    /* 建议 */
    if (r.suggestions.length) {
      html += '<div class="card">' +
        '<div class="card-head"><h3>' + icon('bulb') + '下一步怎么练</h3></div>' +
        r.suggestions.map(function (s, i) {
          return '<div class="sugg">' +
            '<span class="sugg-num">' + (i + 1) + '</span>' +
            '<div><b>' + esc(s.title) + '</b><p class="muted">' + esc(s.detail) + '</p>' +
            (s.example ? '<p class="sugg-ex">' + esc(s.example) + '</p>' : '') + '</div>' +
          '</div>';
        }).join('') +
        '</div>';
    }

    /* 推荐词汇 */
    if (r.vocab.length) {
      html += '<div class="card vocab-card">' +
        '<div class="card-head"><h3>' + icon('book2') + '可以用上的词</h3></div>' +
        r.vocab.map(function (v) {
          return '<div class="vocab-item"><b>' + esc(v.word) + '</b><span class="phon">' + esc(v.pos || '') + '</span>' +
            '<span class="muted">' + esc(v.cn || '') + '</span>' +
            (v.example ? '<p class="ex">' + esc(v.example) + '</p>' : '') + '</div>';
        }).join('') +
        '</div>';
    }

    panel.innerHTML = html;

    /* 交互 */
    $$('#view-seg .seg-item').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('#view-seg .seg-item').forEach(function (x) { x.classList.toggle('on', x === b); });
        const body = $('#corrected-body');
        if (b.dataset.view === 'diff') {
          body.classList.add('diff-mode');
          body.innerHTML = WC.diffSmartHTML(state.text, correctedText);
        } else {
          body.classList.remove('diff-mode');
          body.innerHTML = correctedText.split(/\n{2,}/).map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
        }
      });
    });
    const copyBtn = $('#copy-corrected');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      navigator.clipboard.writeText(correctedText).then(function () { toast('修改稿已复制'); })
        .catch(function () { toast('复制失败，请手动选择'); });
    });
  }

  function emptyState() {
    return '<div class="card empty-result">' +
      '<div class="empty-ill">' + icon('sparkle') + '</div>' +
      '<h3>批改结果会出现在这里</h3>' +
      '<p class="muted">写一段英文，点「AI 批改」，会得到：</p>' +
      '<ul class="empty-list">' +
        '<li><b>评分</b>按高考维度拆开，知道你差在哪</li>' +
        '<li><b>问题清单</b>逐条列出错误和中文解释</li>' +
        '<li><b>修改稿</b>可直接对照，也能一键复制</li>' +
        '<li><b>表达升级</b>把简单句换成能加分的写法</li>' +
      '</ul>' +
      '<p class="hint">Ctrl / ⌘ + Enter 可以直接批改</p>' +
      '</div>';
  }
  function bindEmpty() { /* 预留 */ }

  /* ============================================================
   * 历史记录
   * ============================================================ */
  function renderHistory() {
    const host = $('#history-block');
    if (!host) return;
    const list = store.load().writing;
    if (!list.length) { host.innerHTML = ''; return; }
    host.innerHTML = '<div class="card history-card">' +
      '<div class="card-head"><h3>' + icon('clock') + '最近批改</h3><span class="muted small">' + list.length + ' 篇</span></div>' +
      list.map(function (w) {
        const g = data.GENRES[w.genre] || data.GENRES.free;
        const score = w.result && w.result.max ? (w.result.score + '/' + w.result.max) : (w.source === 'local' ? '本地' : '—');
        return '<div class="history-item" data-id="' + w.id + '">' +
          '<div class="hi-main"><b>' + esc(w.title || g.name) + '</b>' +
            '<span class="muted small">' + WC.fmtTime(w.at) + ' · ' + countWords(w.text) + ' 词</span></div>' +
          '<span class="chip">' + esc(score) + '</span>' +
          '<button class="icon-btn sm" data-del="' + w.id + '" title="删除">' + icon('trash') + '</button>' +
          '</div>';
      }).join('') +
      '</div>';

    $$('.history-item', host).forEach(function (row) {
      row.addEventListener('click', function (e) {
        if (e.target.closest('[data-del]')) return;
        const id = row.dataset.id;
        const w = store.load().writing.filter(function (x) { return x.id === id; })[0];
        if (!w) return;
        state.text = w.text;
        state.genre = w.genre;
        state.promptId = (data.PROMPTS.filter(function (p) { return p.title === w.title; })[0] || {}).id || state.promptId;
        state.result = w.result;
        state.source = w.source;
        saveDraft();
        WC.renderRoute();
      });
    });
    $$('[data-del]', host).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        store.removeWriting(b.dataset.del);
        renderHistory();
        toast('已删除');
      });
    });
  }

  /* ---------------- 示例文本 ---------------- */
  const SAMPLE = "Nowadays, more and more students like to play phone games in the school. I very like English, but I am agree that phone is bad for study. There have many peoples think so. Although phone can help us, but it also make us lazy. We should discuss about this problem with our teacher. I am looking forward to hear your reply.";

  global.WCWriting = { testApi: testApi, requestAnalysis: requestAnalysis };
})(window);
