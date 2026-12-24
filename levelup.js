const STORAGE_KEY = "vocab_it_tracker_v1";
const APP_ID = "vocab-it-tracker";
const SCHEMA_VERSION = 1;

const LEVEL_META = [
  { level: 1, title: "Level 1", subtitle: "Daily Basic", cardCls: "card-pink" },
  { level: 2, title: "Level 2", subtitle: "Campus & Digital", cardCls: "card-sky" },
  { level: 3, title: "Level 3", subtitle: "Tech & IT Core", cardCls: "card-yellow" },
  { level: 4, title: "Level 4", subtitle: "Docs & Error", cardCls: "card-lavender" },
];

const CATEGORY_LABELS = {
  verb: "⚡ Verb",
  makanan: "🍞 Makanan",
  minuman: "🥤 Minuman",
  benda: "🎒 Benda",
  harian: "🌤️ Harian",
  kampus: "🎓 Kampus",
  digital: "💻 Digital",
  "ui-ux": "🎨 UI / UX",
  "it-core": "⚙️ IT Core",
  database: "🗄️ Database",
  programming: "🧩 Programming",
  git: "🌿 Git",
  networking: "🌐 Networking",
  "api-web": "🔌 API & Web",
  security: "🔐 Security",
  "docs-error": "📄 Docs & Error",
  oop: "🧱 OOP",
  "data-structure": "🌳 Struktur Data",
  rpl: "📐 RPL & Agile",
  terminal: "🖥️ Terminal & Cloud",
  "data-ai": "📊 Data & AI",
};

