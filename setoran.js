const STORAGE_KEY = "vocab_it_tracker_v1";
const APP_ID = "vocab-it-tracker";
const SCHEMA_VERSION = 1;

const vocabMap = Object.fromEntries(VOCAB_BANK.map((v) => [v.id, v]));

// === UTIL TANGGAL LOKAL (WIB) ===
function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getYesterdayDateString() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateString(d);
}

// === STATE LOCALSTORAGE ===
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
      todayQueue: parsed.todayQueue && Array.isArray(parsed.todayQueue.ids)
        ? parsed.todayQueue
        : { date: null, ids: [] },
    };
  } catch {
    return createDefaultState();
  }
}

function saveState(state) {
  state.meta.updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// === TEMA LIGHT / DARK ===
function applyTheme(theme) {
  const resolved = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", resolved);
  const btn = document.getElementById("btn-theme");
  if (btn) btn.textContent = resolved === "dark" ? "☀️" : "🌙";
}

// === ANTREAN KATA HARIAN (PRIORITAS KATA "ULANG" + KATA BARU) ===
function isWordMastered(state, id) {
  return state.progress[id]?.status === "paten";
}

function buildEligiblePool(state, excludeIds = []) {
  const exclude = new Set(excludeIds);
  // Prioritas 1: kata yang belum hafal dari hari sebelumnya
  const carry = state.carryOverIds.filter((id) => vocabMap[id] && !isWordMastered(state, id) && !exclude.has(id));
  // Prioritas 2: kata baru berurutan (w1-01, w1-02, ...)
  const fresh = VOCAB_BANK
    .map((v) => v.id)
    .filter((id) => !isWordMastered(state, id) && !carry.includes(id) && !exclude.has(id));
  return [...carry, ...fresh];
}

function ensureTodayQueue(state) {
  const today = getLocalDateString();
  const target = [5, 6, 7].includes(Number(state.settings.dailyTarget))
    ? Number(state.settings.dailyTarget)
    : 5;
  state.settings.dailyTarget = target;

  // Buat antrean baru jika beda hari atau kosong
  if (state.todayQueue.date !== today || state.todayQueue.ids.length === 0) {
    const pool = buildEligiblePool(state);
    state.todayQueue = { date: today, ids: pool.slice(0, target) };
    saveState(state);
    return state;
  }

  // Sesuaikan bila user mengubah target di tengah hari
  const currentIds = state.todayQueue.ids.filter((id) => vocabMap[id]);
  if (currentIds.length < target) {
    const extra = buildEligiblePool(state, currentIds).slice(0, target - currentIds.length);
    state.todayQueue.ids = [...currentIds, ...extra];
    saveState(state);
  } else if (currentIds.length > target) {
    // Pangkas dari belakang hanya kata yang belum dicentang Hafal
    const trimmed = [...currentIds];
    for (let i = trimmed.length - 1; i >= 0 && trimmed.length > target; i--) {
      if (!isWordMastered(state, trimmed[i])) {
        trimmed.splice(i, 1);
      }
    }
    state.todayQueue.ids = trimmed;
    saveState(state);
  }

  return state;
}

// === AKSI HAFAL / BESOK AJA ===
function markWordStatus(id, status) {
  const state = ensureTodayQueue(loadState());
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

function markDayComplete() {
  const state = ensureTodayQueue(loadState());
  const today = getLocalDateString();
  if (state.completedDays.includes(today)) return;

  const yesterday = getYesterdayDateString();
  state.settings.streakDays =
    state.settings.lastCheckinDate === yesterday
      ? (state.settings.streakDays || 0) + 1
      : 1;
  state.settings.lastCheckinDate = today;
  state.completedDays.push(today);
  saveState(state);
  renderAll();
  alert("Mantap! Setoran hari ini resmi SELESAI ✓ Streak naik!");
}

// === STATE UI ===
let activeMode = "list";
let focusDeck = [];
let focusIndex = 0;
let isAnimating = false;
const revealedListIds = new Set();

function renderHeaderAndProgress(state) {
  const today = getLocalDateString();
  const ids = state.todayQueue.ids;
  const doneCount = ids.filter((id) => isWordMastered(state, id)).length;
  const pct = ids.length ? Math.round((doneCount / ids.length) * 100) : 0;

  document.getElementById("streak-badge").textContent = `🔥 ${state.settings.streakDays || 0} hari`;

  const dayDone = state.completedDays.includes(today);
  const labelBadge = document.getElementById("day-label-badge");
  labelBadge.textContent = dayDone ? "HARI INI SELESAI ✓" : "SETORAN HARI INI";
  labelBadge.className = dayDone ? "manga-tag tag-mint" : "manga-tag tag-pink";

  document.querySelectorAll(".target-chip").forEach((chip) => {
    chip.classList.toggle("active", Number(chip.dataset.target) === state.settings.dailyTarget);
  });

  document.getElementById("progress-text").textContent = `${doneCount} / ${ids.length} kata hafal`;
  document.getElementById("progress-fill").style.width = `${pct}%`;

  const pendingCarry = state.carryOverIds.filter((id) => vocabMap[id] && !isWordMastered(state, id)).length;
  document.getElementById("carry-info-text").textContent =
    pendingCarry > 0 ? `↻ ${pendingCarry} kata antre ulang` : "Semua bersih ✨";

  const completeBtn = document.getElementById("btn-complete-day");
  const hint = document.getElementById("complete-hint");
  if (dayDone) {
    completeBtn.disabled = true;
    completeBtn.textContent = "Sudah Diceklis Selesai ✓";
    hint.textContent = "Keren! Kamu sudah setor penuh hari ini.";
  } else if (ids.length > 0 && doneCount === ids.length) {
    completeBtn.disabled = false;
    completeBtn.textContent = "Ceklis Hari Ini Selesai ✓";
    hint.textContent = "Semua kata sudah hafal — klik tombol di atas untuk naikkan streak!";
  } else {
    completeBtn.disabled = true;
    completeBtn.textContent = "Ceklis Hari Ini Selesai ✓";
    const sisa = ids.length - doneCount;
    hint.textContent = ids.length === 0
      ? "Semua 42 kata Minggu 1 sudah PATEN! Siap masuk Recall Quiz Hari ke-7 🎉"
      : `Ceklis ${sisa} kata lagi untuk membuka stempel selesai hari ini.`;
  }
}

function renderListView(state) {
  const grid = document.getElementById("vocab-list-grid");
  grid.innerHTML = "";

  const ids = state.todayQueue.ids;
  if (ids.length === 0) {
    const empty = document.createElement("div");
    empty.className = "summary-card";
    empty.innerHTML = `<h2>Semua Kata Minggu 1 Tamat! ★</h2><p>Kamu sudah menaklukkan seluruh 42 kosakata. Waktunya uji ingatan di Recall Quiz Hari ke-7!</p>`;
    grid.appendChild(empty);
    return;
  }

  ids.forEach((id, idx) => {
    const item = vocabMap[id];
    const status = state.progress[id]?.status || "baru";
    const isRepeat = state.carryOverIds.includes(id) && status !== "paten";
    const isRevealed = revealedListIds.has(id) || status === "paten";

    const card = document.createElement("article");
    card.className = `vocab-card stagger-in ${status === "paten" ? "is-paten" : ""} ${status === "ragu" ? "is-ragu" : ""}`;
    card.style.setProperty("--i", idx);

    // Meta tags
    const meta = document.createElement("div");
    meta.className = "vocab-meta";
    const tags = [
      { text: `Lv.${item.level}`, cls: "mini-tag" },
      { text: item.category, cls: "mini-tag" },
    ];
    if (isRepeat) tags.push({ text: "ULANG", cls: "mini-tag tag-repeat" });
    else if (item.isBonus) tags.push({ text: "BONUS", cls: "mini-tag tag-bonus" });
    tags.forEach((t) => {
      const s = document.createElement("span");
      s.className = t.cls;
      s.textContent = t.text;
      meta.appendChild(s);
    });

    // Kata utama
    const wordEl = document.createElement("h3");
    wordEl.className = "vocab-word";
    wordEl.textContent = item.word;

    // Kotak arti (tap untuk intip)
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
      if (revealedListIds.has(id)) revealedListIds.delete(id);
      else revealedListIds.add(id);
      meaningWrap.classList.toggle("blurred");
      mHint.textContent = meaningWrap.classList.contains("blurred")
        ? "Tap untuk intip arti"
        : "Arti & contoh:";
    });

    // Tombol Hafal / Besok
    const actions = document.createElement("div");
    actions.className = "vocab-card-actions";

    const btnKnow = document.createElement("button");
    btnKnow.type = "button";
    btnKnow.className = `chip-action ${status === "paten" ? "checked-know" : ""}`;
    btnKnow.textContent = status === "paten" ? "✓ Hafal" : "Ceklis Hafal";
    btnKnow.addEventListener("click", () => {
      markWordStatus(id, "paten");
      renderAll();
    });

    const btnLater = document.createElement("button");
    btnLater.type = "button";
    btnLater.className = `chip-action ${status === "ragu" ? "checked-later" : ""}`;
    btnLater.textContent = "↻ Besok";
    btnLater.addEventListener("click", () => {
      markWordStatus(id, "ragu");
      renderAll();
    });

    actions.append(btnKnow, btnLater);
    card.append(meta, wordEl, meaningWrap, actions);
    grid.appendChild(card);
  });
}

