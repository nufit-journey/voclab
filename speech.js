(() => {
  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  const PREF_KEY = "vocab_voice_pref_v1";
  let activeBtn = null;

  function loadPref() {
    try {
      const raw = localStorage.getItem(PREF_KEY);
      if (!raw) return { voiceURI: "", rate: 0.9 };
      const parsed = JSON.parse(raw);
      return {
        voiceURI: typeof parsed.voiceURI === "string" ? parsed.voiceURI : "",
        rate: Number(parsed.rate) > 0 ? Number(parsed.rate) : 0.9,
      };
    } catch {
      return { voiceURI: "", rate: 0.9 };
    }
  }

  let pref = loadPref();

  function savePref() {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(pref));
    } catch {}
  }

  function scoreVoice(v) {
    const name = String(v.name || "").toLowerCase();
    const lang = String(v.lang || "").toLowerCase();
    let score = 0;

    // Prioritas tertinggi: suara Natural / Online / Google
    if (/online.*natural|natural.*online/.test(name)) score += 120;
    else if (/natural/.test(name)) score += 100;

    if (/google us english/.test(name)) score += 95;
    else if (/google uk english female/.test(name)) score += 90;
    else if (/google uk english/.test(name)) score += 88;
    else if (/google/.test(name)) score += 75;

    if (/aria|jenny|ava|emma|andrew|sonia|libby|samantha|serena|daniel|karen|moira/.test(name)) {
      score += 45;
    }

    if (lang === "en-us") score += 12;
    else if (lang === "en-gb") score += 10;

    if (!v.localService) score += 8;

    // Turunkan prioritas suara desktop lama yang cenderung kaku
    if (/desktop|zira|david|mark|hazel|susan|george/.test(name)) score -= 60;

    return score;
  }

  function getEnglishVoices() {
    if (!synth) return [];
    return synth
      .getVoices()
      .filter((v) => /^en([-_]|$)/i.test(v.lang))
      .sort((a, b) => scoreVoice(b) - scoreVoice(a));
  }

  function getSelectedVoice() {
    const enVoices = getEnglishVoices();
    if (!enVoices.length) return null;

    if (pref.voiceURI) {
      const saved = enVoices.find((v) => v.voiceURI === pref.voiceURI);
      if (saved) return saved;
    }
    return enVoices[0];
  }

  function clearActiveBtn() {
    if (activeBtn) {
      activeBtn.classList.remove("is-speaking");
      activeBtn.textContent = "🔊";
      activeBtn = null;
    }
  }

  function speakText(text, btn, overrideRate) {
    const clean = String(text || "").trim();
    if (!clean) return;

    if (!synth) {
      alert("Browser ini belum mendukung fitur suara otomatis (Web Speech API).");
      return;
    }

    if (activeBtn === btn && synth.speaking) {
      synth.cancel();
      clearActiveBtn();
      return;
    }

    synth.cancel();
    clearActiveBtn();

    const voice = getSelectedVoice();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = voice ? voice.lang : "en-US";
    utter.rate = overrideRate || pref.rate || 0.9;
    utter.pitch = 1;
    if (voice) utter.voice = voice;

    utter.onstart = () => {
      activeBtn = btn || null;
      if (activeBtn) {
        activeBtn.classList.add("is-speaking");
        activeBtn.textContent = "🔉";
      }
    };
    utter.onend = clearActiveBtn;
    utter.onerror = clearActiveBtn;

    synth.speak(utter);
  }

  function createSpeakButton(getText, extraClass = "") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `btn-speak ${extraClass}`.trim();
    btn.title = "Dengar pengucapan Inggris";
    btn.setAttribute("aria-label", "Dengar pengucapan Inggris");
    btn.textContent = "🔊";
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      speakText(getText(), btn);
    });
    return btn;
  }

  function attachToElement(el, getText, mode = "list") {
    if (!el || el.dataset.speakAttached === "1") return;
    const parent = el.parentNode;
    if (!parent) return;
    el.dataset.speakAttached = "1";

    const btn = createSpeakButton(getText, mode === "focus" ? "btn-speak-focus" : "");
    const row = document.createElement("div");
    row.className = mode === "focus" ? "word-speak-row word-speak-row-focus" : "word-speak-row";
    parent.insertBefore(row, el);
    row.appendChild(el);
    row.appendChild(btn);
  }

  function scanAndAttach() {
    document.querySelectorAll(".vocab-word").forEach((el) => {
      attachToElement(el, () => el.textContent.trim(), "list");
    });

    const focusWord = document.getElementById("focus-word");
    if (focusWord) {
      attachToElement(focusWord, () => focusWord.textContent.trim(), "focus");
    }

    const feedbackAnswer = document.getElementById("feedback-answer");
    if (feedbackAnswer) {
      attachToElement(
        feedbackAnswer,
        () => feedbackAnswer.textContent.split(" = ")[0].trim(),
        "list"
      );
    }
  }

  // === PANEL PENGATURAN SUARA (INJECT OTOMATIS, TANPA EDIT HTML/CSS) ===
  function injectVoicePanelStyles() {
    if (document.getElementById("speech-picker-style")) return;
    const style = document.createElement("style");
    style.id = "speech-picker-style";
    style.textContent = `
      .voice-panel {
        position: fixed;
        top: 72px;
        right: 16px;
        width: min(300px, calc(100vw - 32px));
        padding: 14px;
        border-radius: 16px;
        border: 2.5px solid var(--border, #232136);
        background: var(--surface, #ffffff);
        color: var(--ink, #232136);
        box-shadow: 5px 6px 0 var(--shadow, #232136);
        z-index: 999;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .voice-panel.hidden { display: none; }
      .voice-panel-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-weight: 800;
        font-size: 0.95rem;
      }
      .voice-close-btn {
        border: 2px solid var(--border, #232136);
        background: var(--pink, #ffb3c6);
        color: var(--ink, #232136);
        border-radius: 8px;
        width: 28px;
        height: 28px;
        cursor: pointer;
        font-weight: 800;
      }
      .voice-field-label {
        font-size: 0.78rem;
        font-weight: 700;
        margin-bottom: -4px;
      }
      .voice-select {
        width: 100%;
        padding: 8px 10px;
        border-radius: 10px;
        border: 2px solid var(--border, #232136);
        background: var(--surface, #ffffff);
        color: var(--ink, #232136);
        font-size: 0.85rem;
      }
      .voice-speed-row {
        display: flex;
        gap: 6px;
      }
      .voice-speed-btn {
        flex: 1;
        padding: 6px 4px;
        border-radius: 10px;
        border: 2px solid var(--border, #232136);
        background: var(--surface, #ffffff);
        color: var(--ink, #232136);
        font-size: 0.78rem;
        font-weight: 700;
        cursor: pointer;
      }
      .voice-speed-btn.active {
        background: var(--yellow, #ffe58f);
      }
      .voice-test-btn {
        width: 100%;
        padding: 8px 12px;
        border-radius: 10px;
        border: 2px solid var(--border, #232136);
        background: var(--mint, #b7f0d2);
        color: #232136;
        font-weight: 800;
        font-size: 0.85rem;
        cursor: pointer;
        box-shadow: 2px 3px 0 var(--shadow, #232136);
      }
      .voice-test-btn:active {
        translate: 1px 1px;
        box-shadow: 1px 1px 0 var(--shadow, #232136);
      }
      .voice-tip {
        margin: 0;
        font-size: 0.73rem;
        line-height: 1.4;
        opacity: 0.82;
      }
    `;
    document.head.appendChild(style);
  }

  let voiceSelectEl = null;
  let speedBtns = [];

  function populateVoices() {
    if (!voiceSelectEl) return;
    const voices = getEnglishVoices();
    voiceSelectEl.innerHTML = "";

    if (!voices.length) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "Memuat suara Inggris...";
      voiceSelectEl.appendChild(opt);
      return;
    }

    const activeVoice = getSelectedVoice();
    voices.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v.voiceURI;
      const cleanName = v.name.replace(/^Microsoft\s+/i, "").replace(/\s*-\s*English.*$/i, "");
      const tag = /natural|google/i.test(v.name) ? "★ " : "";
      opt.textContent = `${tag}${cleanName} (${v.lang})`;
      if (activeVoice && v.voiceURI === activeVoice.voiceURI) opt.selected = true;
      voiceSelectEl.appendChild(opt);
    });
  }

  function syncSpeedButtons() {
    speedBtns.forEach((btn) => {
      btn.classList.toggle("active", Math.abs(Number(btn.dataset.rate) - pref.rate) < 0.02);
    });
  }

  function setupVoiceControls() {
    if (!synth || document.getElementById("btn-voice-settings")) return;
    const topbarActions = document.querySelector(".topbar-actions");
    if (!topbarActions) return;

    injectVoicePanelStyles();

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.id = "btn-voice-settings";
    toggleBtn.className = "pill-btn";
    toggleBtn.title = "Pilih suara & kecepatan pengucapan";
    toggleBtn.setAttribute("aria-label", "Pengaturan suara pengucapan");
    toggleBtn.textContent = "🎙️";

    const themeBtn = document.getElementById("btn-theme");
    if (themeBtn) topbarActions.insertBefore(toggleBtn, themeBtn);
    else topbarActions.appendChild(toggleBtn);

    const panel = document.createElement("div");
    panel.className = "voice-panel hidden";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Pengaturan Suara Pengucapan");

    const head = document.createElement("div");
    head.className = "voice-panel-head";
    const title = document.createElement("span");
    title.textContent = "🎙️ Pilih Suara Inggris";
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "voice-close-btn";
    closeBtn.textContent = "×";
    closeBtn.setAttribute("aria-label", "Tutup pengaturan suara");
    head.append(title, closeBtn);

    const vLabel = document.createElement("label");
    vLabel.className = "voice-field-label";
    vLabel.textContent = "Suara (tanda ★ paling jernih)";
    vLabel.setAttribute("for", "voice-select-dropdown");

    voiceSelectEl = document.createElement("select");
    voiceSelectEl.id = "voice-select-dropdown";
    voiceSelectEl.className = "voice-select";
    voiceSelectEl.addEventListener("change", () => {
      pref.voiceURI = voiceSelectEl.value;
      savePref();
      speakText("layout, database, deploy", null);
    });

    const sLabel = document.createElement("div");
    sLabel.className = "voice-field-label";
    sLabel.textContent = "Kecepatan baca";

    const sRow = document.createElement("div");
    sRow.className = "voice-speed-row";
    speedBtns = [
      { rate: 0.72, label: "Pelan" },
      { rate: 0.9, label: "Normal" },
      { rate: 1.05, label: "Cepat" },
    ].map((item) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "voice-speed-btn";
      b.dataset.rate = String(item.rate);
      b.textContent = item.label;
      b.addEventListener("click", () => {
        pref.rate = item.rate;
        savePref();
        syncSpeedButtons();
        speakText("Hello, let's practice!", null);
      });
      sRow.appendChild(b);
      return b;
    });

    const testBtn = document.createElement("button");
    testBtn.type = "button";
    testBtn.className = "voice-test-btn";
    testBtn.textContent = "▶ Tes Suara";
    testBtn.addEventListener("click", () => {
      speakText("Cache, query, and deploy. Keep learning!", null);
    });

    const tip = document.createElement("p");
    tip.className = "voice-tip";
    tip.textContent =
      "Tips: suara bertanda ★ (Google di Chrome / Natural di Edge) jauh lebih jernih saat ada internet.";

    panel.append(head, vLabel, voiceSelectEl, sLabel, sRow, testBtn, tip);
    document.body.appendChild(panel);

    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      populateVoices();
      syncSpeedButtons();
      panel.classList.toggle("hidden");
    });

    closeBtn.addEventListener("click", () => panel.classList.add("hidden"));
    panel.addEventListener("click", (e) => e.stopPropagation());
    document.addEventListener("click", () => panel.classList.add("hidden"));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") panel.classList.add("hidden");
    });

    populateVoices();
    syncSpeedButtons();
  }

  if (synth && "onvoiceschanged" in synth) {
    synth.onvoiceschanged = () => {
      populateVoices();
    };
  }

  window.speakWord = speakText;
  scanAndAttach();
  setupVoiceControls();

  let queued = false;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      scanAndAttach();
    });
  });

  observer.observe(document.body, { childList: true, subtree: true });
})();