function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function createDefaultState() {
  const now = new Date().toISOString();
  return {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    meta: { createdAt: now, updatedAt: now, lastBackupAt: null, backupCount: 0, hasCountedUser: false },
    settings: { nickname: "", theme: "light", dailyTarget: 5, streakDays: 0, lastCheckinDate: null },
    customVocab: [],
    progress: {},
    dailyLogs: {},
    quizHistory: [],
    carryOverIds: [],
    todayQueue: { date: null, ids: [] },
    completedDays: [],
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const base = createDefaultState();
    return {
      ...base,
      ...parsed,
      meta: { ...base.meta, ...(parsed.meta || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      progress: parsed.progress && typeof parsed.progress === "object" ? parsed.progress : {},
      dailyLogs: parsed.dailyLogs && typeof parsed.dailyLogs === "object" ? parsed.dailyLogs : {},
      carryOverIds: Array.isArray(parsed.carryOverIds) ? parsed.carryOverIds : [],
      completedDays: Array.isArray(parsed.completedDays) ? parsed.completedDays : [],
    };
  } catch {
    return createDefaultState();
  }
}

function saveState(state) {
  state.meta.updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function applyTheme(theme) {
  const resolved = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", resolved);
  const btn = document.getElementById("btn-theme");
  if (btn) btn.textContent = resolved === "dark" ? "☀️" : "🌙";
}

function markWordStatus(id, status) {
  const state = loadState();
  const today = getLocalDateString();
  const prev = state.progress[id] || {
    status: "baru",
    learnedDate: today,
    correctCount: 0,
    wrongCount: 0,
    lastReviewedAt: null,
  };

  if (status === "paten") {
    state.progress[id] = {
      ...prev,
      status: "paten",
      learnedDate: prev.learnedDate || today,
      lastReviewedAt: today,
    };
    state.carryOverIds = state.carryOverIds.filter((x) => x !== id);
    const logSet = new Set(state.dailyLogs[today] || []);
    logSet.add(id);
    state.dailyLogs[today] = [...logSet];
  } else {
    state.progress[id] = {
      ...prev,
      status: "ragu",
      learnedDate: prev.learnedDate || today,
      lastReviewedAt: today,
    };
    if (!state.carryOverIds.includes(id)) {
      state.carryOverIds.push(id);
    }
    if (Array.isArray(state.dailyLogs[today])) {
      state.dailyLogs[today] = state.dailyLogs[today].filter((x) => x !== id);
    }
  }

  saveState(state);
  return state;
}

const filters = {
  level: "all",
  week: "all",
  category: "all",
  status: "all",
  search: "",
};
let revealAllMeanings = false;
const revealedIds = new Set();

const uniqueCategories = [...new Set(VOCAB_BANK.map((v) => v.category))];

function getWordStatus(state, id) {
  return state.progress[id]?.status || "baru";
}

function getFilteredVocab(state) {
  const q = filters.search.trim().toLowerCase();
  return VOCAB_BANK.filter((item) => {
    if (filters.level !== "all" && item.level !== Number(filters.level)) return false;
    if (filters.week !== "all" && (item.week || 1) !== Number(filters.week)) return false;
    if (filters.category !== "all" && item.category !== filters.category) return false;

    const status = getWordStatus(state, item.id);
    if (filters.status !== "all" && status !== filters.status) return false;

    if (q) {
      const hay = `${item.word} ${item.meaning} ${item.category} ${item.example}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderSummaryAndRoadmap(state) {
  const total = VOCAB_BANK.length;
  const masteredAll = VOCAB_BANK.filter((v) => getWordStatus(state, v.id) === "paten").length;
  const pctAll = total ? Math.round((masteredAll / total) * 100) : 0;

  document.getElementById("total-mastered-text").textContent = `${masteredAll} / ${total}`;
  document.getElementById("total-progress-fill").style.width = `${pctAll}%`;

  const roadmap = document.getElementById("level-roadmap");
  roadmap.innerHTML = "";

  LEVEL_META.forEach((meta) => {
    const items = VOCAB_BANK.filter((v) => v.level === meta.level);
    const done = items.filter((v) => getWordStatus(state, v.id) === "paten").length;
    const pct = items.length ? Math.round((done / items.length) * 100) : 0;
    const isActive = filters.level === String(meta.level);

    const card = document.createElement("button");
    card.type = "button";
    card.className = `roadmap-card ${meta.cardCls} ${isActive ? "is-selected" : ""}`;
    card.innerHTML = `
      <span class="card-badge">${meta.title}</span>
      <strong>${meta.subtitle}</strong>
      <small>${done} / ${items.length} hafal (${pct}%)</small>
      <div class="roadmap-track"><div class="roadmap-fill" style="width:${pct}%"></div></div>
    `;
    card.addEventListener("click", () => {
      filters.level = isActive ? "all" : String(meta.level);
      renderAll(true);
    });
    roadmap.appendChild(card);
  });
}

function renderFilterChips(state) {
  const weekWrap = document.getElementById("week-chips");
  weekWrap.innerHTML = "";
  const weekNumbers = [...new Set(VOCAB_BANK.map((v) => v.week || 1))].sort((a, b) => a - b);
  const weekOptions = [
    { val: "all", label: "Semua" },
    ...weekNumbers.map((w) => ({ val: String(w), label: `Minggu ${w}` })),
  ];

  weekOptions.forEach((opt) => {
    let suffix = "";
    if (opt.val !== "all") {
      const items = VOCAB_BANK.filter((v) => (v.week || 1) === Number(opt.val));
      const done = items.filter((v) => getWordStatus(state, v.id) === "paten").length;
      suffix = ` (${done}/${items.length})`;
    }
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `filter-chip ${filters.week === opt.val ? "active" : ""}`;
    btn.textContent = opt.label + suffix;
    btn.addEventListener("click", () => {
      filters.week = opt.val;
      renderAll(true);
    });
    weekWrap.appendChild(btn);
  });

  const catWrap = document.getElementById("category-chips");
  catWrap.innerHTML = "";

  const allCatBtn = document.createElement("button");
  allCatBtn.type = "button";
  allCatBtn.className = `filter-chip ${filters.category === "all" ? "active" : ""}`;
  allCatBtn.textContent = "Semua Kategori";
  allCatBtn.addEventListener("click", () => {
    filters.category = "all";
    renderAll(true);
  });
  catWrap.appendChild(allCatBtn);

  uniqueCategories.forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `filter-chip ${filters.category === cat ? "active" : ""}`;
    btn.textContent = CATEGORY_LABELS[cat] || cat;
    btn.addEventListener("click", () => {
      filters.category = filters.category === cat ? "all" : cat;
      renderAll(true);
    });
    catWrap.appendChild(btn);
  });
}

function updateCardState(card, item, status, meaningWrap, mHint, btnKnow, btnLater) {
  card.classList.remove("is-paten", "is-ragu", "stagger-in");
  if (status === "paten") card.classList.add("is-paten");
  if (status === "ragu") card.classList.add("is-ragu");

  const isRevealed = revealAllMeanings || revealedIds.has(item.id) || status === "paten";
  meaningWrap.classList.toggle("blurred", !isRevealed);
  mHint.textContent = isRevealed ? "Arti & contoh:" : "Tap untuk intip arti";

  btnKnow.classList.toggle("checked-know", status === "paten");
  btnKnow.textContent = status === "paten" ? "✓ Hafal" : "Ceklis Hafal";
  btnLater.classList.toggle("checked-later", status === "ragu");
}

function renderVocabGrid(state, animate = true) {
  const grid = document.getElementById("explore-grid");
  const list = getFilteredVocab(state);
  grid.innerHTML = "";

  document.getElementById("result-count-text").textContent = `Menampilkan ${list.length} dari ${VOCAB_BANK.length} kosakata`;

  if (list.length === 0) {
    const empty = document.createElement("div");
    empty.className = "summary-card empty-explore";
    const h = document.createElement("h2");
    h.textContent = "Kosakata tidak ditemukan";
    const p = document.createElement("p");
    p.textContent = "Coba ubah kata kunci pencarian atau klik Reset Filter.";
    empty.append(h, p);
    grid.appendChild(empty);
    return;
  }

  list.forEach((item, idx) => {
    const status = getWordStatus(state, item.id);
    const isRevealed = revealAllMeanings || revealedIds.has(item.id) || status === "paten";

    const card = document.createElement("article");
    card.className = `vocab-card ${animate ? "stagger-in" : ""} ${status === "paten" ? "is-paten" : ""} ${status === "ragu" ? "is-ragu" : ""}`;
    card.style.setProperty("--i", Math.min(idx, 16));

    const meta = document.createElement("div");
    meta.className = "vocab-meta";
    [
      { text: `M${item.week || 1}•H${item.day}`, cls: "mini-tag" },
      { text: `Lv.${item.level}`, cls: "mini-tag" },
      { text: item.category, cls: "mini-tag" },
    ].forEach((t) => {
      const span = document.createElement("span");
      span.className = t.cls;
      span.textContent = t.text;
      meta.appendChild(span);
    });

    if (item.isBonus) {
      const b = document.createElement("span");
      b.className = "mini-tag tag-bonus";
      b.textContent = "BONUS";
      meta.appendChild(b);
    }

    const wordEl = document.createElement("h3");
    wordEl.className = "vocab-word";
    wordEl.textContent = item.word;

    const meaningWrap = document.createElement("div");
    meaningWrap.className = `vocab-meaning-wrap ${isRevealed ? "" : "blurred"}`;
    const mHint = document.createElement("span");
    mHint.className = "meaning-hint";
    mHint.textContent = isRevealed ? "Arti & contoh:" : "Tap untuk intip arti";

    const mText = document.createElement("div");
    mText.className = "meaning-text";
    const strong = document.createElement("strong");
    strong.textContent = item.meaning;
    const small = document.createElement("small");
    small.textContent = `"${item.example}"`;
    mText.append(strong, small);
    meaningWrap.append(mHint, mText);

    meaningWrap.addEventListener("click", () => {
      if (revealedIds.has(item.id)) revealedIds.delete(item.id);
      else revealedIds.add(item.id);
      meaningWrap.classList.toggle("blurred");
      mHint.textContent = meaningWrap.classList.contains("blurred")
        ? "Tap untuk intip arti"
        : "Arti & contoh:";
    });

    const actions = document.createElement("div");
    actions.className = "vocab-card-actions";

    const btnKnow = document.createElement("button");
    btnKnow.type = "button";
    btnKnow.className = `chip-action ${status === "paten" ? "checked-know" : ""}`;
    btnKnow.textContent = status === "paten" ? "✓ Hafal" : "Ceklis Hafal";
    btnKnow.addEventListener("click", () => {
      const updated = markWordStatus(item.id, "paten");
      renderSummaryAndRoadmap(updated);
      renderFilterChips(updated);
      if (filters.status !== "all") {
        renderVocabGrid(updated, false);
      } else {
        updateCardState(card, item, "paten", meaningWrap, mHint, btnKnow, btnLater);
      }
    });

    const btnLater = document.createElement("button");
    btnLater.type = "button";
    btnLater.className = `chip-action ${status === "ragu" ? "checked-later" : ""}`;
    btnLater.textContent = "↻ Ulang";
    btnLater.addEventListener("click", () => {
      const updated = markWordStatus(item.id, "ragu");
      renderSummaryAndRoadmap(updated);
      renderFilterChips(updated);
      if (filters.status !== "all") {
        renderVocabGrid(updated, false);
      } else {
        updateCardState(card, item, "ragu", meaningWrap, mHint, btnKnow, btnLater);
      }
    });

    actions.append(btnKnow, btnLater);
    card.append(meta, wordEl, meaningWrap, actions);
    grid.appendChild(card);
  });
}

function renderAll(animate = true) {
  const state = loadState();
  applyTheme(state.settings.theme);
  renderSummaryAndRoadmap(state);
  renderFilterChips(state);
  renderVocabGrid(state, animate);
}

document.getElementById("btn-theme").addEventListener("click", () => {
  const state = loadState();
  state.settings.theme = state.settings.theme === "dark" ? "light" : "dark";
  saveState(state);
  applyTheme(state.settings.theme);
});

document.getElementById("search-input").addEventListener("input", (e) => {
  filters.search = e.target.value;
  renderVocabGrid(loadState(), false);
});

document.getElementById("status-filter").addEventListener("change", (e) => {
  filters.status = e.target.value;
  renderVocabGrid(loadState(), false);
});

document.getElementById("btn-toggle-all-meaning").addEventListener("click", (e) => {
  revealAllMeanings = !revealAllMeanings;
  e.target.textContent = revealAllMeanings ? "🙈 Tutup Semua Arti" : "👀 Buka Semua Arti";
  renderVocabGrid(loadState(), false);
});

document.getElementById("btn-reset-filter").addEventListener("click", () => {
  filters.level = "all";
  filters.week = "all";
  filters.category = "all";
  filters.status = "all";
  filters.search = "";
  document.getElementById("search-input").value = "";
  document.getElementById("status-filter").value = "all";
  renderAll(true);
});

renderAll(true);