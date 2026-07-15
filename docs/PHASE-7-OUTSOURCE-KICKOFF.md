# Fase 7: Outsource Driver dan OB

## Status

Baseline awal Fase 7 sudah berjalan untuk dashboard outsource, master jenis layanan, master tenaga, penempatan, dan aturan lembur outsource. Analisis CKBSYS serta database `ckbpayroll` sudah dibuat di `CKB2026/docs/PHASE-7-CKBSYS-ANALYSIS.md`. Submodul Absensi Amano Photo OCR dicatat di `CKB2026/docs/PHASE-7-AMANO-OCR-ATTENDANCE.md`.

## Menu Admin Outsource

- `/admin/outsource/dashboard`
- `/admin/outsource/tenaga`
- `/admin/outsource/penempatan`
- `/admin/outsource/absensi`
- `/admin/absensi-amano`
- `/admin/absensi-amano/upload`
- `/admin/absensi-amano/{id}/review`
- `/admin/absensi-amano/report`
- `/admin/outsource/lembur`
- `/admin/outsource/payroll`
- `/admin/outsource/laporan`

## Backend Sementara yang Sudah Aktif

Endpoint:

```text
GET /api/outsource/dashboard
GET /api/outsource/service-types
POST /api/outsource/service-types
GET /api/outsource/workers
POST /api/outsource/workers
PUT /api/outsource/workers/{id}
DELETE /api/outsource/workers/{id}
GET /api/outsource/assignments
POST /api/outsource/assignments
PUT /api/outsource/assignments/{id}
DELETE /api/outsource/assignments/{id}
GET /api/outsource/attendances
GET /api/outsource/overtime-rules
POST /api/outsource/overtime-rules
PUT /api/outsource/overtime-rules/{id}
DELETE /api/outsource/overtime-rules/{id}
```

Tabel:

```text
outsource_service_types
outsource_workers
outsource_assignments
outsource_attendances
outsource_overtime_rules
```

Fitur aktif:

- Dashboard ringkasan outsource.
- Master jenis layanan, default `Driver` dan `Office Boy`.
- CRUD tenaga outsource.
- Seed master tenaga otomatis dari `ckbpayroll.employees` bila database lama tersedia.
- 36 data `employees` lama disalin ke `outsource_workers`; `employees.id` disimpan di `source_employee_id`.
- Field lama `npwp`, `bpjs_kes`, `bpjs_tk`, `tax_method`, `marital_status`, dan `children` ikut disimpan.
- CRUD penempatan outsource.
- Seed absensi otomatis dari `ckbpayroll.attendances` ke `outsource_attendances`.
- UI `/admin/outsource/absensi` menjadi rekap bulanan Januari-Juni 2026. Detail raw punch, upload, dan koreksi dibuka melalui `/admin/outsource/absensi/detail?period=YYYY-MM`.
- Delete tenaga menjadi status `nonaktif`.
- Delete penempatan menjadi status `selesai`.
- CRUD aturan lembur outsource dari referensi `ckbpayroll.overtime_rules`.
- Delete aturan lembur menjadi status `nonaktif`.
- UI `/admin/outsource/lembur` menjadi rekap lembur bulanan. Detail dan generate periode dibuka melalui `/admin/outsource/lembur/detail?period=YYYY-MM`.
- Aturan lembur dipisahkan ke `/admin/outsource/setup/aturan-lembur`.
- Master kalender libur dipisahkan ke `/admin/outsource/setup/kalender`.

## Ruang Lingkup Analisis Berikutnya

- Master tenaga driver dan OB.
- Penempatan atau assignment tenaga.
- Absensi harian.
- Upload foto kartu absensi Amano dan OCR.
- Review dan koreksi hasil OCR sebelum verifikasi absensi.
- Lembur lanjutan: generate overtime, approval, summary, dan laporan dari rule aktif.
- Payroll atau tagihan jasa.
- Laporan tenaga, absensi, lembur, payroll, dan tagihan.

## Referensi Lama

Analisis akan dimulai dari:

```text
CKBSYS/CKBSYS/
```

Fokus pencarian awal:

- karyawan/employee
- attendance/absensi
- overtime/lembur
- payroll/gaji
- slip gaji
- report/laporan

## Keputusan Sementara

- Domain outsource dipisahkan dari domain koperasi simpan pinjam.
- Fase 4, 5, dan 6 tidak diimplementasikan penuh dulu; hanya disiapkan menu dan coming soon.
- Implementasi detail Fase 7 baru dilakukan setelah mapping tabel, halaman, dan proses lama selesai.
- Absensi Amano OCR wajib memakai review manual; hasil OCR tidak boleh langsung menjadi data absensi final.
