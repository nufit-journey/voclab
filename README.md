# VocLab ★

Ruang latihan kosakata bahasa Inggris dari **Daily Basic** hingga istilah dunia **IT**, hadir dengan tampilan *manga pastel* yang ringan, bebas login, bisa dipakai offline (PWA), dan dirancang agar proses menghafal tidak terasa monoton.

---

## Tentang Proyek

**VocLab** berawal dari kebutuhan pribadi saya sebagai mahasiswa Sistem Informasi yang juga masih terus belajar—baik bahasa Inggris teknis maupun pengembangan web. Daripada menghafal lewat daftar teks kaku, saya membuat media belajar sederhana berupa kartu interaktif berkonsep setoran harian, lalu membukanya agar teman-teman lain yang sedang belajar juga bisa saling terbantu.

Aplikasi ini menggunakan pendekatan **local-first**: tanpa perlu daftar email atau kata sandi. Cukup isi nama panggilan, belajar rutin 5–7 kata per hari, dan simpan cadangan progres secara mandiri dalam format `.json`.

---

## Fitur Utama

- **Setoran Harian (`setoran.html`)** — Mencicil 5–7 kata per hari dari kosakata dasar sampai istilah *Data & AI*. Ketuk kartu untuk mengintip arti, lalu tandai **Ceklis Hafal** atau **Ulang**.
- **Daily → Tech IT (`levelup.html`)** — Daftar lengkap 336 kosakata dengan kartu yang berubah warna saat sudah dihafal, dilengkapi filter berdasarkan **Level**, **Minggu (1–8)**, dan **Kategori**.
- **Pengucapan Audio (`speech.js`)** — Integrasi *Web Speech API* lewat ikon `🔊` di setiap kartu. Pengguna bisa membuka menu `🎙️` untuk memilih suara Inggris paling jernih (mengutamakan suara *Natural* / *Google*), mengatur kecepatan baca (*Pelan / Normal / Cepat*), dan mencoba tes suara.
- **Penjelasan Tipis / Analogi IT (`vocab-notes.js`)** — Catatan analogi sehari-hari yang ikut tampil saat arti kartu dibuka agar istilah teknis lebih mudah dipahami, bukan sekadar dihafal.
- **Recall Quiz (`recall.html`)** — Uji ingatan mingguan lewat mode **Quick Sprint** (maks. 15 soal) atau **Full Recall** (seluruh kata), dengan pilihan ganda, isian ketik, dan campuran.
- **Arsip, Backup JSON & Kosakata Pribadi (`arsip.html`)** — Mendukung **Export / Import (`.json`)**, fitur bagikan backup di perangkat mobile, serta form **+ Tambah Kosakata Pribadi** yang otomatis ikut masuk ke kuis dan cadangan.
- **Mode Gelap / Terang & PWA** — Pengaturan tema lewat `🌙`, *Service Worker* (`voclab-v2`) untuk akses offline, serta tombol `📲 Install` di sebelah nama pengguna bagi pengunjung yang belum memasang aplikasi ke layar utama.
- **Modal Tentang & Statistik Real-Time (`about.js`, `stats.js`)** — Halaman pengenalan aplikasi dan cara pakai, tautan sosial, serta penghitung **Jejak Pengguna** dan tombol **`👍 Dukung VocLab`** yang terhubung ke Firebase Firestore secara ringan via REST API.

---

## Kurikulum Kosakata (336 Kata / 8 Minggu)

| Minggu | Fokus Materi | Jumlah Kata |
| :--- | :--- | :---: |
| Minggu 1–4 | Kosakata Harian, Kampus, Digital, Database, Git, API, Keamanan & Dasar Pemrograman | 168 |
| Minggu 5 | OOP, Struktur Data & Algoritma Dasar | 42 |
| Minggu 6 | Rekayasa Perangkat Lunak (RPL), Agile & Testing | 42 |
| Minggu 7 | Terminal, Linux, Hosting & Cloud Dasar | 42 |
| Minggu 8 | Data Analysis, Statistika & AI Prompting | 42 |
| **Total** | **Belum termasuk kosakata tambahan pribadi pengguna** | **336** |

---

