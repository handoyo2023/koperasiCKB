# Fase 1: Landing Page

## Status

Selesai untuk baseline awal.

## Isi Implementasi

- Scaffold `frontend` memakai React + Vite.
- Tailwind CSS dikonfigurasi.
- React Router dipasang untuk halaman publik.
- Icon memakai `lucide-react`.
- Aset referensi dari `REFERENCE/astra/assets` disalin ke `frontend/public/images`.
- Logo koperasi dari `REFERENCE/logo koperasi ckb.jpg` disalin ke `frontend/public/images`.
- Aset CKB dari `REFERENCE` dipasang ke halaman publik: poster identitas, profil badan usaha, sejarah, visi misi, simpan pinjam, dan pasar murah.

## Halaman Publik

- `/`
- `/tentang`
- `/layanan`
- `/produk`
- `/jasa-outsource`
- `/struktur-organisasi`
- `/faq`
- `/kontak`
- `/login`

## Halaman Admin Prototype

- `/admin`
- `/admin/cms`
- `/admin/produk`

Admin prototype sudah tersambung ke API PHP sementara dan MySQL `ckbweb`, sehingga data CMS dan produk tersimpan permanen.

Contoh produk yang sudah disiapkan:

- Buah Alpukat Mentega
- Motor Listrik Yadea

## Catatan

- Halaman login sudah menjadi form aktif untuk auth sementara Fase 2. Implementasi final mengikuti mekanisme auth backend aktif, tanpa asumsi migrasi ke Laravel.
- Konten struktur organisasi dan kontak masih placeholder, siap diganti dengan data resmi.
- Modul jasa outsource baru berupa landing/content section. Detail bisnis akan dianalisis dari `CKBSYS` sebelum implementasi modul backend.
- Materi profil, sejarah, dan visi misi masih berupa gambar referensi. Langkah berikutnya adalah menyalin ulang isi pentingnya menjadi teks HTML agar lebih ringan, responsive, dan mudah diindeks.
- CMS konten dan katalog produk sudah memiliki UI awal dan endpoint API. Pengembangan berikutnya cukup melanjutkan backend aktif dengan tabel minimal: `pages`, `page_sections`, `media`, `product_categories`, `products`, `stock_mutations`, dan `orders`.

## Backend Sementara

API berada di:

```text
CKB2026/backend/public/index.php
```

Schema database:

```text
CKB2026/database/ckbweb_schema.sql
```

Perintah menjalankan:

```bash
cd CKB2026/backend
php -S 127.0.0.1:8000 -t public
```

Endpoint yang sudah tersedia:

- `GET /api/health`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/page-sections`
- `POST /api/page-sections`
- `PUT /api/page-sections/{id}`
- `DELETE /api/page-sections/{id}`
- `POST /api/uploads`
- `GET /api/products`
- `POST /api/products`
- `PUT /api/products/{id}`
- `DELETE /api/products/{id}`

Fitur admin yang sudah aktif:

- Login admin dan anggota memakai token sementara.
- Guard route frontend untuk `/admin` dan `/member/dashboard`.
- Dashboard membaca data CMS dan produk dari API.
- CMS konten bisa tambah, edit, hapus, dan upload gambar section.
- Produk bisa tambah, edit, hapus, upload gambar produk, cari produk, dan tampil di katalog publik.
- Upload gambar disimpan ke `CKB2026/frontend/public/uploads`.
- Format gambar yang diterima: `jpg`, `jpeg`, `jfif`, `png`, `webp`, dan `gif`.
- Akun demo: `admin@ckb.local` / `admin123` dan `anggota@ckb.local` / `anggota123`.

## Perintah

```bash
cd CKB2026/frontend
npm install
npm run dev
npm run build
npm run lint
```

## Verifikasi

- `npm run build` berhasil.
- `npm run lint` berhasil.
- Verifikasi terbaru dijalankan lewat `npm.cmd run build` dan `npm.cmd run lint` karena PowerShell lokal memblokir `npm.ps1`.
- Playwright e2e berhasil untuk semua menu admin: dashboard, CMS tambah/edit/hapus/upload gambar, produk tambah/edit/hapus/upload gambar, dan validasi produk tampil di website publik.
- Dev server lokal berjalan di `http://127.0.0.1:5175/`.
