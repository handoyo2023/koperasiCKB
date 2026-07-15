# Build Android Member App

Tanggal update: 2026-06-23

Dokumen ini merapikan langkah build Android awal untuk aplikasi `CKB2026/mobile-member/` agar siap dipakai internal testing.

## Tujuan

- Menjadikan app member siap dibuild ke Android.
- Menetapkan identitas package Android dari awal.
- Menyediakan profile build terpisah untuk testing internal dan production.

## Kondisi Saat Ini

- Framework mobile: Expo + React Native.
- Login member sudah aktif ke backend PHP `CKB2026/backend/public/index.php`.
- Default API untuk emulator Android memakai `http://10.0.2.2:8000/api`.
- Build profile awal sudah disiapkan di `CKB2026/mobile-member/eas.json`.

## Konfigurasi yang Sudah Dipasang

### 1. Android package

Di `CKB2026/mobile-member/app.json`:

```json
"android": {
  "package": "com.koperasickb.member",
  "versionCode": 1
}
```

Catatan:

- `com.koperasickb.member` dipakai sebagai package name awal.
- Jika nanti company punya standar resmi package naming, ganti sebelum publish luas ke Play Store.

### 2. Build profiles

Di `CKB2026/mobile-member/eas.json`:

- `development`: untuk dev client internal.
- `preview-apk`: untuk hasil APK internal testing.
- `production`: untuk hasil AAB production.

Profile paling cocok untuk QA internal tahap awal:

```text
preview-apk
```

Karena:

- lebih mudah dipasang langsung ke device,
- cocok untuk demo internal,
- tidak perlu langsung masuk jalur store.

## Perintah yang Disarankan

Jalankan dari folder:

```text
CKB2026/mobile-member
```

### Validasi bundling

```bash
npx expo export --platform android --output-dir .expo-export-check
```

Atau di Windows PowerShell yang memblokir `npx.ps1`:

```bash
npx.cmd expo export --platform android --output-dir .expo-export-check
```

### Build APK internal testing via EAS

```bash
npx eas-cli build --platform android --profile preview-apk
```

Atau di PowerShell:

```bash
npx.cmd eas-cli build --platform android --profile preview-apk
```

### Build AAB production

```bash
npx eas-cli build --platform android --profile production
```

## Kebutuhan Sebelum Build Nyata

1. Login ke Expo/EAS account yang dipakai project.
2. Pastikan Java/Android SDK tersedia jika nanti memilih local native build.
3. Pastikan API backend yang dituju bisa diakses device tester.

## Catatan API untuk Tester

### Emulator Android

Default config sudah cocok untuk emulator:

```text
http://10.0.2.2:8000/api
```

### Physical device dalam jaringan kantor/Wi-Fi

Jangan pakai `127.0.0.1` atau `10.0.2.2`.

Set env:

```text
EXPO_PUBLIC_API_BASE_URL=http://IP-LAN-PC:8000/api
```

Contoh:

```text
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.20:8000/api
```

## Checklist Internal Testing

1. Install APK hasil `preview-apk`.
2. Login dengan akun demo member.
3. Buka Dashboard, Simpanan, Pinjaman, Pesanan, dan Notifikasi.
4. Coba pengajuan pinjaman.
5. Pastikan logout membersihkan sesi.

## Batasan Saat Ini

- Upload bukti transfer dari galeri/kamera belum masuk tahap ini.
- Push notification belum diaktifkan.
- Build otomatis belum dihubungkan ke CI/CD internal company.
- Package name masih baseline awal dan bisa disesuaikan lagi jika ada standar resmi perusahaan.