## Teknologi yang Digunakan

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (tanpa *framework* atau proses *build*)
- **Audio:** Web Speech API (`speechSynthesis`)
- **Penyimpanan Lokal:** `localStorage` & ekspor/impor berkas JSON
- **Offline & Instalasi:** Web App Manifest (`manifest.json`) & Service Worker (`sw.js`)
- **Analitik Ringan:** Firebase Firestore (REST API + Security Rules)
- **Hosting & Deployment:** GitHub & Vercel

---

## Struktur Berkas

```text
voclab/
├── index.html            # Halaman beranda & welcome nama panggilan
├── style.css             # Tema manga pastel, dark mode & responsif
├── app.js                # Logika beranda & manajemen state utama
├── setoran.html / .js    # Mode setoran harian (5–7 kata/hari)
├── levelup.html / .js    # Katalog kosakata & filter Level/Minggu/Kategori
├── recall.html / .js     # Kuis recall mingguan
├── arsip.html / .js      # Statistik lokal, Export/Import JSON & kata pribadi
├── data-vocab.js         # Bank kosakata Minggu 1–4 (168 kata)
├── data-vocab-extra.js   # Bank kosakata Minggu 5–8 + analogi IT (168 kata)
├── vocab-notes.js        # Plugin tampilan kotak "Penjelasan tipis"
├── speech.js             # Pengucapan suara & panel pemilihan voice
├── about.js              # Modal Tentang VocLab, panduan pakai & tombol dukungan
├── stats.js              # Integrasi REST API Firebase Firestore
├── pwa.js                # Registrasi Service Worker & tombol/panduan Install
├── sw.js                 # Service Worker untuk cache offline
├── manifest.json         # Konfigurasi identitas & ikon PWA
├── icon-192.png          # Ikon aplikasi 192×192
├── icon-512.png          # Ikon aplikasi 512×512
└── README.md             # Dokumentasi proyek
```

---

## Cara Menjalankan Secara Lokal

Proyek ini tidak memerlukan `npm install` maupun tahap *build*.

```bash
git clone [https://github.com/nufit-journey/voclab.git](https://github.com/nufit-journey/voclab.git)
cd voclab
```

Buka folder proyek di **VS Code**, lalu jalankan menggunakan ekstensi **Live Server** (klik `Go Live` pada `index.html`) agar fitur *Service Worker* dan *fetch* statistik berjalan normal.

> **Catatan Firebase:** Jika ingin memakai penghitung dukungan dan pengunjung sendiri, buat project baru di Firebase Console dengan Firestore Database berisi dokumen `stats/global` (dua field bertipe `int64`: `totalLikes` dan `totalUsers`), terapkan *Security Rules* yang membatasi perubahan hanya sebesar `±1` / `+1`, lalu sesuaikan nilai `FIREBASE_PROJECT_ID` di dalam `stats.js`.

---

## Cara Memasang ke Layar Utama (PWA)

Setelah dibuka melalui alamat web `https://`:
- **Android (Chrome) & Laptop (Chrome / Edge):** Klik tombol **`📲 Install`** di samping nama panggilan, atau buka menu browser (`⋮`) → **Install aplikasi / Tambahkan ke layar utama**.
- **iPhone / iPad (Safari):** Ketuk ikon **Share** → pilih **Add to Home Screen**.

---

## Privasi Data

- **100% lokal di browser:** Nama panggilan, progres hafalan, streak, riwayat kuis, dan kosakata pribadi tidak pernah dikirim ke server.
- **Analitik anonim saja:** Firebase Firestore hanya menyimpan dua angka agregat global (`totalUsers` dan `totalLikes`).

---

## Rencana Pengembangan

- Penambahan bank kosakata lanjutan & kategori spesialisasi baru
- Opsi berbagi ringkasan pencapaian belajar mingguan
- Penyesuaian visual dan peningkatan aksesibilitas lintas perangkat

---

## Pembuat

Dibuat sambil belajar oleh **Nurul Fitri Hidayah** (Mahasiswa Sistem Informasi).

- GitHub: [nufit-journey](https://github.com/nufit-journey)
- Instagram: [@nuruulfh_](https://www.instagram.com/nuruulfh_/)

Masih sederhana dan terus disempurnakan — semoga bermanfaat buat perjalanan belajarmu!
