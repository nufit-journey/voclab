(() => {
  // Analogi tambahan untuk istilah IT utama di Minggu 1–4 (data-vocab.js)
  const W1_W4_NOTES = {
    variable: "Ibarat toples berlabel di dapur: nama labelnya tetap, tapi isi di dalamnya bisa diganti kapan saja.",
    array: "Seperti rak sepatu bernomor 0, 1, 2, ... yang menyimpan banyak barang sejenis secara berurutan.",
    loop: "Seperti menyetel alarm ulang otomatis agar satu perintah yang sama jalan terus sampai syarat tercapai.",
    query: "Sama seperti bertanya ke pustakawan: 'Tolong carikan semua buku kategori Database terbitan 2025.'",
    bug: "Berasal dari kejadian nyata serangga yang nyelip di mesin komputer kuno — bikin hasil melenceng dari rencana.",
    deploy: "Memindahkan proyek dari laptop pribadimu ke server internet supaya bisa dibuka siapa saja.",
    schema: "Ibarat denah cetak biru lemari arsip: tabel apa saja yang ada dan kolom apa isinya.",
    "primary key": "Seperti NIK atau NIM: tiap baris wajib punya satu kode unik yang nggak boleh kembar.",
    "foreign key": "Ibarat NIM mahasiswa yang ditulis di lembar absensi agar langsung terhubung ke tabel profilnya.",
    index: "Persis daftar isi di awal buku tebal — biar komputer langsung loncat ke halaman tepat tanpa baca dari awal.",
    commit: "Seperti save point di game: menandai titik perubahan aman yang bisa ditinjau ulang kapan saja.",
    branch: "Ibarat fotokopi draf skripsi: bebas bereksperimen tanpa merusak dokumen utama yang sudah rapi.",
    merge: "Menyatukan perubahan dari cabang eksperimen kembali ke naskah utama setelah yakin beres.",
    server: "Seperti dapur restoran yang menyiapkan dan mengirim pesanan saat diminta pengunjung.",
    client: "Pengunjung (HP atau browser kamu) yang meminta data dan menampilkan hasilnya di layar.",
    protocol: "Bahasa dan tata krama baku (seperti HTTPS) agar dua komputer beda merek tetap saling paham.",
    latency: "Jeda waktu antara kamu menekan tombol Kirim sampai pesan benar-benar sampai di tujuan.",
    firewall: "Ibarat satpam gerbang komplek yang memeriksa siapa boleh masuk atau harus ditolak.",
    endpoint: "Seperti alamat loket tertentu: loket /users untuk urusan data pengguna, loket /quiz untuk soal.",
    payload: "Isi paket utamanya (data yang dikirim di dalam kardus), terpisah dari alamat pengirim di label luar.",
    cache: "Meja kecil di sebelahmu untuk menaruh alat yang paling sering dipakai agar tak bolak-balik ke gudang.",
    cookie: "Seperti kartu nomor meja tipis yang mengingat pilihanmu (misal mode gelap) saat mampir lagi.",
    asynchronous: "Seperti pesan kopi di kasir lalu duduk main HP — tak perlu diam mematung menunggu kopi matang.",
    callback: "Nomor telepon yang kamu titipkan ke kasir: 'Telepon balik aku ya kalau pesanannya sudah jadi.'",
    authentication: "Tahap mengecek siapa dirimu (KTP/login) — memastikan kamu memang pemilik akun asli.",
    authorization: "Tahap mengecek izin apa yang boleh dibuka (apakah boleh mengedit atau cuma boleh baca).",
    encryption: "Menulis surat pakai sandi rahasia yang cuma bisa dibuka oleh pemilik kunci pasangannya.",
    token: "Seperti gelang tiket masuk wahana: cukup ditunjukkan sekali tanpa harus beli ulang tiap naik.",
    sanitize: "Mencuci bersih teks input pengguna agar tidak ada kode nakal yang ikut terselip masuk.",
    framework: "Ibarat rumah rangka jadi: tata ruangnya sudah diatur, kamu tinggal mengisi fitur dan dekorasi.",
    library: "Seperti membeli satu alat siap pakai (misal mixer) untuk mempercepat satu tugas tertentu.",
    dependency: "Daftar bahan luar yang dibutuhkan proyekmu supaya bisa berjalan lancar.",
    refactor: "Merapikan kamar tanpa membuang barang: tampilan luar dan hasilnya sama, tapi dalamnya jauh lebih lega.",
    immutable: "Seperti tulisan pakai pulpen permanen — kalau mau ubah, tulis salinan barunya, bukan dicoret di tempat.",
    deprecated: "Fitur bertanda 'akan segera ditutup' — masih jalan sekarang, tapi sebaiknya mulai pindah ke penggantinya.",
    fallback: "Ban serep cadangan yang otomatis dipakai kalau pilihan utamamu mendadak gagal dimuat.",
    exception: "Alarm peringatan khusus saat kondisi aneh terjadi agar aplikasi bisa menangani rapi tanpa langsung mati.",
    threshold: "Garis batas pemicu: begitu melewati angka ini, aturan otomatis langsung aktif.",
    overhead: "Biaya tenaga ekstra (memori/waktu) yang terpakai hanya untuk menyiapkan suatu proses.",
    "stack trace": "Jejak remah roti dari baris kode yang langsung menunjukkan titik persis sumber error bermula.",
  };

  function buildNotesMap() {
    const map = { ...W1_W4_NOTES };
    if (typeof VOCAB_BANK !== "undefined" && Array.isArray(VOCAB_BANK)) {
      VOCAB_BANK.forEach((item) => {
        if (item && item.word && item.note) {
          map[item.word.trim().toLowerCase()] = item.note;
        }
      });
    }
    return map;
  }

  let notesMap = buildNotesMap();

  function getNote(word) {
    const key = String(word || "").trim().toLowerCase();
    if (!key) return "";
    if (!notesMap[key]) notesMap = buildNotesMap();
    return notesMap[key] || "";
  }

  function createNoteEl(text, idAttr = "", wordKey = "") {
    const p = document.createElement("p");
    p.className = "vocab-note-box";
    if (idAttr) p.id = idAttr;
    if (wordKey) p.dataset.word = wordKey;
    const label = document.createElement("strong");
    label.textContent = "💡 Penjelasan tipis: ";
    const body = document.createElement("span");
    body.textContent = text;
    p.append(label, body);
    return p;
  }

  function attachListNotes() {
    document.querySelectorAll(".vocab-card").forEach((card) => {
      if (card.dataset.noteAttached === "1") return;
      const wordEl = card.querySelector(".vocab-word");
      const meaningText = card.querySelector(".meaning-text");
      if (!wordEl || !meaningText) return;

      card.dataset.noteAttached = "1";
      const note = getNote(wordEl.textContent);
      if (!note) return;
      meaningText.appendChild(createNoteEl(note));
    });
  }

  function syncFocusNote() {
    const focusWord = document.getElementById("focus-word");
    const box = document.getElementById("focus-meaning-box");
    if (!focusWord || !box) return;

    const word = focusWord.textContent.trim().toLowerCase();
    const existing = document.getElementById("focus-vocab-note");
    if (existing && existing.dataset.word === word) return;
    if (existing) existing.remove();

    const note = getNote(word);
    if (note) box.appendChild(createNoteEl(note, "focus-vocab-note", word));
  }

  function syncFeedbackNote() {
    const answerEl = document.getElementById("feedback-answer");
    const box = document.getElementById("quiz-feedback");
    if (!answerEl || !box) return;

    const word = answerEl.textContent.split(" = ")[0].trim().toLowerCase();
    const existing = document.getElementById("feedback-vocab-note");
    if (existing && existing.dataset.word === word) return;
    if (existing) existing.remove();

    const note = getNote(word);
    if (note) box.appendChild(createNoteEl(note, "feedback-vocab-note", word));
  }

  function runAll() {
    attachListNotes();
    syncFocusNote();
    syncFeedbackNote();
  }

  runAll();

  let queued = false;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      runAll();
    });
  });

  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
})();