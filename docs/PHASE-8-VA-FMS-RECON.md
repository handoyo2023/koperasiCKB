# Fase 8: Rekonsiliasi Pembayaran VA FMS

## Status

Fase 8 disiapkan untuk rekonsiliasi pembayaran Virtual Account (VA) seperti proses FMS. Fokus awal adalah membantu admin mengecek kenapa pembayaran VA belum masuk, menemukan posisi data di tabel legacy, lalu menjalankan koreksi terbatas melalui API terpisah.

Catatan prioritas saat ini:

- Abaikan dulu fitur export/import besar.
- Jangan menjalankan `UPDATE` atau `DELETE` manual dari aplikasi tanpa dry-run, approval, dan audit log.
- API rekonsiliasi harus dibuat sebagai service terpisah memakai ASP.NET / .NET Core karena target deploy ada di server internal company yang mensyaratkan stack tersebut. Jangan arahkan modul ini ke Laravel.
- Nama server/database legacy seperti `JKT00APS06...` dan `JKV00DBS12...` adalah referensi production. Untuk development, service diarahkan ke SQL Server dev `jkv00dev01` melalui connection string dan table reference bisa dioverride dari config.

## Tujuan

- Admin bisa cek status pembayaran berdasarkan nomor VA penuh, misalnya `025402831292`.
- Admin koperasi bisa melihat daftar mutasi masuk berdasarkan tanggal dan nomor VA.
- Admin koperasi bisa menambahkan data mutasi manual bila pembayaran sudah ada bukti tetapi belum ditemukan di tabel mutasi.
- Sistem menampilkan posisi data di tabel VA, starterkit, paid, dan mutasi FMS.
- Sistem memberi diagnosis singkat kenapa pembayaran belum masuk.
- Sistem menyediakan aksi koreksi terbatas: reset proses, koreksi tanggal pembayaran, koreksi nomor VA mutasi, koreksi status mutasi, atau marking paid.
- Semua aksi koreksi harus punya audit trail, request id, user, waktu, alasan, before/after, dan mode dry-run.

## Tabel Legacy yang Dicek

### 1. `DB3iNetworks.dbo.TRX_VA_CKB`

Tabel sumber VA CKB.

Field penting:

- `ID_TRX_VA`
- `NOVA`
- `NO_TRANSAKSI`
- `NAMA`
- `TOTAL`
- `PAIDUP`
- `CREATE_DATE`
- `LAST_UPDATE`
- `MEMBER_ID`

Indikasi kendala:

- VA tidak ditemukan di tabel ini berarti VA belum pernah tercatat di sumber CKB.
- `PAIDUP` belum terisi/berubah padahal FMS sudah valid berarti proses sinkronisasi belum menandai VA sebagai paid.
- `TOTAL` tidak cocok dengan nominal mutasi berarti perlu review manual.

### 2. `JKT00APS06.Car3INetwork.dbo.TRX_STATERKIT`

Tabel transaksi starterkit/VA yang diproses Car3INetwork.

Field minimal yang perlu ditampilkan:

- `NO_VA`
- `NO_TRANSAKSI`
- `STATUS`
- `SYNC`
- field nominal/nama jika tersedia di tabel

Indikasi kendala:

- Tidak ada baris untuk `NO_VA` berarti data VA belum masuk ke Car3INetwork.
- `STATUS` atau `SYNC` sudah berada di state final/error sehingga job tidak memproses ulang.
- Untuk retry proses, pola legacy yang pernah dipakai adalah reset `STATUS = 0` dan `SYNC = 0`, tetapi di API harus dijalankan sebagai aksi terkontrol.

### 3. `JKT00APS06.Car3INetwork.dbo.TRX_STATERKIT_PAID`

Tabel hasil paid/proses pembayaran starterkit.

Field penting:

- `NO_TRANSAKSI`
- `NO_VA`
- `TGL_PEMBAYARAN`
- `TGL_PROSES`

Indikasi kendala:

- Tidak ada baris paid berarti pembayaran belum pernah diproses sebagai paid.
- `TGL_PEMBAYARAN` kosong/salah tanggal berarti paid ada, tetapi tanggal pembayaran perlu koreksi.
- `TGL_PROSES` kosong berarti paid belum selesai diproses job.

