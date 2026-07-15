# Plan Lanjutan Modul Simpanan Real Ledger

Tanggal dibuat: 2026-06-06

Dokumen ini dipakai untuk melanjutkan pekerjaan modul simpanan koperasi setelah dummy real laporan anggota selesai dibuat. Jika ingin melanjutkan nanti, panggil dokumen ini dengan kalimat seperti: "lanjut plan simpanan real ledger".

## Ringkasan Kondisi Saat Ini

Yang sudah ada:

- Frontend React sudah punya UI dummy real untuk laporan simpanan anggota MUAMAR HANDOYO.
- Data dummy real tersimpan di `CKB2026/frontend/src/data/savingsMemberLedger2025.js`.
- Route UI yang sudah tersedia:
  - `/admin/simpanan/buku`
  - `/admin/simpanan/generate-bunga`
  - `/admin/simpanan/transaksi`
  - `/member/simpanan`
- Rule bunga dummy sudah cocok dengan contoh laporan lama:
  - transaksi efektif H+1 untuk saldo bunga,
  - bunga posting di akhir bulan,
  - Februari mengikuti tanggal akhir bulan,
  - formula `round(total_saldo_harian * rate_tahunan / 365)`,
  - contoh Februari 2025 menghasilkan Rp41.805.
- Backend PHP sementara sudah punya modul simpanan dasar:
  - `saving_types`
  - `saving_transactions`
  - `saving_periods`
  - input transaksi,
  - reversal,
  - generate simpanan wajib,
  - import simpanan,
  - export mutasi CSV,
  - summary saldo per jenis.

## Analisa Kekurangan

### 1. Model Backend Belum Sama Dengan Laporan Lama

Backend saat ini masih menyimpan transaksi per `saving_type_id` dengan `transaction_type SETOR/TARIK/KOREKSI` dan satu kolom `amount`.

Format laporan lama memakai ledger per baris dengan komponen:

- pokok,
- wajib,
- sukarela,
- bunga,
- saldo berjalan,
- kode,
- sandi transaksi,
- keterangan.

Dampaknya:

- Laporan seperti contoh user belum bisa dihasilkan langsung dari database.
- SHU, ADJ, PRD, BNG, KOR belum punya representasi yang kuat.
- Satu transaksi yang memindahkan nilai antar komponen, contoh SHU ke wajib dan sukarela negatif, belum natural di model saat ini.

### 2. Bunga Baru Ada di Dummy Frontend

Rule bunga sudah dianalisis, tetapi belum menjadi API/backend process.

Yang belum ada:

- endpoint preview bunga per anggota/periode,
- endpoint generate/posting bunga massal,
- penyimpanan hasil bunga sebagai transaksi `BNG`,
- validasi idempotent agar generate bulan yang sama tidak dobel,
- audit log detail bunga.

### 3. Buku Simpanan Belum Terhubung ke Database

Halaman `/admin/simpanan/buku`, `/admin/simpanan/generate-bunga`, `/admin/simpanan/transaksi`, dan `/member/simpanan` masih memakai dummy ledger frontend.

Yang belum ada:

- filter anggota dari backend,
- ambil ledger per member dan periode,
- hitung saldo berjalan dari data backend,
- cetak/export laporan seperti format koperasi lama,
- sinkron dengan transaksi yang diinput admin.

### 4. Entry/Koreksi Belum Mengikuti Ledger Komponen

UI dummy sudah bisa tambah/koreksi, tetapi belum menyimpan ke backend.

Yang perlu disiapkan:

- input transaksi multi-komponen,
- sandi transaksi wajib,
- validasi saldo tidak negatif untuk penarikan,
- koreksi tidak hard delete,
- reversal/koreksi menjaga audit,
- popup aksi tetap di tengah layar.

### 5. Import Simpanan Belum Cocok Dengan Format Laporan Real

Import saat ini menerima `saving_code`, `transaction_type`, dan `amount`.

Untuk data real/laporan lama, import perlu bisa menerima:

- tanggal transaksi,
- kode,
- sandi,
- keterangan,
- pokok,
- wajib,
- sukarela,
- bunga,
- saldo opsional untuk validasi,
- no anggota/NIK/email.

