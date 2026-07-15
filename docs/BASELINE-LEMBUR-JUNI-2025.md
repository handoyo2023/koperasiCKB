# Baseline Teknis Lembur Juni 2025

Tanggal audit: 14 Juli 2026  
Baseline ID: `outsource-overtime-2025-06-v1`  
Status: baseline teknis selesai; keputusan mekanisme koreksi manual sudah dikonfirmasi, sedangkan mapping identitas, formula lain, dan visual masih menunggu sign-off user operasional.

## Tujuan

Dokumen ini membekukan hasil Tahap 0 dari `PLAN-LEMBUR-EXCEL-PARITY.md`. Baseline dipakai untuk membangun import staging dan calculation engine tanpa menyalin nama, rekening, gaji, atau data personal lain ke dokumen baru.

## Input yang Dikunci

| Sumber | SHA-256 | Peran |
| --- | --- | --- |
| `REFERENCE/Rekap Absen Outsource - JUNI 2025.xlsx` | `c8cf9d3a788870d6c73d185ddce860a981e700c2458a9dfc9a865f1c8a2709b3` | Raw punch aktual |
| `REFERENCE/LEMBUR 06- JUNI 2025 PT CKB DM .xlsx` | `cf04442e8ace826b06e335d91f30388e37b625945448c2ce4c4876903288fa78` | Jam dibayar, formula, adjustment, allocation, nominal, dan bentuk dokumen |

Perubahan byte pada salah satu file akan membuat validator gagal. Jika user menetapkan workbook revisi, baseline harus dibuat sebagai versi baru dan tidak menimpa `v1`.

## Klasifikasi Workbook Absensi

| Sheet | Baris | ID tenaga | Lengkap | Missing IN | Missing OUT | Keputusan |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `Sheet1` | 1.430 | 77 | 1.307 | 48 | 75 | Sumber transaksi raw |
| `Sheet2` | 389 | 19 | 381 | 4 | 4 | Subset untuk mapping/review |
| `Sheet1 (2)` | 253 | 13 | 253 | 0 | 0 | Subset untuk mapping/review |

Seluruh 642 baris gabungan dua sheet subset sudah ada pada `Sheet1`. Importer tidak boleh membuat transaksi dari kedua sheet tersebut. Nilai nama/ID pada sheet subset hanya membantu mapping; ditemukan setidaknya satu ID pendek/tidak valid sehingga mapping tetap memerlukan review.

## Klasifikasi Workbook Lembur

| Sheet | Peran baseline | Baris tanggal Juni 2025 |
| --- | --- | ---: |
| `Sheet1` | Template pembuka | - |
| `REKAP CKB-DM DATA ASLI` | Rekap utama, rekap bagian, dan transfer | 57 penerima pada rekap utama |
| ` PD CKB DM ` | Permintaan dana | - |
| `RINCIAN  LEMBUR   CKB -DM` | Detail utama CKB-DM | 360 |
| `RINCIAN  LMBR OUTSOU CARASL (2)` | Detail utama outsource | 473 |
| `RINCIAN  pjam driver RIAN ARI` | Detail kasus agency/driver | 4 |
| `CAT RINC  LBR DIBYR CAR TEH (3)` | View/alokasi pembayaran CAR | 47, tidak diimpor sebagai lembur baru |
| `CAT RINC  LBR DIBYR CAR TEH-CS ` | Arsip tersembunyi data 2023 | Tidak masuk baseline transaksi |

Total kandidat detail utama adalah 837 baris. Workbook memiliki 8.389 formula. Cached value juga mengandung 7 error formula pada blok lama/khusus (`#REF!` dan `#VALUE!`); baris tersebut tidak boleh menjadi transaksi final tanpa keputusan review.

## Rekonsiliasi Identitas

Hasil teknis awal:

- 77 ID terdapat pada raw absensi;
- 47 ID unik terbaca eksplisit pada blok detail utama;
- 46 dari 47 ID eksplisit ditemukan pada raw absensi;
- 11 blok detail tidak memiliki ID eksplisit yang dapat dibaca secara deterministik;
- terdapat perbedaan singkatan, typo, dan variasi ejaan nama antara kedua workbook.

Aturan mapping yang dibekukan:

