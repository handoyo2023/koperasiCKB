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
  ('Dana Siaga', 'DSIAGA', 2000000, 1, 1, 1.50, 'FIXED', 0, 1, 'ACTIVE')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  max_amount = VALUES(max_amount),
  default_tenor_months = VALUES(default_tenor_months),
  max_tenor_months = VALUES(max_tenor_months),
  margin_percent = VALUES(margin_percent),
  limit_rule = VALUES(limit_rule),
  salary_multiplier = VALUES(salary_multiplier),
  next_month_deduction = VALUES(next_month_deduction),
  status = VALUES(status),
  updated_at = NOW();

SET @loan_type_id := (SELECT id FROM loan_types WHERE code = 'DSIAGA' LIMIT 1);
SET @loan_type_name := (SELECT name FROM loan_types WHERE id = @loan_type_id LIMIT 1);

DROP TEMPORARY TABLE IF EXISTS tmp_raka_dana_siaga;
CREATE TEMPORARY TABLE tmp_raka_dana_siaga (
  period_month CHAR(7) NOT NULL,
  application_no VARCHAR(60) NOT NULL,
  loan_no VARCHAR(60) NOT NULL,
  application_date DATE NOT NULL,
  disbursement_date DATE NOT NULL,
  deduction_date DATE NOT NULL,
  payment_date DATE NULL,
  reference_no VARCHAR(120) NOT NULL,
  status VARCHAR(20) NOT NULL
);

INSERT INTO tmp_raka_dana_siaga
  (period_month, application_no, loan_no, application_date, disbursement_date, deduction_date, payment_date, reference_no, status)
VALUES
  ('2025-12', 'DS-202512-001981', 'LN-DS-202512-001981', '2025-12-01', '2025-12-01', '2026-01-25', '2026-01-25', 'BKM-DS-202512-001981', 'Lunas'),
  ('2026-01', 'DS-202601-001981', 'LN-DS-202601-001981', '2026-01-01', '2026-01-01', '2026-02-25', '2026-02-25', 'BKM-DS-202601-001981', 'Lunas'),
  ('2026-02', 'DS-202602-001981', 'LN-DS-202602-001981', '2026-02-01', '2026-02-01', '2026-03-25', '2026-03-25', 'BKM-DS-202602-001981', 'Lunas'),
  ('2026-03', 'DS-202603-001981', 'LN-DS-202603-001981', '2026-03-01', '2026-03-01', '2026-04-25', '2026-04-24', '65425', 'Lunas'),
  ('2026-04', 'DS-202604-001981', 'LN-DS-202604-001981', '2026-04-01', '2026-04-01', '2026-05-25', '2026-05-23', '66094', 'Lunas'),
  ('2026-05', 'DS-202605-001981', 'LN-DS-202605-001981', '2026-05-01', '2026-05-01', '2026-06-25', NULL, 'PAYROLL-20260625-DS-001981', 'Berjalan'),
  ('2026-06', 'DS-202606-001981', 'LN-DS-202606-001981', '2026-06-01', '2026-06-01', '2026-07-25', NULL, 'PAYROLL-20260725-DS-001981', 'Berjalan');

DELETE lp
FROM loan_payments lp
JOIN loan_schedules ls ON ls.id = lp.loan_schedule_id
JOIN loans l ON l.id = ls.loan_id
JOIN loan_applications la ON la.id = l.loan_application_id
WHERE la.source_type = 'demo_dana_siaga_monthly_raka';

DELETE ls
FROM loan_schedules ls
JOIN loans l ON l.id = ls.loan_id
JOIN loan_applications la ON la.id = l.loan_application_id
WHERE la.source_type = 'demo_dana_siaga_monthly_raka';

DELETE l
FROM loans l
JOIN loan_applications la ON la.id = l.loan_application_id
WHERE la.source_type = 'demo_dana_siaga_monthly_raka';

DELETE las
FROM loan_approval_steps las
JOIN loan_applications la ON la.id = las.loan_application_id
WHERE la.source_type = 'demo_dana_siaga_monthly_raka';

