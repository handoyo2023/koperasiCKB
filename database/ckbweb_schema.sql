CREATE TABLE IF NOT EXISTS page_sections (
  id INT NOT NULL AUTO_INCREMENT,
  page VARCHAR(80) NOT NULL,
  section VARCHAR(120) NOT NULL,
  title VARCHAR(255) NOT NULL,
  summary TEXT NOT NULL,
  image_url VARCHAR(255) DEFAULT '',
  status ENUM('Tayang','Draft','Review') NOT NULL DEFAULT 'Draft',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS product_categories (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY product_categories_name_unique (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS products (
  id INT NOT NULL AUTO_INCREMENT,
  category_id INT NOT NULL,
  sku VARCHAR(80) NOT NULL DEFAULT '',
  name VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(14,2) NOT NULL DEFAULT 0,
  stock INT NOT NULL DEFAULT 0,
  minimum_stock INT NOT NULL DEFAULT 5,
  unit VARCHAR(30) NOT NULL DEFAULT 'unit',
  status ENUM('Tayang','Draft') NOT NULL DEFAULT 'Draft',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  image_url VARCHAR(255) DEFAULT '/images/pasar-murah-ckb.jpg',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY products_category_id_index (category_id),
  CONSTRAINT products_category_id_fk
    FOREIGN KEY (category_id) REFERENCES product_categories (id)
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS stock_mutations (
  id INT NOT NULL AUTO_INCREMENT,
  product_id INT NOT NULL,
  mutation_type ENUM('INITIAL','IN','OUT','ADJUSTMENT','REVERSAL') NOT NULL,
  quantity INT NOT NULL,
  stock_before INT NOT NULL DEFAULT 0,
  stock_after INT NOT NULL DEFAULT 0,
  reference_type VARCHAR(60) NOT NULL DEFAULT '',
  reference_id INT NULL,
  notes VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY stock_mutations_product_id_index (product_id),
  KEY stock_mutations_reference_index (reference_type, reference_id),
  CONSTRAINT stock_mutations_product_id_fk
    FOREIGN KEY (product_id) REFERENCES products (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS orders (
  id INT NOT NULL AUTO_INCREMENT,
  order_no VARCHAR(60) NOT NULL,
  member_id INT NULL,
  member_name VARCHAR(180) NOT NULL DEFAULT '',
  member_email VARCHAR(190) NOT NULL DEFAULT '',
  status ENUM('Diajukan','Diproses','Siap Diambil','Selesai','Batal') NOT NULL DEFAULT 'Diajukan',
  total_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  base_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  charges_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  unique_code INT NOT NULL DEFAULT 0,
  payable_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  financing_requested TINYINT(1) NOT NULL DEFAULT 0,
  financing_status ENUM('Tidak Ada','Diajukan','Disetujui','Ditolak') NOT NULL DEFAULT 'Tidak Ada',
  down_payment DECIMAL(14,2) NOT NULL DEFAULT 0,
  financing_principal DECIMAL(14,2) NOT NULL DEFAULT 0,
  financing_tenor_months INT NOT NULL DEFAULT 0,
  financing_margin_percent DECIMAL(6,2) NOT NULL DEFAULT 0,
  loan_application_id INT NULL,
  monthly_installment DECIMAL(14,2) NOT NULL DEFAULT 0,
  fulfillment_method VARCHAR(40) NOT NULL DEFAULT 'Ambil di Koperasi',
  payment_method VARCHAR(40) NOT NULL DEFAULT 'Bayar di Koperasi',
  payment_status ENUM('Belum Bayar','Menunggu Verifikasi','Terverifikasi','Ditolak') NOT NULL DEFAULT 'Belum Bayar',
  payment_reference_no VARCHAR(120) NOT NULL DEFAULT '',
  payment_proof_url VARCHAR(255) NOT NULL DEFAULT '',
  payment_proof_uploaded_at DATETIME NULL,
  paid_at DATETIME NULL,
  payment_verified_by INT NULL,
  contact_phone VARCHAR(60) NOT NULL DEFAULT '',
  notes TEXT NULL,
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  cancelled_at DATETIME NULL,
  completed_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY orders_order_no_unique (order_no),
  KEY orders_status_index (status),
  KEY orders_member_email_index (member_email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS payment_settings (
  id INT NOT NULL AUTO_INCREMENT,
  transfer_enabled TINYINT(1) NOT NULL DEFAULT 1,
  unique_code_enabled TINYINT(1) NOT NULL DEFAULT 1,
  bank_name VARCHAR(120) NOT NULL DEFAULT 'Bank BCA',
  account_no VARCHAR(80) NOT NULL DEFAULT '',
  account_name VARCHAR(160) NOT NULL DEFAULT 'Koperasi Karyawan CKB',
  branch VARCHAR(120) NOT NULL DEFAULT '',
  instructions TEXT NULL,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS order_items (
  id INT NOT NULL AUTO_INCREMENT,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  product_name VARCHAR(180) NOT NULL,
  price DECIMAL(14,2) NOT NULL DEFAULT 0,
  quantity INT NOT NULL DEFAULT 1,
  unit VARCHAR(30) NOT NULL DEFAULT 'unit',
  subtotal DECIMAL(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY order_items_order_id_index (order_id),
  KEY order_items_product_id_index (product_id),
  CONSTRAINT order_items_order_id_fk
    FOREIGN KEY (order_id) REFERENCES orders (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS order_status_logs (
  id INT NOT NULL AUTO_INCREMENT,
  order_id INT NOT NULL,
  status VARCHAR(40) NOT NULL,
  notes VARCHAR(255) DEFAULT NULL,
  changed_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY order_status_logs_order_id_index (order_id),
  CONSTRAINT order_status_logs_order_id_fk
    FOREIGN KEY (order_id) REFERENCES orders (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS order_charges (
  id INT NOT NULL AUTO_INCREMENT,
  order_id INT NOT NULL,
  charge_type VARCHAR(80) NOT NULL,
  description VARCHAR(180) NOT NULL DEFAULT '',
  amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY order_charges_order_id_index (order_id),
  CONSTRAINT order_charges_order_id_fk
    FOREIGN KEY (order_id) REFERENCES orders (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NULL,
  audience ENUM('admin','member') NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  link VARCHAR(255) NOT NULL DEFAULT '',
  read_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY notifications_user_index (user_id, audience),
  KEY notifications_audience_index (audience, read_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS charge_types (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  default_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  description VARCHAR(180) NOT NULL DEFAULT '',
  status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY charge_types_name_unique (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO charge_types (name, default_amount, description, status)
SELECT 'Ongkir', 0, 'Biaya kirim', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM charge_types WHERE name = 'Ongkir');

INSERT INTO charge_types (name, default_amount, description, status)
SELECT 'Administrasi', 0, 'Biaya administrasi', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM charge_types WHERE name = 'Administrasi');

INSERT INTO charge_types (name, default_amount, description, status)
SELECT 'STNK', 0, 'Biaya pengurusan STNK', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM charge_types WHERE name = 'STNK');

INSERT INTO payment_settings (transfer_enabled, unique_code_enabled, bank_name, account_no, account_name, branch, instructions)
SELECT 1, 1, 'Bank BCA', '0000000000', 'Koperasi Karyawan CKB', 'Kantor Pusat', 'Gunakan nominal persis sampai 3 digit terakhir agar pembayaran mudah diidentifikasi.'
WHERE NOT EXISTS (SELECT 1 FROM payment_settings);

CREATE TABLE IF NOT EXISTS users (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(60) NOT NULL DEFAULT 'member',
  status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY users_email_unique (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS user_tokens (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY user_tokens_hash_unique (token_hash),
  KEY user_tokens_user_id_index (user_id),
  CONSTRAINT user_tokens_user_id_fk
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS saving_types (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(40) NOT NULL,
  default_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY saving_types_code_unique (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS saving_transactions (
  id INT NOT NULL AUTO_INCREMENT,
  member_id INT NOT NULL,
  saving_type_id INT NOT NULL,
  transaction_date DATE NOT NULL,
  transaction_type ENUM('SETOR','TARIK','KOREKSI') NOT NULL DEFAULT 'SETOR',
  amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  reference_no VARCHAR(120) NOT NULL DEFAULT '',
  notes VARCHAR(255) NOT NULL DEFAULT '',
  reversed_at DATETIME NULL,
  reversed_by INT NULL,
  reversal_notes VARCHAR(255) NOT NULL DEFAULT '',
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY saving_transactions_member_index (member_id),
  KEY saving_transactions_type_index (saving_type_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS saving_periods (
  id INT NOT NULL AUTO_INCREMENT,
  period_month CHAR(7) NOT NULL,
  status ENUM('OPEN','LOCKED') NOT NULL DEFAULT 'OPEN',
  notes VARCHAR(255) NOT NULL DEFAULT '',
  locked_at DATETIME NULL,
  locked_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY saving_periods_month_unique (period_month),
  KEY saving_periods_status_index (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS saving_transaction_codes (
  code VARCHAR(20) NOT NULL,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS saving_ledger_transactions (
  id INT NOT NULL AUTO_INCREMENT,
  member_id INT NOT NULL,
  transaction_date DATE NOT NULL,
  kode VARCHAR(40) NOT NULL DEFAULT '',
  sandi VARCHAR(20) NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  principal_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  mandatory_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  voluntary_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  interest_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  reference_no VARCHAR(120) NOT NULL DEFAULT '',
  source_type VARCHAR(60) NOT NULL DEFAULT 'manual',
  source_id INT NULL,
  reversed_at DATETIME NULL,
  reversed_by INT NULL,
  reversal_notes VARCHAR(255) NOT NULL DEFAULT '',
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY saving_ledger_member_date_index (member_id, transaction_date, id),
  KEY saving_ledger_sandi_index (sandi),
  KEY saving_ledger_reference_index (reference_no),
  KEY saving_ledger_source_index (source_type, source_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS saving_accounts (
  id INT NOT NULL AUTO_INCREMENT,
  member_id INT NOT NULL,
  account_no VARCHAR(80) NOT NULL,
  account_type ENUM('POKOK','WAJIB','SUKARELA','BUNGA','DEPOSITO') NOT NULL,
  account_name VARCHAR(120) NOT NULL,
  balance DECIMAL(14,2) NOT NULL DEFAULT 0,
  status ENUM('ACTIVE','INACTIVE','CLOSED') NOT NULL DEFAULT 'ACTIVE',
  opened_at DATE NULL,
  balance_as_of DATE NULL,
  source_type VARCHAR(60) NOT NULL DEFAULT 'manual',
  notes VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY saving_accounts_no_unique (account_no),
  UNIQUE KEY saving_accounts_member_type_unique (member_id, account_type),
  KEY saving_accounts_member_index (member_id),
  KEY saving_accounts_status_index (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO saving_transaction_codes (code, name, description) VALUES
('ADJ', 'Penyesuaian', 'Penyesuaian saldo atau mutasi antar komponen.'),
('BNG', 'Bunga', 'Bunga simpanan yang diposting pada akhir bulan.'),
('KOR', 'Koreksi', 'Koreksi transaksi salah input atau double input.'),
('MTK', 'Mutasi keluar', 'Mutasi keluar dari rekening simpanan.'),
('MTM', 'Mutasi masuk', 'Mutasi masuk ke rekening simpanan.'),
('PRD', 'Penarikan dana', 'Penarikan dana simpanan.'),
('SAL', 'Saldo Awal', 'Saldo awal sebelum periode laporan.'),
('SHU', 'Sisa Hasil Usaha', 'Posting sisa hasil usaha anggota.'),
('SIM', 'Simpanan', 'Setoran simpanan pokok, wajib, atau sukarela.'),
('TRK', 'Tutup rekening', 'Penutupan rekening simpanan anggota.')
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description);

CREATE TABLE IF NOT EXISTS loan_settings (
  id INT NOT NULL AUTO_INCREMENT,
  approval_mode ENUM('DOCUMENT','MULTI') NOT NULL DEFAULT 'DOCUMENT',
  payroll_max_ratio DECIMAL(6,2) NOT NULL DEFAULT 35,
  default_due_day INT NOT NULL DEFAULT 25,
  notes TEXT NULL,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS loan_types (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(40) NOT NULL,
  max_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  default_tenor_months INT NOT NULL DEFAULT 12,
  max_tenor_months INT NOT NULL DEFAULT 24,
  margin_percent DECIMAL(6,2) NOT NULL DEFAULT 0,
  limit_rule ENUM('FIXED','SAVING_BALANCE','SALARY_MULTIPLE','SAVING_OR_SALARY_MULTIPLE') NOT NULL DEFAULT 'FIXED',
  salary_multiplier DECIMAL(6,2) NOT NULL DEFAULT 0,
  next_month_deduction TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY loan_types_code_unique (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS loan_applications (
  id INT NOT NULL AUTO_INCREMENT,
  application_no VARCHAR(60) NOT NULL,
  member_id INT NOT NULL,
  member_name VARCHAR(180) NOT NULL DEFAULT '',
  member_email VARCHAR(190) NOT NULL DEFAULT '',
  loan_type_id INT NOT NULL,
  loan_type_name VARCHAR(120) NOT NULL DEFAULT '',
  amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  tenor_months INT NOT NULL DEFAULT 12,
  margin_percent DECIMAL(6,2) NOT NULL DEFAULT 0,
  monthly_installment DECIMAL(14,2) NOT NULL DEFAULT 0,
  purpose VARCHAR(255) NOT NULL DEFAULT '',
  take_home_pay DECIMAL(14,2) NOT NULL DEFAULT 0,
  existing_deduction DECIMAL(14,2) NOT NULL DEFAULT 0,
  payroll_capacity DECIMAL(14,2) NOT NULL DEFAULT 0,
  payroll_ratio DECIMAL(6,2) NOT NULL DEFAULT 0,
  source_type VARCHAR(60) NOT NULL DEFAULT 'manual',
  source_id INT NULL,
  topup_loan_id INT NULL,
  first_deduction_date DATE NULL,
  approval_mode ENUM('DOCUMENT','MULTI') NOT NULL DEFAULT 'DOCUMENT',
  current_stage ENUM('atasan','pengurus','comben','final_pengurus','done') NOT NULL DEFAULT 'final_pengurus',
  status ENUM('Draft','Diajukan','Menunggu Atasan','Menunggu Pengurus','Menunggu Comben','Menunggu Final Pengurus','Disetujui','Ditolak','Dicairkan','Batal') NOT NULL DEFAULT 'Diajukan',
  document_received TINYINT(1) NOT NULL DEFAULT 0,
  notes TEXT NULL,
  created_by INT NULL,
  decided_by INT NULL,
  decided_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY loan_applications_no_unique (application_no),
  KEY loan_applications_member_index (member_id),
  KEY loan_applications_status_index (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS loan_approval_steps (
  id INT NOT NULL AUTO_INCREMENT,
  loan_application_id INT NOT NULL,
  stage ENUM('atasan','pengurus','comben','final_pengurus') NOT NULL,
  stage_label VARCHAR(120) NOT NULL,
  status ENUM('PENDING','APPROVED','REJECTED','SKIPPED') NOT NULL DEFAULT 'PENDING',
  approver_user_id INT NULL,
  notes VARCHAR(255) NOT NULL DEFAULT '',
  acted_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY loan_approval_stage_unique (loan_application_id, stage),
  KEY loan_approval_application_index (loan_application_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS loans (
  id INT NOT NULL AUTO_INCREMENT,
  loan_application_id INT NOT NULL,
  loan_no VARCHAR(60) NOT NULL,
  member_id INT NOT NULL,
  member_name VARCHAR(180) NOT NULL DEFAULT '',
  member_email VARCHAR(190) NOT NULL DEFAULT '',
  loan_type_id INT NOT NULL,
  loan_type_name VARCHAR(120) NOT NULL DEFAULT '',
  principal_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  margin_percent DECIMAL(6,2) NOT NULL DEFAULT 0,
  margin_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  total_payable DECIMAL(14,2) NOT NULL DEFAULT 0,
  tenor_months INT NOT NULL DEFAULT 12,
  monthly_installment DECIMAL(14,2) NOT NULL DEFAULT 0,
  disbursement_date DATE NOT NULL,
  first_deduction_date DATE NULL,
  status ENUM('Berjalan','Lunas','Macet','Dibatalkan') NOT NULL DEFAULT 'Berjalan',
  notes TEXT NULL,
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY loans_application_unique (loan_application_id),
  UNIQUE KEY loans_no_unique (loan_no),
  KEY loans_member_index (member_id),
  KEY loans_status_index (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS loan_schedules (
  id INT NOT NULL AUTO_INCREMENT,
  loan_id INT NOT NULL,
  installment_no INT NOT NULL,
  due_date DATE NOT NULL,
  principal_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  margin_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  installment_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  paid_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  paid_at DATE NULL,
  status ENUM('Belum Bayar','Sebagian','Lunas','Tunggakan') NOT NULL DEFAULT 'Belum Bayar',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY loan_schedule_no_unique (loan_id, installment_no),
  KEY loan_schedules_due_index (due_date),
  KEY loan_schedules_status_index (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS loan_payments (
  id INT NOT NULL AUTO_INCREMENT,
  loan_id INT NOT NULL,
  loan_schedule_id INT NOT NULL,
  payment_date DATE NOT NULL,
  amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  reference_no VARCHAR(120) NOT NULL DEFAULT '',
  notes VARCHAR(255) NOT NULL DEFAULT '',
  reversed_at DATETIME NULL,
  reversed_by INT NULL,
  reversal_notes VARCHAR(255) NOT NULL DEFAULT '',
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY loan_payments_loan_index (loan_id),
  KEY loan_payments_schedule_index (loan_schedule_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id INT NOT NULL AUTO_INCREMENT,
  module VARCHAR(80) NOT NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id INT NOT NULL,
  user_id INT NULL,
  payload JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY audit_logs_module_index (module),
  KEY audit_logs_entity_index (entity_type, entity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO saving_types (name, code, default_amount, status)
SELECT 'Pokok', 'POKOK', 100000, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM saving_types WHERE code = 'POKOK');

INSERT INTO saving_types (name, code, default_amount, status)
SELECT 'Wajib', 'WAJIB', 50000, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM saving_types WHERE code = 'WAJIB');

INSERT INTO saving_types (name, code, default_amount, status)
SELECT 'Sukarela', 'SUKARELA', 0, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM saving_types WHERE code = 'SUKARELA');

INSERT INTO loan_settings (approval_mode, payroll_max_ratio, default_due_day, notes)
SELECT 'DOCUMENT', 35, 25, 'Mode dokumen fisik: pengurus melakukan approval final setelah berkas manual lengkap.'
WHERE NOT EXISTS (SELECT 1 FROM loan_settings);

INSERT INTO loan_types (name, code, max_amount, default_tenor_months, max_tenor_months, margin_percent, limit_rule, salary_multiplier, next_month_deduction, status)
SELECT 'Dana Darurat', 'DARURAT', 2000000, 1, 1, 0, 'FIXED', 0, 1, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM loan_types WHERE code = 'DARURAT');

INSERT INTO loan_types (name, code, max_amount, default_tenor_months, max_tenor_months, margin_percent, limit_rule, salary_multiplier, next_month_deduction, status)
SELECT 'Dana Pendidikan', 'PENDIDIKAN', 15000000, 24, 24, 0, 'FIXED', 0, 0, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM loan_types WHERE code = 'PENDIDIKAN');

INSERT INTO loan_types (name, code, max_amount, default_tenor_months, max_tenor_months, margin_percent, limit_rule, salary_multiplier, next_month_deduction, status)
SELECT 'Pinjaman Biasa', 'BIASA', 0, 24, 24, 1, 'SAVING_OR_SALARY_MULTIPLE', 3, 0, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM loan_types WHERE code = 'BIASA');

CREATE TABLE IF NOT EXISTS departments (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY departments_name_unique (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS branches (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY branches_name_unique (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS members (
  id INT NOT NULL AUTO_INCREMENT,
  member_no VARCHAR(60) NOT NULL,
  employee_no VARCHAR(60) NOT NULL DEFAULT '',
  name VARCHAR(180) NOT NULL,
  department VARCHAR(120) NOT NULL DEFAULT '',
  branch VARCHAR(120) NOT NULL DEFAULT '',
  position VARCHAR(120) NOT NULL DEFAULT '',
  join_date DATE NULL,
  membership_date DATE NULL,
  phone VARCHAR(60) NOT NULL DEFAULT '',
  email VARCHAR(190) NOT NULL DEFAULT '',
  address TEXT NULL,
  employee_status ENUM('aktif','resign','pensiun','meninggal','mutasi','nonaktif') NOT NULL DEFAULT 'aktif',
  member_status ENUM('belum_aktif','aktif','nonaktif','keluar','diblokir') NOT NULL DEFAULT 'aktif',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY members_member_no_unique (member_no),
  KEY members_name_index (name),
  KEY members_status_index (member_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS import_batches (
  id INT NOT NULL AUTO_INCREMENT,
  import_type VARCHAR(80) NOT NULL,
  total_rows INT NOT NULL DEFAULT 0,
  success_rows INT NOT NULL DEFAULT 0,
  failed_rows INT NOT NULL DEFAULT 0,
  notes VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS import_errors (
  id INT NOT NULL AUTO_INCREMENT,
  import_batch_id INT NOT NULL,
  row_number INT NOT NULL,
  message VARCHAR(255) NOT NULL,
  raw_payload TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY import_errors_batch_index (import_batch_id),
  CONSTRAINT import_errors_batch_fk
    FOREIGN KEY (import_batch_id) REFERENCES import_batches (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_service_types (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(40) NOT NULL,
  status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_service_types_code_unique (code),
  UNIQUE KEY outsource_service_types_name_unique (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_workers (
  id INT NOT NULL AUTO_INCREMENT,
  source_employee_id BIGINT NULL,
  worker_no VARCHAR(60) NOT NULL,
  nik VARCHAR(60) NOT NULL DEFAULT '',
  name VARCHAR(180) NOT NULL,
  service_type_id INT NOT NULL,
  position VARCHAR(120) NOT NULL DEFAULT '',
  division VARCHAR(120) NOT NULL DEFAULT '',
  npwp VARCHAR(60) NOT NULL DEFAULT '',
  bpjs_kes VARCHAR(60) NOT NULL DEFAULT '',
  bpjs_tk VARCHAR(60) NOT NULL DEFAULT '',
  tax_method VARCHAR(40) NOT NULL DEFAULT '',
  marital_status VARCHAR(20) NOT NULL DEFAULT '',
  children INT NOT NULL DEFAULT 0,
  phone VARCHAR(60) NOT NULL DEFAULT '',
  address TEXT NULL,
  join_date DATE NULL,
  end_contract DATE NULL,
  salary_base DECIMAL(14,2) NOT NULL DEFAULT 0,
  status ENUM('aktif','nonaktif','resign','habis_kontrak') NOT NULL DEFAULT 'aktif',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_workers_source_employee_unique (source_employee_id),
  UNIQUE KEY outsource_workers_worker_no_unique (worker_no),
  KEY outsource_workers_service_type_index (service_type_id),
  KEY outsource_workers_status_index (status),
  CONSTRAINT outsource_workers_service_type_fk
    FOREIGN KEY (service_type_id) REFERENCES outsource_service_types (id)
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_assignments (
  id INT NOT NULL AUTO_INCREMENT,
  worker_id INT NOT NULL,
  location VARCHAR(180) NOT NULL,
  unit VARCHAR(120) NOT NULL DEFAULT '',
  supervisor VARCHAR(120) NOT NULL DEFAULT '',
  start_date DATE NULL,
  end_date DATE NULL,
  status ENUM('aktif','selesai','dibatalkan') NOT NULL DEFAULT 'aktif',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY outsource_assignments_worker_index (worker_id),
  KEY outsource_assignments_status_index (status),
  CONSTRAINT outsource_assignments_worker_fk
    FOREIGN KEY (worker_id) REFERENCES outsource_workers (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_attendances (
  id INT NOT NULL AUTO_INCREMENT,
  source_attendance_id BIGINT NULL,
  worker_id INT NOT NULL,
  attendance_date DATE NULL,
  clock_in TIME NULL,
  clock_out TIME NULL,
  approved TINYINT(1) NOT NULL DEFAULT 0,
  approved_by VARCHAR(60) NOT NULL DEFAULT '',
  source_table VARCHAR(80) NOT NULL DEFAULT 'attendances',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_attendances_source_unique (source_attendance_id, source_table),
  KEY outsource_attendances_worker_index (worker_id),
  KEY outsource_attendances_date_index (attendance_date),
  CONSTRAINT outsource_attendances_worker_fk
    FOREIGN KEY (worker_id) REFERENCES outsource_workers (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_attendance_import_batches (
  id INT NOT NULL AUTO_INCREMENT,
  file_name VARCHAR(255) NOT NULL,
  file_checksum CHAR(64) NOT NULL,
  period_month CHAR(7) NOT NULL,
  source_sheet VARCHAR(120) NOT NULL DEFAULT 'Sheet1',
  source_rows INT NOT NULL DEFAULT 0,
  total_rows INT NOT NULL DEFAULT 0,
  complete_rows INT NOT NULL DEFAULT 0,
  exception_rows INT NOT NULL DEFAULT 0,
  mapped_rows INT NOT NULL DEFAULT 0,
  unmapped_rows INT NOT NULL DEFAULT 0,
  skipped_rows INT NOT NULL DEFAULT 0,
  status ENUM('processing','completed','failed') NOT NULL DEFAULT 'processing',
  created_by INT NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_attendance_batches_checksum_unique (file_checksum),
  KEY outsource_attendance_batches_period_index (period_month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_attendance_raw_punches (
  id BIGINT NOT NULL AUTO_INCREMENT,
  batch_id INT NOT NULL,
  source_sheet VARCHAR(120) NOT NULL,
  source_row INT NOT NULL,
  raw_worker_no VARCHAR(80) NOT NULL DEFAULT '',
  worker_id INT NULL,
  attendance_date DATE NULL,
  raw_in_label VARCHAR(20) NOT NULL DEFAULT '',
  raw_clock_in TIME NULL,
  raw_out_label VARCHAR(20) NOT NULL DEFAULT '',
  raw_clock_out TIME NULL,
  punch_status ENUM('complete','missing_in','missing_out','missing_both','invalid') NOT NULL DEFAULT 'invalid',
  mapping_status ENUM('mapped','unmapped') NOT NULL DEFAULT 'unmapped',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_attendance_raw_source_unique (batch_id, source_sheet, source_row),
  KEY outsource_attendance_raw_date_index (attendance_date),
  KEY outsource_attendance_raw_worker_index (worker_id),
  KEY outsource_attendance_raw_status_index (punch_status, mapping_status),
  CONSTRAINT outsource_attendance_raw_batch_fk FOREIGN KEY (batch_id) REFERENCES outsource_attendance_import_batches (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT outsource_attendance_raw_worker_fk FOREIGN KEY (worker_id) REFERENCES outsource_workers (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_attendance_corrections (
  id BIGINT NOT NULL AUTO_INCREMENT,
  raw_punch_id BIGINT NOT NULL,
  worker_id INT NOT NULL,
  revised_clock_in TIME NOT NULL,
  revised_clock_out TIME NOT NULL,
  end_next_day TINYINT(1) NOT NULL DEFAULT 0,
  actual_hours DECIMAL(6,2) NOT NULL DEFAULT 0,
  paid_hours DECIMAL(6,2) NOT NULL DEFAULT 0,
  daily_limit_overridden TINYINT(1) NOT NULL DEFAULT 0,
  limit_override_reason TEXT NULL,
  reason TEXT NOT NULL,
  overtime_reason TEXT NULL,
  funding_source VARCHAR(60) NOT NULL DEFAULT 'CKB',
  evidence_reference TEXT NULL,
  status ENUM('draft','submitted','approved','rejected','cancelled') NOT NULL DEFAULT 'draft',
  created_by INT NULL,
  submitted_at DATETIME NULL,
  decided_by INT NULL,
  decided_at DATETIME NULL,
  decision_notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_attendance_corrections_raw_unique (raw_punch_id),
  KEY outsource_attendance_corrections_worker_index (worker_id),
  KEY outsource_attendance_corrections_status_index (status),
  CONSTRAINT outsource_attendance_corrections_raw_fk FOREIGN KEY (raw_punch_id) REFERENCES outsource_attendance_raw_punches (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT outsource_attendance_corrections_worker_fk FOREIGN KEY (worker_id) REFERENCES outsource_workers (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_attendance_correction_revisions (
  id BIGINT NOT NULL AUTO_INCREMENT,
  correction_id BIGINT NOT NULL,
  revision_no INT NOT NULL,
  action VARCHAR(40) NOT NULL,
  snapshot_json LONGTEXT NOT NULL,
  user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_attendance_revision_unique (correction_id, revision_no),
  CONSTRAINT outsource_attendance_revision_correction_fk FOREIGN KEY (correction_id) REFERENCES outsource_attendance_corrections (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_worker_identity_revisions (
  id BIGINT NOT NULL AUTO_INCREMENT,
  worker_id INT NOT NULL,
  worker_no VARCHAR(60) NOT NULL,
  previous_name VARCHAR(180) NOT NULL DEFAULT '',
  revised_name VARCHAR(180) NOT NULL,
  action ENUM('identity_confirmed','worker_created') NOT NULL DEFAULT 'identity_confirmed',
  source_file VARCHAR(255) NOT NULL,
  source_checksum CHAR(64) NOT NULL,
  source_sheet VARCHAR(180) NOT NULL,
  source_row INT NOT NULL,
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_worker_identity_source_unique (worker_id, source_checksum, source_sheet, source_row),
  KEY outsource_worker_identity_worker_index (worker_id),
  CONSTRAINT outsource_worker_identity_worker_fk FOREIGN KEY (worker_id) REFERENCES outsource_workers (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_overtime_rules (
  id INT NOT NULL AUTO_INCREMENT,
  source_rule_id INT NULL,
  position VARCHAR(120) NOT NULL,
  start_hour TIME NOT NULL,
  end_hour TIME NOT NULL,
  delay_start_hour INT NOT NULL DEFAULT 0,
  first_hours_limit DECIMAL(6,2) NOT NULL DEFAULT 1,
  first_multiplier DECIMAL(6,2) NOT NULL DEFAULT 1.50,
  next_hours_limit DECIMAL(6,2) NOT NULL DEFAULT 3,
  next_multiplier DECIMAL(6,2) NOT NULL DEFAULT 2.00,
  extra_flat_rate DECIMAL(14,2) NOT NULL DEFAULT 0,
  max_daily_hours DECIMAL(6,2) NOT NULL DEFAULT 4,
  max_weekly_hours DECIMAL(6,2) NOT NULL DEFAULT 18,
  holiday_multiplier DECIMAL(6,2) NOT NULL DEFAULT 2,
  transport DECIMAL(14,2) NOT NULL DEFAULT 0,
  min_hour_transport DECIMAL(6,2) NULL,
  min_hour_transport_holiday DECIMAL(6,2) NOT NULL DEFAULT 0,
  status ENUM('aktif','nonaktif') NOT NULL DEFAULT 'aktif',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_overtime_rules_source_unique (source_rule_id),
  KEY outsource_overtime_rules_position_index (position),
  KEY outsource_overtime_rules_status_index (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_holidays (
  id INT NOT NULL AUTO_INCREMENT,
  holiday_date DATE NOT NULL,
  name VARCHAR(180) NOT NULL,
  holiday_type VARCHAR(40) NOT NULL DEFAULT 'national',
  applies_to_overtime TINYINT(1) NOT NULL DEFAULT 1,
  source VARCHAR(80) NOT NULL DEFAULT 'manual',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_holidays_date_unique (holiday_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_overtimes (
  id INT NOT NULL AUTO_INCREMENT,
  attendance_id INT NULL,
  source_raw_punch_id BIGINT NULL,
  source_correction_id BIGINT NULL,
  source_type VARCHAR(40) NOT NULL DEFAULT 'legacy_attendance',
  worker_id INT NOT NULL,
  period_month CHAR(7) NOT NULL,
  overtime_date DATE NOT NULL,
  start_time TIME NULL,
  end_time TIME NULL,
  duration_hours DECIMAL(6,2) NOT NULL DEFAULT 0,
  actual_hours DECIMAL(6,2) NOT NULL DEFAULT 0,
  paid_hours DECIMAL(6,2) NOT NULL DEFAULT 0,
  excess_hours DECIMAL(6,2) NOT NULL DEFAULT 0,
  daily_limit_overridden TINYINT(1) NOT NULL DEFAULT 0,
  first_hours DECIMAL(6,2) NOT NULL DEFAULT 0,
  next_hours DECIMAL(6,2) NOT NULL DEFAULT 0,
  overtime_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  transport_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  rule_id INT NULL,
  is_holiday TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('generated','approved','rejected') NOT NULL DEFAULT 'generated',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_overtimes_attendance_unique (attendance_id),
  UNIQUE KEY outsource_overtimes_raw_unique (source_raw_punch_id),
  UNIQUE KEY outsource_overtimes_correction_unique (source_correction_id),
  KEY outsource_overtimes_worker_index (worker_id),
  KEY outsource_overtimes_period_index (period_month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_overtime_summaries (
  id INT NOT NULL AUTO_INCREMENT,
  worker_id INT NOT NULL,
  period_month CHAR(7) NOT NULL,
  total_days INT NOT NULL DEFAULT 0,
  total_hours DECIMAL(8,2) NOT NULL DEFAULT 0,
  overtime_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  transport_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  status ENUM('draft','approved','paid') NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_overtime_summary_unique (worker_id, period_month),
  KEY outsource_overtime_summaries_period_index (period_month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_overtime_review_batches (
  id BIGINT NOT NULL AUTO_INCREMENT,
  file_name VARCHAR(255) NOT NULL,
  file_checksum CHAR(64) NOT NULL,
  period_month CHAR(7) NOT NULL,
  recipient_count INT NOT NULL DEFAULT 0,
  detail_count INT NOT NULL DEFAULT 0,
  overtime_total DECIMAL(16,2) NOT NULL DEFAULT 0,
  transport_total DECIMAL(16,2) NOT NULL DEFAULT 0,
  meal_total DECIMAL(16,2) NOT NULL DEFAULT 0,
  adjustment_total DECIMAL(16,2) NOT NULL DEFAULT 0,
  accepted_total DECIMAL(16,2) NOT NULL DEFAULT 0,
  car_total DECIMAL(16,2) NOT NULL DEFAULT 0,
  ckb_total DECIMAL(16,2) NOT NULL DEFAULT 0,
  status ENUM('imported','validated','approved','cancelled') NOT NULL DEFAULT 'imported',
  imported_by INT NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_overtime_review_checksum_unique (file_checksum),
  KEY outsource_overtime_review_period_index (period_month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_overtime_review_recipients (
  id BIGINT NOT NULL AUTO_INCREMENT,
  batch_id BIGINT NOT NULL,
  source_row INT NOT NULL,
  sequence_no INT NULL,
  source_name VARCHAR(180) NOT NULL,
  account_no VARCHAR(80) NOT NULL DEFAULT '',
  division VARCHAR(180) NOT NULL DEFAULT '',
  overtime_amount DECIMAL(16,2) NOT NULL DEFAULT 0,
  transport_amount DECIMAL(16,2) NOT NULL DEFAULT 0,
  meal_amount DECIMAL(16,2) NOT NULL DEFAULT 0,
  adjustment_amount DECIMAL(16,2) NOT NULL DEFAULT 0,
  accepted_amount DECIMAL(16,2) NOT NULL DEFAULT 0,
  car_amount DECIMAL(16,2) NOT NULL DEFAULT 0,
  ckb_amount DECIMAL(16,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_overtime_review_recipient_row_unique (batch_id, source_row),
  CONSTRAINT outsource_overtime_review_recipient_batch_fk FOREIGN KEY (batch_id) REFERENCES outsource_overtime_review_batches (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_overtime_review_identities (
  id BIGINT NOT NULL AUTO_INCREMENT,
  batch_id BIGINT NOT NULL,
  source_sheet VARCHAR(180) NOT NULL,
  name_row INT NOT NULL,
  id_row INT NULL,
  source_name VARCHAR(180) NOT NULL,
  raw_worker_no VARCHAR(60) NOT NULL DEFAULT '',
  resolved_worker_no VARCHAR(60) NOT NULL DEFAULT '',
  salary_base DECIMAL(16,2) NOT NULL DEFAULT 0,
  position VARCHAR(120) NOT NULL DEFAULT '',
  worker_id INT NULL,
  identity_status ENUM('pending','confirmed','missing_worker_no','identity_conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_overtime_review_identity_source_unique (batch_id, source_sheet, name_row),
  KEY outsource_overtime_review_identity_worker_index (worker_id),
  CONSTRAINT outsource_overtime_review_identity_batch_fk FOREIGN KEY (batch_id) REFERENCES outsource_overtime_review_batches (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT outsource_overtime_review_identity_worker_fk FOREIGN KEY (worker_id) REFERENCES outsource_workers (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_overtime_identity_overrides (
  id BIGINT NOT NULL AUTO_INCREMENT,
  batch_id BIGINT NOT NULL,
  source_sheet VARCHAR(180) NOT NULL,
  name_row INT NOT NULL,
  source_name VARCHAR(180) NOT NULL,
  original_worker_no VARCHAR(60) NOT NULL DEFAULT '',
  revised_worker_no VARCHAR(60) NOT NULL,
  reason TEXT NOT NULL,
  status ENUM('active','cancelled') NOT NULL DEFAULT 'active',
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_overtime_identity_override_source_unique (batch_id, source_sheet, name_row),
  KEY outsource_overtime_identity_override_worker_index (revised_worker_no),
  CONSTRAINT outsource_overtime_identity_override_batch_fk FOREIGN KEY (batch_id) REFERENCES outsource_overtime_review_batches (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_overtime_review_details (
  id BIGINT NOT NULL AUTO_INCREMENT,
  batch_id BIGINT NOT NULL,
  source_sheet VARCHAR(180) NOT NULL,
  source_row INT NOT NULL,
  sequence_no INT NULL,
  source_name VARCHAR(180) NOT NULL,
  raw_worker_no VARCHAR(60) NOT NULL DEFAULT '',
  resolved_worker_no VARCHAR(60) NOT NULL DEFAULT '',
  worker_id INT NULL,
  salary_base DECIMAL(16,2) NOT NULL DEFAULT 0,
  position VARCHAR(120) NOT NULL DEFAULT '',
  overtime_date DATE NOT NULL,
  day_flag VARCHAR(80) NOT NULL DEFAULT '',
  start_time TIME NULL,
  end_time TIME NULL,
  actual_hours DECIMAL(8,2) NOT NULL DEFAULT 0,
  paid_hours DECIMAL(8,2) NOT NULL DEFAULT 0,
  first_hours DECIMAL(8,2) NOT NULL DEFAULT 0,
  next_hours DECIMAL(8,2) NOT NULL DEFAULT 0,
  coefficient_hours DECIMAL(8,2) NOT NULL DEFAULT 0,
  special_hours DECIMAL(8,2) NOT NULL DEFAULT 0,
  excess_hours DECIMAL(8,2) NOT NULL DEFAULT 0,
  meal_amount DECIMAL(16,2) NOT NULL DEFAULT 0,
  funding_source VARCHAR(60) NOT NULL DEFAULT '',
  source_payload LONGTEXT NULL,
  raw_punch_id BIGINT NULL,
  reference_status ENUM('pending','matched','raw_not_found','missing_worker_no','identity_conflict','multiple_raw_rows') NOT NULL DEFAULT 'pending',
  linked_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_overtime_review_detail_row_unique (batch_id, source_sheet, source_row),
  KEY outsource_overtime_review_detail_worker_index (worker_id),
  KEY outsource_overtime_review_detail_date_index (overtime_date),
  KEY outsource_overtime_review_detail_raw_index (raw_punch_id),
  KEY outsource_overtime_review_detail_status_index (reference_status),
  CONSTRAINT outsource_overtime_review_detail_batch_fk FOREIGN KEY (batch_id) REFERENCES outsource_overtime_review_batches (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT outsource_overtime_review_detail_worker_fk FOREIGN KEY (worker_id) REFERENCES outsource_workers (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT outsource_overtime_review_detail_raw_fk FOREIGN KEY (raw_punch_id) REFERENCES outsource_attendance_raw_punches (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_attendance_reconciliation_corrections (
  id BIGINT NOT NULL AUTO_INCREMENT,
  review_detail_id BIGINT NOT NULL,
  batch_id BIGINT NOT NULL,
  worker_id INT NULL,
  raw_punch_id BIGINT NULL,
  reference_status ENUM('pending','matched','raw_not_found','missing_worker_no','identity_conflict','multiple_raw_rows') NOT NULL DEFAULT 'pending',
  status ENUM('reconciled','needs_review') NOT NULL DEFAULT 'needs_review',
  reason TEXT NOT NULL,
  evidence_reference VARCHAR(255) NOT NULL,
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_attendance_recon_detail_unique (review_detail_id),
  KEY outsource_attendance_recon_batch_index (batch_id),
  KEY outsource_attendance_recon_raw_index (raw_punch_id),
  KEY outsource_attendance_recon_status_index (status, reference_status),
  CONSTRAINT outsource_attendance_recon_detail_fk FOREIGN KEY (review_detail_id) REFERENCES outsource_overtime_review_details (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT outsource_attendance_recon_batch_fk FOREIGN KEY (batch_id) REFERENCES outsource_overtime_review_batches (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT outsource_attendance_recon_worker_fk FOREIGN KEY (worker_id) REFERENCES outsource_workers (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT outsource_attendance_recon_raw_fk FOREIGN KEY (raw_punch_id) REFERENCES outsource_attendance_raw_punches (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_pay_components (
  id INT NOT NULL AUTO_INCREMENT,
  code VARCHAR(60) NOT NULL,
  name VARCHAR(160) NOT NULL,
  type ENUM('earning','deduction') NOT NULL DEFAULT 'earning',
  default_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  taxable TINYINT(1) NOT NULL DEFAULT 0,
  bpjs TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('aktif','nonaktif') NOT NULL DEFAULT 'aktif',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_pay_components_code_unique (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_employee_salaries (
  id INT NOT NULL AUTO_INCREMENT,
  worker_id INT NOT NULL,
  pay_component_id INT NOT NULL,
  amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  type ENUM('earning','deduction') NOT NULL DEFAULT 'earning',
  effective_date DATE NULL,
  notes VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY outsource_employee_salaries_worker_index (worker_id),
  KEY outsource_employee_salaries_component_index (pay_component_id),
  CONSTRAINT outsource_employee_salaries_worker_fk
    FOREIGN KEY (worker_id) REFERENCES outsource_workers (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT outsource_employee_salaries_component_fk
    FOREIGN KEY (pay_component_id) REFERENCES outsource_pay_components (id)
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_payroll_tax_settings (
  id INT NOT NULL AUTO_INCREMENT,
  bpjs_kes_percent DECIMAL(6,2) NOT NULL DEFAULT 1.00,
  bpjs_tk_percent DECIMAL(6,2) NOT NULL DEFAULT 2.00,
  pph21_percent DECIMAL(6,2) NOT NULL DEFAULT 5.00,
  ptkp_tk0 DECIMAL(14,2) NOT NULL DEFAULT 54000000,
  ptkp_k0 DECIMAL(14,2) NOT NULL DEFAULT 58500000,
  ptkp_child DECIMAL(14,2) NOT NULL DEFAULT 4500000,
  ptkp_max_children INT NOT NULL DEFAULT 3,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_payrolls (
  id INT NOT NULL AUTO_INCREMENT,
  payroll_no VARCHAR(60) NOT NULL,
  worker_id INT NOT NULL,
  period_month CHAR(7) NOT NULL,
  salary_date DATE NULL,
  salary_base DECIMAL(14,2) NOT NULL DEFAULT 0,
  overtime_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  gross_income DECIMAL(14,2) NOT NULL DEFAULT 0,
  deduction_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  bpjs_kes DECIMAL(14,2) NOT NULL DEFAULT 0,
  bpjs_tk DECIMAL(14,2) NOT NULL DEFAULT 0,
  pph21 DECIMAL(14,2) NOT NULL DEFAULT 0,
  net_salary DECIMAL(14,2) NOT NULL DEFAULT 0,
  status ENUM('draft','approved','paid','void') NOT NULL DEFAULT 'draft',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_payrolls_worker_period_unique (worker_id, period_month),
  UNIQUE KEY outsource_payrolls_no_unique (payroll_no),
  KEY outsource_payrolls_period_index (period_month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_tax_pph21_logs (
  id INT NOT NULL AUTO_INCREMENT,
  payroll_id INT NOT NULL,
  worker_id INT NOT NULL,
  period_month CHAR(7) NOT NULL,
  gross_income DECIMAL(14,2) NOT NULL DEFAULT 0,
  annualized_income DECIMAL(14,2) NOT NULL DEFAULT 0,
  ptkp_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  taxable_income DECIMAL(14,2) NOT NULL DEFAULT 0,
  bpjs_kes DECIMAL(14,2) NOT NULL DEFAULT 0,
  bpjs_tk DECIMAL(14,2) NOT NULL DEFAULT 0,
  pph21_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  calculation TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY outsource_tax_logs_payroll_index (payroll_id),
  KEY outsource_tax_logs_worker_index (worker_id),
  KEY outsource_tax_logs_period_index (period_month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_payroll_details (
  id INT NOT NULL AUTO_INCREMENT,
  payroll_id INT NOT NULL,
  component_code VARCHAR(60) NOT NULL,
  component_name VARCHAR(160) NOT NULL,
  component_type ENUM('earning','deduction') NOT NULL DEFAULT 'earning',
  amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY outsource_payroll_details_payroll_index (payroll_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_billings (
  id INT NOT NULL AUTO_INCREMENT,
  billing_no VARCHAR(60) NOT NULL,
  period_month CHAR(7) NOT NULL,
  customer_name VARCHAR(180) NOT NULL DEFAULT 'Internal CKB',
  total_workers INT NOT NULL DEFAULT 0,
  payroll_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  management_fee DECIMAL(14,2) NOT NULL DEFAULT 0,
  tax_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  status ENUM('draft','sent','paid','void') NOT NULL DEFAULT 'draft',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_billings_no_unique (billing_no),
  UNIQUE KEY outsource_billings_period_unique (period_month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_billing_details (
  id INT NOT NULL AUTO_INCREMENT,
  billing_id INT NOT NULL,
  payroll_id INT NULL,
  worker_id INT NOT NULL,
  worker_name VARCHAR(180) NOT NULL,
  amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY outsource_billing_details_billing_index (billing_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_approval_requests (
  id INT NOT NULL AUTO_INCREMENT,
  document_type ENUM('overtime','payroll','billing') NOT NULL,
  document_id INT NOT NULL,
  document_no VARCHAR(80) NOT NULL,
  period_month CHAR(7) NOT NULL,
  current_stage ENUM('atasan','pengurus','comben','final_pengurus','done') NOT NULL DEFAULT 'atasan',
  status ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
  submitted_by INT NULL,
  decided_by INT NULL,
  notes TEXT NULL,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  decided_at DATETIME NULL,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_approval_document_unique (document_type, document_id),
  KEY outsource_approval_status_index (status),
  KEY outsource_approval_period_index (period_month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS outsource_approval_steps (
  id INT NOT NULL AUTO_INCREMENT,
  approval_request_id INT NOT NULL,
  stage ENUM('atasan','pengurus','comben','final_pengurus') NOT NULL,
  stage_label VARCHAR(120) NOT NULL,
  status ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
  approver_user_id INT NULL,
  notes VARCHAR(255) NOT NULL DEFAULT '',
  acted_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY outsource_approval_stage_unique (approval_request_id, stage),
  KEY outsource_approval_steps_request_index (approval_request_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO departments (name, status)
SELECT 'Operasional', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Operasional');

INSERT INTO departments (name, status)
SELECT 'Finance', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Finance');

INSERT INTO departments (name, status)
SELECT 'Human Capital', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Human Capital');

INSERT INTO departments (name, status)
SELECT 'General Affairs', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'General Affairs');

INSERT INTO branches (name, status)
SELECT 'Kantor Pusat', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM branches WHERE name = 'Kantor Pusat');

INSERT INTO branches (name, status)
SELECT 'Cabang Jakarta', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM branches WHERE name = 'Cabang Jakarta');

INSERT INTO branches (name, status)
SELECT 'Cabang Tangerang', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM branches WHERE name = 'Cabang Tangerang');

INSERT INTO outsource_service_types (name, code, status)
SELECT 'Driver', 'DRIVER', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM outsource_service_types WHERE code = 'DRIVER');

INSERT INTO outsource_service_types (name, code, status)
SELECT 'Office Boy', 'OB', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM outsource_service_types WHERE code = 'OB');

INSERT INTO outsource_overtime_rules
  (source_rule_id, position, start_hour, end_hour, delay_start_hour, first_hours_limit, first_multiplier, next_hours_limit, next_multiplier, extra_flat_rate, max_daily_hours, max_weekly_hours, holiday_multiplier, transport, min_hour_transport, min_hour_transport_holiday, status, notes)
SELECT 1, 'DRIVER', '07:00:00', '08:00:00', 0, 1, 1.50, 3, 2.00, 10000, 4, 18, 2, 0, NULL, 0, 'aktif', 'Import referensi ckbpayroll.overtime_rules window pagi.'
WHERE NOT EXISTS (SELECT 1 FROM outsource_overtime_rules WHERE source_rule_id = 1);

INSERT INTO outsource_overtime_rules
  (source_rule_id, position, start_hour, end_hour, delay_start_hour, first_hours_limit, first_multiplier, next_hours_limit, next_multiplier, extra_flat_rate, max_daily_hours, max_weekly_hours, holiday_multiplier, transport, min_hour_transport, min_hour_transport_holiday, status, notes)
SELECT 2, 'DRIVER', '17:00:00', '23:59:59', 0, 1, 1.50, 3, 2.00, 10000, 4, 18, 2, 10000, 3, 4, 'aktif', 'Import referensi ckbpayroll.overtime_rules window sore.'
WHERE NOT EXISTS (SELECT 1 FROM outsource_overtime_rules WHERE source_rule_id = 2);

INSERT INTO outsource_overtime_rules
  (source_rule_id, position, start_hour, end_hour, delay_start_hour, first_hours_limit, first_multiplier, next_hours_limit, next_multiplier, extra_flat_rate, max_daily_hours, max_weekly_hours, holiday_multiplier, transport, min_hour_transport, min_hour_transport_holiday, status, notes)
SELECT 3, 'STAFF', '17:30:00', '23:59:59', 0, 1, 1.50, 3, 2.00, 10000, 4, 18, 2, 15000, 3, 4, 'aktif', 'Import referensi ckbpayroll.overtime_rules staff.'
WHERE NOT EXISTS (SELECT 1 FROM outsource_overtime_rules WHERE source_rule_id = 3);

INSERT INTO outsource_overtime_rules
  (source_rule_id, position, start_hour, end_hour, delay_start_hour, first_hours_limit, first_multiplier, next_hours_limit, next_multiplier, extra_flat_rate, max_daily_hours, max_weekly_hours, holiday_multiplier, transport, min_hour_transport, min_hour_transport_holiday, status, notes)
SELECT 4, 'DRIVER2', '17:00:00', '23:59:59', 0, 1, 1.50, 2, 2.00, 10000, 4, 18, 2, 10000, 3, 4, 'aktif', 'Import referensi ckbpayroll.overtime_rules DRIVER2 window sore.'
WHERE NOT EXISTS (SELECT 1 FROM outsource_overtime_rules WHERE source_rule_id = 4);

INSERT INTO outsource_overtime_rules
  (source_rule_id, position, start_hour, end_hour, delay_start_hour, first_hours_limit, first_multiplier, next_hours_limit, next_multiplier, extra_flat_rate, max_daily_hours, max_weekly_hours, holiday_multiplier, transport, min_hour_transport, min_hour_transport_holiday, status, notes)
SELECT 5, 'DRIVER2', '07:00:00', '08:00:00', 0, 1, 1.50, 2, 2.00, 10000, 4, 18, 2, 0, NULL, 0, 'aktif', 'Import referensi ckbpayroll.overtime_rules DRIVER2 window pagi.'
WHERE NOT EXISTS (SELECT 1 FROM outsource_overtime_rules WHERE source_rule_id = 5);

INSERT INTO outsource_payroll_tax_settings
  (bpjs_kes_percent, bpjs_tk_percent, pph21_percent, ptkp_tk0, ptkp_k0, ptkp_child, ptkp_max_children, notes)
SELECT 1.00, 2.00, 5.00, 54000000, 58500000, 4500000, 3, 'Default MVP. Sesuaikan dengan kebijakan koperasi/perusahaan sebelum payroll final.'
WHERE NOT EXISTS (SELECT 1 FROM outsource_payroll_tax_settings);

INSERT INTO page_sections (page, section, title, summary, image_url, status, sort_order)
SELECT 'Home', 'Hero', 'Koperasi Web App untuk simpan pinjam, produk, dan layanan tenaga.', 'Project clean CKB2026 menghadirkan landing page resmi, dashboard anggota, simpan pinjam, produk koperasi, serta jasa outsource driver dan OB.', '/images/hero-koperasi.jpg', 'Tayang', 1
WHERE NOT EXISTS (SELECT 1 FROM page_sections WHERE page = 'Home' AND section = 'Hero');

INSERT INTO page_sections (page, section, title, summary, image_url, status, sort_order)
SELECT 'Tentang', 'Profil Badan Usaha', 'Koperasi internal untuk kesejahteraan karyawan.', 'Koperasi dikelola mandiri oleh admin dan pengurus, tanpa integrasi HRD. Semua karyawan perusahaan menjadi anggota koperasi.', '/images/logo-depan-ckb.jpg', 'Review', 2
WHERE NOT EXISTS (SELECT 1 FROM page_sections WHERE page = 'Tentang' AND section = 'Profil Badan Usaha');

INSERT INTO page_sections (page, section, title, summary, image_url, status, sort_order)
SELECT 'Layanan', 'Simpan Pinjam', 'Simpanan, pinjaman, angsuran, dan laporan dasar', 'Modul core koperasi mengikuti PRD: master anggota, simpanan pokok/wajib/sukarela, pinjaman dasar, angsuran, laporan, import Excel, dan audit log.', '/images/simpan-pinjam-detail.png', 'Tayang', 3
WHERE NOT EXISTS (SELECT 1 FROM page_sections WHERE page = 'Layanan' AND section = 'Simpan Pinjam');

INSERT INTO product_categories (name, status)
SELECT 'Buah Segar', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM product_categories WHERE name = 'Buah Segar');

INSERT INTO product_categories (name, status)
SELECT 'Elektronik dan Kendaraan', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM product_categories WHERE name = 'Elektronik dan Kendaraan');

INSERT INTO products (category_id, sku, name, description, price, stock, minimum_stock, unit, status, image_url)
SELECT c.id, 'ALP-MTG', 'Buah Alpukat Mentega', 'Alpukat matang pilihan untuk anggota koperasi. Pemesanan dapat diambil di koperasi.', 28000, 35, 10, 'kg', 'Tayang', '/images/pasar-murah-ckb.jpg'
FROM product_categories c
WHERE c.name = 'Buah Segar'
AND NOT EXISTS (SELECT 1 FROM products WHERE name = 'Buah Alpukat Mentega');

INSERT INTO products (category_id, sku, name, description, price, stock, minimum_stock, unit, status, image_url)
SELECT c.id, 'YAD-MTR', 'Motor Listrik Yadea', 'Contoh produk konsinyasi atau program cicilan anggota. Harga dan skema perlu dikonfirmasi pengurus.', 18500000, 3, 2, 'unit', 'Tayang', '/images/pasar-murah-ckb.jpg'
FROM product_categories c
WHERE c.name = 'Elektronik dan Kendaraan'
AND NOT EXISTS (SELECT 1 FROM products WHERE name = 'Motor Listrik Yadea');