### 4. `JKT00APS06.FMS.dbo.Mutasi`

Tabel mutasi FMS. Relasi VA memakai 7 digit terakhir:

```sql
WHERE MutasiVANomor = RIGHT(@VANomor, 7)
```

Field minimal yang perlu ditampilkan:

- `MutasiId`
- `MutasiVANomor`
- `MutasiTanggal`
- `MutasiVADate`
- `MutasiVAKet`
- `Status`
- `MutasiUsedAmount`
- nominal mutasi jika tersedia di tabel

Indikasi kendala:

- Tidak ada mutasi dengan `MutasiVANomor = RIGHT(NO_VA, 7)` berarti FMS belum menerima/mencatat pembayaran untuk VA itu.
- `MutasiVANomor` salah atau kosong berarti pembayaran ada, tetapi tidak bisa dicocokkan ke VA.
- `Status` bukan `Valid` berarti mutasi belum boleh dipakai proses rekonsiliasi.
- `MutasiUsedAmount` bukan `0` bisa menandakan mutasi sudah dipakai atau perlu reset setelah review.
- `MutasiVADate` kosong/tidak sama dengan `MutasiTanggal` bisa membuat proses tanggal VA tidak terbaca sesuai aturan lama.
- `MutasiVAKet` bisa dipakai untuk koreksi nama/keterangan pembayaran, tetapi bukan pengganti validasi nomor VA dan nominal.

### 5. `JKT00APS06.Car3INetwork.dbo.transaksi_pembelian_kit`

Tabel transaksi pembelian kit yang membawa order dan nomor VA.

Field penting dari query milestone:

- `leader_id`
- `id_transaksi`
- `tgl_transaksi`
- `jumlah_beli`
- `no_va`
- `total`

Indikasi kendala:

- Tidak ada baris untuk `no_va` berarti order pembelian kit belum terbentuk atau nomor VA bukan dari pembelian kit.
- `total` tidak cocok dengan nominal mutasi berarti perlu review manual.
- Join ke mutasi memakai `a.no_va = c.MutasiVAKodePT + c.MutasiVANomor`.

### 6. `JKV00DBS12.mlmcar.dbo.mmember`

Tabel referensi member/agen untuk melengkapi identitas pembayaran.

Field penting:

- `cnombr`
- `cnoagent`
- `cnoid`
- `cemail`
- `cnama`
- `cnonpwp`
- `calamat`

Indikasi kendala:

- Data pembayaran dan mutasi ada, tetapi member kosong berarti `leader_id` tidak cocok dengan `mmember.cnombr`.
- Kondisi ini tidak selalu menghambat paid, tetapi menjadi bottleneck identifikasi user.

### 7. `JKT00APS06.Car3INetwork.dbo.tbl_staterkit`

Tabel detail starterkit berdasarkan transaksi.

Relasi awal:

```sql
tbl_staterkit.ID_TRANSAKSI = transaksi_pembelian_kit.id_transaksi
```

Indikasi kendala:

- Tidak ada baris `tbl_staterkit` untuk `id_transaksi` berarti order sudah ada, tetapi detail starterkit belum terbentuk.

### 8. `JKT00APS06.Car3INetwork.dbo.mst_staterkit`

Tabel master starterkit.

Relasi awal:

```sql
mst_staterkit.id_staterkit = tbl_staterkit.id_staterkit
```

Indikasi kendala:

- `tbl_staterkit` ada tetapi `mst_staterkit` tidak ada berarti referensi kit/master item bermasalah.

## Alur Cek Singkat Jika Pembayaran Belum Masuk

Input: `VANomor` penuh, contoh `025402831292`.

1. Normalisasi VA:
   - Simpan `vaFull = VANomor`.
   - Simpan `vaSuffix = RIGHT(VANomor, 7)`.
   - Validasi panjang dan numeric.

2. Cek sumber VA:
   - Cari `DB3iNetworks.dbo.TRX_VA_CKB WHERE NOVA = @VANomor`.
   - Jika tidak ada, masalah ada di pembuatan/penerbitan VA.

