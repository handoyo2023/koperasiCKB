# Mapping Master dari Rincian Lembur Mei 2026

## Sumber Patokan

- Workbook: `REFERENCE/LEMBUR 05-MEI 2026 PT CKB DM ke P Handoyo.xlsx`.
- Sheet: `RINCIAN  LEMBUR   CKB -DM` dan `RINCIAN  LMBR OUTSOU CAR`.
- Seluruh 65 blok identitas dipakai sebagai patokan master, termasuk blok yang tidak mempunyai transaksi Mei.
- Hanya 778 baris transaksi Mei yang dipakai sebagai history acuan koreksi absensi.
- Workbook absensi tidak dipakai untuk konfirmasi otomatis nama. Pengecualian hanya override `80206` untuk TUGIYONO dan koreksi `80234` untuk GHIBRAN yang diputuskan user; nomor asli workbook lembur tetap disimpan untuk audit.

## Hasil Mapping Master

- 65 blok identitas diperiksa.
- 57 blok atau 52 ID efektif berhasil dikonfirmasi dan dihubungkan ke master tenaga setelah dua override identitas.
- 29 nama master diperbarui pada proses awal berbasis transaksi Mei.
- 5 nama tambahan diperbarui setelah seluruh blok diperiksa.
- 1 master baru, ID `80212` atas nama RIZKI RAMADHAN, dibuat karena ID dan nama tunggal pada rincian.
- Raw attendance sumber tidak ditimpa; masing-masing 17 baris `80206` dan `80234` dipulihkan dari workbook absensi dan dicatat sebagai bagian batch aktif.
- Terdapat 52 revision history identitas untuk batch workbook aktif.

ID unik yang sudah terkonfirmasi:

```text
80001, 80004, 80007, 80008, 80009, 80051, 80088, 80096,
80102, 80108, 80112, 80113, 80114, 80118, 80121, 80132,
80145, 80148, 80154, 80155, 80160, 80176, 80190, 80193,
80200, 80202, 80204, 80206, 80209, 80211, 80212, 80214, 80215,
80224, 80229, 80230, 80231, 80234, 80235, 80236, 80237, 80239, 80242,
80246, 80247, 80248, 80249, 80251, 80252, 80257, 80258, 80259
```

Blok tanpa transaksi Mei yang tetap dipakai untuk master:

| ID | Nama | Lokasi |
| --- | --- | --- |
| `80148` | FRETS ERIC | `RINCIAN  LMBR OUTSOU CAR`, nama row 517, ID row 518 |
| `80154` | MIKA ISMAIL | `RINCIAN  LMBR OUTSOU CAR`, nama row 461, ID row 463; juga row 824/826 |
| `80211` | WACHID SALIM | `RINCIAN  LEMBUR   CKB -DM`, nama row 526, ID row 527 |
| `80242` | DIMAS MULYO WICAKSONO | `RINCIAN  LMBR OUTSOU CAR`, nama row 19, ID row 20 |
| `80246` | JAYA | `RINCIAN  LEMBUR   CKB -DM`, nama row 430, ID row 432 |

## Koreksi ID ALDO dan GHIBRAN

- ALDO FAHREZI tetap memakai nomor efektif `80231`; pola raw Mei cocok pada 10 dari 10 tanggal dan jam keluar.
- Blok GHIBRAN row 690/691 menyimpan nomor asli Excel `80231`, tetapi nomor efektifnya dikoreksi menjadi `80234`.
- Identitas eksplisit pada `Rekap Absen Outsource - JUNI 2025.xlsx`, sheet `Sheet1 (2)`, row 188 dan 211 mengonfirmasi `80231` untuk ALDO serta `80234` untuk GHIBRAN.
- Master `80234` diaktifkan dan diberi nama GHIBRAN ARYASENA AVIYANTO.
- Sebanyak 17 raw attendance `80234` dipulihkan; seluruh 8 segmen rincian GHIBRAN terhubung berdasarkan tanggal.
- Nomor asli `80231` pada blok GHIBRAN tidak ditimpa dan tetap tersedia dalam history audit.

## Override Sementara TUGIYONO

Keputusan sementara user sudah diterapkan dengan audit lengkap:

- Nilai asli workbook tetap disimpan: blok TUGIYONO row 421/422 mencantumkan `80248`.
- Nomor efektif sementara TUGIYONO adalah `80206`.
- Master `80206` diaktifkan dan namanya diubah menjadi TUGIYONO.
- Nomor `80248` sekarang efektif untuk SYARIFUDIN, didukung referensi workbook Juni 2025.
- Sebanyak 17 raw attendance `80206` dipulihkan dari `Sheet1 (2)` dan 33 segmen rincian TUGIYONO terhubung berdasarkan tanggal.
- Override dapat dibatalkan atau diganti setelah master resmi diterima; sumber asli Excel tidak ditimpa.

Tidak ada konflik identitas bernomor yang masih terbuka setelah kedua override diterapkan.

