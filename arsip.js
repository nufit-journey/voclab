const STORAGE_KEY = "vocab_it_tracker_v1";
const APP_ID = "vocab-it-tracker";
const SCHEMA_VERSION = 1;
const BASE_BANK = typeof VOCAB_BANK !== "undefined" && Array.isArray(VOCAB_BANK) ? VOCAB_BANK : [];

// === HELPER ===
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

function normalizeState(input) {
  const base = createDefaultState();
  return {
    ...base,
    ...input,
    app: APP_ID,
    meta: { ...base.meta, ...(input.meta || {}) },
    settings: { ...base.settings, ...(input.settings || {}) },
    customVocab: Array.isArray(input.customVocab) ? input.customVocab : [],
    progress: input.progress && typeof input.progress === "object" ? input.progress : {},
    dailyLogs: input.dailyLogs && typeof input.dailyLogs === "object" ? input.dailyLogs : {},
    quizHistory: Array.isArray(input.quizHistory) ? input.quizHistory : [],
    carryOverIds: Array.isArray(input.carryOverIds) ? input.carryOverIds : [],
    completedDays: Array.isArray(input.completedDays) ? input.completedDays : [],
    todayQueue: input.todayQueue && Array.isArray(input.todayQueue.ids)
      ? input.todayQueue
      : { date: null, ids: [] },
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return normalizeState(JSON.parse(raw));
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

// === BACKUP EXPORT / SHARE / IMPORT ===
function createBackupFile() {
  const state = loadState();
  const now = new Date().toISOString();
  state.meta.lastBackupAt = now;
  state.meta.backupCount = (state.meta.backupCount || 0) + 1;
  saveState(state);

  const payload = { ...state, exportedAt: now };
  const jsonString = JSON.stringify(payload, null, 2);
  const fileName = `VocLab-backup-${getLocalDateString()}.json`;
  return { jsonString, fileName };
}

function exportBackup() {
  const { jsonString, fileName } = createBackupFile();
  const blob = new Blob([jsonString], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  renderAll();
}

async function shareBackup() {
  const { jsonString, fileName } = createBackupFile();
  const file = new File([jsonString], fileName, { type: "application/json" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: "Backup VocLab",
        text: "File cadangan progres kosakata VocLab.",
        files: [file],
      });
    } else {
      alert("Browser ini belum mendukung fitur Bagikan file langsung. Silakan pakai tombol Export Backup (.json).");
    }
  } catch (err) {
    if (err.name !== "AbortError") {
      alert("Gagal membagikan file backup. Kamu tetap bisa unduh lewat tombol Export Backup (.json).");
    }
  }
  renderAll();
}

function isValidBackupObject(obj) {
  if (!obj || typeof obj !== "object") return false;
  if (obj.app !== APP_ID) return false;
  if (typeof obj.schemaVersion !== "number") return false;
  if (typeof obj.progress !== "object" || obj.progress === null) return false;
  if (!Array.isArray(obj.customVocab) || !Array.isArray(obj.quizHistory)) return false;
  return true;
}

async function importBackup(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);

    if (!isValidBackupObject(parsed)) {
      alert("File JSON ini tidak sesuai format backup VocLab.");
      return;
    }

    const totalLearned = Object.keys(parsed.progress).length;
    const totalCustom = parsed.customVocab.length;
    const totalQuiz = parsed.quizHistory.length;
    const tgl = parsed.exportedAt ? formatReadableDate(parsed.exportedAt) : "tidak tercatat";

    const ok = confirm(
      `Restore data dari backup tanggal ${tgl}?\n` +
      `• Kata tercatat: ${totalLearned}\n` +
      `• Kata pribadi: ${totalCustom}\n` +
      `• Riwayat kuis: ${totalQuiz} sesi\n\n` +
      `Data lokal saat ini akan diganti dengan isi file backup.`
    );
    if (!ok) return;

    saveState(normalizeState(parsed));
    renderAll();
    alert("Restore berhasil! Semua progresmu sudah kembali.");
  } catch {
    alert("Gagal membaca file. Pastikan file berformat .json dan tidak rusak.");
  }
}

// === RENDER ===
let archiveFilter = "all";
let archiveQuery = "";

function formatScopeLabel(h) {
  if (h.weekNumber) return `Minggu ${h.weekNumber}`;
  if (h.scope === "studied") return "Kata Tercatat";
  if (h.scope === "wrong") return "Kata Ragu";
  if (h.scope === "all") return "Semua Bank";
  return "Recall";
}