3. Cek transaksi Car3INetwork:
   - Cari `Car3INetwork.dbo.TRX_STATERKIT WHERE NO_VA = @VANomor`.
   - Jika tidak ada, masalah ada di sinkronisasi VA ke Car3INetwork.
   - Jika ada tetapi `STATUS/SYNC` tidak siap proses, tawarkan aksi reset proses dengan dry-run.

4. Cek mutasi FMS:
   - Cari `FMS.dbo.Mutasi WHERE MutasiVANomor = @vaSuffix`.
   - Jika tidak ada, pembayaran belum masuk FMS atau `MutasiVANomor` salah.
   - Jika status bukan `Valid`, tampilkan sebagai blocker.
   - Jika `MutasiUsedAmount` bukan `0`, tampilkan sebagai kemungkinan sudah terpakai.

5. Cek tabel paid:
   - Cari `Car3INetwork.dbo.TRX_STATERKIT_PAID WHERE NO_VA = @VANomor`.
   - Jika belum ada paid tetapi FMS valid, proses belum menarik mutasi ke paid.
   - Jika paid ada tetapi tanggal kosong/salah, tawarkan koreksi `TGL_PEMBAYARAN`.
   - Jika paid ada dan `TGL_PROSES` kosong, job proses paid belum selesai.

6. Beri diagnosis:
   - `VA_NOT_FOUND`
   - `STARTERKIT_NOT_FOUND`
   - `FMS_MUTASI_NOT_FOUND`
   - `FMS_MUTASI_INVALID`
   - `FMS_MUTASI_ALREADY_USED`
   - `PAID_NOT_FOUND`
   - `PAID_DATE_MISMATCH`
   - `PAID_PROCESS_PENDING`
   - `READY_TO_REPROCESS`
   - `PAYMENT_OK`

## Rancangan API Terpisah ASP.NET / .NET Core

Nama service sementara:

```text
CKB2026/va-recon-api
```

Target stack:

- .NET 8 atau .NET 9 Web API.
- SQL Server driver: `Microsoft.Data.SqlClient`.
- Auth: API key internal dulu, nanti bisa JWT/service token.
- Deploy terpisah dari frontend React dan backend PHP sementara.
- Target hosting adalah server internal company yang mensyaratkan ASP.NET / .NET Core.
- Tidak ada rencana migrasi service ini ke Laravel.
- Semua koneksi database lewat environment variable, bukan hardcode.

Environment variable:

```text
VA_RECON_API_KEY=
SQL_CAR3INETWORK=
SQL_FMS=
SQL_DB3INETWORKS=
VA_RECON_DRY_RUN_DEFAULT=true
```

Endpoint MVP:

```text
GET  /health
GET  /api/va-recon/{vaNo}
GET  /api/payment-milestones/{vaNo}
GET  /api/mutasi
POST /api/mutasi
POST /api/va-recon/{vaNo}/dry-run-reset
POST /api/va-recon/{vaNo}/reset-starterkit
POST /api/va-recon/{vaNo}/paid-date
POST /api/va-recon/mutasi/{mutasiId}/fix-va
POST /api/va-recon/mutasi/{mutasiId}/mark-valid
POST /api/va-recon/mutasi/{mutasiId}/sync-va-date
GET  /api/va-recon/audit
```

### `GET /api/mutasi`

Dipakai oleh sisi koperasi untuk melihat mutasi masuk.

Query parameter:

```text
dateFrom=2026-05-01
dateTo=2026-05-31
vaNo=025402831292
vaSuffix=2831292
status=Valid
page=1
pageSize=50
```

Aturan filter:

- Jika `vaNo` diisi, API otomatis mencari dengan `RIGHT(vaNo, 7)` ke `MutasiVANomor`.
- Jika `vaSuffix` diisi, gunakan langsung ke `MutasiVANomor`.
- Filter tanggal memakai `MutasiTanggal` sebagai tanggal uang masuk.
- Response harus menampilkan minimal `MutasiId`, `MutasiTanggal`, `MutasiVADate`, `MutasiVANomor`, `MutasiVAKet`, `Status`, `MutasiUsedAmount`, dan nominal mutasi jika field nominal tersedia.

Response contoh:

```json
{
  "data": [
    {
      "mutasiId": "BCA202605282831194",
      "mutasiTanggal": "2026-05-28T10:22:00",
      "mutasiVaDate": "2026-05-28T10:22:00",
      "mutasiVaNomor": "2831194",
      "mutasiVaKet": "SARI FAJAR",
      "status": "Valid",
      "mutasiUsedAmount": 0
    }
  ],
  "page": 1,
  "pageSize": 50,
  "total": 1
}
```

### `GET /api/payment-milestones/{vaNo}`

Endpoint ini menampilkan milestone pembayaran berdasarkan nomor VA penuh. Tujuannya mencari bottleneck data jika pembayaran belum masuk.

Tabel yang dicek:

- `TRX_VA_CKB`
- `transaksi_pembelian_kit`
- `FMS.dbo.Mutasi`
- join `transaksi_pembelian_kit` + `Mutasi` + `mmember`
- `TRX_STATERKIT`
- `TRX_STATERKIT_PAID`
- `tbl_staterkit`
- `mst_staterkit`

Bottleneck yang bisa dikembalikan:

- `VA_CKB_NOT_FOUND`
- `PEMBELIAN_KIT_NOT_FOUND`
- `FMS_MUTASI_NOT_FOUND`
- `FMS_MUTASI_NOT_VALID`
- `FMS_JOIN_NOT_MATCHED`
- `TRX_STATERKIT_NOT_FOUND`
- `TRX_STATERKIT_PAID_NOT_FOUND`
- `PAID_PROCESS_PENDING`
- `TBL_STATERKIT_NOT_FOUND`
- `MST_STATERKIT_NOT_FOUND`
- `PAYMENT_MILESTONE_OK`

Response contoh:

```json
{
  "vaNo": "025402831292",
  "vaSuffix": "2831292",
  "bottlenecks": ["TRX_STATERKIT_PAID_NOT_FOUND"],
  "milestones": {
    "trxVaCkb": [],
    "pembelianKit": [],
    "mutasi": [],
    "joinedFms": [],
    "trxStarterkit": [],
    "trxStarterkitPaid": [],
    "tblStarterkit": [],
    "mstStarterkit": []
  }
}
```

### `POST /api/mutasi`

Dipakai bila user koperasi sudah punya bukti pembayaran tetapi data belum ada di `FMS.dbo.Mutasi`.

Payload:

```json
{
  "mutasiId": "BCA202605282831292",
  "vaNo": "025402831292",
  "mutasiTanggal": "2026-05-28T10:22:00",
  "mutasiVaDate": "2026-05-28T10:22:00",
  "mutasiVaKet": "NAMA PEMBAYAR",
  "amount": 1500000,
  "status": "Valid",
  "mutasiUsedAmount": 0,
  "reason": "Pembayaran sudah ada bukti bank tetapi belum muncul di mutasi.",
  "dryRun": true
}
```

Aturan:

- Default `dryRun = true`.
- `reason` wajib.
- `vaNo` dikonversi menjadi `MutasiVANomor = RIGHT(vaNo, 7)`.
- `MutasiId` wajib unik. Jika pola `MutasiId` mengikuti bank/tanggal/VA, API dapat generate otomatis, tetapi tetap harus dicek tidak duplikat.
- Jika VA belum ada di `TRX_VA_CKB` dan `TRX_STATERKIT`, API harus memberi warning sebelum insert.
- Jika sudah ada mutasi dengan `MutasiVANomor`, tanggal, dan nominal yang sama, API harus menolak insert agar tidak dobel pembayaran.
- Insert manual harus masuk audit dengan before `null` dan after payload mutasi.

Catatan penting:

- Field nominal di `FMS.dbo.Mutasi` perlu dikonfirmasi nama kolom pastinya sebelum implementasi insert.
- Jika struktur tabel FMS punya kolom wajib lain, endpoint `POST /api/mutasi` harus menolak proses sampai mapping kolom wajib lengkap.

### `GET /api/va-recon/{vaNo}`

Mengembalikan hasil cek semua tabel.

Response contoh:

```json
{
  "vaNo": "025402831292",
  "vaSuffix": "2831292",
  "diagnosis": ["PAID_NOT_FOUND", "READY_TO_REPROCESS"],
  "trxVaCkb": {},
  "starterkit": {},
  "paid": null,
  "mutasi": [],
  "recommendedActions": [
    "reset-starterkit",
    "wait-fms-job-or-run-reprocess"
  ]
}
```

