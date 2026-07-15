# DESIGN.md - CKB 2026 Koperasi Karyawan

Dokumen ini adalah acuan desain untuk implementasi frontend `CKB2026`, mengikuti hasil eksplorasi Lovable project `3d2fad3d-c8ad-4184-9fa3-927554d64911`.

Lovable reference:
- Project: https://lovable.dev/projects/3d2fad3d-c8ad-4184-9fa3-927554d64911
- Status saat dicatat: ready

## Prinsip Visual

- Arah visual utama: corporate banking, rapi, tepercaya, simetris, dan profesional.
- Gunakan layout yang clean dan structured. Hindari tampilan terlalu ramai, terlalu bento, atau banyak panel dekoratif.
- Warna utama: putih bersih, navy/deep blue, soft blue, slate gray.
- Aksen: emerald green hanya untuk status sukses, angka finansial positif, dan indikator sehat.
- Tipografi: sans-serif modern, hierarki jelas, readable untuk layar admin yang padat.
- Radius: soft-rounded secukupnya, jangan terlalu pill kecuali badge/status kecil.
- Spacing: generous whitespace di landing page; compact tapi tetap lega di admin dashboard.
- Kartu: pakai shadow halus, border tipis, dan alignment presisi. Jangan nesting card dalam card.

## Landing Page

### Navbar

- Navbar sticky putih, bersih, tidak perlu floating berat.
- Kiri: logo dan teks `CKB 2026 Koperasi Karyawan`.
- Menu utama: `Informasi`, `Produk`, `Pinjaman`, `Karir`, `FAQ`, `Kontak`.
- Kanan: tombol `Masuk` secondary/ghost dan tombol primary biru `Daftar` atau `Hubungi Pengurus`.

### Hero

- Gaya hero corporate banking dengan foto gedung/perkantoran atau visual korporat profesional.
- Overlay navy elegan agar teks kontras.
- Headline: `Tumbuh Bersama Mensejahterakan Anggota`.
- Deskripsi pendek dan jelas.
- CTA: `Pelajari Selengkapnya` dan `Ajukan Pinjaman`.
- Jika memakai stats, letakkan sebagai widget putih yang overlap batas bawah hero.

### Stats Widget

- Card putih, shadow halus, 3-4 kolom.
- Angka besar warna navy.
- Contoh: `10.000+ Anggota`, `Total Aset`, `4 Layanan Utama`, `CKB 2026`.

### Layanan Utama

- Grid simetris 4 kartu.
- Kartu memiliki thin blue top-border atau icon navy/blue minimal.
- Layanan:
  - `Simpanan Pinjam`
  - `Pinjaman Karyawan`
  - `Produk Koperasi`
  - `Jasa Outsource Driver & OB`

## Admin UI

Admin UI mengikuti contoh Lovable yang disukai: rapi, grid jelas, ada summary card di atas table/grid, dan quick action button yang mudah ditemukan.

### Admin Shell

- Sidebar kiri fixed dengan grouping menu yang jelas.
- Menu:
  - Dashboard
  - Anggota
  - Simpanan
  - Pinjaman
  - Angsuran
  - Produk
  - Outsource
  - Rekon VA
  - Laporan
  - Audit Log
  - Settings
- Topbar:
  - Search
  - Notification
  - User profile
  - Role badge
- Sidebar boleh collapsible, tapi label menu harus tetap jelas saat expanded.

### Pola Halaman Admin

Setiap halaman admin besar mengikuti struktur:

1. Header halaman
   - Judul jelas.
   - Deskripsi satu baris.
   - Primary action di kanan.

2. Summary cards di atas grid
   - 3-5 card KPI.
   - Berisi angka utama, label, icon, dan delta/status bila ada.
   - Card harus sejajar dan seragam.

3. Quick actions
   - Tombol ringkas untuk aksi umum.
   - Contoh: `Tambah`, `Import`, `Generate`, `Export`, `Ajukan Approval`, `Refresh`.

4. Filter bar
   - Search.
   - Filter status/periode/cabang.
   - Tabs status bila datanya punya workflow.

5. Data grid
   - Table bersih, row height cukup lega.
   - Action per row jelas: Detail, Edit, Approve, Reject, Export.
   - Gunakan badge status konsisten.

