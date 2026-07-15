# Plan Penggantian Workbook Lembur CKB DM

Status Tahap 0 per 14 Juli 2026: baseline teknis `outsource-overtime-2025-06-v1` selesai dan didokumentasikan di `BASELINE-LEMBUR-JUNI-2025.md`. Sign-off bisnis dan visual dari user operasional masih terbuka.

## Goal

Menggantikan proses kerja pada `REFERENCE/LEMBUR 06- JUNI 2025 PT CKB DM .xlsx` dengan modul outsource CKB2026 yang:

- menghasilkan angka yang sama untuk data dan aturan yang sama;
- menyimpan sumber data, koreksi manual, pembagian beban, dan approval secara terlacak;
- menghasilkan paket laporan periode dengan susunan dan tampilan yang sama seperti lembar kerja user;
- tidak lagi bergantung pada formula, copy-paste, atau referensi antarsheet Excel;
- dapat diregenerasi secara idempotent tanpa mengubah periode yang sudah dikunci.

Definisi selesai untuk baseline Juni 2025 adalah selisih Rp0 pada total utama, seluruh penerima dapat ditelusuri sampai detail lemburnya, dan user menyetujui hasil visual dokumen sistem berdampingan dengan workbook acuan.

Sumber raw absensi periode ini adalah `REFERENCE/Rekap Absen Outsource - JUNI 2025.xlsx`. Workbook absensi menjadi sumber waktu punch aktual, sedangkan workbook lembur tetap menjadi sumber truth untuk keputusan jam dibayar, koreksi, alokasi pembayar, nilai final, dan bentuk dokumen.

## Baseline Workbook Absensi

Workbook absensi memiliki tiga sheet tanpa formula perhitungan utama:

| Sheet | Isi | Perlakuan import |
| --- | --- | --- |
| `Sheet1` | 1.430 baris punch Juni 2025 untuk 77 ID tenaga | Sumber raw attendance utama |
| `Sheet2` | 389 baris untuk 19 ID, seluruhnya subset `Sheet1`, dengan nama pada awal blok | Sumber mapping ID-nama dan kelompok review |
| `Sheet1 (2)` | 253 baris untuk 13 ID, seluruhnya subset `Sheet1`, dengan nama pada awal blok | Sumber mapping ID-nama dan kelompok review |

Gabungan `Sheet2` dan `Sheet1 (2)` berisi 642 baris untuk 32 ID dan tidak boleh ditambahkan lagi sebagai transaksi karena akan menduplikasi `Sheet1`.

Pada `Sheet1` ditemukan 123 baris punch tidak lengkap karena `IN`, `OUT`, atau jamnya kosong. Baris ini harus masuk staging dengan status exception, bukan dibuang atau langsung dianggap tidak lembur. Pada subset bernama terdapat 8 baris tidak lengkap di `Sheet2` dan tidak ada baris tidak lengkap di `Sheet1 (2)`.

ID yang terlihat pada rincian lembur mayoritas dapat ditemukan di workbook absensi. Beberapa kode seperti `80000` adalah placeholder, sedangkan `80107` dan `80212` belum ditemukan pada raw attendance dan memerlukan mapping atau bukti manual. Kondisi ini harus diselesaikan pada tahap rekonsiliasi, bukan ditebak oleh importer.

Hubungan kedua workbook tidak satu-banding-satu. Absensi menyimpan punch satu hari kerja, misalnya jam datang sampai pulang, sedangkan workbook lembur dapat membentuk segmen pagi dan sore terpisah, memakai batas jam kerja terjadwal, membulatkan jam, atau mengalokasikan sebagian interval ke CAR/agency. Karena itu jadwal kerja dan hasil review user wajib menjadi lapisan di antara attendance dan overtime.

## Baseline Workbook yang Diaudit

File acuan memiliki 8 sheet, sekitar 8.000 formula, dan 1 sheet tersembunyi. Workbook bukan hanya kalkulator lembur, tetapi paket kerja yang mencakup detail, alokasi pembayar, rekap transfer, permintaan dana, dan tanda tangan.

