CREATE DATABASE IF NOT EXISTS ckbweb CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE ckbweb;

ALTER TABLE loan_applications
  ADD COLUMN IF NOT EXISTS requested_amount DECIMAL(14,2) NOT NULL DEFAULT 0 AFTER loan_type_name,
  ADD COLUMN IF NOT EXISTS requested_tenor_months INT NOT NULL DEFAULT 12 AFTER requested_amount;

START TRANSACTION;

SET @created_by := COALESCE((SELECT id FROM users WHERE role IN ('admin', 'super_admin') ORDER BY id LIMIT 1), 1);
SET @member_id := (SELECT id FROM members WHERE member_no = '001981' LIMIT 1);
SET @member_name := (SELECT name FROM members WHERE id = @member_id LIMIT 1);
SET @member_email := (SELECT email FROM members WHERE id = @member_id LIMIT 1);

INSERT INTO loan_types
  (name, code, max_amount, default_tenor_months, max_tenor_months, margin_percent, limit_rule, salary_multiplier, next_month_deduction, status)
VALUES
  ('Pinjaman Motor', 'MOTOR', 30000000, 24, 24, 0, 'FIXED', 0, 0, 'ACTIVE')
ON DUPLICATE KEY UPDATE name = VALUES(name), max_amount = VALUES(max_amount), default_tenor_months = VALUES(default_tenor_months),
  max_tenor_months = VALUES(max_tenor_months), status = VALUES(status), updated_at = NOW();

DROP TEMPORARY TABLE IF EXISTS tmp_raka_receipt_loans;
CREATE TEMPORARY TABLE tmp_raka_receipt_loans (
  code VARCHAR(20) NOT NULL,
  loan_type_code VARCHAR(40) NOT NULL,
  loan_type_name VARCHAR(120) NOT NULL,
  application_no VARCHAR(60) NOT NULL,
  loan_no VARCHAR(60) NOT NULL,
  disbursement_date DATE NOT NULL,
  first_deduction_date DATE NOT NULL,
  known_installment INT NOT NULL,
  known_principal DECIMAL(14,2) NOT NULL,
  monthly_delta DECIMAL(14,2) NOT NULL,
  monthly_total DECIMAL(14,2) NOT NULL,
  purpose VARCHAR(255) NOT NULL
);

INSERT INTO tmp_raka_receipt_loans
  (code, loan_type_code, loan_type_name, application_no, loan_no, disbursement_date, first_deduction_date,
   known_installment, known_principal, monthly_delta, monthly_total, purpose)
VALUES
  ('ANGGOTA', 'BIASA', 'Pinjaman Biasa', 'PJM-ANGGOTA-202510-001981', 'LN-ANGGOTA-202510-001981', '2025-09-26', '2025-10-25', 7, 1556881.71, 15568.82, 1862260.00, 'Pinjaman anggota reguler contoh slip bulanan.'),
  ('PENDIDIKAN', 'PENDIDIKAN', 'Dana Pendidikan', 'PJM-PENDIDIKAN-202510-001981', 'LN-PENDIDIKAN-202510-001981', '2025-09-26', '2025-10-25', 7, 720629.83, 4203.68, 800167.00, 'Pinjaman pendidikan contoh slip bulanan.'),
  ('MOTOR', 'MOTOR', 'Pinjaman Motor', 'PJM-MOTOR-202509-001981', 'LN-MOTOR-202509-001981', '2025-08-26', '2025-09-25', 8, 889292.46, 8892.92, 1053193.00, 'Pinjaman motor contoh slip bulanan.');

DROP TEMPORARY TABLE IF EXISTS tmp_seq_24;
CREATE TEMPORARY TABLE tmp_seq_24 (n INT NOT NULL PRIMARY KEY);
INSERT INTO tmp_seq_24 (n)
VALUES (1),(2),(3),(4),(5),(6),(7),(8),(9),(10),(11),(12),(13),(14),(15),(16),(17),(18),(19),(20),(21),(22),(23),(24);

DELETE lp
FROM loan_payments lp
JOIN loan_schedules ls ON ls.id = lp.loan_schedule_id
JOIN loans l ON l.id = ls.loan_id
JOIN loan_applications la ON la.id = l.loan_application_id
WHERE la.source_type = 'demo_monthly_receipt_raka';

DELETE ls
FROM loan_schedules ls
JOIN loans l ON l.id = ls.loan_id
JOIN loan_applications la ON la.id = l.loan_application_id
WHERE la.source_type = 'demo_monthly_receipt_raka';