// === MODE NGAFAL 1 PER 1 ===
function enterFocusMode(onlyUnmastered = false) {
  const state = ensureTodayQueue(loadState());
  const allIds = state.todayQueue.ids;
  focusDeck = onlyUnmastered
    ? allIds.filter((id) => !isWordMastered(state, id))
    : [...allIds];
  if (focusDeck.length === 0) focusDeck = [...allIds];

  focusIndex = 0;
  activeMode = "focus";
  document.getElementById("tab-list").classList.remove("active");
  document.getElementById("tab-focus").classList.add("active");
  document.getElementById("view-list").classList.add("hidden");
  document.getElementById("view-focus").classList.remove("hidden");
  renderFocusCard(state);
}

function exitFocusMode() {
  activeMode = "list";
  document.getElementById("tab-focus").classList.remove("active");
  document.getElementById("tab-list").classList.add("active");
  document.getElementById("view-focus").classList.add("hidden");
  document.getElementById("view-list").classList.remove("hidden");
  renderAll();
}

function renderFocusCard(state) {
  const stage = document.querySelector(".focus-stage");
  const summary = document.getElementById("focus-summary");

  if (focusDeck.length === 0 || focusIndex >= focusDeck.length) {
    stage.classList.add("hidden");
    summary.classList.remove("hidden");
    renderFocusSummary(state);
    return;
  }

  stage.classList.remove("hidden");
  summary.classList.add("hidden");

  const id = focusDeck[focusIndex];
  const item = vocabMap[id];
  const status = state.progress[id]?.status || "baru";

  document.getElementById("focus-counter").textContent = `${focusIndex + 1} / ${focusDeck.length}`;
  const pill = document.getElementById("focus-status-pill");
  pill.textContent = status === "paten" ? "✓ Sudah Hafal" : status === "ragu" ? "↻ Antre Besok" : "Belum dicentang";
  pill.className = `manga-tag ${status === "paten" ? "tag-mint" : status === "ragu" ? "tag-yellow" : ""}`;

  const tagsEl = document.getElementById("focus-tags");
  tagsEl.innerHTML = "";
  [`Lv.${item.level}`, item.category].forEach((text) => {
    const t = document.createElement("span");
    t.className = "mini-tag";
    t.textContent = text;
    tagsEl.appendChild(t);
  });

  document.getElementById("focus-word").textContent = item.word;
  document.getElementById("focus-meaning").textContent = item.meaning;
  document.getElementById("focus-example").textContent = `"${item.example}"`;
  document.getElementById("focus-example-id").textContent = item.exampleId;

  document.getElementById("focus-meaning-box").classList.add("hidden");
  document.getElementById("btn-reveal").textContent = "👀 Lihat Arti & Contoh";
  document.getElementById("stamp-overlay").classList.add("hidden");
  document.getElementById("btn-focus-prev").disabled = focusIndex === 0;
}