1. Exact employee ID menjadi kunci utama.
2. Nama tidak boleh menggabungkan data secara otomatis; nama hanya kandidat pencarian.
3. ID tidak ditemukan, ID placeholder, ID tidak valid, dan blok tanpa ID masuk review queue.
4. Keputusan mapping menyimpan sumber sheet/row, reviewer, waktu keputusan, dan alasan.
5. Satu baris raw tidak boleh dipetakan ke lebih dari satu tenaga atau dihitung dua kali.

## Control Totals

| Komponen | Nilai baseline |
| --- | ---: |
| Total lembur | Rp75.265.994 |
| Transport | Rp675.000 |
| Uang makan | Rp1.850.000 |
| Potongan/selisih | -Rp842.500 |
| Total diterima | Rp76.948.494 |
| Permintaan dana | Rp61.479.523 |

Nilai permintaan dana pada `PD CKB DM` dan lembar pembuka harus sama. Sistem belum dianggap balance jika hanya total akhir yang cocok tetapi subtotal penerima, bagian, transfer, pembayar, atau allocation berbeda.

## Formula dan Aturan yang Dibekukan

- tarif per jam memakai gaji periode dibagi 173;
- durasi aktual dan jam dibayar adalah dua nilai berbeda;
- pembulatan jam mengikuti bucket setengah jam yang disetujui user;
- hari kerja memakai koefisien 1,5 untuk jam pertama dan 2 untuk jam berikutnya;
- hari libur pada workbook menempatkan jam dibayar pada koefisien 2;
- batas 4 jam per hari dan 18 jam per minggu tidak boleh menghilangkan actual hours;
- kelebihan dicatat sebagai jam khusus dikali Rp10.000, bukan flat sekali per transaksi;
- komponen khusus 7 jam memakai tarif Rp40.000 sesuai kolom workbook;
- uang makan, transport, adjustment, dan allocation dapat berasal dari keputusan manual dan wajib memiliki alasan;
- pembulatan nominal dilakukan pada komponen yang sama dengan formula workbook.

## Keputusan Koreksi Manual

User mengonfirmasi pada 14 Juli 2026 bahwa workbook lembur merupakan hasil review dan koreksi manual atas raw attendance. Karena itu:

- raw punch tidak boleh diubah atau dihapus;
- hasil lembur final boleh berbeda dari raw punch setelah direview;
- revisi wajib menyimpan waktu sebelum dan sesudah koreksi, alasan lembur, sumber biaya, bukti/catatan, pembuat, reviewer, dan waktu keputusan;
- user harus dapat memasukkan jam selesai pada hari berikutnya tanpa membuat durasi negatif;
- user harus dapat membedakan actual hours, paid hours, jam koefisien, dan excess hours;
- incomplete punch tidak otomatis ditolak jika ada dasar koreksi manual yang disetujui;
- koreksi tanpa alasan tidak boleh masuk proses approval periode.

Acceptance case pertama berasal dari `RINCIAN  LEMBUR   CKB -DM` row 23:

| Field | Nilai baseline |
| --- | --- |
| Raw attendance | IN `06:34:51`, OUT kosong |
| Waktu lembur hasil review | `08:00` sampai `00:00` hari berikutnya |
| Actual hours | 16 jam |
| Paid hours | 15 jam |
| Koefisien hari libur | 8 jam x 2 = 16 |
| Excess hours | 7 jam x Rp10.000 |
| Uang makan | Rp10.000 |
| Funding source | CAR |
| Alasan pada workbook | `rmh duka`, dikonfirmasi user sebagai membantu rumah duka direksi |

Sistem dinyatakan benar untuk kasus ini jika perhitungan dapat direproduksi tanpa mengisi paksa missing OUT pada raw attendance dan seluruh keputusan manual terlihat pada audit trail.

## Struktur Dokumen Golden

Dokumen yang wajib direplikasi pada mode preview/print:

1. lembar pembuka;
2. rekap penerima;
3. rekap per bagian;
4. rekap transfer;
5. permintaan dana;
6. rincian lembur per tenaga/kelompok;
7. rincian alokasi CAR;
8. rincian/tagihan agency atau driver khusus.

Label tahun lama, blok historis yang mengandung formula error, dan sheet tersembunyi 2023 diklasifikasikan sebagai artefak lama. Elemen tersebut tidak menjadi golden visual sampai user menyatakan sebaliknya.

## Validator

Jalankan dari root workspace:

```powershell
python CKB2026\tools\audit_overtime_june_2025.py
```