function renderStatsAndBackup(state) {
  const entries = Object.values(state.progress);
  const patenCount = entries.filter((p) => p.status === "paten").length;
  const raguCount = entries.filter((p) => p.status === "ragu").length;
  const lastBackup = state.meta.lastBackupAt;

  document.getElementById("stat-paten").textContent = String(patenCount);
  document.getElementById("stat-ragu").textContent = String(raguCount);
  document.getElementById("stat-custom").textContent = String(state.customVocab.length);

  if (!lastBackup) {
    document.getElementById("stat-backup").textContent = "Belum";
    document.getElementById("backup-status-text").textContent =
      "Backup terakhir: belum pernah. Disarankan unduh cadangan minimal seminggu sekali.";
  } else {
    const days = getDaysSince(lastBackup);
    const label = days === 0 ? "Hari ini" : `${days} hari lalu`;
    document.getElementById("stat-backup").textContent = label;
    document.getElementById("backup-status-text").textContent =
      `Backup terakhir: ${formatReadableDate(lastBackup)} (${label}).`;
  }

  document.getElementById("backup-count-badge").textContent = `${state.meta.backupCount || 0}× backup`;

  // Tampilkan tombol Bagikan hanya jika browser mendukung share file (umumnya di HP)
  const shareBtn = document.getElementById("btn-share-backup");
  const testFile = new File(["{}"], "test.json", { type: "application/json" });
  const canShareFiles = Boolean(navigator.canShare && navigator.canShare({ files: [testFile] }));
  shareBtn.classList.toggle("hidden", !canShareFiles);
}

function renderCustomVocabList(state) {
  const listEl = document.getElementById("custom-vocab-list");
  listEl.innerHTML = "";

  if (state.customVocab.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-inline";
    empty.textContent = "Belum ada kosakata pribadi. Tambahkan lewat form di atas kalau kamu ketemu istilah baru!";
    listEl.appendChild(empty);
    return;
  }

  state.customVocab
    .slice()
    .reverse()
    .forEach((item) => {
      const row = document.createElement("div");
      row.className = "archive-item-row";

      const info = document.createElement("div");
      info.className = "archive-item-info";
      const titleLine = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = item.word;
      const eq = document.createElement("span");
      eq.textContent = ` — ${item.meaning}`;
      titleLine.append(strong, eq);

      const meta = document.createElement("small");
      meta.textContent = `Lv.${item.level} • ${item.category}${item.example ? ` • "${item.example}"` : ""}`;
      info.append(titleLine, meta);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "mini-action-btn btn-del-mini";
      delBtn.textContent = "Hapus";
      delBtn.addEventListener("click", () => {
        if (!confirm(`Hapus kata pribadi "${item.word}"?`)) return;
        const fresh = loadState();
        fresh.customVocab = fresh.customVocab.filter((c) => c.id !== item.id);
        delete fresh.progress[item.id];
        fresh.carryOverIds = fresh.carryOverIds.filter((id) => id !== item.id);
        saveState(fresh);
        renderAll();
      });

      row.append(info, delBtn);
      listEl.appendChild(row);
    });
}

function renderQuizHistory(state) {
  const wrap = document.getElementById("quiz-history-list");
  wrap.innerHTML = "";
  const history = state.quizHistory;
  document.getElementById("quiz-history-count").textContent = `${history.length} sesi`;

  if (history.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-inline";
    empty.textContent = "Belum ada riwayat kuis Recall. Yuk coba tes di halaman Recall Quiz!";
    wrap.appendChild(empty);
    return;
  }

  history
    .slice()
    .reverse()
    .forEach((h) => {
      const pct = h.total > 0 ? Math.round((h.score / h.total) * 100) : 0;
      const row = document.createElement("div");
      row.className = "archive-item-row";

      const info = document.createElement("div");
      info.className = "archive-item-info";
      const title = document.createElement("strong");
      title.textContent = `${formatScopeLabel(h)} • ${h.mode === "sprint" ? "Quick Sprint" : "Full Recall"}`;
      const meta = document.createElement("small");
      const wrongCount = Array.isArray(h.wrongIds) ? h.wrongIds.length : 0;
      meta.textContent = `${formatReadableDate(h.completedAt)} • ${wrongCount} kata perlu diulang`;
      info.append(title, meta);

      const badge = document.createElement("span");
      badge.className = `manga-tag ${pct >= 80 ? "tag-mint" : pct >= 60 ? "tag-yellow" : "tag-pink"}`;
      badge.textContent = `${h.score}/${h.total} (${pct}%)`;

      row.append(info, badge);
      wrap.appendChild(row);
    });
}