## Standar Grid Admin

Standar ini wajib dipakai untuk semua halaman operasional admin yang datanya bisa banyak, misalnya pinjaman, approval, angsuran, pesanan, anggota, rekon VA, outsource, lembur, payroll, billing, dan laporan detail.

### Prinsip Utama

- Grid/table adalah tampilan utama untuk data transaksi. Jangan memakai card transaksi berulang jika datanya berpotensi puluhan atau ratusan baris.
- Summary card boleh ada di atas grid untuk KPI, tetapi data detail tetap harus grid.
- Grid depan harus ringkas. Jangan tampilkan field teknis/internal seperti mode approval `MULTI`, flag sync, kode proses, atau rasio teknis jika user tidak perlu melihatnya saat scanning.
- Informasi panjang, catatan, history, dokumen, dan aksi berat harus masuk ke popup modal atau detail drawer.
- Satu halaman operasional hanya boleh punya satu grid utama untuk satu konteks. Jika ada konteks berbeda, pisahkan ke menu/tab jelas atau halaman lain.

### Struktur Wajib

Urutan halaman operasional:

1. Header halaman dengan judul, deskripsi pendek, dan primary action.
2. Summary card 3-5 item bila ada angka penting.
3. Quick action button untuk aksi umum.
4. Filter bar: search, status, periode, cabang/unit, atau jenis.
5. Data grid utama.
6. Modal/detail drawer untuk aksi dan informasi detail.

### Sorting Kolom

- Kolom utama wajib bisa sorting:
  - nomor transaksi/pengajuan
  - nama/anggota
  - tanggal
  - nominal/nilai
  - status
- Header sortable harus terlihat bisa diklik, minimal dengan icon panah naik/turun atau indikator aktif.
- Default sort untuk transaksi adalah tanggal terbaru atau nomor terbaru, kecuali user membutuhkan urutan proses tertentu.
- Sorting harus stabil dan tidak mengubah filter/search yang sedang aktif.

### Zebra Row dan Hover

- Row ganjil/genap wajib diberi coloring halus:
  - ganjil: putih
  - genap: slate/blue sangat muda
- Hover row wajib ada, tetapi subtle.
- Jangan memberi warna row terlalu kuat kecuali status error/kritis.
- Status tetap ditampilkan sebagai badge, bukan mewarnai seluruh row secara agresif.

### Kolom dan Alignment

- Kolom identitas di kiri: nomor, nama, jenis.
- Kolom tanggal ringkas: format lokal pendek.
- Kolom angka dan rupiah rata kanan bila ruang memungkinkan.
- Kolom status memakai badge.
- Kolom aksi selalu paling kanan.
- Aksi depan maksimal 1-2 tombol ringkas:
  - `Detail`
  - `Proses`
  - icon cetak/view bila perlu
- Jangan letakkan input form, textarea, approval note, atau banyak tombol di dalam row grid.

### Modal Aksi

Gunakan modal/popup untuk:

- approval/reject
- catatan approval
- pencairan
- pelunasan/pembayaran cepat
- edit data panjang
- detail transaksi
- timeline/history

Isi modal aksi minimal:

- nomor transaksi dan nama
- ringkasan nominal/status/tanggal
- field catatan bila diperlukan
- tombol aksi utama di kanan bawah
- tombol batal/tutup

### Empty, Loading, dan Error

- Empty state harus singkat dan jelas.
- Loading tidak boleh menggeser layout besar-besaran.
- Error tampil sebagai alert ringan di atas grid atau dalam modal terkait.
- Jangan tampilkan pesan teknis mentah ke user non-teknis jika bisa dibuat lebih manusiawi.

## Admin Pinjaman & Approval

Ini menjadi contoh desain yang paling disukai dan harus dijadikan model untuk modul admin lain.

### Layout

- Header: `Pinjaman & Approval`.
- Summary cards di atas:
  - `Pengajuan Baru`
  - `Menunggu Approval`
  - `Disetujui Bulan Ini`
  - `Total Plafon`
  - `Tunggakan`
- Quick action buttons:
  - `Tambah Pengajuan`
  - `Import Data`
  - `Export Laporan`
  - `Refresh`