Validator hanya mengeluarkan ringkasan tanpa nama, rekening, atau gaji. Exit code `0` berarti checksum, jumlah baris, formula, dan control totals sama dengan baseline ini.

## Sign-off yang Masih Dibutuhkan

- User operasional menyetujui 57 penerima dan 837 detail sebagai cakupan transaksi Juni 2025.
- User menentukan hasil review per baris untuk sisa incomplete punch; mekanisme koreksi manual dan audit trail sudah disetujui.
- User menyetujui mapping blok tanpa ID dan perbedaan ejaan nama.
- User memastikan formula khusus 7 jam, batas mingguan, makan/transport, serta alokasi CAR/agency.
- User memilih dokumen golden setelah label lama dan formula error dikeluarkan.

Tahap 1 boleh mulai dari staging dan review queue dengan status baseline ini. Posting transaksi final dan klaim parity belum boleh dilakukan sebelum sign-off di atas selesai.

## Status Implementasi Tahap 1

Baseline staging dan koreksi absensi mulai aktif pada 14 Juli 2026:

- workbook absensi dapat diimpor ke staging tanpa mengubah raw punch;
- import menyimpan batch, checksum, sheet sumber, dan nomor row sumber;
- import ulang payload yang sama bersifat idempotent;
- review queue memisahkan data lengkap, missing IN, dan missing OUT;
- koreksi memiliki status `draft`, `submitted`, `approved`, `rejected`, dan `cancelled`;
- setiap perubahan koreksi menyimpan snapshot revision untuk audit trail;
- jam selesai hari berikutnya didukung dan acceptance case row 23 menghasilkan durasi aktual 16 jam;
- approval dan rejection dipisahkan dari aksi pembuat koreksi.

Hasil import aktual `Rekap Absen Outsource - JUNI 2025.xlsx`:

| Komponen | Hasil staging |
| --- | ---: |
| Raw punch | 1.430 |
| Complete punch | 1.307 |
| Exception | 123 |
| Missing IN | 48 |
| Missing OUT | 75 |
| Master tenaga dari ID absensi | 77 |
| Terhubung ke master tenaga aktif | 1.430 |
| Belum terhubung ke master tenaga aktif | 0 |

Mapping ID selesai dijalankan pada 14 Juli 2026 menggunakan exact employee ID `800xx`; tidak ada pencocokan otomatis berdasarkan nama. Workbook absensi tidak memiliki kolom nama atau jabatan, sehingga 77 master memakai label `Perlu Mapping Nama - 800xx` sampai identitas diverifikasi dari sumber resmi. Koreksi yang sudah approved juga belum dipakai oleh mesin generate lembur; integrasi tersebut merupakan Tahap 2 dan harus memakai approved correction sebagai overlay atas raw punch, bukan menimpa raw data.

### Audit Ulang Mapping Nama

Audit konservatif dijalankan dengan `tools/audit_worker_mapping_june_2025.py`. Aturan sumbernya:

- kolom `B` di dalam batas satu blok rincian boleh menjadi bukti ID untuk nama pembuka blok;
- pasangan eksplisit `AB:AC` dicatat sebagai sumber referensi tersendiri;
- kolom raw attendance `V:AA` tidak boleh dihubungkan ke nama berdasarkan posisi row karena daftar tersebut berjalan independen dari blok `A:S`;
- sheet historis `CAT RINC LBR DIBYR CAR TEH-CS` tidak dipakai untuk menetapkan identitas Juni 2025;
- kandidat berbeda tidak digabung otomatis meskipun nama terlihat mirip.

Hasil audit:

| Klasifikasi | Jumlah ID |
| --- | ---: |
| ID pada raw attendance | 77 |
| Memiliki kandidat mapping terstruktur | 48 |
| Belum memiliki kandidat nama | 29 |
| Reference pair dan blok sama persis | 7 |
| Hanya memiliki reference pair | 2 |
| Hanya memiliki satu nama konsisten dalam blok | 31 |
| Konflik dan perlu review | 8 |
| ID rincian yang tidak ada pada raw attendance | 2 |

Delapan konflik mesin mencakup variasi ejaan/singkatan dan konflik identitas nyata. Keputusan nama belum diposting ke master agar data tidak ditetapkan dari asumsi. Kasus yang sudah diklarifikasi: ID `80212` berada dalam dua blok RIZKI RAMADHAN, ID `80245` memiliki reference pair JAYA, sedangkan blok RAHMAT HIDAYAT belum memiliki employee ID eksplisit.
