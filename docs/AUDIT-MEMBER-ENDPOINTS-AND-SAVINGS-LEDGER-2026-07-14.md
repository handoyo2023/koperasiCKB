# Audit Endpoint Member dan Gap Simpanan Real Ledger

Tanggal audit: 2026-07-14

## Tujuan

Dokumen ini membandingkan plan lama dengan implementasi aktif saat ini, lalu menandai area yang benar-benar sudah siap, sebagian siap, atau masih gap.

## Ringkasan Cepat

- Endpoint member inti sudah cukup banyak dan benar-benar dipakai mobile.
- Mobile member sudah lebih maju daripada yang tertulis di plan.
- Simpanan real ledger backend juga sudah jauh lebih matang daripada gap yang tertulis di dokumen plan.
- Gap utama saat ini ada pada kontrak API, test otomatis, preview import, dan penyelesaian feature parity mobile.

## Audit Endpoint Member

### A. Sudah Aktif dan Sudah Dipakai Mobile

1. Auth
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- Dipakai di mobile untuk login, restore session, dan logout.

2. Dashboard Member
- `GET /api/member/dashboard-summary`
- Dipakai oleh mobile dashboard.
- Sudah baik karena merangkum banyak angka ke satu endpoint.

3. Simpanan Member
- `GET /api/savings/accounts`
- `GET /api/savings/ledger`
- Dipakai oleh mobile screen simpanan.
- Sudah cukup untuk saldo dan mutasi dasar.

4. Pinjaman Member
- `GET /api/loan-types`
- `GET /api/loan-settings`
- `GET /api/loan-applications`
- `GET /api/loans`
- `GET /api/loan-schedules`
- `POST /api/loan-applications`
- Dipakai oleh mobile screen pinjaman dan ajukan pinjaman.

5. Pesanan Member
- `GET /api/orders`
- `PUT /api/orders/{id}/status`
- Dipakai mobile untuk daftar pesanan dan pembatalan pesanan.

6. Notifikasi Member
- `GET /api/notifications`
- `PUT /api/notifications/{id}/read`
- `POST /api/notifications/read-all`
- Dipakai mobile untuk daftar notifikasi dan aksi baca.

## Endpoint Member yang Sudah Ada Tapi Belum Dipakai Mobile

1. `GET /api/loan-payments`
- Endpoint ada di backend.
- Mobile belum mengambil atau menampilkan riwayat pembayaran pinjaman.
- Nilai bisnis tinggi karena anggota biasanya butuh histori bayar dan bukti potong.

2. `POST /api/orders/{id}/payment-proof`
- Endpoint ada di backend.
- Mobile belum mendukung upload bukti transfer dari device.
- Ini gap penting bila pesanan transfer ingin dipakai serius di mobile.

3. `GET /api/savings/ledger/export`
4. `GET /api/savings/ledger/print`
- Endpoint ada dan bisa berguna nanti untuk share/export pribadi.
- Belum dipakai mobile.

## Gap Endpoint Member yang Masih Nyata

1. Endpoint profil member khusus
- Plan lama sudah menandai kebutuhan ini.
- Dari audit hari ini belum terlihat endpoint `GET /api/member/profile` atau sejenis yang eksplisit.
- Saat ini client masih bertumpu pada `auth/me` dan data summary lain.

2. Kontrak error dan sesi
- Belum ada dokumen baku untuk:
  - token expired,
  - unauthorized,
  - field validation,
  - pesan error yang aman ditampilkan di mobile.

3. Standardisasi response
- Banyak endpoint sudah usable, tetapi belum ada dokumen kontrak response per endpoint.
- Ini berisiko membuat web dan mobile mengunci asumsi shape data secara diam-diam.

4. Deep link notifikasi
- Notifikasi sudah membawa `link`, tetapi belum ada flow mobile yang menavigasi user ke screen terkait.

## Rekomendasi Next Step Endpoint Member

1. Dokumentasikan kontrak endpoint yang sudah dipakai mobile saat ini.
2. Tambahkan endpoint profil member khusus bila memang diperlukan oleh roadmap mobile.
3. Tambahkan konsumsi `loan-payments` di mobile.
4. Tambahkan upload bukti transfer di mobile.
5. Putuskan strategi token expired dan pesan error standar.

## Audit Simpanan Real Ledger

## Yang Sudah Nyata di Implementasi

1. Ledger backend sudah ada
- `saving_ledger_transactions` sudah dipakai oleh endpoint ledger aktif.
- Tidak lagi hanya dummy frontend.

