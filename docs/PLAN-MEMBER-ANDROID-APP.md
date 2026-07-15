# Plan Member Android App

Tanggal dibuat: 2026-06-22

Dokumen ini dipakai untuk menyiapkan aplikasi mobile Android khusus area member `CKB2026`. Fokus utamanya adalah memindahkan kebutuhan anggota yang paling sering dipakai ke aplikasi Android tanpa mengganggu backend koperasi utama yang saat ini sudah berjalan.

## Tujuan

- Menyediakan aplikasi Android untuk anggota koperasi.
- Memakai backend dan flow bisnis yang sudah ada sejauh mungkin.
- Memprioritaskan fitur yang paling sering dipakai anggota:
  - login,
  - dashboard,
  - simpanan,
  - pinjaman,
  - pengajuan pinjaman,
  - pesanan,
  - notifikasi.
- Menjaga admin tetap fokus di web, sedangkan member mendapatkan pengalaman mobile yang lebih nyaman.

## Keputusan Arsitektur

- Mobile app yang dituju adalah Android native-feel berbasis React Native atau Expo.
- Backend utama koperasi tetap memakai API aktif `CKB2026/backend/public/index.php`.
- Tidak perlu membungkus web saat ini menjadi WebView sebagai strategi utama.
- Tidak perlu migrasi backend ke Laravel untuk membuat mobile app member.
- API internal company yang nantinya harus deploy ke server internal tetap mengikuti ASP.NET / .NET Core bila memang dibutuhkan, tetapi itu bukan syarat untuk MVP member app.

## Kenapa Fokus Member Dulu

- Area member lebih sederhana dibanding admin.
- Flow member lebih banyak baca data dan submit form ringan.
- Risiko operasional lebih kecil dibanding memindahkan halaman approval, payroll, atau grid admin besar ke mobile.
- API dan business rule member sebagian besar sudah tersedia dan dipakai oleh frontend web.

## Scope MVP Android

### Fitur masuk MVP

1. Login.
2. Dashboard member.
3. Simpanan saya.
4. Pinjaman saya.
5. Ajukan pinjaman.
6. Pesanan saya.
7. Notifikasi.
8. Profil dasar anggota.

### Fitur yang boleh masuk setelah MVP stabil

1. Katalog produk dan checkout mobile.
2. Upload bukti transfer dari kamera atau galeri.
3. Share receipt atau ringkasan transaksi.
4. Push notification.
5. Biometric login.

### Fitur yang tidak perlu dibawa ke mobile tahap awal

1. Semua halaman admin.
2. Export CSV.
3. Print browser.
4. Preview admin `view as member`.
5. Flow import Excel atau upload massal.

## Mapping Fitur Web ke Android

### 1. Login

Sumber web saat ini:

- `/login`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

Status kesiapan:

- Sudah ada.
- Perlu penggantian penyimpanan token dari `localStorage` web ke secure storage mobile.

Kebutuhan Android:

- Form email dan password.
- Simpan token aman di device.
- Auto-login jika token masih valid.
- Logout dan clear token.

### 2. Dashboard Member

Sumber web saat ini:

- `/member/dashboard`

Isi awal yang cocok untuk mobile:

- ringkasan saldo simpanan,
- jumlah pinjaman aktif,
- status pengajuan terakhir,
- jumlah pesanan aktif,
- notifikasi terbaru.

Catatan:

- Dashboard mobile sebaiknya ringkas dan card-based.
- Tidak perlu menyalin layout web satu banding satu.

### 3. Simpanan Saya

Sumber web saat ini:

- `/member/simpanan`
- API ledger dan account simpanan sudah dipakai frontend web.

Fungsi Android MVP:

- lihat total saldo,
- lihat saldo per komponen atau rekening,
- filter periode,
- lihat mutasi,
- lihat keterangan sandi transaksi.

Yang ditunda:

- print laporan,
- export file.

Catatan:

- Ini adalah salah satu kandidat terbaik untuk mobile karena dominan read-only.

### 4. Pinjaman Saya

Sumber web saat ini:

- `/member/pinjaman`
- `GET /api/loan-applications`
- `GET /api/loans`
- `GET /api/loan-schedules`
- `GET /api/loan-payments`

Fungsi Android MVP:

- lihat pengajuan pinjaman,
- lihat status approval,
- lihat pinjaman berjalan,
- lihat sisa tagihan,
- lihat jadwal angsuran,
- lihat riwayat pembayaran.

Yang ditunda:

- print bukti kas masuk dengan format browser.

### 5. Ajukan Pinjaman

Sumber web saat ini:

- `/member/pinjaman/ajukan`
- `GET /api/loan-types`
- `GET /api/loan-settings`
- `POST /api/loan-applications`

Fungsi Android MVP:

- pilih jenis pinjaman,
- input nominal dan tenor,
- lihat estimasi angsuran,
- lihat rasio potong gaji,
- kirim pengajuan.