### 6. Periode dan Tutup Buku Belum Mengunci Semua Proses Ledger

Periode sudah ada, tetapi perlu diperluas agar:

- transaksi ledger tidak bisa dibuat pada periode terkunci,
- generate bunga tidak bisa menimpa periode terkunci,
- reversal/koreksi periode terkunci ditolak,
- export/cetak tetap boleh.

### 7. Reporting Belum Selevel Kebutuhan User

Laporan lama yang user tunjukkan punya struktur:

- header periode,
- identitas anggota,
- tabel mutasi lengkap,
- total per komponen,
- keterangan sandi transaksi.

Yang belum ada:

- endpoint laporan per anggota,
- export PDF/print yang rapi,
- export Excel,
- laporan saldo semua anggota,
- laporan bunga per periode,
- laporan koreksi/transaksi batal.

### 8. Testing Belum Mengunci Rule Bunga

Saat ini verifikasi dilakukan manual dengan lint/build/browser check.

Perlu test yang memastikan:

- Januari 2025 = Rp46.057,
- Februari 2025 = Rp41.805,
- Maret 2025 = Rp46.545,
- tanggal posting Februari 2025 = 2025-02-28,
- tanggal posting Februari 2024 = 2024-02-29,
- transaksi H+1 mempengaruhi bunga,
- generate tidak dobel.

## Target Akhir Modul Simpanan

Admin harus bisa:

- memilih anggota dan periode,
- melihat buku simpanan seperti laporan lama,
- input transaksi pokok/wajib/sukarela/bunga,
- koreksi transaksi tanpa hard delete,
- preview bunga sebelum posting,
- generate bunga bulan tertentu,
- kunci/buka periode,
- import data real,
- export/cetak laporan.

Anggota/karyawan harus bisa:

- melihat saldo pokok, wajib, sukarela, bunga, dan saldo total,
- melihat mutasi transaksi,
- filter periode,
- cetak laporan pribadi,
- memahami sandi transaksi tanpa perlu akses admin.

## Plan Implementasi

### Tahap 1: Finalisasi Skema Ledger Simpanan

Tujuan: membuat model data yang bisa menampung format laporan lama tanpa mematikan fitur simpanan dasar yang sudah ada.

Pekerjaan:

- Tambah tabel baru `saving_ledger_transactions` atau perluas `saving_transactions` dengan kolom ledger.
- Kolom minimal:
  - `id`
  - `member_id`
  - `transaction_date`
  - `kode`
  - `sandi`
  - `description`
  - `principal_amount`
  - `mandatory_amount`
  - `voluntary_amount`
  - `interest_amount`
  - `reference_no`
  - `source_type`
  - `source_id`
  - `reversed_at`
  - `reversed_by`
  - `reversal_notes`
  - `created_by`
  - `created_at`
  - `updated_at`
- Tambah tabel/seed master sandi transaksi:
  - `ADJ`, `BNG`, `KOR`, `MTK`, `MTM`, `PRD`, `SAL`, `SHU`, `SIM`, `TRK`.
- Tentukan strategi transisi:
  - opsi aman: buat tabel ledger baru dan biarkan `saving_transactions` lama tetap hidup sementara,
  - mapping data lama ke ledger saat laporan dibutuhkan.

Acceptance:

- Schema bisa menyimpan semua baris contoh MUAMAR HANDOYO tanpa kehilangan nilai.
- Tidak ada hard delete untuk transaksi finansial.

### Tahap 2: Service Kalkulasi Ledger dan Saldo Berjalan

Tujuan: memindahkan helper dummy frontend ke backend agar menjadi sumber kebenaran.

Pekerjaan:

- Buat helper backend untuk:
  - net amount per baris,
  - saldo berjalan,
  - total pokok/wajib/sukarela/bunga,
  - saldo awal,
  - filter periode.
- Pastikan order transaksi stabil:
  - `transaction_date ASC`,
  - `id ASC`.
- Jika ada saldo tersimpan dari import lama, pakai sebagai data validasi, bukan sumber utama.

Acceptance:

- Ledger backend menghasilkan saldo akhir Rp41.188.475 untuk dummy MUAMAR HANDOYO.
- Total komponen sama dengan laporan contoh.

