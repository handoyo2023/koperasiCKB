CREATE DATABASE IF NOT EXISTS ckbweb CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE ckbweb;

INSERT INTO members
  (member_no, employee_no, name, department, branch, position, join_date, membership_date, phone, email, address, employee_status, member_status, notes)
VALUES
  ('001981', '3237', 'Raka Handaya', 'Operasional', 'Kantor Pusat', 'Golongan 08', '2014-03-10', '2014-04-01', '081200001981', 'raka.handaya@demo.local', 'Jakarta Timur', 'aktif', 'aktif', 'Data contoh demo simpanan, bukan data pribadi.'),
  ('001982', '3238', 'Dimas Haryanto', 'Operasional', 'Kantor Pusat', 'Golongan 08', '2015-06-15', '2015-07-01', '081200001982', 'dimas.haryanto@demo.local', 'Bekasi', 'aktif', 'aktif', 'Data contoh demo simpanan, bukan data pribadi.'),
  ('001983', '3239', 'Fajar Pradana', 'Finance', 'Kantor Pusat', 'Golongan 07', '2016-01-20', '2016-02-01', '081200001983', 'fajar.pradana@demo.local', 'Depok', 'aktif', 'aktif', 'Data contoh demo simpanan, bukan data pribadi.'),
  ('001984', '3240', 'Bayu Kurniawan', 'General Affairs', 'Kantor Pusat', 'Golongan 08', '2017-09-04', '2017-10-01', '081200001984', 'bayu.kurniawan@demo.local', 'Tangerang', 'aktif', 'aktif', 'Data contoh demo simpanan, bukan data pribadi.'),
  ('001985', '3241', 'Arif Wicaksono', 'Human Capital', 'Cabang Jakarta', 'Golongan 07', '2018-11-12', '2018-12-01', '081200001985', 'arif.wicaksono@demo.local', 'Jakarta Selatan', 'aktif', 'aktif', 'Data contoh demo simpanan, bukan data pribadi.'),
  ('001986', '3242', 'Yoga Saputra', 'Operasional', 'Cabang Jakarta', 'Golongan 06', '2019-05-22', '2019-06-01', '081200001986', 'yoga.saputra@demo.local', 'Jakarta Utara', 'aktif', 'aktif', 'Data contoh demo simpanan, bukan data pribadi.'),
  ('001987', '3243', 'Rizky Maulana', 'Finance', 'Kantor Pusat', 'Golongan 06', '2020-02-17', '2020-03-01', '081200001987', 'rizky.maulana@demo.local', 'Bogor', 'aktif', 'aktif', 'Data contoh demo simpanan, bukan data pribadi.'),
  ('001988', '3244', 'Naufal Ramadhan', 'Operasional', 'Cabang Tangerang', 'Golongan 05', '2021-08-09', '2021-09-01', '081200001988', 'naufal.ramadhan@demo.local', 'Tangerang Selatan', 'aktif', 'aktif', 'Data contoh demo simpanan, bukan data pribadi.'),
  ('001989', '3245', 'Ilham Nugroho', 'General Affairs', 'Cabang Tangerang', 'Golongan 05', '2022-04-18', '2022-05-01', '081200001989', 'ilham.nugroho@demo.local', 'Ciledug', 'aktif', 'aktif', 'Data contoh demo simpanan, bukan data pribadi.'),
  ('001990', '3246', 'Aditya Mahendra', 'Human Capital', 'Kantor Pusat', 'Golongan 04', '2023-01-11', '2023-02-01', '081200001990', 'aditya.mahendra@demo.local', 'Jakarta Barat', 'aktif', 'aktif', 'Data contoh demo simpanan, bukan data pribadi.')
ON DUPLICATE KEY UPDATE
  employee_no = VALUES(employee_no),
  name = VALUES(name),
  department = VALUES(department),
  branch = VALUES(branch),
  position = VALUES(position),
  join_date = VALUES(join_date),
  membership_date = VALUES(membership_date),
  phone = VALUES(phone),
  email = VALUES(email),
  address = VALUES(address),
  employee_status = VALUES(employee_status),
  member_status = VALUES(member_status),
  notes = VALUES(notes),
  updated_at = NOW();

