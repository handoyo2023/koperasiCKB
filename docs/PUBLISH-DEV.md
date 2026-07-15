# Publish Dev CKB2026

Dokumen ini mencatat target publish dev untuk `CKB2026` di server `dev02aps02`.

## Target Server

- Server: `dev02aps02`
- Web stack: IIS untuk frontend/backend, XAMPP/MariaDB untuk database dev
- Share publish IIS: `\\dev02aps02\wwwroot`
- Share publish IIS aktif: `\\dev02aps02\DEPLOY\dplk`
- Share publish XAMPP: `\\dev02aps02\htdocs`
- Apache/XAMPP HTTP port: `85`

## Komponen

### Frontend

- Source: `CKB2026/frontend`
- Build output: `CKB2026/frontend/dist`
- Target publish dev IIS: `\\dev02aps02\DEPLOY\dplk\ckb2026`
- Target publish dev IIS lama/fallback: `\\dev02aps02\wwwroot\ckb2026`
- Target publish dev Apache fallback: `\\dev02aps02\htdocs\ckb2026`
- URL IIS: `http://dev02aps02/ckb2026/`
- URL Apache fallback: `http://dev02aps02:85/ckb2026/`

Langkah publish:

```powershell
cd D:\koperasi\CKB2026\frontend
$env:VITE_APP_BASE_PATH='/ckb2026'
$env:VITE_API_BASE_URL='/ckb2026-api/public/api'
npm.cmd run lint
npm.cmd run build
```

Setelah build berhasil, copy isi folder `dist` ke target IIS `\\dev02aps02\DEPLOY\dplk\ckb2026`. Untuk kompatibilitas mapping lama, copy juga ke `\\dev02aps02\wwwroot\ckb2026` bila folder itu masih dipakai.

Catatan:

- Jika frontend React dipasang sebagai SPA di IIS, `frontend/public/web.config` menyiapkan rewrite fallback agar refresh route seperti `/admin/dashboard` tidak menjadi 404.
- Pastikan URL API dev sudah benar sebelum `npm.cmd run build`, karena konfigurasi Vite masuk ke hasil build.
- Jangan copy `node_modules`, file log, atau folder `test-results` ke server.

### Backend PHP API

- Source: `CKB2026/backend`
- Entry point: `CKB2026/backend/public/index.php`
- Runtime dev: IIS PHP FastCGI dengan PHP di `D:\DEPLOY\php`.
- Target publish dev IIS: `\\dev02aps02\DEPLOY\dplk\ckb2026-api`
- Target publish dev XAMPP: `\\dev02aps02\htdocs\ckb2026-api`
- URL API dev IIS aktif: `http://dev02aps02/ckb2026-api/public/api`
- URL API dev IIS bersih setelah application `ckb2026-api` diarahkan ke folder `public`: `http://dev02aps02/ckb2026-api/api`
- URL API dev XAMPP fallback: `http://dev02aps02:85/ckb2026-api/public/api`

Target saat ini dipublish sebagai folder `D:\DEPLOY\dplk\ckb2026-api`, sehingga URL aktif masih memuat `/public/api`. Jika ingin URL bersih tanpa `/public`, buat IIS application `ckb2026-api` dengan physical path ke `D:\DEPLOY\dplk\ckb2026-api\public`. File `backend/public/web.config` menangani rewrite `/api/...` ke `index.php`.

Catatan:

- Jangan overwrite konfigurasi server seperti `.env`, `web.config`, atau file config lokal server bila sudah ada.
- Cek endpoint `GET /api/health` setelah publish. URL aktif IIS adalah `http://dev02aps02/ckb2026-api/public/api/health`.
- Log backend lokal tidak ikut dipublish.

## Urutan Publish Dev

1. Backup isi target di `\\dev02aps02\wwwroot` sebelum overwrite.
2. Backup isi target backend di `\\dev02aps02\htdocs` atau subfolder backend dev sebelum overwrite.
3. Publish atau update backend PHP API bila ada perubahan API.
4. Jalankan verifikasi backend melalui endpoint health.
5. Build frontend dari `CKB2026/frontend`.
6. Copy isi `dist` ke `\\dev02aps02\wwwroot` atau subfolder site dev.
7. Buka aplikasi dari browser dan smoke test login, dashboard, menu admin, serta route yang baru diubah.

## Rollback

Jika publish bermasalah, restore folder target dari backup terakhir. Untuk perubahan database, rollback hanya dilakukan bila script rollback sudah disiapkan dan disetujui.