Blok tanpa nomor tenaga, tidak ditebak dari nama:

| Nama | Lokasi |
| --- | --- |
| AYUB | `RINCIAN  LMBR OUTSOU CAR`, row 9 |
| JAYUSMAN A | `RINCIAN  LEMBUR   CKB -DM`, row 274 |
| RAHMAT HIDAYAT | `RINCIAN  LEMBUR   CKB -DM`, row 499 |
| RIO BUDI UTOMO | `RINCIAN  LEMBUR   CKB -DM`, row 508 |
| HENRY TALA | `RINCIAN  LEMBUR   CKB -DM`, row 517 |
| IMAT RUHIMAT | `RINCIAN  LEMBUR   CKB -DM`, row 536 |
| RONALD JULIANSYA P | `RINCIAN  LEMBUR   CKB -DM`, row 545 |
| RESTYO BUDI P | `RINCIAN  LMBR OUTSOU CAR`, row 214 |

## History Acuan Absensi

Status 778 baris transaksi Mei:

| Status | Jumlah | Arti |
| --- | ---: | --- |
| `matched` | 685 | ID efektif dan tanggal mempunyai tepat satu pasangan raw attendance. |
| `raw_not_found` | 61 | ID valid, tetapi tanggal transaksi rincian tidak ditemukan pada raw attendance. |
| `identity_conflict` | 0 | Tidak ada konflik ID bernomor yang masih terbuka. |
| `missing_worker_no` | 32 | Blok rincian tidak mempunyai nomor tenaga. |
| `multiple_raw_rows` | 0 | Tidak ada ID-tanggal yang mempunyai lebih dari satu raw attendance. |

Seluruh 778 baris rincian sudah dimaterialisasi sebagai data koreksi rekonsiliasi tanpa menimpa raw attendance:

- 685 koreksi berstatus `reconciled` karena mempunyai pasangan raw attendance.
- 93 koreksi berstatus `needs_review`, terdiri dari 61 tanpa pasangan tanggal dan 32 tanpa nomor tenaga.
- Sebanyak 117 raw punch mempunyai lebih dari satu segmen rincian; setiap segmen tetap disimpan sebagai koreksi terpisah agar jam dan sumber pendanaan Excel tidak hilang.
- Koreksi rekonsiliasi ini adalah bukti hasil pencocokan, bukan approval otomatis untuk generate lembur.

ID yang seluruh transaksi rincian Meinya tidak ditemukan pada raw attendance:

- `80212` RIZKI RAMADHAN: 5 baris.
- `80237` MUHAMMAD AKBAR: 18 baris.

ID yang hanya sebagian tanggalnya tidak ditemukan pada raw attendance:

- `80004` EKO PUJIANTO: 1 baris.
- `80114` UMARGONO: 5 baris.
- `80118` RONI ANWAR: 12 baris.
- `80121` TARYONO: 2 baris.
- `80132` IFNI RAHMA YANTI: 1 baris.
- `80239` DAPIK: 2 baris.
- `80247` RUBINGAN: 2 baris.
- `80249` DJUMADI: 2 baris.
- `80251` NUR YAHMAN: 5 baris.

## Data Absensi di Luar Patokan Rincian

Dua puluh delapan ID berikut ada di file absensi Mei, tetapi belum mempunyai keputusan mapping pada blok rincian. Master tenaga untuk ID tersebut berstatus `nonaktif`; barisnya dilewati saat upload dan tidak dimasukkan ke detail absensi:

```text
80002, 80011, 80012, 80018, 80019, 80020, 80029, 80126,
80152, 80166, 80175, 80185, 80187, 80188, 80197,
80216, 80217, 80218, 80219, 80228, 80232, 80241,
80244, 80245, 80254, 80255, 80256, 80260
```

Aturan upload:

- Lookup nomor tenaga hanya memakai master berstatus `aktif`.
- Nomor yang tidak ditemukan atau cocok dengan master `nonaktif` dihitung sebagai `dilewati` dan tidak dibuat sebagai raw punch.
- Batch menyimpan jumlah baris sumber, jumlah diterima, dan jumlah dilewati agar kontrol upload tetap dapat diaudit.
- Tenaga dapat diaktifkan kembali setelah user memastikan nomor dan identitasnya memang termasuk lingkup outsource yang diproses.

## Aturan Proses Ulang

1. User mengisi keputusan untuk dua ID konflik dan delapan blok tanpa nomor.
2. Data rincian atau master diperbaiki tanpa mengubah raw attendance.
3. Jalankan `Proses Ulang Mapping Rincian` pada detail absensi periode Mei 2026.
4. Sistem memperbarui link history secara idempotent; baris history tidak digandakan dan baris di luar rincian tidak dimasukkan ke detail absensi.
5. Sample laporan tetap mengambil golden snapshot workbook sampai rule perhitungan sistem dinyatakan parity.
