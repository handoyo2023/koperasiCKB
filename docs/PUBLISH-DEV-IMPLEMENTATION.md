# Implementasi Publish Dev CKB2026

Tanggal implementasi: 8 Juni 2026

## Target Publish

- Frontend IIS: `\\dev02aps02\DEPLOY\dplk\ckb2026`
- Frontend IIS fallback lama: `\\dev02aps02\wwwroot\ckb2026`
- Frontend Apache fallback: `\\dev02aps02\htdocs\ckb2026`
- Backend PHP API IIS: `\\dev02aps02\DEPLOY\dplk\ckb2026-api`
- Backend PHP API Apache fallback: `\\dev02aps02\htdocs\ckb2026-api`
- Database MySQL dev: `ckbweb`

## Konfigurasi Build Frontend

Build frontend dilakukan dengan:

```powershell
$env:VITE_APP_BASE_PATH='/ckb2026'
$env:VITE_API_BASE_URL='/ckb2026-api/public/api'
npm.cmd run lint
npm.cmd run build
```

Perubahan pendukung:

- `frontend/src/App.jsx` memakai `VITE_API_BASE_URL` dengan fallback lokal.
- `frontend/src/App.jsx` memakai helper `publicUrl()` agar gambar `/images/...` dan `/uploads/...` tetap benar saat aplikasi berjalan di subfolder `/ckb2026`.
- `frontend/src/main.jsx` memakai `VITE_APP_BASE_PATH` sebagai `BrowserRouter basename`.
- `frontend/vite.config.js` memakai `VITE_APP_BASE_PATH` sebagai base asset path.
- `frontend/public/web.config` ditambahkan untuk fallback SPA di IIS.

## Backend PHP API

Backend utama dipublish ke `\\dev02aps02\DEPLOY\dplk\ckb2026-api` untuk IIS PHP FastCGI. Karena saat ini folder `ckb2026-api` masih disajikan sebagai folder biasa di bawah root IIS, URL aktif memakai `/ckb2026-api/public/api`. Jika IIS application `ckb2026-api` diarahkan langsung ke folder `D:\DEPLOY\dplk\ckb2026-api\public`, URL bisa dipersingkat menjadi `/ckb2026-api/api`.

Perubahan pendukung:

- `backend/public/web.config` ditambahkan untuk rewrite IIS `/api/...` ke `index.php`.
- `backend/public/index.php` dibuat kompatibel dengan PHP dev XAMPP yang belum PHP 8 penuh:
  - `catch (Throwable)` diganti menjadi `catch (Throwable $e)`.
  - `match` expression diganti menjadi `switch`.
- Routing API dinormalisasi agar path `/ckb2026-api/public/api/...` tetap dikenali sebagai `/api/...`.
- `backend/public/.htaccess` ditambahkan agar Apache dapat rewrite `/api/...` ke `index.php`.

## Database Dev

Schema `CKB2026/database/ckbweb_schema.sql` dipublish ke MySQL dev melalui script PHP sementara di Apache, karena koneksi remote langsung ke port 3306 ditolak oleh konfigurasi MariaDB.

Hasil import:

- Database: `ckbweb`
- Jumlah tabel: `50`
- Script import sementara sudah dihapus dari `\\dev02aps02\htdocs`.
- Seed `CKB2026/database/ckbweb_raka_dana_siaga_monthly_seed.sql` menambahkan contoh pengajuan `Dana Siaga` bulanan untuk `Raka Handaya` (`001981`) periode Desember 2025 sampai Juni 2026.
- Seed Dana Siaga Raka dibuat idempotent: aplikasi/pinjaman/jadwal/pembayaran dengan `source_type = demo_dana_siaga_monthly_raka` dihapus lalu dibuat ulang.
- Pola Dana Siaga demo: nominal `2.000.000`, margin `30.000` (`1,5%`), total potong `2.030.000`, tenor 1 bulan, potong gaji tanggal 25 bulan berikutnya.
- Status seed Dana Siaga: Desember 2025 sampai April 2026 lunas, Mei 2026 jatuh tempo 25 Juni 2026 belum bayar, Juni 2026 jatuh tempo 25 Juli 2026 belum bayar. Dana Siaga Maret memakai pembayaran `65425` tanggal 24 April 2026, Dana Siaga April memakai pembayaran `66094` tanggal 23 Mei 2026.
- Seed `CKB2026/database/ckbweb_raka_monthly_receipt_loan_seed.sql` menambahkan contoh pinjaman berjalan Raka untuk bukti kas masuk bulanan: Pinjaman Biasa, Dana Pendidikan, dan Pinjaman Motor.
- Bukti kas masuk Raka bulan April (`65425`) dan Mei (`66094`) masing-masing berisi 4 pinjaman dengan total `5.745.620`, mengikuti contoh PDF bulanan.