Catatan:

- Flow ini penting karena sangat cocok dikerjakan dari HP.
- Validasi existing deduction, take home pay, dan payroll ratio tetap dihitung backend agar konsisten dengan web.

### 6. Pesanan Saya

Sumber web saat ini:

- `/member/pesanan`
- `GET /api/orders`
- `POST /api/orders/{id}/payment-proof`

Fungsi Android MVP minimal:

- lihat daftar pesanan,
- lihat detail pesanan,
- lihat status pembayaran,
- batalkan pesanan jika masih boleh.

Fase setelah MVP:

- upload bukti transfer dari kamera atau galeri,
- buka gambar bukti transfer,
- share detail pesanan.

### 7. Notifikasi

Sumber web saat ini:

- `/member/notifikasi`
- `GET /api/notifications`
- `PUT /api/notifications/{id}/read`
- `POST /api/notifications/read-all`

Fungsi Android MVP:

- lihat daftar notifikasi,
- tandai sudah dibaca,
- buka deep link ke modul terkait.

Fase setelah MVP:

- push notification.

### 8. Profil Dasar Anggota

Status saat ini:

- Route web profil masih belum menjadi modul penuh.

Target Android:

- tampilkan identitas anggota,
- no anggota,
- NIK,
- unit/cabang,
- status anggota,
- kontak dasar.

Catatan:

- Jika endpoint khusus profil belum ada, bisa sementara memakai payload `me` plus data member yang sudah tersedia.

## API Reuse dan Gap Backend

### API yang sudah cukup siap dipakai ulang

- auth login/me/logout,
- savings ledger read,
- savings accounts read,
- loan applications read/create,
- loans read,
- loan schedules read,
- loan payments read,
- notifications read/update,
- orders read,
- products read untuk katalog jika nanti mobile shopping diaktifkan.

### Gap backend yang perlu dirapikan sebelum Android MVP

1. Endpoint profil member yang lebih ringkas dan stabil.
2. Endpoint dashboard member yang benar-benar khusus mobile/member summary.
3. Konsistensi shape response untuk member agar tidak perlu banyak transformasi di client.
4. Standard error response agar mobile mudah menampilkan pesan.
5. Validasi token dan refresh strategy yang jelas.
6. Pembatasan response agar member hanya menerima data miliknya sendiri tanpa bergantung pada pola preview admin.

## API tambahan yang disarankan

### Dashboard member

```text
GET /api/member/dashboard-summary
```

Contoh isi:

- total simpanan,
- pinjaman aktif,
- angsuran jatuh tempo terdekat,
- pesanan aktif,
- notifikasi belum dibaca.

### Profil member

```text
GET /api/member/profile
PUT /api/member/profile
```

Update profil boleh dibatasi dulu ke field aman seperti:

- phone,
- email,
- address.

### Ringkasan pinjaman cepat

```text
GET /api/member/loan-summary
```

Tujuan:

- mengurangi kebutuhan fetch banyak endpoint saat app dibuka.

## Rekomendasi Teknologi Mobile

- Framework: Expo + React Native.
- Navigation: React Navigation.
- State/data fetching: cukup fetch wrapper sederhana dulu; boleh tambah React Query nanti jika kebutuhan caching makin besar.
- Secure storage token: `expo-secure-store` atau setara.
- Upload gambar: `expo-image-picker`.
- Push notification nanti: `expo-notifications` atau FCM native bila dibutuhkan.

## Struktur App Android yang Disarankan

```text
mobile-member/
  app/
  src/
    api/
    screens/
    components/
    features/
      auth/
      dashboard/
      savings/
      loans/
      orders/
      notifications/
      profile/
    storage/
    utils/
```

Catatan:

- Pisahkan logic API dari komponen UI sejak awal.
- Hindari membuat file monolitik seperti `App.jsx` web.
- Gunakan route/screen per fitur agar nanti mudah berkembang.

## Perbedaan UI yang Harus Disadari

- UI mobile tidak perlu menyalin tabel web.
- Data mutasi, jadwal angsuran, dan pesanan lebih cocok tampil sebagai list card atau grouped section.
- Filter tanggal harus dibuat sederhana untuk layar HP.
- CTA utama harus besar dan mudah ditekan dengan satu tangan.
- Print/export browser harus diganti menjadi share, download file, atau lihat detail di app.

## Adaptasi Web-only ke Mobile

### Yang tidak bisa dipakai langsung

- `BrowserRouter`
- `localStorage`
- `window.print()`
- blob download browser
- anchor download file

### Yang bisa dipakai ulang secara konsep

- urutan menu member,
- business rule pinjaman,
- business rule simpanan,
- status pesanan,
- struktur notifikasi,
- kontrak API.

## Tahap Implementasi

### Tahap 1: Audit API Member

Tujuan:

