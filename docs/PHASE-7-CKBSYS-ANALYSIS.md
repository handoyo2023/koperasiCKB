# Fase 7: Analisis Awal CKBSYS untuk Outsource

## Status

Analisis awal selesai untuk menentukan kandidat modul, tabel, field lama, dan aturan lembur yang relevan dengan driver/OB outsource. Database `ckbpayroll` juga sudah dicek ulang untuk tabel dan stored procedure.

Update implementasi CKB2026:

- Master tenaga, jenis layanan, penempatan, absensi dasar, dan aturan lembur sudah aktif.
- Import absensi dari `ckbpayroll.attendances` sudah tersedia.
- Import upload absensi ala `attendances_upload` sudah tersedia melalui endpoint JSON rows dan UI XLSX/CSV/TSV di halaman Absensi Outsource.
- Review absensi sudah mendukung approve dan reject/perlu koreksi bulk.
- Generate lembur otomatis dari absensi approved sudah tersedia, termasuk summary lembur per periode.
- Master komponen payroll dasar, generate payroll, detail/slip payroll, dan generate billing/tagihan jasa sudah tersedia.
- Master komponen payroll (`pay_components`) sudah punya list/add/edit/nonaktif/import XLSX/CSV/export di API, dan UI tambah/import/export di halaman Payroll.
- Komponen gaji per tenaga (`employee_salaries`) sudah tersedia sebagai `outsource_employee_salaries`, otomatis seed dari `salary_base`, dapat ditambah/dihapus/import XLSX/CSV/export dari UI, dan ikut dihitung saat generate payroll.
- Setting BPJS/PPh21 MVP sudah tersedia sebagai `outsource_payroll_tax_settings`, dipakai saat generate payroll, masuk detail slip, dan tersimpan di `outsource_tax_pph21_logs`.
- Export CSV sudah tersedia untuk absensi, detail lembur, summary lembur, rekap payroll, slip gaji, dan tagihan jasa.
- Export CSV log PPh21 sudah tersedia per periode.
- Approval/status operasional sudah tersedia untuk lembur (`generated`, `approved`, `rejected`), payroll (`draft`, `approved`, `paid`, `void`), dan tagihan (`draft`, `sent`, `paid`, `void`).
- Approval workflow bertingkat outsource sudah tersedia untuk lembur, payroll, dan tagihan melalui `outsource_approval_requests` dan `outsource_approval_steps` dengan tahap Atasan, Pengurus, Comben, dan Final Pengurus.
- Print HTML sudah tersedia untuk laporan lembur, rekap payroll, slip gaji, dan tagihan jasa; halaman dapat dibuka dari UI lalu dicetak browser.

Sisa gap menuju 100% setara CKBSYS:

- Rekonsiliasi import XLSX terhadap template generator lama untuk semua variasi kolom historis; import XLSX/CSV utama absensi, pay components, dan employee salaries sudah tersedia.
- OCR Amano produksi lengkap: upload gambar, proses OCR, review hasil baca, verifikasi final.
- Rekonsiliasi approval workflow bertingkat terhadap matrix role generator lama; workflow formal dasar sudah tersedia untuk lembur, payroll, dan tagihan.
- Validasi rumus BPJS/PPh21 detail sesuai kebijakan aktual; setting dan log pajak MVP sudah tersedia.
- Edit massal grid untuk `pay_components` dan `employee_salaries` seperti halaman generator lama; import XLSX/CSV sudah tersedia.
- PDF native seperti generator lama; print HTML browser sudah tersedia untuk laporan utama.
- Rekonsiliasi hasil generate baru dengan data stored procedure lama untuk seluruh periode historis.

## Kandidat Modul Lama

Folder utama:

```text
CKBSYS/CKBSYS/output
```

Halaman lama yang relevan:

- `employees_*`: master tenaga/karyawan.
- `employee_salaries_*`: data gaji dasar tenaga.
- `attendances_*`: absensi.
- `attendances_upload_*`: upload absensi.
- `overtimes_*`: lembur.
- `overtime_rules_*`: aturan lembur.
- `payrolls_*`: payroll bulanan.
- `payroll_details_*`: detail komponen payroll.
- `pay_components_*`: komponen pendapatan/potongan.
- `v_slip_gaji_*`: slip gaji.
- `v_rekap_payroll_*`: rekap payroll.
- `v_report_overtimes_*`, `vw_report_lembur_*`: laporan lembur.
- `vw_laporan_bulanan_*`: laporan bulanan.

