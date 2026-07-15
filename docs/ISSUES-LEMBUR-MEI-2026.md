# Checklist Masalah Lembur Mei 2026

Validator ringkas tanpa nama dapat dijalankan dengan:

```powershell
python CKB2026\tools\audit_overtime_may_2026_issues.py
```

Tambahkan `--details` hanya saat perlu melihat nama dan row sumber karena output tersebut mengandung data pribadi.

## Prioritas Material

Keputusan rule: batas normal lembur harian adalah 4 jam, tetapi bukan hard stop. Paid hours di atas 4 jam boleh diajukan sebagai override jika actual hours mencukupi, alasan override diisi, dan koreksi memperoleh approval. Actual hours tidak boleh dipotong atau ditimpa.

### 1. Satu ID Dipakai Dua Nama

Periksa sheet `RINCIAN LMBR OUTSOU CAR`:

| ID | Kandidat nama dan lokasi | Nilai blok |
| --- | --- | ---: |
| `80248` | SYARIFUDIN row 313, ID row 314 | Rp3.028.439, total row 348 |
| `80248` | TUGIYONO row 421, ID row 422 | Rp3.884.306, total row 459 |
| `80231` | ALDO FAHREZI row 672, ID row 673 | Rp790.000, total row 687 |
| `80231` | GHIBRAN ARYASENA AVIYANTO row 690, ID row 691 | Rp135.000, total row 703 |

Keempat blok memiliki transaksi bernilai, sehingga salah ID dapat memindahkan hak lembur antarorang dan diklasifikasikan material.

Keputusan sementara 14 Juli 2026: blok TUGIYONO memakai nomor efektif `80206`, sedangkan nilai asli `80248` tetap disimpan sebagai sumber audit. Master `80206` diberi nama TUGIYONO dan diaktifkan; 17 raw attendance serta 33 segmen rincian berhasil ditautkan berdasarkan tanggal. ID `80248` digunakan untuk SYARIFUDIN berdasarkan bukti eksplisit workbook Juni 2025. Keputusan TUGIYONO masih perlu diganti bila master resmi menunjukkan nomor lain.

Keputusan 14 Juli 2026 untuk konflik `80231`: ALDO FAHREZI tetap memakai `80231`, sedangkan GHIBRAN ARYASENA AVIYANTO memakai nomor efektif `80234`. Bukti terdiri dari kecocokan raw Mei 10/10 untuk ALDO dan 8/8 untuk GHIBRAN serta identitas eksplisit pada workbook absensi Juni 2025. Master `80234` sudah diaktifkan, 17 raw attendance dipulihkan, dan seluruh 8 segmen GHIBRAN ditautkan. Nilai asli `80231` pada blok GHIBRAN tetap tersimpan untuk audit.

### 2. Incomplete Punch yang Dipakai pada Lembur Dibayar

Sumber absensi: `Absensi Outsource Mei 2026 (1).xlsx`, sheet `Sheet1 (2)`. Terdapat 82 row material pada 14 ID:

| ID | Missing | Row absensi yang perlu diperiksa |
| --- | --- | --- |
| `80009` | IN | 95 |
| `80088` | OUT | 250 |
| `80108` | IN | 297 |
| `80112` | OUT | 316, 318, 319, 320, 322, 326; IN: 323, 328 |
| `80114` | IN | 344, 345, 351, 352, 355, 356, 357 |
| `80118` | OUT | 358, 361, 364, 367; IN: 359, 360, 362, 363, 365, 366, 368 |
| `80121` | IN | 374 |
| `80176` | OUT | 558, 563 |
| `80239` | OUT | 1049, 1057 |
| `80247` | OUT | 1131-1135, 1137-1138, 1140-1144; IN: 1136, 1139 |
| `80248` | OUT | 1146-1150, 1152-1155, 1157; IN: 1151 |
| `80249` | OUT | 1159, 1160, 1162, 1163, 1165-1167, 1169, 1171 |
| `80251` | OUT | 1172-1184 |
| `80257` | OUT | 1281 |

