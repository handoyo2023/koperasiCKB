# Baseline Lembur Outsource Mei 2026

## Sumber

- Raw attendance: `REFERENCE/Absensi Outsource Mei 2026 (1).xlsx`, sheet utama `Sheet1 (2)`.
- Hasil review lembur: `REFERENCE/LEMBUR 05-MEI 2026 PT CKB DM ke P Handoyo.xlsx`.
- Baseline teknis: `outsource-overtime-2026-05-v2`.

## Status Import

Raw attendance sudah masuk staging sebagai batch `5` untuk periode `2026-05`:

| Komponen | Jumlah |
| --- | ---: |
| Raw punch | 1.340 |
| Employee ID | 77 |
| Complete punch | 1.165 |
| Missing IN | 44 |
| Missing OUT | 131 |
| Mapped row | 1.340 |
| Unmapped row | 0 |

Sebanyak 67 ID sudah ada dari baseline Juni 2025 dan 10 ID baru ditambahkan sebagai master minimal. Sheet pendukung memberi 21 pasangan nama-ID eksplisit; nama lain tetap memakai label review dan tidak ditebak dari posisi row.

## Control Totals Lembur

| Komponen | Nilai |
| --- | ---: |
| Penerima | 60 |
| Detail tanggal Mei | 778 |
| Total lembur | Rp75.631.875 |
| Transport | Rp900.000 |
| Uang makan | Rp1.790.000 |
| Adjustment | -Rp45.621 |
| Total diterima | Rp78.276.254 |
| Dibayar CAR | Rp55.811.834 |
| Beban CKB DM | Rp22.464.420 |

Workbook memiliki 7.323 formula dan satu cached formula error `#REF!` pada `RINCIAN LMBR OUTSOU CAR!S776`. Error berada pada blok historis Maret dan tidak mengubah control total Mei. Hasil review Mei sudah disimpan sebagai golden snapshot tervalidasi: 60 penerima dan 778 detail. Snapshot ini menjadi sumber report pembanding, bukan pengganti raw attendance atau approved correction.

## Rule Override

Batas normal 4 jam per hari berfungsi sebagai warning dan jalur approval, bukan pemotongan mutlak. Koreksi dapat meminta paid hours di atas 4 jam jika:

- paid hours tidak melebihi actual hours;
- alasan override batas harian wajib diisi;
- koreksi melewati submit dan approval;
- actual hours, paid hours, alasan, pembuat, serta approver tersimpan pada audit revision.

## Status Generate MVP

Generate lembur sudah dapat membaca dua sumber:

- absensi legacy yang sudah approved;
- koreksi staging berstatus `approved`.

Hasil dari approved correction menyimpan referensi raw punch dan correction, actual hours, paid hours, excess hours, flag override, serta sumber data. Untuk hari kerja, jam reguler mengikuti batas normal 4 jam. Untuk hari libur, jam reguler maksimal 8 jam. Paid hours di atas batas reguler masuk excess dan dikalikan tarif khusus pada rule. Batas reguler 18 jam per minggu diterapkan berdasarkan ISO week, termasuk minggu yang melintasi pergantian bulan. Tarif memakai komponen `GAJI_POKOK` efektif pada tanggal lembur, dengan fallback ke salary base master. Generate ulang bersifat idempotent berdasarkan correction ID.

Acceptance otomatis membuktikan skenario 8+8+8 jam menghasilkan 18 jam reguler dan 6 jam excess, serta generate ulang tidak menggandakan baris.

## Golden Report Mei 2026

Golden snapshot dapat diimpor dan diverifikasi ulang melalui API:

```powershell
python CKB2026\tools\import_overtime_review_may_2026.py
python CKB2026\tools\verify_overtime_review_may_2026.py
```

Validator membandingkan seluruh control total, 60 baris penerima, dan 778 detail terhadap workbook. Hasil terakhir `PASS` dengan total diterima Rp78.276.254, CAR Rp55.811.834, dan CKB Rp22.464.420. Halaman Laporan Outsource menyediakan preview dan `Print Sesuai Excel` untuk seluruh detail.

Satu exception workbook sengaja tidak dikoreksi otomatis: RONALD JULIANSYA P memiliki nilai diterima Rp573.064 tetapi kolom alokasi CAR dan CKB kosong. Report menampilkan nilai tersebut sebagai `belum dialokasikan` sampai user memberi keputusan. Sebanyak 37 detail juga belum memiliki worker mapping pasti akibat ID kosong/konflik; baris sumber tetap utuh dan tidak dipetakan berdasarkan tebakan nama.

Gap operasional setelah report parity: salary base master Mei perlu dilengkapi dan 82 koreksi material perlu diputuskan user sebelum hasil generate dari raw attendance dapat dibandingkan nol selisih dengan golden snapshot. Komponen manual makan/transport/adjustment serta keputusan alokasi Rp573.064 tidak boleh diasumsikan sistem.

## Validator

```powershell
python CKB2026\tools\audit_overtime_may_2026.py
python CKB2026\tools\verify_overtime_review_may_2026.py
```

Exit code `0` berarti checksum, jumlah raw attendance, jumlah detail, formula, dan control totals sama dengan baseline ini.