## Kandidat Field Lama

### employees

- `id`
- `nik`
- `name`
- `position`
- `division`
- `npwp`
- `bpjs_kes`
- `bpjs_tk`
- `tax_method`
- `marital_status`
- `children`
- `salary_base`
- `status`
- `join_date`
- `end_contract`
- `created_at`
- `updated_at`

Hasil cek `ckbpayroll.employees`:

- Total data: 36 karyawan/tenaga.
- Komposisi posisi:
  - `OS`: 16
  - `DRIVER`: 14
  - `Staff`: 3
  - `DRIVER2`: 1
  - `Manager`: 1
  - `Supervisor`: 1
- Data ini menjadi basis seed `CKB2026.outsource_workers`.
- `nik` lama dipakai sebagai `worker_no` dan `nik` di CKB2026 agar cocok dengan referensi absensi upload.
- `id` lama disimpan sebagai `source_employee_id`.
- Field payroll personal seperti `npwp`, `bpjs_kes`, `bpjs_tk`, `tax_method`, `marital_status`, dan `children` ikut disimpan agar tidak hilang saat payroll/tagihan dilanjutkan.
- `status` lama bertipe `tinyint`; nilai `1` dipetakan ke `aktif`, selain itu ke `nonaktif`.
- Posisi `DRIVER` dan `DRIVER2` dipetakan ke jenis layanan Driver.
- Posisi `OS` dipetakan ke jenis layanan Office Boy.
- Posisi lain dipetakan ke jenis layanan Staff.

### attendances

- `id`
- `employee_id`
- `attendance_date`
- `clock_in`
- `clock_out`
- `aprroved`
- `approved_by`
- `createdate`

Catatan: field lama memakai ejaan `aprroved`.

Hasil cek data absensi:

- `attendances`: 362 baris.
- `attendances_upload`: 1144 baris.
- `attendances.employee_id` mengarah ke `employees.id`.
- `attendances_upload.employee_id` berisi kode/nik seperti `80118`, sehingga perlu cocok dengan `outsource_workers.worker_no`.
- Import awal `attendances` ke `outsource_attendances` berhasil menyimpan 362 baris.
- 15 baris `attendances` tidak punya `employee_id`; baris ini dipetakan ke placeholder `UNMAPPED-ATTENDANCE` agar tidak hilang dan wajib direview.
- Beberapa tanggal lama bernilai `0000-00-00`; di CKB2026 dinormalisasi menjadi kosong/null untuk tahap review.

### overtimes

- `id`
- `employee_id`
- `date`
- `start_hour`
- `start_time`
- `end_time`
- `duration`
- `durationtext`
- `first`
- `next`
- `extra`
- `rate`
- `total`
- `total_lembur`
- `approved_by`
- `overtime_code`
- `hour_rate`
- `first_hour_amount`
- `next_hours_amount`
- `extra_hours_amount`
- `transport`
- `rule`
- `holiday`
- `hari`
- `raw_times`
- `dailytotaltime`

### overtime_rules

- `id`
- `position`
- `start_hour`
- `end_hour`
- `delay_start_hour`
- `first_hours_limit`
- `first_multiplier`
- `next_hours_limit`
- `next_multiplier`
- `extra_flat_rate`
- `max_daily_hours`
- `max_weekly_hours`
- `Holiday_multiplier`
- `transport`
- `min_hour_transport`
- `min_hour_transport_holiday`

Data rule yang ditemukan di `ckbpayroll.overtime_rules`:

| Source ID | Posisi | Window | Limit awal | Multiplier awal | Limit lanjut | Multiplier lanjut | Flat ekstra | Maks harian | Maks mingguan | Multiplier libur | Transport | Min transport | Min transport libur |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | DRIVER | 07:00-08:00 | 1 | 1.50 | 3 | 2.00 | 10000 | 4 | 18 | 2 | 0 | - | 0 |
| 2 | DRIVER | 17:00-23:59 | 1 | 1.50 | 3 | 2.00 | 10000 | 4 | 18 | 2 | 10000 | 3 | 4 |
| 3 | STAFF | 17:30-23:59 | 1 | 1.50 | 3 | 2.00 | 10000 | 4 | 18 | 2 | 15000 | 3 | 4 |
| 4 | DRIVER2 | 17:00-23:59 | 1 | 1.50 | 2 | 2.00 | 10000 | 4 | 18 | 2 | 10000 | 3 | 4 |
| 5 | DRIVER2 | 07:00-08:00 | 1 | 1.50 | 2 | 2.00 | 10000 | 4 | 18 | 2 | 0 | - | 0 |