Material berarti tanggal absensi tersebut ditemukan pada blok lembur dengan `jam dibayar > 0`. Waktu revisi di workbook lembur harus dikonfirmasi sebagai koreksi manual, bukan dianggap berasal dari raw punch.

### 3. ID Lembur Tidak Ada pada Raw Attendance Mei

| ID | Nama pada blok lembur | Lokasi |
| --- | --- | --- |
| `80212` | RIZKI RAMADHAN | `RINCIAN LEMBUR CKB-DM` row 393, ID row 394 |
| `80237` | MUHAMMAD AKBAR | `RINCIAN LMBR OUTSOU CAR` row 231, ID row 232 |
| `80246` | JAYA | `RINCIAN LEMBUR CKB-DM` row 430, ID row 432 |

Periksa apakah ketiganya memakai sumber absensi lain, salah periode, atau employee ID pada workbook lembur salah.

## Perlu Konfirmasi, Kemungkinan Tidak Material

### 4. Formula `#REF!`

- Lokasi: `RINCIAN LMBR OUTSOU CAR!S776`.
- Formula: `=R759+R743+R694+R716+R678+#REF!+#REF!`.
- Row sekitar 762-776 berisi periode Maret 2026, bukan detail Mei 2026.
- Tidak ditemukan formula lain yang mereferensikan `S776`; control total rekap Mei tetap memiliki cached value valid.

Kesimpulan sementara: tidak memengaruhi total rekap Mei Rp78.276.254, tetapi tetap perlu diperbaiki atau blok historis dikeluarkan dari template final.

### 5. Variasi Nama yang ID-nya Konsisten

Pasangan berikut berbeda ejaan atau tingkat kelengkapan, tetapi belum menunjukkan dua orang berbeda:

- `80001`: FATURRAHMAN / FATHURROHMAN.
- `80132`: IFNI RAHMA / IFNI RAHMA YANTI.
- `80145`: ZAQIYAH / ZAQIYATUN ZAQIYAH.
- `80176`: GUGUN / GUGUN GUMELAR.
- `80209`: ANY RIZKYANA / ANI RIZKYANA.
- `80258`: M SAHRIL RAMADHAN / M SAHRIL.

Konfirmasi nama resmi diperlukan untuk master, tetapi variasi ini tidak mengubah nominal selama employee ID benar.

## Exception Lain

Total incomplete punch adalah 175 row pada 34 ID. Sebanyak 82 row sudah teridentifikasi material di atas. Sisa 93 row belum ditemukan berpasangan dengan tanggal lembur dibayar melalui mapping ID yang tersedia. Statusnya bukan otomatis aman karena 30 dari 77 ID raw belum memiliki ID eksplisit pada blok lembur; review dapat diprioritaskan setelah tiga kelompok material selesai.

## Catatan Setelah MVP

- Generate approved correction dan override harian sudah aktif.
- Batas mingguan 18 jam, termasuk minggu lintas bulan, sudah aktif dan memiliki acceptance test 8+8+8 jam menjadi 18 jam regular + 6 jam excess.
- Golden report Mei sudah tersimpan sebagai snapshot tervalidasi: 60 penerima, 778 detail, dan total diterima Rp78.276.254. Validator workbook-versus-API berstatus `PASS`.
- RONALD JULIANSYA P pada row rekap 32 memiliki Rp573.064 diterima tetapi alokasi CAR/CKB kosong. Sistem menampilkan exception ini dan tidak membagi otomatis.
- Sebanyak 37 detail golden report belum dipetakan ke master tenaga karena ID sumber kosong atau konflik. Sumber sheet/row tetap disimpan untuk konfirmasi.
- Salary base master Mei masih perlu dilengkapi sebelum nominal generate dianggap valid.
- Makan, transport, allocation CAR, dan adjustment manual belum boleh diasumsikan sama hanya karena total jam cocok.