| Sheet | Fungsi yang terbaca | Keputusan target |
| --- | --- | --- |
| `Sheet1` | Lembar pembuka/pengajuan yang mengambil total permintaan dana | Dibuat sebagai template dokumen pembuka |
| `REKAP CKB-DM DATA ASLI` | Rekap 57 penerima, rekening, bagian, komponen, pembayar, beban CKB, rekap per bagian, dan rekap transfer | Wajib menjadi rekap utama dan daftar transfer |
| ` PD CKB DM ` | Form permintaan dana dan blok tanda tangan | Wajib menjadi dokumen permintaan dana |
| `RINCIAN  LEMBUR   CKB -DM` | Rincian lembur utama per tenaga | Wajib menjadi laporan detail utama |
| `RINCIAN  LMBR OUTSOU CARASL (2)` | Rincian tenaga outsource/area lain | Wajib menjadi laporan detail berdasarkan kelompok |
| `CAT RINC  LBR DIBYR CAR TEH (3)` | Rincian bagian lembur yang dibayar CAR | Menjadi view alokasi pembayar, bukan sumber lembur kedua |
| `RINCIAN  pjam driver RIAN ARI` | Kasus peminjaman driver, alokasi agency, management fee, dan pajak | Menjadi modul alokasi/tagihan khusus |
| `CAT RINC  LBR DIBYR CAR TEH-CS ` | Sheet tersembunyi berisi data lama 2023 | Tidak dimigrasikan sebagai transaksi Juni 2025; disimpan hanya sebagai referensi historis |

Angka kontrol utama workbook:

- total lembur: Rp75.265.994;
- transport: Rp675.000;
- uang makan: Rp1.850.000;
- potongan/selisih: Rp842.500;
- total diterima: Rp76.948.494;
- permintaan dana: Rp61.479.523;
- nilai `PD CKB DM` menjadi total pada lembar pembuka.

Data periode Juni 2025 yang teridentifikasi terdiri dari 57 penerima pada rekap transfer dan 837 baris tanggal pada tiga sumber detail utama: 360 baris rincian CKB-DM, 473 baris rincian outsource, dan 4 baris kasus agency/driver. Ada 47 baris tanggal pada sheet pembayaran CAR yang merupakan view/alokasi dari transaksi utama dan tidak boleh diimpor sebagai lembur baru.

## Kondisi Sistem Saat Ini

Baseline modul sudah mempunyai master tenaga, absensi, aturan lembur, hari libur, generate lembur, summary, approval bertingkat, payroll, billing, export CSV, dan print HTML umum.

Kondisi database lokal saat audit:

- 3 tenaga;
- 3 absensi Juni 2025 dan semuanya approved;
- 0 detail lembur Juni 2025;
- 0 summary lembur Juni 2025.

Frontend sudah menampilkan pembanding Juni 2025 dari `frontend/src/data/outsourceJune2025Excel.js`, tetapi data itu masih fixture statis, bukan hasil kalkulasi backend. Fixture saat ini berisi 92 baris rekap dan 827 baris detail, sehingga belum sama dengan struktur sumber yang sudah diverifikasi: 57 penerima dan 837 baris detail utama. Fixture tidak boleh dijadikan sumber transaksi produksi.

## Gap Data