### `POST /api/va-recon/{vaNo}/reset-starterkit`

Tujuan: reset `TRX_STATERKIT` agar bisa diproses ulang.

SQL legacy yang ekuivalen:

```sql
UPDATE [JKT00APS06].[Car3INetwork].[dbo].[TRX_STATERKIT]
SET STATUS = 0, SYNC = 0
WHERE NO_VA = @VANomor;
```

Payload:

```json
{
  "reason": "Pembayaran FMS sudah valid tetapi paid belum terbentuk.",
  "dryRun": true
}
```

Aturan:

- Default `dryRun = true`.
- Jika `dryRun = false`, wajib `reason`.
- Simpan before/after ke audit.

### `POST /api/va-recon/{vaNo}/paid-date`

Tujuan: koreksi `TGL_PEMBAYARAN` di `TRX_STATERKIT_PAID`.

SQL legacy yang ekuivalen:

```sql
UPDATE [JKT00APS06].[Car3INetwork].[dbo].[TRX_STATERKIT_PAID]
SET TGL_PEMBAYARAN = @TanggalPembayaran
WHERE NO_VA = @VANomor;
```

Payload:

```json
{
  "paymentDate": "2026-04-13T17:55:00",
  "reason": "Tanggal paid perlu disamakan dengan bukti mutasi FMS.",
  "dryRun": true
}
```

### `POST /api/va-recon/mutasi/{mutasiId}/fix-va`

Tujuan: koreksi `MutasiVANomor`.

SQL legacy yang ekuivalen:

```sql
UPDATE [JKT00APS06].[FMS].[dbo].[Mutasi]
SET MutasiVANomor = @VaSuffix
WHERE MutasiId = @MutasiId;
```

Payload:

```json
{
  "vaNo": "025402831292",
  "status": "Valid",
  "mutasiUsedAmount": 0,
  "reason": "Mutasi ada tetapi nomor VA suffix salah.",
  "dryRun": true
}
```

### `POST /api/va-recon/mutasi/{mutasiId}/sync-va-date`

Tujuan: set `MutasiVADate = MutasiTanggal`.

SQL legacy yang ekuivalen:

```sql
UPDATE [JKT00APS06].[FMS].[dbo].[Mutasi]
SET MutasiVADate = MutasiTanggal
WHERE MutasiVANomor = @VaSuffix;
```

Payload:

```json
{
  "vaNo": "025402831292",
  "reason": "Tanggal VA kosong sehingga proses rekonsiliasi tidak membaca mutasi.",
  "dryRun": true
}
```

## Query Diagnostik Aman

Gunakan query read-only berikut untuk cek singkat.