## Verifikasi

Berhasil:

- `npm.cmd run lint`
- `npm.cmd run build`
- `php -l CKB2026\backend\public\index.php`
- `http://dev02aps02:85/ckb2026-api/public/api/health`
- `http://dev02aps02/ckb2026-api/public/api/health`
- `http://dev02aps02/ckb2026/`
- `http://dev02aps02/ckb2026/images/logo-koperasi-ckb.jpg`
- `http://dev02aps02/ckb2026/images/hero-koperasi.jpg`
- `http://dev02aps02/ckb2026/images/pasar-murah-ckb.jpg`
- `http://dev02aps02:85/ckb2026/`
- `http://dev02aps02:85/ckb2026/assets/index-C2GaTkoJ.js`

## Catatan UI

- Halaman admin `Buku Simpanan` disederhanakan agar menyerupai buku simpanan/manual ledger: filter anggota/periode, identitas anggota, ringkasan saldo, dan tabel mutasi sederhana.
- Panel rekening aktif, keterangan sandi besar, laporan admin, serta koreksi/reversal tidak lagi tampil di halaman buku simpanan agar tidak membingungkan.
- Halaman `Simulasi Pinjaman` sekarang memilih `Jenis pinjaman` dari master, memakai margin dari master sebagai nilai read-only, dan mengisi tenor default dari master.
- Form `Master Jenis Pinjaman` dan `Ajukan Pinjaman` diberi label permanen pada field utama agar mode tambah/edit lebih jelas.
- Sidebar admin disederhanakan menjadi grup kerja: Dashboard, Simpanan, Pinjaman, Produk, Anggota & Konten, Outsource, Rekon VA, dan Monitoring.
- Menu `Master Jenis Pinjaman` dan `Setting Pinjaman` dipindahkan ke grup `Pinjaman` agar user tidak perlu mencari setting pinjaman di menu setup umum.
- Form/filter CRUD inti diberi label permanen pada area Simpanan, Pinjaman, Angsuran, Produk, Pesanan, Master Kategori, Master Biaya, Setting Transfer, dan Laporan Produk agar tidak bergantung pada placeholder.
- Halaman `Generate Bunga` diubah menjadi flow batch bulanan: default `Semua anggota aktif`, preview total anggota/total bunga, tombol `Posting Semua Anggota`, dan opsi `Cek satu anggota` hanya untuk audit detail saldo harian.
- Endpoint backend `POST /savings/generate-interest` sudah mendukung proses semua anggota aktif bila `member_id` tidak dikirim; transaksi periode yang sudah ada dilewati berdasarkan `reference_no`.
- Panel anggota `Pinjaman Saya` dibuat ringkas dengan daftar `Bukti kas masuk` bulanan. Detail format PDF lama hanya muncul saat user menekan tombol `Detail`, lengkap dengan kode akun, pokok, bunga, total, terbilang, dan tombol cetak.
- Endpoint `GET /loan-payments` mendukung filter `member_id` untuk mode admin `View as Anggota`, dan mengirim komponen pokok/bunga jadwal agar detail bukti kas masuk bisa dibentuk dari data aktual.

Catatan:

- Setelah IIS application dan ACL folder diperbaiki, frontend IIS sudah bisa diakses dari `http://dev02aps02/ckb2026/`.

## Deployment 14 Juli 2026

- Backend `public/index.php` dipublish ke `\\dev02aps02\DEPLOY\dplk\ckb2026-api`.
- Frontend dibuild dengan base `/ckb2026` dan API `/ckb2026-api/public/api`, lalu dipublish ke target `DEPLOY\dplk` dan `\\dev02aps02\wwwroot\ckb2026`.
- Verifikasi HTTP menunjukkan mapping frontend IIS aktif masih membaca target `wwwroot`; pertahankan publish ke kedua target sampai physical path IIS dikonfirmasi dan disatukan.
- Kalender Indonesia 2026 berhasil terbentuk di database dev: 17 libur nasional aktif dan 8 cuti bersama nonaktif secara default.
- Backup sebelum deployment: `\\dev02aps02\DEPLOY\dplk\_backups\ckb2026_20260714_152048`.
- Smoke test berhasil untuk health API, halaman utama, asset build terbaru, dan deep-link `/ckb2026/admin/outsource/lembur`.
- Update flow outsource dipublish: rekap/detail Absensi dan Lembur dipisahkan per bulan; Aturan Lembur dan Kalender Libur dipindahkan ke Setup Outsource.
- Endpoint agregat `GET /api/outsource/overtimes/periods` tersedia untuk grid rekap lembur bulanan.
- Backup update flow: `\\dev02aps02\DEPLOY\dplk\_backups\ckb2026_flow_20260714_155102`.