function renderArchiveWords(state) {
  const wrap = document.getElementById("archive-word-list");
  wrap.innerHTML = "";
  const vocabMap = Object.fromEntries(getAllVocab(state).map((v) => [v.id, v]));
  const q = archiveQuery.trim().toLowerCase();

  const items = Object.entries(state.progress)
    .map(([id, prog]) => ({ id, prog, vocab: vocabMap[id] }))
    .filter((entry) => Boolean(entry.vocab))
    .filter((entry) => archiveFilter === "all" || entry.prog.status === archiveFilter)
    .filter((entry) => {
      if (!q) return true;
      const hay = `${entry.vocab.word} ${entry.vocab.meaning} ${entry.vocab.category}`.toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => (b.prog.lastReviewedAt || "").localeCompare(a.prog.lastReviewedAt || ""));

  document.getElementById("archive-count-text").textContent = `${items.length} kata`;

  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-inline";
    empty.textContent = "Belum ada kosakata yang cocok di arsip. Mulai ceklis kata di halaman Setoran atau Recall Quiz!";
    wrap.appendChild(empty);
    return;
  }

  items.forEach(({ id, prog, vocab }) => {
    const row = document.createElement("div");
    row.className = "archive-item-row";

    const info = document.createElement("div");
    info.className = "archive-item-info";
    const line = document.createElement("div");
    const w = document.createElement("strong");
    w.textContent = vocab.word;
    const m = document.createElement("span");
    m.textContent = ` — ${vocab.meaning}`;
    line.append(w, m);

    const meta = document.createElement("small");
    meta.textContent = `Lv.${vocab.level} • ${vocab.category} • Benar ${prog.correctCount || 0}× / Salah ${prog.wrongCount || 0}×`;
    info.append(line, meta);

    const actions = document.createElement("div");
    actions.className = "archive-row-actions";

    const pill = document.createElement("span");
    pill.className = `mini-tag ${prog.status === "paten" ? "tag-mint" : "tag-yellow"}`;
    pill.textContent = prog.status === "paten" ? "PATEN" : "RAGU";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "mini-action-btn";
    toggleBtn.textContent = prog.status === "paten" ? "Ulang" : "Hafal";
    toggleBtn.addEventListener("click", () => {
      const fresh = loadState();
      const nextStatus = prog.status === "paten" ? "ragu" : "paten";
      fresh.progress[id] = {
        ...fresh.progress[id],
        status: nextStatus,
        lastReviewedAt: getLocalDateString(),
      };
      if (nextStatus === "paten") {
        fresh.carryOverIds = fresh.carryOverIds.filter((x) => x !== id);
      } else if (!fresh.carryOverIds.includes(id)) {
        fresh.carryOverIds.push(id);
      }
      saveState(fresh);
      renderAll();
    });

    actions.append(pill, toggleBtn);
    row.append(info, actions);
    wrap.appendChild(row);
  });
}

function renderAll() {
  const state = loadState();
  applyTheme(state.settings.theme);
  renderStatsAndBackup(state);
  renderCustomVocabList(state);
  renderQuizHistory(state);
  renderArchiveWords(state);
}

// === EVENT LISTENERS ===
document.getElementById("btn-theme").addEventListener("click", () => {
  const state = loadState();
  state.settings.theme = state.settings.theme === "dark" ? "light" : "dark";
  saveState(state);
  applyTheme(state.settings.theme);
});

document.getElementById("btn-export").addEventListener("click", exportBackup);
document.getElementById("btn-share-backup").addEventListener("click", shareBackup);

document.getElementById("input-import").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  await importBackup(file);
  e.target.value = "";
});

document.getElementById("btn-reset-all").addEventListener("click", () => {
  const ok = confirm(
    "Hapus semua progres belajar, streak, kosakata pribadi, dan riwayat kuis di browser ini?\n" +
    "Pastikan kamu sudah Export Backup (.json) dulu kalau masih mau menyimpannya!"
  );
  if (!ok) return;
  const fresh = createDefaultState();
  fresh.settings.nickname = loadState().settings.nickname;
  fresh.settings.theme = loadState().settings.theme;
  saveState(fresh);
  renderAll();
});

document.getElementById("custom-vocab-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const word = document.getElementById("cv-word").value.trim();
  const meaning = document.getElementById("cv-meaning").value.trim();
  const level = Number(document.getElementById("cv-level").value);
  const category = document.getElementById("cv-category").value;
  const example = document.getElementById("cv-example").value.trim();
  const exampleId = document.getElementById("cv-example-id").value.trim();

  if (!word || !meaning) return;

  const state = loadState();
  const duplicate = getAllVocab(state).some((v) => v.word.toLowerCase() === word.toLowerCase());
  if (duplicate) {
    if (!confirm(`Kata "${word}" sudah ada di bank kata. Tetap tambahkan sebagai catatan pribadi?`)) return;
  }

  state.customVocab.push({
    id: `custom-${Date.now()}`,
    week: null,
    day: null,
    isBonus: false,
    isCustom: true,
    level,
    category,
    word,
    meaning,
    example: example || "",
    exampleId: exampleId || "",
    addedAt: getLocalDateString(),
  });
  saveState(state);

  e.target.reset();
  renderAll();
});

document.getElementById("archive-search").addEventListener("input", (e) => {
  archiveQuery = e.target.value;
  renderArchiveWords(loadState());
});

document.querySelectorAll("#archive-status-tabs .filter-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#archive-status-tabs .filter-chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    archiveFilter = btn.dataset.filter;
    renderArchiveWords(loadState());
  });
});

renderAll();