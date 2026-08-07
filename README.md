# 🏛️ FasumCare — Website Pelaporan Fasilitas Umum Rusak

**FasumCare** adalah platform berbasis web yang dirancang untuk memudahkan masyarakat dalam melaporkan kerusakan fasilitas umum di sekitar mereka, sekaligus menyediakan portal manajemen pengaduan bagi tim Customer Service (CS) / Administrator.

---

## ✨ Fitur Utama

### 👥 Portal Masyarakat / Pelapor (`index.html`)
- 📋 **Formulir Pelaporan**: Pengisian laporan kerusakan fasilitas umum secara langsung dan responsif.
- 📍 **Lokasi & Deskripsi**: Penginputan rincian kerusakan dan lokasi kejadian secara akurat.
- 📱 **Desain Mobile-Friendly**: Tampilan web yang nyaman diakses melalui smartphone maupun PC.

### 🛡️ Portal Customer Service / Admin (`cs.html` & `cs-login.html`)
- 🔐 **Autentikasi Petugas**: Halaman login aman khusus untuk tim pengelola/CS.
- 📊 **Dashboard Manajemen Laporan**: Melihat, memverifikasi, dan memperbarui status penanganan laporan masuk dari warga secara *real-time*.

---

## 🛠️ Teknologi yang Digunakan

- **Frontend**: HTML5, Vanilla CSS3 (`shared.css`, `styles.css`)
- **Logic & Scripting**: Vanilla JavaScript (`app.js`, `cs.js`)

---

## 📁 Struktur Folder Proyek

```text
FasumCare/
└── Aplikasi Pelaporan Fasilitas Umum Rusak/
    ├── index.html        # Halaman utama pelaporan publik
    ├── app.js            # Logika formulir pelaporan masyarakat

    🚀 Cara Menjalankan
Clone repository ini:
bash
git clone https://github.com/avnn1/FasumCare.git
Buka folder Aplikasi Pelaporan Fasilitas Umum Rusak.
Buka file index.html di browser pilihan Anda untuk mengakses portal masyarakat.
Buka file cs-login.html untuk mengakses portal login petugas CS.
    ├── cs-login.html     # Halaman login portal CS / Admin
    ├── cs.html           # Dashboard manajemen laporan CS
    ├── cs.js             # Logika pengelolaan & status laporan CS
    ├── shared.css        # Styling umum / komponen global
    └── styles.css        # Styling spesifik tampilan web