2. Buku simpanan sudah bisa dibaca dari backend
- `GET /api/savings/ledger`
- `GET /api/savings/ledger/{id}/summary`
- `GET /api/savings/accounts`
- Ini sudah menutup gap besar yang dulu tertulis di plan.

3. Entry dan koreksi ledger sudah ada
- `POST /api/savings/ledger-transactions`
- `PUT /api/savings/ledger-transactions/{id}/reverse`
- `POST /api/savings/ledger-transactions/{id}/correction`

4. Generate bunga sudah ada
- `GET /api/savings/interest-preview`
- `POST /api/savings/generate-interest`
- Sudah ada idempotency berbasis `reference_no`.

5. Import ledger sudah ada
- `POST /api/savings/ledger-import`
- Sudah mencatat `import_batches` dan `import_errors`.

6. Reporting dasar sudah ada
- `GET /api/savings/ledger-reports`
- `GET /api/savings/ledger/export`
- `GET /api/savings/ledger/print`

7. Period lock sudah ada
- `GET /api/savings/periods`
- `POST /api/savings/periods`
- Dipakai untuk lock atau unlock periode.

## Gap Simpanan Real Ledger yang Masih Relevan

1. Test otomatis belum mengunci hasil bunga
- Ini masih gap terbesar.
- Dokumen plan sudah benar soal kebutuhan test Januari, Februari, Maret, H+1, leap year, dan anti-dobel generate.

2. Preview import sebelum posting belum ada
- Import saat ini langsung menjalankan proses dan mencatat error per baris.
- Masih berguna jika nanti ingin mode review dulu sebelum commit final.

3. Source of truth masih perlu dipertegas
- Backend masih memiliki jalur simpanan lama dan jalur ledger baru.
- Perlu keputusan operasional:
  - ledger penuh menjadi sumber utama,
  - atau dual-run sementara dengan aturan sinkronisasi jelas.

4. Export final native belum lengkap
- Sudah ada CSV dan print HTML.
- Belum ada PDF native atau Excel native final.

5. Verifikasi bisnis terhadap acuan real belum tertulis sebagai hasil run terbaru
- Implementasi sudah ada, tetapi belum ada catatan verifikasi terkini yang menyatakan hasil ledger cocok terhadap contoh laporan target.

## Gap yang Sudah Tidak Relevan Lagi dari Plan Lama

Poin-poin berikut di plan lama sudah tidak tepat jika dibaca mentah tanpa audit kode:

1. "Bunga baru ada di dummy frontend"
- Tidak lagi benar. Backend sudah punya preview dan generate bunga.

2. "Buku simpanan belum terhubung ke database"
- Tidak lagi benar. Buku dan ledger sudah memakai endpoint backend.

3. "Entry/koreksi belum mengikuti ledger komponen"
- Tidak lagi benar secara penuh. CRUD ledger komponen dasar sudah ada.

4. "Import simpanan belum cocok dengan format real"
- Sudah bergerak lebih jauh karena import ledger sudah ada, walau preview/dry-run masih kurang.

## Risiko Jika Dilanjutkan Tanpa Rapikan Gap

1. Web dan mobile bisa memakai kontrak data yang berbeda-beda tanpa sadar.
2. Rule bunga bisa berubah tanpa ketahuan karena belum ada test otomatis.
3. User bisa menganggap ledger sudah final, padahal jalur model lama dan model ledger masih hidup bersamaan.
4. Fitur mobile bisa terlihat "hampir selesai" tetapi tersendat di bukti transfer, histori pembayaran, dan profil.

## Rekomendasi Prioritas Teknis

### Prioritas 1

Kunci kontrak endpoint member yang sudah dipakai mobile:
- auth,
- member dashboard summary,
- savings accounts,
- savings ledger,
- loan types,
- loan settings,
- loan applications,
- loans,
- loan schedules,
- orders,
- notifications.

### Prioritas 2

Tambah test otomatis simpanan real ledger untuk:
- bunga bulanan,
- posting date akhir bulan,
- leap year,
- transaksi efektif H+1,
- generate bunga idempotent.

### Prioritas 3

Tambah dua capability mobile yang paling bernilai:
- histori `loan-payments`,
- upload bukti transfer pesanan.

### Prioritas 4

Putuskan status jalur simpanan lama vs jalur ledger baru, lalu dokumentasikan keputusan itu.