function slideToCard(direction, nextIndex) {
  if (isAnimating) return;
  isAnimating = true;
  const card = document.getElementById("focus-card");
  card.classList.remove("slide-in-right", "slide-in-left");
  card.classList.add(direction === "next" ? "slide-out-left" : "slide-out-right");

  setTimeout(() => {
    focusIndex = nextIndex;
    const state = ensureTodayQueue(loadState());
    renderFocusCard(state);
    card.classList.remove("slide-out-left", "slide-out-right");
    void card.offsetWidth; // trigger reflow untuk animasi mulus
    card.classList.add(direction === "next" ? "slide-in-right" : "slide-in-left");
    isAnimating = false;
  }, 190);
}

function handleFocusAnswer(status) {
  if (isAnimating || focusIndex >= focusDeck.length) return;
  const id = focusDeck[focusIndex];
  const updated = markWordStatus(id, status);
  renderHeaderAndProgress(updated);

  if (status === "paten") {
    const stamp = document.getElementById("stamp-overlay");
    stamp.classList.remove("hidden");
    setTimeout(() => slideToCard("next", focusIndex + 1), 280);
  } else {
    slideToCard("next", focusIndex + 1);
  }
}

function renderFocusSummary(state) {
  const summary = document.getElementById("focus-summary");
  const ids = state.todayQueue.ids;
  const mastered = ids.filter((id) => isWordMastered(state, id)).length;
  const remaining = ids.length - mastered;
  const today = getLocalDateString();
  const alreadyStamped = state.completedDays.includes(today);

  summary.innerHTML = "";
  const badge = document.createElement("span");
  badge.className = remaining === 0 ? "manga-tag tag-mint" : "manga-tag tag-yellow";
  badge.textContent = remaining === 0 ? "SEMPURNA! ★" : "HAMPIR TUNTAS";

  const title = document.createElement("h2");
  title.textContent = remaining === 0
    ? `Semua ${ids.length} kata hafal!`
    : `${mastered} hafal, ${remaining} belum dicentang`;

  const desc = document.createElement("p");
  desc.textContent = remaining === 0
    ? "Mantap banget! Sekarang kamu bisa ceklis hari ini selesai untuk menaikkan streak."
    : "Kata yang belum dicentang sudah otomatis masuk antrean besok, atau kamu bisa ulang sekarang.";

  const btnRow = document.createElement("div");
  btnRow.className = "summary-actions";

  if (remaining > 0) {
    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "btn-primary";
    retryBtn.textContent = `↻ Ulang ${remaining} Kata Belum Hafal`;
    retryBtn.addEventListener("click", () => enterFocusMode(true));
    btnRow.appendChild(retryBtn);
  } else if (!alreadyStamped) {
    const stampBtn = document.createElement("button");
    stampBtn.type = "button";
    stampBtn.className = "btn-primary";
    stampBtn.textContent = "Ceklis Hari Ini Selesai ✓";
    stampBtn.addEventListener("click", () => {
      markDayComplete();
      renderFocusSummary(loadState());
    });
    btnRow.appendChild(stampBtn);
  }

  const backBtn = document.createElement("button");
  backBtn.type = "button";
  backBtn.className = "btn-secondary";
  backBtn.textContent = "📋 Lihat Daftar";
  backBtn.addEventListener("click", exitFocusMode);
  btnRow.appendChild(backBtn);

  summary.append(badge, title, desc, btnRow);
}

