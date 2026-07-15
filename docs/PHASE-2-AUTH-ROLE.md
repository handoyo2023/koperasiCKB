# Fase 2: Auth dan Role

## Status

Baseline awal berjalan di backend PHP sementara dan frontend React.

## Isi Implementasi

- Form `/login` sudah aktif.
- Token login disimpan di `localStorage` frontend.
- Route `/admin`, `/admin/cms`, dan `/admin/produk` diproteksi untuk role admin.
- Route `/member/dashboard` diproteksi untuk role anggota dan admin.
- Header dashboard menampilkan user aktif dan tombol logout.
- Dashboard anggota awal disiapkan sebagai placeholder untuk profil, simpanan, pinjaman, produk, pesanan, dan notifikasi.

## Backend Sementara

Endpoint auth:

```text
POST /api/auth/login
GET /api/auth/me
POST /api/auth/logout
```

Tabel auth sementara:

```text
users
user_tokens
```

Backend otomatis membuat akun demo saat endpoint health/auth dipanggil:

- `admin@ckb.local` / `admin123`
- `anggota@ckb.local` / `anggota123`

Endpoint mutasi CMS, produk, dan upload gambar membutuhkan token admin lewat header:

```text
Authorization: Bearer <token>
```

## Catatan Arsitektur Lanjutan

- `users.role` sementara dapat dipertahankan atau dinormalisasi kemudian bila kebutuhan permission makin kompleks.
- `user_tokens` saat ini menjadi sumber auth aktif dan belum diarahkan ke migrasi Laravel Sanctum.
- Guard frontend sudah siap membaca `user.role`, sehingga kontrak response backend sebaiknya tetap mengembalikan `id`, `name`, `email`, dan `role`.
- Jika nanti ada API auth khusus yang harus hidup di server internal company, arahkan ke ASP.NET / .NET Core, bukan asumsi Laravel.

## Verifikasi

- `php -l CKB2026/backend/public/index.php` berhasil.
- `npm.cmd run build` berhasil.
- `npm.cmd run lint` berhasil.
