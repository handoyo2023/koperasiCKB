# Backend API CKB2026

Backend sementara untuk CMS konten dan katalog produk memakai PHP built-in server dan MySQL `ckbweb`.

## Menjalankan API

```bash
cd CKB2026/backend
php -S 127.0.0.1:8000 -t public
```

## Endpoint

- `GET /api/health`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/departments`
- `POST /api/departments`
- `GET /api/branches`
- `POST /api/branches`
- `GET /api/members`
- `POST /api/members`
- `PUT /api/members/{id}`
- `DELETE /api/members/{id}`
- `GET /api/members/template`
- `POST /api/members/import`
- `GET /api/import-batches`
- `GET /api/import-batches/{id}/errors`
- `GET /api/outsource/dashboard`
- `GET /api/outsource/service-types`
- `POST /api/outsource/service-types`
- `GET /api/outsource/workers`
- `POST /api/outsource/workers`
- `PUT /api/outsource/workers/{id}`
- `DELETE /api/outsource/workers/{id}`
- `GET /api/outsource/assignments`
- `POST /api/outsource/assignments`
- `PUT /api/outsource/assignments/{id}`
- `DELETE /api/outsource/assignments/{id}`
- `GET /api/outsource/attendances`
- `GET /api/outsource/overtime-rules`
- `POST /api/outsource/overtime-rules`
- `PUT /api/outsource/overtime-rules/{id}`
- `DELETE /api/outsource/overtime-rules/{id}`
- `GET /api/page-sections`
- `POST /api/page-sections`
- `PUT /api/page-sections/{id}`
- `DELETE /api/page-sections/{id}`
- `POST /api/uploads`
- `GET /api/products`
- `POST /api/products`
- `PUT /api/products/{id}`
- `DELETE /api/products/{id}`

## Simpanan Real Ledger

Endpoint ledger simpanan:

- `GET /api/savings/transaction-codes`
- `GET /api/savings/ledger?member_id=&from=&to=`
- `GET /api/savings/ledger/{memberId}/summary?from=&to=`
- `POST /api/savings/ledger-transactions`
- `POST /api/savings/ledger-transactions/{id}/correction`
- `PUT /api/savings/ledger-transactions/{id}/reverse`
- `GET /api/savings/interest-preview?member_id=&period=YYYY-MM`
- `POST /api/savings/generate-interest`
- `POST /api/savings/ledger-import`
- `GET /api/savings/ledger-reports`
- `GET /api/savings/ledger/export`
- `GET /api/savings/ledger/print`

Ledger memakai tabel `saving_ledger_transactions` dan master `saving_transaction_codes`. Transaksi finansial tidak di-hard-delete; koreksi membuat transaksi `KOR`, reversal mencatat waktu/user/catatan, dan semua write ditolak ketika periode terkunci.

Seed real yang aktif:

- Anggota `001981` / karyawan `3237` / `MUAMAR HANDOYO`.
- Ledger 33 baris berdasarkan Laporan Simpanan Koperasi sampai 31 Desember 2025.
- Saldo akhir Rp41.188.475: pokok Rp250.000, wajib Rp36.398.926, sukarela Rp45.418, dan bunga Rp4.494.131.
- Seed idempotent memakai referensi `REAL-MUAMAR-2025-*`.
- Pinjaman MUAMAR tidak di-seed karena belum ada sumber data pinjaman real di workspace.

Snapshot rekening SMIK MUAMAR per 6 Juni 2026:

- Simpanan Pokok `166-0101-00207`: Rp250.000.
- Bunga Simpanan `166-0112-00207`: Rp4.693.756.
- Simpanan Wajib `166-0102-00207`: Rp37.148.926.
- Simpanan Sukarela `166-0111-00207`: Rp45.418.
- Total aset Rp42.138.100, 4 rekening tabungan aktif, 0 deposito, dan 0 pinjaman aktif.

Snapshot rekening disimpan di `saving_accounts`; histori mutasi tetap disimpan terpisah di `saving_ledger_transactions`.

## Preview Anggota oleh Admin

- `GET /api/loans?member_id=...`, `GET /api/loan-applications?member_id=...`, dan `GET /api/loan-schedules?member_id=...` membatasi respons ke satu anggota untuk admin/super admin.
- Parameter `member_id` dari akun anggota diabaikan; respons tetap dibatasi ke data anggota yang sedang login.
- `POST /api/member-previews` mencatat audit `view_as_member` untuk preview simpanan atau pinjaman dan hanya dapat dipanggil admin/super admin.

Upload gambar disimpan ke:

```text
CKB2026/frontend/public/uploads
```

Format gambar yang diterima: `jpg`, `jpeg`, `jfif`, `png`, `webp`, dan `gif`.

Response upload mengembalikan path publik seperti `/uploads/ckb-yyyymmddhhmmss-xxxx.jpg`, yang bisa langsung dipakai di field gambar CMS atau produk.

## Database

Schema ada di:

```text
CKB2026/database/ckbweb_schema.sql
```

Tabel utama:

- `departments`
- `branches`
- `members`
- `page_sections`
- `product_categories`
- `products`
- `stock_mutations`
- `import_batches`
- `import_errors`
- `outsource_service_types`
- `outsource_workers`
- `outsource_assignments`
- `outsource_attendances`
- `outsource_overtime_rules`

Catatan: backend ini dibuat agar admin CMS, produk, dan baseline outsource bisa langsung digunakan. Saat masuk fase Laravel, endpoint dan tabel ini bisa menjadi referensi migrasi.

## Fase 7: Aturan Lembur Outsource

Endpoint `outsource/overtime-rules` memindahkan field penting dari `ckbpayroll.overtime_rules`, termasuk `position`, window jam, multiplier, batas harian/mingguan, flat rate ekstra, multiplier hari libur, dan transport.

Seed awal berisi 5 rule lama:

- `DRIVER` 07:00-08:00
- `DRIVER` 17:00-23:59
- `STAFF` 17:30-23:59
- `DRIVER2` 17:00-23:59
- `DRIVER2` 07:00-08:00

## Fase 7: Seed Tenaga dari CKB Payroll

Saat schema outsource disiapkan, backend mencoba membaca database lama `ckbpayroll.employees`. Jika tersedia, 36 data lama disalin ke `outsource_workers` dengan mapping:

- `employees.id` -> `source_employee_id`
- `employees.nik` -> `worker_no` dan `nik`
- `employees.position` -> `position`
- `DRIVER`/`DRIVER2` -> jenis layanan Driver
- `OS` -> jenis layanan Office Boy
- posisi lain -> jenis layanan Staff
- `npwp`, `bpjs_kes`, `bpjs_tk`, `tax_method`, `marital_status`, `children`, `salary_base`, `join_date`, dan `end_contract` ikut disimpan.

Data demo lama `OS-DRV-0001` dan `OS-OB-0001` tidak dihapus, tetapi otomatis dinonaktifkan setelah import legacy berhasil.

Endpoint `GET /api/outsource/attendances` membaca salinan `ckbpayroll.attendances` di `outsource_attendances`. Relasi import memakai `attendances.employee_id` -> `employees.id` -> `outsource_workers.source_employee_id`. Baris absensi tanpa `employee_id` dipetakan ke worker placeholder `UNMAPPED-ATTENDANCE` agar tidak hilang.

## Akun Demo Fase 2

Backend otomatis membuat user demo saat `/api/health` atau auth pertama kali dipanggil:

- Admin: `admin@ckb.local` / `admin123`
- Anggota: `anggota@ckb.local` / `anggota123`

Endpoint mutasi CMS, produk, dan upload gambar membutuhkan token admin lewat header `Authorization: Bearer <token>`.

## Rencana Fase 7: Absensi Amano OCR

Submodul Absensi Amano Photo OCR sudah dicatat di:

```text
CKB2026/docs/PHASE-7-AMANO-OCR-ATTENDANCE.md
```

Endpoint target saat migrasi Laravel:

- `POST /api/attendance-amano/upload`
- `POST /api/attendance-amano/{id}/process-ocr`
- `GET /api/attendance-amano/{id}`
- `PUT /api/attendance-amano/{id}/review`
- `POST /api/attendance-amano/{id}/verify`
- `GET /api/attendance-amano/report`

Tabel target:

- `attendance_uploads`
- `attendance_records`
- `attendance_ocr_lines`
- `attendance_review_logs`