function renderAll() {
  const state = ensureTodayQueue(loadState());
  applyTheme(state.settings.theme);
  renderHeaderAndProgress(state);
  if (activeMode === "list") renderListView(state);
}

// === EVENT LISTENERS ===
document.getElementById("btn-theme").addEventListener("click", () => {
  const state = loadState();
  state.settings.theme = state.settings.theme === "dark" ? "light" : "dark";
  saveState(state);
  applyTheme(state.settings.theme);
});

document.querySelectorAll(".target-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const state = loadState();
    state.settings.dailyTarget = Number(chip.dataset.target);
    saveState(state);
    renderAll();
  });
});

document.getElementById("tab-list").addEventListener("click", exitFocusMode);
document.getElementById("tab-focus").addEventListener("click", () => enterFocusMode(false));
document.getElementById("btn-start-focus").addEventListener("click", () => enterFocusMode(false));
document.getElementById("btn-complete-day").addEventListener("click", markDayComplete);

document.getElementById("btn-reveal").addEventListener("click", () => {
  const box = document.getElementById("focus-meaning-box");
  const isHidden = box.classList.toggle("hidden");
  document.getElementById("btn-reveal").textContent = isHidden
    ? "👀 Lihat Arti & Contoh"
    : "🙈 Sembunyikan Arti";
});

document.getElementById("btn-focus-prev").addEventListener("click", () => {
  if (focusIndex > 0) slideToCard("prev", focusIndex - 1);
});
document.getElementById("btn-focus-later").addEventListener("click", () => handleFocusAnswer("ragu"));
document.getElementById("btn-focus-know").addEventListener("click", () => handleFocusAnswer("paten"));

// Shortcut keyboard untuk Mode Ngafal
document.addEventListener("keydown", (e) => {
  if (activeMode !== "focus" || focusIndex >= focusDeck.length) return;
  if (e.key === " ") {
    e.preventDefault();
    document.getElementById("btn-reveal").click();
  } else if (e.key === "ArrowRight" || e.key === "Enter") {
    handleFocusAnswer("paten");
  } else if (e.key === "ArrowLeft") {
    handleFocusAnswer("ragu");
  }
});

// Mulai
renderAll();