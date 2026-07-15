-- Bersihkan data tenaga demo/test dan promosikan 77 ID absensi Juni 2025 ke master.
-- Nama tidak tersedia pada workbook absensi, sehingga diberi label review yang eksplisit.

START TRANSACTION;

CREATE TEMPORARY TABLE cleanup_worker_ids (id INT PRIMARY KEY);
INSERT INTO cleanup_worker_ids (id)
SELECT id
FROM outsource_workers
WHERE worker_no IN ('OS-DRV-0001', 'OS-OB-0001')
   OR worker_no LIKE 'E2E-F7-%'
   OR worker_no LIKE 'E2E-WEEK-%'
   OR worker_no LIKE 'STG-%';

CREATE TEMPORARY TABLE cleanup_payroll_ids (id INT PRIMARY KEY);
INSERT INTO cleanup_payroll_ids (id)
SELECT id FROM outsource_payrolls WHERE worker_id IN (SELECT id FROM cleanup_worker_ids);

CREATE TEMPORARY TABLE cleanup_overtime_ids (id INT PRIMARY KEY);
INSERT INTO cleanup_overtime_ids (id)
SELECT id FROM outsource_overtimes WHERE worker_id IN (SELECT id FROM cleanup_worker_ids);

CREATE TEMPORARY TABLE cleanup_billing_ids (id INT PRIMARY KEY);
INSERT INTO cleanup_billing_ids (id)
SELECT DISTINCT billing_id
FROM outsource_billing_details
WHERE worker_id IN (SELECT id FROM cleanup_worker_ids)
   OR payroll_id IN (SELECT id FROM cleanup_payroll_ids);

DELETE s
FROM outsource_approval_steps s
JOIN outsource_approval_requests r ON r.id = s.approval_request_id
WHERE (r.document_type = 'overtime' AND r.document_id IN (SELECT id FROM cleanup_overtime_ids))
   OR (r.document_type = 'payroll' AND r.document_id IN (SELECT id FROM cleanup_payroll_ids))
   OR (r.document_type = 'billing' AND r.document_id IN (SELECT id FROM cleanup_billing_ids));

DELETE FROM outsource_approval_requests
WHERE (document_type = 'overtime' AND document_id IN (SELECT id FROM cleanup_overtime_ids))
   OR (document_type = 'payroll' AND document_id IN (SELECT id FROM cleanup_payroll_ids))
   OR (document_type = 'billing' AND document_id IN (SELECT id FROM cleanup_billing_ids));

DELETE FROM outsource_billing_details
WHERE billing_id IN (SELECT id FROM cleanup_billing_ids)
   OR worker_id IN (SELECT id FROM cleanup_worker_ids);
DELETE FROM outsource_billings WHERE id IN (SELECT id FROM cleanup_billing_ids);
DELETE FROM outsource_payroll_details WHERE payroll_id IN (SELECT id FROM cleanup_payroll_ids);
DELETE FROM outsource_tax_pph21_logs WHERE worker_id IN (SELECT id FROM cleanup_worker_ids);
DELETE FROM outsource_payrolls WHERE id IN (SELECT id FROM cleanup_payroll_ids);
DELETE FROM outsource_overtime_summaries WHERE worker_id IN (SELECT id FROM cleanup_worker_ids);
DELETE FROM outsource_overtimes WHERE worker_id IN (SELECT id FROM cleanup_worker_ids);
DELETE FROM outsource_attendance_corrections WHERE worker_id IN (SELECT id FROM cleanup_worker_ids);

-- Batch test memiliki nama yang dibuat oleh test otomatis; batch baseline Juni tetap dipertahankan.
DELETE FROM outsource_attendance_import_batches
WHERE file_name LIKE 'absensi-%'
   OR file_name LIKE 'weekly-limit-%';
DELETE FROM outsource_holidays WHERE source = 'e2e';

DELETE FROM outsource_workers WHERE id IN (SELECT id FROM cleanup_worker_ids);

INSERT INTO outsource_workers
    (worker_no, nik, name, service_type_id, position, division, status, notes)
SELECT DISTINCT
    r.raw_worker_no,
    r.raw_worker_no,
    CONCAT('Perlu Mapping Nama - ', r.raw_worker_no),
    st.id,
    'Belum dipetakan',
    'Outsource CKB DM',
    'aktif',
    'Master minimal dari Rekap Absen Outsource Juni 2025; nama dan jabatan menunggu mapping terverifikasi.'
FROM outsource_attendance_raw_punches r
JOIN outsource_attendance_import_batches b ON b.id = r.batch_id
JOIN outsource_service_types st ON st.code = 'STAFF'
WHERE b.period_month = '2025-06'
  AND b.file_name = 'Rekap Absen Outsource - JUNI 2025.xlsx'
  AND r.raw_worker_no REGEXP '^8[0-9]{4}$'
ON DUPLICATE KEY UPDATE
    nik = VALUES(nik),
    status = 'aktif',
    updated_at = NOW();

UPDATE outsource_attendance_raw_punches r
JOIN outsource_attendance_import_batches b ON b.id = r.batch_id
JOIN outsource_workers w ON w.worker_no = r.raw_worker_no
SET r.worker_id = w.id,
    r.mapping_status = 'mapped'
WHERE b.period_month = '2025-06'
  AND b.file_name = 'Rekap Absen Outsource - JUNI 2025.xlsx';

UPDATE outsource_attendance_import_batches b
SET b.mapped_rows = (
        SELECT COUNT(*) FROM outsource_attendance_raw_punches r
        WHERE r.batch_id = b.id AND r.mapping_status = 'mapped'
    ),
    b.unmapped_rows = (
        SELECT COUNT(*) FROM outsource_attendance_raw_punches r
        WHERE r.batch_id = b.id AND r.mapping_status = 'unmapped'
    ),
    b.updated_at = NOW()
WHERE b.period_month = '2025-06'
  AND b.file_name = 'Rekap Absen Outsource - JUNI 2025.xlsx';

DROP TEMPORARY TABLE cleanup_billing_ids;
DROP TEMPORARY TABLE cleanup_overtime_ids;
DROP TEMPORARY TABLE cleanup_payroll_ids;
DROP TEMPORARY TABLE cleanup_worker_ids;

COMMIT;