| Area | Workbook | Sistem sekarang | Gap yang harus ditutup |
| --- | --- | --- | --- |
| Identitas penerima | Nama, nomor tenaga, rekening, bagian, jabatan, gaji | Master tenaga dasar | Tambah data rekening, bagian bisnis, effective salary, dan alias/mapping nama |
| Detail waktu | Bisa lebih dari satu segmen per tanggal, mulai/selesai, actual, jam dibayar | Satu baris absensi dapat menjadi satu lembur | Pisahkan attendance dari overtime entry dan dukung multi-segmen per hari |
| Raw attendance | 1.430 punch untuk 77 ID, termasuk 123 incomplete punch | Database lokal hanya memiliki 3 absensi Juni 2025 | Tambah import batch, raw punch, deduplikasi antarsheet, dan exception review |
| Jadwal kerja | Tersirat dari jabatan dan jam mulai lembur pada workbook | Belum ada schedule history untuk memotong jam normal vs lembur | Tambah work schedule/shift history dan rule pembentukan segmen pagi/sore |
| Jam actual vs dibayar | Disimpan terpisah | Durasi langsung dibatasi maksimum harian | Simpan raw minutes, actual hours, eligible hours, paid hours, dan excluded hours |
| Batas lembur | Maksimum 4 jam/hari dan 18 jam/minggu; kelebihan menjadi komponen khusus | Maksimum harian diterapkan, mingguan belum dihitung | Tambah kalkulasi bucket per tenaga/per minggu dan jejak jam kelebihan |
| Komponen nilai | 1,5; 2; khusus 7 jam; kelebihan Rp10.000/jam; makan/transport | First, next, total, transport generik | Tambah weighted hours, special hours, excess hours, meal, transport, serta tarif masing-masing |
| Koreksi manual | Potongan absensi, selisih bulan lalu, uang makan/transport manual | Catatan umum | Tambah adjustment bertipe, nominal, alasan, bukti, pembuat, dan approver |
| Revisi waktu manual | Workbook dapat menetapkan interval lembur walau raw IN/OUT tidak lengkap | Belum ada raw-versus-revised trace | Simpan raw punch immutable, revised start/end, overnight flag, actual/paid override, alasan, bukti, dan reviewer |
| Pembagian pembayar | CKB, CAR, beban CKB DM, agency, dan kasus khusus | Belum menjadi dimensi transaksi | Tambah funding source, billing destination, allocation amount, dan allocation reason |
| Snapshot periode | Workbook membekukan gaji dan hasil bulan tersebut | Summary dapat diregenerasi dari master aktif | Simpan snapshot rule, gaji, hari libur, tarif, dan identitas saat generate |
| Paket dokumen | Rekap, transfer, permintaan dana, detail, dan tanda tangan saling terkait | Print umum per modul | Tambah overtime period package dan template dokumen versi tertentu |

## Gap Perhitungan Kritis

Calculation engine saat ini belum dapat dipakai untuk rekonsiliasi workbook karena:

1. `duration_hours` dipotong dengan `max_daily_hours` sebelum actual hours disimpan, sehingga jam asli dan jam lebih hilang.
2. `max_weekly_hours` tersedia pada rule tetapi belum dipakai dalam generate.
3. `extra_flat_rate` ditambahkan sekali pada setiap transaksi. Workbook memakai jumlah jam kelebihan dikali Rp10.000.
4. Hari libur di workbook menempatkan seluruh jam yang dibayar pada koefisien 2, sedangkan engine saat ini masih dapat menghitung jam pertama dengan koefisien 1,5.
5. Kolom khusus 7 jam dengan tarif Rp40.000 belum dimodelkan.
6. Uang makan dan transport memiliki syarat serta input manual yang berbeda, tetapi sistem menyimpannya sebagai satu `transport_amount`.
7. Pemilihan rule hanya berdasarkan posisi dan `clock_out`; belum mempertimbangkan jenis segmen pagi/sore, sumber lembur, jadwal kerja, dan override yang terlihat di workbook.
8. Pembulatan harus dilakukan pada komponen yang sama dengan workbook menggunakan perilaku `ROUND`, bukan hanya membulatkan total akhir dua desimal.
9. Approval sekarang diajukan per baris lembur. Workbook diproses sebagai satu paket periode dan memerlukan approval rekap, permintaan dana, serta daftar transfer yang konsisten.

## Model Data Target

Perubahan skema dilakukan bertahap dan tetap mempertahankan tabel baseline yang ada.

### Master dan konfigurasi

- `outsource_workers`: tambah nomor rekening terproteksi, nama rekening, bagian/unit, dan mapping nama sumber.
- `outsource_worker_salary_histories`: gaji berlaku dari/sampai agar tarif periode lama tidak berubah.
- `outsource_work_schedule_histories`: jam kerja normal, shift, toleransi, dan tanggal berlaku.
- `outsource_overtime_rule_versions`: snapshot aturan per tanggal berlaku dan kelompok tenaga.
- `outsource_funding_sources`: CKB, CAR, CKB DM, agency, atau sumber lain.
- `outsource_report_templates`: versi template, label penandatangan, posisi, ukuran kertas, dan status aktif.