DELETE FROM saving_ledger_transactions
WHERE source_type IN ('demo_member_seed', 'real_seed')
   OR reference_no LIKE 'DEMO-SIMPANAN-2025-%'
   OR reference_no LIKE 'REAL-MUAMAR-2025-%';

INSERT INTO saving_ledger_transactions
  (member_id, transaction_date, kode, sandi, description, principal_amount, mandatory_amount, voluntary_amount, interest_amount, reference_no, source_type, source_id)
SELECT m.id, x.transaction_date, x.kode, x.sandi, x.description, x.principal_amount, x.mandatory_amount, x.voluntary_amount, x.interest_amount,
       CONCAT('DEMO-SIMPANAN-2025-', m.member_no, '-', LPAD(x.seq, 2, '0')), 'demo_member_seed', x.seq
FROM members m
JOIN (
  SELECT '001981' member_no, 1 seq, '2024-12-31' transaction_date, '' kode, 'SAL' sandi, 'Saldo awal simulasi' description, 250000 principal_amount, 31945974 mandatory_amount, 8439 voluntary_amount, 3913877 interest_amount UNION ALL
  SELECT '001981', 2, '2025-03-25', '01', 'SIM', 'Simpanan wajib Maret', 0, 150000, 0, 0 UNION ALL
  SELECT '001981', 3, '2025-04-17', '01', 'SIM', 'Simpanan sukarela', 0, 0, 6000000, 0 UNION ALL
  SELECT '001981', 4, '2025-04-24', '01', 'PRD', 'Penarikan simpanan sukarela', 0, 0, -6000000, 0 UNION ALL
  SELECT '001981', 5, '2025-12-31', '01', 'BNG', 'Bunga simpanan 2025', 0, 4452952, 36979, 779879 UNION ALL
  SELECT '001982', 1, '2024-12-31', '', 'SAL', 'Saldo awal simulasi', 250000, 28400000, 125000, 3125000 UNION ALL
  SELECT '001982', 2, '2025-02-25', '01', 'SIM', 'Simpanan wajib Februari', 0, 150000, 0, 0 UNION ALL
  SELECT '001982', 3, '2025-06-14', '01', 'SIM', 'Top up sukarela', 0, 0, 2500000, 0 UNION ALL
  SELECT '001982', 4, '2025-09-10', '01', 'PRD', 'Penarikan sebagian sukarela', 0, 0, -750000, 0 UNION ALL
  SELECT '001982', 5, '2025-12-31', '01', 'BNG', 'Bunga simpanan 2025', 0, 1800000, 0, 610000 UNION ALL
  SELECT '001983', 1, '2024-12-31', '', 'SAL', 'Saldo awal simulasi', 250000, 22650000, 50000, 2475000 UNION ALL
  SELECT '001983', 2, '2025-01-24', '01', 'SIM', 'Simpanan wajib Januari', 0, 150000, 0, 0 UNION ALL
  SELECT '001983', 3, '2025-05-20', '01', 'SIM', 'Simpanan sukarela', 0, 0, 1250000, 0 UNION ALL
  SELECT '001983', 4, '2025-08-25', '01', 'KOR', 'Koreksi setoran wajib', 0, -50000, 0, 0 UNION ALL
  SELECT '001983', 5, '2025-12-31', '01', 'BNG', 'Bunga simpanan 2025', 0, 1750000, 0, 520000 UNION ALL
  SELECT '001984', 1, '2024-12-31', '', 'SAL', 'Saldo awal simulasi', 250000, 19800000, 0, 2150000 UNION ALL
  SELECT '001984', 2, '2025-04-25', '01', 'SIM', 'Simpanan wajib April', 0, 150000, 0, 0 UNION ALL
  SELECT '001984', 3, '2025-07-05', '01', 'SHU', 'SHU jasa modal 2024', 0, 980000, 420000, 0 UNION ALL
  SELECT '001984', 4, '2025-10-15', '01', 'SIM', 'Simpanan sukarela', 0, 0, 800000, 0 UNION ALL
  SELECT '001984', 5, '2025-12-31', '01', 'BNG', 'Bunga simpanan 2025', 0, 1700000, 0, 405000 UNION ALL
  SELECT '001985', 1, '2024-12-31', '', 'SAL', 'Saldo awal simulasi', 250000, 16200000, 75000, 1850000 UNION ALL
  SELECT '001985', 2, '2025-03-25', '01', 'SIM', 'Simpanan wajib Maret', 0, 150000, 0, 0 UNION ALL
  SELECT '001985', 3, '2025-06-25', '01', 'SIM', 'Simpanan wajib Juni', 0, 150000, 0, 0 UNION ALL
  SELECT '001985', 4, '2025-11-12', '01', 'PRD', 'Penarikan sukarela', 0, 0, -25000, 0 UNION ALL
  SELECT '001985', 5, '2025-12-31', '01', 'BNG', 'Bunga simpanan 2025', 0, 1550000, 0, 365000 UNION ALL
  SELECT '001986', 1, '2024-12-31', '', 'SAL', 'Saldo awal simulasi', 250000, 13500000, 0, 1380000 UNION ALL
  SELECT '001986', 2, '2025-01-25', '01', 'SIM', 'Simpanan wajib Januari', 0, 150000, 0, 0 UNION ALL
  SELECT '001986', 3, '2025-05-02', '01', 'SIM', 'Simpanan sukarela', 0, 0, 500000, 0 UNION ALL
  SELECT '001986', 4, '2025-08-18', '01', 'SIM', 'Simpanan sukarela', 0, 0, 300000, 0 UNION ALL
  SELECT '001986', 5, '2025-12-31', '01', 'BNG', 'Bunga simpanan 2025', 0, 1350000, 0, 290000 UNION ALL
  SELECT '001987', 1, '2024-12-31', '', 'SAL', 'Saldo awal simulasi', 250000, 10800000, 0, 920000 UNION ALL
  SELECT '001987', 2, '2025-02-25', '01', 'SIM', 'Simpanan wajib Februari', 0, 150000, 0, 0 UNION ALL
  SELECT '001987', 3, '2025-05-25', '01', 'SIM', 'Simpanan wajib Mei', 0, 150000, 0, 0 UNION ALL
  SELECT '001987', 4, '2025-09-25', '01', 'SIM', 'Simpanan wajib September', 0, 150000, 0, 0 UNION ALL
  SELECT '001987', 5, '2025-12-31', '01', 'BNG', 'Bunga simpanan 2025', 0, 1050000, 0, 230000 UNION ALL
  SELECT '001988', 1, '2024-12-31', '', 'SAL', 'Saldo awal simulasi', 250000, 7600000, 150000, 580000 UNION ALL
  SELECT '001988', 2, '2025-03-25', '01', 'SIM', 'Simpanan wajib Maret', 0, 150000, 0, 0 UNION ALL
  SELECT '001988', 3, '2025-06-20', '01', 'SIM', 'Simpanan sukarela', 0, 0, 450000, 0 UNION ALL
  SELECT '001988', 4, '2025-10-25', '01', 'SIM', 'Simpanan wajib Oktober', 0, 150000, 0, 0 UNION ALL
  SELECT '001988', 5, '2025-12-31', '01', 'BNG', 'Bunga simpanan 2025', 0, 900000, 0, 170000 UNION ALL
  SELECT '001989', 1, '2024-12-31', '', 'SAL', 'Saldo awal simulasi', 250000, 4900000, 0, 310000 UNION ALL
  SELECT '001989', 2, '2025-01-25', '01', 'SIM', 'Simpanan wajib Januari', 0, 150000, 0, 0 UNION ALL
  SELECT '001989', 3, '2025-04-25', '01', 'SIM', 'Simpanan wajib April', 0, 150000, 0, 0 UNION ALL
  SELECT '001989', 4, '2025-07-25', '01', 'SIM', 'Simpanan wajib Juli', 0, 150000, 0, 0 UNION ALL
  SELECT '001989', 5, '2025-12-31', '01', 'BNG', 'Bunga simpanan 2025', 0, 750000, 0, 115000 UNION ALL
  SELECT '001990', 1, '2024-12-31', '', 'SAL', 'Saldo awal simulasi', 250000, 2400000, 0, 125000 UNION ALL
  SELECT '001990', 2, '2025-02-25', '01', 'SIM', 'Simpanan wajib Februari', 0, 150000, 0, 0 UNION ALL
  SELECT '001990', 3, '2025-05-25', '01', 'SIM', 'Simpanan wajib Mei', 0, 150000, 0, 0 UNION ALL
  SELECT '001990', 4, '2025-08-25', '01', 'SIM', 'Simpanan wajib Agustus', 0, 150000, 0, 0 UNION ALL
  SELECT '001990', 5, '2025-12-31', '01', 'BNG', 'Bunga simpanan 2025', 0, 450000, 0, 65000
) x ON x.member_no = m.member_no;

