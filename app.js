(() => {
  'use strict';

  const STORAGE_KEY = 'flashcard-studio:v1';
  const THEME_KEY = 'flashcard-studio:theme';
  const THEMES = ['light', 'forest', 'night'];
  const DAY_MS = 24 * 3600 * 1000;

  const SYNC_PREFIX = 'FCS1:';
  const GH_TOKEN_KEY = 'flashcard-studio:gh-token';
  const GH_GIST_ID_KEY = 'flashcard-studio:gist-id';
  const GH_API = 'https://api.github.com';
  const GH_GIST_FILE = 'flashcard-decks.json';

  const EXPORT_FONT = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif';

  // 导出绘制缓存：同一字体下的文本宽度、同一几何的圆角路径都只算一次
  const textWidthCache = new Map();
  const roundRectCache = new Map();
  const TEXT_CACHE_LIMIT = 2000;
  const ROUND_RECT_CACHE_LIMIT = 64;

  const EXPORT_PALETTES = {
    light: {
      bgA: '#f7f4ec',
      bgB: '#efe9db',
      card: '#fffdf9',
      cardBorder: '#eae3d5',
      cardShadow: 'rgba(52, 44, 30, 0.16)',
      ink: '#1b1a18',
      muted: '#6f6a61',
      faint: '#a39b8d',
      divider: '#ece6da',
      imageBg: '#f6f2e8',
      accent: '#4f46e5',
      accentText: '#4338ca',
      accentSoft: '#eeecff',
    },
    forest: {
      bgA: '#f5f1e4',
      bgB: '#e9e3d2',
      card: '#fffdf5',
      cardBorder: '#ddd7c5',
      cardShadow: 'rgba(30, 45, 35, 0.18)',
      ink: '#14332a',
      muted: '#5c6f63',
      faint: '#8b9a8e',
      divider: '#e6e0cf',
      imageBg: '#f3efe2',
      accent: '#2f6b4f',
      accentText: '#1f5c43',
      accentSoft: '#e6f0e8',
    },
    night: {
      bgA: '#101a2e',
      bgB: '#0b1220',
      card: '#16223a',
      cardBorder: '#283857',
      cardShadow: 'rgba(0, 0, 0, 0.5)',
      ink: '#e8eefb',
      muted: '#a0aec6',
      faint: '#8b98b0',
      divider: '#283857',
      imageBg: '#1c2a45',
      accent: '#5468e8',
      accentText: '#a9c1ff',
      accentSoft: '#1b2848',
    },
  };

  const SAMPLE_NOTES = `抽认卡（Flashcard）：把问题写在一面、答案写另一面，靠主动回忆来学习的小工具。

间隔重复 :: 在快要遗忘的时候复习，并让每次复习的间隔逐渐变长。

Q: 为什么闪卡特别适合背单词？
A: 因为它逼你“回忆”而不是“重读”，回忆一次通常比读十遍更管用。

纯前端应用的优势：打开即用，数据只留在本地浏览器里，部署成本几乎为零。`;

  const $ = (id) => document.getElementById(id);

  const els = {
    notes: $('notes'),
    cardCount: $('cardCount'),
    btnParse: $('btnParse'),
    btnSample: $('btnSample'),
    btnEmptySample: $('btnEmptySample'),
    btnExport: $('btnExport'),
    btnExportOne: $('btnExportOne'),
    exportTemplate: $('exportTemplate'),
    btnExportJson: $('btnExportJson'),
    btnImportJson: $('btnImportJson'),
    importFile: $('importFile'),
    btnDashboard: $('btnDashboard'),
    dashboardModal: $('dashboardModal'),
    dashboardBackdrop: $('dashboardBackdrop'),
    btnCloseDashboard: $('btnCloseDashboard'),
    dashboardDeckName: $('dashboardDeckName'),
    dashboardStats: $('dashboardStats'),
    dashboardSubstats: $('dashboardSubstats'),
    dashboardChart: $('dashboardChart'),
    dashboardMasteryValue: $('dashboardMasteryValue'),
    dashboardMasteryBar: $('dashboardMasteryBar'),
    dashboardMasteryTrack: $('dashboardMasteryTrack'),
    dashboardMasteryHint: $('dashboardMasteryHint'),
    btnSync: $('btnSync'),
    syncModal: $('syncModal'),
    syncBackdrop: $('syncBackdrop'),
    btnCloseSync: $('btnCloseSync'),
    btnGenerateSyncCode: $('btnGenerateSyncCode'),
    btnCopySyncCode: $('btnCopySyncCode'),
    btnImportSyncCode: $('btnImportSyncCode'),
    syncCode: $('syncCode'),
    syncCodeInput: $('syncCodeInput'),
    ghToken: $('ghToken'),
    btnGistUpload: $('btnGistUpload'),
    btnGistDownload: $('btnGistDownload'),
    gistStatus: $('gistStatus'),
    btnClear: $('btnClear'),
    themeButtons: Array.from(document.querySelectorAll('.theme-btn')),
    card: $('card'),
    frontText: $('frontText'),
    backText: $('backText'),
    frontImageWrap: $('frontImageWrap'),
    backImageWrap: $('backImageWrap'),
    btnFrontImage: $('btnFrontImage'),
    btnBackImage: $('btnBackImage'),
    frontImageFile: $('frontImageFile'),
    backImageFile: $('backImageFile'),
    imageTools: $('imageTools'),
    empty: $('empty'),
    resultPanel: $('resultPanel'),
    reviewedCount: $('reviewedCount'),
    reviewSummary: $('reviewSummary'),
    nextDueText: $('nextDueText'),
    btnRestartQuiz: $('btnRestartQuiz'),
    btnBackBrowse: $('btnBackBrowse'),
    reviewEmpty: $('reviewEmpty'),
    dueBadge: $('dueBadge'),
    cardDueFront: $('cardDueFront'),
    cardDueBack: $('cardDueBack'),
    progressLabel: $('progressLabel'),
    progressBar: $('progressBar'),
    modeBrowse: $('modeBrowse'),
    modeQuiz: $('modeQuiz'),
    quizBar: $('quizBar'),
    quizStat: $('quizStat'),
    quizHint: $('quizHint'),
    quizActions: $('quizActions'),
    btnAgain: $('btnAgain'),
    btnHard: $('btnHard'),
    btnGood: $('btnGood'),
    btnEasy: $('btnEasy'),
    btnPrev: $('btnPrev'),
    btnFlip: $('btnFlip'),
    btnNext: $('btnNext'),
    navBar: $('navBar'),
    btnNewDeck: $('btnNewDeck'),
    btnRenameDeck: $('btnRenameDeck'),
    btnDeleteDeck: $('btnDeleteDeck'),
    deckBar: $('deckBar'),
    deckToggle: $('deckToggle'),
    deckName: $('deckName'),
    deckCount: $('deckCount'),
    deckList: $('deckList'),
    toast: $('toast'),
  };

  const state = {
    cards: [],
    index: 0,
    flipped: false,
    mode: 'browse',
    notes: '',
    theme: 'light',
    decks: [],
    activeDeckId: '',
    reviewQueue: [],
    reviewPos: 0,
    reviewRatings: {},
    reviewDone: false,
  };

  let toastTimer = 0;
  let saveTimer = 0;
  let deckListOpen = false;

  const frontImageView = createCardImageView('frontImageWrap', 'front');
  const backImageView = createCardImageView('backImageWrap', 'back');

  /* ---------- 笔记切分 ---------- */

  function uid() {
    return 'c' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function newDeckId() {
    return 'd' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function defaultSrs() {
    return { ef: 2.5, interval: 0, reps: 0, due: null, lastRating: null };
  }

  // SM-2：按评级更新 ef / interval / reps 并算出下次到期时间
  function schedule(srs, q) {
    let { ef, interval, reps } = srs;

    if (q < 3) {
      reps = 0;
      interval = 1; // 明天再来
    } else {
      if (reps === 0) interval = 1;
      else if (reps === 1) interval = 6;
      else interval = Math.round(interval * ef);
      reps += 1;
    }

    ef = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    if (ef < 1.3) ef = 1.3;

    const due = Date.now() + interval * 24 * 3600 * 1000;
    return { ef, interval, reps, due, lastRating: q };
  }

  function makeDeck(name) {
    const now = Date.now();
    return {
      id: newDeckId(),
      name,
      cards: [],
      createdAt: now,
      updatedAt: now,
    };
  }

  // 解析笔记：按「::」>「：/:」> Q:/A: > 整行 的优先级切出卡片
  function parseNotes(raw) {
    const text = String(raw || '').replace(/\r\n?/g, '\n').trim();
    if (!text) return [];

    const cards = [];

    text
      .split(/\n\s*\n/)
      .map((block) => block.trim())
      .filter((block) => block && block !== '---')
      .forEach((block) => {
        const lines = block
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean);

        if (!lines.length) return;

        // 1. 整块恰好由 Q/A 相邻行组成时才采用
        const qaCards = parseQaBlock(lines);
        if (qaCards) {
          cards.push(...qaCards);
          return;
        }

        // 2. 单行：直接生成一张卡
        if (lines.length === 1) {
          const card = toCard(lines[0]);
          if (card) cards.push(card);
          return;
        }

        // 3a. 多行且每行都有分隔符：每行各自成卡
        if (lines.every(hasSeparator)) {
          lines.forEach((line) => {
            const card = toCard(line);
            if (card) cards.push(card);
          });
          return;
        }

        // 3b. 存在不含分隔符的行：整块合并成一张卡
        const first = toCard(lines[0]);
        if (!first || !first.front) return;

        const rest = lines.slice(1).join('\n');
        const back = [first.back, rest].filter(Boolean).join('\n');
        cards.push({ id: first.id, front: first.front, back });
      });

    return cards;
  }

  function parseQaBlock(lines) {
    if (!lines.length || lines.length % 2 !== 0) return null;

    const cards = [];

    for (let i = 0; i < lines.length; i += 2) {
      const card = parseQaPair(lines[i], lines[i + 1]);
      if (!card) return null;
      cards.push(card);
    }

    return cards;
  }

  function hasSeparator(line) {
    return line.includes('::') || line.includes('：') || line.includes(':');
  }

  function parseQaPair(qLine, aLine) {
    if (aLine === undefined) return null;

    const q = String(qLine).match(/^(?:Q|问)\s*[:：]\s*(.*)$/i);
    const a = String(aLine).match(/^(?:A|答)\s*[:：]\s*(.*)$/i);
    if (!q || !a) return null;

    const front = q[1].trim();
    if (!front) return null;

    return { id: uid(), front, back: a[1].trim() };
  }

  // 单行转卡片：没有分隔符时整行作正面、背面留空
  function toCard(line) {
    const text = String(line || '').trim();
    if (!text) return null;

    // 只有分隔符和空白的内容不生成卡片
    if (!text.replace(/[:：\s]/g, '')) return null;

    // a) 「::」优先
    const doubleColon = text.indexOf('::');
    if (doubleColon > 0) {
      const front = text.slice(0, doubleColon).trim();
      const back = text.slice(doubleColon + 2).trim();
      if (front) return { id: uid(), front, back };
    }

    // b) 单个中文「：」或英文「:」，取最先出现的位置
    const cnColon = text.indexOf('：');
    const enColon = text.indexOf(':');
    let colon = -1;
    if (cnColon > -1 && enColon > -1) colon = Math.min(cnColon, enColon);
    else colon = cnColon > -1 ? cnColon : enColon;

    if (colon > 0) {
      const front = text.slice(0, colon).trim();
      const back = text.slice(colon + 1).trim();
      if (front) return { id: uid(), front, back };
    }

    // d) 没有分隔符：整行作正面，背面留空
    return { id: uid(), front: text, back: '' };
  }

  /* ---------- 本地存储 ---------- */

  function getActiveDeck() {
    return state.decks.find((deck) => deck.id === state.activeDeckId) || state.decks[0] || null;
  }

  function syncActiveCards() {
    const deck = getActiveDeck();
    if (deck) {
      state.activeDeckId = deck.id;
      state.cards = deck.cards;
    } else {
      state.activeDeckId = '';
      state.cards = [];
    }
  }

  function ensureActiveDeck() {
    let deck = getActiveDeck();
    if (!deck) {
      deck = makeDeck('默认卡组');
      state.decks = [deck];
    }
    state.activeDeckId = deck.id;
    state.cards = deck.cards;
    return deck;
  }

  function normalizeSrs(srs) {
    const base = defaultSrs();
    if (!srs || typeof srs !== 'object') return base;

    return {
      ef: Number.isFinite(Number(srs.ef)) ? Number(srs.ef) : base.ef,
      interval: Number.isFinite(Number(srs.interval)) ? Number(srs.interval) : base.interval,
      reps: Number.isFinite(Number(srs.reps)) ? Number(srs.reps) : base.reps,
      due: srs.due === undefined ? null : srs.due,
      lastRating: srs.lastRating === undefined ? null : srs.lastRating,
    };
  }

  function normalizeImage(value) {
    return typeof value === 'string' && value.indexOf('data:image/') === 0 ? value : null;
  }

  function normalizeCard(card) {
    if (!card || typeof card.front !== 'string' || typeof card.back !== 'string') return null;

    return {
      id: typeof card.id === 'string' && card.id ? card.id : uid(),
      front: card.front,
      back: card.back,
      srs: normalizeSrs(card.srs),
      frontImage: normalizeImage(card.frontImage),
      backImage: normalizeImage(card.backImage),
    };
  }

  function normalizeDeck(deck) {
    if (!deck || typeof deck !== 'object') return null;

    const cards = Array.isArray(deck.cards) ? deck.cards.map(normalizeCard).filter(Boolean) : [];
    const createdAt = Number.isFinite(Number(deck.createdAt)) ? Number(deck.createdAt) : Date.now();
    const updatedAt = Number.isFinite(Number(deck.updatedAt))
      ? Number(deck.updatedAt)
      : createdAt;

    return {
      id: typeof deck.id === 'string' && deck.id ? deck.id : newDeckId(),
      name:
        typeof deck.name === 'string' && deck.name.trim() ? deck.name.trim() : '未命名卡组',
      cards,
      createdAt,
      updatedAt,
    };
  }

  // 按 v2 结构写回 localStorage，写不进去（隐私模式）时静默忽略
  function save() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 2,
          activeDeckId: state.activeDeckId,
          decks: state.decks,
          theme: state.theme,
          notes: state.notes,
        })
      );
    } catch (err) {
      // 隐私模式下可能无法写入，忽略即可
    }
  }

  function scheduleSave() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(save, 400);
  }

  // 读本地数据：v2 直接用，旧结构自动迁移成单卡组
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return false;

      // v2 结构
      if (Array.isArray(data.decks)) {
        state.decks = data.decks.map(normalizeDeck).filter(Boolean);
        state.activeDeckId = typeof data.activeDeckId === 'string' ? data.activeDeckId : '';
        ensureActiveDeck();
        state.notes = typeof data.notes === 'string' ? data.notes : '';
        state.theme = THEMES.includes(data.theme) ? data.theme : getSavedTheme();
        return true;
      }

      // 旧结构迁移：有 cards、没有 decks
      if (Array.isArray(data.cards)) {
        const deck = makeDeck('默认卡组');
        deck.cards = data.cards.map(normalizeCard).filter(Boolean);

        state.decks = [deck];
        state.activeDeckId = deck.id;
        state.cards = deck.cards;
        state.index = 0;
        state.mode = 'browse';
        resetReviewState();
        state.notes = typeof data.notes === 'string' ? data.notes : '';
        state.theme = getSavedTheme();

        save(); // 迁移后立刻按 v2 保存
        return true;
      }

      return false;
    } catch (err) {
      return false;
    }
  }

  /* ---------- 弹层焦点管理 ---------- */

  let modalReturnFocus = null;

  // 打开弹层：记录触发按钮并把焦点移进弹层
  function openModal(modal, focusEl, trigger) {
    modalReturnFocus = trigger || null;
    modal.hidden = false;
    if (focusEl) focusEl.focus();
  }

  // 关闭弹层：焦点归还给打开它的按钮
  function closeModal(modal) {
    if (modal.hidden) return;
    modal.hidden = true;
    const target = modalReturnFocus;
    modalReturnFocus = null;
    if (target && typeof target.focus === 'function') target.focus();
  }

  /* ---------- 渲染 ---------- */

  function isDueCard(card, now = Date.now()) {
    const due = card && card.srs ? card.srs.due : null;
    return due === null || due === undefined || due <= now;
  }

  function countDueCards() {
    const now = Date.now();
    return state.cards.filter((card) => isDueCard(card, now)).length;
  }

  function resetReviewState() {
    state.reviewQueue = [];
    state.reviewPos = 0;
    state.reviewRatings = {};
    state.reviewDone = false;
  }

  function getReviewCard() {
    if (state.mode !== 'review') return null;
    const id = state.reviewQueue[state.reviewPos];
    if (!id) return null;
    return state.cards.find((card) => card.id === id) || null;
  }

  // 进入复习模式：只把到期的卡片排进队列
  function startReview() {
    const deck = ensureActiveDeck();
    const now = Date.now();

    state.mode = 'review';
    state.reviewQueue = deck.cards
      .filter((card) => isDueCard(card, now))
      .map((card) => card.id);
    state.reviewPos = 0;
    state.reviewRatings = {};
    state.reviewDone = false;
    state.flipped = false;

    if (state.reviewQueue.length) {
      const firstIndex = deck.cards.findIndex((card) => card.id === state.reviewQueue[0]);
      state.index = firstIndex > -1 ? firstIndex : 0;
    } else {
      state.index = 0;
    }
  }

  function getDueLabel(card) {
    const due = card && card.srs ? card.srs.due : null;
    if (due === null || due === undefined) return '新卡';

    const days = Math.max(0, Math.ceil((due - Date.now()) / DAY_MS));
    return `下次复习：${days} 天后`;
  }

  // 全部卡片里最早的到期时间，没有则返回 null
  function getNextDue() {
    let earliest = null;

    for (let i = 0; i < state.cards.length; i += 1) {
      const due = state.cards[i].srs ? state.cards[i].srs.due : null;
      if (due === null || due === undefined) continue;
      if (earliest === null || due < earliest) earliest = due;
    }

    return earliest;
  }

  function formatNextDue(due, now = Date.now()) {
    const days = Math.ceil((due - now) / DAY_MS);
    if (days <= 1) return '明天';
    if (days <= 7) return `${days} 天后`;
    return formatDate(new Date(due));
  }

  function getSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return THEMES.includes(saved) ? saved : 'light';
    } catch (err) {
      return 'light';
    }
  }

  function applyTheme(theme, persist) {
    const next = THEMES.includes(theme) ? theme : 'light';
    state.theme = next;
    document.documentElement.setAttribute('data-theme', next);

    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (err) {
        // 忽略隐私模式下的写入失败
      }
      save();
    }

    renderThemePicker();
  }

  function renderThemePicker() {
    els.themeButtons.forEach((btn) => {
      const active = btn.dataset.theme === state.theme;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function nextDeckName() {
    let number = state.decks.length + 1;
    const names = new Set(state.decks.map((deck) => deck.name));
    while (names.has(`新卡组 ${number}`)) number += 1;
    return `新卡组 ${number}`;
  }

  function renderDeckBar() {
    const deck = getActiveDeck();
    els.deckName.textContent = deck ? deck.name : '默认卡组';
    els.deckCount.textContent = `(${deck ? deck.cards.length : 0})`;
    if (deckListOpen) renderDeckList();
  }

  // 卡组下拉列表：每次展开重建条目，点击走外层委托
  function renderDeckList() {
    els.deckList.textContent = '';

    state.decks.forEach((deck) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'deck-item' + (deck.id === state.activeDeckId ? ' is-active' : '');
      btn.dataset.deckId = deck.id;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(deck.id === state.activeDeckId));

      const name = document.createElement('span');
      name.className = 'deck-item-name';
      name.textContent = deck.name;

      const count = document.createElement('span');
      count.className = 'deck-item-count';
      count.textContent = `${deck.cards.length} 张`;

      btn.append(name, count);
      li.append(btn);
      els.deckList.append(li);
    });
  }

  function setDeckListOpen(open) {
    deckListOpen = Boolean(open);
    els.deckList.hidden = !deckListOpen;
    els.deckToggle.setAttribute('aria-expanded', String(deckListOpen));
    els.deckToggle.classList.toggle('is-open', deckListOpen);
    if (deckListOpen) renderDeckList();
  }

  function resetDeckView() {
    state.index = 0;
    state.flipped = false;
    state.mode = 'browse';
    resetReviewState();
  }

  function activateDeck(id, message) {
    state.activeDeckId = id;
    syncActiveCards();
    resetDeckView();
    setDeckListOpen(false);
    render();
    save();
    if (message) toast(message);
  }

  function switchDeck(id) {
    if (id === state.activeDeckId) {
      setDeckListOpen(false);
      return;
    }

    const deck = state.decks.find((item) => item.id === id);
    if (!deck) return;
    activateDeck(id);
  }

  function createDeck() {
    setDeckListOpen(false);
    const suggested = nextDeckName();
    const input = window.prompt('新卡组名称', suggested);
    if (input === null) return;

    const name = input.trim();
    if (!name) {
      toast('卡组名称不能为空');
      return;
    }

    const deck = makeDeck(name);
    state.decks.push(deck);
    activateDeck(deck.id, `已创建卡组「${name}」`);
  }

  function renameDeck() {
    setDeckListOpen(false);
    const deck = getActiveDeck();
    if (!deck) return;

    const input = window.prompt('重命名卡组', deck.name);
    if (input === null) return;

    const name = input.trim();
    if (!name) {
      toast('卡组名称不能为空');
      return;
    }

    deck.name = name;
    deck.updatedAt = Date.now();
    render();
    save();
    toast('已重命名卡组');
  }

  function deleteDeck() {
    setDeckListOpen(false);
    const deck = getActiveDeck();
    if (!deck) return;

    const ok = window.confirm(
      `删除卡组「${deck.name}」？其中的 ${deck.cards.length} 张卡片也会一起删除。`
    );
    if (!ok) return;

    const index = state.decks.findIndex((item) => item.id === deck.id);
    if (index > -1) state.decks.splice(index, 1);

    if (!state.decks.length) {
      state.decks.push(makeDeck('默认卡组'));
    }

    const nextDeck = state.decks[Math.min(index, state.decks.length - 1)] || state.decks[0];
    activateDeck(nextDeck.id, '已删除卡组');
  }

  function createCardImageView(wrapId, side) {
    const wrap = $(wrapId);
    const frame = document.createElement('div');
    frame.className = 'card-image-frame';

    const img = document.createElement('img');
    img.className = 'card-image';
    img.alt = side === 'front' ? '正面图片' : '背面图片';
    img.decoding = 'async';

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'image-remove';
    remove.textContent = '移除';
    remove.addEventListener('click', (event) => {
      event.stopPropagation();
      removeCardImage(side);
    });

    frame.append(img, remove);
    wrap.append(frame);
    return { wrap, img };
  }

  function setCardImage(view, src) {
    if (src) {
      if (view.img.getAttribute('src') !== src) view.img.src = src;
      view.wrap.hidden = false;
    } else {
      view.img.removeAttribute('src');
      view.wrap.hidden = true;
    }
  }

  function getCurrentCard() {
    if (!state.cards.length) return null;
    if (state.mode === 'review' && (state.reviewDone || state.reviewQueue.length === 0)) {
      return null;
    }
    return state.cards[state.index] || null;
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('read failed'));
      reader.readAsDataURL(file);
    });
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('image failed'));
      img.src = src;
    });
  }

  function dataUrlBytes(dataUrl) {
    const base64 = String(dataUrl).split(',')[1] || '';
    const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
    return Math.floor((base64.length * 3) / 4) - padding;
  }

  // 把图片压到最长边 800px、JPEG 且不超过 300KB
  async function compressImage(file) {
    if (!file || (file.type && !file.type.startsWith('image/'))) {
      toast('请选择图片文件');
      return null;
    }

    try {
      const source = await readFileAsDataURL(file);
      const img = await loadImage(source);
      const naturalWidth = img.naturalWidth || img.width;
      const naturalHeight = img.naturalHeight || img.height;
      if (!naturalWidth || !naturalHeight) throw new Error('bad image size');

      const maxSide = Math.max(naturalWidth, naturalHeight);
      const scale = maxSide > 800 ? 800 / maxSide : 1;
      const width = Math.max(1, Math.round(naturalWidth * scale));
      const height = Math.max(1, Math.round(naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no canvas context');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      let output = canvas.toDataURL('image/jpeg', 0.8);
      if (dataUrlBytes(output) > 300 * 1024) {
        output = canvas.toDataURL('image/jpeg', 0.6);
      }
      if (dataUrlBytes(output) > 300 * 1024) {
        toast('图片太大，建议先裁剪');
        return null;
      }

      return output;
    } catch (err) {
      toast('图片读取失败');
      return null;
    }
  }

  async function applyImageFile(file, side) {
    const card = getCurrentCard();
    if (!card) {
      toast('先选中一张卡片');
      return;
    }

    const dataUrl = await compressImage(file);
    if (!dataUrl) return;

    if (side === 'front') card.frontImage = dataUrl;
    else card.backImage = dataUrl;

    const deck = getActiveDeck();
    if (deck) deck.updatedAt = Date.now();

    render();
    save();
    toast(`已添加${side === 'front' ? '正面' : '背面'}图片`);
  }

  function removeCardImage(side) {
    const card = getCurrentCard();
    if (!card) return;

    if (side === 'front') card.frontImage = null;
    else card.backImage = null;

    const deck = getActiveDeck();
    if (deck) deck.updatedAt = Date.now();

    render();
    save();
    toast('已移除图片');
  }

  // 看板统计：一次遍历算出全部指标，空卡组返回 0 且不出现 NaN
  function getDashboardStats(cards, now) {
    const stats = {
      total: cards.length,
      dueToday: 0,
      mastered: 0,
      learning: 0,
      notStarted: 0,
      efTotal: 0,
      dueBuckets: [0, 0, 0, 0, 0, 0, 0],
    };

    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      const srs = card.srs;
      const due = srs ? srs.due : null;

      if (!srs || due == null || due <= now) stats.dueToday += 1;
      if (srs && srs.reps >= 3) stats.mastered += 1;
      if (srs && srs.reps >= 1 && srs.reps < 3) stats.learning += 1;
      if (!srs || (srs.reps === 0 && due == null)) stats.notStarted += 1;

      const ef = srs ? Number(srs.ef) : NaN;
      stats.efTotal += Number.isFinite(ef) ? ef : 2.5;

      if (typeof due !== 'number' || !Number.isFinite(due)) continue;

      for (let day = 1; day <= 7; day += 1) {
        const start = now + (day - 1) * DAY_MS;
        const end = now + day * DAY_MS;
        if (due >= start && due < end) {
          stats.dueBuckets[day - 1] += 1;
          break;
        }
      }
    }

    stats.avgEF = stats.total ? stats.efTotal / stats.total : 0;
    return stats;
  }

  // 看板 DOM 只建一次，之后只改文字与高度
  let dashboardNodes = null;

  function ensureDashboardNodes() {
    if (dashboardNodes) return dashboardNodes;

    const statValues = [];
    const statLabels = ['总卡片', '今日待复习', '已掌握', '平均 EF'];

    statLabels.forEach((label) => {
      const card = document.createElement('div');
      card.className = 'stat-card';

      const valueEl = document.createElement('span');
      valueEl.className = 'stat-value';

      const labelEl = document.createElement('span');
      labelEl.className = 'stat-label';
      labelEl.textContent = label;

      card.append(valueEl, labelEl);
      els.dashboardStats.append(card);
      statValues.push(valueEl);
    });

    const subValues = [];

    ['学习中', '未开始'].forEach((label) => {
      const item = document.createElement('span');
      item.textContent = `${label} `;

      const valueEl = document.createElement('strong');
      item.append(valueEl);
      els.dashboardSubstats.append(item);
      subValues.push(valueEl);
    });

    const chartValues = [];
    const chartBars = [];

    for (let index = 0; index < 7; index += 1) {
      const col = document.createElement('div');
      col.className = 'chart-col';

      const valueEl = document.createElement('span');
      valueEl.className = 'chart-value';

      const track = document.createElement('div');
      track.className = 'chart-track';

      const bar = document.createElement('div');
      bar.className = 'chart-bar';
      track.append(bar);

      const label = document.createElement('span');
      label.className = 'chart-label';
      label.textContent = `${index + 1}天`;

      col.append(valueEl, track, label);
      els.dashboardChart.append(col);
      chartValues.push(valueEl);
      chartBars.push(bar);
    }

    dashboardNodes = { statValues, subValues, chartValues, chartBars };
    return dashboardNodes;
  }

  // 刷新四个数字卡片与两条副统计
  function renderDashboardStats(stats) {
    const nodes = ensureDashboardNodes();
    const values = [stats.total, stats.dueToday, stats.mastered, stats.avgEF.toFixed(2)];

    values.forEach((value, index) => {
      nodes.statValues[index].textContent = String(value);
    });

    nodes.subValues[0].textContent = String(stats.learning);
    nodes.subValues[1].textContent = String(stats.notStarted);
  }

  // 刷新 7 天到期柱状图
  function renderDashboardChart(buckets) {
    const nodes = ensureDashboardNodes();
    const max = buckets.reduce((largest, count) => Math.max(largest, count), 0);

    buckets.forEach((count, index) => {
      nodes.chartValues[index].textContent = String(count);
      nodes.chartBars[index].style.height = max > 0 ? `${(count / max) * 100}%` : '0%';
    });
  }

  // 打开看板：按当前卡组实时计算并渲染
  function openDashboard() {
    setDeckListOpen(false);

    const stats = getDashboardStats(state.cards, Date.now());
    const deck = getActiveDeck();
    const percent = stats.total ? Math.round((stats.mastered / stats.total) * 100) : 0;

    els.dashboardDeckName.textContent = deck ? deck.name : '';
    renderDashboardStats(stats);
    renderDashboardChart(stats.dueBuckets);

    els.dashboardMasteryValue.textContent = `${percent}%`;
    els.dashboardMasteryBar.style.width = `${percent}%`;
    els.dashboardMasteryHint.textContent = `已掌握 ${stats.mastered} / 共 ${stats.total} 张`;
    els.dashboardMasteryTrack.setAttribute('aria-valuenow', String(percent));
    openModal(els.dashboardModal, els.btnCloseDashboard, els.btnDashboard);
  }

  function closeDashboard() {
    closeModal(els.dashboardModal);
  }

  function renderReviewPanel() {
    const reviewed = Object.keys(state.reviewRatings).length;
    const remembered = Object.values(state.reviewRatings).filter(
      (quality) => quality >= 3
    ).length;

    els.reviewedCount.textContent = String(reviewed);
    els.reviewSummary.textContent = `本次复习 ${reviewed} 张 · 记住 ${remembered} 张`;

    const nextDue = getNextDue();
    els.nextDueText.textContent =
      nextDue === null ? '下次到期：暂无' : `下次到期：${formatNextDue(nextDue)}`;
  }

  // 进度文案与进度条宽度
  function renderProgress(total, hasCards, inReview, noDue, showReviewPanel) {
    let progressText = '0 / 0';
    let progressWidth = 0;

    if (hasCards) {
      if (showReviewPanel) {
        progressText = `${state.reviewQueue.length} / ${state.reviewQueue.length}`;
        progressWidth = 1;
      } else if (noDue) {
        progressText = '0 / 0';
        progressWidth = 0;
      } else if (inReview) {
        progressText = `${state.reviewPos + 1} / ${state.reviewQueue.length}`;
        progressWidth = (state.reviewPos + 1) / state.reviewQueue.length;
      } else {
        progressText = `${state.index + 1} / ${total}`;
        progressWidth = (state.index + 1) / total;
      }
    }

    els.progressLabel.textContent = progressText;
    els.progressBar.style.width = `${progressWidth * 100}%`;
  }

  // 当前卡片：正反面文字、到期提示与图片
  function renderCurrentCard(card, inReview) {
    if (!card) {
      els.card.classList.remove('flipped');
      els.frontText.textContent = '';
      els.backText.textContent = '';
      els.cardDueFront.hidden = true;
      els.cardDueBack.hidden = true;
      setCardImage(frontImageView, null);
      setCardImage(backImageView, null);
      return;
    }

    els.frontText.textContent = card.front;
    els.backText.textContent = card.back || '（这张卡没有背面）';
    els.card.classList.toggle('flipped', state.flipped);

    const dueLabel = getDueLabel(card);
    els.cardDueFront.textContent = dueLabel;
    els.cardDueBack.textContent = dueLabel;
    els.cardDueFront.hidden = inReview;
    els.cardDueBack.hidden = inReview;

    setCardImage(frontImageView, card.frontImage);
    setCardImage(backImageView, card.backImage);
  }

  // 各区块的显隐与按钮可用状态
  function renderVisibility(hasCards, inReview, noDue, showReviewPanel) {
    els.modeBrowse.classList.toggle('is-active', state.mode === 'browse');
    els.modeQuiz.classList.toggle('is-active', inReview);
    els.modeBrowse.setAttribute('aria-pressed', String(state.mode === 'browse'));
    els.modeQuiz.setAttribute('aria-pressed', String(inReview));

    els.dueBadge.hidden = !inReview;
    els.dueBadge.textContent = `今日待复习 ${countDueCards()} 张`;

    els.card.hidden = !hasCards || showReviewPanel || noDue;
    els.empty.hidden = hasCards || noDue;
    els.reviewEmpty.hidden = !noDue;
    els.resultPanel.hidden = !showReviewPanel;
    els.quizBar.hidden = !inReview || !hasCards || showReviewPanel || noDue;
    els.navBar.hidden = showReviewPanel || noDue;
    els.imageTools.hidden = !hasCards || showReviewPanel || noDue;

    const awaitingAnswer = inReview && !state.flipped && !showReviewPanel && !noDue;
    els.quizHint.hidden = !awaitingAnswer;
    els.quizActions.hidden =
      !inReview || !hasCards || showReviewPanel || noDue || awaitingAnswer;

    const reviewed = Object.keys(state.reviewRatings).length;
    els.quizStat.textContent = `已复习 ${reviewed} / ${state.reviewQueue.length}`;

    els.btnPrev.disabled = !hasCards || showReviewPanel || noDue;
    els.btnNext.disabled = !hasCards || showReviewPanel || noDue;
    els.btnFlip.disabled = !hasCards || showReviewPanel || noDue;
    els.btnExport.disabled = !hasCards;
    els.btnExportOne.disabled = !hasCards || showReviewPanel || noDue;
  }

  // 总渲染入口：按当前状态刷新整块卡片区
  function render() {
    const total = state.cards.length;
    const hasCards = total > 0;
    const inReview = state.mode === 'review';
    const noDue = inReview && !state.reviewDone && state.reviewQueue.length === 0;
    const showReviewPanel = inReview && state.reviewDone;

    renderDeckBar();
    els.cardCount.textContent = `${total} 张卡片`;
    renderProgress(total, hasCards, inReview, noDue, showReviewPanel);
    renderVisibility(hasCards, inReview, noDue, showReviewPanel);

    const showCard = !showReviewPanel && !noDue && hasCards;
    const card = showCard
      ? (inReview ? getReviewCard() || state.cards[state.index] : state.cards[state.index]) || null
      : null;
    renderCurrentCard(card, inReview);

    if (showReviewPanel) renderReviewPanel();
  }

  /* ---------- 交互 ---------- */

  function toast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.toast.classList.remove('is-show'), 2200);
  }

  function flip() {
    if (!state.cards.length || state.reviewDone) return;
    if (state.mode === 'review' && state.reviewQueue.length === 0) return;

    state.flipped = !state.flipped;
    els.card.classList.toggle('flipped', state.flipped);

    const awaitingAnswer = state.mode === 'review' && !state.flipped;
    els.quizHint.hidden = !awaitingAnswer;
    els.quizActions.hidden = state.mode !== 'review' || awaitingAnswer;
  }

  function go(delta) {
    if (!state.cards.length || state.reviewDone) return;

    if (state.mode === 'review') {
      if (!state.reviewQueue.length) return;
      const total = state.reviewQueue.length;
      state.reviewPos = (state.reviewPos + delta + total) % total;

      const id = state.reviewQueue[state.reviewPos];
      const cardIndex = state.cards.findIndex((card) => card.id === id);
      if (cardIndex > -1) state.index = cardIndex;
    } else {
      const total = state.cards.length;
      state.index = (state.index + delta + total) % total;
    }

    state.flipped = false;
    render();
  }

  // 给当前复习卡评级并跳到下一张还没复习的到期卡
  function rateReview(quality) {
    if (state.mode !== 'review' || state.reviewDone) return;

    const card = getReviewCard();
    if (!card) return;

    card.srs = schedule(card.srs || defaultSrs(), quality);

    const deck = getActiveDeck();
    if (deck) deck.updatedAt = Date.now();

    state.reviewRatings[card.id] = quality;
    state.flipped = false;
    save(); // 每次评级立即保存

    if (Object.keys(state.reviewRatings).length >= state.reviewQueue.length) {
      state.reviewDone = true;
      render();
      return;
    }

    // 跳到下一张还没复习的到期卡
    const total = state.reviewQueue.length;
    for (let step = 1; step <= total; step += 1) {
      const pos = (state.reviewPos + step) % total;
      const id = state.reviewQueue[pos];
      if (!Object.prototype.hasOwnProperty.call(state.reviewRatings, id)) {
        state.reviewPos = pos;
        const cardIndex = state.cards.findIndex((item) => item.id === id);
        if (cardIndex > -1) state.index = cardIndex;
        break;
      }
    }

    render();
  }

  function restartReview() {
    resetReviewState();
    startReview();
    render();
  }

  function backToBrowse() {
    state.mode = 'browse';
    state.flipped = false;
    resetReviewState();
    render();
  }

  function setMode(mode) {
    if (mode === 'review') {
      startReview();
    } else {
      state.mode = 'browse';
      state.flipped = false;
      resetReviewState();
    }

    render();
  }

  // 解析笔记并追加到当前卡组，按「正面+背面」去重
  function generate() {
    const parsed = parseNotes(els.notes.value);
    if (!parsed.length) {
      toast('没找到可用的卡片，检查一下格式');
      return;
    }

    const deck = ensureActiveDeck();
    const seen = new Set(deck.cards.map((card) => `${card.front}\u0000${card.back}`));
    let added = 0;
    let skipped = 0;

    parsed.forEach((card) => {
      const key = `${card.front}\u0000${card.back}`;
      if (seen.has(key)) {
        skipped += 1;
        return;
      }

      seen.add(key);
      deck.cards.push({
        id: uid(),
        front: card.front,
        back: card.back,
        srs: defaultSrs(),
        frontImage: null,
        backImage: null,
      });
      added += 1;
    });

    deck.updatedAt = Date.now();
    state.notes = els.notes.value;
    state.cards = deck.cards;
    state.index = 0;
    state.flipped = false;

    if (state.mode === 'review') {
      startReview();
    } else {
      resetReviewState();
    }

    render();
    save();
    toast(`新增 ${added} 张，跳过 ${skipped} 张重复`);
  }

  function useSample() {
    els.notes.value = SAMPLE_NOTES;
    state.notes = SAMPLE_NOTES;
    generate();
  }

  /* ---------- 导出 PNG ---------- */

  function formatDate(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  // 取圆角矩形路径，同一几何只建一次 Path2D
  function roundRectPath(x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    const key = `${x}|${y}|${w}|${h}|${radius}`;
    const cached = roundRectCache.get(key);
    if (cached) return cached;

    const path = new Path2D();
    path.moveTo(x + radius, y);
    path.arcTo(x + w, y, x + w, y + h, radius);
    path.arcTo(x + w, y + h, x, y + h, radius);
    path.arcTo(x, y + h, x, y, radius);
    path.arcTo(x, y, x + w, y, radius);
    path.closePath();

    if (roundRectCache.size >= ROUND_RECT_CACHE_LIMIT) roundRectCache.clear();
    roundRectCache.set(key, path);
    return path;
  }

  // 填充圆角矩形
  function fillRoundRect(ctx, x, y, w, h, r) {
    ctx.fill(roundRectPath(x, y, w, h, r));
  }

  // 描边圆角矩形（内缩 0.5px 保证 1px 线清晰）
  function strokeRoundRect(ctx, x, y, w, h, r) {
    ctx.stroke(roundRectPath(x + 0.5, y + 0.5, w - 1, h - 1, r));
  }

  // 量文本宽度，同一字体下的同一段文本只量一次
  function measureTextWidth(ctx, text) {
    const key = `${ctx.font}\u0000${text}`;
    const cached = textWidthCache.get(key);
    if (cached !== undefined) return cached;

    const width = ctx.measureText(text).width;
    if (textWidthCache.size >= TEXT_CACHE_LIMIT) textWidthCache.clear();
    textWidthCache.set(key, width);
    return width;
  }

  // 逐字折行：超宽就换行，超过 maxLines 时末行加省略号
  function wrapText(ctx, text, maxWidth, maxLines) {
    const chars = Array.from(String(text || '').replace(/\s+/g, ' ').trim());
    const lines = [];
    let line = '';
    let truncated = false;

    for (let i = 0; i < chars.length; i += 1) {
      const test = line + chars[i];
      if (measureTextWidth(ctx, test) > maxWidth && line) {
        lines.push(line);
        line = chars[i];
        if (lines.length === maxLines && i < chars.length - 1) {
          truncated = true;
          line = '';
          break;
        }
      } else {
        line = test;
      }
    }

    if (line && lines.length < maxLines) lines.push(line);

    if (truncated) lines[maxLines - 1] = ellipsize(ctx, lines[maxLines - 1], maxWidth);

    return lines;
  }

  // 末行超宽时逐字回退，直到加上省略号能放进一行
  function ellipsize(ctx, line, maxWidth) {
    let last = line.replace(/[，,。；;、\s]+$/, '');
    while (last && measureTextWidth(ctx, last + '…').width > maxWidth) last = last.slice(0, -1);
    return last + '…';
  }

  // 依次画出已折好的行，返回下一行基线 y
  function drawLines(ctx, lines, x, y, lineHeight) {
    let cursorY = y;
    for (let i = 0; i < lines.length; i += 1) {
      ctx.fillText(lines[i], x, cursorY);
      cursorY += lineHeight;
    }
    return cursorY;
  }

  // 同时设置字号字重与颜色
  function useFont(ctx, weight, size, color) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${EXPORT_FONT}`;
  }

  // 画一条水平分隔线
  function drawDivider(ctx, x1, x2, y, palette) {
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
  }

  // 整组导出里的小卡片：白底 + 题号 + 正反面
  function drawCard(ctx, card, number, x, y, w, h) {
    ctx.save();
    ctx.shadowColor = 'rgba(25, 24, 23, 0.08)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#fffdf9';
    ctx.fill(roundRectPath(x, y, w, h, 20));
    ctx.restore();

    ctx.strokeStyle = '#e3ded4';
    ctx.lineWidth = 1;
    strokeRoundRect(ctx, x, y, w, h, 20);

    useFont(ctx, 600, 12, '#a39b8d');
    ctx.fillText(`Q${number}`, x + 28, y + 40);

    useFont(ctx, 700, 22, '#1b1a18');
    drawLines(ctx, wrapText(ctx, card.front, w - 56, 3), x + 28, y + 86, 32);

    const dividerY = y + h - 96;
    ctx.strokeStyle = '#ece7de';
    ctx.beginPath();
    ctx.moveTo(x + 28, dividerY);
    ctx.lineTo(x + w - 28, dividerY);
    ctx.stroke();

    useFont(ctx, 400, 16, '#6f6a61');
    drawLines(ctx, wrapText(ctx, card.back || '（没有背面内容）', w - 56, 3), x + 28, dividerY + 32, 24);
  }

  function serializeCard(card) {
    return {
      front: card.front,
      back: card.back,
      srs: normalizeSrs(card.srs),
      frontImage: card.frontImage || null,
      backImage: card.backImage || null,
    };
  }

  function buildExportPayload() {
    return {
      version: 2,
      exportedAt: Date.now(),
      decks: state.decks.map((deck) => ({
        name: deck.name,
        cards: deck.cards.map(serializeCard),
      })),
      theme: state.theme,
    };
  }

  // 导出全量 v2 数据为 JSON 文件（不含 Token）
  function exportJson() {
    const payload = buildExportPayload();

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `flashcard-decks-${formatDate(new Date()).replace(/-/g, '')}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`已导出 ${state.decks.length} 个卡组`);
  }

  function importSrs(value) {
    const base = defaultSrs();
    if (!value || typeof value !== 'object' || Array.isArray(value)) return base;

    const isNumber = (input) => typeof input === 'number' && Number.isFinite(input);

    return {
      ef: isNumber(value.ef) ? value.ef : base.ef,
      interval:
        isNumber(value.interval) && value.interval >= 0 ? value.interval : base.interval,
      reps: isNumber(value.reps) && value.reps >= 0 ? Math.floor(value.reps) : base.reps,
      due: value.due === null || isNumber(value.due) ? value.due : null,
      lastRating:
        value.lastRating === null || isNumber(value.lastRating) ? value.lastRating : null,
    };
  }

  function uniqueImportedName(name, usedNames) {
    const base = name.trim() || '未命名卡组';
    if (!usedNames.has(base)) {
      usedNames.add(base);
      return base;
    }

    let candidate = `${base}(导入)`;
    if (!usedNames.has(candidate)) {
      usedNames.add(candidate);
      return candidate;
    }

    let number = 2;
    while (usedNames.has(`${base}(导入 ${number})`)) number += 1;
    candidate = `${base}(导入 ${number})`;
    usedNames.add(candidate);
    return candidate;
  }

  // 校验导入数据，全部通过才写入，失败不改动现有卡组
  function importData(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data) || !Array.isArray(data.decks)) {
      toast('文件里没有卡组');
      return false;
    }

    if (!data.decks.length) {
      toast('文件里没有卡组');
      return false;
    }

    const prepared = [];

    for (const deck of data.decks) {
      if (
        !deck ||
        typeof deck !== 'object' ||
        typeof deck.name !== 'string' ||
        !Array.isArray(deck.cards)
      ) {
        toast('卡组数据格式不对');
        return false;
      }

      const cards = [];

      for (const card of deck.cards) {
        if (!card || typeof card !== 'object' || typeof card.front !== 'string') {
          toast('卡片数据格式不对');
          return false;
        }

        cards.push({
          id: uid(),
          front: card.front,
          back: typeof card.back === 'string' ? card.back : '',
          srs: importSrs(card.srs),
          frontImage: normalizeImage(card.frontImage),
          backImage: normalizeImage(card.backImage),
        });
      }

      prepared.push({ name: deck.name, cards });
    }

    // 校验全部通过后才写入，失败时不会改动现有卡组
    const usedNames = new Set(state.decks.map((deck) => deck.name));
    const now = Date.now();
    const imported = prepared.map((item) => ({
      id: newDeckId(),
      name: uniqueImportedName(item.name, usedNames),
      cards: item.cards,
      createdAt: now,
      updatedAt: now,
    }));

    state.decks.push(...imported);
    state.activeDeckId = imported[0].id;
    syncActiveCards();
    resetDeckView();
    render();
    save();

    const totalCards = imported.reduce((sum, deck) => sum + deck.cards.length, 0);
    toast(`已导入 ${imported.length} 个卡组，${totalCards} 张卡`);
    return true;
  }

  function importJsonFile(file) {
    const reader = new FileReader();

    reader.onload = () => {
      const parsed = parseJsonSafe(String(reader.result || ''), 'JSON 格式不对');
      if (!parsed.ok) return;
      importData(parsed.value);
    };

    reader.onerror = () => toast('读取文件失败');
    reader.readAsText(file);
  }

  /* ---------- 云同步：同步码 ---------- */

  // 解析 JSON，失败时给出提示并返回 ok:false，绝不抛错
  function parseJsonSafe(text, failMessage) {
    try {
      return { ok: true, value: JSON.parse(text) };
    } catch (err) {
      toast(failMessage);
      return { ok: false, value: null };
    }
  }

  // 把当前卡组压成同步码要用的载荷
  function buildActiveDeckPayload() {
    const deck = getActiveDeck();
    if (!deck) return null;

    return {
      version: 2,
      decks: [
        {
          name: deck.name,
          cards: deck.cards.map(serializeCard),
        },
      ],
    };
  }

  // 编码：JSON → UTF-8 安全的 base64，再加 FCS1: 前缀
  function encodeSyncCode(payload) {
    const json = JSON.stringify(payload);
    return SYNC_PREFIX + btoa(unescape(encodeURIComponent(json)));
  }

  // 解码并校验同步码，任何一步失败都只提示、不改数据
  function decodeSyncCode(text) {
    const raw = String(text || '').trim();
    if (!raw.startsWith(SYNC_PREFIX)) {
      toast('同步码格式不对，应以 FCS1: 开头');
      return null;
    }

    const body = raw.slice(SYNC_PREFIX.length).replace(/\s+/g, '');
    if (!body) {
      toast('同步码是空的');
      return null;
    }

    let json;
    try {
      json = decodeURIComponent(escape(atob(body)));
    } catch (err) {
      toast('同步码解码失败，请检查是否复制完整');
      return null;
    }

    const parsed = parseJsonSafe(json, '同步码内容损坏，无法解析');
    return parsed.ok ? parsed.value : null;
  }

  function generateSyncCode() {
    const payload = buildActiveDeckPayload();
    if (!payload) {
      toast('还没有卡组');
      return;
    }

    els.syncCode.value = encodeSyncCode(payload);
    toast('同步码已生成');
  }

  function copySyncCode() {
    const code = els.syncCode.value.trim();
    if (!code) {
      toast('先生成同步码');
      return;
    }

    const done = () => toast('同步码已复制');
    const fallback = () => {
      let ok = false;
      try {
        els.syncCode.focus();
        els.syncCode.select();
        ok = document.execCommand('copy');
      } catch (err) {
        ok = false;
      }
      toast(ok ? '同步码已复制' : '复制失败，请手动复制');
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(code).then(done, fallback);
    } else {
      fallback();
    }
  }

  function importSyncCode() {
    const payload = decodeSyncCode(els.syncCodeInput.value);
    if (!payload) return;

    if (importData(payload)) {
      els.syncCodeInput.value = '';
    }
  }

  /* ---------- 云同步：GitHub Gist ---------- */

  function getGistId() {
    try {
      return localStorage.getItem(GH_GIST_ID_KEY) || '';
    } catch (err) {
      return '';
    }
  }

  function renderGistStatus() {
    const gistId = getGistId();
    els.gistStatus.textContent = gistId ? `已有备份 · Gist ID ${gistId}` : '尚未上传备份';
  }

  function persistGhToken() {
    try {
      localStorage.setItem(GH_TOKEN_KEY, els.ghToken.value.trim());
    } catch (err) {
      // 隐私模式等场景下写入失败，不影响当前操作
    }
  }

  function restoreGhToken() {
    try {
      els.ghToken.value = localStorage.getItem(GH_TOKEN_KEY) || '';
    } catch (err) {
      els.ghToken.value = '';
    }
  }

  function setGistBusy(busy) {
    els.btnGistUpload.disabled = busy;
    els.btnGistDownload.disabled = busy;
  }

  function gistErrorMessage(status) {
    if (status === 401) return 'Token 无效或已过期';
    if (status === 404) return 'Gist 不存在';
    if (status === 403) return '触发频率限制，稍后再试';
    return `同步失败（HTTP ${status}）`;
  }

  // 上传当前数据到 Gist：已有 gistId 用 PATCH，否则 POST 新建
  async function uploadToGist() {
    const token = els.ghToken.value.trim();
    if (!token) {
      toast('请先填写 GitHub Token');
      return;
    }

    const gistId = getGistId();
    const content = JSON.stringify(buildExportPayload(), null, 2);
    const body = gistId
      ? { files: { [GH_GIST_FILE]: { content } } }
      : {
          description: '闪卡卡备份',
          public: false,
          files: { [GH_GIST_FILE]: { content } },
        };

    setGistBusy(true);

    try {
      const response = await fetch(
        gistId ? `${GH_API}/gists/${encodeURIComponent(gistId)}` : `${GH_API}/gists`,
        {
          method: gistId ? 'PATCH' : 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        }
      );

      if (!response.ok) {
        toast(gistErrorMessage(response.status));
        return;
      }

      let data;
      try {
        data = await response.json();
      } catch (err) {
        toast('Gist 返回内容无法解析');
        return;
      }

      if (data && typeof data.id === 'string' && data.id) {
        try {
          localStorage.setItem(GH_GIST_ID_KEY, data.id);
        } catch (err) {
          // 写入失败不影响本次上传结果
        }
        renderGistStatus();
      }
      toast(gistId ? '已更新 Gist 备份' : '已上传到 Gist');
    } catch (err) {
      toast('网络异常，请检查网络');
    } finally {
      setGistBusy(false);
    }
  }

  // 从 Gist 拉回备份并走同一套导入校验
  async function downloadFromGist() {
    const token = els.ghToken.value.trim();
    if (!token) {
      toast('请先填写 GitHub Token');
      return;
    }

    const gistId = getGistId();
    if (!gistId) {
      toast('还没有 Gist 备份，请先上传');
      return;
    }

    setGistBusy(true);

    try {
      const response = await fetch(`${GH_API}/gists/${encodeURIComponent(gistId)}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
        },
      });

      if (!response.ok) {
        toast(gistErrorMessage(response.status));
        return;
      }

      let data;
      try {
        data = await response.json();
      } catch (err) {
        toast('Gist 返回内容无法解析');
        return;
      }

      const file = data && data.files ? data.files[GH_GIST_FILE] : null;
      if (!file || typeof file.content !== 'string') {
        toast('Gist 里没有备份文件');
        return;
      }

      const parsed = parseJsonSafe(file.content, '备份内容损坏');
      if (!parsed.ok) return;

      importData(parsed.value);
    } catch (err) {
      toast('网络异常，请检查网络');
    } finally {
      setGistBusy(false);
    }
  }

  // 打开同步面板并刷新 Gist 状态
  function openSync() {
    setDeckListOpen(false);
    renderGistStatus();
    openModal(els.syncModal, els.btnCloseSync, els.btnSync);
  }

  function closeSync() {
    closeModal(els.syncModal);
  }

  // 把画布存成 PNG 并触发下载
  function downloadCanvas(canvas, filename, message) {
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          toast('导出失败，请重试');
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast(message);
      }, 'image/png');
    } catch (err) {
      toast('导出失败，请重试');
    }
  }

  // 整组导出：把所有卡片排成两列网格
  function exportPng() {
    if (!state.cards.length) {
      toast('先生成卡片再导出');
      return;
    }

    const cards = state.cards;
    const dpr = 2;
    const pad = 56;
    const gap = 28;
    const cols = cards.length === 1 ? 1 : 2;
    const cardW = 520;
    const cardH = 300;
    const rows = Math.ceil(cards.length / cols);
    const headerH = 140;
    const width = pad * 2 + cols * cardW + (cols - 1) * gap;
    const height = headerH + rows * cardH + (rows - 1) * gap + pad;

    const canvas = document.createElement('canvas');
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(0, 0, width, height);

    useFont(ctx, 700, 32, '#1b1a18');
    ctx.fillText('闪卡卡 FlashCard Studio', pad, 66);

    useFont(ctx, 400, 15, '#6f6a63');
    ctx.fillText(`${cards.length} 张卡片 · ${formatDate(new Date())}`, pad, 98);

    cards.forEach((card, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      drawCard(ctx, card, i + 1, pad + col * (cardW + gap), headerH + row * (cardH + gap), cardW, cardH);
    });

    downloadCanvas(canvas, `闪卡卡-${formatDate(new Date())}.png`, '已导出 PNG');
  }

  function drawExportImage(ctx, img, x, y, maxWidth, maxHeight, radius, background) {
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) return;

    const scale = Math.min(maxWidth / width, maxHeight / height);
    const drawWidth = width * scale;
    const drawHeight = height * scale;
    const drawX = x + (maxWidth - drawWidth) / 2;
    const drawY = y + (maxHeight - drawHeight) / 2;

    ctx.save();
    ctx.clip(roundRectPath(x, y, maxWidth, maxHeight, radius));
    ctx.fillStyle = background || '#f6f2e8';
    ctx.fillRect(x, y, maxWidth, maxHeight);
    ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
    ctx.restore();
  }

  // 取当前主题对应的导出配色
  function getExportPalette() {
    return EXPORT_PALETTES[state.theme] || EXPORT_PALETTES.light;
  }

  // 新建导出画布并铺好主题渐变背景（每次新建：复用画布会被浏览器降级成软件渲染）
  function createExportCanvas(width, height, palette) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, palette.bgA);
    bg.addColorStop(1, palette.bgB);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    return { canvas, ctx };
  }

  // 卡片底板：带阴影的圆角面 + 1px 描边
  function drawExportCardBase(ctx, x, y, w, h, radius, palette) {
    ctx.save();
    ctx.shadowColor = palette.cardShadow;
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = palette.card;
    ctx.fill(roundRectPath(x, y, w, h, radius));
    ctx.restore();

    ctx.strokeStyle = palette.cardBorder;
    ctx.lineWidth = 1;
    strokeRoundRect(ctx, x, y, w, h, radius);
  }

  // 右下角水印
  function drawWatermark(ctx, width, height, palette, marginX, marginY) {
    ctx.save();
    useFont(ctx, 500, 12, palette.faint);
    ctx.textAlign = 'right';
    ctx.fillText('闪卡卡 FlashCard Studio', width - marginX, height - marginY);
    ctx.restore();
  }

  // 竖版 750×1000：可选配图，正面居中、背面在分隔线下方
  function drawPortraitCard(card, picture, palette) {
    const width = 750;
    const height = 1000;
    const { canvas, ctx } = createExportCanvas(width, height, palette);
    const hasImage = Boolean(picture);

    drawExportCardBase(ctx, 36, 36, width - 72, height - 72, 32, palette);

    const left = 80;
    const contentW = width - left * 2;

    useFont(ctx, 600, 15, palette.faint);
    ctx.fillText('闪卡卡 FlashCard Studio', left, 108);

    if (hasImage) {
      drawExportImage(ctx, picture, left, 140, contentW, 280, 20, palette.imageBg);
    }

    // 正面：最多 6 行
    const frontSize = hasImage ? 32 : 42;
    const frontLineHeight = hasImage ? 42 : 62;
    const frontTop = hasImage ? 452 : 200;
    const frontSpace = hasImage ? 250 : 420;

    useFont(ctx, 700, frontSize, palette.ink);
    const frontLines = wrapText(ctx, card.front, contentW, 6);
    const frontY =
      frontTop +
      Math.max(0, (frontSpace - frontLines.length * frontLineHeight) / 2) +
      (hasImage ? 32 : 46);

    drawLines(ctx, frontLines, left, frontY, frontLineHeight);

    // 分隔线
    drawDivider(ctx, left, width - left, hasImage ? 730 : 700, palette);

    // 背面：最多 4 行
    const backSize = hasImage ? 21 : 23;
    const backLineHeight = hasImage ? 32 : 36;
    const backTop = hasImage ? 765 : 754;

    useFont(ctx, 400, backSize, palette.muted);
    drawLines(
      ctx,
      wrapText(ctx, card.back || '（没有背面内容）', contentW, 4),
      left,
      backTop,
      backLineHeight
    );

    // 右下角进度
    useFont(ctx, 600, 16, palette.faint);
    ctx.textAlign = 'right';
    ctx.fillText(`${state.index + 1} / ${state.cards.length}`, width - left, 924);
    ctx.textAlign = 'left';

    drawWatermark(ctx, width, height, palette, 72, 38);

    return canvas;
  }

  // 横版 1200×675：左题右答，中间竖线分隔
  function drawLandscapeCard(card, frontImage, backImage, palette) {
    const width = 1200;
    const height = 675;
    const { canvas, ctx } = createExportCanvas(width, height, palette);

    drawExportCardBase(ctx, 32, 32, width - 64, height - 64, 28, palette);

    const midX = width / 2;
    const leftX = 76;
    const rightX = midX + 36;
    const leftW = midX - leftX - 36;
    const rightW = width - 64 - rightX;

    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(midX, 104);
    ctx.lineTo(midX, height - 80);
    ctx.stroke();

    useFont(ctx, 700, 16, palette.accentText);
    ctx.fillText('题目', leftX, 104);
    ctx.fillText('答案', rightX, 104);

    if (frontImage) {
      drawExportImage(ctx, frontImage, leftX, 132, leftW, 208, 18, palette.imageBg);
    }

    useFont(ctx, 700, 34, palette.ink);
    drawLines(
      ctx,
      wrapText(ctx, card.front, leftW, frontImage ? 4 : 6),
      leftX,
      frontImage ? 392 : 190,
      50
    );

    if (backImage) {
      drawExportImage(ctx, backImage, rightX, 132, rightW, 208, 18, palette.imageBg);
    }

    useFont(ctx, 400, 24, palette.muted);
    drawLines(
      ctx,
      wrapText(ctx, card.back || '（没有背面内容）', rightW, backImage ? 6 : 9),
      rightX,
      backImage ? 392 : 190,
      38
    );

    drawWatermark(ctx, width, height, palette, 44, 34);

    return canvas;
  }

  // 方形 1080×1080：只放题目，底部一行卡组名
  function drawSquareCard(card, frontImage, palette) {
    const width = 1080;
    const height = 1080;
    const { canvas, ctx } = createExportCanvas(width, height, palette);

    drawExportCardBase(ctx, 48, 48, width - 96, height - 96, 36, palette);

    const left = 120;
    const contentW = width - left * 2;

    useFont(ctx, 700, 18, palette.accentText);
    ctx.fillText('题目', left, 140);

    if (frontImage) {
      drawExportImage(ctx, frontImage, left, 178, contentW, 420, 24, palette.imageBg);
    }

    const top = frontImage ? 660 : 230;
    const bottom = height - 190;
    const lineHeight = frontImage ? 74 : 88;
    const frontSize = frontImage ? 48 : 58;

    useFont(ctx, 700, frontSize, palette.ink);
    const frontLines = wrapText(ctx, card.front, contentW, frontImage ? 4 : 6);
    const frontY =
      top + Math.max(0, (bottom - top - frontLines.length * lineHeight) / 2) + lineHeight * 0.7;

    drawLines(ctx, frontLines, left, frontY, lineHeight);

    const deck = getActiveDeck();
    const deckName = deck ? deck.name : '默认卡组';
    useFont(ctx, 500, 20, palette.muted);
    const deckLines = wrapText(ctx, `闪卡卡 · ${deckName}`, 720, 1);
    if (deckLines.length) ctx.fillText(deckLines[0], left, height - 86);

    drawWatermark(ctx, width, height, palette, 120, 58);

    return canvas;
  }

  // 封面上半部分：品牌条、卡组名、卡片数、分隔线，返回预览区起始 y
  function drawCoverHeader(ctx, deck, palette, left, contentW, width) {
    ctx.fillStyle = palette.accent;
    fillRoundRect(ctx, left, 150, 10, 58, 5);

    useFont(ctx, 800, 42, palette.ink);
    ctx.fillText('闪卡卡', left + 26, 196);

    useFont(ctx, 500, 15, palette.faint);
    ctx.fillText('FlashCard Studio', left + 26, 226);

    useFont(ctx, 800, 62, palette.ink);
    const nameY = drawLines(ctx, wrapText(ctx, deck.name, contentW, 2), left, 332, 76);

    useFont(ctx, 700, 30, palette.accentText);
    ctx.fillText(`${deck.cards.length} 张卡片`, left, nameY + 18);

    const dividerY = nameY + 72;
    drawDivider(ctx, left, width - left, dividerY, palette);

    useFont(ctx, 600, 16, palette.faint);
    ctx.fillText('前 3 张', left, dividerY + 44);

    return dividerY + 108;
  }

  // 封面预览区：前 3 张卡的序号 + 题目，空卡组给一句提示
  function drawCoverPreview(ctx, deck, palette, left, contentW, rowY) {
    const preview = deck.cards.slice(0, 3);

    if (!preview.length) {
      useFont(ctx, 400, 26, palette.muted);
      ctx.fillText('这个卡组还没有卡片', left, rowY);
      return;
    }

    preview.forEach((item, index) => {
      ctx.fillStyle = palette.accentSoft;
      fillRoundRect(ctx, left, rowY - 34, 44, 44, 12);

      useFont(ctx, 700, 18, palette.accentText);
      ctx.textAlign = 'center';
      ctx.fillText(String(index + 1), left + 22, rowY - 6);
      ctx.textAlign = 'left';

      useFont(ctx, 400, 28, palette.ink);
      drawLines(ctx, wrapText(ctx, item.front, contentW - 76, 2), left + 68, rowY, 36);

      rowY += 168;
    });
  }

  // 卡组封面 1080×1350：卡组名 + 卡片数 + 前 3 张预览
  function drawDeckCover(palette) {
    const deck = getActiveDeck();
    if (!deck) return null;

    const width = 1080;
    const height = 1350;
    const { canvas, ctx } = createExportCanvas(width, height, palette);

    drawExportCardBase(ctx, 60, 60, width - 120, height - 120, 40, palette);

    const left = 120;
    const contentW = width - left * 2;
    const rowY = drawCoverHeader(ctx, deck, palette, left, contentW, width);

    drawCoverPreview(ctx, deck, palette, left, contentW, rowY);
    drawWatermark(ctx, width, height, palette, 72, 50);

    return canvas;
  }

  function safeFilePart(text) {
    return String(text || '').replace(/[\\/:*?"<>|]/g, '_').slice(0, 40) || '卡组';
  }

  async function loadOneExportImage(src) {
    if (!src) return null;
    try {
      return await loadImage(src);
    } catch (err) {
      toast('图片加载失败');
      return undefined;
    }
  }

  // 按下拉框选中的模板导出当前这张卡（或卡组封面）
  async function exportOne() {
    if (!state.cards.length || state.reviewDone) return;

    const template = els.exportTemplate ? els.exportTemplate.value : 'portrait';
    const palette = getExportPalette();
    const date = formatDate(new Date());

    if (template === 'cover') {
      const canvas = drawDeckCover(palette);
      if (!canvas) return;
      const deck = getActiveDeck();
      const name = safeFilePart(deck ? deck.name : '卡组');
      downloadCanvas(canvas, `闪卡卡-卡组封面-${name}-${date}.png`, '已导出卡组封面');
      return;
    }

    const card = state.cards[state.index];
    let canvas;

    if (template === 'landscape') {
      const frontImage = await loadOneExportImage(card.frontImage);
      if (frontImage === undefined) return;
      const backImage = await loadOneExportImage(card.backImage);
      if (backImage === undefined) return;

      canvas = drawLandscapeCard(card, frontImage, backImage, palette);
      downloadCanvas(
        canvas,
        `闪卡卡-横版-第${state.index + 1}张-${date}.png`,
        '已导出横版卡片'
      );
      return;
    }

    if (template === 'square') {
      const picture = await loadOneExportImage(card.frontImage);
      if (picture === undefined) return;

      canvas = drawSquareCard(card, picture, palette);
      downloadCanvas(
        canvas,
        `闪卡卡-方形-第${state.index + 1}张-${date}.png`,
        '已导出方形分享图'
      );
      return;
    }

    const imageSrc = card.frontImage || card.backImage || null;
    const picture = await loadOneExportImage(imageSrc);
    if (picture === undefined) return;

    canvas = drawPortraitCard(card, picture, palette);
    downloadCanvas(
      canvas,
      `闪卡卡-第${state.index + 1}张-${date}.png`,
      '已导出这张卡片'
    );
  }

  /* ---------- 事件绑定 ---------- */

  els.btnParse.addEventListener('click', generate);
  els.btnSample.addEventListener('click', useSample);
  els.btnEmptySample.addEventListener('click', useSample);
  els.btnExport.addEventListener('click', exportPng);
  els.btnExportOne.addEventListener('click', () => {
    exportOne().catch(() => toast('导出失败，请重试'));
  });
  els.btnExportJson.addEventListener('click', exportJson);
  els.btnImportJson.addEventListener('click', () => els.importFile.click());
  els.importFile.addEventListener('change', () => {
    const file = els.importFile.files && els.importFile.files[0];
    if (!file) return;
    importJsonFile(file);
    els.importFile.value = '';
  });
  els.btnDashboard.addEventListener('click', openDashboard);
  els.btnCloseDashboard.addEventListener('click', closeDashboard);
  els.dashboardBackdrop.addEventListener('click', closeDashboard);
  els.btnSync.addEventListener('click', openSync);
  els.btnCloseSync.addEventListener('click', closeSync);
  els.syncBackdrop.addEventListener('click', closeSync);
  els.btnGenerateSyncCode.addEventListener('click', generateSyncCode);
  els.btnCopySyncCode.addEventListener('click', copySyncCode);
  els.btnImportSyncCode.addEventListener('click', importSyncCode);
  els.btnGistUpload.addEventListener('click', uploadToGist);
  els.btnGistDownload.addEventListener('click', downloadFromGist);
  els.ghToken.addEventListener('input', persistGhToken);
  els.btnRestartQuiz.addEventListener('click', restartReview);
  els.btnBackBrowse.addEventListener('click', backToBrowse);

  els.btnFrontImage.addEventListener('click', () => els.frontImageFile.click());
  els.btnBackImage.addEventListener('click', () => els.backImageFile.click());
  els.frontImageFile.addEventListener('change', () => {
    const file = els.frontImageFile.files && els.frontImageFile.files[0];
    els.frontImageFile.value = '';
    if (file) applyImageFile(file, 'front');
  });
  els.backImageFile.addEventListener('change', () => {
    const file = els.backImageFile.files && els.backImageFile.files[0];
    els.backImageFile.value = '';
    if (file) applyImageFile(file, 'back');
  });
  document.addEventListener('paste', (event) => {
    const items = event.clipboardData && event.clipboardData.items;
    if (!items) return;

    let imageFile = null;
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (item && item.type && item.type.indexOf('image/') === 0) {
        imageFile = item.getAsFile();
        break;
      }
    }

    if (!imageFile || !getCurrentCard()) return;
    event.preventDefault();
    applyImageFile(imageFile, state.flipped ? 'back' : 'front');
  });

  els.themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.theme, true));
  });

  els.deckToggle.addEventListener('click', (event) => {
    event.stopPropagation();
    setDeckListOpen(!deckListOpen);
  });
  // 卡组列表点击委托：条目每次重建都不需要重新绑定
  els.deckList.addEventListener('click', (event) => {
    const item = event.target.closest('.deck-item');
    if (!item || !els.deckList.contains(item)) return;
    switchDeck(item.dataset.deckId);
  });
  els.btnNewDeck.addEventListener('click', createDeck);
  els.btnRenameDeck.addEventListener('click', renameDeck);
  els.btnDeleteDeck.addEventListener('click', deleteDeck);

  document.addEventListener('click', (event) => {
    if (!deckListOpen) return;
    if (els.deckBar.contains(event.target)) return;
    setDeckListOpen(false);
  });

  els.btnClear.addEventListener('click', () => {
    const hasContent =
      state.decks.some((deck) => deck.cards.length > 0) ||
      els.notes.value.trim() ||
      state.decks.length > 1;
    if (!hasContent) return;

    const ok = window.confirm('清空所有卡组、卡片和笔记？此操作不可撤销。');
    if (!ok) return;

    const deck = makeDeck('默认卡组');
    state.decks = [deck];
    state.activeDeckId = deck.id;
    state.cards = deck.cards;
    resetDeckView();
    state.notes = '';
    els.notes.value = '';
    setDeckListOpen(false);
    render();
    save();
    toast('已清空');
  });

  els.notes.addEventListener('input', () => {
    state.notes = els.notes.value;
    scheduleSave();
  });

  els.modeBrowse.addEventListener('click', () => setMode('browse'));
  els.modeQuiz.addEventListener('click', () => setMode('review'));

  els.card.addEventListener('click', flip);
  els.card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      // 阻止冒泡，避免 document 上的全局快捷键再翻一次
      event.stopPropagation();
      flip();
    }
  });

  els.btnFlip.addEventListener('click', flip);
  els.btnPrev.addEventListener('click', () => go(-1));
  els.btnNext.addEventListener('click', () => go(1));
  els.btnAgain.addEventListener('click', () => rateReview(0));
  els.btnHard.addEventListener('click', () => rateReview(3));
  els.btnGood.addEventListener('click', () => rateReview(4));
  els.btnEasy.addEventListener('click', () => rateReview(5));

  document.addEventListener('keydown', (event) => {
    if (!els.dashboardModal.hidden) {
      if (event.key === 'Escape') closeDashboard();
      return;
    }

    if (!els.syncModal.hidden) {
      if (event.key === 'Escape') closeSync();
      return;
    }

    const tag = (event.target.tagName || '').toLowerCase();
    if (event.key === 'Escape' && deckListOpen) {
      setDeckListOpen(false);
      return;
    }
    if (tag === 'textarea' || tag === 'input') return;
    if (tag === 'button' && (event.key === ' ' || event.key === 'Enter')) return;
    if (!state.cards.length || state.reviewDone) return;

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(1);
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      flip();
    }
  });

  /* ---------- 启动 ---------- */

  const restored = load();
  ensureActiveDeck();
  applyTheme(state.theme, true);
  restoreGhToken();
  els.notes.value = state.notes;
  render();
  if (restored) {
    const deck = getActiveDeck();
    toast(`已恢复「${deck ? deck.name : '默认卡组'}」${state.cards.length} 张卡片`);
  }
})();