### Transaksi

- `outsource_overtime_periods`: header periode, status draft/review/approved/locked/paid, versi kalkulasi, dan control totals.
- `outsource_attendance_import_batches`: identitas workbook, checksum, sheet sumber, jumlah raw, valid, duplikat, dan exception.
- `outsource_attendance_raw_punches`: ID sumber, tanggal, raw IN/OUT, waktu hasil normalisasi, sheet/row asal, dan status validasi.
- `outsource_attendance_exceptions`: missing punch, unknown worker, duplicate, invalid date/time, koreksi, bukti, reviewer, dan keputusan.
- `outsource_overtime_entries`: interval lembur aktual, raw/revised start-end, penanda hari berikutnya, alasan, sumber biaya, dan referensi approval; bukan hanya pasangan langsung satu absensi.
- `outsource_overtime_calculations`: actual, paid, first, next, weighted, special, excess daily, excess weekly, dan nilai per komponen.
- `outsource_overtime_adjustments`: makan, transport, potongan absensi, selisih, koreksi, dan alasan.
- `outsource_overtime_allocations`: pembagian nilai per entry/tenaga ke funding source atau billing destination.
- `outsource_overtime_period_signatories`: pihak mengajukan, menyetujui, mengetahui, tanggal, dan hasil approval.
- `outsource_overtime_import_batches` dan `outsource_overtime_import_errors`: staging, mapping, duplikasi, dan error import workbook.

Nilai rekening, gaji, dan data personal tidak boleh diletakkan lagi sebagai fixture frontend. API wajib melakukan masking rekening untuk grid biasa dan membuka nilai penuh hanya pada dokumen transfer sesuai permission.

## Alur Sistem Target

1. Admin membuat periode lembur.
2. Sistem mengambil master tenaga, salary history, rule version, kalender libur, dan penempatan lalu menyimpannya sebagai snapshot.
3. Workbook absensi diimpor ke raw staging; `Sheet1` menjadi transaksi dan dua sheet lain memperkaya mapping nama tanpa menggandakan baris.
4. User melakukan mapping nama/nomor tenaga, melengkapi missing punch, dan menyetujui exception.
5. Sistem membentuk kandidat segmen lembur dari raw punch, work schedule, hari libur, dan aturan pagi/sore. Segmen dapat dipecah atau dikoreksi dengan alasan.
6. Engine menghitung actual, jam dibayar, koefisien, jam khusus, kelebihan harian/mingguan, makan, dan transport.
7. User mereview exception dan memasukkan adjustment atau alokasi pembayar dengan alasan.
8. Sistem menjalankan rekonsiliasi control totals dan menolak submit jika detail, rekap, transfer, serta permintaan dana tidak balance.
9. Satu paket periode diajukan melalui approval bertingkat.
10. Setelah final approval, periode dikunci dan paket laporan dibuat dari snapshot yang sama.
11. Koreksi setelah lock hanya melalui revision/reversal yang membuat versi baru dan audit trail.

## Target Tampilan

### Layar operasional

UI tetap mengikuti standar CKB2026: summary card, filter, grid sortable, zebra row, dan modal untuk aksi berat. Halaman periode lembur mempunyai tab:

- `Data Masuk`;
- `Kalkulasi`;
- `Exception & Koreksi`;
- `Alokasi Pembayar`;
- `Rekap & Transfer`;
- `Permintaan Dana`;
- `Approval`;
- `Paket Dokumen`.

Detail per tenaga menggunakan drawer yang menampilkan interval per tanggal dan urutan perhitungan dari actual sampai diterima. Kolom teknis tetap berada di detail, bukan memenuhi grid utama.

### Mode dokumen yang sama dengan Excel

Setiap output workbook dibuat sebagai template HTML print/PDF dengan ukuran kertas, orientasi, margin, lebar kolom, tinggi baris, border, warna, font, merged header, page break, judul, dan blok tanda tangan yang dibekukan per versi template.