- Status tabs:
  - Semua
  - Draft
  - Verifikasi
  - Menunggu Pengurus
  - Disetujui
  - Ditolak
  - Cair

### Table

Kolom disarankan:
- No Pengajuan
- Anggota
- Unit/Cabang
- Jenis Pinjaman
- Nominal
- Tenor
- Tahap
- Status
- Aksi

Grid depan tidak menampilkan `MULTI`, rasio potongan, atau input catatan. Jika informasi THP/rasio dibutuhkan untuk reviewer, tampilkan di modal detail approval, bukan di row utama.

### Detail Drawer/Modal

- Buka dari tombol `Detail`.
- Isi:
  - Identitas anggota.
  - Ringkasan pinjaman.
  - Simulasi angsuran.
  - THP dan rasio potongan.
  - Catatan verifikasi.
  - Timeline approval.
- Tombol `Approve`, `Reject`, `Minta Revisi`.

Approval action harus berada di modal/detail drawer. Row grid hanya menampilkan tombol `Detail` atau `Proses` agar tetap rapi saat jumlah pengajuan banyak.

## Admin Rekon VA

Desain harus mudah dipakai user non-teknis.

### Layout

- Header: `Rekon Pembayaran VA`.
- Input utama: Nomor VA.
- Tombol: `Cek VA`, `Tambah Mutasi`, `Refresh`.
- Summary cards:
  - `VA Dicek`
  - `Data Ditemukan`
  - `Belum Sinkron`
  - `Butuh Tindakan`

### Milestone

Gunakan indikator sangat sederhana:
- Bulat hijau dengan centang jika data ada.
- Bulat merah dengan X jika data tidak ada.

Milestone:
- `TRX_VA_CKB`
- `TRX_STATERKIT`
- `TRX_STATERKIT_PAID`
- `FMS Mutasi`
- `Transaksi Pembelian Kit`
- `Member Data`

Di bawah milestone tampilkan bottleneck singkat, misalnya:
- `Mutasi belum ditemukan`
- `Pembayaran ada tapi belum paid`
- `Data VA tidak ada di TRX_VA_CKB`

## Admin Outsource & Lembur

Tampilan harus mampu membaca data padat seperti Excel Juni 2025, tetapi tetap bersih.

### Summary

Cards di atas:
- `Total Baris Lembur`
- `Total Jam Dibayar`
- `Total Lembur`
- `Uang Makan`
- `Total Diterima`

### Table Detail Lembur

Kolom:
- Sheet/Sumber
- Nama
- Tanggal
- Hari
- Mulai
- Selesai
- Actual
- Dibayar
- 1.5
- 2
- Koefisien
- Uang Makan
- Status

Gunakan filter:
- Periode
- Nama
- Bagian
- Status
- Hari libur/non-libur

## Komponen

### Buttons

- Primary: solid blue.
- Secondary: white/outline.
- Danger: red only for reject/delete.
- Quick action button harus menggunakan icon lucide yang relevan.

### Badges

- Blue: in-progress/info.
- Emerald: approved/success/valid.
- Amber: waiting/review.
- Red: rejected/error/missing.
- Slate: draft/inactive.

### Tables

- Header uppercase kecil, gray/navy.
- Header sortable untuk kolom utama.
- Zebra row ganjil/genap wajib halus.
- Row hover subtle.
- Numeric values rata kanan.
- Financial values gunakan format rupiah.
- Status selalu badge.
- Aksi berat memakai modal, bukan form inline di row.

### Cards

- Summary card:
  - Icon di kanan/kiri.
  - Label kecil.
  - Angka besar.
  - Delta/status opsional.
- Jangan memakai kartu dekoratif berlebihan untuk halaman operasional.

## Catatan Implementasi

- Saat mengimplementasikan dari Lovable ke repo lokal, prioritaskan admin UI dulu, terutama `Pinjaman & Approval`.
- Jangan mengubah flow backend tanpa kebutuhan.
- Hindari refactor besar di `App.jsx`; jika mulai besar, pecah komponen secara bertahap.
- Lakukan verifikasi minimal dengan `npm.cmd run lint` dan `npm.cmd run build`.
