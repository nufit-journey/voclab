const STORAGE_KEY = "vocab_it_tracker_v1";
const APP_ID = "vocab-it-tracker";
const SCHEMA_VERSION = 1;

function createDefaultState() {
  const now = new Date().toISOString();
  return {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    meta: {
      createdAt: now,
      updatedAt: now,
      lastBackupAt: null,
      backupCount: 0,
      hasCountedUser: false, // Penanda lokal agar 1 browser tidak dihitung ganda
    },
    settings: {
      nickname: "",
      theme: "light",
      dailyTarget: 7,
      streakDays: 0,
      lastCheckinDate: null,
    },
    customVocab: [],
    progress: {},
    dailyLogs: {},
    quizHistory: [],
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

function toggleTheme() {
  const state = loadState();
  const next = state.settings.theme === "dark" ? "light" : "dark";
  state.settings.theme = next;
  saveState(state);
  applyTheme(next);
}

// === NAMA PANGGILAN (LOGIN SUPER RINGAN) ===
function renderUserInfo(state) {
  const nick = (state.settings.nickname || "").trim();
  const greetEl = document.getElementById("greeting-name");
  const navNameEl = document.getElementById("nav-user-name");
  const targetEl = document.getElementById("daily-target-text");
  const streakEl = document.getElementById("streak-text");

  if (greetEl) greetEl.textContent = nick || "Pejuang Vocab";
  if (navNameEl) navNameEl.textContent = nick || "Isi Nama";
  if (targetEl) targetEl.textContent = state.settings.dailyTarget || 7;
  if (streakEl) streakEl.textContent = `🔥 Streak: ${state.settings.streakDays || 0} hari`;
}

function openNicknameModal(currentName = "") {
  const modal = document.getElementById("nickname-modal");
  const input = document.getElementById("nickname-input");
  if (!modal || !input) return;
  input.value = currentName;
  modal.classList.remove("hidden");
  setTimeout(() => input.focus(), 50);
}

function closeNicknameModal() {
  document.getElementById("nickname-modal")?.classList.add("hidden");
}

// === SLOT PENGHITUNG PENGGUNA UNIK (SIAP DISAMBUNGKAN KE DATABASE) ===
async function syncGlobalUserCounter(state) {
  const countEl = document.getElementById("global-user-count");

  // Saat ini hanya berjalan lokal (menampilkan 1 untuk browser ini).
  // Nanti jika sudah disambungkan ke Firebase / Supabase, cukup ganti
  // bagian ini dengan panggil endpoint increment +1 ketika !state.meta.hasCountedUser.
  if (!state.meta.hasCountedUser) {
    state.meta.hasCountedUser = true;
    saveState(state);
  }

  if (countEl) {
    countEl.textContent = "1 (lokal)";
  }
}

// === INISIALISASI ===
const appState = loadState();
applyTheme(appState.settings.theme);
renderUserInfo(appState);
syncGlobalUserCounter(appState);

// Munculkan modal nama panggilan hanya pada kunjungan pertama
if (!appState.settings.nickname) {
  openNicknameModal("");
}

// Event Listeners
document.getElementById("btn-theme").addEventListener("click", toggleTheme);

document.getElementById("btn-edit-name").addEventListener("click", () => {
  const current = loadState().settings.nickname || "";
  openNicknameModal(current);
});

document.getElementById("nickname-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("nickname-input");
  const cleaned = input.value.trim().slice(0, 24);
  if (!cleaned) return;

  const state = loadState();
  state.settings.nickname = cleaned;
  saveState(state);
  renderUserInfo(state);
  closeNicknameModal();
});

document.getElementById("btn-skip-nick").addEventListener("click", closeNicknameModal);

document.getElementById("nickname-modal").addEventListener("click", (e) => {
  if (e.target.id === "nickname-modal") closeNicknameModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeNicknameModal();
});