### Stored procedure lembur

Stored procedure yang ditemukan:

- `generate_overtime`
- `generate_overtime_for_month`
- `generate_payroll_for_july_2025`
- `insert_attendance_from_upload`
- `sp_generate_overtime`
- `sp_generate_overtime_20250708_035226`
- `sp_generate_overtime_baru`
- `sp_generate_overtime_baru2`
- `sp_generate_overtime_baru3`
- `sp_generate_overtime_new`
- `sp_generate_overtime_summary`

Logika penting yang perlu dipertahankan saat kalkulasi lembur CKB2026 dibuat:

- Generate lembur menerima periode bulan dan tahun.
- Data `overtimes` periode yang sama dihapus dulu sebelum generate ulang.
- Sumber tanggal kerja berasal dari `attendances`.
- Hari libur dideteksi dari weekend atau tabel `holidays`.
- Rule dipilih dari kecocokan `employees.position` dengan `overtime_rules.position` dan window jam.
- Clock out lintas tengah malam digeser ke tanggal berikutnya.
- Durasi dibulatkan ke 0,5 jam jika sisa menit minimal 30.
- Tarif per jam memakai `salary_base / 173`.
- Nilai lembur mengikuti `first_hours_limit`, `first_multiplier`, `next_hours_limit`, `next_multiplier`, `extra_flat_rate`, `max_daily_hours`, dan `max_weekly_hours`.
- Transport dihitung dari `transport`, `min_hour_transport`, dan `min_hour_transport_holiday`.
- `sp_generate_overtime_summary` menghapus summary lama lalu agregasi ulang dari `overtimes` ke `overtime_summaries`.

### payrolls

- `id`
- `employee_id`
- `period_month`
- `period_year`
- `salary_date`
- `gross_income`
- `pph21`
- `net_salary`
- `bpjs_kes`
- `bpjs_tk`
- `status`
- `created_at`
- `updated_at`

### payroll_details

- `id`
- `payroll_id`
- `pay_component_id`
- `amount`

### pay_components

- `id`
- `name`
- `code`
- `type`
- `is_taxable`
- `is_bpjs`
- `active`

## Rekomendasi Skema CKB2026

Skema awal yang disarankan:

- `outsource_workers`
- `outsource_service_types`
- `outsource_assignments`
- `outsource_attendances`
- `attendance_uploads`
- `attendance_records`
- `attendance_ocr_lines`
- `attendance_review_logs`
- `outsource_overtimes`
- `outsource_overtime_rules`
- `outsource_pay_components`
- `outsource_payrolls`
- `outsource_payroll_details`
- `outsource_billing`
- `outsource_billing_details`

## Mapping Awal

- `employees` -> `outsource_workers`
- `attendances` dan `attendances_upload` -> `outsource_attendances`
- Foto kartu Amano -> `attendance_uploads`
- Raw OCR dan baris hasil baca -> `attendance_ocr_lines`
- Hasil review final -> `attendance_records`
- Log koreksi review -> `attendance_review_logs`
- `overtimes` -> `outsource_overtimes`
- `overtime_rules` -> `outsource_overtime_rules`
- `pay_components` -> `outsource_pay_components`
- `payrolls` -> `outsource_payrolls`
- `payroll_details` -> `outsource_payroll_details`
- `v_slip_gaji` -> output/report slip payroll
- `v_rekap_payroll` -> dashboard/laporan payroll
- `vw_report_lembur` dan `v_report_overtimes` -> laporan lembur

## Catatan Desain Domain

- Nama `employee` di sistem lama sebaiknya tidak dipakai langsung di CKB2026 untuk domain ini; gunakan `worker` atau `tenaga` agar tidak rancu dengan anggota koperasi.
- Driver dan OB menjadi `service_type`, bukan tabel terpisah, agar assignment dan payroll tetap satu alur.
- Payroll outsource dipisahkan dari simpan pinjam koperasi.
- Billing/tagihan jasa perlu diputuskan apakah mengikuti payroll pekerja atau menjadi dokumen terpisah untuk perusahaan/klien.
- Absensi Amano Photo OCR menjadi jalur input absensi khusus yang tetap masuk proses review sebelum dianggap final.