- memastikan semua kebutuhan member punya endpoint yang cukup stabil.

Pekerjaan:

- daftar endpoint existing yang dipakai member web,
- cek mana yang response-nya terlalu bercampur dengan admin,
- catat gap endpoint baru.

Acceptance:

- ada daftar endpoint final untuk mobile member,
- ada daftar gap backend yang harus dikerjakan sebelum mobile coding penuh.

### Tahap 2: Hardening Backend untuk Mobile

Tujuan:

- membuat API member lebih stabil dan lebih aman dipakai mobile.

Pekerjaan:

- tambah endpoint summary/profile bila perlu,
- rapikan auth token handling,
- samakan struktur success/error response,
- pastikan akses member hanya ke data miliknya.

Acceptance:

- endpoint member bisa dites tanpa bergantung ke UI web,
- tidak ada response admin-only yang bocor ke member.

### Tahap 3: Scaffold Android App

Tujuan:

- menyiapkan fondasi project Android.

Pekerjaan:

- buat project Expo/React Native,
- setup navigation,
- setup secure token storage,
- setup API base URL dan env,
- buat shell login + protected screen.

Acceptance:

- app Android bisa login,
- token tersimpan aman,
- app bisa buka dashboard setelah login.

### Tahap 4: Implementasi MVP Screen

Urutan disarankan:

1. Login
2. Dashboard
3. Simpanan
4. Pinjaman
5. Ajukan Pinjaman
6. Notifikasi
7. Pesanan
8. Profil

Acceptance:

- semua screen inti member bisa dibuka di Android,
- submit pengajuan pinjaman berhasil,
- data simpanan dan pinjaman tampil benar,
- notifikasi bisa dibaca dan ditandai read.

### Tahap 5: Fitur Lanjutan Mobile

Pekerjaan:

- katalog produk mobile,
- checkout sederhana,
- upload bukti transfer,
- push notification,
- share receipt.

Acceptance:

- member bisa melakukan flow order dasar dari HP,
- bukti transfer bisa upload dari kamera/galeri,
- notifikasi masuk ke device.

## Prioritas MVP yang Disarankan

Urutan paling aman:

1. Login.
2. Dashboard summary.
3. Simpanan saya.
4. Pinjaman saya.
5. Ajukan pinjaman.
6. Notifikasi.
7. Pesanan saya.
8. Profil.

Alasannya:

- memberi manfaat cepat ke anggota,
- minim dependency ke fitur browser,
- reuse API lebih tinggi,
- risiko UI/UX lebih rendah dibanding produk checkout penuh.

## Risiko

### 1. Kontrak API belum cukup stabil

Mitigasi:

- buat audit endpoint dulu,
- tambah endpoint summary khusus member.

### 2. Logic web masih bercampur admin dan member

Mitigasi:

- rapikan authorization di backend,
- hindari reuse endpoint yang mengandalkan preview admin.

### 3. Fitur file upload dan print berbeda jauh dari web

Mitigasi:

- tunda print/export di MVP,
- kerjakan upload bukti transfer setelah core fitur stabil.

### 4. `App.jsx` web terlalu monolitik untuk dijadikan referensi langsung

Mitigasi:

- gunakan web hanya sebagai referensi flow,
- jangan copy struktur komponennya ke mobile.

## Testing dan Verifikasi

### Backend

- test login/me/logout.
- test akses member hanya ke data sendiri.
- test savings ledger read.
- test loan application create.
- test notifications read.
- test orders read.

### Android

- login berhasil.
- token tetap ada setelah app dibuka ulang.
- logout membersihkan session.
- dashboard tampil.
- simpanan tampil.
- pinjaman tampil.
- submit pengajuan pinjaman berhasil.
- notifikasi bisa dibuka dan ditandai read.

## Definition of Done MVP

Aplikasi Android member dianggap siap MVP saat:

- anggota bisa login dan logout,
- anggota bisa melihat dashboard ringkas,
- anggota bisa melihat simpanan,
- anggota bisa melihat pinjaman dan jadwalnya,
- anggota bisa mengajukan pinjaman,
- anggota bisa melihat pesanan dan notifikasi,
- token tersimpan aman,
- API member tidak membocorkan data admin atau member lain,
- pengujian manual Android berjalan tanpa blocker besar.

## Catatan Implementasi untuk Agent Berikutnya

- Target mobile ini khusus member, bukan admin.
- Jangan mulai dari WebView kecuali user meminta solusi tercepat non-ideal.
- Prioritaskan audit endpoint dulu sebelum coding mobile UI besar.
- Jika user meminta implementasi mobile, buat project baru terpisah, misalnya `CKB2026/mobile-member/`.
- Tetap perlakukan backend PHP aktif sebagai sumber kebenaran utama untuk modul koperasi, kecuali ada API internal company terpisah yang memang diwajibkan memakai ASP.NET / .NET Core.
