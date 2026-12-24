(() => {
  if (window.__voclabPwaInit) return;
  window.__voclabPwaInit = true;

  const canUseSW =
    "serviceWorker" in navigator &&
    (location.protocol === "https:" ||
      location.hostname === "localhost" ||
      location.hostname === "127.0.0.1");

  if (canUseSW) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch((err) => {
        console.warn("Service Worker belum aktif:", err);
      });
    });
  }

  function isInstalledApp() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.navigator.standalone === true
    );
  }

  let deferredPrompt = null;
  let installBtn = null;
  let guideModal = null;

  function injectStyles() {
    if (document.getElementById("voclab-pwa-style")) return;
    const style = document.createElement("style");
    style.id = "voclab-pwa-style";
    style.textContent = `
      .btn-install-pwa {
        background: var(--mint, #b7f0d2) !important;
        color: #232136 !important;
        white-space: nowrap;
        font-weight: 800;
      }
      .btn-install-pwa.hidden {
        display: none !important;
      }
      .vl-install-overlay {
        position: fixed;
        inset: 0;
        z-index: 10060;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: rgba(23, 22, 37, 0.56);
        backdrop-filter: blur(4px);
      }
      .vl-install-overlay.hidden {
        display: none !important;
      }
      .vl-install-card {
        width: min(420px, calc(100vw - 24px));
        padding: 18px 20px;
        border-radius: 20px;
        border: 2.5px solid var(--border, #232136);
        background: var(--surface, #fffaf3);
        color: var(--ink, #232136);
        box-shadow: 6px 7px 0 var(--shadow, #232136);
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .vl-install-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .vl-install-head h3 {
        margin: 0;
        font-size: 1.08rem;
        font-weight: 900;
      }
      .vl-install-x {
        width: 32px;
        height: 32px;
        border-radius: 10px;
        border: 2px solid #232136;
        background: #ffb3c6;
        color: #232136;
        font-size: 1.15rem;
        font-weight: 800;
        cursor: pointer;
      }
      .vl-install-box {
        padding: 12px 14px;
        border-radius: 14px;
        border: 2px solid #232136;
        background: #eefcf4;
        color: #232136;
        font-size: 0.86rem;
        line-height: 1.55;
      }
      .vl-install-box ol {
        margin: 6px 0 0;
        padding-left: 18px;
      }
      .vl-install-box li + li {
        margin-top: 4px;
      }
      .vl-install-ok {
        align-self: flex-end;
        padding: 8px 16px;
        border-radius: 999px;
        border: 2px solid #232136;
        background: #ffe58f;
        color: #232136;
        font-size: 0.85rem;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 2px 3px 0 var(--shadow, #232136);
      }
      @media (max-width: 480px) {
        .btn-install-pwa {
          padding-inline: 10px;
          font-size: 0.78rem;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function getInstallStepsHtml() {
    const ua = navigator.userAgent || "";
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isAndroid = /Android/i.test(ua);
    const isLocalFile = location.protocol === "file:";

    if (isLocalFile) {
      return `
        <strong>Web masih dibuka dari file lokal laptop.</strong>
        <p style="margin:6px 0 0">Supaya bisa dipasang ke layar utama HP &amp; laptop, buka lewat alamat online <strong>Vercel (https://...)</strong> setelah di-deploy ya.</p>
      `;
    }

    if (isIOS) {
      return `
        <strong>Cara pasang di iPhone / iPad (Safari):</strong>
        <ol>
          <li>Ketuk ikon <strong>Share</strong> (kotak dengan panah ke atas).</li>
          <li>Gulir ke bawah lalu pilih <strong>Add to Home Screen</strong> (Tambahkan ke Layar Utama).</li>
          <li>Ketuk <strong>Add</strong> di pojok kanan atas.</li>
        </ol>
      `;
    }

    if (isAndroid) {
      return `
        <strong>Cara pasang di Android (Chrome):</strong>
        <ol>
          <li>Ketuk ikon titik tiga (<strong>⋮</strong>) di pojok kanan atas browser.</li>
          <li>Pilih <strong>Install aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.</li>
          <li>Konfirmasi <strong>Install</strong> — ikon VocLab langsung muncul di layar HP!</li>
        </ol>
      `;
    }

    return `
      <strong>Cara pasang di Laptop (Chrome / Edge):</strong>
      <ol>
        <li>Lihat ikon <strong>Install / komputer bertanda panah</strong> di ujung kanan kolom alamat browser.</li>
        <li>Atau buka menu (<strong>⋮</strong>) → <strong>Install VocLab / Save and share</strong>.</li>
        <li>Klik <strong>Install</strong> agar VocLab bisa dibuka seperti aplikasi mandiri!</li>
      </ol>
    `;
  }

  function openGuideModal() {
    injectStyles();
    if (!guideModal) {
      guideModal = document.createElement("div");
      guideModal.className = "vl-install-overlay hidden";
      guideModal.setAttribute("role", "dialog");
      guideModal.setAttribute("aria-modal", "true");
      guideModal.innerHTML = `
        <div class="vl-install-card">
          <div class="vl-install-head">
            <h3>📲 Pasang VocLab</h3>
            <button type="button" class="vl-install-x" aria-label="Tutup panduan">×</button>
          </div>
          <div class="vl-install-box" id="vl-install-steps"></div>
          <button type="button" class="vl-install-ok">Sip, Mengerti!</button>
        </div>
      `;

      const close = () => guideModal.classList.add("hidden");
      guideModal.querySelector(".vl-install-x").addEventListener("click", close);
      guideModal.querySelector(".vl-install-ok").addEventListener("click", close);
      guideModal.addEventListener("click", (e) => {
        if (e.target === guideModal) close();
      });
      document.body.appendChild(guideModal);
    }

    const stepsEl = guideModal.querySelector("#vl-install-steps");
    if (stepsEl) stepsEl.innerHTML = getInstallStepsHtml();
    guideModal.classList.remove("hidden");
  }

  function placeInstallButton() {
    if (isInstalledApp()) {
      if (installBtn) installBtn.classList.add("hidden");
      return;
    }

    const topbarActions = document.querySelector(".topbar-actions");
    if (!topbarActions) return;

    injectStyles();

    if (!installBtn) {
      installBtn = document.createElement("button");
      installBtn.type = "button";
      installBtn.id = "btn-install-app";
      installBtn.className = "pill-btn btn-install-pwa";
      installBtn.textContent = "📲 Install";
      installBtn.title = "Pasang VocLab ke layar utama";
      installBtn.setAttribute("aria-label", "Pasang VocLab ke layar utama");

      installBtn.addEventListener("click", async () => {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          try {
            const choice = await deferredPrompt.userChoice;
            if (choice && choice.outcome === "accepted") {
              installBtn.classList.add("hidden");
            }
          } catch {}
          deferredPrompt = null;
        } else {
          openGuideModal();
        }
      });
    }

    // Taruh tepat di sebelah kiri tombol nama pengguna
    const nickBtn =
      document.getElementById("btn-nickname") ||
      Array.from(topbarActions.children).find(
        (el) => el !== installBtn && /✎/.test(el.textContent || "")
      );

    if (nickBtn && nickBtn.parentNode === topbarActions) {
      if (installBtn.nextSibling !== nickBtn) {
        topbarActions.insertBefore(installBtn, nickBtn);
      }
    } else if (installBtn.parentNode !== topbarActions) {
      topbarActions.prepend(installBtn);
    }

    installBtn.classList.remove("hidden");
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    placeInstallButton();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    if (installBtn) installBtn.classList.add("hidden");
  });

  const displayMq = window.matchMedia("(display-mode: standalone)");
  if (displayMq && typeof displayMq.addEventListener === "function") {
    displayMq.addEventListener("change", () => placeInstallButton());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", placeInstallButton);
  } else {
    placeInstallButton();
  }
})();