DELETE l
FROM loans l
JOIN loan_applications la ON la.id = l.loan_application_id
WHERE la.source_type = 'demo_monthly_receipt_raka';

DELETE las
FROM loan_approval_steps las
JOIN loan_applications la ON la.id = las.loan_application_id
WHERE la.source_type = 'demo_monthly_receipt_raka';

DELETE FROM loan_applications
WHERE source_type = 'demo_monthly_receipt_raka';

INSERT INTO loan_applications
  (application_no, member_id, member_name, member_email, loan_type_id, loan_type_name,
   requested_amount, requested_tenor_months, amount, tenor_months, margin_percent, monthly_installment,
   purpose, take_home_pay, existing_deduction, payroll_capacity, payroll_ratio, source_type, source_id,
   first_deduction_date, approval_mode, current_stage, status, document_received, notes,
   created_by, decided_by, decided_at, created_at)
SELECT
  t.application_no,
  @member_id,
  @member_name,
  @member_email,
  lt.id,
  lt.name,
  ROUND(SUM(GREATEST(0, t.known_principal + ((s.n - t.known_installment) * t.monthly_delta))), 2),
  24,
  ROUND(SUM(GREATEST(0, t.known_principal + ((s.n - t.known_installment) * t.monthly_delta))), 2),
  24,
  0,
  t.monthly_total,
  t.purpose,
  9000000,
  0,
  3150000,
  20.69,
  'demo_monthly_receipt_raka',
  NULL,
  t.first_deduction_date,
  'DOCUMENT',
  'done',
  'Dicairkan',
  1,
  'Contoh pinjaman berjalan untuk bukti kas masuk bulanan Raka Handaya.',
  @created_by,
  @created_by,
  CONCAT(t.disbursement_date, ' 10:00:00'),
  CONCAT(t.disbursement_date, ' 09:00:00')
FROM tmp_raka_receipt_loans t
JOIN loan_types lt ON lt.code = t.loan_type_code
JOIN tmp_seq_24 s
WHERE @member_id IS NOT NULL
GROUP BY t.code, t.application_no, t.loan_type_code, t.loan_type_name, t.monthly_total, t.purpose, t.disbursement_date, t.first_deduction_date, lt.id, lt.name;

INSERT INTO loan_approval_steps
  (loan_application_id, stage, stage_label, status, approver_user_id, notes, acted_at)
SELECT la.id, steps.stage, steps.stage_label, steps.status, @created_by, steps.notes, la.decided_at
FROM loan_applications la
JOIN (
  SELECT 'atasan' stage, 'Atasan Langsung' stage_label, 'SKIPPED' status, 'Dipenuhi lewat dokumen fisik/manual.' notes UNION ALL
  SELECT 'pengurus', 'Pengurus Koperasi', 'SKIPPED', 'Dipenuhi lewat dokumen fisik/manual.' UNION ALL
  SELECT 'comben', 'Comben / Penggajian', 'SKIPPED', 'Dipenuhi lewat dokumen fisik/manual.' UNION ALL
  SELECT 'final_pengurus', 'Final Pengurus', 'APPROVED', 'Disetujui untuk contoh bukti kas masuk bulanan.'
) steps
WHERE la.source_type = 'demo_monthly_receipt_raka';

INSERT INTO loans
  (loan_application_id, loan_no, member_id, member_name, member_email, loan_type_id, loan_type_name,
   principal_amount, margin_percent, margin_amount, total_payable, tenor_months, monthly_installment,
   disbursement_date, first_deduction_date, status, notes, created_by, created_at)
SELECT
  la.id,
  t.loan_no,
  @member_id,
  @member_name,
  @member_email,
  lt.id,
  lt.name,
  ROUND(SUM(GREATEST(0, t.known_principal + ((s.n - t.known_installment) * t.monthly_delta))), 2),
  0,
  ROUND(SUM(t.monthly_total - GREATEST(0, t.known_principal + ((s.n - t.known_installment) * t.monthly_delta))), 2),
  ROUND(t.monthly_total * 24, 2),
  24,
  t.monthly_total,
  t.disbursement_date,
  t.first_deduction_date,
  'Berjalan',
  'Seed pinjaman untuk tampilan bukti kas masuk bulanan Raka Handaya.',
  @created_by,
  CONCAT(t.disbursement_date, ' 10:30:00')
FROM tmp_raka_receipt_loans t
JOIN loan_types lt ON lt.code = t.loan_type_code
JOIN loan_applications la ON la.application_no = t.application_no
JOIN tmp_seq_24 s
WHERE la.source_type = 'demo_monthly_receipt_raka'
GROUP BY t.code, t.loan_no, t.monthly_total, t.disbursement_date, t.first_deduction_date, lt.id, lt.name, la.id;