Target pixel parity berlaku pada mode dokumen/print. Tampilan layar operasional tidak dipaksa menjadi kanvas Excel, tetapi menyediakan tombol `Preview seperti Excel` untuk setiap dokumen.

Sebelum template dikunci, user perlu menyetujui golden workbook yang sudah dibersihkan. Label lama seperti Mei/Maret 2022 pada lembar pembuka, blok tahun 2024 yang mengandung `#REF!`, tanggal/formula rusak, dan sheet tersembunyi 2023 tidak boleh otomatis dianggap sebagai desain yang harus ditiru.

## Tahapan Implementasi

### Tahap 0 - Golden Baseline dan Sign-off

- Tetapkan `Sheet1` workbook absensi sebagai sumber 1.430 raw punch dan kedua sheet lain sebagai mapping, bukan transaksi tambahan.
- Rekonsiliasi 77 ID absensi dengan ID/nama pada master tenaga dan workbook lembur.
- Klasifikasikan 123 incomplete punch serta ID lembur yang tidak ditemukan di absensi.
- Tandai tiga jenis elemen workbook: transaksi Juni 2025, view duplikat/alokasi, dan arsip/template lama.
- Tetapkan 57 penerima dan 837 baris detail utama sebagai kandidat baseline, lalu validasi bersama user.
- Buat daftar nama/nomor tenaga yang berbeda ejaan dan mapping satu-ke-satu.
- Bekukan angka kontrol, formula, struktur dokumen, tanda tangan, dan aturan pembulatan.
- Hasil: spesifikasi golden dataset dan gambar/PDF pembanding tiap dokumen.

### Tahap 1 - Import Staging dan Data Completeness

- Buat import workbook absensi dan workbook lembur ke staging, tanpa langsung menulis transaksi final.
- Deduplikasi `Sheet2` dan `Sheet1 (2)` terhadap `Sheet1` berdasarkan ID, tanggal, IN, dan OUT.
- Sediakan review queue untuk missing IN/OUT, unknown ID, serta koreksi waktu dengan bukti dan audit trail.
- Deteksi duplikasi antara detail utama dan sheet pembayaran CAR.
- Tambah mapping tenaga, salary history, rekening, bagian, funding source, dan error review.
- Hasil: seluruh baris sumber terklasifikasi; tidak ada baris hilang atau terhitung dua kali.

### Tahap 2 - Calculation Engine Versi 2

- Implementasikan raw actual, pembulatan 0,5 jam, multi-segmen, hari libur/off, koefisien 1,5 dan 2.
- Implementasikan maksimum 4 jam/hari, maksimum 18 jam/minggu, khusus 7 jam, serta excess rate Rp10.000/jam.
- Pisahkan uang makan, transport, dan adjustment manual.
- Simpan calculation trace dan snapshot input/rule.
- Hasil: per baris, per tenaga, per bagian, dan total Juni 2025 cocok dengan golden baseline.

### Tahap 3 - Rekap, Alokasi, dan Permintaan Dana

- Bentuk rekap penerima, rekap per bagian, daftar transfer, dibayar CAR, beban CKB DM, dan agency.
- Implementasikan management fee, PPN, PPh 23, dan aturan tagihan khusus sebagai konfigurasi berversi.
- Buat pemeriksaan balance antara detail, rekap, transfer, allocation, dan permintaan dana.
- Hasil: Rp76.948.494 dan Rp61.479.523 berasal dari data sistem, bukan konstanta frontend.

### Tahap 4 - Workflow Paket Periode

- Ubah approval lembur dari per baris menjadi approval paket periode, dengan drill-down exception.
- Tambah submit, reject, revise, final approve, lock, unlock terbatas, dan reversal.
- Simpan penandatangan dan audit trail setiap perubahan angka.
- Hasil: dokumen yang disetujui tidak berubah saat master/rule diperbarui.

### Tahap 5 - Visual Parity dan Paket Dokumen

