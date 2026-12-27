/* ============ 章句 · 模块化复习站 v4 ============ */
(function () {
  "use strict";

  const SITE = window.ZHANGJU_SITE || {};
  const ACTIVE_SUBJECT_KEY = SITE.activeSubjectKey || "zhangju-active-subject";
  const app = document.getElementById("app");
  let REGISTRY = [];
  let registryMap = new Map();
  let THEME_PROPS = [];

  const DEFAULT_TYPES = [
    { key: "knowledge", name: "常识选择题", short: "常识选择", mode: "choice", desc: "" },
    { key: "termChoice", name: "名词选择题", short: "名词选择", mode: "choice", desc: "" },
    { key: "term", name: "名词解释", short: "名词解释", mode: "open", desc: "" },
    { key: "short", name: "简答题", short: "简答", mode: "open", desc: "" },
    { key: "essay", name: "论述题", short: "论述", mode: "open", desc: "" }
  ];
  const LETTERS = ["A", "B", "C", "D"];
  const CN_NUMS = ["壹", "贰", "叁", "肆", "伍", "陆", "柒", "捌", "玖", "拾"];
  const VALID_STATUS = ["weak", "fuzzy", "mastered"];
  const STATUS_META = {
    new: { label: "未开始", cls: "" },
    weak: { label: "待复习", cls: "is-weak" },
    fuzzy: { label: "待巩固", cls: "is-fuzzy" },
    mastered: { label: "已掌握", cls: "is-mastered" }
  };
  const RATE_META = {
    weak: { label: "没记住", toast: "标记为「没记住」，会进入待复习" },
    fuzzy: { label: "有点模糊", toast: "标记为「有点模糊」，会进入待复习" },
    mastered: { label: "掌握了", toast: "标记为「掌握了」" }
  };

  let activeKey = "";
  let CFG = {};
  let BANK = null;
  let items = [];
  let itemMap = new Map();
  let periodList = [];
  let periodKeys = [];
  let periodIndex = new Map();
  let periodMap = new Map();
  let typeMeta = [];
  let typeMap = new Map();
  let exams = [];
  let examMap = new Map();
  let STORAGE_KEY = "zhangju-literature";
  let LEGACY_KEY = null;
  let store = { status: {}, updatedAt: {} };

  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  const state = {
    view: "home",
    origin: "home",
    playlist: [],
    playlistLabel: "",
    index: 0,
    revealed: false,
    selected: null,
    periodFilter: "all",
    topicFilter: "all",
    typeFilter: "all",
    search: "",
    paperId: "",
    lastPaper: null
  };

  /* ---------------- subject helpers ---------------- */
  function uiText(key, fallback) {
    return CFG.ui && CFG.ui[key] ? CFG.ui[key] : fallback;
  }

  function applyTheme(theme) {
    THEME_PROPS.forEach((prop) => document.body.style.removeProperty(prop));
    THEME_PROPS = Object.keys(theme || {}).filter((prop) => /^--[a-z0-9-]+$/i.test(prop));
    THEME_PROPS.forEach((prop) => {
      document.body.style.setProperty(prop, String(theme[prop]));
    });
  }

  function renderSubjectSwitch() {
    const box = document.getElementById("subjectSwitch");
    if (!box) return;
    box.innerHTML = REGISTRY.map(
      (reg) =>
        `<button type="button" class="subject-btn" data-subject="${esc(reg.key)}" role="tab" aria-selected="false">${esc(reg.config.navLabel || reg.config.label || reg.key)}</button>`
    ).join("");
    box.hidden = REGISTRY.length < 2;
  }

  function buildSubject(key) {
    const reg = registryMap.get(key) || REGISTRY[0];
    activeKey = reg.key;
    BANK = reg.bank;
    CFG = reg.config || {};
    applyTheme(CFG.theme);
    STORAGE_KEY = CFG.storageKey || "zhangju-" + activeKey;
    LEGACY_KEY = CFG.legacyKey || null;

    periodList = BANK.periods || [];
    periodKeys = periodList.map((p) => p.key);
    periodIndex = new Map(periodKeys.map((k, i) => [k, i]));
    periodMap = new Map(periodList.map((p) => [p.key, p]));

    typeMeta = Array.isArray(BANK.types) && BANK.types.length ? BANK.types : DEFAULT_TYPES;
    typeMap = new Map(typeMeta.map((t) => [t.key, t]));

    items = (BANK.items || []).slice().sort((a, b) => {
      const pa = periodIndex.has(a.periodKey) ? periodIndex.get(a.periodKey) : 99;
      const pb = periodIndex.has(b.periodKey) ? periodIndex.get(b.periodKey) : 99;
      return pa - pb || a.order - b.order;
    });
    itemMap = new Map(items.map((it) => [it.id, it]));

    exams = Array.isArray(BANK.mockExams) ? BANK.mockExams : [];
    examMap = new Map(exams.map((ex) => [ex.id, ex]));
  }

  function fillTokens(str) {
    return String(str == null ? "" : str).replace(/\{(\w+)\}/g, (m, key) => {
      if (key === "total") return String(items.length);
      if (key === "types") return String(typeMeta.length);
      if (key === "periods") return String(periodList.length);
      if (key === "topics") return String(periodList.reduce((n, p) => n + p.topics.length, 0));
      if (key === "exams") return String(exams.length);
      return m;
    });
  }

  function applyShell() {
    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    document.title = CFG.pageTitle || "章句 · 复习站";
    setText("brandTitle", CFG.brandTitle || CFG.label || "复习");
    setText("brandSub", CFG.brandSub || "期末复习站");
    setText("footerBrand", CFG.footerBrand || CFG.pageTitle || "章句 · 复习站");
    setText("footerNote", CFG.footerNote || "");
    const mockBtn = document.getElementById("navMock");
    if (mockBtn) mockBtn.hidden = !exams.length;
    document.querySelectorAll(".subject-btn").forEach((btn) => {
      const on = btn.dataset.subject === activeKey;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.body.dataset.subject = activeKey;
  }

  function resetBrowseFilters() {
    state.periodFilter = "all";
    state.topicFilter = "all";
    state.typeFilter = "all";
    state.search = "";
  }

  function activateSubject(key, opts) {
    if (!REGISTRY.length) return;
    if (!registryMap.has(key)) key = REGISTRY[0].key;
    buildSubject(key);
    store = loadStore();
    state.view = "home";
    state.origin = "home";
    state.playlist = [];
    state.playlistLabel = "";
    state.index = 0;
    state.lastPaper = null;
    state.paperId = "";
    resetSelection();
    resetBrowseFilters();
    try {
      localStorage.setItem(ACTIVE_SUBJECT_KEY, activeKey);
    } catch (e) {
      /* 忽略 */
    }
    if (opts && opts.updateHash) {
      try {
        history.replaceState(null, "", location.pathname + location.search + "#" + activeKey);
      } catch (e) {
        /* file:// 等环境下忽略地址栏同步 */
      }
    }
    applyShell();
    render();
  }

  /* ---------------- storage ---------------- */
  function normalizeStore(parsed) {
    const status = {};
    const updatedAt = {};
    if (parsed && typeof parsed.status === "object" && parsed.status) {
      Object.keys(parsed.status).forEach((id) => {
        if (itemMap.has(id) && VALID_STATUS.includes(parsed.status[id])) {
          status[id] = parsed.status[id];
          updatedAt[id] = parsed.updatedAt && parsed.updatedAt[id] ? parsed.updatedAt[id] : Date.now();
        }
      });
    }
    return { status, updatedAt };
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return normalizeStore(JSON.parse(raw));
      if (LEGACY_KEY) {
        const legacy = localStorage.getItem(LEGACY_KEY);
        if (legacy) {
          const migrated = normalizeStore(JSON.parse(legacy));
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
          } catch (err) {
            /* 写入失败不影响本次读取 */
          }
          return migrated;
        }
      }
    } catch (e) {
      /* 本地存储不可用时仍可正常刷题 */
    }
    return { status: {}, updatedAt: {} };
  }

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {
      /* 忽略 */
    }
  }

  function statusOf(id) {
    return store.status[id] || "new";
  }

  function queueIds() {
    return items
      .filter((it) => ["weak", "fuzzy"].includes(statusOf(it.id)))
      .sort((a, b) => (store.updatedAt[b.id] || 0) - (store.updatedAt[a.id] || 0))
      .map((it) => it.id);
  }

  function stats() {
    let mastered = 0;
    let queue = 0;
    let fresh = 0;
    items.forEach((it) => {
      const s = statusOf(it.id);
      if (s === "mastered") mastered += 1;
      else if (s === "weak" || s === "fuzzy") queue += 1;
      else fresh += 1;
    });
    return { total: items.length, mastered, queue, fresh };
  }

  function listStats(list) {
    let mastered = 0;
    let queue = 0;
    list.forEach((it) => {
      const s = statusOf(it.id);
      if (s === "mastered") mastered += 1;
      else if (s === "weak" || s === "fuzzy") queue += 1;
    });
    return { total: list.length, mastered, queue, fresh: list.length - mastered - queue };
  }

  /* ---------------- helpers ---------------- */
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function periodName(key) {
    const p = periodMap.get(key);
    return p ? p.name : key;
  }

  function periodShort(key) {
    const p = periodMap.get(key);
    return p ? p.name.replace(/^[一二三四五六七八九十]+、/, "") : key;
  }

  function periodNo(key) {
    const i = periodIndex.has(key) ? periodIndex.get(key) : -1;
    return i >= 0 && i < CN_NUMS.length ? CN_NUMS[i] : "";
  }

  function typeName(key) {
    const t = typeMap.get(key);
    return t ? t.name : key;
  }

  function typeShort(key) {
    const t = typeMap.get(key);
    return t ? t.short || t.name : key;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function typeTag(item) {
    return `<span class="tag tag-type tag-${esc(item.typeKey || "short")}">${esc(item.type || typeName(item.typeKey))}</span>`;
  }

  function statusPill(status) {
    const m = STATUS_META[status] || STATUS_META.new;
    return `<span class="status-pill ${m.cls}">${m.label}</span>`;
  }

  function topicTag(item) {
    return `<span class="tag tag-book topic-tag">${esc(item.topic)}</span>`;
  }

  function firstUnmastered() {
    return items.find((it) => statusOf(it.id) !== "mastered") || items[0];
  }

  function firstUnmasteredIndex(ids) {
    const i = ids.findIndex((id) => statusOf(id) !== "mastered");
    return i < 0 ? 0 : i;
  }

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove("is-show"), 2300);
  }

  function scrollTop(instant) {
    window.scrollTo({ top: 0, behavior: instant ? "instant" : "smooth" });
  }

  function paragraphs(text) {
    return String(text || "")
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => {
        const isNote = /^【(说明|注意)】/.test(p) || /^注：/.test(p);
        return `<p class="${isNote ? "note" : ""}">${esc(p)}</p>`;
      })
      .join("");
  }

  function sourceHtml(item) {
    const s = item.source || {};
    const line = `<strong>${esc(s.kind)}：</strong>${esc(s.work)}`;
    const note = `<div class="source-note">${esc(s.note)}</div>`;
    let refs = "";
    if (Array.isArray(s.refs) && s.refs.length) {
      refs = `<div class="source-refs"><span>延伸阅读：</span>${s.refs
        .map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.label)}</a>`)
        .join('<i aria-hidden="true">·</i>')}</div>`;
    }
    return `<div class="source-box">${line}${note}${refs}</div>`;
  }

  function keyPointsHtml(item, small) {
    const list = (item.keyPoints || []).map((k) => `<li>${esc(k)}</li>`).join("");
    if (!list) return "";
    return `<div class="keypoints">
      <p class="eyebrow-sm">${small ? "记忆要点" : "先抓住这些关键词"}</p>
      <ul class="keypoints-list">${list}</ul>
    </div>`;
  }

  function navActive(view) {
    if (view === "mock" || view === "paper") return "mock";
    if (view === "review" || view === "done") return state.origin === "mock" ? "mock" : "home";
    return view;
  }

  function updateNav() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.nav === navActive(state.view));
    });
    const count = document.getElementById("navQueueCount");
    if (count) count.textContent = String(stats().queue);
  }

  /* ---------------- navigation ---------------- */
  function navigate(view) {
    if (view === "mock" && !exams.length) return;
    state.view = view;
    state.revealed = false;
    state.selected = null;
    if (view === "home") state.origin = "home";
    render();
    scrollTop(true);
  }

  function idsOfType(typeKey) {
    return items.filter((it) => it.typeKey === typeKey).map((it) => it.id);
  }

  function idsOfSlice(periodKey, typeKey) {
    return items
      .filter((it) => (!periodKey || it.periodKey === periodKey) && (!typeKey || typeKey === "all" || it.typeKey === typeKey))
      .map((it) => it.id);
  }

  function startPlaylist(ids, label, origin, startId) {
    if (!ids.length) {
      toast("这一类暂时没有题目");
      return;
    }
    state.playlist = ids.slice();
    state.index = startId ? Math.max(0, ids.indexOf(startId)) : firstUnmasteredIndex(ids);
    state.playlistLabel = label || "复习";
    state.origin = origin || "home";
    state.selected = null;
    state.revealed = false;
    state.view = "review";
    render();
    scrollTop(true);
  }

  function startAll() {
    const ids = items.map((it) => it.id);
    startPlaylist(ids, "全部题目", "home");
  }

  function startRandom() {
    const ids = shuffle(items.map((it) => it.id));
    startPlaylist(ids, "随机抽题", "home", ids[0]);
    state.index = 0;
    render();
  }

  function startType(typeKey) {
    startPlaylist(idsOfType(typeKey), "题型专项 · " + typeName(typeKey), "home");
  }

  function startSlice(periodKey, typeKey) {
    const isAll = !typeKey || typeKey === "all";
    const label = (periodKey ? periodShort(periodKey) + " · " : "") + (isAll ? "全部题型" : typeName(typeKey));
    startPlaylist(idsOfSlice(periodKey, typeKey), label, "home");
  }

  function startQueue() {
    const q = queueIds();
    if (!q.length) {
      toast("目前没有待复习题目");
      return;
    }
    startPlaylist(q, "待复习队列", "queue", q[0]);
    state.index = 0;
    render();
  }

  function openItem(id, kind, periodKey) {
    const item = itemMap.get(id);
    if (!item) return;
    if (kind === "queue") {
      const q = queueIds();
      const list = q.includes(id) ? q : [id].concat(q.filter((x) => x !== id));
      startPlaylist(list, "待复习队列", "queue", id);
      return;
    }
    const key = periodKey || item.periodKey;
    startPlaylist(idsOfSlice(key, "all"), periodShort(key) + " · 全部题型", "home", id);
  }

  /* ---------------- mock exams ---------------- */
  function examTotal(exam) {
    return (exam.sections || []).reduce((n, sec) => n + (sec.choose ? sec.choose : (sec.ids || []).length), 0);
  }

  function examSectionLine(sec) {
    const label = sec.label || (sec.typeKey === "choice" ? "选择题" : typeShort(sec.typeKey));
    const n = sec.choose ? `${(sec.ids || []).length} 选 ${sec.choose}` : (sec.ids || []).length;
    return `${label} ${n}`;
  }

  function chooseSections(exam) {
    return (exam.sections || []).filter((sec) => sec.choose);
  }

  function chooseSummary(exam) {
    return chooseSections(exam)
      .map((sec) => {
        const label = sec.label || sec.title || typeShort(sec.typeKey);
        const size = (sec.ids || []).length;
        return size > sec.choose ? `${label} ${size} 选 ${sec.choose}` : label;
      })
      .join(" · ");
  }

  function paperIds(exam, essayId) {
    const ids = [];
    (exam.sections || []).forEach((sec) => {
      const secIds = (sec.ids || []).filter((id) => itemMap.has(id));
      if (sec.choose) {
        const pick = essayId && secIds.includes(essayId) ? essayId : secIds[0];
        if (pick) ids.push(pick);
      } else {
        ids.push(...secIds);
      }
    });
    return ids;
  }

  function firstEssayId(exam) {
    const sec = (exam.sections || []).find((s) => s.choose);
    return sec ? (sec.ids || [])[0] || "" : "";
  }

  function startPaper(paperId, essayId) {
    const exam = examMap.get(paperId);
    if (!exam) {
      toast("没有找到这份模拟卷");
      return;
    }
    const ids = paperIds(exam, essayId);
    if (!ids.length) {
      toast("这份模拟卷暂时没有题目");
      return;
    }
    state.lastPaper = { examId: exam.id, essayId: essayId || firstEssayId(exam) };
    startPlaylist(ids, exam.title + " · 模拟作答", "mock", ids[0]);
    state.index = 0;
    render();
    scrollTop(true);
  }

  function openPaper(paperId) {
    const exam = examMap.get(paperId);
    if (!exam) {
      toast("没有找到这份模拟卷");
      return;
    }
    state.paperId = exam.id;
    state.view = "paper";
    state.revealed = false;
    state.selected = null;
    render();
    scrollTop(true);
  }

  function restartRound() {
    if (!state.playlist.length) return;
    state.index = 0;
    resetSelection();
    state.view = "review";
    render();
    scrollTop(true);
  }

  function resetSelection() {
    state.revealed = false;
    state.selected = null;
  }

  function goPrev() {
    if (state.view !== "review" || state.index <= 0) return;
    state.index -= 1;
    resetSelection();
    render();
    scrollTop(true);
  }

  function goNext() {
    if (state.view !== "review") return;
    if (state.index >= state.playlist.length - 1) {
      toast("已经是最后一题了");
      return;
    }
    state.index += 1;
    resetSelection();
    render();
    scrollTop(true);
  }

  function reveal() {
    if (state.view !== "review" || state.revealed) return;
    const id = state.playlist[state.index];
    const item = itemMap.get(id);
    if (!item || item.mode === "choice") return;
    state.revealed = true;
    render();
  }

  function rate(status) {
    if (state.view !== "review" || !state.revealed) return;
    const id = state.playlist[state.index];
    if (!id) return;
    store.status[id] = status;
    store.updatedAt[id] = Date.now();
    saveStore();
    toast(RATE_META[status].toast);
    if (state.index < state.playlist.length - 1) {
      state.index += 1;
      resetSelection();
      render();
      scrollTop(true);
    } else {
      finishRound();
    }
  }

  function choose(optIdx) {
    if (state.view !== "review" || state.selected !== null) return;
    const id = state.playlist[state.index];
    const item = itemMap.get(id);
    if (!item || item.mode !== "choice") return;
    if (optIdx < 0 || optIdx >= item.options.length) return;
    const correct = optIdx === item.answerKey;
    state.selected = optIdx;
    store.status[id] = correct ? "mastered" : "weak";
    store.updatedAt[id] = Date.now();
    saveStore();
    toast(correct ? "答对了，已自动标记为「已掌握」" : "答错了，已自动加入「待复习」");
    render();
  }

  function afterChoice() {
    if (state.view !== "review" || state.selected === null) return;
    if (state.index < state.playlist.length - 1) {
      goNext();
    } else {
      finishRound();
    }
  }

  function finishRound() {
    state.view = "done";
    resetSelection();
    render();
    scrollTop(true);
  }

  function resetProgress() {
    const label = CFG.label || "当前科目";
    if (!window.confirm(`确定清空「${label}」在本浏览器里的全部复习进度吗？此操作不可撤销。`)) return;
    store = { status: {}, updatedAt: {} };
    saveStore();
    toast("复习进度已清空");
    state.view = "home";
    state.origin = "home";
    resetSelection();
    render();
    scrollTop(true);
  }

  /* ---------------- render: home ---------------- */
  function renderTypeCards() {
    return typeMeta
      .map((t) => {
        const list = items.filter((it) => it.typeKey === t.key);
        const s = listStats(list);
        const pct = s.total ? Math.round((s.mastered / s.total) * 100) : 0;
        const modeLabel = t.mode === "choice" ? "选择题" : "主观题";
        return `<article class="type-card type-${esc(t.key)}">
          <div class="type-card-top">
            <span class="tag tag-mode ${t.mode === "choice" ? "is-choice" : "is-open"}">${modeLabel}</span>
            <span class="type-total">${s.total} 题</span>
          </div>
          <h3 class="type-name">${esc(t.name)}</h3>
          <p class="type-desc">${esc(t.desc || "")}</p>
          <div class="type-progress">
            <div class="type-progress-text">
              <span>已掌握 ${s.mastered} / ${s.total}</span>
              <span>待复习 ${s.queue}</span>
            </div>
            <div class="mini-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
          </div>
          <div class="type-actions">
            <button type="button" class="btn btn-primary btn-small" data-action="start-type" data-type="${esc(t.key)}">${s.total && s.mastered === s.total ? "再练一轮" : "练这一类"} <span class="arrow">→</span></button>
            <button type="button" class="btn btn-ghost btn-small" data-action="browse-type" data-type="${esc(t.key)}">看答案</button>
          </div>
        </article>`;
      })
      .join("");
  }

  function renderPeriodCards() {
    return periodList
      .map((p) => {
        const list = items.filter((it) => it.periodKey === p.key);
        const s = listStats(list);
        const pct = s.total ? Math.round((s.mastered / s.total) * 100) : 0;
        const pills = typeMeta
          .map((t) => {
            const n = list.filter((it) => it.typeKey === t.key).length;
            if (!n) return "";
            return `<button type="button" class="period-pill" data-action="start-slice" data-period="${esc(p.key)}" data-type="${esc(t.key)}" title="只练「${esc(p.name)}」中的${esc(t.name)}">
              <span>${esc(t.short || t.name)}</span><strong>${n}</strong>
            </button>`;
          })
          .join("");
        return `<section class="period period-card" aria-labelledby="period-${esc(p.key)}">
          <div class="period-head">
            <div class="period-title">
              <span class="period-num">${periodNo(p.key)}</span>
              <h3 class="period-name" id="period-${esc(p.key)}">${esc(periodShort(p.key))}</h3>
            </div>
            <div class="period-progress">
              <span>已掌握 ${s.mastered} / ${s.total}</span>
              <div class="mini-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
            </div>
          </div>
          <div class="topic-links">${p.topics.map((topic, n) =>
            `<button class="topic-link" type="button" data-action="start-topic" data-topic="${esc(topic.name)}">
              <span>${pad2(n + 1)}</span>${esc(topic.name)}<small>${list.filter((it) => it.topic === topic.name).length} 题 →</small>
              <span class="topic-question">${esc(topic.focus)}</span>
            </button>`).join("")}</div>
          <div class="period-body">
            <div class="period-pills">
              <span class="period-pills-label">按题型练：</span>
              ${pills}
            </div>
            <div class="period-actions">
              <button type="button" class="btn btn-primary btn-small" data-action="start-slice" data-period="${esc(p.key)}" data-type="all">练整个阶段（${s.total} 题） <span class="arrow">→</span></button>
              <button type="button" class="btn btn-ghost btn-small" data-action="browse-period" data-period="${esc(p.key)}">看题目</button>
            </div>
          </div>
        </section>`;
      })
      .join("");
  }

  function renderMockStrip() {
    if (!exams.length) return "";
    const cards = exams
      .map((ex) => {
        const secLine = (ex.sections || []).map(examSectionLine).join(" · ");
        return `<article class="mock-mini">
          <div class="mock-mini-head">
            <span class="mock-chip">${esc(ex.short || ex.title)}</span>
            <span class="mock-time">${esc(ex.duration || "")}</span>
          </div>
          <h3>${esc(ex.title)}</h3>
          <p>${esc(ex.subtitle || "")}</p>
          <div class="mock-mini-meta">${esc(secLine)}</div>
          <div class="mock-actions">
            <button type="button" class="btn btn-ghost btn-small" data-action="preview-paper" data-paper="${esc(ex.id)}">查看试卷</button>
            <button type="button" class="btn btn-primary btn-small" data-action="start-paper" data-paper="${esc(ex.id)}">开始作答 <span class="arrow">→</span></button>
          </div>
        </article>`;
      })
      .join("");
    return `<div class="section-head section-head-gap">
        <div>
          <h2>模拟试卷</h2>
          <p>${esc(fillTokens(CFG.mockSectionDesc || ""))}</p>
        </div>
        <button type="button" class="btn btn-ghost btn-small" data-nav="mock">查看全部模拟卷 <span class="arrow">→</span></button>
      </div>
      <div class="mock-grid">${cards}</div>`;
  }

  function renderHome() {
    const s = stats();
    const next = firstUnmastered();
    const allMastered = s.mastered === s.total;
    const hero = CFG.hero || {};
    const lead = fillTokens(hero.lead || "");
    const periodDesc = fillTokens(CFG.periodSectionDesc || "");
    return `<div class="view">
      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow">${esc(hero.eyebrow || "")}</p>
          <h1>${esc(hero.line1 || "")}<br><em>${esc(hero.accent || "")}</em></h1>
          <p class="hero-lead">${esc(lead)}</p>
          <div class="hero-actions">
            <button type="button" class="btn btn-primary" data-action="start-all">${allMastered ? "再复习一轮" : s.fresh === s.total ? esc(uiText("startSequence", "按顺序开始")) : `继续复习 · 第 ${next.order} 题`} <span class="arrow">→</span></button>
            <button type="button" class="btn btn-ghost" data-action="random">随机抽一题</button>
          </div>
        </div>
        <aside class="hero-card" aria-label="题库概览" data-ghost="${esc(hero.ghost || "文")}">
          <div class="hero-card-top">
            <span class="hero-stamp">学习<br>交流</span>
            <span class="hero-vertical">温故而知新</span>
          </div>
          <div class="hero-card-body">
            <div class="hero-number">${s.total}<span>道题</span></div>
            <p>${esc(fillTokens(CFG.heroCardMeta || "{types} 种题型 · {periods} 个阶段"))}</p>
            <ul class="hero-periods">
              ${typeMeta.map((t) => `<li>${esc(t.name)}</li>`).join("")}
            </ul>
          </div>
        </aside>
      </section>

      <section class="stats" aria-label="学习统计">
        <div class="stat"><div class="stat-label">题库总数</div><div class="stat-value">${s.total}<small>题</small></div></div>
        <div class="stat is-gold"><div class="stat-label">已掌握</div><div class="stat-value">${s.mastered}<small>题</small></div></div>
        <div class="stat is-terra"><div class="stat-label">待复习</div><div class="stat-value">${s.queue}<small>题</small></div></div>
        <div class="stat"><div class="stat-label">未开始</div><div class="stat-value">${s.fresh}<small>题</small></div></div>
      </section>

      <div class="section-head">
        <div>
          <h2>${esc(CFG.periodSectionTitle || "按阶段复习")}</h2>
          <p>${esc(periodDesc)}</p>
        </div>
        <span class="section-note">${fillTokens("{periods} 个阶段 · {topics} 个专题")}</span>
      </div>
      <div class="periods">${renderPeriodCards()}</div>
      <div class="section-head section-head-gap">
        <div>
          <h2>题型专项</h2>
          <p>${esc(fillTokens(CFG.typeSectionDesc || ""))}</p>
        </div>
        <span class="section-note">共 ${s.total} 题 · ${typeMeta.length} 种题型</span>
      </div>
      <div class="type-grid">${renderTypeCards()}</div>
      ${renderMockStrip()}
    </div>`;
  }

  /* ---------------- render: mock list & paper preview ---------------- */
  function renderMock() {
    const s = stats();
    const cards = exams
      .map((ex) => {
        const secs = (ex.sections || [])
          .map(
            (sec) => `<li><span class="mock-sec-name">${esc(sec.title || "")}</span><span>${esc(sec.rule || "")}</span></li>`
          )
          .join("");
        return `<article class="mock-card">
          <div class="mock-card-head">
            <span class="mock-chip">${esc(ex.short || ex.title)}</span>
            <span class="mock-time">${esc(ex.duration || "")} · 共 ${examTotal(ex)} 题</span>
          </div>
          <h2>${esc(ex.title)}</h2>
          <p class="mock-subtitle">${esc(ex.subtitle || "")}</p>
          <p class="mock-intro">${esc(ex.intro || "")}</p>
          <ul class="mock-sec-list">${secs}</ul>
          <div class="mock-actions">
            <button type="button" class="btn btn-ghost btn-small" data-action="preview-paper" data-paper="${esc(ex.id)}">查看整卷与答案</button>
            <button type="button" class="btn btn-primary btn-small" data-action="start-paper" data-paper="${esc(ex.id)}">开始整卷作答 <span class="arrow">→</span></button>
          </div>
        </article>`;
      })
      .join("");
    return `<div class="view mock-wrap">
      <div class="page-head">
        <p class="eyebrow">Mock Exams</p>
        <h1>模拟试卷</h1>
        <p>${esc(CFG.mockSectionDesc)} 错题和自评未掌握的题目会进入待复习队列；当前题库已掌握 ${s.mastered} / ${s.total} 题。</p>
      </div>
      <div class="mock-list">${cards || '<div class="empty"><div class="empty-mark">卷</div><h3>暂无模拟卷</h3><p>题库数据里还没有配置模拟卷。</p></div>'}</div>
      <div class="notice mock-notice">${
        exams.some((ex) => chooseSections(ex).length)
          ? "直接开始作答时，各选做部分默认选第 1 题。想自己选题，先点“查看整卷与答案”，再到选做部分下选择。参考答案仅供自评。"
          : "直接开始作答时，按试卷顺序完成整卷。参考答案仅供自评。"
      }</div>
    </div>`;
  }

  function paperAnswerHtml(item) {
    if (item.mode === "choice") {
      return `<div class="paper-answer-body">
        <p class="paper-answer-key">正确答案：<strong>${LETTERS[item.answerKey]}</strong></p>
        ${item.explanation ? `<div class="answer-body">${paragraphs(item.explanation)}</div>` : ""}
        ${sourceHtml(item)}
      </div>`;
    }
    return `<div class="paper-answer-body">
      ${keyPointsHtml(item, true)}
      <div class="answer-body">${paragraphs(item.answer || "")}</div>
      ${sourceHtml(item)}
    </div>`;
  }

  function paperItemHtml(item, n, sec, exam) {
    if (!item) return "";
    const isChoice = item.mode === "choice";
    const options = isChoice
      ? `<ol class="paper-options">${item.options
          .map((o, i) => `<li><span class="paper-opt-key">${LETTERS[i]}</span><span>${esc(o)}</span></li>`)
          .join("")}</ol>`
      : "";
    const detailsLabel = isChoice ? "查看答案与解析" : "查看参考答案";
    const chooseBtn = sec.choose
      ? `<div class="paper-choose-row"><button type="button" class="btn btn-primary btn-small" data-action="start-paper" data-paper="${esc(exam.id)}" data-essay="${esc(item.id)}">选这道题，开始整卷 <span class="arrow">→</span></button><span>整卷将采用你点选的这道题；同部分其余题目仅作备选，可在这里查看参考答案。</span></div>`
      : "";
    return `<div class="paper-q">
      <div class="paper-q-head">
        <span class="paper-q-no">${n}.</span>
        <span class="tag tag-period">${esc(periodShort(item.periodKey))}</span>
        <span class="tag tag-type tag-${esc(item.typeKey)}">${esc(item.type || typeName(item.typeKey))}</span>
      </div>
      <p class="paper-prompt">${esc(item.prompt)}</p>
      ${options}
      ${chooseBtn}
      <details class="paper-answer">
        <summary>${detailsLabel}</summary>
        ${paperAnswerHtml(item)}
      </details>
    </div>`;
  }

  function renderPaper() {
    const exam = examMap.get(state.paperId);
    if (!exam) return renderMock();
    const total = examTotal(exam);
    const picks = chooseSections(exam);
    const pickSummary = chooseSummary(exam);
    const sectionNames = picks.map((sec) => `“${sec.title || sec.label || typeShort(sec.typeKey)}”`).join("、");
    const defaultPickText = picks.length
      ? `（${picks.map((sec) => `${sec.label || sec.title || typeShort(sec.typeKey)}选第 1 题`).join("、")}）`
      : "";
    const sections = (exam.sections || [])
      .map((sec) => {
        const itemsHtml = (sec.ids || []).map((id, i) => paperItemHtml(itemMap.get(id), i + 1, sec, exam)).join("");
        const hint = sec.choose
          ? `<p class="paper-choose-hint">本大题共 ${(sec.ids || []).length} 题，${sec.choose === 1 ? "任选 1 题作答" : `要求选 ${sec.choose} 题`}。请先在下面比较题目，再点“选这道题，开始整卷”；${sec.choose === 1 ? "开始后整卷只包含你点选的那一道题" : "未点选的选做部分按默认顺序组入"}。</p>`
          : "";
        return `<section class="paper-section">
          <div class="paper-sec-head">
            <h2>${esc(sec.title || "")}</h2>
            <span>${esc(sec.rule || "")}</span>
          </div>
          ${hint}
          <div class="paper-questions">${itemsHtml}</div>
        </section>`;
      })
      .join("");
    return `<div class="view paper-wrap">
      <div class="review-top">
        <button type="button" class="btn btn-ghost btn-small" data-nav="mock"><span class="arrow">←</span> 返回模拟卷</button>
        <div class="review-counter">${esc(exam.short || exam.title)} · 共 ${total} 题</div>
      </div>
      <article class="paper-card">
        <p class="eyebrow">Mock Paper</p>
        <h1>${esc(exam.title)}</h1>
        <p class="paper-subtitle">${esc(exam.subtitle || "")}</p>
        <p class="paper-meta">${esc(exam.duration || "")} · 共 ${total} 题${pickSummary ? ` · ${esc(pickSummary)}` : ""}</p>
        <p class="paper-intro">${esc(exam.intro || "")}</p>
        ${sections}
        <div class="paper-foot">
          <button type="button" class="btn btn-primary" data-action="start-paper" data-paper="${esc(exam.id)}">按默认选项开始整卷作答${esc(defaultPickText)} <span class="arrow">→</span></button>
          ${picks.length ? `<span class="hint-text">想换题？在${esc(sectionNames)}里点对应题目的“选这道题，开始整卷”。</span>` : ""}
        </div>
      </article>
    </div>`;
  }

  /* ---------------- render: review ---------------- */
  function renderChoiceBody(item) {
    const answered = state.selected !== null;
    const optionsHtml = item.options
      .map((opt, i) => {
        let cls = "";
        let mark = "";
        if (answered) {
          if (i === item.answerKey) {
            cls = i === state.selected ? "is-correct is-selected" : "is-correct";
            mark = "✓";
          } else if (i === state.selected) {
            cls = "is-wrong";
            mark = "✗";
          } else {
            cls = "is-dim";
          }
        }
        return `<button type="button" class="option ${cls}" data-action="choose" data-option="${i}" ${answered ? "disabled" : ""}>
          <span class="option-key">${LETTERS[i]}</span>
          <span class="option-text">${esc(opt)}</span>
          <span class="option-mark" aria-hidden="true">${mark}</span>
        </button>`;
      })
      .join("");

    const hint = answered
      ? ""
      : `<p class="choice-hint">选择一个答案。键盘 <span class="kbd">1</span>–<span class="kbd">4</span> 或 <span class="kbd">A</span>–<span class="kbd">D</span> 也可以。</p>`;

    let feedback = "";
    if (answered) {
      const ok = state.selected === item.answerKey;
      const isLast = state.index >= state.playlist.length - 1;
      feedback = `<div class="feedback ${ok ? "is-correct" : "is-wrong"}">
        <div class="feedback-head">
          <span class="feedback-badge">${ok ? "✓ 回答正确" : "✗ 回答错误"}</span>
          <span class="feedback-status">正确答案是 ${LETTERS[item.answerKey]}，本题已自动标记为 ${statusPill(statusOf(item.id))}</span>
        </div>
        <p class="feedback-text">${esc(item.explanation || "")}</p>
        ${sourceHtml(item)}
        <div class="feedback-next">
          <span class="hint-text">按 <span class="kbd">Enter</span> 或 <span class="kbd">→</span> ${isLast ? "完成本轮" : "进入下一题"}</span>
          <button type="button" class="btn btn-primary" data-action="choice-next">${isLast ? "完成本轮" : "下一题"} <span class="arrow">→</span></button>
        </div>
      </div>`;
    }

    return `<div class="choice-zone">
      <div class="options" role="group" aria-label="选项">${optionsHtml}</div>
      ${hint}
      ${feedback}
    </div>`;
  }

  function renderOpenBody(item) {
    if (!state.revealed) {
      return `<div class="recall-box">
        <div class="recall-text">
          <p class="recall-title">先别急着看答案，试着回忆框架</p>
          <p class="recall-sub">在脑中或纸上说出 3–5 个关键词，再翻开答案对照；能讲出来才算真的记住。</p>
        </div>
        <button type="button" class="btn btn-primary" data-action="reveal">查看答案与要点 <span class="kbd">空格</span></button>
      </div>`;
    }
    return `<div class="answer-panel">
      ${keyPointsHtml(item, false)}
      <div class="answer-body">${paragraphs(item.answer)}</div>
      ${sourceHtml(item)}
      <div class="rate-zone">
        <div class="rate-head">
          <h3>对照完答案，如实评一下</h3>
          <span>键盘 1 / 2 / 3 也可以</span>
        </div>
        <div class="rate-buttons">
          <button type="button" class="rate-btn is-weak" data-action="rate" data-status="weak"><strong>没记住</strong><small>进待复习，重新练 · 1</small></button>
          <button type="button" class="rate-btn is-fuzzy" data-action="rate" data-status="fuzzy"><strong>有点模糊</strong><small>进待复习，再巩固 · 2</small></button>
          <button type="button" class="rate-btn is-mastered" data-action="rate" data-status="mastered"><strong>掌握了</strong><small>标记为已掌握 · 3</small></button>
        </div>
      </div>
    </div>`;
  }

  function renderReview() {
    if (!state.playlist.length) {
      state.view = "home";
      return renderHome();
    }
    if (state.index < 0) state.index = 0;
    if (state.index > state.playlist.length - 1) state.index = state.playlist.length - 1;
    const item = itemMap.get(state.playlist[state.index]);
    if (!item) {
      state.view = "home";
      return renderHome();
    }
    const total = state.playlist.length;
    const cur = state.index + 1;
    const pct = Math.round((cur / total) * 100);
    const st = statusOf(item.id);
    const backLabel = state.origin === "queue" ? "返回待复习" : state.origin === "browse" ? "返回题库" : state.origin === "mock" ? "返回模拟卷" : "返回复习目录";
    const originLabel = state.playlistLabel || (state.origin === "queue" ? "待复习队列" : "复习");
    const bodyHtml = item.mode === "choice" ? renderChoiceBody(item) : renderOpenBody(item);
    const nextDisabled = state.index >= total - 1;

    return `<div class="view review-wrap">
      <div class="review-top">
        <button type="button" class="btn btn-ghost btn-small" data-action="back"><span class="arrow">←</span> ${backLabel}</button>
        <div class="review-counter">${esc(originLabel)} · <strong>${pad2(cur)}</strong> / ${pad2(total)}</div>
      </div>
      <div class="review-progress" aria-hidden="true"><span style="width:${pct}%"></span></div>

      <article class="review-card">
        <span class="ghost-num" aria-hidden="true">${pad2(cur)}</span>
        <div class="review-meta">
          <span class="tag tag-period">${esc(periodName(item.periodKey))}</span>
          ${typeTag(item)}
          ${item.mode !== "choice" || state.selected !== null ? topicTag(item) : ""}
          ${statusPill(st)}
        </div>
        <h1 class="review-title">${esc(item.mode === "choice" && state.selected === null ? periodShort(item.periodKey) + " · " + typeShort(item.typeKey) : item.title)}</h1>
        <p class="review-prompt">${esc(item.prompt)}</p>
        <div class="review-divider"></div>
        ${bodyHtml}
      </article>

      <div class="review-nav">
        <button type="button" class="btn btn-ghost" data-action="prev" ${state.index === 0 ? "disabled" : ""}><span class="arrow">←</span> 上一题</button>
        <div class="review-nav-right">
          <button type="button" class="btn" data-action="next" ${nextDisabled ? "disabled" : ""}>下一题 <span class="arrow">→</span></button>
        </div>
      </div>
    </div>`;
  }

  /* ---------------- render: done ---------------- */
  function renderDone() {
    const counts = { mastered: 0, fuzzy: 0, weak: 0, fresh: 0 };
    state.playlist.forEach((id) => {
      const s = statusOf(id);
      if (counts[s] !== undefined) counts[s] += 1;
      else counts.fresh += 1;
    });
    const q = queueIds().length;
    const isPaper = state.origin === "mock" && state.lastPaper;
    return `<div class="view">
      <div class="done-card">
        <div class="done-seal">毕</div>
        <h2>${isPaper ? "模拟卷已作答完毕" : "已到本轮最后一题"}</h2>
        <p>${esc(state.playlistLabel)} · 本轮共 ${state.playlist.length} 题。可以对照掌握情况，再练习容易混淆的内容。</p>
        <div class="done-stats">
          <div class="done-stat"><strong>${counts.mastered}</strong><span>已掌握</span></div>
          <div class="done-stat"><strong>${counts.fuzzy}</strong><span>有点模糊</span></div>
          <div class="done-stat"><strong>${counts.weak}</strong><span>待复习</span></div>
          <div class="done-stat"><strong>${counts.fresh}</strong><span>未开始</span></div>
        </div>
        <div class="done-actions">
          ${q > 0 ? `<button type="button" class="btn btn-primary" data-action="start-queue">练习待复习题（${q} 题） <span class="arrow">→</span></button>` : ""}
          <button type="button" class="btn" data-action="restart-round">再练这一轮</button>
          <button type="button" class="btn btn-ghost" data-action="back">${isPaper ? "返回模拟卷" : state.origin === "browse" ? "返回题库" : state.origin === "queue" ? "返回待复习" : "返回目录"}</button>
        </div>
      </div>
    </div>`;
  }

  /* ---------------- render: queue ---------------- */
  function renderQueue() {
    const q = queueIds();
    if (!q.length) {
      return `<div class="view queue-wrap">
        <div class="page-head">
          <p class="eyebrow">Review Queue</p>
          <h1>待复习</h1>
          <p>选择题答错会自动进入这里；主观题自评为“没记住”或“有点模糊”也会进入这里，直到你把它标为“掌握了”。</p>
        </div>
        <div class="empty">
          <div class="empty-mark">安</div>
          <h3>目前没有待复习题目</h3>
          <p>去复习目录开始第一轮吧；遇到卡壳的题，诚实地选“没记住”或“有点模糊”，选择题答错也会自动收进来。</p>
          <button type="button" class="btn btn-primary" data-nav="home">去复习目录 <span class="arrow">→</span></button>
        </div>
      </div>`;
    }

    const list = q
      .map((id, idx) => {
        const it = itemMap.get(id);
        const st = statusOf(id);
        return `<div class="queue-item">
          <span class="item-index">${pad2(idx + 1)}</span>
          <div class="queue-item-main">
            <span class="queue-item-title">${esc(it.title)}</span>
            <div class="queue-item-meta">
              <span>${esc(periodShort(it.periodKey))}</span>
              ${typeTag(it)}
              ${statusPill(st)}
            </div>
          </div>
          <button type="button" class="btn btn-small" data-action="open-item" data-id="${esc(it.id)}" data-queue="queue">复习这题 <span class="arrow">→</span></button>
        </div>`;
      })
      .join("");

    return `<div class="view queue-wrap">
      <div class="page-head">
        <p class="eyebrow">Review Queue</p>
        <h1>待复习</h1>
        <p>这些是选择题答错、或主观题自评“没记住／有点模糊”的题目。先集中攻克它们，再回到目录系统复习。</p>
      </div>
      <div class="queue-toolbar">
        <span class="queue-summary">共 ${q.length} 题待复习</span>
        <button type="button" class="btn btn-primary" data-action="start-queue">开始复习待复习（${q.length} 题） <span class="arrow">→</span></button>
      </div>
      <div class="queue-list">${list}</div>
    </div>`;
  }

  /* ---------------- render: browse ---------------- */
  function searchTextOf(item) {
    return [
      item.title,
      item.prompt,
      item.period,
      item.type,
      item.typeKey,
      item.topic,
      item.source.kind,
      item.source.work,
      item.source.note,
      (item.source.refs || []).map((r) => r.label).join(" "),
      (item.keyPoints || []).join(" "),
      item.answer || "",
      (item.options || []).join(" "),
      item.explanation || ""
    ]
      .join(" ")
      .toLowerCase();
  }

  function browseContentHtml(it) {
    if (it.mode === "choice") {
      const opts = it.options
        .map((o, i) => {
          const correct = i === it.answerKey;
          return `<li class="${correct ? "is-correct" : ""}">
            <span class="browse-opt-key">${LETTERS[i]}</span>
            <span class="browse-opt-text">${esc(o)}</span>
            ${correct ? '<em class="right-mark">正确答案</em>' : ""}
          </li>`;
        })
        .join("");
      return `<p class="browse-prompt">${esc(it.prompt)}</p>
        <ol class="browse-options">${opts}</ol>
        <div class="browse-explain">
          <p class="eyebrow-sm">解析</p>
          <div class="answer-body">${paragraphs(it.explanation)}</div>
        </div>
        ${sourceHtml(it)}`;
    }
    return `<p class="browse-prompt">${esc(it.prompt)}</p>
      ${keyPointsHtml(it, true)}
      <div class="answer-body">${paragraphs(it.answer)}</div>
      ${sourceHtml(it)}`;
  }

  function renderBrowse() {
    const periodChips = [{ key: "all", label: "全部阶段" }].concat(
      periodList.map((p) => ({ key: p.key, label: periodShort(p.key) }))
    );
    const typeChips = [{ key: "all", label: "全部题型" }].concat(
      typeMeta.map((t) => ({ key: t.key, label: t.short || t.name }))
    );
    const topics = periodList.filter((p) => state.periodFilter === "all" || p.key === state.periodFilter)
      .flatMap((p) => p.topics);
    const topic = topics.find((t) => t.name === state.topicFilter);
    const filtered = items.filter((it) => {
      const okPeriod = state.periodFilter === "all" || it.periodKey === state.periodFilter;
      const okType = state.typeFilter === "all" || it.typeKey === state.typeFilter;
      return okPeriod && okType && (!topic || it.topic === topic.name);
    });
    const chipCount = (key, kind) => {
      if (key === "all") return items.length;
      return items.filter((it) => (kind === "period" ? it.periodKey === key : it.typeKey === key)).length;
    };

    const listHtml = filtered
      .map((it) => {
        const st = statusOf(it.id);
        return `<details class="browse-item" data-id="${esc(it.id)}" data-search="${esc(searchTextOf(it))}">
          <summary>
            <span class="item-index">${pad2(it.order)}</span>
            <span class="item-main">
              <span class="item-title">${esc(it.title)}</span>
              <span class="item-meta">${esc(periodShort(it.periodKey))} ${typeTag(it)} ${topicTag(it)} ${statusPill(st)}</span>
            </span>
          </summary>
          <div class="browse-content">${browseContentHtml(it)}</div>
        </details>`;
      })
      .join("");

    const placeholder = uiText("browsePlaceholder", "搜索题目、关键词");
    return `<div class="view browse-wrap">
      <div class="page-head">
        <p class="eyebrow">Question Bank</p>
        <h1>题库总览</h1>
        <p>${esc(fillTokens(uiText("browseIntro", "共 {total} 道题。按阶段、专题和题型筛选，也可以搜索关键词。点开题目查看解析。")))}</p>
      </div>
      <div class="browse-tools">
        <div class="search-box">
          <span class="search-icon" aria-hidden="true"></span>
          <input type="search" id="browse-search" placeholder="${esc(placeholder)}" value="${esc(state.search)}" autocomplete="off" aria-label="搜索题库">
        </div>
        <div class="filter-rows">
          <div class="filter-row">
            <span class="filter-label">阶段</span>
            <div class="filter-chips">
              ${periodChips
                .map(
                  (c) =>
                    `<button type="button" class="chip ${state.periodFilter === c.key ? "is-active" : ""}" data-action="filter-period" data-period="${esc(c.key)}">${esc(c.label)}<span class="chip-count">${chipCount(c.key, "period")}</span></button>`
                )
                .join("")}
            </div>
          </div>
          <div class="filter-row">
            <label class="filter-label" for="browse-topic">专题</label>
            <select id="browse-topic">
              <option value="all">全部专题</option>
              ${topics.map((t) => `<option ${topic === t ? "selected" : ""} value="${esc(t.name)}">${esc(t.name)}</option>`).join("")}
            </select>
          </div>
          <div class="filter-row">
            <span class="filter-label">题型</span>
            <div class="filter-chips">
              ${typeChips
                .map(
                  (c) =>
                    `<button type="button" class="chip ${state.typeFilter === c.key ? "is-active" : ""}" data-action="filter-type" data-type="${esc(c.key)}">${esc(c.label)}<span class="chip-count">${chipCount(c.key, "type")}</span></button>`
                )
                .join("")}
            </div>
          </div>
        </div>
        <span class="section-note" id="browseVisibleCount" aria-live="polite"></span>
        <button type="button" class="btn btn-primary btn-small" id="practiceMatches" data-action="practice-matches">练习当前结果 →</button>
      </div>
      ${topic ? `<div class="topic-focus"><p>${esc(topic.focus)}</p></div>` : ""}
      <div class="browse-list" id="browse-list">${listHtml}</div>
    </div>`;
  }

  function filterBrowseDom() {
    const list = document.getElementById("browse-list");
    if (!list) return;
    const q = state.search.trim().toLowerCase();
    let visible = 0;
    list.querySelectorAll(".browse-item").forEach((el) => {
      const hit = !q || (el.dataset.search || "").includes(q);
      el.hidden = !hit;
      if (hit) visible += 1;
    });
    const count = document.getElementById("browseVisibleCount");
    if (count) count.textContent = `显示 ${visible} / ${items.length} 题 · 点开看答案`;
    document.getElementById("practiceMatches").disabled = visible === 0;
    const empty = list.querySelector(".browse-empty-live");
    if (visible === 0 && !empty) {
      const div = document.createElement("div");
      div.className = "empty browse-empty-live";
      div.innerHTML = '<div class="empty-mark">空</div><h3>没有匹配的题目</h3><p>换一个关键词，或把阶段、专题或题型切换到“全部”试试。</p>';
      list.appendChild(div);
    } else if (visible > 0 && empty) {
      empty.remove();
    }
  }

  /* ---------------- render: about ---------------- */
  function renderAbout() {
    const s = stats();
    const about = CFG.about || {};
    const sources = (BANK.meta && BANK.meta.sources) || [];

    const steps = (about.howTo || [])
      .map((st) => `<div class="about-step"><strong>${esc(st.strong)}</strong><span>${esc(st.text)}</span></div>`)
      .join("");

    const typeCounts = typeMeta
      .map((t) => {
        const n = items.filter((it) => it.typeKey === t.key).length;
        return `<li>${esc(t.name)}：<strong>${n}</strong> 题</li>`;
      })
      .join("");

    const periodCounts = periodList
      .map((p) => {
        const list = items.filter((it) => it.periodKey === p.key);
        const breakdown = typeMeta
          .map((t) => {
            const n = list.filter((it) => it.typeKey === t.key).length;
            return n ? `${t.short || t.name} ${n}` : "";
          })
          .filter(Boolean)
          .join("、");
        return `<li>${esc(p.name)}：<strong>${list.length}</strong> 题（${breakdown}）</li>`;
      })
      .join("");

    const sourceRows = sources
      .map(
        (src) => `<tr>
          <td><a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(src.title)}</a></td>
          <td>${esc(src.usedFor || "")}</td>
        </tr>`
      )
      .join("");

    const mappingRows = periodList.map((p) => p.topics.map((t) =>
      `<tr><td>${esc(periodShort(p.key))}</td><td>${esc(t.name)}</td><td>${esc(t.focus)}</td></tr>`
    ).join("")).join("");

    const tips = (about.tips || []).map((t) => `<li>${esc(t)}</li>`).join("");
    const sourcesBlock = sources.length
      ? `<section class="about-card about-wide">
          <h2>${esc(about.sourcesTitle || "延伸阅读")}</h2>
          <p>${esc(about.sourcesIntro || "")}</p>
          <div class="table-scroll">
            <table class="about-table sources-table">
              <thead><tr><th>${esc(uiText("sourcesWorkColumn", "文献或作品"))}</th><th>${esc(uiText("sourcesNoteColumn", "阅读要点"))}</th></tr></thead>
              <tbody>${sourceRows}</tbody>
            </table>
          </div>
          <div class="notice">${about.sourcesNote || ""}</div>
        </section>`
      : "";

    return `<div class="view about-wrap">
      <div class="page-head">
        <p class="eyebrow">${esc(about.eyebrow || "About & Sources")}</p>
        <h1>${esc(about.title || "使用说明与题库来源")}</h1>
        <p>${esc(about.intro || "")}</p>
      </div>

      <div class="about-grid">
        <section class="about-card">
          <h2>怎么用</h2>
          <div class="about-steps is-four">${steps}</div>
          <p style="margin-top:14px">${esc(about.progressNote || "")}</p>
        </section>

        <section class="about-card">
          <h2>题库范围</h2>
          <p>${fillTokens(about.scopeIntro || "")}</p>
          <ul>${typeCounts}</ul>
          <p style="margin-top:10px">${esc(about.scopeGuide || "按阶段分布：")}</p>
          <ul>${periodCounts}</ul>
        </section>

        <section class="about-card about-wide">
          <h2>专题导读</h2>
          <div class="table-scroll">
            <table class="about-table">
              <thead><tr><th>阶段</th><th>专题</th><th>阅读线索</th></tr></thead>
              <tbody>${mappingRows || '<tr><td colspan="3">暂无</td></tr>'}</tbody>
            </table>
          </div>
        </section>
        ${sourcesBlock}

        <section class="about-card">
          <h2>使用声明</h2>
          <p>${about.disclaimer || ""}</p>
          <p style="margin-top:10px">当前进度：已掌握 ${s.mastered} / ${s.total}，待复习 ${s.queue}。 <button type="button" class="btn btn-small" data-action="reset-progress" style="margin-left:6px">清空本科目进度</button></p>
        </section>

        <section class="about-card">
          <h2>记忆建议</h2>
          <ul>${tips}</ul>
        </section>

        <section class="about-card about-wide">
          <h2>键盘快捷键</h2>
          <div class="shortcut-grid">
            <div><span class="kbd">1</span>–<span class="kbd">4</span> / <span class="kbd">A</span>–<span class="kbd">D</span><small>选择题选答案</small></div>
            <div><span class="kbd">空格</span> / <span class="kbd">Enter</span><small>主观题展开答案</small></div>
            <div><span class="kbd">1</span> <span class="kbd">2</span> <span class="kbd">3</span><small>主观题三档自评</small></div>
            <div><span class="kbd">←</span> <span class="kbd">→</span><small>上一题 / 下一题</small></div>
          </div>
        </section>
      </div>
    </div>`;
  }

  /* ---------------- render dispatcher ---------------- */
  function render() {
    let html;
    switch (state.view) {
      case "review":
        html = renderReview();
        break;
      case "done":
        html = renderDone();
        break;
      case "queue":
        html = renderQueue();
        break;
      case "browse":
        html = renderBrowse();
        break;
      case "about":
        html = renderAbout();
        break;
      case "mock":
        html = renderMock();
        break;
      case "paper":
        html = renderPaper();
        break;
      default:
        html = renderHome();
    }
    app.innerHTML = html;
    if (state.view === "browse") filterBrowseDom();
    updateNav();
  }

  /* ---------------- events ---------------- */
  document.addEventListener("click", (e) => {
    const subjEl = e.target.closest(".subject-btn[data-subject]");
    if (subjEl) {
      const key = subjEl.dataset.subject;
      if (key && key !== activeKey) {
        activateSubject(key, { updateHash: true });
        scrollTop(true);
      }
      return;
    }
    const navEl = e.target.closest("[data-nav]");
    if (navEl) {
      navigate(navEl.dataset.nav);
      return;
    }
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;

    if (action === "open-item") {
      openItem(el.dataset.id, el.dataset.queue || "all", el.dataset.period);
    } else if (action === "start-all") {
      startAll();
    } else if (action === "random") {
      startRandom();
    } else if (action === "start-queue") {
      startQueue();
    } else if (action === "start-type") {
      startType(el.dataset.type);
    } else if (action === "start-slice") {
      startSlice(el.dataset.period || "", el.dataset.type || "all");
    } else if (action === "start-topic") {
      const topic = el.dataset.topic;
      const ids = items.filter((it) => it.topic === topic).map((it) => it.id);
      startPlaylist(ids, topic, state.view);
    } else if (action === "practice-matches") {
      const ids = Array.from(document.querySelectorAll(".browse-item:not([hidden])"), (row) => row.dataset.id);
      startPlaylist(ids, state.topicFilter === "all" ? "题库筛选" : state.topicFilter, "browse");
    } else if (action === "browse-period") {
      resetBrowseFilters();
      state.periodFilter = el.dataset.period || "all";
      navigate("browse");
    } else if (action === "browse-type") {
      resetBrowseFilters();
      state.typeFilter = el.dataset.type || "all";
      navigate("browse");
    } else if (action === "preview-paper") {
      openPaper(el.dataset.paper);
    } else if (action === "start-paper") {
      startPaper(el.dataset.paper, el.dataset.essay || null);
    } else if (action === "restart-round") {
      restartRound();
    } else if (action === "reveal") {
      reveal();
    } else if (action === "choose") {
      choose(Number(el.dataset.option));
    } else if (action === "choice-next") {
      afterChoice();
    } else if (action === "rate") {
      rate(el.dataset.status);
    } else if (action === "prev") {
      goPrev();
    } else if (action === "next") {
      goNext();
    } else if (action === "back") {
      navigate(state.origin || "home");
    } else if (action === "filter-period") {
      state.periodFilter = el.dataset.period || "all";
      state.topicFilter = "all";
      render();
    } else if (action === "filter-type") {
      state.typeFilter = el.dataset.type || "all";
      render();
    } else if (action === "reset-progress") {
      resetProgress();
    }
  });

  document.addEventListener("change", (e) => {
    if (e.target.id === "browse-topic") {
      state.topicFilter = e.target.value;
      render();
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target && e.target.id === "browse-search") {
      state.search = e.target.value;
      filterBrowseDom();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (state.view !== "review") return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const item = itemMap.get(state.playlist[state.index]);
    if (!item) return;

    if (item.mode === "choice") {
      if (state.selected === null) {
        let idx = -1;
        if (["1", "2", "3", "4"].includes(e.key)) idx = Number(e.key) - 1;
        else if (/^[a-dA-D]$/.test(e.key)) idx = e.key.toLowerCase().charCodeAt(0) - 97;
        if (idx >= 0) {
          e.preventDefault();
          choose(idx);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          goPrev();
        }
      } else if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
        e.preventDefault();
        afterChoice();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      }
      return;
    }

    if ((e.key === " " || e.key === "Enter") && !state.revealed) {
      e.preventDefault();
      reveal();
    } else if (state.revealed && ["1", "2", "3"].includes(e.key)) {
      e.preventDefault();
      rate(e.key === "1" ? "weak" : e.key === "2" ? "fuzzy" : "mastered");
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    }
  });

  /* ---------------- boot ---------------- */
  function initialSubject() {
    const hash = String(location.hash || "").replace(/^#\/?/, "").split("/")[0];
    if (registryMap.has(hash)) return hash;
    try {
      const saved = localStorage.getItem(ACTIVE_SUBJECT_KEY);
      if (saved && registryMap.has(saved)) return saved;
    } catch (e) {
      /* 忽略 */
    }
    return SITE.defaultSubject && registryMap.has(SITE.defaultSubject) ? SITE.defaultSubject : REGISTRY[0].key;
  }

  function showLoadError(detail) {
    if (!app) return;
    app.innerHTML =
      '<div class="empty" style="margin-top:60px"><h3>题库没有加载成功</h3><p>' +
      esc(detail || "请检查 modules/manifest.js 中登记的模块路径，以及模块脚本是否与 index.html 放在同一目录结构下。") +
      "</p></div>";
  }

  function loadScript(src) {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = () => resolve(true);
      script.onerror = () => {
        console.error("模块加载失败：" + src);
        resolve(false);
      };
      document.head.appendChild(script);
    });
  }

  function collectRegistry() {
    const seen = new Set();
    const list = [];
    (Array.isArray(window.ZHANGJU_MODULES) ? window.ZHANGJU_MODULES : []).forEach((entry) => {
      if (!entry || !entry.config || !entry.bank) return;
      const key = String(entry.config.key || "").trim();
      if (!/^[a-z0-9][a-z0-9-]*$/.test(key) || seen.has(key) || !Array.isArray(entry.bank.items)) {
        console.error("忽略无效或重复的模块：", entry && entry.config && entry.config.key);
        return;
      }
      seen.add(key);
      list.push({ key, bank: entry.bank, config: entry.config });
    });
    return list;
  }

  async function boot() {
    if (!app) return;
    const paths = Array.isArray(window.ZHANGJU_MODULE_PATHS) ? window.ZHANGJU_MODULE_PATHS.slice() : [];
    if (!paths.length) {
      showLoadError("还没有登记课程模块。请在 modules/manifest.js 的路径数组中登记至少一个模块脚本。");
      return;
    }
    let failed = 0;
    for (const path of paths) {
      if (!(await loadScript(path))) failed += 1;
    }
    REGISTRY = collectRegistry();
    registryMap = new Map(REGISTRY.map((reg) => [reg.key, reg]));
    if (!REGISTRY.length) {
      showLoadError("没有读到可用的课程模块。请检查 modules/manifest.js 中登记的模块路径和模块脚本格式。");
      return;
    }
    if (failed) console.warn("有 " + failed + " 个模块脚本未能加载，已跳过。");
    renderSubjectSwitch();
    window.addEventListener("hashchange", () => {
      const key = String(location.hash || "").replace(/^#\/?/, "").split("/")[0];
      if (registryMap.has(key) && key !== activeKey) {
        activateSubject(key, { updateHash: false });
        scrollTop(true);
      }
    });
    activateSubject(initialSubject(), { updateHash: false });
  }

  boot();
})();