### Tahap 3: API Buku Simpanan

Tujuan: mengganti UI dummy dengan API.

Endpoint kandidat:

- `GET /api/savings/ledger?member_id=&from=&to=`
- `GET /api/savings/ledger/{memberId}/summary?from=&to=`
- `GET /api/savings/transaction-codes`

Payload perlu berisi:

- data anggota,
- periode,
- rows ledger,
- totals,
- kode/sandi,
- saldo awal bila periode tidak mulai dari transaksi pertama.

Acceptance:

- `/admin/simpanan/buku` membaca data dari API.
- `/member/simpanan` membaca data anggota login dari API.
- UI tetap grid-first dengan sorting dan zebra row.

### Tahap 4: API Entry, Koreksi, dan Reversal Ledger

Tujuan: menyimpan transaksi ledger dari halaman admin.

Endpoint kandidat:

- `POST /api/savings/ledger-transactions`
- `PUT /api/savings/ledger-transactions/{id}/reverse`
- `POST /api/savings/ledger-transactions/{id}/correction`

Validasi:

- role hanya `admin` dan `super_admin`,
- periode tidak terkunci,
- sandi wajib valid,
- minimal satu komponen nominal tidak nol,
- penarikan tidak membuat saldo komponen negatif bila rule koperasi mengharuskan,
- koreksi membuat transaksi baru, bukan edit/hapus transaksi lama.

Acceptance:

- Tambah transaksi dari popup admin tersimpan di database.
- Koreksi menghasilkan baris `KOR`.
- Audit log tercatat.
- Saldo berjalan berubah benar setelah transaksi.

### Tahap 5: Preview dan Generate Bunga

Tujuan: membuat proses bunga resmi seperti rule lama.

Endpoint kandidat:

- `GET /api/savings/interest-preview?member_id=&period=YYYY-MM`
- `GET /api/savings/interest-preview?period=YYYY-MM` untuk semua anggota.
- `POST /api/savings/generate-interest`

Rule:

- posting date = akhir bulan,
- transaksi efektif H+1 untuk saldo bunga,
- bunga = `round(total_saldo_harian * annual_rate / 365)`,
- default annual rate = 1,5% atau setting yang bisa diubah,
- generate harus idempotent berdasarkan `member_id + period + sandi BNG + source_type`.

Acceptance:

- Preview Februari 2025 untuk dummy menghasilkan Rp41.805.
- Generate bulan yang sama dua kali tidak membuat duplikasi.
- Generate periode terkunci ditolak.
- Audit log mencatat generated/skipped.

### Tahap 6: Import Data Real Ledger

Tujuan: bisa migrasi/entry data seperti laporan lama atau Excel koperasi.

Format import minimal:

- `member_no`
- `nik` atau `employee_no` opsional
- `transaction_date`
- `kode`
- `sandi`
- `description`
- `principal`
- `mandatory`
- `voluntary`
- `interest`
- `balance` opsional untuk validasi

Pekerjaan:

- Tambah parser CSV/TSV/Excel jika stack sudah siap.
- Simpan batch import dan error log.
- Validasi saldo import dibanding saldo kalkulasi.
- Tampilkan preview sebelum import final.

Acceptance:

- Import contoh MUAMAR HANDOYO masuk 33 baris.
- Total dan saldo akhir cocok.
- Error row tersimpan di `import_errors`.

### Tahap 7: Export, Print, dan Laporan

Tujuan: laporan bisa dipakai user operasional.

Pekerjaan:

- Print laporan per anggota menyerupai laporan lama tetapi dengan desain baru.
- Export CSV/Excel ledger per anggota.
- Export PDF bila library final tersedia.
- Laporan admin:
  - saldo semua anggota,
  - bunga per periode,
  - transaksi koreksi,
  - transaksi batal/reversal.

Acceptance:

- User bisa cetak laporan dari `/member/simpanan`.
- Admin bisa cetak/export dari `/admin/simpanan/buku`.
- Total laporan sama dengan grid.

### Tahap 8: Integrasi UI Final dan Cleanup Dummy

Tujuan: menghapus ketergantungan UI produksi pada dummy file.

Pekerjaan:

- Ganti `savingsMemberLedger2025.js` menjadi fixture/test data saja.
- UI mengambil data dari API.
- Tambah loading, empty state, dan error state.
- Pastikan menu tetap:
  - `/admin/simpanan`
  - `/admin/simpanan/buku`
  - `/admin/simpanan/generate-bunga`
  - `/admin/simpanan/transaksi`
  - `/admin/simpanan/import`
  - `/member/simpanan`
- Pertahankan standar desain user:
  - grid-first,
  - sorting kolom,
  - zebra row,
  - aksi lewat tombol `Aksi`,
  - popup di tengah layar,
  - teks kontras.

Acceptance:

- Tidak ada halaman simpanan utama yang bergantung pada dummy untuk data operasional.
- Dummy tetap tersedia untuk test dan demo.

### Tahap 9: Test dan Verifikasi

Test minimal:

- Unit/helper bunga:
  - Januari 2025 Rp46.057.
  - Februari 2025 Rp41.805.
  - Maret 2025 Rp46.545.
  - Februari kabisat posting 29 Februari.
- API:
  - ledger summary,
  - create transaction,
  - correction,
  - reversal,
  - preview interest,
  - generate interest idempotent,
  - locked period reject.
- UI:
  - admin buku simpanan tampil,
  - admin generate bunga tampil dan generate dummy/API,
  - admin entry transaksi popup tengah,
  - member simpanan tampil.

Command verifikasi frontend:

```powershell
cd D:\koperasi\CKB2026\frontend
npm.cmd run lint
npm.cmd run build
```

## Prioritas Pengerjaan Yang Disarankan

Urutan paling aman:

1. Tambah schema ledger baru tanpa menghapus schema lama.
2. Buat API read-only buku simpanan dari fixture/seed database.
3. Sambungkan `/admin/simpanan/buku` dan `/member/simpanan` ke API.
4. Buat API entry/koreksi/reversal ledger.
5. Buat API preview/generate bunga.
6. Buat import ledger real.
7. Buat export/print.
8. Bersihkan dummy dari UI produksi.

## Risiko dan Keputusan Yang Perlu Dikonfirmasi

- Apakah bunga dihitung dari total saldo semua komponen atau hanya komponen tertentu. Dummy saat ini memakai saldo total.
- Apakah transaksi tanggal berjalan selalu efektif H+1 untuk bunga. Dummy saat ini memakai H+1 karena cocok dengan contoh.
- Apakah simpanan pokok boleh berubah setelah saldo awal.
- Apakah penarikan sukarela boleh membuat sukarela negatif jika total saldo masih positif. Disarankan tidak boleh negatif per komponen kecuali sandi `ADJ/KOR` dengan approval.
- Apakah SHU selalu masuk sukarela dulu lalu 70% dimutasi ke wajib, atau bisa langsung split.
- Apakah rate bunga 1,5% tetap global, per tahun, dan berlaku semua anggota.

## Definition of Done

Modul simpanan dianggap siap operasional saat:

- data laporan real bisa tersimpan di database,
- admin bisa input, koreksi, reverse, dan generate bunga,
- member bisa melihat laporan sendiri,
- laporan cetak/export tersedia,
- periode terkunci benar-benar melindungi transaksi,
- audit log tercatat,
- test bunga dan ledger lulus,
- lint/build frontend lulus.

## Status Implementasi 2026-06-06

Tahap 1 sampai 9 sudah dijalankan sebagai baseline operasional:

1. Schema baru `saving_ledger_transactions` dan `saving_transaction_codes` aktif tanpa menghapus `saving_transactions` lama.
2. Helper backend saldo berjalan, total komponen, saldo komponen, dan bunga saldo harian H+1 aktif.
3. API buku simpanan, summary anggota, dan master sandi aktif.
4. API entry, koreksi `KOR`, reversal, audit, validasi saldo komponen, dan proteksi periode terkunci aktif.
5. API preview serta generate bunga idempotent aktif.
6. UI dan API import ledger real CSV/TSV aktif dengan batch serta error log.
7. Export CSV, print HTML, laporan saldo anggota, koreksi, dan reversal aktif. Export PDF/Excel native belum ditambahkan karena library final belum dipilih.
8. Buku simpanan admin, generate bunga, entry transaksi, dan simpanan member membaca API. Fixture MUAMAR HANDOYO hanya dapat dimuat eksplisit sebagai demo/reference.
9. Test helper bunga/report dan API ledger end-to-end ditambahkan.