- Buat template pembuka, rekap utama, rekap per bagian, daftar transfer, permintaan dana, rincian per tenaga/kelompok, alokasi CAR, dan tagihan agency.
- Implementasikan preview HTML dan PDF/print dengan page break deterministik.
- Lakukan perbandingan visual berdampingan dengan golden PDF per halaman.
- Hasil: user menyetujui tampilan, angka, urutan, dan pagination.

### Tahap 6 - Hardening dan Cutover

- Tambah permission untuk gaji/rekening, masking, audit akses, backup, dan retensi dokumen.
- Tambah test idempotensi generate, lock period, revision, import ulang, serta recovery kegagalan parsial.
- Jalankan parallel run minimal dua periode: Excel dan sistem dihitung bersamaan.
- Cutover dilakukan setelah dua periode berturut-turut balance dan disetujui user.

## Strategi Test dan Acceptance Criteria

### Test kalkulasi minimum

- import ulang workbook absensi yang sama tidak membuat duplikasi;
- baris subset bernama tidak menggandakan raw attendance `Sheet1`;
- missing IN, missing OUT, unknown ID, dan waktu invalid masuk exception queue;
- pembentukan lembur sebelum shift, setelah shift, dan dua segmen pada hari yang sama;
- missing OUT yang direvisi menjadi selesai `00:00` hari berikutnya, dengan raw punch tetap utuh;
- override actual 16 jam menjadi paid 15 jam, 8 jam koefisien 2, dan 7 jam excess seperti row 23 baseline;
- revisi waktu tanpa alasan atau reviewer ditolak saat submit approval;
- durasi kurang dari 30 menit, tepat 30 menit, dan lebih dari 30 menit;
- segmen pagi dan sore pada tanggal yang sama;
- melewati tengah malam;
- hari kerja, Sabtu, Minggu, dan hari libur resmi;
- jam pertama 1,5 dan jam berikutnya 2;
- maksimum 4 jam/hari;
- batas 18 jam dalam minggu yang melintasi pergantian bulan;
- khusus 7 jam dan kelebihan Rp10.000/jam;
- makan/transport otomatis serta manual override;
- pembulatan komponen dan total;
- generate ulang draft dan larangan generate periode locked.

### Acceptance data Juni 2025

- 1.430 raw attendance `Sheet1` tersimpan tepat satu kali;
- 77 ID raw attendance memiliki status mapping yang jelas;
- seluruh 123 incomplete punch memiliki status exception dan keputusan review;
- 642 baris pada dua sheet subset tidak menjadi transaksi ganda;
- 57 penerima rekap dan transfer terpetakan;
- 837 baris detail utama terklasifikasi atau memiliki exception yang disetujui;
- 47 baris CAR menjadi allocation/view dan tidak menggandakan lembur;
- total lembur Rp75.265.994;
- transport Rp675.000;
- makan Rp1.850.000;
- adjustment minus Rp842.500;
- total diterima Rp76.948.494;
- permintaan dana Rp61.479.523;
- seluruh subtotal bagian, transfer, pembayar, dan beban balance dengan total utama;
- tidak ada angka produksi yang dibaca dari fixture frontend.

### Acceptance visual

- seluruh dokumen memiliki judul, kolom, urutan, format rupiah, border, tanda tangan, dan page break sesuai golden PDF;
- angka dan pagination stabil saat dokumen dicetak ulang;
- rekening penuh hanya muncul pada dokumen transfer untuk role yang diizinkan;
- user operasional menyetujui setiap template melalui checklist sign-off.

## Prioritas Eksekusi

Urutan kerja yang disarankan untuk mulai implementasi adalah:

1. selesaikan Tahap 0 dan bersihkan fixture Juni 2025 menjadi golden dataset yang terverifikasi;
2. bangun import staging serta mapping data;
3. ganti calculation engine sebelum memperluas UI laporan;
4. capai rekonsiliasi Rp0;
5. baru bangun visual parity dan workflow lock/cutover.

Membuat tampilan persis lebih dulu tidak disarankan karena angka yang tampil masih berasal dari fixture statis dan engine aktif belum mengikuti formula workbook.