```sql
DECLARE @VANomor NVARCHAR(30);
SET @VANomor = '025402831292';

SELECT
    NO_TRANSAKSI,
    NO_VA,
    TGL_PEMBAYARAN,
    TGL_PROSES
FROM [JKT00APS06].[Car3INetwork].[dbo].[TRX_STATERKIT_PAID]
WHERE NO_VA = @VANomor;

SELECT *
FROM [JKT00APS06].[Car3INetwork].[dbo].[TRX_STATERKIT]
WHERE NO_VA = @VANomor;

SELECT *
FROM [JKT00APS06].[FMS].[dbo].[Mutasi]
WHERE MutasiVANomor = RIGHT(@VANomor, 7);

DECLARE @TanggalAwal DATE = '2026-05-01';
DECLARE @TanggalAkhir DATE = '2026-05-31';

SELECT *
FROM [JKT00APS06].[FMS].[dbo].[Mutasi]
WHERE MutasiTanggal >= @TanggalAwal
  AND MutasiTanggal < DATEADD(DAY, 1, @TanggalAkhir)
ORDER BY MutasiTanggal DESC;

SELECT TOP (1000)
    ID_TRX_VA,
    NOVA,
    NO_TRANSAKSI,
    NAMA,
    TOTAL,
    PAIDUP,
    CREATE_DATE,
    LAST_UPDATE,
    MEMBER_ID
FROM [DB3iNetworks].[dbo].[TRX_VA_CKB]
WHERE NOVA = @VANomor;

SELECT
    ROW_NUMBER() OVER(ORDER BY c.MutasiVADate ASC) AS No,
    a.leader_id AS No_ID,
    b.cnoagent AS KODE_AGEN,
    a.id_transaksi AS NO_ORDER,
    a.tgl_transaksi AS TGL_ORDER,
    a.jumlah_beli AS JUMLAH,
    a.no_va AS NO_VA,
    a.total AS NILAI_TRANSFER,
    c.MutasiVADate AS TGL_TRANSFER,
    b.cnoid AS NO_KTP,
    b.cemail AS EMAIL,
    b.cnama AS NAMA,
    b.cnonpwp AS NPWP,
    b.calamat AS ALAMAT
FROM [JKT00APS06].[Car3INetwork].[dbo].[transaksi_pembelian_kit] a WITH (NOLOCK)
INNER JOIN [JKT00APS06].[FMS].[dbo].[Mutasi] c WITH (NOLOCK)
    ON a.no_va = c.MutasiVAKodePT + c.MutasiVANomor COLLATE DATABASE_DEFAULT
LEFT JOIN [JKV00DBS12].[mlmcar].[dbo].[mmember] b WITH (NOLOCK)
    ON a.leader_id = b.cnombr
WHERE c.[Status] = 'Valid'
  AND a.no_va = @VANomor;

SELECT TOP (20) s.*
FROM [JKT00APS06].[Car3INetwork].[dbo].[tbl_staterkit] s WITH (NOLOCK)
INNER JOIN [JKT00APS06].[Car3INetwork].[dbo].[transaksi_pembelian_kit] a WITH (NOLOCK)
    ON s.ID_TRANSAKSI = a.id_transaksi
WHERE a.no_va = @VANomor;

SELECT TOP (20) m.*
FROM [JKT00APS06].[Car3INetwork].[dbo].[mst_staterkit] m WITH (NOLOCK)
INNER JOIN [JKT00APS06].[Car3INetwork].[dbo].[tbl_staterkit] s WITH (NOLOCK)
    ON m.id_staterkit = s.id_staterkit
INNER JOIN [JKT00APS06].[Car3INetwork].[dbo].[transaksi_pembelian_kit] a WITH (NOLOCK)
    ON s.ID_TRANSAKSI = a.id_transaksi
WHERE a.no_va = @VANomor;
```

## Guardrail Operasional

- Jangan expose koneksi SQL Server ke frontend.
- Jangan tampilkan credential database di log atau response.
- Semua endpoint write wajib:
  - API key atau token admin.
  - `dryRun` default true.
  - `reason` wajib.
  - Audit before/after.
  - Validasi VA suffix `RIGHT(vaNo, 7)`.
  - Validasi jumlah baris terdampak.
- Hindari `DELETE Mutasi` dari API MVP. Jika perlu, buat fitur void/mark invalid setelah aturan bisnis jelas.
- Insert mutasi manual hanya boleh untuk kasus pembayaran benar-benar belum ada, bukan untuk memperbaiki mutasi yang sudah ada. Jika mutasi ada tetapi VA salah, gunakan endpoint koreksi VA.
- Jika satu `MutasiId` punya nominal besar atau dipakai transaksi lain, API harus menolak auto-fix dan meminta review manual.

## Deliverable Fase 8

1. Dokumen mapping dan diagnosis VA FMS.
2. API ASP.NET / .NET Core terpisah untuk cek VA read-only di server internal company.
3. API milestone pembayaran VA untuk melihat bottleneck dari VA, pembelian kit, mutasi, starterkit, paid, dan master starterkit.
4. API daftar mutasi dengan filter tanggal, VA penuh, VA suffix, dan status.
5. API tambah mutasi manual dengan dry-run, validasi duplikat, dan audit log.
6. Endpoint dry-run untuk semua aksi koreksi.
7. Endpoint write terbatas dengan audit log.
8. UI admin ringan di `CKB2026` untuk input nomor VA, melihat diagnosis, melihat tabel mutasi, dan tambah mutasi manual.
9. Integrasi proses retry/reset starterkit setelah approval admin.
10. UAT dengan contoh VA bermasalah historis.
