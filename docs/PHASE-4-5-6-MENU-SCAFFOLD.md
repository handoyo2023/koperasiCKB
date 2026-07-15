# Fase 4, 5, dan 6: Menu Scaffold

## Status

Menu Fase 4/5/6 sudah mulai aktif bertahap. Fase 4 memiliki baseline simpanan, Fase 5 memiliki baseline pinjaman dengan approval, dan Fase 6 sudah berjalan untuk produk/pesanan.

## Fase 4: Simpanan

Menu admin:

- `/admin/simpanan`
- `/admin/simpanan/buku`
- `/admin/simpanan/generate-bunga`
- `/admin/simpanan/transaksi`
- `/admin/simpanan/import`

Menu member:

- `/member/simpanan`

Status:

- `/admin/simpanan` sudah aktif untuk melihat saldo/mutasi dan input transaksi simpanan anggota.
- `/member/simpanan` sudah aktif untuk melihat saldo total, saldo per jenis simpanan, dan mutasi terbaru.
- Master awal `saving_types` berisi Pokok, Wajib, dan Sukarela.
- Transaksi simpanan tersimpan di `saving_transactions` dengan tipe `SETOR/TARIK/KOREKSI`.
- Transaksi `TARIK` divalidasi agar tidak membuat saldo jenis simpanan menjadi negatif.
- Transaksi simpanan bisa dibatalkan lewat reversal. Transaksi yang dibatalkan tidak dihitung ke saldo dan tercatat di audit log.
- Periode simpanan bulanan bisa dikunci/dibuka. Transaksi, import, dan reversal pada periode terkunci akan ditolak.
- Admin bisa generate simpanan wajib bulanan untuk semua anggota aktif. Generate memakai reference unik per anggota/periode agar tidak dobel.
- `/admin/simpanan/import` sudah aktif untuk import CSV/TSV transaksi simpanan dengan batch log dan error log.
- Halaman import simpanan dan import angsuran sudah bisa menampilkan batch import dan detail error per batch.
- `/admin/simpanan` sudah menyediakan filter, export saldo simpanan, export mutasi simpanan CSV, dan cetak kartu simpanan.
- `/admin/simpanan/buku` sudah punya dummy real laporan simpanan anggota MUAMAR HANDOYO dari contoh user, lengkap dengan saldo berjalan, total pokok/wajib/sukarela/bunga, preview bunga, dan keterangan sandi transaksi.
- `/admin/simpanan/generate-bunga` sudah punya dummy preview generate bunga bulanan berbasis saldo harian. Contoh validasi Februari 2025 cocok dengan laporan lama: bunga hitung Rp41.805 dan bunga laporan Rp41.805.
- `/admin/simpanan/transaksi` sudah punya grid-first untuk entry dan koreksi transaksi simpanan dummy. Aksi tambah/koreksi dibuka lewat popup tengah layar dan saldo berjalan dihitung ulang di grid.
- `/member/simpanan` sudah diganti menjadi tampilan `Simpanan Saya` berbasis dummy real ledger, dengan summary pokok, wajib, sukarela, bunga, saldo, filter periode, grid mutasi, cetak laporan, dan keterangan sandi.

## Fase 5: Pinjaman

Menu admin:

- `/admin/pinjaman`
- `/admin/pinjaman/approval`
- `/admin/angsuran`
- `/admin/angsuran/import`

Menu member:

- `/member/pinjaman`
- `/member/pinjaman/ajukan`

Status:

- `/member/pinjaman/ajukan` sudah aktif untuk pengajuan pinjaman, estimasi angsuran, take home pay, potongan berjalan, dan rasio kemampuan potong gaji.
- `/member/pinjaman` sudah aktif untuk melihat status pengajuan dan jejak tahap approval.
- `/admin/pinjaman/approval` sudah aktif untuk memilih mode approval dan memproses approve/tolak.
- Master jenis pinjaman sudah bisa tambah, edit, dan nonaktif dari halaman approval.
- Jenis pinjaman aktif mengikuti aturan operasional: `Dana Darurat` maksimal Rp2.000.000 dan dipotong gaji bulan depan, `Dana Pendidikan` maksimal 24 bulan dengan plafon awal Rp15.000.000, dan `Pinjaman Biasa` maksimal 24 bulan dengan limit berdasarkan saldo simpanan atau kelipatan gaji. Kelipatan gaji default diset 3x dan bisa diubah di master jenis pinjaman.
- Mode `Dokumen Fisik`: atasan, pengurus awal, dan comben dianggap dipenuhi lewat berkas/manual; pengurus melakukan approval final.
- Mode `Multi Approval`: alur berjalan `Atasan -> Pengurus -> Comben / Penggajian -> Final Pengurus`.
- Role approval sudah disiapkan: `atasan` hanya memproses tahap atasan, `pengurus` memproses tahap pengurus/final pengurus, dan `comben` memproses tahap comben. `admin` dan `super_admin` tetap bisa override semua tahap.
- Akses staff approval dibatasi ke area pinjaman/approval/notifikasi. Master anggota, simpanan, produk, CMS, audit log, dan laporan operasional penuh tetap untuk `admin` dan `super_admin`.
- Tahap comben dipakai untuk melihat kemampuan bayar/potong gaji dari `take_home_pay`, `existing_deduction`, `monthly_installment`, dan `payroll_ratio`.
- Setting pinjaman memiliki tanggal jatuh tempo default bulanan. Pencairan memakai tanggal ini untuk membuat jadwal angsuran tetap, misalnya setiap tanggal 25.
- `/admin/pinjaman` menampilkan data pinjaman dan status approval.
- `/admin/pinjaman` sudah menampilkan portofolio pinjaman berjalan, sisa tagihan, tunggakan, filter export, dan cetak ringkasan pinjaman.
- Pengajuan berstatus `Disetujui` dapat dicairkan oleh admin. Proses pencairan membuat record `loans` dan jadwal angsuran detail di `loan_schedules`.
- Pencairan pinjaman dapat dilakukan oleh `pengurus`, `admin`, dan `super_admin`.
- Pengajuan pinjaman dibatasi untuk anggota aktif dan tidak melebihi batas rasio potong gaji.
- Top up dan pengajuan beberapa jenis pinjaman sekaligus diperbolehkan, misalnya Dana Darurat, Dana Pendidikan, dan Pinjaman Biasa berjalan bersamaan, selama kapasitas potong gaji masih masuk dan approval menyetujui.
- Pengajuan top up bisa ditandai ke pinjaman aktif yang menjadi referensi.
- Saat ada pinjaman aktif atau pengajuan berjalan, sistem otomatis menghitung kewajiban angsuran tersebut sebagai potongan berjalan untuk rasio payroll.
- Cicilan produk dari Fase 6 yang disetujui admin otomatis membuat `loan_applications` berstatus `Disetujui` dengan `source_type = order_financing`, sehingga bisa langsung dicairkan dari modul Pinjaman.
- `/admin/angsuran` sudah aktif untuk melihat jadwal angsuran, mencatat pembayaran per jadwal, auto-alokasi pembayaran ke jadwal tertua, dan memperbarui status `Belum Bayar/Sebagian/Lunas/Tunggakan`.
- Pembayaran angsuran bisa dibatalkan lewat reversal. Nilai `paid_amount` jadwal dikurangi kembali, status jadwal/pinjaman dihitung ulang, dan audit log dicatat.
- Pelunasan dipercepat tersedia dari halaman angsuran untuk melunasi semua sisa jadwal pinjaman sekaligus dan mencatat audit khusus.
- `/member/pinjaman` sudah menampilkan pinjaman berjalan, sisa tagihan, tunggakan, dan jadwal angsuran member.
- Status pinjaman berjalan diperbarui otomatis menjadi `Berjalan`, `Macet`, atau `Lunas` berdasarkan jadwal dan pembayaran.
- `/admin/angsuran/import` sudah aktif untuk import CSV pembayaran angsuran dengan batch log dan error log.
- Laporan dasar pinjaman/tunggakan tersedia dari backend dan UI `GET /api/loan-reports` serta export CSV `GET /api/loan-reports?format=csv`.
- Daftar potongan gaji tersedia melalui `GET /api/loan-deductions?format=csv`, berbasis jadwal angsuran jatuh tempo pada periode yang dipilih.
- Form pengajuan pinjaman dapat dicetak dari daftar pengajuan.
- Audit dasar sudah dicatat ke `audit_logs` untuk pengajuan, approval, pencairan, pembayaran angsuran, setting pinjaman, dan transaksi simpanan. UI `/admin/audit-log` sudah menampilkan log terbaru dengan filter modul/kata kunci.

Backend sementara:

- `GET /api/savings/summary`
- `GET /api/savings/periods`
- `POST /api/savings/periods`
- `POST /api/savings/generate-mandatory`
- `GET /api/savings/reports`
- `GET /api/savings/reports?format=csv`
- `GET /api/savings/transactions/export`
- `GET /api/saving-types`
- `POST /api/savings/transactions`
- `PUT /api/savings/transactions/{id}/reverse`
- `POST /api/savings/import`
- `GET /api/loan-settings`
- `PUT /api/loan-settings`
- `GET /api/loan-types`
- `POST /api/loan-types`
- `PUT /api/loan-types/{id}`
- `DELETE /api/loan-types/{id}` menonaktifkan jenis pinjaman.
- `GET /api/loan-applications`
- `POST /api/loan-applications`
- `PUT /api/loan-applications/{id}/approval`
- `POST /api/loan-applications/{id}/disburse`
- `GET /api/loans`
- `GET /api/loan-schedules`
- `GET /api/loan-payments`
- `POST /api/loan-payments`
- `PUT /api/loan-payments/{id}/reverse`
- `POST /api/loans/{id}/settle`
- `POST /api/loan-payments/import`
- `GET /api/loan-reports`
- `GET /api/loan-reports?format=csv`
- `GET /api/loan-deductions`
- `GET /api/loan-deductions?format=csv`
- `GET /api/audit-logs`

## Fase 6: Produk dan Pesanan

Menu admin:

- `/admin/produk`
- `/admin/kategori-produk`
- `/admin/pesanan`
- `/admin/master-biaya`
- `/admin/setting-transfer`
- `/admin/laporan`
- `/admin/notifikasi`

Menu member:

- `/member/produk`
- `/member/pesanan`
- `/member/notifikasi`

Status:

- Selesai untuk baseline MVP Fase 6.
- `/admin/kategori-produk` sudah punya CRUD kategori produk dan status aktif/nonaktif.
- `/admin/produk` sudah punya CRUD produk, pilihan kategori, upload gambar, soft delete/nonaktif, dan input mutasi stok.
- Produk sudah punya `sku` dan `minimum_stock` agar stok rendah tidak lagi memakai angka global.
- Mutasi stok mencatat stok sebelum/sesudah, reference type/id, dan dipakai untuk stok masuk, keluar, adjustment, pesanan, serta reversal pembatalan.
- `/member/produk` sudah menjadi katalog anggota dengan filter kategori, pencarian, keranjang sederhana, dan checkout yang memuat metode pengambilan, metode pembayaran, nomor kontak, dan catatan.
- `/member/pesanan` sudah menampilkan pesanan anggota dan pembatalan saat status masih `Diajukan`.
- `/admin/pesanan` sudah menampilkan pesanan semua anggota, detail item, kontak, metode ambil/bayar, timeline status, filter cepat, dan aksi status sesuai transisi yang valid.
- `/admin/setting-transfer` sudah mengatur enable/disable pembayaran transfer, rekening tujuan, nama bank, atas nama, instruksi, dan penggunaan kode unik 3 digit.
- `/admin/master-biaya` sudah mengatur master jenis biaya tambahan reusable seperti Ongkir, Administrasi, STNK, atau biaya custom lain dengan nominal default dan status aktif/nonaktif.
- Jika member memilih `Transfer`, sistem membuat `unique_code` 3 digit dan `payable_amount = base_amount + unique_code`, misalnya subtotal Rp45.000 dengan kode `101` menjadi tagihan Rp45.101.
- Biaya tambahan seperti ongkir dan pengurusan STNK ditentukan oleh admin koperasi di `/admin/pesanan`, bukan di checkout member. Admin memilih dari master biaya lalu boleh override deskripsi/nominal atau memakai opsi custom. Nilai ini masuk ke `order_charges`, dijumlahkan ke `charges_amount`, lalu membentuk `total_amount`.
- Pesanan produk bernilai besar seperti motor dapat diajukan sebagai cicilan/pinjaman dengan DP, tenor, margin/bunga, pokok pembiayaan, estimasi angsuran bulanan, dan status pembiayaan `Diajukan/Disetujui/Ditolak`.
- Jika cicilan diajukan, `payable_amount` awal memakai DP + kode unik transfer, sementara total pesanan dan pokok pembiayaan tetap tersimpan untuk proses simpan pinjam berikutnya. Jika admin menambah biaya setelah pesanan masuk, sistem menghitung ulang total, payable amount, pokok pembiayaan, dan estimasi angsuran.
- Member dapat upload bukti transfer di `/member/pesanan`. Bukti tersimpan di `payment_proof_url`, status bayar kembali ke `Menunggu Verifikasi`, dan admin menerima notifikasi.
- Admin dapat verifikasi atau tolak bukti transfer di `/admin/pesanan`. Saat verifikasi, admin mengisi nomor referensi dan tanggal bayar sehingga `payment_status` menjadi `Terverifikasi`; saat ditolak, member menerima notifikasi untuk upload ulang.
- Pada status `Siap Diambil`, admin dapat menyelesaikan pesanan transfer jika pembayaran sudah terverifikasi, atau mengisi nomor referensi pembayaran dan tanggal bayar saat menyelesaikan pesanan.
- Admin dan member sudah punya halaman notifikasi dasar untuk aktivitas pesanan, bukti transfer, biaya tambahan, status cicilan, dan status pesanan.
- Pesanan admin/member sudah punya tombol `Cetak Nota` sederhana untuk print halaman pesanan yang sedang tampil.
- `/admin/laporan` sudah menampilkan ringkasan kategori, produk, stok rendah, jumlah pesanan, omzet non-batal, produk terlaris, pesanan terbaru, filter periode/status, dan export CSV.
- Playwright e2e sudah mencakup flow Fase 6: produk dibuat, anggota checkout, admin memproses pesanan, dan laporan terbuka.

