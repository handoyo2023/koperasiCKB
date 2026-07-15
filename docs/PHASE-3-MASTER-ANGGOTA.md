# Fase 3: Master Anggota

## Status

Selesai untuk baseline sementara Fase 3.

## Isi Implementasi

- Menu admin `Anggota` untuk CRUD master anggota.
- Menu admin `Import Anggota` untuk import batch sederhana dari data CSV/tempel Excel.
- Master pendukung departemen dan cabang bisa ditambah dari UI admin.
- Template import anggota tersedia dari API dan tombol download CSV.
- Riwayat batch import terakhir tampil di UI.
- Delete anggota dibuat sebagai nonaktif, bukan hard delete.
- Dashboard admin menampilkan jumlah anggota aktif.
- Endpoint anggota diproteksi token admin.

## Backend Sementara

Endpoint:

```text
GET /api/members
POST /api/members
PUT /api/members/{id}
DELETE /api/members/{id}
GET /api/members/template
POST /api/members/import
GET /api/departments
POST /api/departments
GET /api/branches
POST /api/branches
GET /api/import-batches
GET /api/import-batches/{id}/errors
```

Tabel:

```text
members
departments
branches
import_batches
import_errors
```

Field anggota baseline:

```text
member_no
employee_no
name
department
branch
position
join_date
membership_date
phone
email
address
employee_status
member_status
notes
```

## Catatan

- Import saat ini menerima data CSV dari textarea agar baseline bisa diuji tanpa dependensi Excel.
- Jika nanti import anggota ditingkatkan, alurnya diarahkan ke upload `.xlsx` atau format setara dengan preview, batch log, dan error log penuh, mengikuti library yang cocok dengan runtime aktif.
- Field `department` dan `branch` masih disimpan sebagai string di `members` untuk menjaga baseline sederhana, tetapi master referensinya sudah tersedia di tabel `departments` dan `branches`.
- Delete anggota pada baseline adalah soft action melalui status `nonaktif`.

## Verifikasi

- `php -l CKB2026/backend/public/index.php`
- `npm.cmd run build`
- `npm.cmd run lint`
- `npm.cmd run test:e2e`
