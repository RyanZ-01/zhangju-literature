/* ============ 章句 · 外国文学复习站 v2 ============ */
(function () {
  "use strict";

  const BANK = window.FOREIGN_LIT_BANK;
  const app = document.getElementById("app");
  if (!BANK || !Array.isArray(BANK.items) || !app) {
    if (app) {
      app.innerHTML =
        '<div class="empty" style="margin-top:60px"><h3>题库没有加载成功</h3><p>请确认 data/foreign-literature.js 与 index.html 放在同一目录结构下。</p></div>';
    }
    return;
  }

  const STORAGE_KEY = "zhangju-foreign-literature-v2";
  const LEGACY_KEY = "zhangju-foreign-literature-v1";
  const VALID_STATUS = ["weak", "fuzzy", "mastered"];
  const LETTERS = ["A", "B", "C", "D"];

  const periodList = BANK.periods || [];
  const periodKeys = periodList.map((p) => p.key);
  const periodIndex = new Map(periodKeys.map((k, i) => [k, i]));
  const periodMap = new Map(periodList.map((p) => [p.key, p]));
  const typeMeta = Array.isArray(BANK.types) && BANK.types.length
    ? BANK.types
    : [
        { key: "knowledge", name: "文学常识选择题", short: "常识选择", mode: "choice", desc: "" },
        { key: "termChoice", name: "名词解释选择题", short: "名词选择", mode: "choice", desc: "" },
        { key: "term", name: "名词解释", short: "名词解释", mode: "open", desc: "" },
        { key: "short", name: "简答题", short: "简答", mode: "open", desc: "" },
        { key: "essay", name: "论述题", short: "论述", mode: "open", desc: "" }
      ];
  const typeMap = new Map(typeMeta.map((t) => [t.key, t]));
  const typeRank = new Map(typeMeta.map((t, i) => [t.key, i]));

  const items = BANK.items.slice().sort((a, b) => {
    const pa = periodIndex.has(a.periodKey) ? periodIndex.get(a.periodKey) : 99;
    const pb = periodIndex.has(b.periodKey) ? periodIndex.get(b.periodKey) : 99;
    const ta = typeRank.has(a.typeKey) ? typeRank.get(a.typeKey) : 99;
    const tb = typeRank.has(b.typeKey) ? typeRank.get(b.typeKey) : 99;
    return (pa - pb) || (ta - tb) || ((a.order || 0) - (b.order || 0));
  });
  const itemMap = new Map(items.map((it) => [it.id, it]));
  const PERIOD_NUM = { ancient: "壹", medieval: "贰", renaissance: "叁", classicism: "肆" };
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
    typeFilter: "all",
    search: ""
  };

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
    } catch (e) {
      /* 本地存储不可用时仍可正常刷题 */
    }
    return { status: {}, updatedAt: {} };
  }

  let store = loadStore();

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

  function coverageCounts() {
    const c = { ppt: 0, web: 0, textbook: 0 };
    items.forEach((it) => {
      const k = (it.source && it.source.coverage) || "ppt";
      c[k] = (c[k] || 0) + 1;
    });
    return c;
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
    return p ? p.name.replace(/^[一二三四]、/, "") : key;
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

  function coverageTag(item) {
    const c = item.source && item.source.coverage;
    if (c === "textbook") return '<span class="tag tag-book">教材补充</span>';
    if (c === "web") return '<span class="tag tag-web">网络补充</span>';
    return '<span class="tag tag-period">PPT 已覆盖</span>';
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
    let line = `<strong>依据：</strong>${esc(s.ppt || "课程 PPT")}`;
    if (Array.isArray(s.slides) && s.slides.length) {
      line += ` · ${s.slides.map((n) => "P" + n).join("、")}`;
    }
    let note = "";
    if (s.note) {
      let cls = "";
      if (s.coverage === "textbook") cls = " is-warn";
      else if (s.coverage === "web") cls = " is-web";
      note = `<div class="source-note${cls}">${esc(s.note)}</div>`;
    }
    let refs = "";
    if (Array.isArray(s.refs) && s.refs.length) {
      refs = `<div class="source-refs"><span>参考来源：</span>${s.refs
        .map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.label)}</a>`)
        .join('<i aria-hidden="true">·</i>')}</div>`;
    }
    return `<div class="source-box">${line}${note}${refs}</div>`;
  }

  function keyPointsHtml(item, small) {
    const list = (item.keyPoints || []).map((k) => `<li>${esc(k)}</li>`).join("");
    return `<div class="keypoints">
      <p class="eyebrow-sm">${small ? "记忆要点" : "先抓住这些关键词"}</p>
      <ul class="keypoints-list">${list}</ul>
    </div>`;
  }

  function navActive(view) {
    if (view === "review" || view === "done") return "home";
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
    if (!window.confirm("确定清空本浏览器里的全部复习进度吗？此操作不可撤销。")) return;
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
              <span class="period-num">${PERIOD_NUM[p.key] || ""}</span>
              <h3 class="period-name" id="period-${esc(p.key)}">${esc(periodName(p.key))}</h3>
            </div>
            <div class="period-progress">
              <span>已掌握 ${s.mastered} / ${s.total}</span>
              <div class="mini-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
            </div>
          </div>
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

  function renderHome() {
    const s = stats();
    const next = firstUnmastered();
    const allMastered = s.mastered === s.total;
    const cov = coverageCounts();
    const covNote = `PPT 依据 ${cov.ppt || 0} 题 · 网络补充 ${cov.web || 0} 题 · 教材补充 ${cov.textbook || 0} 题`;

    return `<div class="view">
      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow">Foreign Literature · 期末复习</p>
          <h1>把重点，<br><em>读成自己的。</em></h1>
          <p class="hero-lead">四段文学史，五种题型，${s.total} 道题。选择题选完即判、自动归档；主观题先回忆再展开，用三档自评把“没记住”的题留下来反复练。</p>
          <div class="hero-actions">
            <button type="button" class="btn btn-primary" data-action="start-all">${allMastered ? "再复习一轮" : `从「${esc(next.title)}」开始`} <span class="arrow">→</span></button>
            <button type="button" class="btn btn-ghost" data-action="random">随机抽一题</button>
          </div>
        </div>
        <aside class="hero-card" aria-label="题库概览">
          <div class="hero-card-top">
            <span class="hero-stamp">学习<br>交流</span>
            <span class="hero-vertical">温故而知新</span>
          </div>
          <div class="hero-card-body">
            <div class="hero-number">${s.total}<span>道题</span></div>
            <p>${typeMeta.length} 种题型 · ${periodList.length} 个阶段</p>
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
          <h2>题型专项</h2>
          <p>按题型集中练：选择题适合快速过常识，主观题适合整段表达。进度保存在当前浏览器。</p>
        </div>
        <span class="section-note">共 ${s.total} 题 · ${typeMeta.length} 种题型</span>
      </div>
      <div class="type-grid">${renderTypeCards()}</div>

      <div class="section-head section-head-gap">
        <div>
          <h2>按文学史阶段</h2>
          <p>四段文学史，可练整段，也可只练其中某一种题型；点“看题目”可筛选查看答案。</p>
        </div>
        <span class="section-note">${covNote}</span>
      </div>
      <div class="periods">${renderPeriodCards()}</div>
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
    const backLabel = state.origin === "queue" ? "返回待复习" : state.origin === "browse" ? "返回题库" : "返回复习目录";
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
          ${coverageTag(item)}
          ${statusPill(st)}
        </div>
        <h1 class="review-title">${esc(item.title)}</h1>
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
    return `<div class="view">
      <div class="done-card">
        <div class="done-seal">毕</div>
        <h2>已到本轮最后一题</h2>
        <p>本轮共 ${state.playlist.length} 题。下面是队列的掌握情况；把“待复习”的题再刷一遍，比从头看书更有效。</p>
        <div class="done-stats">
          <div class="done-stat"><strong>${counts.mastered}</strong><span>已掌握</span></div>
          <div class="done-stat"><strong>${counts.fuzzy}</strong><span>有点模糊</span></div>
          <div class="done-stat"><strong>${counts.weak}</strong><span>待复习</span></div>
          <div class="done-stat"><strong>${counts.fresh}</strong><span>未开始</span></div>
        </div>
        <div class="done-actions">
          ${q > 0 ? `<button type="button" class="btn btn-primary" data-action="start-queue">继续复习待复习（${q} 题） <span class="arrow">→</span></button>` : ""}
          <button type="button" class="btn" data-action="start-all">再从头来一轮</button>
          <button type="button" class="btn btn-ghost" data-nav="home">返回目录</button>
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
      (item.keyPoints || []).join(" "),
      item.answer || "",
      (item.options || []).join(" "),
      item.explanation || ""
    ]
      .join(" ")
      .toLowerCase();
  }

  function matchesSearch(item, query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return true;
    return searchTextOf(item).includes(q);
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
    const filtered = items.filter((it) => {
      const okPeriod = state.periodFilter === "all" || it.periodKey === state.periodFilter;
      const okType = state.typeFilter === "all" || it.typeKey === state.typeFilter;
      return okPeriod && okType && matchesSearch(it, state.search);
    });
    const chipCount = (key, kind) => {
      if (key === "all") return kind === "period" ? items.length : items.length;
      return items.filter((it) => (kind === "period" ? it.periodKey === key : it.typeKey === key)).length;
    };

    const listHtml = filtered
      .map((it) => {
        const st = statusOf(it.id);
        const idx = items.findIndex((x) => x.id === it.id) + 1;
        return `<details class="browse-item" data-period="${esc(it.periodKey)}" data-type="${esc(it.typeKey)}" data-search="${esc(searchTextOf(it))}">
          <summary>
            <span class="item-index">${pad2(idx)}</span>
            <span class="item-main">
              <span class="item-title">${esc(it.title)}</span>
              <span class="item-meta">${esc(periodShort(it.periodKey))} ${typeTag(it)} ${coverageTag(it)} ${statusPill(st)}</span>
            </span>
          </summary>
          <div class="browse-content">${browseContentHtml(it)}</div>
        </details>`;
      })
      .join("");

    return `<div class="view browse-wrap">
      <div class="page-head">
        <p class="eyebrow">Question Bank</p>
        <h1>题库总览</h1>
        <p>共 ${items.length} 道题。可以按文学史阶段、题型筛选，也可以直接搜关键词；点开任意一题看选项、答案、解析与出处。</p>
      </div>
      <div class="browse-tools">
        <div class="search-box">
          <span class="search-icon" aria-hidden="true"></span>
          <input type="search" id="browse-search" placeholder="搜索题目、关键词，如：三一律、哈姆雷特、破晓歌" value="${esc(state.search)}" autocomplete="off" aria-label="搜索题库">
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
        <span class="section-note" id="browseVisibleCount">显示 ${filtered.length} / ${items.length} 题 · 点开看答案</span>
      </div>
      <div class="browse-list" id="browse-list">${
        filtered.length
          ? listHtml
          : `<div class="empty"><div class="empty-mark">空</div><h3>没有匹配的题目</h3><p>换一个关键词，或把阶段／题型切换到“全部”试试。</p></div>`
      }</div>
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
    const empty = list.querySelector(".browse-empty-live");
    if (visible === 0 && !empty) {
      const div = document.createElement("div");
      div.className = "empty browse-empty-live";
      div.innerHTML = '<div class="empty-mark">空</div><h3>没有匹配的题目</h3><p>换一个关键词，或把阶段／题型切换到“全部”试试。</p>';
      list.appendChild(div);
    } else if (visible > 0 && empty) {
      empty.remove();
    }
  }

  /* ---------------- render: about ---------------- */
  function renderAbout() {
    const s = stats();
    const cov = coverageCounts();
    const sources = (BANK.meta && BANK.meta.sources) || [];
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
          <td>${esc(src.accessed || "")}</td>
        </tr>`
      )
      .join("");

    return `<div class="view about-wrap">
      <div class="page-head">
        <p class="eyebrow">About &amp; Sources</p>
        <h1>使用说明与题库来源</h1>
        <p>这个复习站只做学习交流，不做商用。题目以课程 PPT 为主要依据，覆盖不到的部分用网络权威来源补充并逐题标注；答案不是老师给出的官方标准答案，请以课堂讲授和指定教材为准。</p>
      </div>

      <div class="about-grid">
        <section class="about-card">
          <h2>怎么用</h2>
          <div class="about-steps is-four">
            <div class="about-step"><strong>① 选题型</strong><span>按“常识选择、名词选择、名词解释、简答、论述”专项练，或按文学史阶段练。</span></div>
            <div class="about-step"><strong>② 选择题</strong><span>四选一，选完立刻判对错并给出解析；答对自动记为已掌握，答错自动进待复习。</span></div>
            <div class="about-step"><strong>③ 主观题</strong><span>先回忆并说出关键词，再展开答案对照要点。</span></div>
            <div class="about-step"><strong>④ 三档自评</strong><span>没记住／有点模糊进待复习，掌握了归档；待复习队列可集中重练。</span></div>
          </div>
          <p style="margin-top:14px">复习进度只保存在当前浏览器（localStorage），不上传服务器；换浏览器或清缓存会丢失进度。旧版（v1）的进度会自动迁移到新版。</p>
        </section>

        <section class="about-card">
          <h2>题库范围</h2>
          <p>当前共 <strong>${s.total}</strong> 道题、<strong>${typeMeta.length}</strong> 种题型、<strong>${periodList.length}</strong> 个文学史阶段：</p>
          <ul>${typeCounts}</ul>
          <p style="margin-top:10px">按阶段分布：</p>
          <ul>${periodCounts}</ul>
          <p style="margin-top:10px">按依据分布：<strong>${cov.ppt || 0}</strong> 题依据课程 PPT（逐题标注幻灯片页码）；<strong>${cov.web || 0}</strong> 题网络补充（中世纪 PPT 未讲的但丁专题，据 Poetry Foundation、斯坦福哲学百科等整理）；<strong>${cov.textbook || 0}</strong> 题教材补充（v1 的但丁《神曲》论述题）。</p>
        </section>

        <section class="about-card about-wide">
          <h2>网络来源与核对记录</h2>
          <p>以下来源均在 2026-12-24 访问并逐条核对；只用于补充课程 PPT 未覆盖或需交叉核对的知识点。</p>
          <div class="table-scroll">
            <table class="about-table sources-table">
              <thead><tr><th>来源</th><th>用于核对的内容</th><th>访问日期</th></tr></thead>
              <tbody>${sourceRows || '<tr><td colspan="3">暂无</td></tr>'}</tbody>
            </table>
          </div>
          <div class="notice">说明：但丁《神曲》不在现有《中世纪文学概览》PPT 中，v1 的论述题按通行教材整理；v2 新增的 7 道但丁选择题／名词解释选择题（<code>medieval-d01</code>—<code>d05</code>、<code>medieval-dt01</code>—<code>dt02</code>）以网络来源为依据，并标注“网络补充”。《伪君子》1664 年首演与 1669 年获准演出的相关年份，除 PPT 外另据 Standard Ebooks 导言核对。</div>
        </section>

        <section class="about-card about-wide">
          <h2>PPT 对应与出处</h2>
          <div class="table-scroll">
            <table class="about-table">
              <thead><tr><th>PPT</th><th>覆盖内容</th><th>备注</th></tr></thead>
              <tbody>
                <tr><td>第一讲 古希腊神话与史诗</td><td>希腊神话、特洛伊战争、荷马史诗、英雄人物与史诗定义</td><td>第72—265页</td></tr>
                <tr><td>第二讲 古希腊戏剧</td><td>酒神与戏剧起源、三大悲剧诗人、俄狄浦斯、美狄亚、阿里斯托芬、米南德</td><td>第3—109页</td></tr>
                <tr><td>古罗马文学</td><td>早期喜剧、黄金时代、维吉尔与《埃涅阿斯纪》、贺拉斯、奥维德、塞内加</td><td>第14—67页；维吉尔题单列在中世纪部分</td></tr>
                <tr><td>中世纪文学概览</td><td>教会文学、英雄史诗、骑士文学、城市文学、列那狐、市民戏剧</td><td>第50—187页</td></tr>
                <tr><td>文艺复兴人文主义（上）</td><td>彼特拉克、薄伽丘、乔叟、拉伯雷、流浪汉小说、塞万提斯</td><td>第2—233页</td></tr>
                <tr><td>文艺复兴人文主义（下）</td><td>莎士比亚十四行诗、喜剧、历史剧、四大悲剧</td><td>第23—262页</td></tr>
                <tr><td>17世纪古典主义</td><td>巴洛克文学、清教徒文学、古典主义特征、三一律、高乃依、拉辛、莫里哀</td><td>第26—130页</td></tr>
                <tr><td>但丁与《神曲》</td><td>—</td><td><strong>PPT未覆盖：论述题按教材补充，7 道选择题按网络来源补充</strong></td></tr>
              </tbody>
            </table>
          </div>
          <div class="notice">注意：《伪君子》PPT第119—125页部分内容为图片，无法提取文字，相关题目结合P117—118剧情与P126分析整理；《李尔王》PPT侧重情节梳理，主题部分结合人文主义框架归纳；“古典主义与人文主义关系”没有单列页，综合第37—41页等整理。</div>
        </section>

        <section class="about-card">
          <h2>使用声明</h2>
          <p>① 仅用于学习交流，不用于商业用途；② 题库与答案依据课程 PPT 整理，网络补充部分已列出出处，<strong>不是老师给出的官方标准答案</strong>，请以课堂讲授和指定教材为准；③ PPT 版权归任课教师与学校所有，本页只做要点归纳，不搬运原件；④ 若公开部署到互联网，建议只展示自编摘要与题目索引。</p>
          <p style="margin-top:10px">当前进度：已掌握 ${s.mastered} / ${s.total}，待复习 ${s.queue}。 <button type="button" class="btn btn-small" data-action="reset-progress" style="margin-left:6px">清空本地进度</button></p>
        </section>

        <section class="about-card">
          <h2>记忆建议</h2>
          <ul>
            <li>选择题错题不要只记正确选项，要能说出另外三项错在哪里；解析里通常已经写明。</li>
            <li>主观题先记“关键词链”，再展开成完整答案；不要一上来逐字背。</li>
            <li>名词解释控制在 4—6 句：定义、来源／背景、核心内容、意义／代表。</li>
            <li>简答题分点作答；论述题用“总—分—总”：先下判断，再分点举例，最后一句总结。</li>
            <li>当天进“待复习”的题，第二天先刷待复习，再开新题；考前只看待复习和记忆要点。</li>
          </ul>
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
      default:
        html = renderHome();
    }
    app.innerHTML = html;
    updateNav();
  }

  /* ---------------- events ---------------- */
  document.addEventListener("click", (e) => {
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
    } else if (action === "browse-period") {
      state.periodFilter = el.dataset.period || "all";
      state.typeFilter = "all";
      state.search = "";
      navigate("browse");
    } else if (action === "browse-type") {
      state.typeFilter = el.dataset.type || "all";
      state.periodFilter = "all";
      state.search = "";
      navigate("browse");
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
      render();
    } else if (action === "filter-type") {
      state.typeFilter = el.dataset.type || "all";
      render();
    } else if (action === "reset-progress") {
      resetProgress();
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
  render();
})();
