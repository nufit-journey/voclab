(() => {
  if (window.__voclabAboutInit) return;
  window.__voclabAboutInit = true;

  const LIKE_KEY = "voclab_support_liked_v1";
  const IG_URL = "https://www.instagram.com/nuruulfh_/";
  const IG_HANDLE = "@nuruulfh_";

  let overlayEl = null;
  let footerBtnEl = null;
  let currentSource = "welcome";

  function isLikedLocal() {
    try {
      return localStorage.getItem(LIKE_KEY) === "1";
    } catch {
      return false;
    }
  }

  function setLikedLocal(val) {
    try {
      localStorage.setItem(LIKE_KEY, val ? "1" : "0");
    } catch {}
  }

  function injectStyles() {
    if (document.getElementById("voclab-about-style")) return;
    const style = document.createElement("style");
    style.id = "voclab-about-style";
    style.textContent = `
      .vl-about-overlay {
        position: fixed;
        inset: 0;
        z-index: 10050;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: rgba(23, 22, 37, 0.56);
        backdrop-filter: blur(4px);
      }
      .vl-about-overlay.hidden {
        display: none !important;
      }
      .vl-about-card {
        width: min(620px, calc(100vw - 24px));
        max-height: min(86vh, 740px);
        display: flex;
        flex-direction: column;
        border-radius: 22px;
        border: 2.5px solid var(--border, #232136);
        background: var(--surface, #fffaf3);
        color: var(--ink, #232136);
        box-shadow: 7px 8px 0 var(--shadow, #232136);
        overflow: hidden;
        animation: vlAboutPop 0.18s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes vlAboutPop {
        from { opacity: 0; transform: translateY(10px) scale(0.97); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .vl-about-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 18px 20px 14px;
        border-bottom: 2px dashed rgba(35, 33, 54, 0.18);
      }
      html[data-theme="dark"] .vl-about-head,
      html[data-theme="dark"] .vl-about-foot {
        border-color: rgba(255, 255, 255, 0.18);
      }
      .vl-about-badge {
        display: inline-block;
        padding: 4px 10px;
        border-radius: 999px;
        border: 2px solid #232136;
        background: #ffb3c6;
        color: #232136;
        font-size: 0.7rem;
        font-weight: 800;
        letter-spacing: 0.05em;
        margin-bottom: 6px;
      }
      .vl-about-title {
        margin: 0;
        font-size: clamp(1.25rem, 3vw, 1.55rem);
        font-weight: 900;
        line-height: 1.2;
      }
      .vl-about-close {
        flex-shrink: 0;
        width: 34px;
        height: 34px;
        border-radius: 10px;
        border: 2px solid #232136;
        background: #ffb3c6;
        color: #232136;
        font-size: 1.2rem;
        font-weight: 800;
        line-height: 1;
        cursor: pointer;
        box-shadow: 2px 3px 0 var(--shadow, #232136);
        transition: translate 0.12s ease;
      }
      .vl-about-close:hover {
        translate: -1px -1px;
      }
      .vl-about-body {
        flex: 1;
        overflow-y: auto;
        padding: 16px 20px;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .vl-story-box {
        padding: 13px 15px;
        border-radius: 14px;
        border: 2px solid #232136;
        background: #fff4e4;
        color: #232136;
        font-size: 0.9rem;
        line-height: 1.55;
      }
      .vl-story-box p {
        margin: 0;
      }
      .vl-story-box p + p {
        margin-top: 8px;
      }
      .vl-sec-title {
        margin: 0 0 8px;
        font-size: 0.95rem;
        font-weight: 900;
        letter-spacing: 0.01em;
      }
      .vl-feat-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      @media (max-width: 520px) {
        .vl-feat-grid {
          grid-template-columns: 1fr;
        }
      }
      .vl-feat-item {
        padding: 11px 12px;
        border-radius: 14px;
        border: 2px solid #232136;
        color: #232136;
        box-shadow: 3px 3px 0 var(--shadow, #232136);
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .vl-feat-pink { background: #ffd6e0; }
      .vl-feat-sky { background: #c9ecff; }
      .vl-feat-lavender { background: #e6dcff; }
      .vl-feat-yellow { background: #fff0b8; }
      .vl-feat-mint { background: #ccf5de; }
      .vl-feat-cream { background: #f8f2e8; }
      .vl-feat-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        flex-wrap: wrap;
      }
      .vl-feat-tag {
        display: inline-block;
        padding: 2px 7px;
        border-radius: 999px;
        border: 1.5px solid #232136;
        background: #ffffff;
        font-size: 0.65rem;
        font-weight: 800;
        letter-spacing: 0.04em;
      }
      .vl-feat-item strong {
        font-size: 0.9rem;
        font-weight: 800;
      }
      .vl-feat-item p {
        margin: 0;
        font-size: 0.8rem;
        line-height: 1.45;
      }
      .vl-inline-btn {
        display: inline-block;
        padding: 1px 6px;
        border-radius: 6px;
        border: 1.5px solid #232136;
        background: #ffffff;
        color: #232136;
        font-size: 0.74rem;
        font-weight: 800;
        white-space: nowrap;
      }
      .vl-steps {
        margin: 0;
        padding: 0;
        list-style: none;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .vl-steps li {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        font-size: 0.86rem;
        line-height: 1.5;
      }
      .vl-step-num {
        flex-shrink: 0;
        width: 24px;
        height: 24px;
        border-radius: 8px;
        border: 2px solid #232136;
        background: #ffe58f;
        color: #232136;
        font-size: 0.78rem;
        font-weight: 900;
        display: grid;
        place-items: center;
        margin-top: 1px;
      }
      /* === KOTAK DUKUNGAN & MUTUALAN IG === */
      .vl-support-box {
        padding: 14px 15px;
        border-radius: 16px;
        border: 2px solid #232136;
        background: #eefcf4;
        color: #232136;
        box-shadow: 3px 4px 0 var(--shadow, #232136);
        display: flex;
        flex-direction: column;
        gap: 10px;
        text-align: center;
      }
      .vl-support-text {
        margin: 0;
        font-size: 0.84rem;
        line-height: 1.5;
      }
      .vl-support-actions {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .vl-like-btn,
      .vl-ig-btn {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 9px 15px;
        border-radius: 999px;
        border: 2px solid #232136;
        color: #232136;
        font-size: 0.84rem;
        font-weight: 800;
        text-decoration: none;
        cursor: pointer;
        box-shadow: 2px 3px 0 var(--shadow, #232136);
        transition: translate 0.12s ease, box-shadow 0.12s ease, background-color 0.2s ease;
      }
      .vl-like-btn {
        background: #fff0b8;
      }
      .vl-like-btn.is-liked {
        background: #b7f0d2;
      }
      .vl-ig-btn {
        background: #ffd6e0;
      }
      .vl-like-btn:hover,
      .vl-ig-btn:hover {
        translate: -1px -2px;
        box-shadow: 3px 4px 0 var(--shadow, #232136);
      }
      .vl-like-btn:active,
      .vl-ig-btn:active {
        translate: 1px 1px;
        box-shadow: 1px 1px 0 var(--shadow, #232136);
      }
      .vl-like-btn.is-pop {
        animation: vlThumbPop 0.34s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes vlThumbPop {
        0% { transform: scale(1); }
        45% { transform: scale(1.12) rotate(-3deg); }
        100% { transform: scale(1); }
      }
      .vl-sparkle {
        position: fixed;
        z-index: 10099;
        pointer-events: none;
        font-size: 1rem;
        animation: vlSparkleUp 0.72s ease-out forwards;
      }
      @keyframes vlSparkleUp {
        0% { opacity: 1; transform: translate(0, 0) scale(0.9); }
        100% { opacity: 0; transform: translate(var(--dx, 0px), -42px) scale(1.25); }
      }
      .vl-support-status {
        margin: -2px 0 0;
        font-size: 0.76rem;
        font-weight: 700;
        color: #2d5a42;
      }
      .vl-support-status:empty {
        display: none;
      }
      .vl-humble-note {
        margin: 0;
        font-size: 0.79rem;
        line-height: 1.45;
        opacity: 0.85;
        text-align: center;
      }
      .vl-about-foot {
        padding: 12px 20px 16px;
        border-top: 2px dashed rgba(35, 33, 54, 0.18);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
      .vl-foot-caption {
        font-size: 0.78rem;
        font-weight: 700;
        opacity: 0.82;
      }
      .vl-about-cta {
        padding: 9px 18px;
        border-radius: 999px;
        border: 2.5px solid #232136;
        background: #ffb3c6;
        color: #232136;
        font-size: 0.88rem;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 3px 4px 0 var(--shadow, #232136);
        transition: translate 0.12s ease, box-shadow 0.12s ease;
      }
      .vl-about-cta:hover {
        translate: -1px -2px;
        box-shadow: 4px 5px 0 var(--shadow, #232136);
      }
      .vl-about-cta:active {
        translate: 1px 1px;
        box-shadow: 2px 2px 0 var(--shadow, #232136);
      }
    `;
    document.head.appendChild(style);
  }

  function spawnSparkles(btn) {
    const rect = btn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + 4;
    ["👍", "✨", "💛"].forEach((emoji, i) => {
      const s = document.createElement("span");
      s.className = "vl-sparkle";
      s.textContent = emoji;
      s.style.left = `${cx - 8}px`;
      s.style.top = `${cy}px`;
      s.style.setProperty("--dx", `${(i - 1) * 26}px`);
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 760);
    });
  }

  function syncLikeUI(btn, statusEl, liked, totalCount = null, mode = "ok") {
  btn.classList.toggle("is-liked", liked);
  btn.setAttribute("aria-pressed", liked ? "true" : "false");

  const statsApi = window.VOCLAB_STATS;
  const cloudReady = statsApi && statsApi.isConfigured();
  const countText =
    totalCount !== null ? ` (${totalCount})` : cloudReady ? "" : liked ? " (1)" : "";

  btn.textContent = liked
    ? `👍 Didukung!${countText}`
    : `👍 Dukung VocLab${countText}`;

  if (mode === "error") {
    statusEl.textContent = "Lagi nggak tersambung internet — coba lagi sebentar ya.";
  } else if (liked) {
    statusEl.textContent = "Yeay, makasih banyak dukungannya! Semangat belajar bareng ya.";
  } else {
    statusEl.textContent = "";
  }
}

  function buildModal() {
    if (overlayEl) return overlayEl;
    injectStyles();

    overlayEl = document.createElement("div");
    overlayEl.className = "vl-about-overlay hidden";
    overlayEl.id = "voclab-about-modal";
    overlayEl.setAttribute("role", "dialog");
    overlayEl.setAttribute("aria-modal", "true");
    overlayEl.setAttribute("aria-labelledby", "vl-about-heading");

    overlayEl.innerHTML = `
      <div class="vl-about-card">
        <div class="vl-about-head">
          <div>
            <span class="vl-about-badge">TENTANG APP</span>
            <h2 class="vl-about-title" id="vl-about-heading">Kenalan sama VocLab, yuk!</h2>
          </div>
          <button type="button" class="vl-about-close" aria-label="Tutup penjelasan">×</button>
        </div>

        <div class="vl-about-body">
          <div class="vl-story-box">
            <p>
              Hai! <strong>VocLab</strong> adalah ruang latihan kosakata bahasa Inggris dari kata sehari-hari sampai istilah dunia IT, dibuat oleh seorang <strong>mahasiswa Sistem Informasi</strong> yang juga masih sama-sama belajar.
            </p>
            <p>
              Awalnya aplikasi ini dibuat sebagai media belajar sendiri biar menghafal nggak terasa monoton, lalu sekalian dibuka biar teman-teman yang lagi belajar juga bisa saling terbantu. Fiturnya masih sederhana banget, tapi semoga sedikit banyak bermanfaat buat perjalanan belajarmu!
            </p>
          </div>

          <section>
            <h3 class="vl-sec-title">Ada fitur apa aja di dalamnya?</h3>
            <div class="vl-feat-grid">
              <div class="vl-feat-item vl-feat-pink">
                <div class="vl-feat-top">
                  <strong>Setoran Harian</strong>
                  <span class="vl-feat-tag">DAILY</span>
                </div>
                <p>Lewat <span class="vl-inline-btn">Mulai Setoran Hari Ini →</span>, kamu bisa nyicil 5–7 kata per hari dari kosakata harian sampai <em>Data &amp; AI</em> (total 336 kata di Minggu 1–8).</p>
              </div>

              <div class="vl-feat-item vl-feat-sky">
                <div class="vl-feat-top">
                  <strong>Daily → Tech IT</strong>
                  <span class="vl-feat-tag">LEVEL UP</span>
                </div>
                <p>Buka <span class="vl-inline-btn">Pilih Level &amp; Kategori</span> untuk lihat semua kartu warna-warni yang berubah hijau saat <span class="vl-inline-btn">✓ Hafal</span>, plus filter Level, Minggu &amp; Kategori.</p>
              </div>

              <div class="vl-feat-item vl-feat-lavender">
                <div class="vl-feat-top">
                  <strong>Suara &amp; Analogi IT</strong>
                  <span class="vl-feat-tag">AUDIO</span>
                </div>
                <p>Klik <span class="vl-inline-btn">🔊</span> untuk dengar cara baca Inggrisnya (pilih suara &amp; kecepatan di <span class="vl-inline-btn">🎙️</span>), lengkap dengan kotak <strong>💡 Penjelasan tipis</strong> biar makin paham konsepnya.</p>
              </div>

              <div class="vl-feat-item vl-feat-yellow">
                <div class="vl-feat-top">
                  <strong>Recall Quiz</strong>
                  <span class="vl-feat-tag">DAY 7</span>
                </div>
                <p>Uji ingatan lewat mode <span class="vl-inline-btn">Quick Sprint</span> (maks. 15) atau <span class="vl-inline-btn">Full Recall</span> (semua kata) — tersedia pilihan ganda, isian ketik, dan campuran.</p>
              </div>

              <div class="vl-feat-item vl-feat-mint">
                <div class="vl-feat-top">
                  <strong>Arsip, Backup &amp; Pribadi</strong>
                  <span class="vl-feat-tag">BACKUP</span>
                </div>
                <p>Nggak perlu daftar email! Semua tersimpan lokal. Bisa <span class="vl-inline-btn">Export/Import (.json)</span> untuk cadangan dan nambah kata sendiri di <strong>+ Tambah Kosakata Pribadi</strong>.</p>
              </div>

              <div class="vl-feat-item vl-feat-cream">
                <div class="vl-feat-top">
                  <strong>Gelap/Terang &amp; PWA</strong>
                  <span class="vl-feat-tag">NYAMAN</span>
                </div>
                <p>Atur tampilan lewat <span class="vl-inline-btn">🌙</span>. Saat dibuka online lewat browser HP/laptop, kamu juga bisa pasang ke layar utama lewat <span class="vl-inline-btn">📲 Install</span>.</p>
              </div>
            </div>
          </section>

          <section>
            <h3 class="vl-sec-title">Cara pakainya gampang banget:</h3>
            <ol class="vl-steps">
              <li>
                <span class="vl-step-num">1</span>
                <span>Tulis nama panggilanmu lalu klik <span class="vl-inline-btn">Simpan &amp; Mulai! ★</span> — santai aja, cuma tersimpan lokal di browser ini kok.</span>
              </li>
              <li>
                <span class="vl-step-num">2</span>
                <span>Buka <strong>Setoran Harian</strong> setiap hari. Tap kartu untuk intip arti &amp; penjelasan tipisnya, klik <span class="vl-inline-btn">🔊</span> buat dengar pengucapan, lalu tandai <span class="vl-inline-btn">Ceklis Hafal</span> atau <span class="vl-inline-btn">↻ Ulang</span>.</span>
              </li>
              <li>
                <span class="vl-step-num">3</span>
                <span>Di akhir minggu (atau kapan pun siap), mampir ke <strong>Recall Quiz</strong> buat ngecek kosakata mana yang udah nempel.</span>
              </li>
              <li>
                <span class="vl-step-num">4</span>
                <span>Sesekali buka <strong>Arsip &amp; JSON</strong> → klik <span class="vl-inline-btn">Export Backup (.json)</span> biar progresmu tetap aman kalau pindah perangkat atau hapus cache browser.</span>
              </li>
            </ol>
          </section>

          <section class="vl-support-box">
            <p class="vl-support-text">
              Kalau VocLab ngebantu belajarmu, boleh kasih dukungan kecil di sini atau mampir ke Instagram buat <strong>mutualan</strong> &amp; kasih masukan!
            </p>
            <div class="vl-support-actions">
              <button type="button" class="vl-like-btn" id="vl-like-btn" aria-pressed="false">👍 Dukung VocLab</button>
              <a class="vl-ig-btn" href="${IG_URL}" target="_blank" rel="noopener noreferrer">📸 Mutualan ${IG_HANDLE}</a>
            </div>
            <p class="vl-support-status" id="vl-support-status"></p>
          </section>

          <p class="vl-humble-note">Dibuat sambil belajar &amp; masih terus disempurnakan — semangat berproses bareng ya! 🌱</p>
        </div>

        <div class="vl-about-foot">
          <span class="vl-foot-caption">Gratis, tanpa akun, simpan lokal.</span>
          <button type="button" class="vl-about-cta" id="vl-about-cta-btn">← Kembali &amp; Isi Nama</button>
        </div>
      </div>
    `;

    footerBtnEl = overlayEl.querySelector("#vl-about-cta-btn");
    const closeBtn = overlayEl.querySelector(".vl-about-close");
    const likeBtn = overlayEl.querySelector("#vl-like-btn");
    const supportStatus = overlayEl.querySelector("#vl-support-status");

    const getApi = () => window.VOCLAB_STATS;
    const refreshLikeFromCloud = async () => {
      const api = getApi();
      if (!api) {
        syncLikeUI(likeBtn, supportStatus, isLikedLocal());
        return;
      }
      const cached = api.getCached();
      syncLikeUI(
        likeBtn,
        supportStatus,
        api.getLiked(),
        api.isConfigured() ? cached.totalLikes : null
      );
      if (!api.isConfigured()) return;
      try {
        const live = await api.fetchStats();
        syncLikeUI(likeBtn, supportStatus, api.getLiked(), live.totalLikes);
      } catch {}
    };

    refreshLikeFromCloud();
    likeBtn.addEventListener("click", async () => {
      likeBtn.disabled = true;
      const api = getApi();

      if (!api) {
        const next = !isLikedLocal();
        setLikedLocal(next);
        syncLikeUI(likeBtn, supportStatus, next);
        if (next) spawnSparkles(likeBtn);
        likeBtn.disabled = false;
        return;
      }

      const res = await api.toggleLike();
      syncLikeUI(
        likeBtn,
        supportStatus,
        res.liked,
        res.cloud ? res.totalLikes : null,
        res.error ? "error" : "ok"
      );
      if (!res.error) {
        likeBtn.classList.remove("is-pop");
        void likeBtn.offsetWidth;
        likeBtn.classList.add("is-pop");
        if (res.liked) spawnSparkles(likeBtn);
      }
      likeBtn.disabled = false;
    });

    closeBtn.addEventListener("click", closeAbout);
    footerBtnEl.addEventListener("click", closeAbout);
    overlayEl.addEventListener("click", (e) => {
      if (e.target === overlayEl) closeAbout();
    });

    document.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape" && overlayEl && !overlayEl.classList.contains("hidden")) {
          e.preventDefault();
          e.stopPropagation();
          closeAbout();
        }
      },
      true
    );

    document.body.appendChild(overlayEl);
    return overlayEl;
  }

  function openAbout(source = "welcome") {
    currentSource = source;
    const modal = buildModal();
    if (footerBtnEl) {
      footerBtnEl.textContent =
        source === "welcome" ? "← Kembali & Isi Nama" : "Tutup & Lanjut Belajar ★";
    }
    const likeBtn = modal.querySelector("#vl-like-btn");
    const supportStatus = modal.querySelector("#vl-support-status");
    if (likeBtn && supportStatus) {
      const api = window.VOCLAB_STATS;
      if (api && api.isConfigured()) {
        syncLikeUI(likeBtn, supportStatus, api.getLiked(), api.getCached().totalLikes);
        api.fetchStats().then((live) => {
          syncLikeUI(likeBtn, supportStatus, api.getLiked(), live.totalLikes);
        }).catch(() => {});
      } else {
        syncLikeUI(likeBtn, supportStatus, isLikedLocal());
      }
    }
    modal.classList.remove("hidden");
  }

  function closeAbout() {
    if (!overlayEl) return;
    overlayEl.classList.add("hidden");
    if (currentSource === "welcome") {
      const nickInput = document.querySelector(
        '#nickname-input, input[placeholder*="panggilan" i], input[type="text"]'
      );
      if (nickInput && nickInput.offsetParent !== null) {
        setTimeout(() => nickInput.focus(), 60);
      }
    }
  }

  function replaceLaterButton() {
    document.querySelectorAll("button, a").forEach((el) => {
      if (el.dataset.aboutWired === "1") return;
      const text = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (!/^nanti\s*aja$/i.test(text)) return;

      el.dataset.aboutWired = "1";
      el.textContent = "Tentang VocLab";
      el.title = "Baca penjelasan aplikasi, fitur, dan cara pakainya";
      el.addEventListener(
        "click",
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          openAbout("welcome");
        },
        true
      );
    });
  }

  function attachTopbarInfoButton() {
    if (document.getElementById("btn-about-topbar")) return;
    const topbarActions = document.querySelector(".topbar-actions");
    if (!topbarActions) return;

    const infoBtn = document.createElement("button");
    infoBtn.type = "button";
    infoBtn.id = "btn-about-topbar";
    infoBtn.className = "pill-btn";
    infoBtn.title = "Tentang VocLab & cara pakai";
    infoBtn.setAttribute("aria-label", "Tentang VocLab & cara pakai");
    infoBtn.textContent = "ℹ️";
    infoBtn.addEventListener("click", () => openAbout("topbar"));

    const themeBtn = document.getElementById("btn-theme");
    if (themeBtn) topbarActions.insertBefore(infoBtn, themeBtn);
    else topbarActions.appendChild(infoBtn);
  }

  function init() {
    replaceLaterButton();
    attachTopbarInfoButton();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  const observer = new MutationObserver(() => {
    replaceLaterButton();
    attachTopbarInfoButton();
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();