DELETE FROM loan_applications
WHERE source_type = 'demo_dana_siaga_monthly_raka';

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
  @loan_type_id,
  @loan_type_name,
  2000000,
  1,
  2000000,
  1,
  1.50,
  2030000,
  CONCAT('Dana Siaga periode ', t.period_month, ' untuk kebutuhan mendesak karyawan.'),
  9000000,
  0,
  3150000,
  22.56,
  'demo_dana_siaga_monthly_raka',
  NULL,
  t.deduction_date,
  'DOCUMENT',
  'done',
  'Dicairkan',
  1,
  CONCAT('Contoh pengajuan Dana Siaga: periode pengajuan 1-', DATE_FORMAT(LAST_DAY(t.application_date), '%d %M %Y'), ', potong gaji ', DATE_FORMAT(t.deduction_date, '%d/%m/%Y'), '.'),
  @created_by,
  @created_by,
  CONCAT(t.application_date, ' 10:00:00'),
  CONCAT(t.application_date, ' 09:00:00')
FROM tmp_raka_dana_siaga t
WHERE @member_id IS NOT NULL;

INSERT INTO loan_approval_steps
  (loan_application_id, stage, stage_label, status, approver_user_id, notes, acted_at)
SELECT la.id, steps.stage, steps.stage_label, steps.status, @created_by, steps.notes, la.decided_at
FROM loan_applications la
JOIN (
  SELECT 'atasan' stage, 'Atasan Langsung' stage_label, 'SKIPPED' status, 'Dipenuhi lewat dokumen fisik/manual.' notes UNION ALL
  SELECT 'pengurus', 'Pengurus Koperasi', 'SKIPPED', 'Dipenuhi lewat dokumen fisik/manual.' UNION ALL
  SELECT 'comben', 'Comben / Penggajian', 'SKIPPED', 'Dipenuhi lewat dokumen fisik/manual.' UNION ALL
  SELECT 'final_pengurus', 'Final Pengurus', 'APPROVED', 'Disetujui untuk contoh Dana Siaga bulanan.'
) steps
WHERE la.source_type = 'demo_dana_siaga_monthly_raka';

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
  @loan_type_id,
  @loan_type_name,
  2000000,
  1.50,
  30000,
  2030000,
  1,
  2030000,
  t.disbursement_date,
  t.deduction_date,
  t.status,
  CONCAT('Seed Dana Siaga Raka Handaya periode ', t.period_month, '. Potong gaji ', DATE_FORMAT(t.deduction_date, '%d/%m/%Y'), '.'),
  @created_by,
  CONCAT(t.disbursement_date, ' 10:30:00')
FROM tmp_raka_dana_siaga t
JOIN loan_applications la ON la.application_no = t.application_no
WHERE la.source_type = 'demo_dana_siaga_monthly_raka';

INSERT INTO loan_schedules
  (loan_id, installment_no, due_date, principal_amount, margin_amount, installment_amount, paid_amount, paid_at, status)
SELECT
  l.id,
  1,
  t.deduction_date,
  2000000,
  30000,
  2030000,
  CASE WHEN t.payment_date IS NULL THEN 0 ELSE 2030000 END,
  t.payment_date,
  CASE WHEN t.payment_date IS NULL THEN 'Belum Bayar' ELSE 'Lunas' END
FROM tmp_raka_dana_siaga t
JOIN loans l ON l.loan_no = t.loan_no;

INSERT INTO loan_payments
  (loan_id, loan_schedule_id, payment_date, amount, reference_no, notes, created_by, created_at)
SELECT
  l.id,
  ls.id,
  t.payment_date,
  2030000,
  t.reference_no,
  CONCAT('Potong gaji Dana Siaga periode ', t.period_month, ' untuk Raka Handaya.'),
  @created_by,
  CONCAT(t.payment_date, ' 12:00:00')
FROM tmp_raka_dana_siaga t
JOIN loans l ON l.loan_no = t.loan_no
JOIN loan_schedules ls ON ls.loan_id = l.id AND ls.installment_no = 1
WHERE t.payment_date IS NOT NULL;

COMMIT;

SELECT
  la.application_no,
  l.loan_no,
  l.member_name,
  l.status,
  l.principal_amount,
  l.total_payable,
  ls.due_date,
  ls.status AS schedule_status,
  COALESCE(lp.payment_date, '-') AS payment_date
FROM loan_applications la
JOIN loans l ON l.loan_application_id = la.id
JOIN loan_schedules ls ON ls.loan_id = l.id
LEFT JOIN loan_payments lp ON lp.loan_schedule_id = ls.id AND lp.reversed_at IS NULL
WHERE la.source_type = 'demo_dana_siaga_monthly_raka'
ORDER BY la.application_no;
