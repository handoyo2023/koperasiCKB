# Fase 7: Absensi Amano Photo OCR

## Status

Dicatat sebagai submodul Fase 7. Menu dan halaman coming soon sudah disiapkan.

## Kondisi Bisnis

- Perusahaan masih menggunakan kartu absensi manual Amano.
- User/admin cukup foto kartu absensi, lalu upload ke sistem.
- Sistem mencoba membaca data absensi dari gambar menggunakan OCR.
- Karena OCR tidak selalu akurat, hasil wajib ditampilkan dalam halaman review agar bisa dikoreksi sebelum disimpan.

## Tech Stack Target

- Frontend: React + Tailwind.
- Backend: backend aktif `CKB2026` atau service terpisah sesuai kebutuhan operasional.
- Database: MySQL.
- OCR awal: Tesseract OCR atau service OCR eksternal yang mudah dikonfigurasi.
- Storage: filesystem/storage service yang sesuai dengan runtime implementasi.

## Fitur MVP

1. Halaman upload foto kartu Amano.
2. Preview gambar sebelum upload.
3. Simpan file foto asli.
4. Proses OCR gambar.
5. Simpan raw OCR text.
6. Tampilkan hasil OCR ke user/admin.
7. Form koreksi manual hasil OCR.
8. Simpan data absensi setelah user klik Konfirmasi.
9. Status upload: `uploaded`, `processed`, `pending_review`, `verified`, `rejected`, `failed_ocr`.
10. Laporan absensi hasil OCR.

## Frontend Pages

```text
/admin/absensi-amano
/admin/absensi-amano/upload
/admin/absensi-amano/{id}/review
/admin/absensi-amano/report
```

## Backend API

```text
POST /api/attendance-amano/upload
POST /api/attendance-amano/{id}/process-ocr
GET /api/attendance-amano/{id}
PUT /api/attendance-amano/{id}/review
POST /api/attendance-amano/{id}/verify
GET /api/attendance-amano/report
```

## Database Tables

```text
attendance_uploads
attendance_records
attendance_ocr_lines
attendance_review_logs
```

## Rancangan Tabel Awal

### attendance_uploads

- `id`
- `uploaded_by`
- `original_filename`
- `storage_path`
- `mime_type`
- `file_size`
- `status`
- `raw_ocr_text`
- `ocr_engine`
- `ocr_confidence`
- `processed_at`
- `verified_at`
- `rejected_at`
- `notes`
- `created_at`
- `updated_at`

### attendance_ocr_lines

- `id`
- `attendance_upload_id`
- `line_no`
- `raw_text`
- `parsed_date`
- `parsed_clock_in`
- `parsed_clock_out`
- `confidence`
- `created_at`

### attendance_records

- `id`
- `attendance_upload_id`
- `worker_id`
- `attendance_date`
- `clock_in`
- `clock_out`
- `source`
- `status`
- `created_at`
- `updated_at`

### attendance_review_logs

- `id`
- `attendance_upload_id`
- `reviewed_by`
- `action`
- `before_payload`
- `after_payload`
- `notes`
- `created_at`

## Business Rules

- Foto asli wajib disimpan.
- Raw OCR text wajib disimpan.
- Hasil OCR tidak langsung dianggap final.
- User/admin wajib review dan konfirmasi.
- Jika hasil OCR salah, user/admin dapat koreksi manual.
- Jika foto tidak terbaca, status menjadi `failed_ocr`.
- Tidak boleh hard delete data absensi yang sudah `verified`.
- Setiap perubahan hasil review masuk audit log.

## UI Requirements

- Upload card modern.
- Drag and drop image.
- Image preview.
- OCR result preview.
- Editable table untuk tanggal dan jam.
- Badge status OCR.
- Tombol Proses OCR, Simpan Draft, Verifikasi, Tolak.

## Catatan Implementasi

- OCR engine sebaiknya dikonfigurasi melalui `.env` atau config runtime, misalnya `OCR_DRIVER=tesseract` atau `OCR_DRIVER=external`.
- Tesseract cocok untuk percobaan lokal, tetapi kualitas foto Amano harus diuji dari sampel nyata.
- Service OCR eksternal dapat dipakai bila hasil Tesseract kurang stabil.
- Upload harus masuk storage yang terkontrol dan path publik/privat ditentukan sebelum produksi.
- Review OCR harus menjadi workflow wajib sebelum membuat `attendance_records` final.