INSERT INTO loan_schedules
  (loan_id, installment_no, due_date, principal_amount, margin_amount, installment_amount, paid_amount, paid_at, status)
SELECT
  l.id,
  s.n,
  DATE_ADD(t.first_deduction_date, INTERVAL (s.n - 1) MONTH),
  ROUND(GREATEST(0, t.known_principal + ((s.n - t.known_installment) * t.monthly_delta)), 2),
  ROUND(t.monthly_total - GREATEST(0, t.known_principal + ((s.n - t.known_installment) * t.monthly_delta)), 2),
  t.monthly_total,
  CASE
    WHEN t.code IN ('ANGGOTA','PENDIDIKAN') AND s.n <= 8 THEN t.monthly_total
    WHEN t.code = 'MOTOR' AND s.n <= 9 THEN t.monthly_total
    ELSE 0
  END,
  CASE
    WHEN t.code IN ('ANGGOTA','PENDIDIKAN') AND s.n = 7 THEN '2026-04-24'
    WHEN t.code IN ('ANGGOTA','PENDIDIKAN') AND s.n = 8 THEN '2026-05-23'
    WHEN t.code = 'MOTOR' AND s.n = 8 THEN '2026-04-24'
    WHEN t.code = 'MOTOR' AND s.n = 9 THEN '2026-05-23'
    WHEN t.code IN ('ANGGOTA','PENDIDIKAN') AND s.n < 7 THEN DATE_ADD(t.first_deduction_date, INTERVAL (s.n - 1) MONTH)
    WHEN t.code = 'MOTOR' AND s.n < 8 THEN DATE_ADD(t.first_deduction_date, INTERVAL (s.n - 1) MONTH)
    ELSE NULL
  END,
  CASE
    WHEN t.code IN ('ANGGOTA','PENDIDIKAN') AND s.n <= 8 THEN 'Lunas'
    WHEN t.code = 'MOTOR' AND s.n <= 9 THEN 'Lunas'
    ELSE 'Belum Bayar'
  END
FROM tmp_raka_receipt_loans t
JOIN loans l ON l.loan_no = t.loan_no
JOIN tmp_seq_24 s;

INSERT INTO loan_payments
  (loan_id, loan_schedule_id, payment_date, amount, reference_no, notes, created_by, created_at)
SELECT
  l.id,
  ls.id,
  CASE
    WHEN t.code IN ('ANGGOTA','PENDIDIKAN') AND ls.installment_no = 7 THEN '2026-04-24'
    WHEN t.code IN ('ANGGOTA','PENDIDIKAN') AND ls.installment_no = 8 THEN '2026-05-23'
    WHEN t.code = 'MOTOR' AND ls.installment_no = 8 THEN '2026-04-24'
    WHEN t.code = 'MOTOR' AND ls.installment_no = 9 THEN '2026-05-23'
  END,
  ls.installment_amount,
  CASE
    WHEN (t.code IN ('ANGGOTA','PENDIDIKAN') AND ls.installment_no = 7) OR (t.code = 'MOTOR' AND ls.installment_no = 8) THEN '65425'
    ELSE '66094'
  END,
  CONCAT('Pembayaran ', t.loan_type_name, ' Raka Handaya untuk bukti kas masuk bulanan.'),
  @created_by,
  CONCAT(CASE
    WHEN (t.code IN ('ANGGOTA','PENDIDIKAN') AND ls.installment_no = 7) OR (t.code = 'MOTOR' AND ls.installment_no = 8) THEN '2026-04-24'
    ELSE '2026-05-23'
  END, ' 12:00:00')
FROM tmp_raka_receipt_loans t
JOIN loans l ON l.loan_no = t.loan_no
JOIN loan_schedules ls ON ls.loan_id = l.id
WHERE (t.code IN ('ANGGOTA','PENDIDIKAN') AND ls.installment_no IN (7, 8))
   OR (t.code = 'MOTOR' AND ls.installment_no IN (8, 9));

COMMIT;

SELECT
  lp.reference_no,
  lp.payment_date,
  l.member_name,
  COUNT(*) AS payment_rows,
  SUM(lp.amount) AS total_amount
FROM loan_payments lp
JOIN loans l ON l.id = lp.loan_id
JOIN loan_applications la ON la.id = l.loan_application_id
WHERE la.source_type = 'demo_monthly_receipt_raka'
GROUP BY lp.reference_no, lp.payment_date, l.member_name
ORDER BY lp.payment_date;