INSERT INTO saving_accounts
  (member_id, account_no, account_type, account_name, balance, status, opened_at, balance_as_of, source_type, notes)
SELECT m.id, CONCAT('DEMO-', m.member_no, '-POKOK'), 'POKOK', 'Simpanan Pokok', SUM(l.principal_amount), 'ACTIVE', m.membership_date, '2025-12-31', 'demo_member_seed', 'Saldo demo berdasarkan transaksi simulasi.'
FROM members m
JOIN saving_ledger_transactions l ON l.member_id = m.id AND l.source_type = 'demo_member_seed'
WHERE m.member_no BETWEEN '001981' AND '001990'
GROUP BY m.id, m.member_no, m.membership_date
ON DUPLICATE KEY UPDATE account_no = VALUES(account_no), balance = VALUES(balance), opened_at = VALUES(opened_at), balance_as_of = VALUES(balance_as_of), source_type = VALUES(source_type), notes = VALUES(notes), updated_at = NOW();

INSERT INTO saving_accounts
  (member_id, account_no, account_type, account_name, balance, status, opened_at, balance_as_of, source_type, notes)
SELECT m.id, CONCAT('DEMO-', m.member_no, '-WAJIB'), 'WAJIB', 'Simpanan Wajib', SUM(l.mandatory_amount), 'ACTIVE', m.membership_date, '2025-12-31', 'demo_member_seed', 'Saldo demo berdasarkan transaksi simulasi.'
FROM members m
JOIN saving_ledger_transactions l ON l.member_id = m.id AND l.source_type = 'demo_member_seed'
WHERE m.member_no BETWEEN '001981' AND '001990'
GROUP BY m.id, m.member_no, m.membership_date
ON DUPLICATE KEY UPDATE account_no = VALUES(account_no), balance = VALUES(balance), opened_at = VALUES(opened_at), balance_as_of = VALUES(balance_as_of), source_type = VALUES(source_type), notes = VALUES(notes), updated_at = NOW();

