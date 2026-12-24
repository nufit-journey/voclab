const STORAGE_KEY = "vocab_it_tracker_v1";
const APP_ID = "vocab-it-tracker";
const SCHEMA_VERSION = 1;
const BASE_BANK = typeof VOCAB_BANK !== "undefined" && Array.isArray(VOCAB_BANK) ? VOCAB_BANK : [];

// === HELPER UMUM ===
function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatReadableDate(iso) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getDaysSince(iso) {
  if (!iso) return null;
  const diffMs = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeAnswer(str) {
  return String(str || "").trim().toLowerCase().replace(/\s+/g, " ");
}

// === STATE & TEMA ===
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
      customVocab: Array.isArray(parsed.customVocab) ? parsed.customVocab : [],
      progress: parsed.progress && typeof parsed.progress === "object" ? parsed.progress : {},
      dailyLogs: parsed.dailyLogs && typeof parsed.dailyLogs === "object" ? parsed.dailyLogs : {},
      quizHistory: Array.isArray(parsed.quizHistory) ? parsed.quizHistory : [],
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

function getAllVocab(state) {
  return [...BASE_BANK, ...state.customVocab];
}

function applyTheme(theme) {
  const resolved = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", resolved);
  const btn = document.getElementById("btn-theme");
  if (btn) btn.textContent = resolved === "dark" ? "☀️" : "🌙";
}

function exportBackup() {
  const state = loadState();
  const now = new Date().toISOString();
  state.meta.lastBackupAt = now;
  state.meta.backupCount = (state.meta.backupCount || 0) + 1;
  saveState(state);

  const payload = { ...state, exportedAt: now };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `voclab-backup-${getLocalDateString()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// === CAKUPAN & PEMBANGKIT SOAL ===
let selectedMode = "sprint";
let selectedType = "mix";
let currentQuestions = [];
let currentIndex = 0;
let currentCorrect = 0;
let currentAnswered = 0;
let currentWrongItems = [];
let currentScope = "week-1";
let awaitingNext = false;
let lastWrongIds = [];

function getWrongHistoryIds(state) {
  const ids = new Set();
  Object.entries(state.progress).forEach(([id, p]) => {
    if (p.status === "ragu" || (p.wrongCount || 0) > 0) ids.add(id);
  });
  state.quizHistory.forEach((h) => {
    if (Array.isArray(h.wrongIds)) h.wrongIds.forEach((id) => ids.add(id));
  });
  return ids;
}

function getPoolByScope(state, scope) {
  const all = getAllVocab(state);
  if (scope.startsWith("week-")) {
    const w = Number(scope.split("-")[1]);
    return all.filter((v) => (v.week || 1) === w);
  }
  if (scope === "studied") {
    return all.filter((v) => Boolean(state.progress[v.id]));
  }
  if (scope === "wrong") {
    const wrongSet = getWrongHistoryIds(state);
    return all.filter((v) => wrongSet.has(v.id));
  }
  return all;
}

function updateScopeInfo() {
  const state = loadState();
  const scope = document.getElementById("quiz-scope").value;
  const pool = getPoolByScope(state, scope);
  const infoEl = document.getElementById("scope-info-text");
  const startBtn = document.getElementById("btn-start-quiz");

  if (BASE_BANK.length === 0) {
    infoEl.textContent = "Data data-vocab.js tidak terbaca. Pastikan file berada satu folder.";
    startBtn.disabled = true;
    return;
  }

  if (pool.length === 0) {
    infoEl.textContent = scope === "wrong"
      ? "Belum ada kata ragu atau salah. Hebat! Coba pilih cakupan minggu dulu."
      : "Belum ada kata yang tercatat di cakupan ini. Coba ceklis kata di halaman Setoran atau pilih Minggu 1.";
    startBtn.disabled = true;
  } else {
    const countText = selectedMode === "sprint" ? Math.min(15, pool.length) : pool.length;
    infoEl.textContent = `Tersedia ${pool.length} kata — sesi ini akan memakai ${countText} soal.`;
    startBtn.disabled = false;
  }
}

function pickOptions(targetItem, field, allVocab) {
  const targetValue = String(targetItem[field] || "");
  const seen = new Set([targetValue.toLowerCase()]);
  const sameGroup = allVocab.filter(
    (v) => v.id !== targetItem.id && (v.category === targetItem.category || v.level === targetItem.level)
  );
  const others = allVocab.filter((v) => v.id !== targetItem.id);
  const candidates = [...shuffle(sameGroup), ...shuffle(others)];

  const options = [targetValue];
  for (const c of candidates) {
    const val = String(c[field] || "");
    if (!val || seen.has(val.toLowerCase())) continue;
    seen.add(val.toLowerCase());
    options.push(val);
    if (options.length >= 4) break;
  }
  return options;
}

function buildQuestionObj(item, modeType, allVocab, shouldShuffleOptions) {
  let format = "mcq-en-id";
  if (modeType === "typing") {
    format = "typing";
  } else if (modeType === "mcq") {
    format = Math.random() < 0.5 ? "mcq-en-id" : "mcq-id-en";
  } else {
    const roll = Math.random();
    if (roll < 0.35) format = "mcq-en-id";
    else if (roll < 0.65) format = "cloze";
    else format = "typing";
  }

  // Fallback otomatis bila contoh kalimat tidak mengandung kata persis
  const regex = new RegExp(`\\b${escapeRegExp(item.word)}\\b`, "i");
  const canCloze = item.example && regex.test(item.example);
  if (format === "cloze" && !canCloze) {
    format = "mcq-en-id";
  }

  if (format === "mcq-en-id") {
    const opts = pickOptions(item, "meaning", allVocab);
    return {
      item,
      format,
      badge: "Pilihan Ganda",
      label: "Apa arti dari kosakata ini?",
      prompt: item.word,
      clue: "",
      answer: item.meaning,
      options: shouldShuffleOptions ? shuffle(opts) : opts,
    };
  }

  if (format === "mcq-id-en") {
    const opts = pickOptions(item, "word", allVocab);
    return {
      item,
      format,
      badge: "Pilihan Ganda",
      label: "Pilih istilah bahasa Inggris yang tepat:",
      prompt: item.meaning,
      clue: "",
      answer: item.word,
      options: shouldShuffleOptions ? shuffle(opts) : opts,
    };
  }

  if (format === "cloze") {
    const blanked = item.example.replace(regex, "________");
    const opts = pickOptions(item, "word", allVocab);
    return {
      item,
      format,
      badge: "Kalimat Rumpang",
      label: "Lengkapi kalimat berikut:",
      prompt: `"${blanked}"`,
      clue: item.exampleId ? `Petunjuk arti: ${item.exampleId}` : "",
      answer: item.word,
      options: shouldShuffleOptions ? shuffle(opts) : opts,
    };
  }

  // Typing (Active Recall)
  return {
    item,
    format: "typing",
    badge: "Isian Ketik",
    label: "Ketik kosakata bahasa Inggris dari arti ini:",
    prompt: item.meaning,
    clue: item.example && canCloze ? `Konteks: "${item.example.replace(regex, "____")}"` : "",
    answer: item.word,
    options: [],
  };
}

function buildHint(word) {
  const letters = word.split("").map((ch, idx) => {
    if (ch === " ") return "  ";
    if (idx === 0) return ch;
    return "_";
  });
  return `Petunjuk: ${letters.join(" ")} (${word.replace(/\s/g, "").length} huruf)`;
}

// === ALUR KUIS ===
function showView(viewId) {
  ["quiz-setup-view", "quiz-active-view", "quiz-result-view"].forEach((id) => {
    document.getElementById(id).classList.toggle("hidden", id !== viewId);
  });
}

function startQuiz(customPool = null) {
  const state = loadState();
  const allVocab = getAllVocab(state);
  currentScope = document.getElementById("quiz-scope").value;
  const shouldShuffle = document.getElementById("quiz-shuffle").checked;

  let pool = customPool ? [...customPool] : getPoolByScope(state, currentScope);
  if (pool.length === 0) return;

  if (shouldShuffle) pool = shuffle(pool);

  if (!customPool && selectedMode === "sprint" && pool.length > 15) {
    // Prioritaskan kata yang masih ragu agar efektif
    const ragu = pool.filter((v) => state.progress[v.id]?.status === "ragu");
    const lainnya = pool.filter((v) => state.progress[v.id]?.status !== "ragu");
    pool = [...ragu, ...lainnya].slice(0, 15);
    if (shouldShuffle) pool = shuffle(pool);
  }

  currentQuestions = pool.map((item) => buildQuestionObj(item, selectedType, allVocab, shouldShuffle));
  currentIndex = 0;
  currentCorrect = 0;
  currentAnswered = 0;
  currentWrongItems = [];
  awaitingNext = false;

  showView("quiz-active-view");
  renderQuestion();
}

function renderQuestion() {
  const q = currentQuestions[currentIndex];
  if (!q) {
    finishQuiz();
    return;
  }

  awaitingNext = false;
  const total = currentQuestions.length;
  document.getElementById("quiz-counter").textContent = `Soal ${currentIndex + 1} / ${total}`;
  document.getElementById("quiz-type-badge").textContent = q.badge;
  document.getElementById("quiz-progress-fill").style.width = `${Math.round((currentIndex / total) * 100)}%`;

  const metaEl = document.getElementById("quiz-item-meta");
  metaEl.innerHTML = "";
  const badges = [`Lv.${q.item.level}`, q.item.category];
  if (q.item.isCustom) badges.push("PRIBADI");
  else badges.push(`M${q.item.week || 1}`);
  badges.forEach((txt) => {
    const s = document.createElement("span");
    s.className = "mini-tag";
    s.textContent = txt;
    metaEl.appendChild(s);
  });

  document.getElementById("quiz-prompt-label").textContent = q.label;
  document.getElementById("quiz-prompt-main").textContent = q.prompt;

  const clueEl = document.getElementById("quiz-prompt-clue");
  if (q.clue) {
    clueEl.textContent = q.clue;
    clueEl.classList.remove("hidden");
  } else {
    clueEl.classList.add("hidden");
  }

  const optionsBox = document.getElementById("quiz-options-box");
  const typingForm = document.getElementById("quiz-typing-form");
  const feedbackBox = document.getElementById("quiz-feedback");
  const nextBtn = document.getElementById("btn-next-question");

  feedbackBox.classList.add("hidden");
  feedbackBox.classList.remove("is-correct", "is-wrong");
  nextBtn.classList.add("hidden");
  nextBtn.textContent = currentIndex === total - 1 ? "Lihat Hasil Akhir ★" : "Soal Berikutnya →";

  const card = document.getElementById("quiz-card");
  card.classList.remove("slide-in-right");
  void card.offsetWidth;
  card.classList.add("slide-in-right");

  if (q.format === "typing") {
    optionsBox.classList.add("hidden");
    typingForm.classList.remove("hidden");
    const input = document.getElementById("quiz-typing-input");
    input.value = "";
    input.disabled = false;
    document.getElementById("btn-typing-submit").disabled = false;
    document.getElementById("btn-typing-hint").disabled = false;
    document.getElementById("typing-hint-text").classList.add("hidden");
    setTimeout(() => input.focus(), 40);
  } else {
    typingForm.classList.add("hidden");
    optionsBox.classList.remove("hidden");
    optionsBox.innerHTML = "";
    q.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-opt-btn";
      btn.textContent = opt;
      btn.addEventListener("click", () => handleMcqAnswer(btn, opt));
      optionsBox.appendChild(btn);
    });
  }
}

function recordAnswer(item, isCorrect) {
  const state = loadState();
  const today = getLocalDateString();
  const prev = state.progress[item.id] || {
    status: "baru",
    learnedDate: today,
    correctCount: 0,
    wrongCount: 0,
    lastReviewedAt: null,
  };

  if (isCorrect) {
    currentCorrect += 1;
    state.progress[item.id] = {
      ...prev,
      status: "paten",
      correctCount: (prev.correctCount || 0) + 1,
      lastReviewedAt: today,
    };
    state.carryOverIds = state.carryOverIds.filter((x) => x !== item.id);
  } else {
    currentWrongItems.push(item);
    state.progress[item.id] = {
      ...prev,
      status: "ragu",
      wrongCount: (prev.wrongCount || 0) + 1,
      lastReviewedAt: today,
    };
    if (!state.carryOverIds.includes(item.id)) {
      state.carryOverIds.push(item.id);
    }
  }

  currentAnswered += 1;
  saveState(state);
}

function showFeedback(q, isCorrect) {
  awaitingNext = true;
  const feedbackBox = document.getElementById("quiz-feedback");
  feedbackBox.classList.remove("hidden", "is-correct", "is-wrong");
  feedbackBox.classList.add(isCorrect ? "is-correct" : "is-wrong");

  document.getElementById("feedback-title").textContent = isCorrect ? "✓ Benar! Mantap!" : "✕ Belum tepat";
  document.getElementById("feedback-answer").textContent = `${q.item.word} = ${q.item.meaning}`;
  document.getElementById("feedback-example").textContent = q.item.example ? `"${q.item.example}"` : "";

  document.getElementById("btn-next-question").classList.remove("hidden");
  const total = currentQuestions.length;
  document.getElementById("quiz-progress-fill").style.width = `${Math.round(((currentIndex + 1) / total) * 100)}%`;
}

function handleMcqAnswer(clickedBtn, chosen) {
  if (awaitingNext) return;
  const q = currentQuestions[currentIndex];
  const isCorrect = normalizeAnswer(chosen) === normalizeAnswer(q.answer);

  document.querySelectorAll(".quiz-opt-btn").forEach((btn) => {
    btn.disabled = true;
    if (normalizeAnswer(btn.textContent) === normalizeAnswer(q.answer)) {
      btn.classList.add("opt-correct");
    }
  });
  if (!isCorrect) clickedBtn.classList.add("opt-wrong");

  recordAnswer(q.item, isCorrect);
  showFeedback(q, isCorrect);
}

function handleTypingSubmit(e) {
  e.preventDefault();
  if (awaitingNext) return;
  const input = document.getElementById("quiz-typing-input");
  const val = input.value;
  if (!val.trim()) return;

  const q = currentQuestions[currentIndex];
  const isCorrect = normalizeAnswer(val) === normalizeAnswer(q.answer);

  input.disabled = true;
  document.getElementById("btn-typing-submit").disabled = true;
  document.getElementById("btn-typing-hint").disabled = true;

  recordAnswer(q.item, isCorrect);
  showFeedback(q, isCorrect);
}

function finishQuiz() {
  const state = loadState();
  const total = currentAnswered;
  const score = currentCorrect;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  lastWrongIds = [...new Set(currentWrongItems.map((item) => item.id))];

  let weekNumber = null;
  if (currentScope.startsWith("week-")) {
    weekNumber = Number(currentScope.split("-")[1]);
  }

  if (total > 0) {
    state.quizHistory.push({
      id: `quiz-${Date.now()}`,
      type: "recall-day-7",
      mode: selectedMode,
      scope: currentScope,
      weekNumber,
      score,
      total,
      wrongIds: lastWrongIds,
      completedAt: new Date().toISOString(),
    });
    saveState(state);
  }

  showView("quiz-result-view");

  const badge = document.getElementById("result-badge");
  badge.textContent = pct >= 85 ? "KEREN BANGET! ★" : pct >= 60 ? "PROGRES BAGUS!" : "TETAP SEMANGAT!";
  badge.className = `manga-tag ${pct >= 85 ? "tag-mint" : pct >= 60 ? "tag-yellow" : "tag-pink"}`;

  document.getElementById("result-score-heading").textContent = `Skor: ${score} / ${total} (${pct}%)`;
  document.getElementById("result-comment").textContent =
    pct === 100
      ? "Semua kata terjawab sempurna! Hafalanmu solid banget minggu ini."
      : lastWrongIds.length > 0
      ? "Kata yang salah sudah otomatis masuk daftar ↻ Ragu supaya gampang diulang."
      : "Belum ada soal yang dijawab di sesi ini.";

  const wrongWrap = document.getElementById("result-wrong-section");
  const wrongList = document.getElementById("result-wrong-list");
  const retryBtn = document.getElementById("btn-retry-wrong");

  wrongList.innerHTML = "";
  if (lastWrongIds.length > 0) {
    wrongWrap.classList.remove("hidden");
    retryBtn.classList.remove("hidden");
    document.getElementById("wrong-count-num").textContent = String(lastWrongIds.length);

    const uniqueWrong = [];
    const seen = new Set();
    currentWrongItems.forEach((item) => {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        uniqueWrong.push(item);
      }
    });

    uniqueWrong.forEach((item) => {
      const row = document.createElement("div");
      row.className = "wrong-item-row";
      const w = document.createElement("strong");
      w.textContent = item.word;
      const m = document.createElement("span");
      m.textContent = item.meaning;
      row.append(w, m);
      wrongList.appendChild(row);
    });
  } else {
    wrongWrap.classList.add("hidden");
    retryBtn.classList.add("hidden");
  }

  // Munculkan modal pengingat backup otomatis bila ada soal yang dijawab
  if (total > 0) {
    showBackupReminderModal(state, score, total);
  }
}

function showBackupReminderModal(state, score, total) {
  const modal = document.getElementById("backup-reminder-modal");
  document.getElementById("reminder-score-text").textContent = `Skor sesi ini: ${score} / ${total}.`;

  const last = state.meta.lastBackupAt;
  const msgEl = document.getElementById("reminder-backup-msg");
  if (!last) {
    msgEl.textContent =
      "Kamu belum pernah mengunduh file backup (.json). Simpan cadangan sekarang agar progres belajarmu aman kalau cache browser terhapus atau pindah HP/laptop.";
  } else {
    const days = getDaysSince(last);
    const label = days === 0 ? "hari ini" : `${days} hari lalu`;
    msgEl.textContent =
      `Backup terakhir: ${formatReadableDate(last)} (${label}). Mau unduh salinan terbaru untuk menyimpan skor kuis ini?`;
  }
  modal.classList.remove("hidden");
}

function closeReminderModal() {
  document.getElementById("backup-reminder-modal").classList.add("hidden");
}

// === EVENT LISTENERS ===
document.getElementById("btn-theme").addEventListener("click", () => {
  const state = loadState();
  state.settings.theme = state.settings.theme === "dark" ? "light" : "dark";
  saveState(state);
  applyTheme(state.settings.theme);
});

document.getElementById("quiz-scope").addEventListener("change", updateScopeInfo);

document.querySelectorAll("#mode-pills .filter-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#mode-pills .filter-chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedMode = btn.dataset.mode;
    updateScopeInfo();
  });
});

document.querySelectorAll("#type-pills .filter-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#type-pills .filter-chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedType = btn.dataset.type;
  });
});

document.getElementById("btn-start-quiz").addEventListener("click", () => startQuiz());
document.getElementById("btn-finish-early").addEventListener("click", finishQuiz);
document.getElementById("quiz-typing-form").addEventListener("submit", handleTypingSubmit);

document.getElementById("btn-typing-hint").addEventListener("click", () => {
  const q = currentQuestions[currentIndex];
  const el = document.getElementById("typing-hint-text");
  el.textContent = buildHint(q.item.word);
  el.classList.remove("hidden");
});

document.getElementById("btn-next-question").addEventListener("click", () => {
  currentIndex += 1;
  renderQuestion();
});

document.getElementById("btn-retry-wrong").addEventListener("click", () => {
  const state = loadState();
  const all = getAllVocab(state);
  const wrongPool = all.filter((v) => lastWrongIds.includes(v.id));
  if (wrongPool.length > 0) startQuiz(wrongPool);
});

document.getElementById("btn-result-export").addEventListener("click", exportBackup);
document.getElementById("btn-new-quiz").addEventListener("click", () => {
  showView("quiz-setup-view");
  updateScopeInfo();
});

document.getElementById("btn-reminder-backup").addEventListener("click", () => {
  exportBackup();
  closeReminderModal();
});
document.getElementById("btn-reminder-later").addEventListener("click", closeReminderModal);

document.getElementById("backup-reminder-modal").addEventListener("click", (e) => {
  if (e.target.id === "backup-reminder-modal") closeReminderModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeReminderModal();
  if (e.key === "Enter" && awaitingNext && !document.getElementById("quiz-active-view").classList.contains("hidden")) {
    e.preventDefault();
    currentIndex += 1;
    renderQuestion();
  }
});

// Inisialisasi
applyTheme(loadState().settings.theme);
updateScopeInfo();