Backend sementara:

- `GET /api/product-categories`
- `POST /api/product-categories`
- `PUT /api/product-categories/{id}`
- `DELETE /api/product-categories/{id}` menonaktifkan kategori.
- `GET /api/products`
- `GET /api/products?published=1`
- `POST /api/products`
- `PUT /api/products/{id}`
- `DELETE /api/products/{id}` menonaktifkan produk dengan `deleted_at`.
- `GET /api/stock-mutations`
- `POST /api/stock-mutations`
- `GET /api/orders`
- `POST /api/orders`
- `PUT /api/orders/{id}/status`
- `POST /api/orders/{id}/payment-proof`
- `PUT /api/orders/{id}/payment`
- `PUT /api/orders/{id}/financing`
- `PUT /api/orders/{id}/charges`
- `GET /api/notifications`
- `PUT /api/notifications/{id}/read`
- `POST /api/notifications/read-all`
- `GET /api/payment-settings`
- `PUT /api/payment-settings`
- `GET /api/charge-types`
- `POST /api/charge-types`
- `PUT /api/charge-types/{id}`
- `DELETE /api/charge-types/{id}` menonaktifkan master biaya.
- `GET /api/product-reports`
- `GET /api/product-reports?format=csv`

Catatan teknis:

- Schema Fase 6 ada di `CKB2026/database/ckbweb_schema.sql`.
- Backend PHP sementara membuat/menyesuaikan schema lewat `ensureProductOrderSchema()` agar database lokal lama ikut naik versi tanpa migration terpisah.
- Checkout pesanan memakai transaksi database dan `SELECT ... FOR UPDATE` agar validasi stok tidak race.
- Pembatalan pesanan mengembalikan stok lewat mutasi `REVERSAL`.
- Pesanan tidak di-hard-delete; perubahan status disimpan di `order_status_logs`.
- Transisi status dibatasi: `Diajukan -> Diproses/Batal`, `Diproses -> Siap Diambil/Batal`, `Siap Diambil -> Selesai/Batal`, lalu `Selesai` dan `Batal` menjadi status final.
- Untuk pembayaran transfer, verifikasi pembayaran mewajibkan `payment_reference_no` dan `paid_at`. Penyelesaian pesanan memakai data verifikasi yang sudah ada atau meminta data tersebut jika belum ada.
- Biaya tambahan tidak mengurangi stok; hanya item produk yang membuat mutasi stok. Member hanya membuat pesanan dan pengajuan cicilan, admin yang menentukan biaya operasional tambahan.
- Cicilan Fase 6 yang disetujui admin sudah membuat pengajuan pinjaman Fase 5 otomatis dan menyimpan `loan_application_id` di pesanan.
- Notifikasi Fase 6 masih sederhana: tersimpan di tabel `notifications`, dibaca per user/audience, dan belum memakai push/email.

## Catatan

- Halaman coming soon dibuat dengan komponen reusable `ComingSoonPage`.
- Navigasi admin dikelompokkan per fase: Fondasi, Fase 4, Fase 5, Fase 6, dan Fase 7.
- Navigasi member ditambahkan untuk profil, simpanan, pinjaman, produk, pesanan, dan notifikasi.