INSERT INTO saving_accounts
  (member_id, account_no, account_type, account_name, balance, status, opened_at, balance_as_of, source_type, notes)
SELECT m.id, CONCAT('DEMO-', m.member_no, '-SUKARELA'), 'SUKARELA', 'Simpanan Sukarela', SUM(l.voluntary_amount), 'ACTIVE', m.membership_date, '2025-12-31', 'demo_member_seed', 'Saldo demo berdasarkan transaksi simulasi.'
FROM members m
JOIN saving_ledger_transactions l ON l.member_id = m.id AND l.source_type = 'demo_member_seed'
WHERE m.member_no BETWEEN '001981' AND '001990'
GROUP BY m.id, m.member_no, m.membership_date
ON DUPLICATE KEY UPDATE account_no = VALUES(account_no), balance = VALUES(balance), opened_at = VALUES(opened_at), balance_as_of = VALUES(balance_as_of), source_type = VALUES(source_type), notes = VALUES(notes), updated_at = NOW();

INSERT INTO saving_accounts
  (member_id, account_no, account_type, account_name, balance, status, opened_at, balance_as_of, source_type, notes)
SELECT m.id, CONCAT('DEMO-', m.member_no, '-BUNGA'), 'BUNGA', 'Bunga Simpanan', SUM(l.interest_amount), 'ACTIVE', m.membership_date, '2025-12-31', 'demo_member_seed', 'Saldo demo berdasarkan transaksi simulasi.'
FROM members m
JOIN saving_ledger_transactions l ON l.member_id = m.id AND l.source_type = 'demo_member_seed'
WHERE m.member_no BETWEEN '001981' AND '001990'
GROUP BY m.id, m.member_no, m.membership_date
ON DUPLICATE KEY UPDATE account_no = VALUES(account_no), balance = VALUES(balance), opened_at = VALUES(opened_at), balance_as_of = VALUES(balance_as_of), source_type = VALUES(source_type), notes = VALUES(notes), updated_at = NOW();