Verifikasi:

- `php -l CKB2026/backend/public/index.php` sukses.
- `npm.cmd run lint` sukses.
- `npm.cmd run build` sukses.
- `npx.cmd playwright test tests/savings-ledger-reports.spec.js tests/savings-real-ledger-api.spec.js` sukses, 3 test lulus.
- Browser check `/admin/simpanan/buku`, `/admin/simpanan/transaksi`, popup transaksi, dan `/admin/simpanan/generate-bunga` sukses tanpa console error.
- Full suite menghasilkan 5 test lulus dan 2 test lama gagal: `admin-cms-products.spec.js` menunggu tombol `Home`, serta `phase-6-orders.spec.js` tidak menemukan card pesanan. Keduanya tetap gagal saat dijalankan terpisah dan tidak berada pada area simpanan ledger.

Catatan batasan:

- Data fixture laporan lama tidak otomatis di-seed ke database agar tidak mencampur data demo dengan data operasional.
- Preview perbandingan laporan lama tetap tampil sebagai referensi validasi; kalkulasi/generate periode terpilih membaca API.
- Export Excel/PDF native menjadi penyempurnaan berikutnya setelah library final ditentukan.

## Penyempurnaan UI Operasional 2026-06-06

Menu utama `/admin/simpanan` diubah menjadi control center untuk pengelolaan ratusan anggota:

- Dummy ledger dan form transaksi lama di halaman utama dihapus.
- KPI memakai data ledger nyata: total saldo, pokok+wajib, sukarela, bunga, anggota berledger, dan transaksi bulan berjalan.
- Grid portofolio anggota menjadi tampilan utama dengan pencarian nama/NIK/no anggota/departemen/cabang.
- API dashboard memakai pagination server-side 50 anggota per halaman agar tetap ringan untuk sekitar 700 karyawan.
- Grid menampilkan saldo per komponen, transaksi terakhir, status data, dan aksi buka buku anggota.
- Buku anggota menerima `member_id` dari aksi grid dan tidak lagi menyediakan tombol fixture demo.
- Halaman generate bunga tidak lagi menampilkan perbandingan dummy laporan lama; preview berasal dari API ledger operasional.

## Seed Data Real MUAMAR HANDOYO 2026-06-06

- Anggota real ditambahkan sebagai seed idempotent:
  - No anggota: `001981`
  - NIK/karyawan: `3237`
  - Nama: `MUAMAR HANDOYO`
  - Golongan: `08`
- Ledger real sampai 31 Desember 2025 ditambahkan sebanyak 33 baris.
- Referensi seed memakai pola `REAL-MUAMAR-2025-*` agar tidak menggandakan data saat API restart.
- Total terverifikasi:
  - Pokok Rp250.000
  - Wajib Rp36.398.926
  - Sukarela Rp45.418
  - Bunga Rp4.494.131
  - Saldo Rp41.188.475
- Tidak ada data pinjaman MUAMAR yang di-seed karena belum tersedia sumber pinjaman real.
- Browser check: pencarian MUAMAR di control center berhasil dan aksi Buka Buku menampilkan 33 transaksi serta saldo Rp41.188.475.

### Model Rekening SMIK

Data SMIK terbaru menunjukkan setiap anggota memiliki rekening simpanan terpisah. Karena itu ditambahkan tabel `saving_accounts`, API `/api/savings/accounts`, dan UI daftar rekening.

Snapshot MUAMAR per 6 Juni 2026:

- Total aset Rp42.138.100.
- 4 rekening tabungan aktif.
- Simpanan Pokok `166-0101-00207` Rp250.000.
- Bunga Simpanan `166-0112-00207` Rp4.693.756.
- Simpanan Wajib `166-0102-00207` Rp37.148.926.
- Simpanan Sukarela `166-0111-00207` Rp45.418.
- 0 rekening deposito dan 0 pinjaman aktif.

Snapshot rekening terbaru dipisahkan dari histori ledger laporan yang berhenti pada 31 Desember 2025.