## Riwayat Lanjutan 2026-06-06: Goal Fase 4, 5, 6 Simpanan Real Dummy

Permintaan user:

- Simpan proses agar bisa dilanjutkan nanti.
- Lanjut goal fase 4, 5, 6 untuk modul simpanan berdasarkan contoh real `Laporan Simpanan Koperasi`.
- Fokus dummy dulu, sebelum backend final.

Data real dummy yang dipakai:

- Anggota: MUAMAR HANDOYO.
- NIK: `3237`.
- No anggota: `001981`.
- Golongan: `08`.
- Periode laporan: 1 Jan 2025 s/d 31 Des 2025.
- Total akhir laporan:
  - Pokok: Rp250.000.
  - Wajib: Rp36.398.926.
  - Sukarela: Rp45.418.
  - Bunga: Rp4.494.131.
  - Saldo: Rp41.188.475.
- Kode transaksi yang dicatat: `ADJ`, `BNG`, `KOR`, `MTK`, `MTM`, `PRD`, `SAL`, `SHU`, `SIM`, `TRK`.

Analisa bunga yang dipertahankan:

- Bunga terbentuk pada tanggal akhir bulan.
- Februari memakai tanggal akhir bulan sesuai kalender: 28 Februari untuk 2025, 29 Februari untuk tahun kabisat.
- Formula dummy yang cocok dengan laporan lama:
  - transaksi mempengaruhi saldo bunga pada H+1,
  - hitung saldo harian selama bulan berjalan,
  - bunga = `round(total_saldo_harian * rate_tahunan / 365)`,
  - rate tahunan contoh 1,5%.
- Validasi contoh:
  - Januari 2025: Rp46.057.
  - Februari 2025: Rp41.805.
  - Maret 2025: Rp46.545.
  - Selisih maksimal preview 2025 terhadap laporan lama masih dalam toleransi 1 rupiah.

File yang dibuat/diubah:

- `CKB2026/frontend/src/data/savingsMemberLedger2025.js`
  - Menyimpan dummy ledger real user.
  - Menyimpan keterangan sandi transaksi.
  - Menyediakan helper kalkulasi saldo harian dan preview bunga.
- `CKB2026/frontend/src/App.jsx`
  - Route baru:
    - `/admin/simpanan/buku`
    - `/admin/simpanan/generate-bunga`
    - `/admin/simpanan/transaksi`
    - `/member/simpanan`
  - Komponen baru:
    - `AdminSavingsLedgerPage`
    - `AdminSavingsInterestPage`
    - `AdminSavingsTransactionEntryPage`
    - `MemberSavingsSelfPage`
  - Helper baru:
    - `recalculateSavingsLedgerRows`
    - `savingsLedgerColumns`
    - `toPlainAmount`

Status UI:

- Admin `Buku Simpanan` menampilkan laporan simpanan per anggota seperti format user, namun dalam gaya aplikasi baru: summary di atas dan grid mutasi di bawah.
- Admin `Generate Bunga` menampilkan kartu ringkasan, saldo harian, dan validasi bunga 2025.
- Admin `Entry Simpanan` menampilkan transaksi dalam grid. Tombol aksi berada di kolom `Aksi`; popup otomatis tampil di tengah layar dan fokus ke dialog.
- Member `Simpanan Saya` menampilkan summary dan grid mutasi supaya user karyawan bisa melihat laporan sendiri tanpa masuk admin.

Verifikasi terakhir:

- `npm.cmd run lint` sukses.
- `npm.cmd run build` sukses.
- Browser check lokal:
  - `/admin/simpanan/generate-bunga` tampil dan menghitung Februari 2025 Rp41.805.
  - `/admin/simpanan/transaksi` tampil.
  - Popup `Transaksi simpanan` fokus ke dialog dan berada di tengah viewport.
  - `/member/simpanan` tampil.
  - Tidak ada console error pada pengecekan route tersebut.

Catatan lanjutan:

- Implementasi saat ini masih dummy frontend untuk validasi bentuk data, tampilan, dan rule bunga.
- Tahap berikutnya bisa dibuat backend/API dan tabel final untuk buku simpanan, posting bunga, entry transaksi, koreksi, dan laporan anggota.
- Plan detail lanjutan disimpan di `CKB2026/docs/PLAN-SIMPANAN-REAL-LEDGER.md`.
- Workspace `D:\koperasi` saat dicek tidak terdeteksi sebagai git repository, sehingga tidak ada `git status` atau `git diff` yang bisa dijadikan bukti perubahan.
