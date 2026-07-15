<?php

declare(strict_types=1);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function db(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $pdo = new PDO(
        'mysql:host=127.0.0.1;port=3306;dbname=ckbweb;charset=utf8mb4',
        'root',
        '',
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );

    return $pdo;
}

function legacyPayrollDb(): ?PDO
{
    static $pdo = false;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    if ($pdo === null) {
        return null;
    }

    try {
        $pdo = new PDO(
            'mysql:host=127.0.0.1;port=3306;dbname=ckbpayroll;charset=utf8mb4',
            'root',
            '',
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            ]
        );
    } catch (Throwable $e) {
        $pdo = null;
    }

    return $pdo instanceof PDO ? $pdo : null;
}

function jsonResponse($payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function csvResponse(string $filename, array $headers, array $rows): void
{
    http_response_code(200);
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="' . $filename . '"');

    $output = fopen('php://output', 'w');
    fputcsv($output, $headers);
    foreach ($rows as $row) {
        fputcsv($output, $row);
    }
    fclose($output);
    exit;
}

function htmlResponse(string $html): void
{
    http_response_code(200);
    header('Content-Type: text/html; charset=utf-8');
    echo $html;
    exit;
}

function e($value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

function rupiah($value): string
{
    return 'Rp ' . number_format((float) $value, 0, ',', '.');
}

function printPage(string $title, string $body): string
{
    return '<!doctype html><html><head><meta charset="utf-8"><title>' . e($title) . '</title><style>
        body{font-family:Arial,sans-serif;margin:28px;color:#111827}
        h1{font-size:22px;margin:0 0 6px}
        h2{font-size:16px;margin:22px 0 8px}
        .meta{color:#6b7280;font-size:12px;margin-bottom:18px}
        table{width:100%;border-collapse:collapse;margin-top:10px}
        th,td{border:1px solid #d1d5db;padding:7px 8px;font-size:12px;text-align:left}
        th{background:#f3f4f6}
        .right{text-align:right}
        .summary{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:16px 0}
        .box{border:1px solid #d1d5db;padding:10px}
        .sign{display:grid;grid-template-columns:repeat(3,1fr);gap:30px;margin-top:48px;text-align:center}
        .line{border-top:1px solid #111827;padding-top:6px;margin-top:64px}
        @media print{button{display:none}body{margin:16px}}
    </style></head><body><button onclick="window.print()">Cetak</button><h1>' . e($title) . '</h1><p class="meta">CKB2026 - dicetak ' . e(date('Y-m-d H:i:s')) . '</p>' . $body . '</body></html>';
}

function input(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }

    $data = json_decode($raw, true);
    if (!is_array($data)) {
        jsonResponse(['message' => 'Payload JSON tidak valid.'], 422);
    }

    return $data;
}

function requireFields(array $data, array $fields): void
{
    foreach ($fields as $field) {
        if (!array_key_exists($field, $data) || trim((string) $data[$field]) === '') {
            jsonResponse(['message' => "Field {$field} wajib diisi."], 422);
        }
    }
}

function tableExists(string $table): bool
{
    $stmt = db()->prepare(
        'SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.TABLES
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?'
    );
    $stmt->execute([$table]);

    return (int) $stmt->fetch()['total'] > 0;
}

function ensureColumn(string $table, string $column, string $definition): void
{
    $stmt = db()->prepare(
        'SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?'
    );
    $stmt->execute([$table, $column]);

    if ((int) $stmt->fetch()['total'] === 0) {
        db()->exec("ALTER TABLE {$table} ADD COLUMN {$column} {$definition}");
    }
}

function ensureNullableColumn(string $table, string $column, string $definition): void
{
    $stmt = db()->prepare(
        'SELECT IS_NULLABLE
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?'
    );
    $stmt->execute([$table, $column]);
    $row = $stmt->fetch();
    if ($row && $row['IS_NULLABLE'] !== 'YES') {
        db()->exec("ALTER TABLE {$table} MODIFY COLUMN {$column} {$definition} NULL");
    }
}

function ensureIndex(string $table, string $index, string $definition): void
{
    $stmt = db()->prepare(
        'SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?'
    );
    $stmt->execute([$table, $index]);
    if ((int) $stmt->fetch()['total'] === 0) {
        db()->exec("ALTER TABLE {$table} ADD {$definition}");
    }
}

function recordAudit(string $module, string $action, string $entityType, int $entityId, ?int $userId, array $payload = []): void
{
    if (!tableExists('audit_logs')) {
        return;
    }

    db()->prepare(
        'INSERT INTO audit_logs (module, action, entity_type, entity_id, user_id, payload)
         VALUES (?, ?, ?, ?, ?, ?)'
    )->execute([
        $module,
        $action,
        $entityType,
        $entityId,
        $userId,
        json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
    ]);
}

function bearerToken(): string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (stripos($header, 'Bearer ') !== 0) {
        return trim((string) ($_GET['token'] ?? ''));
    }

    return trim(substr($header, 7));
}

function ensureAuthSchema(): void
{
    static $ready = false;

    if ($ready) {
        return;
    }

    db()->exec(
        'CREATE TABLE IF NOT EXISTS users (
            id INT NOT NULL AUTO_INCREMENT,
            name VARCHAR(160) NOT NULL,
            email VARCHAR(190) NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            role VARCHAR(60) NOT NULL DEFAULT "member",
            status ENUM("ACTIVE","INACTIVE") NOT NULL DEFAULT "ACTIVE",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY users_email_unique (email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS user_tokens (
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    seedUser('Admin Koperasi', 'admin@ckb.local', 'admin123', 'admin');
    seedUser('Admin Alias', 'admin', 'car', 'admin');
    seedUser('Atasan Demo', 'atasan@ckb.local', 'atasan123', 'atasan');
    seedUser('Pengurus Demo', 'pengurus@ckb.local', 'pengurus123', 'pengurus');
    seedUser('Comben Demo', 'comben@ckb.local', 'comben123', 'comben');
    seedUser('Anggota Demo', 'anggota@ckb.local', 'anggota123', 'member');

    $ready = true;
}

function seedUser(string $name, string $email, string $password, string $role): void
{
    $stmt = db()->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);

    if ($stmt->fetch()) {
        return;
    }

    $insert = db()->prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)');
    $insert->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT), $role]);
}

function userPayload(array $user): array
{
    return [
        'id' => (int) $user['id'],
        'name' => $user['name'],
        'email' => $user['email'],
        'role' => $user['role'],
    ];
}

function currentUser(): ?array
{
    ensureAuthSchema();

    $token = bearerToken();
    if ($token === '') {
        return null;
    }

    $stmt = db()->prepare(
        'SELECT u.id, u.name, u.email, u.role
         FROM user_tokens t
         JOIN users u ON u.id = t.user_id
         WHERE t.token_hash = ? AND t.expires_at > NOW() AND u.status = "ACTIVE"
         LIMIT 1'
    );
    $stmt->execute([hash('sha256', $token)]);
    $user = $stmt->fetch();

    return $user ?: null;
}

function requireAuth(): array
{
    $user = currentUser();
    if (!$user) {
        jsonResponse(['message' => 'Sesi login tidak valid. Silakan login kembali.'], 401);
    }

    return $user;
}

function requireRole(array $roles): array
{
    $user = requireAuth();
    if (!in_array((string) $user['role'], $roles, true)) {
        jsonResponse(['message' => 'Akun tidak memiliki akses untuk aksi ini.'], 403);
    }

    return $user;
}

function approvalStaffRoles(): array
{
    return ['atasan', 'pengurus', 'comben'];
}

function adminLikeRoles(): array
{
    return array_merge(['admin', 'super_admin'], approvalStaffRoles());
}

function isAdminLikeRole(string $role): bool
{
    return in_array($role, adminLikeRoles(), true);
}

function approvalRolesForStage(string $stage): array
{
    switch ($stage) {
        case 'atasan':
            return ['atasan', 'admin', 'super_admin'];
        case 'pengurus':
        case 'final_pengurus':
            return ['pengurus', 'admin', 'super_admin'];
        case 'comben':
            return ['comben', 'admin', 'super_admin'];
        default:
            return ['admin', 'super_admin'];
    }
}

function ensureMemberSchema(): void
{
    static $ready = false;

    if ($ready) {
        return;
    }

    db()->exec(
        'CREATE TABLE IF NOT EXISTS departments (
            id INT NOT NULL AUTO_INCREMENT,
            name VARCHAR(120) NOT NULL,
            status ENUM("ACTIVE","INACTIVE") NOT NULL DEFAULT "ACTIVE",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY departments_name_unique (name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS branches (
            id INT NOT NULL AUTO_INCREMENT,
            name VARCHAR(120) NOT NULL,
            status ENUM("ACTIVE","INACTIVE") NOT NULL DEFAULT "ACTIVE",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY branches_name_unique (name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS members (
            id INT NOT NULL AUTO_INCREMENT,
            member_no VARCHAR(60) NOT NULL,
            employee_no VARCHAR(60) NOT NULL DEFAULT "",
            name VARCHAR(180) NOT NULL,
            department VARCHAR(120) NOT NULL DEFAULT "",
            branch VARCHAR(120) NOT NULL DEFAULT "",
            position VARCHAR(120) NOT NULL DEFAULT "",
            join_date DATE NULL,
            membership_date DATE NULL,
            phone VARCHAR(60) NOT NULL DEFAULT "",
            email VARCHAR(190) NOT NULL DEFAULT "",
            address TEXT NULL,
            employee_status ENUM("aktif","resign","pensiun","meninggal","mutasi","nonaktif") NOT NULL DEFAULT "aktif",
            member_status ENUM("belum_aktif","aktif","nonaktif","keluar","diblokir") NOT NULL DEFAULT "aktif",
            notes TEXT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY members_member_no_unique (member_no),
            KEY members_name_index (name),
            KEY members_status_index (member_status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS import_batches (
            id INT NOT NULL AUTO_INCREMENT,
            import_type VARCHAR(80) NOT NULL,
            total_rows INT NOT NULL DEFAULT 0,
            success_rows INT NOT NULL DEFAULT 0,
            failed_rows INT NOT NULL DEFAULT 0,
            notes VARCHAR(255) DEFAULT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS import_errors (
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    ensureLookupValue('departments', 'Operasional');
    ensureLookupValue('departments', 'Finance');
    ensureLookupValue('departments', 'Human Capital');
    ensureLookupValue('departments', 'General Affairs');
    ensureLookupValue('branches', 'Kantor Pusat');
    ensureLookupValue('branches', 'Cabang Jakarta');
    ensureLookupValue('branches', 'Cabang Tangerang');

    seedMember([
        'member_no' => 'CKB-0001',
        'employee_no' => 'EMP-0001',
        'name' => 'Anggota Demo',
        'department' => 'Operasional',
        'branch' => 'Kantor Pusat',
        'position' => 'Staff',
        'phone' => '081200000001',
        'email' => 'anggota@ckb.local',
        'member_status' => 'aktif',
    ]);

    seedMember([
        'member_no' => 'CKB-0002',
        'employee_no' => 'EMP-0002',
        'name' => 'Budi Santoso',
        'department' => 'Finance',
        'branch' => 'Kantor Pusat',
        'position' => 'Supervisor',
        'phone' => '081200000002',
        'email' => 'budi.santoso@ckb.local',
        'member_status' => 'aktif',
    ]);

    seedMember([
        'member_no' => '001981',
        'employee_no' => '3237',
        'name' => 'Raka Handaya',
        'department' => 'Operasional',
        'branch' => 'Kantor Pusat',
        'position' => 'Golongan 08',
        'email' => 'raka.handaya@demo.local',
        'employee_status' => 'aktif',
        'member_status' => 'aktif',
        'notes' => 'Data contoh demo simpanan, bukan data pribadi.',
    ]);

    $ready = true;
}

function ensureLookupValue(string $table, string $name): void
{
    if (!in_array($table, ['departments', 'branches'], true) || trim($name) === '') {
        return;
    }

    $stmt = db()->prepare("SELECT id FROM {$table} WHERE name = ? LIMIT 1");
    $stmt->execute([$name]);

    if ($stmt->fetch()) {
        return;
    }

    $insert = db()->prepare("INSERT INTO {$table} (name, status) VALUES (?, 'ACTIVE')");
    $insert->execute([$name]);
}

function seedMember(array $data): void
{
    $stmt = db()->prepare('SELECT id FROM members WHERE member_no = ? LIMIT 1');
    $stmt->execute([$data['member_no']]);

    if ($stmt->fetch()) {
        return;
    }

    saveMember($data);
}

function memberPayload(array $data): array
{
    return [
        'member_no' => trim((string) ($data['member_no'] ?? '')),
        'employee_no' => trim((string) ($data['employee_no'] ?? '')),
        'name' => trim((string) ($data['name'] ?? '')),
        'department' => trim((string) ($data['department'] ?? '')),
        'branch' => trim((string) ($data['branch'] ?? '')),
        'position' => trim((string) ($data['position'] ?? '')),
        'join_date' => normalizeDate($data['join_date'] ?? null),
        'membership_date' => normalizeDate($data['membership_date'] ?? null),
        'phone' => trim((string) ($data['phone'] ?? '')),
        'email' => trim((string) ($data['email'] ?? '')),
        'address' => trim((string) ($data['address'] ?? '')),
        'employee_status' => $data['employee_status'] ?? 'aktif',
        'member_status' => $data['member_status'] ?? 'aktif',
        'notes' => trim((string) ($data['notes'] ?? '')),
    ];
}

function normalizeDate($value): ?string
{
    $value = trim((string) ($value ?? ''));
    if ($value === '' || $value === '0000-00-00') {
        return null;
    }

    $timestamp = strtotime($value);
    if ($timestamp === false) {
        return null;
    }

    return date('Y-m-d', $timestamp);
}

function normalizeTimeValue($value): ?string
{
    $value = trim((string) ($value ?? ''));
    if ($value === '') {
        return null;
    }

    $timestamp = strtotime($value);
    if ($timestamp === false) {
        return null;
    }

    return date('H:i:s', $timestamp);
}

function saveMember(array $data, ?int $id = null): int
{
    $payload = memberPayload($data);
    foreach (['member_no', 'name'] as $field) {
        if (trim((string) $payload[$field]) === '') {
            throw new InvalidArgumentException("Field {$field} wajib diisi.");
        }
    }

    ensureLookupValue('departments', $payload['department']);
    ensureLookupValue('branches', $payload['branch']);

    if ($id === null) {
        $stmt = db()->prepare(
            'INSERT INTO members
             (member_no, employee_no, name, department, branch, position, join_date, membership_date, phone, email, address, employee_status, member_status, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $payload['member_no'],
            $payload['employee_no'],
            $payload['name'],
            $payload['department'],
            $payload['branch'],
            $payload['position'],
            $payload['join_date'],
            $payload['membership_date'],
            $payload['phone'],
            $payload['email'],
            $payload['address'],
            $payload['employee_status'],
            $payload['member_status'],
            $payload['notes'],
        ]);

        return (int) db()->lastInsertId();
    }

    $stmt = db()->prepare(
        'UPDATE members
         SET member_no = ?, employee_no = ?, name = ?, department = ?, branch = ?, position = ?, join_date = ?,
             membership_date = ?, phone = ?, email = ?, address = ?, employee_status = ?, member_status = ?, notes = ?, updated_at = NOW()
         WHERE id = ?'
    );
    $stmt->execute([
        $payload['member_no'],
        $payload['employee_no'],
        $payload['name'],
        $payload['department'],
        $payload['branch'],
        $payload['position'],
        $payload['join_date'],
        $payload['membership_date'],
        $payload['phone'],
        $payload['email'],
        $payload['address'],
        $payload['employee_status'],
        $payload['member_status'],
        $payload['notes'],
        $id,
    ]);

    return $id;
}

function ensureOutsourceSchema(): void
{
    static $ready = false;

    if ($ready) {
        return;
    }

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_service_types (
            id INT NOT NULL AUTO_INCREMENT,
            name VARCHAR(120) NOT NULL,
            code VARCHAR(40) NOT NULL,
            status ENUM("ACTIVE","INACTIVE") NOT NULL DEFAULT "ACTIVE",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_service_types_code_unique (code),
            UNIQUE KEY outsource_service_types_name_unique (name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_workers (
            id INT NOT NULL AUTO_INCREMENT,
            source_employee_id BIGINT NULL,
            worker_no VARCHAR(60) NOT NULL,
            nik VARCHAR(60) NOT NULL DEFAULT "",
            name VARCHAR(180) NOT NULL,
            service_type_id INT NOT NULL,
            position VARCHAR(120) NOT NULL DEFAULT "",
            division VARCHAR(120) NOT NULL DEFAULT "",
            npwp VARCHAR(60) NOT NULL DEFAULT "",
            bpjs_kes VARCHAR(60) NOT NULL DEFAULT "",
            bpjs_tk VARCHAR(60) NOT NULL DEFAULT "",
            tax_method VARCHAR(40) NOT NULL DEFAULT "",
            marital_status VARCHAR(20) NOT NULL DEFAULT "",
            children INT NOT NULL DEFAULT 0,
            phone VARCHAR(60) NOT NULL DEFAULT "",
            address TEXT NULL,
            join_date DATE NULL,
            end_contract DATE NULL,
            salary_base DECIMAL(14,2) NOT NULL DEFAULT 0,
            status ENUM("aktif","nonaktif","resign","habis_kontrak") NOT NULL DEFAULT "aktif",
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    ensureColumn('outsource_workers', 'source_employee_id', 'BIGINT NULL');
    ensureColumn('outsource_workers', 'npwp', 'VARCHAR(60) NOT NULL DEFAULT ""');
    ensureColumn('outsource_workers', 'bpjs_kes', 'VARCHAR(60) NOT NULL DEFAULT ""');
    ensureColumn('outsource_workers', 'bpjs_tk', 'VARCHAR(60) NOT NULL DEFAULT ""');
    ensureColumn('outsource_workers', 'tax_method', 'VARCHAR(40) NOT NULL DEFAULT ""');
    ensureColumn('outsource_workers', 'marital_status', 'VARCHAR(20) NOT NULL DEFAULT ""');
    ensureColumn('outsource_workers', 'children', 'INT NOT NULL DEFAULT 0');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_assignments (
            id INT NOT NULL AUTO_INCREMENT,
            worker_id INT NOT NULL,
            location VARCHAR(180) NOT NULL,
            unit VARCHAR(120) NOT NULL DEFAULT "",
            supervisor VARCHAR(120) NOT NULL DEFAULT "",
            start_date DATE NULL,
            end_date DATE NULL,
            status ENUM("aktif","selesai","dibatalkan") NOT NULL DEFAULT "aktif",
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_attendances (
            id INT NOT NULL AUTO_INCREMENT,
            source_attendance_id BIGINT NULL,
            worker_id INT NOT NULL,
            attendance_date DATE NULL,
            clock_in TIME NULL,
            clock_out TIME NULL,
            approved TINYINT(1) NOT NULL DEFAULT 0,
            approved_by VARCHAR(60) NOT NULL DEFAULT "",
            source_table VARCHAR(80) NOT NULL DEFAULT "attendances",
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_attendance_import_batches (
            id INT NOT NULL AUTO_INCREMENT,
            file_name VARCHAR(255) NOT NULL,
            file_checksum CHAR(64) NOT NULL,
            period_month CHAR(7) NOT NULL,
            source_sheet VARCHAR(120) NOT NULL DEFAULT "Sheet1",
            source_rows INT NOT NULL DEFAULT 0,
            total_rows INT NOT NULL DEFAULT 0,
            complete_rows INT NOT NULL DEFAULT 0,
            exception_rows INT NOT NULL DEFAULT 0,
            mapped_rows INT NOT NULL DEFAULT 0,
            unmapped_rows INT NOT NULL DEFAULT 0,
            skipped_rows INT NOT NULL DEFAULT 0,
            status ENUM("processing","completed","failed") NOT NULL DEFAULT "processing",
            created_by INT NULL,
            notes TEXT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_attendance_batches_checksum_unique (file_checksum),
            KEY outsource_attendance_batches_period_index (period_month)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureColumn('outsource_attendance_import_batches', 'source_rows', 'INT NOT NULL DEFAULT 0');
    ensureColumn('outsource_attendance_import_batches', 'skipped_rows', 'INT NOT NULL DEFAULT 0');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_attendance_raw_punches (
            id BIGINT NOT NULL AUTO_INCREMENT,
            batch_id INT NOT NULL,
            source_sheet VARCHAR(120) NOT NULL,
            source_row INT NOT NULL,
            raw_worker_no VARCHAR(80) NOT NULL DEFAULT "",
            worker_id INT NULL,
            attendance_date DATE NULL,
            raw_in_label VARCHAR(20) NOT NULL DEFAULT "",
            raw_clock_in TIME NULL,
            raw_out_label VARCHAR(20) NOT NULL DEFAULT "",
            raw_clock_out TIME NULL,
            punch_status ENUM("complete","missing_in","missing_out","missing_both","invalid") NOT NULL DEFAULT "invalid",
            mapping_status ENUM("mapped","unmapped") NOT NULL DEFAULT "unmapped",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_attendance_raw_source_unique (batch_id, source_sheet, source_row),
            KEY outsource_attendance_raw_date_index (attendance_date),
            KEY outsource_attendance_raw_worker_index (worker_id),
            KEY outsource_attendance_raw_status_index (punch_status, mapping_status),
            CONSTRAINT outsource_attendance_raw_batch_fk
                FOREIGN KEY (batch_id) REFERENCES outsource_attendance_import_batches (id)
                ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT outsource_attendance_raw_worker_fk
                FOREIGN KEY (worker_id) REFERENCES outsource_workers (id)
                ON DELETE SET NULL ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_attendance_corrections (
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
            funding_source VARCHAR(60) NOT NULL DEFAULT "CKB",
            evidence_reference TEXT NULL,
            status ENUM("draft","submitted","approved","rejected","cancelled") NOT NULL DEFAULT "draft",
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
            CONSTRAINT outsource_attendance_corrections_raw_fk
                FOREIGN KEY (raw_punch_id) REFERENCES outsource_attendance_raw_punches (id)
                ON DELETE RESTRICT ON UPDATE CASCADE,
            CONSTRAINT outsource_attendance_corrections_worker_fk
                FOREIGN KEY (worker_id) REFERENCES outsource_workers (id)
                ON DELETE RESTRICT ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureColumn('outsource_attendance_corrections', 'actual_hours', 'DECIMAL(6,2) NOT NULL DEFAULT 0');
    ensureColumn('outsource_attendance_corrections', 'paid_hours', 'DECIMAL(6,2) NOT NULL DEFAULT 0');
    ensureColumn('outsource_attendance_corrections', 'daily_limit_overridden', 'TINYINT(1) NOT NULL DEFAULT 0');
    ensureColumn('outsource_attendance_corrections', 'limit_override_reason', 'TEXT NULL');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_attendance_correction_revisions (
            id BIGINT NOT NULL AUTO_INCREMENT,
            correction_id BIGINT NOT NULL,
            revision_no INT NOT NULL,
            action VARCHAR(40) NOT NULL,
            snapshot_json LONGTEXT NOT NULL,
            user_id INT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_attendance_revision_unique (correction_id, revision_no),
            CONSTRAINT outsource_attendance_revision_correction_fk
                FOREIGN KEY (correction_id) REFERENCES outsource_attendance_corrections (id)
                ON DELETE CASCADE ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_worker_identity_revisions (
            id BIGINT NOT NULL AUTO_INCREMENT,
            worker_id INT NOT NULL,
            worker_no VARCHAR(60) NOT NULL,
            previous_name VARCHAR(180) NOT NULL DEFAULT "",
            revised_name VARCHAR(180) NOT NULL,
            action ENUM("identity_confirmed","worker_created") NOT NULL DEFAULT "identity_confirmed",
            source_file VARCHAR(255) NOT NULL,
            source_checksum CHAR(64) NOT NULL,
            source_sheet VARCHAR(180) NOT NULL,
            source_row INT NOT NULL,
            created_by INT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_worker_identity_source_unique (worker_id, source_checksum, source_sheet, source_row),
            KEY outsource_worker_identity_worker_index (worker_id),
            CONSTRAINT outsource_worker_identity_worker_fk FOREIGN KEY (worker_id)
                REFERENCES outsource_workers (id) ON DELETE CASCADE ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_overtime_rules (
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
            status ENUM("aktif","nonaktif") NOT NULL DEFAULT "aktif",
            notes TEXT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_overtime_rules_source_unique (source_rule_id),
            KEY outsource_overtime_rules_position_index (position),
            KEY outsource_overtime_rules_status_index (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_holidays (
            id INT NOT NULL AUTO_INCREMENT,
            holiday_date DATE NOT NULL,
            name VARCHAR(180) NOT NULL,
            holiday_type VARCHAR(40) NOT NULL DEFAULT "national",
            applies_to_overtime TINYINT(1) NOT NULL DEFAULT 1,
            source VARCHAR(80) NOT NULL DEFAULT "manual",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_holidays_date_unique (holiday_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureColumn('outsource_holidays', 'holiday_type', 'VARCHAR(40) NOT NULL DEFAULT "national"');
    ensureColumn('outsource_holidays', 'applies_to_overtime', 'TINYINT(1) NOT NULL DEFAULT 1');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_overtimes (
            id INT NOT NULL AUTO_INCREMENT,
            attendance_id INT NULL,
            source_raw_punch_id BIGINT NULL,
            source_correction_id BIGINT NULL,
            source_type VARCHAR(40) NOT NULL DEFAULT "legacy_attendance",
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
            status ENUM("generated","approved","rejected") NOT NULL DEFAULT "generated",
            notes TEXT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_overtimes_attendance_unique (attendance_id),
            UNIQUE KEY outsource_overtimes_raw_unique (source_raw_punch_id),
            UNIQUE KEY outsource_overtimes_correction_unique (source_correction_id),
            KEY outsource_overtimes_worker_index (worker_id),
            KEY outsource_overtimes_period_index (period_month)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureNullableColumn('outsource_overtimes', 'attendance_id', 'INT');
    ensureColumn('outsource_overtimes', 'source_raw_punch_id', 'BIGINT NULL');
    ensureColumn('outsource_overtimes', 'source_correction_id', 'BIGINT NULL');
    ensureColumn('outsource_overtimes', 'source_type', 'VARCHAR(40) NOT NULL DEFAULT "legacy_attendance"');
    ensureColumn('outsource_overtimes', 'actual_hours', 'DECIMAL(6,2) NOT NULL DEFAULT 0');
    ensureColumn('outsource_overtimes', 'paid_hours', 'DECIMAL(6,2) NOT NULL DEFAULT 0');
    ensureColumn('outsource_overtimes', 'excess_hours', 'DECIMAL(6,2) NOT NULL DEFAULT 0');
    ensureColumn('outsource_overtimes', 'daily_limit_overridden', 'TINYINT(1) NOT NULL DEFAULT 0');
    ensureIndex('outsource_overtimes', 'outsource_overtimes_raw_unique', 'UNIQUE KEY outsource_overtimes_raw_unique (source_raw_punch_id)');
    ensureIndex('outsource_overtimes', 'outsource_overtimes_correction_unique', 'UNIQUE KEY outsource_overtimes_correction_unique (source_correction_id)');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_overtime_summaries (
            id INT NOT NULL AUTO_INCREMENT,
            worker_id INT NOT NULL,
            period_month CHAR(7) NOT NULL,
            total_days INT NOT NULL DEFAULT 0,
            total_hours DECIMAL(8,2) NOT NULL DEFAULT 0,
            overtime_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            transport_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            total_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            status ENUM("draft","approved","paid") NOT NULL DEFAULT "draft",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_overtime_summary_unique (worker_id, period_month),
            KEY outsource_overtime_summaries_period_index (period_month)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_overtime_review_batches (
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
            status ENUM("imported","validated","approved","cancelled") NOT NULL DEFAULT "imported",
            imported_by INT NULL,
            notes TEXT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_overtime_review_checksum_unique (file_checksum),
            KEY outsource_overtime_review_period_index (period_month)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_overtime_review_recipients (
            id BIGINT NOT NULL AUTO_INCREMENT,
            batch_id BIGINT NOT NULL,
            source_row INT NOT NULL,
            sequence_no INT NULL,
            source_name VARCHAR(180) NOT NULL,
            account_no VARCHAR(80) NOT NULL DEFAULT "",
            division VARCHAR(180) NOT NULL DEFAULT "",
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
            CONSTRAINT outsource_overtime_review_recipient_batch_fk FOREIGN KEY (batch_id)
                REFERENCES outsource_overtime_review_batches (id) ON DELETE CASCADE ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_overtime_review_identities (
            id BIGINT NOT NULL AUTO_INCREMENT,
            batch_id BIGINT NOT NULL,
            source_sheet VARCHAR(180) NOT NULL,
            name_row INT NOT NULL,
            id_row INT NULL,
            source_name VARCHAR(180) NOT NULL,
            raw_worker_no VARCHAR(60) NOT NULL DEFAULT "",
            resolved_worker_no VARCHAR(60) NOT NULL DEFAULT "",
            salary_base DECIMAL(16,2) NOT NULL DEFAULT 0,
            position VARCHAR(120) NOT NULL DEFAULT "",
            worker_id INT NULL,
            identity_status ENUM("pending","confirmed","missing_worker_no","identity_conflict") NOT NULL DEFAULT "pending",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_overtime_review_identity_source_unique (batch_id, source_sheet, name_row),
            KEY outsource_overtime_review_identity_worker_index (worker_id),
            CONSTRAINT outsource_overtime_review_identity_batch_fk FOREIGN KEY (batch_id)
                REFERENCES outsource_overtime_review_batches (id) ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT outsource_overtime_review_identity_worker_fk FOREIGN KEY (worker_id)
                REFERENCES outsource_workers (id) ON DELETE SET NULL ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureColumn('outsource_overtime_review_identities', 'salary_base', 'DECIMAL(16,2) NOT NULL DEFAULT 0');
    ensureColumn('outsource_overtime_review_identities', 'position', 'VARCHAR(120) NOT NULL DEFAULT ""');
    ensureColumn('outsource_overtime_review_identities', 'resolved_worker_no', 'VARCHAR(60) NOT NULL DEFAULT ""');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_overtime_identity_overrides (
            id BIGINT NOT NULL AUTO_INCREMENT,
            batch_id BIGINT NOT NULL,
            source_sheet VARCHAR(180) NOT NULL,
            name_row INT NOT NULL,
            source_name VARCHAR(180) NOT NULL,
            original_worker_no VARCHAR(60) NOT NULL DEFAULT "",
            revised_worker_no VARCHAR(60) NOT NULL,
            reason TEXT NOT NULL,
            status ENUM("active","cancelled") NOT NULL DEFAULT "active",
            created_by INT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_overtime_identity_override_source_unique (batch_id, source_sheet, name_row),
            KEY outsource_overtime_identity_override_worker_index (revised_worker_no),
            CONSTRAINT outsource_overtime_identity_override_batch_fk FOREIGN KEY (batch_id)
                REFERENCES outsource_overtime_review_batches (id) ON DELETE CASCADE ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_overtime_review_details (
            id BIGINT NOT NULL AUTO_INCREMENT,
            batch_id BIGINT NOT NULL,
            source_sheet VARCHAR(180) NOT NULL,
            source_row INT NOT NULL,
            sequence_no INT NULL,
            source_name VARCHAR(180) NOT NULL,
            raw_worker_no VARCHAR(60) NOT NULL DEFAULT "",
            resolved_worker_no VARCHAR(60) NOT NULL DEFAULT "",
            worker_id INT NULL,
            salary_base DECIMAL(16,2) NOT NULL DEFAULT 0,
            position VARCHAR(120) NOT NULL DEFAULT "",
            overtime_date DATE NOT NULL,
            day_flag VARCHAR(80) NOT NULL DEFAULT "",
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
            funding_source VARCHAR(60) NOT NULL DEFAULT "",
            source_payload LONGTEXT NULL,
            raw_punch_id BIGINT NULL,
            reference_status ENUM("pending","matched","raw_not_found","missing_worker_no","identity_conflict","multiple_raw_rows") NOT NULL DEFAULT "pending",
            linked_at DATETIME NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_overtime_review_detail_row_unique (batch_id, source_sheet, source_row),
            KEY outsource_overtime_review_detail_worker_index (worker_id),
            KEY outsource_overtime_review_detail_date_index (overtime_date),
            KEY outsource_overtime_review_detail_raw_index (raw_punch_id),
            KEY outsource_overtime_review_detail_status_index (reference_status),
            CONSTRAINT outsource_overtime_review_detail_batch_fk FOREIGN KEY (batch_id)
                REFERENCES outsource_overtime_review_batches (id) ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT outsource_overtime_review_detail_worker_fk FOREIGN KEY (worker_id)
                REFERENCES outsource_workers (id) ON DELETE SET NULL ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureColumn('outsource_overtime_review_details', 'raw_punch_id', 'BIGINT NULL');
    ensureColumn('outsource_overtime_review_details', 'resolved_worker_no', 'VARCHAR(60) NOT NULL DEFAULT ""');
    ensureColumn('outsource_overtime_review_details', 'reference_status', 'ENUM("pending","matched","raw_not_found","missing_worker_no","identity_conflict","multiple_raw_rows") NOT NULL DEFAULT "pending"');
    ensureColumn('outsource_overtime_review_details', 'linked_at', 'DATETIME NULL');
    ensureIndex('outsource_overtime_review_details', 'outsource_overtime_review_detail_raw_index', 'KEY outsource_overtime_review_detail_raw_index (raw_punch_id)');
    ensureIndex('outsource_overtime_review_details', 'outsource_overtime_review_detail_status_index', 'KEY outsource_overtime_review_detail_status_index (reference_status)');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_attendance_reconciliation_corrections (
            id BIGINT NOT NULL AUTO_INCREMENT,
            review_detail_id BIGINT NOT NULL,
            batch_id BIGINT NOT NULL,
            worker_id INT NULL,
            raw_punch_id BIGINT NULL,
            reference_status ENUM("pending","matched","raw_not_found","missing_worker_no","identity_conflict","multiple_raw_rows") NOT NULL DEFAULT "pending",
            status ENUM("reconciled","needs_review") NOT NULL DEFAULT "needs_review",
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
            CONSTRAINT outsource_attendance_recon_detail_fk FOREIGN KEY (review_detail_id)
                REFERENCES outsource_overtime_review_details (id) ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT outsource_attendance_recon_batch_fk FOREIGN KEY (batch_id)
                REFERENCES outsource_overtime_review_batches (id) ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT outsource_attendance_recon_worker_fk FOREIGN KEY (worker_id)
                REFERENCES outsource_workers (id) ON DELETE SET NULL ON UPDATE CASCADE,
            CONSTRAINT outsource_attendance_recon_raw_fk FOREIGN KEY (raw_punch_id)
                REFERENCES outsource_attendance_raw_punches (id) ON DELETE SET NULL ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_pay_components (
            id INT NOT NULL AUTO_INCREMENT,
            code VARCHAR(60) NOT NULL,
            name VARCHAR(160) NOT NULL,
            type ENUM("earning","deduction") NOT NULL DEFAULT "earning",
            default_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            taxable TINYINT(1) NOT NULL DEFAULT 0,
            bpjs TINYINT(1) NOT NULL DEFAULT 0,
            status ENUM("aktif","nonaktif") NOT NULL DEFAULT "aktif",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_pay_components_code_unique (code)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_employee_salaries (
            id INT NOT NULL AUTO_INCREMENT,
            worker_id INT NOT NULL,
            pay_component_id INT NOT NULL,
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            type ENUM("earning","deduction") NOT NULL DEFAULT "earning",
            effective_date DATE NULL,
            notes VARCHAR(255) NOT NULL DEFAULT "",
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_payroll_tax_settings (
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_payrolls (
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
            status ENUM("draft","approved","paid","void") NOT NULL DEFAULT "draft",
            notes TEXT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_payrolls_worker_period_unique (worker_id, period_month),
            UNIQUE KEY outsource_payrolls_no_unique (payroll_no),
            KEY outsource_payrolls_period_index (period_month)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_tax_pph21_logs (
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_payroll_details (
            id INT NOT NULL AUTO_INCREMENT,
            payroll_id INT NOT NULL,
            component_code VARCHAR(60) NOT NULL,
            component_name VARCHAR(160) NOT NULL,
            component_type ENUM("earning","deduction") NOT NULL DEFAULT "earning",
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY outsource_payroll_details_payroll_index (payroll_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_billings (
            id INT NOT NULL AUTO_INCREMENT,
            billing_no VARCHAR(60) NOT NULL,
            period_month CHAR(7) NOT NULL,
            customer_name VARCHAR(180) NOT NULL DEFAULT "Internal CKB",
            total_workers INT NOT NULL DEFAULT 0,
            payroll_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            management_fee DECIMAL(14,2) NOT NULL DEFAULT 0,
            tax_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            total_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            status ENUM("draft","sent","paid","void") NOT NULL DEFAULT "draft",
            notes TEXT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_billings_no_unique (billing_no),
            UNIQUE KEY outsource_billings_period_unique (period_month)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_billing_details (
            id INT NOT NULL AUTO_INCREMENT,
            billing_id INT NOT NULL,
            payroll_id INT NULL,
            worker_id INT NOT NULL,
            worker_name VARCHAR(180) NOT NULL,
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY outsource_billing_details_billing_index (billing_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_approval_requests (
            id INT NOT NULL AUTO_INCREMENT,
            document_type ENUM("overtime","payroll","billing") NOT NULL,
            document_id INT NOT NULL,
            document_no VARCHAR(80) NOT NULL,
            period_month CHAR(7) NOT NULL,
            current_stage ENUM("atasan","pengurus","comben","final_pengurus","done") NOT NULL DEFAULT "atasan",
            status ENUM("PENDING","APPROVED","REJECTED") NOT NULL DEFAULT "PENDING",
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS outsource_approval_steps (
            id INT NOT NULL AUTO_INCREMENT,
            approval_request_id INT NOT NULL,
            stage ENUM("atasan","pengurus","comben","final_pengurus") NOT NULL,
            stage_label VARCHAR(120) NOT NULL,
            status ENUM("PENDING","APPROVED","REJECTED") NOT NULL DEFAULT "PENDING",
            approver_user_id INT NULL,
            notes VARCHAR(255) NOT NULL DEFAULT "",
            acted_at DATETIME NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY outsource_approval_stage_unique (approval_request_id, stage),
            KEY outsource_approval_steps_request_index (approval_request_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    ensureServiceType('Driver', 'DRIVER');
    ensureServiceType('Office Boy', 'OB');
    ensureServiceType('Staff', 'STAFF');

    importLegacyEmployeesFromPayroll();
    importLegacyAttendancesFromPayroll();
    seedOutsourceOvertimeRules();
    seedOutsourcePayComponents();
    seedOutsourceEmployeeSalaries();
    seedOutsourcePayrollTaxSettings();
    seedOutsourceHolidays2026();

    seedOutsourceOvertimeRules();

    $ready = true;
}

function ensureSavingsLoanSchema(): void
{
    static $ready = false;

    if ($ready) {
        return;
    }

    ensureMemberSchema();

    db()->exec(
        'CREATE TABLE IF NOT EXISTS saving_types (
            id INT NOT NULL AUTO_INCREMENT,
            name VARCHAR(120) NOT NULL,
            code VARCHAR(40) NOT NULL,
            default_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            status ENUM("ACTIVE","INACTIVE") NOT NULL DEFAULT "ACTIVE",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY saving_types_code_unique (code)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS saving_transactions (
            id INT NOT NULL AUTO_INCREMENT,
            member_id INT NOT NULL,
            saving_type_id INT NOT NULL,
            transaction_date DATE NOT NULL,
            transaction_type ENUM("SETOR","TARIK","KOREKSI") NOT NULL DEFAULT "SETOR",
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            reference_no VARCHAR(120) NOT NULL DEFAULT "",
            notes VARCHAR(255) NOT NULL DEFAULT "",
            reversed_at DATETIME NULL,
            reversed_by INT NULL,
            reversal_notes VARCHAR(255) NOT NULL DEFAULT "",
            created_by INT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY saving_transactions_member_index (member_id),
            KEY saving_transactions_type_index (saving_type_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureColumn('saving_transactions', 'reversed_at', 'DATETIME NULL AFTER notes');
    ensureColumn('saving_transactions', 'reversed_by', 'INT NULL AFTER reversed_at');
    ensureColumn('saving_transactions', 'reversal_notes', 'VARCHAR(255) NOT NULL DEFAULT "" AFTER reversed_by');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS saving_periods (
            id INT NOT NULL AUTO_INCREMENT,
            period_month CHAR(7) NOT NULL,
            status ENUM("OPEN","LOCKED") NOT NULL DEFAULT "OPEN",
            notes VARCHAR(255) NOT NULL DEFAULT "",
            locked_at DATETIME NULL,
            locked_by INT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY saving_periods_month_unique (period_month),
            KEY saving_periods_status_index (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS saving_transaction_codes (
            code VARCHAR(20) NOT NULL,
            name VARCHAR(120) NOT NULL,
            description VARCHAR(255) NOT NULL DEFAULT "",
            status ENUM("ACTIVE","INACTIVE") NOT NULL DEFAULT "ACTIVE",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (code)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS saving_ledger_transactions (
            id INT NOT NULL AUTO_INCREMENT,
            member_id INT NOT NULL,
            transaction_date DATE NOT NULL,
            kode VARCHAR(40) NOT NULL DEFAULT "",
            sandi VARCHAR(20) NOT NULL,
            description VARCHAR(255) NOT NULL DEFAULT "",
            principal_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            mandatory_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            voluntary_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            interest_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            reference_no VARCHAR(120) NOT NULL DEFAULT "",
            source_type VARCHAR(60) NOT NULL DEFAULT "manual",
            source_id INT NULL,
            reversed_at DATETIME NULL,
            reversed_by INT NULL,
            reversal_notes VARCHAR(255) NOT NULL DEFAULT "",
            created_by INT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY saving_ledger_member_date_index (member_id, transaction_date, id),
            KEY saving_ledger_sandi_index (sandi),
            KEY saving_ledger_reference_index (reference_no),
            KEY saving_ledger_source_index (source_type, source_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS saving_accounts (
            id INT NOT NULL AUTO_INCREMENT,
            member_id INT NOT NULL,
            account_no VARCHAR(80) NOT NULL,
            account_type ENUM("POKOK","WAJIB","SUKARELA","BUNGA","DEPOSITO") NOT NULL,
            account_name VARCHAR(120) NOT NULL,
            balance DECIMAL(14,2) NOT NULL DEFAULT 0,
            status ENUM("ACTIVE","INACTIVE","CLOSED") NOT NULL DEFAULT "ACTIVE",
            opened_at DATE NULL,
            balance_as_of DATE NULL,
            source_type VARCHAR(60) NOT NULL DEFAULT "manual",
            notes VARCHAR(255) NOT NULL DEFAULT "",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY saving_accounts_no_unique (account_no),
            UNIQUE KEY saving_accounts_member_type_unique (member_id, account_type),
            KEY saving_accounts_member_index (member_id),
            KEY saving_accounts_status_index (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    $savingCodes = [
        ['ADJ', 'Penyesuaian', 'Penyesuaian saldo atau mutasi antar komponen.'],
        ['BNG', 'Bunga', 'Bunga simpanan yang diposting pada akhir bulan.'],
        ['KOR', 'Koreksi', 'Koreksi transaksi salah input atau double input.'],
        ['MTK', 'Mutasi keluar', 'Mutasi keluar dari rekening simpanan.'],
        ['MTM', 'Mutasi masuk', 'Mutasi masuk ke rekening simpanan.'],
        ['PRD', 'Penarikan dana', 'Penarikan dana simpanan.'],
        ['SAL', 'Saldo Awal', 'Saldo awal sebelum periode laporan.'],
        ['SHU', 'Sisa Hasil Usaha', 'Posting sisa hasil usaha anggota.'],
        ['SIM', 'Simpanan', 'Setoran simpanan pokok, wajib, atau sukarela.'],
        ['TRK', 'Tutup rekening', 'Penutupan rekening simpanan anggota.'],
    ];
    $codeStmt = db()->prepare(
        'INSERT INTO saving_transaction_codes (code, name, description)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description)'
    );
    foreach ($savingCodes as $savingCode) {
        $codeStmt->execute($savingCode);
    }

    db()->exec(
        'CREATE TABLE IF NOT EXISTS loan_settings (
            id INT NOT NULL AUTO_INCREMENT,
            approval_mode ENUM("DOCUMENT","MULTI") NOT NULL DEFAULT "DOCUMENT",
            payroll_max_ratio DECIMAL(6,2) NOT NULL DEFAULT 35,
            default_due_day INT NOT NULL DEFAULT 25,
            notes TEXT NULL,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureColumn('loan_settings', 'approval_mode', 'ENUM("DOCUMENT","MULTI") NOT NULL DEFAULT "DOCUMENT" AFTER id');
    ensureColumn('loan_settings', 'payroll_max_ratio', 'DECIMAL(6,2) NOT NULL DEFAULT 35 AFTER approval_mode');
    ensureColumn('loan_settings', 'default_due_day', 'INT NOT NULL DEFAULT 25 AFTER payroll_max_ratio');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS loan_types (
            id INT NOT NULL AUTO_INCREMENT,
            name VARCHAR(120) NOT NULL,
            code VARCHAR(40) NOT NULL,
            max_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            default_tenor_months INT NOT NULL DEFAULT 12,
            max_tenor_months INT NOT NULL DEFAULT 24,
            margin_percent DECIMAL(6,2) NOT NULL DEFAULT 0,
            limit_rule ENUM("FIXED","SAVING_BALANCE","SALARY_MULTIPLE","SAVING_OR_SALARY_MULTIPLE") NOT NULL DEFAULT "FIXED",
            salary_multiplier DECIMAL(6,2) NOT NULL DEFAULT 0,
            next_month_deduction TINYINT(1) NOT NULL DEFAULT 0,
            status ENUM("ACTIVE","INACTIVE") NOT NULL DEFAULT "ACTIVE",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY loan_types_code_unique (code)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureColumn('loan_types', 'max_tenor_months', 'INT NOT NULL DEFAULT 24 AFTER default_tenor_months');
    ensureColumn('loan_types', 'limit_rule', 'ENUM("FIXED","SAVING_BALANCE","SALARY_MULTIPLE","SAVING_OR_SALARY_MULTIPLE") NOT NULL DEFAULT "FIXED" AFTER margin_percent');
    ensureColumn('loan_types', 'salary_multiplier', 'DECIMAL(6,2) NOT NULL DEFAULT 0 AFTER limit_rule');
    ensureColumn('loan_types', 'next_month_deduction', 'TINYINT(1) NOT NULL DEFAULT 0 AFTER salary_multiplier');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS loan_applications (
            id INT NOT NULL AUTO_INCREMENT,
            application_no VARCHAR(60) NOT NULL,
            member_id INT NOT NULL,
            member_name VARCHAR(180) NOT NULL DEFAULT "",
            member_email VARCHAR(190) NOT NULL DEFAULT "",
            loan_type_id INT NOT NULL,
            loan_type_name VARCHAR(120) NOT NULL DEFAULT "",
            requested_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            requested_tenor_months INT NOT NULL DEFAULT 12,
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            tenor_months INT NOT NULL DEFAULT 12,
            margin_percent DECIMAL(6,2) NOT NULL DEFAULT 0,
            monthly_installment DECIMAL(14,2) NOT NULL DEFAULT 0,
            purpose VARCHAR(255) NOT NULL DEFAULT "",
            take_home_pay DECIMAL(14,2) NOT NULL DEFAULT 0,
            existing_deduction DECIMAL(14,2) NOT NULL DEFAULT 0,
            payroll_capacity DECIMAL(14,2) NOT NULL DEFAULT 0,
            payroll_ratio DECIMAL(6,2) NOT NULL DEFAULT 0,
            source_type VARCHAR(60) NOT NULL DEFAULT "manual",
            source_id INT NULL,
            topup_loan_id INT NULL,
            first_deduction_date DATE NULL,
            approval_mode ENUM("DOCUMENT","MULTI") NOT NULL DEFAULT "DOCUMENT",
            current_stage ENUM("atasan","pengurus","comben","final_pengurus","done") NOT NULL DEFAULT "final_pengurus",
            status ENUM("Draft","Diajukan","Menunggu Atasan","Menunggu Pengurus","Menunggu Comben","Menunggu Final Pengurus","Disetujui","Ditolak","Dicairkan","Batal") NOT NULL DEFAULT "Diajukan",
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureColumn('loan_applications', 'source_type', 'VARCHAR(60) NOT NULL DEFAULT "manual" AFTER payroll_ratio');
    ensureColumn('loan_applications', 'source_id', 'INT NULL AFTER source_type');
    ensureColumn('loan_applications', 'topup_loan_id', 'INT NULL AFTER source_id');
    ensureColumn('loan_applications', 'first_deduction_date', 'DATE NULL AFTER topup_loan_id');
    ensureColumn('loan_applications', 'requested_amount', 'DECIMAL(14,2) NOT NULL DEFAULT 0 AFTER loan_type_name');
    ensureColumn('loan_applications', 'requested_tenor_months', 'INT NOT NULL DEFAULT 12 AFTER requested_amount');
    db()->exec('UPDATE loan_applications SET requested_amount = amount WHERE requested_amount <= 0');
    db()->exec('UPDATE loan_applications SET requested_tenor_months = tenor_months WHERE requested_tenor_months <= 0');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS loan_approval_steps (
            id INT NOT NULL AUTO_INCREMENT,
            loan_application_id INT NOT NULL,
            stage ENUM("atasan","pengurus","comben","final_pengurus") NOT NULL,
            stage_label VARCHAR(120) NOT NULL,
            status ENUM("PENDING","APPROVED","REJECTED","SKIPPED") NOT NULL DEFAULT "PENDING",
            approver_user_id INT NULL,
            notes VARCHAR(255) NOT NULL DEFAULT "",
            acted_at DATETIME NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY loan_approval_stage_unique (loan_application_id, stage),
            KEY loan_approval_application_index (loan_application_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS loans (
            id INT NOT NULL AUTO_INCREMENT,
            loan_application_id INT NOT NULL,
            loan_no VARCHAR(60) NOT NULL,
            member_id INT NOT NULL,
            member_name VARCHAR(180) NOT NULL DEFAULT "",
            member_email VARCHAR(190) NOT NULL DEFAULT "",
            loan_type_id INT NOT NULL,
            loan_type_name VARCHAR(120) NOT NULL DEFAULT "",
            principal_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            margin_percent DECIMAL(6,2) NOT NULL DEFAULT 0,
            margin_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            total_payable DECIMAL(14,2) NOT NULL DEFAULT 0,
            tenor_months INT NOT NULL DEFAULT 12,
            monthly_installment DECIMAL(14,2) NOT NULL DEFAULT 0,
            disbursement_date DATE NOT NULL,
            first_deduction_date DATE NULL,
            status ENUM("Berjalan","Lunas","Macet","Dibatalkan") NOT NULL DEFAULT "Berjalan",
            notes TEXT NULL,
            created_by INT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY loans_application_unique (loan_application_id),
            UNIQUE KEY loans_no_unique (loan_no),
            KEY loans_member_index (member_id),
            KEY loans_status_index (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureColumn('loans', 'first_deduction_date', 'DATE NULL AFTER disbursement_date');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS loan_schedules (
            id INT NOT NULL AUTO_INCREMENT,
            loan_id INT NOT NULL,
            installment_no INT NOT NULL,
            due_date DATE NOT NULL,
            principal_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            margin_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            installment_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            paid_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            paid_at DATE NULL,
            status ENUM("Belum Bayar","Sebagian","Lunas","Tunggakan") NOT NULL DEFAULT "Belum Bayar",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY loan_schedule_no_unique (loan_id, installment_no),
            KEY loan_schedules_due_index (due_date),
            KEY loan_schedules_status_index (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS loan_payments (
            id INT NOT NULL AUTO_INCREMENT,
            loan_id INT NOT NULL,
            loan_schedule_id INT NOT NULL,
            payment_date DATE NOT NULL,
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            reference_no VARCHAR(120) NOT NULL DEFAULT "",
            notes VARCHAR(255) NOT NULL DEFAULT "",
            reversed_at DATETIME NULL,
            reversed_by INT NULL,
            reversal_notes VARCHAR(255) NOT NULL DEFAULT "",
            created_by INT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY loan_payments_loan_index (loan_id),
            KEY loan_payments_schedule_index (loan_schedule_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureColumn('loan_payments', 'reversed_at', 'DATETIME NULL AFTER notes');
    ensureColumn('loan_payments', 'reversed_by', 'INT NULL AFTER reversed_at');
    ensureColumn('loan_payments', 'reversal_notes', 'VARCHAR(255) NOT NULL DEFAULT "" AFTER reversed_by');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS audit_logs (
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    seedSavingType('Pokok', 'POKOK', 100000);
    seedSavingType('Wajib', 'WAJIB', 50000);
    seedSavingType('Sukarela', 'SUKARELA', 0);
    seedLoanSetting();
    seedLoanType('Dana Darurat', 'DARURAT', 2000000, 1, 1, 0, 'FIXED', 0, 1);
    seedLoanType('Dana Pendidikan', 'PENDIDIKAN', 15000000, 24, 24, 0, 'FIXED', 0, 0);
    seedLoanType('Pinjaman Biasa', 'BIASA', 0, 24, 24, 1, 'SAVING_OR_SALARY_MULTIPLE', 3, 0);
    db()->exec('UPDATE loan_types SET status = "INACTIVE", updated_at = NOW() WHERE code = "REGULER"');
    seedSavingDemoTransactions();
    seedPrimaryDemoSavingsLedger();
    seedPrimaryDemoSavingAccounts();
    seedLoanDemoData();

    $ready = true;
}

function seedSavingType(string $name, string $code, float $defaultAmount): void
{
    $stmt = db()->prepare('SELECT id FROM saving_types WHERE code = ? LIMIT 1');
    $stmt->execute([$code]);
    if ($stmt->fetch()) {
        return;
    }
    db()->prepare('INSERT INTO saving_types (name, code, default_amount) VALUES (?, ?, ?)')->execute([$name, $code, $defaultAmount]);
}

function seedPrimaryDemoSavingsLedger(): void
{
    $memberStmt = db()->prepare('SELECT id FROM members WHERE member_no = "001981" LIMIT 1');
    $memberStmt->execute();
    $member = $memberStmt->fetch();
    if (!$member) {
        return;
    }

    $memberId = (int) $member['id'];
    $rows = [
        ['2024-12-31', '', 'SAL', 'Saldo s/d 31 Dec 2024', 250000, 31945974, 8439, 3913877],
        ['2025-01-24', '01', 'SIM', 'Simpanan', 0, 150000, 0, 0],
        ['2025-01-31', '01', 'BNG', 'Bunga', 0, 0, 0, 46057],
        ['2025-02-25', '01', 'SIM', 'Simpanan', 0, 150000, 0, 0],
        ['2025-02-28', '01', 'BNG', 'Bunga', 0, 0, 0, 41805],
        ['2025-03-25', '01', 'SIM', 'Simpanan', 0, 150000, 0, 0],
        ['2025-03-31', '01', 'BNG', 'Bunga', 0, 0, 0, 46545],
        ['2025-04-17', '01', 'SIM', 'Simp SR', 0, 0, 6000000, 0],
        ['2025-04-24', '01', 'PRD', 'Penarikan Simp SR', 0, 0, -6000000, 0],
        ['2025-04-25', '01', 'SIM', 'Simpanan', 0, 150000, 0, 0],
        ['2025-04-30', '01', 'BNG', 'Bunga', 0, 0, 0, 47006],
        ['2025-05-23', '01', 'SIM', 'Simpanan', 0, 150000, 0, 0],
        ['2025-05-31', '01', 'BNG', 'Bunga', 0, 0, 0, 47059],
        ['2025-06-25', '01', 'SIM', 'Simpanan', 0, 150000, 0, 0],
        ['2025-06-30', '01', 'BNG', 'Bunga', 0, 0, 0, 45766],
        ['2025-07-05', '01', 'SHU', 'SHU Jasa Modal 2024', 0, 0, 3789931, 0],
        ['2025-07-05', '01', 'ADJ', 'Pajak SHU -- UU HPP No. 7 Th 2021 (Psl 4 ay 3.i)', 0, 0, 0, 0],
        ['2025-07-05', '01', 'ADJ', 'Mutasi ke Simp. Wajib = 70% x SHU2024 Jasa Modal (RAT 2024)', 0, 2652952, -2652952, 0],
        ['2025-07-10', '01', 'PRD', 'Penarikan Simp SR', 0, 0, -1100000, 0],
        ['2025-07-25', '01', 'SIM', 'Simpanan', 0, 150000, 0, 0],
        ['2025-07-31', '01', 'BNG', 'Bunga', 0, 0, 0, 50648],
        ['2025-08-25', '01', 'SIM', 'Simpanan', 0, 150000, 0, 0],
        ['2025-08-25', '01', 'SIM', 'Simpanan', 0, 150000, 0, 0],
        ['2025-08-25', '01', 'KOR', 'Koreksi double input Simp Wajib Juli 2025 (25-08-2025)', 0, -150000, 0, 0],
        ['2025-08-31', '01', 'BNG', 'Bunga', 0, 0, 0, 51229],
        ['2025-09-25', '01', 'SIM', 'Simpanan', 0, 150000, 0, 0],
        ['2025-09-30', '01', 'BNG', 'Bunga', 0, 0, 0, 49820],
        ['2025-10-24', '01', 'SIM', 'Simpanan', 0, 150000, 0, 0],
        ['2025-10-31', '01', 'BNG', 'Bunga', 0, 0, 0, 51746],
        ['2025-11-25', '01', 'SIM', 'Simpanan', 0, 150000, 0, 0],
        ['2025-11-30', '01', 'BNG', 'Bunga', 0, 0, 0, 50314],
        ['2025-12-24', '01', 'SIM', 'Simpanan', 0, 150000, 0, 0],
        ['2025-12-31', '01', 'BNG', 'Bunga', 0, 0, 0, 52259],
    ];

    $existsStmt = db()->prepare('SELECT id FROM saving_ledger_transactions WHERE member_id = ? AND reference_no = ? LIMIT 1');
    $insertStmt = db()->prepare(
        'INSERT INTO saving_ledger_transactions
         (member_id, transaction_date, kode, sandi, description, principal_amount, mandatory_amount, voluntary_amount,
          interest_amount, reference_no, source_type, source_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "demo_member_seed", ?)'
    );
    foreach ($rows as $index => $row) {
        $referenceNo = 'DEMO-SIMPANAN-2025-001981-' . str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT);
        $existsStmt->execute([$memberId, $referenceNo]);
        if ($existsStmt->fetch()) {
            continue;
        }
        $insertStmt->execute([
            $memberId, $row[0], $row[1], $row[2], $row[3], $row[4], $row[5], $row[6], $row[7], $referenceNo, $index + 1,
        ]);
    }
}

function seedPrimaryDemoSavingAccounts(): void
{
    $member = db()->query('SELECT id FROM members WHERE member_no = "001981" LIMIT 1')->fetch();
    if (!$member) {
        return;
    }
    $accounts = [
        ['DEMO-001981-POKOK', 'POKOK', 'Simpanan Pokok', 250000],
        ['DEMO-001981-BUNGA', 'BUNGA', 'Bunga Simpanan', 4693756],
        ['DEMO-001981-WAJIB', 'WAJIB', 'Simpanan Wajib', 37148926],
        ['DEMO-001981-SUKARELA', 'SUKARELA', 'Simpanan Sukarela', 45418],
    ];
    $stmt = db()->prepare(
        'INSERT INTO saving_accounts
         (member_id, account_no, account_type, account_name, balance, status, balance_as_of, source_type, notes)
         VALUES (?, ?, ?, ?, ?, "ACTIVE", "2026-06-06", "demo_member_seed", "Saldo demo berdasarkan transaksi simulasi.")
         ON DUPLICATE KEY UPDATE account_no = VALUES(account_no), account_name = VALUES(account_name), balance = VALUES(balance),
             status = VALUES(status), balance_as_of = VALUES(balance_as_of), source_type = VALUES(source_type), notes = VALUES(notes), updated_at = NOW()'
    );
    foreach ($accounts as $account) {
        $stmt->execute([(int) $member['id'], $account[0], $account[1], $account[2], $account[3]]);
    }
}

function seedLoanSetting(): void
{
    $exists = db()->query('SELECT id FROM loan_settings LIMIT 1')->fetch();
    if (!$exists) {
        db()->exec('INSERT INTO loan_settings (approval_mode, payroll_max_ratio, default_due_day, notes) VALUES ("DOCUMENT", 35, 25, "Mode dokumen fisik: pengurus melakukan approval final setelah berkas manual lengkap.")');
    }
}

function seedLoanType(string $name, string $code, float $maxAmount, int $defaultTenor, int $maxTenor, float $margin, string $limitRule, float $salaryMultiplier, int $nextMonthDeduction): void
{
    $stmt = db()->prepare('SELECT id FROM loan_types WHERE code = ? LIMIT 1');
    $stmt->execute([$code]);
    $row = $stmt->fetch();
    if ($row) {
        db()->prepare(
            'UPDATE loan_types
             SET name = ?, max_amount = ?, default_tenor_months = ?, max_tenor_months = ?, margin_percent = ?,
                 limit_rule = ?, salary_multiplier = ?, next_month_deduction = ?, status = "ACTIVE", updated_at = NOW()
             WHERE id = ?'
        )->execute([$name, $maxAmount, $defaultTenor, $maxTenor, $margin, $limitRule, $salaryMultiplier, $nextMonthDeduction, (int) $row['id']]);
        return;
    }
    db()->prepare(
        'INSERT INTO loan_types
         (name, code, max_amount, default_tenor_months, max_tenor_months, margin_percent, limit_rule, salary_multiplier, next_month_deduction)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([$name, $code, $maxAmount, $defaultTenor, $maxTenor, $margin, $limitRule, $salaryMultiplier, $nextMonthDeduction]);
}

function seedSavingDemoTransactions(): void
{
    $memberStmt = db()->prepare('SELECT id FROM members WHERE email = ? LIMIT 1');
    $memberStmt->execute(['anggota@ckb.local']);
    $member = $memberStmt->fetch();
    if (!$member) {
        return;
    }
    $exists = db()->prepare('SELECT id FROM saving_transactions WHERE member_id = ? LIMIT 1');
    $exists->execute([(int) $member['id']]);
    if ($exists->fetch()) {
        return;
    }
    $types = db()->query('SELECT id, code, default_amount FROM saving_types')->fetchAll();
    foreach ($types as $type) {
        $amount = (float) $type['default_amount'];
        if ($amount <= 0) {
            $amount = 250000;
        }
        db()->prepare(
            'INSERT INTO saving_transactions (member_id, saving_type_id, transaction_date, transaction_type, amount, reference_no, notes)
             VALUES (?, ?, CURDATE(), "SETOR", ?, ?, ?)'
        )->execute([(int) $member['id'], (int) $type['id'], $amount, 'SEED-' . $type['code'], 'Saldo awal demo']);
    }
}

function seedLoanDemoData(): void
{
    $count = (int) db()->query('SELECT COUNT(*) AS total FROM loan_applications')->fetch()['total'];
    if ($count >= 20) {
        return;
    }

    $members = db()->query('SELECT id, name, email FROM members ORDER BY id LIMIT 20')->fetchAll();
    if (!$members) {
        return;
    }

    $types = db()->query('SELECT id, name, margin_percent FROM loan_types WHERE status = "ACTIVE" ORDER BY id')->fetchAll();
    if (!$types) {
        return;
    }

    $statuses = [
        ['Diajukan', 'final_pengurus', false],
        ['Menunggu Pengurus', 'pengurus', false],
        ['Menunggu Comben', 'comben', false],
        ['Disetujui', 'done', true],
        ['Ditolak', 'done', true],
        ['Dicairkan', 'done', true],
    ];
    $purposes = ['Renovasi rumah', 'Biaya pendidikan', 'Dana darurat keluarga', 'Pembelian kendaraan', 'Biaya kesehatan', 'Modal usaha kecil'];
    $createdUser = 1;

    for ($i = $count + 1; $i <= 20; $i++) {
        $member = $members[($i - 1) % count($members)];
        $type = $types[($i - 1) % count($types)];
        $statusMeta = $statuses[($i - 1) % count($statuses)];
        $amount = 2500000 + (($i % 8) * 2500000);
        $tenor = [6, 12, 18, 24, 36][($i - 1) % 5];
        $margin = (float) $type['margin_percent'];
        if ($margin <= 0) {
            $margin = [0.75, 1, 1.25][($i - 1) % 3];
        }
        $marginAmount = round($amount * ($margin / 100) * $tenor, 2);
        $monthly = round(($amount + $marginAmount) / $tenor, 2);
        $takeHome = 6500000 + (($i % 6) * 750000);
        $existing = ($i % 4) * 250000;
        $ratio = $takeHome > 0 ? round((($existing + $monthly) / $takeHome) * 100, 2) : 0;
        $applicationNo = sprintf('PJM-2026-%04d', $i);
        $createdAt = date('Y-m-d H:i:s', strtotime('-' . (21 - $i) . ' days'));

        $exists = db()->prepare('SELECT id FROM loan_applications WHERE application_no = ? LIMIT 1');
        $exists->execute([$applicationNo]);
        if ($exists->fetch()) {
            continue;
        }

        db()->prepare(
            'INSERT INTO loan_applications
             (application_no, member_id, member_name, member_email, loan_type_id, loan_type_name, amount, tenor_months, margin_percent,
              monthly_installment, purpose, take_home_pay, existing_deduction, payroll_capacity, payroll_ratio, approval_mode, current_stage,
              status, document_received, notes, created_by, decided_by, decided_at, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "MULTI", ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $applicationNo,
            (int) $member['id'],
            $member['name'],
            $member['email'],
            (int) $type['id'],
            $type['name'],
            $amount,
            $tenor,
            $margin,
            $monthly,
            $purposes[($i - 1) % count($purposes)],
            $takeHome,
            $existing,
            max(0, ($takeHome * 0.35) - $existing),
            $ratio,
            $statusMeta[1],
            $statusMeta[0],
            $statusMeta[2] ? 1 : 0,
            'Seed demo pinjaman untuk uji tampilan grid.',
            $createdUser,
            $statusMeta[2] ? $createdUser : null,
            $statusMeta[2] ? $createdAt : null,
            $createdAt,
        ]);
        $applicationId = (int) db()->lastInsertId();
        createLoanApprovalSteps($applicationId, 'MULTI');

        if (in_array($statusMeta[0], ['Disetujui', 'Dicairkan'], true)) {
            db()->prepare('UPDATE loan_approval_steps SET status = "APPROVED", approver_user_id = ?, acted_at = ? WHERE loan_application_id = ?')
                ->execute([$createdUser, $createdAt, $applicationId]);
        }

        if ($statusMeta[0] === 'Ditolak') {
            db()->prepare('UPDATE loan_approval_steps SET status = "REJECTED", approver_user_id = ?, notes = "Tidak memenuhi rasio potongan.", acted_at = ? WHERE loan_application_id = ? AND stage = ?')
                ->execute([$createdUser, $createdAt, $applicationId, 'comben']);
        }

        if ($statusMeta[0] === 'Dicairkan') {
            $loanNo = sprintf('LN-2026-%04d', $i);
            $disbursementDate = date('Y-m-d', strtotime($createdAt . ' +1 day'));
            db()->prepare(
                'INSERT INTO loans
                 (loan_application_id, loan_no, member_id, member_name, member_email, loan_type_id, loan_type_name,
                  principal_amount, margin_percent, margin_amount, total_payable, tenor_months, monthly_installment,
                  disbursement_date, first_deduction_date, notes, created_by, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            )->execute([
                $applicationId,
                $loanNo,
                (int) $member['id'],
                $member['name'],
                $member['email'],
                (int) $type['id'],
                $type['name'],
                $amount,
                $margin,
                $marginAmount,
                $amount + $marginAmount,
                $tenor,
                $monthly,
                $disbursementDate,
                installmentDueDate($disbursementDate, 1, 25),
                'Seed demo pencairan pinjaman.',
                $createdUser,
                $createdAt,
            ]);
            $loanId = (int) db()->lastInsertId();
            createLoanSchedules($loanId, $amount, $marginAmount, $tenor, $disbursementDate, 25);
        }
    }
}

function ensureServiceType(string $name, string $code): int
{
    $stmt = db()->prepare('SELECT id FROM outsource_service_types WHERE code = ? LIMIT 1');
    $stmt->execute([$code]);
    $row = $stmt->fetch();

    if ($row) {
        return (int) $row['id'];
    }

    $insert = db()->prepare('INSERT INTO outsource_service_types (name, code, status) VALUES (?, ?, "ACTIVE")');
    $insert->execute([$name, $code]);

    return (int) db()->lastInsertId();
}

function outsourceWorkerPayload(array $data): array
{
    return [
        'source_employee_id' => isset($data['source_employee_id']) && $data['source_employee_id'] !== '' ? (int) $data['source_employee_id'] : null,
        'worker_no' => trim((string) ($data['worker_no'] ?? '')),
        'nik' => trim((string) ($data['nik'] ?? '')),
        'name' => trim((string) ($data['name'] ?? '')),
        'service_type_id' => (int) ($data['service_type_id'] ?? 0),
        'position' => trim((string) ($data['position'] ?? '')),
        'division' => trim((string) ($data['division'] ?? '')),
        'npwp' => trim((string) ($data['npwp'] ?? '')),
        'bpjs_kes' => trim((string) ($data['bpjs_kes'] ?? '')),
        'bpjs_tk' => trim((string) ($data['bpjs_tk'] ?? '')),
        'tax_method' => trim((string) ($data['tax_method'] ?? '')),
        'marital_status' => trim((string) ($data['marital_status'] ?? '')),
        'children' => (int) ($data['children'] ?? 0),
        'phone' => trim((string) ($data['phone'] ?? '')),
        'address' => trim((string) ($data['address'] ?? '')),
        'join_date' => normalizeDate($data['join_date'] ?? null),
        'end_contract' => normalizeDate($data['end_contract'] ?? null),
        'salary_base' => (float) ($data['salary_base'] ?? 0),
        'status' => $data['status'] ?? 'aktif',
        'notes' => trim((string) ($data['notes'] ?? '')),
    ];
}

function saveOutsourceWorker(array $data, ?int $id = null): int
{
    $payload = outsourceWorkerPayload($data);
    foreach (['worker_no', 'name', 'service_type_id'] as $field) {
        if (empty($payload[$field])) {
            throw new InvalidArgumentException("Field {$field} wajib diisi.");
        }
    }

    if ($id === null) {
        $stmt = db()->prepare(
            'INSERT INTO outsource_workers
             (source_employee_id, worker_no, nik, name, service_type_id, position, division, npwp, bpjs_kes, bpjs_tk,
              tax_method, marital_status, children, phone, address, join_date, end_contract, salary_base, status, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $payload['source_employee_id'],
            $payload['worker_no'],
            $payload['nik'],
            $payload['name'],
            $payload['service_type_id'],
            $payload['position'],
            $payload['division'],
            $payload['npwp'],
            $payload['bpjs_kes'],
            $payload['bpjs_tk'],
            $payload['tax_method'],
            $payload['marital_status'],
            $payload['children'],
            $payload['phone'],
            $payload['address'],
            $payload['join_date'],
            $payload['end_contract'],
            $payload['salary_base'],
            $payload['status'],
            $payload['notes'],
        ]);

        return (int) db()->lastInsertId();
    }

    $stmt = db()->prepare(
        'UPDATE outsource_workers
         SET source_employee_id = ?, worker_no = ?, nik = ?, name = ?, service_type_id = ?, position = ?, division = ?,
             npwp = ?, bpjs_kes = ?, bpjs_tk = ?, tax_method = ?, marital_status = ?, children = ?, phone = ?,
             address = ?, join_date = ?, end_contract = ?, salary_base = ?, status = ?, notes = ?, updated_at = NOW()
         WHERE id = ?'
    );
    $stmt->execute([
        $payload['source_employee_id'],
        $payload['worker_no'],
        $payload['nik'],
        $payload['name'],
        $payload['service_type_id'],
        $payload['position'],
        $payload['division'],
        $payload['npwp'],
        $payload['bpjs_kes'],
        $payload['bpjs_tk'],
        $payload['tax_method'],
        $payload['marital_status'],
        $payload['children'],
        $payload['phone'],
        $payload['address'],
        $payload['join_date'],
        $payload['end_contract'],
        $payload['salary_base'],
        $payload['status'],
        $payload['notes'],
        $id,
    ]);

    return $id;
}

function serviceTypeIdForLegacyPosition(string $position): int
{
    $normalized = strtoupper(trim($position));

    if (str_starts_with($normalized, 'DRIVER')) {
        return ensureServiceType('Driver', 'DRIVER');
    }

    if ($normalized === 'OS' || $normalized === 'OB' || str_contains($normalized, 'OFFICE')) {
        return ensureServiceType('Office Boy', 'OB');
    }

    return ensureServiceType('Staff', 'STAFF');
}

function ensureUnmappedAttendanceWorker(): int
{
    $stmt = db()->prepare('SELECT id FROM outsource_workers WHERE worker_no = "UNMAPPED-ATTENDANCE" LIMIT 1');
    $stmt->execute();
    $row = $stmt->fetch();
    if ($row) {
        return (int) $row['id'];
    }

    return saveOutsourceWorker([
        'worker_no' => 'UNMAPPED-ATTENDANCE',
        'nik' => 'UNMAPPED-ATTENDANCE',
        'name' => 'Unmapped Attendance',
        'service_type_id' => ensureServiceType('Staff', 'STAFF'),
        'position' => 'UNMAPPED',
        'division' => 'Legacy attendance',
        'status' => 'nonaktif',
        'notes' => 'Placeholder untuk baris ckbpayroll.attendances tanpa employee_id.',
    ]);
}

function importLegacyEmployeesFromPayroll(): int
{
    $legacy = legacyPayrollDb();
    if (!$legacy instanceof PDO) {
        return 0;
    }

    try {
        $legacyCount = (int) $legacy->query('SELECT COUNT(*) AS total FROM employees')->fetch()['total'];
        $localCountStmt = db()->query('SELECT COUNT(*) AS total FROM outsource_workers WHERE source_employee_id IS NOT NULL');
        if ((int) $localCountStmt->fetch()['total'] >= $legacyCount && $legacyCount > 0) {
            return $legacyCount;
        }

        $employees = $legacy
            ->query(
                'SELECT id, nik, name, position, division, npwp, bpjs_kes, bpjs_tk, tax_method, marital_status,
                        children, salary_base, status, join_date, end_contract
                 FROM employees
                 ORDER BY id'
            )
            ->fetchAll();
    } catch (Throwable $e) {
        return 0;
    }

    foreach ($employees as $employee) {
        $workerNo = trim((string) ($employee['nik'] ?? ''));
        if ($workerNo === '') {
            $workerNo = 'LEGACY-' . $employee['id'];
        }

        $payload = [
            'source_employee_id' => (int) $employee['id'],
            'worker_no' => $workerNo,
            'nik' => $workerNo,
            'name' => trim((string) ($employee['name'] ?? '')),
            'service_type_id' => serviceTypeIdForLegacyPosition((string) ($employee['position'] ?? '')),
            'position' => trim((string) ($employee['position'] ?? '')),
            'division' => trim((string) ($employee['division'] ?? '')),
            'npwp' => trim((string) ($employee['npwp'] ?? '')),
            'bpjs_kes' => trim((string) ($employee['bpjs_kes'] ?? '')),
            'bpjs_tk' => trim((string) ($employee['bpjs_tk'] ?? '')),
            'tax_method' => trim((string) ($employee['tax_method'] ?? '')),
            'marital_status' => trim((string) ($employee['marital_status'] ?? '')),
            'children' => (int) ($employee['children'] ?? 0),
            'join_date' => normalizeDate($employee['join_date'] ?? null),
            'end_contract' => normalizeDate($employee['end_contract'] ?? null),
            'salary_base' => (float) ($employee['salary_base'] ?? 0),
            'status' => ((int) ($employee['status'] ?? 0)) === 1 ? 'aktif' : 'nonaktif',
            'notes' => 'Import otomatis dari ckbpayroll.employees.',
        ];

        $stmt = db()->prepare('SELECT id FROM outsource_workers WHERE source_employee_id = ? OR worker_no = ? LIMIT 1');
        $stmt->execute([$payload['source_employee_id'], $payload['worker_no']]);
        $existing = $stmt->fetch();

        saveOutsourceWorker($payload, $existing ? (int) $existing['id'] : null);
    }

    return count($employees);
}

function importLegacyAttendancesFromPayroll(): int
{
    $legacy = legacyPayrollDb();
    if (!$legacy instanceof PDO) {
        return 0;
    }

    try {
        $legacyCount = (int) $legacy->query('SELECT COUNT(*) AS total FROM attendances')->fetch()['total'];
        $localCountStmt = db()->query('SELECT COUNT(*) AS total FROM outsource_attendances WHERE source_table = "attendances"');
        if ((int) $localCountStmt->fetch()['total'] >= $legacyCount && $legacyCount > 0) {
            return $legacyCount;
        }

        $attendances = $legacy
            ->query(
                'SELECT id, employee_id, attendance_date, clock_in, clock_out, aprroved, approved_by, createdate
                 FROM attendances
                 ORDER BY attendance_date, id'
            )
            ->fetchAll();
    } catch (Throwable $e) {
        return 0;
    }

    $findWorker = db()->prepare('SELECT id FROM outsource_workers WHERE source_employee_id = ? LIMIT 1');
    $findAttendance = db()->prepare('SELECT id FROM outsource_attendances WHERE source_attendance_id = ? AND source_table = "attendances" LIMIT 1');
    $insert = db()->prepare(
        'INSERT INTO outsource_attendances
         (source_attendance_id, worker_id, attendance_date, clock_in, clock_out, approved, approved_by, source_table, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, "attendances", ?)'
    );
    $update = db()->prepare(
        'UPDATE outsource_attendances
         SET worker_id = ?, attendance_date = ?, clock_in = ?, clock_out = ?, approved = ?, approved_by = ?, notes = ?, updated_at = NOW()
         WHERE id = ?'
    );

    $imported = 0;
    foreach ($attendances as $attendance) {
        if ($attendance['employee_id'] === null || $attendance['employee_id'] === '') {
            $worker = ['id' => ensureUnmappedAttendanceWorker()];
        } else {
            $findWorker->execute([(int) ($attendance['employee_id'] ?? 0)]);
            $worker = $findWorker->fetch();
            if (!$worker) {
                $worker = ['id' => ensureUnmappedAttendanceWorker()];
            }
        }

        $date = normalizeDate($attendance['attendance_date'] ?? null);
        $clockIn = normalizeTimeValue($attendance['clock_in'] ?? null);
        $clockOut = normalizeTimeValue($attendance['clock_out'] ?? null);
        $approved = !empty($attendance['aprroved']) ? 1 : 0;
        $notes = empty($attendance['employee_id'])
            ? 'Import otomatis dari ckbpayroll.attendances tanpa employee_id; perlu review.'
            : 'Import otomatis dari ckbpayroll.attendances.';

        $findAttendance->execute([(int) $attendance['id']]);
        $existing = $findAttendance->fetch();

        if ($existing) {
            $update->execute([
                (int) $worker['id'],
                $date,
                $clockIn,
                $clockOut,
                $approved,
                trim((string) ($attendance['approved_by'] ?? '')),
                $notes,
                (int) $existing['id'],
            ]);
        } else {
            $insert->execute([
                (int) $attendance['id'],
                (int) $worker['id'],
                $date,
                $clockIn,
                $clockOut,
                $approved,
                trim((string) ($attendance['approved_by'] ?? '')),
                $notes,
            ]);
        }
        $imported++;
    }

    return $imported;
}

function findOutsourceWorkerForAttendance(array $row): ?array
{
    $sourceEmployeeId = trim((string) ($row['employee_id'] ?? $row['source_employee_id'] ?? ''));
    if ($sourceEmployeeId !== '') {
        $stmt = db()->prepare('SELECT id, worker_no, name FROM outsource_workers WHERE source_employee_id = ? LIMIT 1');
        $stmt->execute([(int) $sourceEmployeeId]);
        $worker = $stmt->fetch();
        if ($worker) {
            return $worker;
        }
    }

    $workerNo = trim((string) ($row['worker_no'] ?? $row['nik'] ?? $row['pin'] ?? $row['no_karyawan'] ?? ''));
    if ($workerNo !== '') {
        $stmt = db()->prepare('SELECT id, worker_no, name FROM outsource_workers WHERE worker_no = ? OR nik = ? LIMIT 1');
        $stmt->execute([$workerNo, $workerNo]);
        $worker = $stmt->fetch();
        if ($worker) {
            return $worker;
        }
    }

    $name = trim((string) ($row['name'] ?? $row['worker_name'] ?? $row['nama'] ?? ''));
    if ($name !== '') {
        $stmt = db()->prepare('SELECT id, worker_no, name FROM outsource_workers WHERE name LIKE ? LIMIT 1');
        $stmt->execute(['%' . $name . '%']);
        $worker = $stmt->fetch();
        if ($worker) {
            return $worker;
        }
    }

    return null;
}

function normalizeAttendanceRowDate(array $row): ?string
{
    foreach (['attendance_date', 'tanggal', 'date', 'tgl'] as $field) {
        if (isset($row[$field]) && trim((string) $row[$field]) !== '') {
            return normalizeDate($row[$field]);
        }
    }

    return null;
}

function normalizeAttendanceRowTime(array $row, array $fields): ?string
{
    foreach ($fields as $field) {
        if (isset($row[$field]) && trim((string) $row[$field]) !== '') {
            return normalizeTimeValue($row[$field]);
        }
    }

    return null;
}

function importOutsourceAttendanceRows(array $rows, int $userId, string $source = 'attendances_upload'): array
{
    $batchStmt = db()->prepare('INSERT INTO import_batches (import_type, total_rows, notes) VALUES ("outsource_attendances", ?, ?)');
    $batchStmt->execute([count($rows), 'Import absensi outsource dari upload manual/API.']);
    $batchId = (int) db()->lastInsertId();

    $findExisting = db()->prepare(
        'SELECT id FROM outsource_attendances
         WHERE worker_id = ? AND attendance_date = ? AND source_table = ?
         LIMIT 1'
    );
    $insert = db()->prepare(
        'INSERT INTO outsource_attendances
         (source_attendance_id, worker_id, attendance_date, clock_in, clock_out, approved, approved_by, source_table, notes)
         VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $update = db()->prepare(
        'UPDATE outsource_attendances
         SET clock_in = ?, clock_out = ?, approved = ?, approved_by = ?, notes = ?, updated_at = NOW()
         WHERE id = ?'
    );

    $success = 0;
    $failed = 0;
    foreach ($rows as $index => $row) {
        try {
            if (!is_array($row)) {
                throw new InvalidArgumentException('Baris import tidak valid.');
            }

            $worker = findOutsourceWorkerForAttendance($row);
            if (!$worker) {
                throw new InvalidArgumentException('Tenaga tidak ditemukan dari worker_no/nik/employee_id/nama.');
            }

            $date = normalizeAttendanceRowDate($row);
            if (!$date) {
                throw new InvalidArgumentException('Tanggal absensi wajib diisi.');
            }

            $clockIn = normalizeAttendanceRowTime($row, ['clock_in', 'jam_masuk', 'masuk', 'in']);
            $clockOut = normalizeAttendanceRowTime($row, ['clock_out', 'jam_keluar', 'keluar', 'out']);
            $approved = isset($row['approved']) ? (int) !empty($row['approved']) : 0;
            $notes = trim((string) ($row['notes'] ?? $row['catatan'] ?? 'Import dari attendances_upload.'));

            $findExisting->execute([(int) $worker['id'], $date, $source]);
            $existing = $findExisting->fetch();
            if ($existing) {
                $update->execute([$clockIn, $clockOut, $approved, 'upload', $notes, (int) $existing['id']]);
            } else {
                $insert->execute([(int) $worker['id'], $date, $clockIn, $clockOut, $approved, 'upload', $source, $notes]);
            }
            $success++;
        } catch (Throwable $error) {
            $failed++;
            db()->prepare('INSERT INTO import_errors (import_batch_id, row_number, message, raw_payload) VALUES (?, ?, ?, ?)')
                ->execute([$batchId, $index + 2, $error->getMessage(), json_encode($row, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)]);
        }
    }

    db()->prepare('UPDATE import_batches SET success_rows = ?, failed_rows = ? WHERE id = ?')->execute([$success, $failed, $batchId]);
    recordAudit('outsource', 'import_attendances', 'import_batch', $batchId, $userId, ['success' => $success, 'failed' => $failed, 'source' => $source]);

    return ['batch_id' => $batchId, 'success_rows' => $success, 'failed_rows' => $failed];
}

function normalizeAttendanceStagingDate($value): ?string
{
    $raw = trim((string) ($value ?? ''));
    if ($raw === '') {
        return null;
    }

    foreach (['!d/m/Y', '!Y-m-d'] as $format) {
        $date = DateTime::createFromFormat($format, $raw);
        if ($date instanceof DateTime && $date->format(str_contains($format, 'd/m/Y') ? 'd/m/Y' : 'Y-m-d') === $raw) {
            return $date->format('Y-m-d');
        }
    }

    return normalizeDate($raw);
}

function stagingPunchStatus(string $inLabel, ?string $clockIn, string $outLabel, ?string $clockOut, ?string $date): string
{
    if ($date === null) {
        return 'invalid';
    }

    $missingIn = strtoupper(trim($inLabel)) !== 'IN' || $clockIn === null;
    $missingOut = strtoupper(trim($outLabel)) !== 'OUT' || $clockOut === null;
    if ($missingIn && $missingOut) {
        return 'missing_both';
    }
    if ($missingIn) {
        return 'missing_in';
    }
    if ($missingOut) {
        return 'missing_out';
    }

    return 'complete';
}

function exactOutsourceWorkerByNo(string $workerNo): ?array
{
    if ($workerNo === '') {
        return null;
    }
    $stmt = db()->prepare('SELECT id, worker_no, name FROM outsource_workers WHERE status = "aktif" AND (worker_no = ? OR nik = ?) LIMIT 1');
    $stmt->execute([$workerNo, $workerNo]);
    $row = $stmt->fetch();

    return $row ?: null;
}

function importOutsourceAttendanceStaging(array $data, int $userId): array
{
    $fileName = trim((string) ($data['file_name'] ?? ''));
    $checksum = strtolower(trim((string) ($data['file_checksum'] ?? '')));
    $period = periodMonth($data['period_month'] ?? null);
    $sourceSheet = trim((string) ($data['source_sheet'] ?? 'Sheet1')) ?: 'Sheet1';
    $rows = $data['rows'] ?? [];
    if ($fileName === '' || !preg_match('/^[a-f0-9]{64}$/', $checksum)) {
        throw new InvalidArgumentException('Nama file dan checksum SHA-256 wajib diisi.');
    }
    if (!is_array($rows) || count($rows) === 0) {
        throw new InvalidArgumentException('Rows raw attendance wajib diisi.');
    }

    $existing = db()->prepare('SELECT * FROM outsource_attendance_import_batches WHERE file_checksum = ? LIMIT 1');
    $existing->execute([$checksum]);
    $batch = $existing->fetch();
    if ($batch) {
        return [
            'batch_id' => (int) $batch['id'],
            'idempotent' => true,
            'source_rows' => (int) ($batch['source_rows'] ?: $batch['total_rows']),
            'total_rows' => (int) $batch['total_rows'],
            'complete_rows' => (int) $batch['complete_rows'],
            'exception_rows' => (int) $batch['exception_rows'],
            'mapped_rows' => (int) $batch['mapped_rows'],
            'unmapped_rows' => (int) $batch['unmapped_rows'],
            'skipped_rows' => (int) ($batch['skipped_rows'] ?? 0),
        ];
    }

    db()->beginTransaction();
    try {
        $batchInsert = db()->prepare(
            'INSERT INTO outsource_attendance_import_batches
             (file_name, file_checksum, period_month, source_sheet, source_rows, total_rows, status, created_by, notes)
             VALUES (?, ?, ?, ?, ?, 0, "processing", ?, ?)'
        );
        $batchInsert->execute([$fileName, $checksum, $period, $sourceSheet, count($rows), $userId, trim((string) ($data['notes'] ?? ''))]);
        $batchId = (int) db()->lastInsertId();
        $insert = db()->prepare(
            'INSERT INTO outsource_attendance_raw_punches
             (batch_id, source_sheet, source_row, raw_worker_no, worker_id, attendance_date, raw_in_label,
              raw_clock_in, raw_out_label, raw_clock_out, punch_status, mapping_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );

        $complete = 0;
        $exceptions = 0;
        $mapped = 0;
        $unmapped = 0;
        $skipped = 0;
        $accepted = 0;
        foreach ($rows as $index => $row) {
            if (!is_array($row)) {
                throw new InvalidArgumentException('Format baris staging tidak valid.');
            }
            $workerNo = trim((string) ($row['worker_no'] ?? $row['raw_worker_no'] ?? ''));
            $date = normalizeAttendanceStagingDate($row['attendance_date'] ?? $row['date'] ?? null);
            $inLabel = trim((string) ($row['in_label'] ?? $row['raw_in_label'] ?? ''));
            $outLabel = trim((string) ($row['out_label'] ?? $row['raw_out_label'] ?? ''));
            $clockIn = normalizeTimeValue($row['clock_in'] ?? $row['raw_clock_in'] ?? null);
            $clockOut = normalizeTimeValue($row['clock_out'] ?? $row['raw_clock_out'] ?? null);
            $status = stagingPunchStatus($inLabel, $clockIn, $outLabel, $clockOut, $date);
            $worker = exactOutsourceWorkerByNo($workerNo);
            if (!$worker) {
                $skipped++;
                continue;
            }
            $mappingStatus = 'mapped';
            $sourceRow = max(1, (int) ($row['source_row'] ?? ($index + 1)));

            $insert->execute([
                $batchId,
                trim((string) ($row['source_sheet'] ?? $sourceSheet)) ?: $sourceSheet,
                $sourceRow,
                $workerNo,
                $worker ? (int) $worker['id'] : null,
                $date,
                $inLabel,
                $clockIn,
                $outLabel,
                $clockOut,
                $status,
                $mappingStatus,
            ]);
            $status === 'complete' ? $complete++ : $exceptions++;
            $mapped++;
            $accepted++;
        }

        db()->prepare(
            'UPDATE outsource_attendance_import_batches
             SET total_rows = ?, complete_rows = ?, exception_rows = ?, mapped_rows = ?, unmapped_rows = ?, skipped_rows = ?, status = "completed", updated_at = NOW()
             WHERE id = ?'
        )->execute([$accepted, $complete, $exceptions, $mapped, $unmapped, $skipped, $batchId]);
        recordAudit('outsource', 'import_attendance_staging', 'outsource_attendance_import_batch', $batchId, $userId, [
            'file_checksum' => $checksum,
            'source_rows' => count($rows),
            'total_rows' => $accepted,
            'skipped_rows' => $skipped,
            'exception_rows' => $exceptions,
            'mapped_rows' => $mapped,
        ]);
        db()->commit();
    } catch (Throwable $error) {
        db()->rollBack();
        throw $error;
    }

    return [
        'batch_id' => $batchId,
        'idempotent' => false,
        'source_rows' => count($rows),
        'total_rows' => $accepted,
        'complete_rows' => $complete,
        'exception_rows' => $exceptions,
        'mapped_rows' => $mapped,
        'unmapped_rows' => $unmapped,
        'skipped_rows' => $skipped,
    ];
}

function restoreOutsourceAttendanceWorker(array $data, int $userId): array
{
    $period = periodMonth($data['period_month'] ?? null);
    $workerNo = trim((string) ($data['worker_no'] ?? ''));
    $rows = $data['rows'] ?? [];
    $worker = exactOutsourceWorkerByNo($workerNo);
    if (!$worker) {
        throw new InvalidArgumentException('Nomor tenaga belum aktif pada master.');
    }
    if (!is_array($rows) || count($rows) === 0) {
        throw new InvalidArgumentException('Baris absensi tenaga wajib diisi.');
    }
    $batchStmt = db()->prepare('SELECT * FROM outsource_attendance_import_batches WHERE period_month = ? ORDER BY id DESC LIMIT 1');
    $batchStmt->execute([$period]);
    $batch = $batchStmt->fetch();
    if (!$batch) {
        throw new InvalidArgumentException('Batch absensi periode ini belum tersedia.');
    }

    $restored = 0;
    db()->beginTransaction();
    try {
        $upsert = db()->prepare(
            'INSERT INTO outsource_attendance_raw_punches
             (batch_id, source_sheet, source_row, raw_worker_no, worker_id, attendance_date, raw_in_label,
              raw_clock_in, raw_out_label, raw_clock_out, punch_status, mapping_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "mapped")
             ON DUPLICATE KEY UPDATE raw_worker_no = VALUES(raw_worker_no), worker_id = VALUES(worker_id),
                 attendance_date = VALUES(attendance_date), raw_in_label = VALUES(raw_in_label), raw_clock_in = VALUES(raw_clock_in),
                 raw_out_label = VALUES(raw_out_label), raw_clock_out = VALUES(raw_clock_out), punch_status = VALUES(punch_status), mapping_status = "mapped"'
        );
        foreach ($rows as $index => $row) {
            if (!is_array($row) || trim((string) ($row['worker_no'] ?? '')) !== $workerNo) {
                throw new InvalidArgumentException('Semua baris restore harus memakai nomor tenaga yang sama.');
            }
            $attendanceDate = normalizeAttendanceStagingDate($row['attendance_date'] ?? null);
            if (!$attendanceDate || substr($attendanceDate, 0, 7) !== $period) {
                throw new InvalidArgumentException('Tanggal restore harus berada pada periode yang dipilih.');
            }
            $inLabel = trim((string) ($row['in_label'] ?? ''));
            $outLabel = trim((string) ($row['out_label'] ?? ''));
            $clockIn = normalizeTimeValue($row['clock_in'] ?? null);
            $clockOut = normalizeTimeValue($row['clock_out'] ?? null);
            $upsert->execute([
                (int) $batch['id'],
                trim((string) ($row['source_sheet'] ?? $batch['source_sheet'])) ?: (string) $batch['source_sheet'],
                max(1, (int) ($row['source_row'] ?? ($index + 1))),
                $workerNo,
                (int) $worker['id'],
                $attendanceDate,
                $inLabel,
                $clockIn,
                $outLabel,
                $clockOut,
                stagingPunchStatus($inLabel, $clockIn, $outLabel, $clockOut, $attendanceDate),
            ]);
            $restored++;
        }
        db()->prepare(
            'UPDATE outsource_attendance_import_batches b
             SET total_rows = (SELECT COUNT(*) FROM outsource_attendance_raw_punches r WHERE r.batch_id = b.id),
                 complete_rows = (SELECT COUNT(*) FROM outsource_attendance_raw_punches r WHERE r.batch_id = b.id AND r.punch_status = "complete"),
                 exception_rows = (SELECT COUNT(*) FROM outsource_attendance_raw_punches r WHERE r.batch_id = b.id AND r.punch_status <> "complete"),
                 mapped_rows = (SELECT COUNT(*) FROM outsource_attendance_raw_punches r WHERE r.batch_id = b.id AND r.mapping_status = "mapped"),
                 unmapped_rows = (SELECT COUNT(*) FROM outsource_attendance_raw_punches r WHERE r.batch_id = b.id AND r.mapping_status = "unmapped"),
                 skipped_rows = GREATEST(source_rows - (SELECT COUNT(*) FROM outsource_attendance_raw_punches r WHERE r.batch_id = b.id), 0),
                 updated_at = NOW()
             WHERE b.id = ?'
        )->execute([(int) $batch['id']]);
        recordAudit('outsource', 'restore_active_attendance_worker', 'outsource_attendance_import_batch', (int) $batch['id'], $userId, [
            'period_month' => $period,
            'worker_no' => $workerNo,
            'restored_rows' => $restored,
        ]);
        db()->commit();
    } catch (Throwable $error) {
        db()->rollBack();
        throw $error;
    }

    return ['batch_id' => (int) $batch['id'], 'worker_no' => $workerNo, 'restored_rows' => $restored];
}

function attendanceCorrectionPayload(array $data): array
{
    $workerId = (int) ($data['worker_id'] ?? 0);
    $clockIn = normalizeTimeValue($data['revised_clock_in'] ?? null);
    $clockOut = normalizeTimeValue($data['revised_clock_out'] ?? null);
    $reason = trim((string) ($data['reason'] ?? ''));
    if ($workerId <= 0 || $clockIn === null || $clockOut === null || $reason === '') {
        throw new InvalidArgumentException('Tenaga, jam revisi masuk/keluar, dan alasan koreksi wajib diisi.');
    }
    $nextDay = !empty($data['end_next_day']);
    $actualHours = correctionDurationHours($clockIn, $clockOut, $nextDay);
    if ($actualHours <= 0) {
        throw new InvalidArgumentException('Durasi aktual koreksi harus lebih dari 0 jam.');
    }
    $paidHours = isset($data['paid_hours']) && $data['paid_hours'] !== ''
        ? round((float) $data['paid_hours'], 2)
        : min($actualHours, 4.0);
    if ($paidHours <= 0 || $paidHours > $actualHours) {
        throw new InvalidArgumentException('Jam dibayar harus lebih dari 0 dan tidak boleh melebihi actual hours.');
    }
    $dailyLimitOverridden = $paidHours > 4.0;
    $limitOverrideReason = trim((string) ($data['limit_override_reason'] ?? ''));
    if ($dailyLimitOverridden && $limitOverrideReason === '') {
        throw new InvalidArgumentException('Alasan override wajib diisi jika jam dibayar melebihi batas normal 4 jam.');
    }

    return [
        'worker_id' => $workerId,
        'revised_clock_in' => $clockIn,
        'revised_clock_out' => $clockOut,
        'end_next_day' => $nextDay ? 1 : 0,
        'actual_hours' => $actualHours,
        'paid_hours' => $paidHours,
        'daily_limit_overridden' => $dailyLimitOverridden ? 1 : 0,
        'limit_override_reason' => $limitOverrideReason,
        'reason' => $reason,
        'overtime_reason' => trim((string) ($data['overtime_reason'] ?? '')),
        'funding_source' => strtoupper(trim((string) ($data['funding_source'] ?? 'CKB'))) ?: 'CKB',
        'evidence_reference' => trim((string) ($data['evidence_reference'] ?? '')),
    ];
}

function attendanceCorrectionById(int $id): ?array
{
    $stmt = db()->prepare('SELECT * FROM outsource_attendance_corrections WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();

    return $row ?: null;
}

function recordAttendanceCorrectionRevision(int $correctionId, string $action, int $userId): void
{
    $correction = attendanceCorrectionById($correctionId);
    if (!$correction) {
        return;
    }
    $next = db()->prepare('SELECT COALESCE(MAX(revision_no), 0) + 1 AS value FROM outsource_attendance_correction_revisions WHERE correction_id = ?');
    $next->execute([$correctionId]);
    $revisionNo = (int) $next->fetch()['value'];
    db()->prepare(
        'INSERT INTO outsource_attendance_correction_revisions (correction_id, revision_no, action, snapshot_json, user_id)
         VALUES (?, ?, ?, ?, ?)'
    )->execute([$correctionId, $revisionNo, $action, json_encode($correction, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), $userId]);
}

function saveAttendanceCorrection(int $rawPunchId, array $data, int $userId, ?int $id = null): int
{
    $payload = attendanceCorrectionPayload($data);
    $raw = db()->prepare('SELECT id FROM outsource_attendance_raw_punches WHERE id = ? LIMIT 1');
    $raw->execute([$rawPunchId]);
    if (!$raw->fetch()) {
        throw new InvalidArgumentException('Raw attendance tidak ditemukan.');
    }

    if ($id === null) {
        $existing = db()->prepare('SELECT id FROM outsource_attendance_corrections WHERE raw_punch_id = ? LIMIT 1');
        $existing->execute([$rawPunchId]);
        $row = $existing->fetch();
        if ($row) {
            $id = (int) $row['id'];
        }
    }

    if ($id !== null) {
        $current = attendanceCorrectionById($id);
        if (!$current || (int) $current['raw_punch_id'] !== $rawPunchId) {
            throw new InvalidArgumentException('Koreksi absensi tidak ditemukan.');
        }
        if (!in_array((string) $current['status'], ['draft', 'rejected'], true)) {
            throw new InvalidArgumentException('Hanya koreksi draft atau rejected yang dapat diubah.');
        }
        db()->prepare(
            'UPDATE outsource_attendance_corrections
             SET worker_id = ?, revised_clock_in = ?, revised_clock_out = ?, end_next_day = ?, reason = ?,
                 actual_hours = ?, paid_hours = ?, daily_limit_overridden = ?, limit_override_reason = ?,
                 overtime_reason = ?, funding_source = ?, evidence_reference = ?, status = "draft",
                 decision_notes = NULL, decided_by = NULL, decided_at = NULL, updated_at = NOW()
             WHERE id = ?'
        )->execute([
            $payload['worker_id'], $payload['revised_clock_in'], $payload['revised_clock_out'], $payload['end_next_day'],
            $payload['reason'], $payload['actual_hours'], $payload['paid_hours'], $payload['daily_limit_overridden'],
            $payload['limit_override_reason'], $payload['overtime_reason'], $payload['funding_source'], $payload['evidence_reference'], $id,
        ]);
        $action = 'update_draft';
    } else {
        db()->prepare(
            'INSERT INTO outsource_attendance_corrections
             (raw_punch_id, worker_id, revised_clock_in, revised_clock_out, end_next_day, actual_hours, paid_hours,
              daily_limit_overridden, limit_override_reason, reason, overtime_reason, funding_source, evidence_reference, status, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "draft", ?)'
        )->execute([
            $rawPunchId, $payload['worker_id'], $payload['revised_clock_in'], $payload['revised_clock_out'],
            $payload['end_next_day'], $payload['actual_hours'], $payload['paid_hours'], $payload['daily_limit_overridden'],
            $payload['limit_override_reason'], $payload['reason'], $payload['overtime_reason'], $payload['funding_source'],
            $payload['evidence_reference'], $userId,
        ]);
        $id = (int) db()->lastInsertId();
        $action = 'create_draft';
    }

    recordAttendanceCorrectionRevision($id, $action, $userId);
    recordAudit('outsource', $action, 'outsource_attendance_correction', $id, $userId, ['raw_punch_id' => $rawPunchId]);

    return $id;
}

function correctionDurationHours(string $clockIn, string $clockOut, bool $nextDay): float
{
    $start = strtotime('2000-01-01 ' . $clockIn);
    $endDate = $nextDay || $clockOut <= $clockIn ? '2000-01-02 ' : '2000-01-01 ';
    $end = strtotime($endDate . $clockOut);
    if ($start === false || $end === false || $end <= $start) {
        return 0;
    }

    return round(($end - $start) / 3600, 2);
}

function attendanceStagingRows(string $period, ?string $status = null): array
{
    [$start, $end] = monthRange($period);
    $where = 'WHERE r.attendance_date BETWEEN ? AND ?';
    $params = [$start, $end];
    if ($status !== null && in_array($status, ['complete', 'missing_in', 'missing_out', 'missing_both', 'invalid', 'unmapped'], true)) {
        $where .= $status === 'unmapped' ? ' AND r.mapping_status = "unmapped"' : ' AND r.punch_status = ?';
        if ($status !== 'unmapped') {
            $params[] = $status;
        }
    }
    $stmt = db()->prepare(
        "SELECT r.id, r.batch_id, r.source_sheet, r.source_row, r.raw_worker_no, r.worker_id, r.attendance_date,
                r.raw_in_label, r.raw_clock_in, r.raw_out_label, r.raw_clock_out, r.punch_status, r.mapping_status,
                w.name AS worker_name, c.id AS correction_id, c.worker_id AS correction_worker_id,
                cw.name AS correction_worker_name, c.revised_clock_in, c.revised_clock_out, c.end_next_day,
                c.actual_hours, c.paid_hours, c.daily_limit_overridden, c.limit_override_reason,
                c.reason, c.overtime_reason, c.funding_source, c.evidence_reference, c.status AS correction_status,
                c.decision_notes, c.updated_at AS correction_updated_at
         FROM outsource_attendance_raw_punches r
         LEFT JOIN outsource_workers w ON w.id = r.worker_id
         LEFT JOIN outsource_attendance_corrections c ON c.raw_punch_id = r.id
         LEFT JOIN outsource_workers cw ON cw.id = c.worker_id
         {$where}
         ORDER BY FIELD(r.punch_status, 'missing_both', 'missing_out', 'missing_in', 'invalid', 'complete'), r.attendance_date, r.source_row
         LIMIT 2000"
    );
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row['revised_duration_hours'] = $row['correction_id']
            ? correctionDurationHours((string) $row['revised_clock_in'], (string) $row['revised_clock_out'], !empty($row['end_next_day']))
            : null;
    }
    unset($row);

    return $rows;
}

function syncOutsourceOvertimeReviewIdentities(int $batchId, array $identities): void
{
    if (count($identities) === 0) {
        return;
    }
    $stmt = db()->prepare(
        'INSERT INTO outsource_overtime_review_identities
         (batch_id, source_sheet, name_row, id_row, source_name, raw_worker_no, salary_base, position)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE id_row = VALUES(id_row), source_name = VALUES(source_name), raw_worker_no = VALUES(raw_worker_no), salary_base = VALUES(salary_base), position = VALUES(position), updated_at = NOW()'
    );
    foreach ($identities as $identity) {
        $stmt->execute([
            $batchId,
            trim((string) ($identity['source_sheet'] ?? '')),
            (int) ($identity['name_row'] ?? 0),
            isset($identity['id_row']) ? (int) $identity['id_row'] : null,
            trim((string) ($identity['source_name'] ?? '')),
            trim((string) ($identity['raw_worker_no'] ?? '')),
            (float) ($identity['salary_base'] ?? 0),
            trim((string) ($identity['position'] ?? '')),
        ]);
    }
}

function importOutsourceOvertimeReview(array $data, int $userId): array
{
    $fileName = trim((string) ($data['file_name'] ?? ''));
    $checksum = strtolower(trim((string) ($data['file_checksum'] ?? '')));
    $period = periodMonth($data['period_month'] ?? null);
    $recipients = $data['recipients'] ?? [];
    $details = $data['details'] ?? [];
    $identities = is_array($data['identities'] ?? null) ? $data['identities'] : [];
    $totals = is_array($data['totals'] ?? null) ? $data['totals'] : [];
    if ($fileName === '' || !preg_match('/^[a-f0-9]{64}$/', $checksum)) {
        throw new InvalidArgumentException('Nama file dan checksum review lembur wajib diisi.');
    }
    if (!is_array($recipients) || !is_array($details) || count($recipients) === 0 || count($details) === 0) {
        throw new InvalidArgumentException('Penerima dan detail review lembur wajib diisi.');
    }

    $existing = db()->prepare('SELECT * FROM outsource_overtime_review_batches WHERE file_checksum = ? LIMIT 1');
    $existing->execute([$checksum]);
    $batch = $existing->fetch();
    if ($batch) {
        syncOutsourceOvertimeReviewIdentities((int) $batch['id'], $identities);
        return ['batch_id' => (int) $batch['id'], 'idempotent' => true, 'recipient_count' => (int) $batch['recipient_count'], 'detail_count' => (int) $batch['detail_count'], 'identity_count' => count($identities)];
    }

    db()->beginTransaction();
    try {
        $insertBatch = db()->prepare(
            'INSERT INTO outsource_overtime_review_batches
             (file_name, file_checksum, period_month, recipient_count, detail_count, overtime_total, transport_total,
              meal_total, adjustment_total, accepted_total, car_total, ckb_total, status, imported_by, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "validated", ?, ?)'
        );
        $insertBatch->execute([
            $fileName, $checksum, $period, count($recipients), count($details),
            (float) ($totals['overtime'] ?? 0), (float) ($totals['transport'] ?? 0), (float) ($totals['meal'] ?? 0),
            (float) ($totals['adjustment'] ?? 0), (float) ($totals['accepted'] ?? 0), (float) ($totals['car'] ?? 0),
            (float) ($totals['ckb'] ?? 0), $userId, trim((string) ($data['notes'] ?? '')),
        ]);
        $batchId = (int) db()->lastInsertId();
        $recipientInsert = db()->prepare(
            'INSERT INTO outsource_overtime_review_recipients
             (batch_id, source_row, sequence_no, source_name, account_no, division, overtime_amount, transport_amount,
              meal_amount, adjustment_amount, accepted_amount, car_amount, ckb_amount)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        foreach ($recipients as $recipient) {
            $recipientInsert->execute([
                $batchId, (int) ($recipient['source_row'] ?? 0), isset($recipient['sequence_no']) ? (int) $recipient['sequence_no'] : null,
                trim((string) ($recipient['source_name'] ?? '')), trim((string) ($recipient['account_no'] ?? '')),
                trim((string) ($recipient['division'] ?? '')), (float) ($recipient['overtime_amount'] ?? 0),
                (float) ($recipient['transport_amount'] ?? 0), (float) ($recipient['meal_amount'] ?? 0),
                (float) ($recipient['adjustment_amount'] ?? 0), (float) ($recipient['accepted_amount'] ?? 0),
                (float) ($recipient['car_amount'] ?? 0), (float) ($recipient['ckb_amount'] ?? 0),
            ]);
        }
        syncOutsourceOvertimeReviewIdentities($batchId, $identities);
        $workerLookup = db()->prepare('SELECT id FROM outsource_workers WHERE worker_no = ? LIMIT 1');
        $detailInsert = db()->prepare(
            'INSERT INTO outsource_overtime_review_details
             (batch_id, source_sheet, source_row, sequence_no, source_name, raw_worker_no, worker_id, salary_base,
              position, overtime_date, day_flag, start_time, end_time, actual_hours, paid_hours, first_hours,
              next_hours, coefficient_hours, special_hours, excess_hours, meal_amount, funding_source, source_payload)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        foreach ($details as $detail) {
            $workerNo = trim((string) ($detail['raw_worker_no'] ?? ''));
            $workerId = null;
            if ($workerNo !== '') {
                $workerLookup->execute([$workerNo]);
                $worker = $workerLookup->fetch();
                $workerId = $worker ? (int) $worker['id'] : null;
            }
            $detailInsert->execute([
                $batchId, trim((string) ($detail['source_sheet'] ?? '')), (int) ($detail['source_row'] ?? 0),
                isset($detail['sequence_no']) ? (int) $detail['sequence_no'] : null, trim((string) ($detail['source_name'] ?? '')),
                $workerNo, $workerId, (float) ($detail['salary_base'] ?? 0), trim((string) ($detail['position'] ?? '')),
                normalizeDate($detail['overtime_date'] ?? null), trim((string) ($detail['day_flag'] ?? '')),
                normalizeTimeValue($detail['start_time'] ?? null), normalizeTimeValue($detail['end_time'] ?? null),
                (float) ($detail['actual_hours'] ?? 0), (float) ($detail['paid_hours'] ?? 0),
                (float) ($detail['first_hours'] ?? 0), (float) ($detail['next_hours'] ?? 0),
                (float) ($detail['coefficient_hours'] ?? 0), (float) ($detail['special_hours'] ?? 0),
                (float) ($detail['excess_hours'] ?? 0), (float) ($detail['meal_amount'] ?? 0),
                strtoupper(trim((string) ($detail['funding_source'] ?? ''))),
                json_encode($detail['source_payload'] ?? [], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            ]);
        }
        recordAudit('outsource', 'import_overtime_review', 'outsource_overtime_review_batch', $batchId, $userId, ['period_month' => $period, 'recipient_count' => count($recipients), 'detail_count' => count($details)]);
        db()->commit();
    } catch (Throwable $error) {
        db()->rollBack();
        throw $error;
    }

    return ['batch_id' => $batchId, 'idempotent' => false, 'recipient_count' => count($recipients), 'detail_count' => count($details), 'identity_count' => count($identities)];
}

function normalizedWorkerIdentityName(string $name): string
{
    return preg_replace('/[^A-Z0-9]/', '', strtoupper(trim($name))) ?? '';
}

function reconcileOutsourceOvertimeReview(string $period, int $userId): array
{
    $review = outsourceOvertimeReview($period);
    if (!$review) {
        throw new InvalidArgumentException('Workbook rincian lembur untuk periode ini belum diimpor.');
    }

    $batch = $review['batch'];
    $details = $review['details'];
    $identities = $review['identities'];
    $overrides = array_values(array_filter($review['overrides'], static fn ($override) => (string) $override['status'] === 'active'));
    $overrideByIdentity = [];
    $overrideBySourceName = [];
    $overrideWorkerNos = [];
    foreach ($overrides as $override) {
        $overrideByIdentity[(string) $override['source_sheet'] . '|' . (int) $override['name_row']] = (string) $override['revised_worker_no'];
        $overrideBySourceName[(string) $override['source_sheet'] . '|' . normalizedWorkerIdentityName((string) $override['source_name'])] = (string) $override['revised_worker_no'];
        $overrideWorkerNos[(string) $override['revised_worker_no']] = true;
    }
    $identityNames = [];
    $identitySources = [];
    $identityRows = count($identities) > 0 ? $identities : $details;
    foreach ($identityRows as $identity) {
        $identityKey = (string) $identity['source_sheet'] . '|' . (int) ($identity['name_row'] ?? 0);
        $sourceNameKey = (string) $identity['source_sheet'] . '|' . normalizedWorkerIdentityName((string) $identity['source_name']);
        $workerNo = trim((string) ($overrideByIdentity[$identityKey] ?? $overrideBySourceName[$sourceNameKey] ?? $identity['raw_worker_no']));
        if ($workerNo === '') {
            continue;
        }
        $normalizedName = normalizedWorkerIdentityName((string) $identity['source_name']);
        $identityNames[$workerNo][$normalizedName] = (string) $identity['source_name'];
        if (!isset($identitySources[$workerNo])) {
            $identitySources[$workerNo] = $identity;
        }
    }

    $workers = [];
    foreach (db()->query('SELECT id, worker_no, name FROM outsource_workers')->fetchAll() as $worker) {
        $workers[(string) $worker['worker_no']] = $worker;
    }
    $serviceType = db()->query('SELECT id FROM outsource_service_types ORDER BY (status = "ACTIVE") DESC, id LIMIT 1')->fetch();
    if (!$serviceType) {
        throw new RuntimeException('Master jenis layanan outsource belum tersedia.');
    }

    [$start, $end] = monthRange($period);
    $rawStmt = db()->prepare(
        'SELECT id, raw_worker_no, attendance_date
         FROM outsource_attendance_raw_punches
         WHERE attendance_date BETWEEN ? AND ?
         ORDER BY id'
    );
    $rawStmt->execute([$start, $end]);
    $rawByWorkerDate = [];
    foreach ($rawStmt->fetchAll() as $raw) {
        $key = trim((string) $raw['raw_worker_no']) . '|' . (string) $raw['attendance_date'];
        $rawByWorkerDate[$key][] = (int) $raw['id'];
    }

    $summary = [
        'detail_rows' => count($details),
        'identity_blocks' => count($identityRows),
        'active_overrides' => count($overrides),
        'identity_confirmed' => 0,
        'worker_created' => 0,
        'worker_name_updated' => 0,
        'worker_deactivated' => 0,
        'worker_reactivated' => 0,
        'raw_rows_removed' => 0,
        'matched' => 0,
        'raw_not_found' => 0,
        'missing_worker_no' => 0,
        'identity_conflict' => 0,
        'multiple_raw_rows' => 0,
    ];

    db()->beginTransaction();
    try {
        $insertWorker = db()->prepare(
            'INSERT INTO outsource_workers
             (worker_no, nik, name, service_type_id, position, division, salary_base, status, notes)
             VALUES (?, ?, ?, ?, ?, "Outsource CKB DM", ?, "aktif", ?)'
        );
        $updateWorker = db()->prepare('UPDATE outsource_workers SET name = ?, updated_at = NOW() WHERE id = ?');
        $reactivateWorker = db()->prepare('UPDATE outsource_workers SET status = "aktif", updated_at = NOW() WHERE id = ? AND status <> "aktif"');
        $insertIdentityRevision = db()->prepare(
            'INSERT IGNORE INTO outsource_worker_identity_revisions
             (worker_id, worker_no, previous_name, revised_name, action, source_file, source_checksum, source_sheet, source_row, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );

        foreach ($identityNames as $workerNo => $names) {
            if (count($names) !== 1) {
                continue;
            }
            $source = $identitySources[$workerNo];
            $revisedName = array_values($names)[0];
            $worker = $workers[$workerNo] ?? null;
            $previousName = $worker ? (string) $worker['name'] : '';
            $action = $worker ? 'identity_confirmed' : 'worker_created';
            if (!$worker) {
                $insertWorker->execute([
                    $workerNo,
                    $workerNo,
                    $revisedName,
                    (int) $serviceType['id'],
                    trim((string) ($source['position'] ?? '')),
                    (float) ($source['salary_base'] ?? 0),
                    'Dibuat dari rincian lembur ' . $period . '; identitas perlu dilengkapi dari master resmi.',
                ]);
                $worker = ['id' => (int) db()->lastInsertId(), 'worker_no' => $workerNo, 'name' => $revisedName];
                $workers[$workerNo] = $worker;
                $summary['worker_created']++;
            } elseif (normalizedWorkerIdentityName($previousName) !== normalizedWorkerIdentityName($revisedName)) {
                $updateWorker->execute([$revisedName, (int) $worker['id']]);
                $workers[$workerNo]['name'] = $revisedName;
                $summary['worker_name_updated']++;
            }
            if (isset($overrideWorkerNos[$workerNo])) {
                $reactivateWorker->execute([(int) $worker['id']]);
                $summary['worker_reactivated'] += $reactivateWorker->rowCount();
            }
            $insertIdentityRevision->execute([
                (int) $worker['id'],
                $workerNo,
                $previousName,
                $revisedName,
                $action,
                (string) $batch['file_name'],
                (string) $batch['file_checksum'],
                (string) $source['source_sheet'],
                (int) ($source['name_row'] ?? $source['source_row']),
                $userId,
            ]);
            $summary['identity_confirmed']++;
        }

        $outsideReviewStmt = db()->prepare(
            'SELECT DISTINCT w.id, w.worker_no
             FROM outsource_workers w
             JOIN outsource_attendance_raw_punches r ON r.worker_id = w.id
             WHERE r.attendance_date BETWEEN ? AND ?
               AND NOT EXISTS (
                   SELECT 1
                   FROM outsource_overtime_review_identities i
                   WHERE i.batch_id = ? AND i.raw_worker_no = w.worker_no
               )
               AND NOT EXISTS (
                   SELECT 1
                   FROM outsource_overtime_review_details d
                   WHERE d.batch_id = ? AND d.raw_worker_no = w.worker_no
               )
               AND NOT EXISTS (
                   SELECT 1
                   FROM outsource_overtime_identity_overrides o
                   WHERE o.batch_id = ? AND o.status = "active" AND o.revised_worker_no = w.worker_no
               )'
        );
        $outsideReviewStmt->execute([$start, $end, (int) $batch['id'], (int) $batch['id'], (int) $batch['id']]);
        $outsideReviewWorkers = $outsideReviewStmt->fetchAll();
        if (count($outsideReviewWorkers) > 0) {
            $deactivateWorker = db()->prepare(
                'UPDATE outsource_workers
                 SET status = "nonaktif",
                     notes = CONCAT_WS(" | ", NULLIF(TRIM(COALESCE(notes, "")), ""), ?),
                     updated_at = NOW()
                 WHERE id = ? AND status = "aktif"'
            );
            foreach ($outsideReviewWorkers as $outsideWorker) {
                $deactivateWorker->execute([
                    'Nonaktif otomatis: tidak tercantum pada rincian lembur ' . $period . '.',
                    (int) $outsideWorker['id'],
                ]);
                $summary['worker_deactivated'] += $deactivateWorker->rowCount();
            }
        }
        db()->prepare(
            'UPDATE outsource_attendance_import_batches SET source_rows = total_rows WHERE period_month = ? AND source_rows = 0'
        )->execute([$period]);
        $removeOutsideRaw = db()->prepare(
            'DELETE r
             FROM outsource_attendance_raw_punches r
             LEFT JOIN outsource_attendance_corrections c ON c.raw_punch_id = r.id
             WHERE r.attendance_date BETWEEN ? AND ?
               AND c.id IS NULL
               AND NOT EXISTS (
                   SELECT 1
                   FROM outsource_overtime_review_identities i
                   WHERE i.batch_id = ? AND i.raw_worker_no = r.raw_worker_no
               )
               AND NOT EXISTS (
                   SELECT 1
                   FROM outsource_overtime_review_details d
                   WHERE d.batch_id = ? AND d.raw_worker_no = r.raw_worker_no
               )
               AND NOT EXISTS (
                   SELECT 1
                   FROM outsource_overtime_identity_overrides o
                   WHERE o.batch_id = ? AND o.status = "active" AND o.revised_worker_no = r.raw_worker_no
               )'
        );
        $removeOutsideRaw->execute([$start, $end, (int) $batch['id'], (int) $batch['id'], (int) $batch['id']]);
        $summary['raw_rows_removed'] = $removeOutsideRaw->rowCount();
        db()->prepare(
            'UPDATE outsource_attendance_import_batches b
             SET total_rows = (SELECT COUNT(*) FROM outsource_attendance_raw_punches r WHERE r.batch_id = b.id),
                 mapped_rows = (SELECT COUNT(*) FROM outsource_attendance_raw_punches r WHERE r.batch_id = b.id AND r.mapping_status = "mapped"),
                 unmapped_rows = (SELECT COUNT(*) FROM outsource_attendance_raw_punches r WHERE r.batch_id = b.id AND r.mapping_status = "unmapped"),
                 skipped_rows = GREATEST(source_rows - (SELECT COUNT(*) FROM outsource_attendance_raw_punches r WHERE r.batch_id = b.id), 0),
                 updated_at = NOW()
             WHERE b.period_month = ?'
        )->execute([$period]);

        if (count($identities) > 0) {
            $updateIdentity = db()->prepare(
                'UPDATE outsource_overtime_review_identities SET resolved_worker_no = ?, worker_id = ?, identity_status = ?, updated_at = NOW() WHERE id = ?'
            );
            foreach ($identities as $identity) {
                $identityKey = (string) $identity['source_sheet'] . '|' . (int) $identity['name_row'];
                $sourceNameKey = (string) $identity['source_sheet'] . '|' . normalizedWorkerIdentityName((string) $identity['source_name']);
                $workerNo = trim((string) ($overrideByIdentity[$identityKey] ?? $overrideBySourceName[$sourceNameKey] ?? $identity['raw_worker_no']));
                if ($workerNo === '') {
                    $identityStatus = 'missing_worker_no';
                    $workerId = null;
                } elseif (count($identityNames[$workerNo] ?? []) !== 1) {
                    $identityStatus = 'identity_conflict';
                    $workerId = null;
                } else {
                    $identityStatus = 'confirmed';
                    $workerId = isset($workers[$workerNo]) ? (int) $workers[$workerNo]['id'] : null;
                }
                $updateIdentity->execute([$workerNo, $workerId, $identityStatus, (int) $identity['id']]);
            }
        }

        $updateDetail = db()->prepare(
            'UPDATE outsource_overtime_review_details
             SET resolved_worker_no = ?, worker_id = ?, raw_punch_id = ?, reference_status = ?, linked_at = NOW()
             WHERE id = ?'
        );
        foreach ($details as $detail) {
            $sourceNameKey = (string) $detail['source_sheet'] . '|' . normalizedWorkerIdentityName((string) $detail['source_name']);
            $workerNo = trim((string) ($overrideBySourceName[$sourceNameKey] ?? $detail['raw_worker_no']));
            $workerId = null;
            $rawPunchId = null;
            if ($workerNo === '') {
                $status = 'missing_worker_no';
            } elseif (count($identityNames[$workerNo] ?? []) !== 1) {
                $status = 'identity_conflict';
            } else {
                $workerId = isset($workers[$workerNo]) ? (int) $workers[$workerNo]['id'] : null;
                $rawMatches = $rawByWorkerDate[$workerNo . '|' . (string) $detail['overtime_date']] ?? [];
                if (count($rawMatches) === 0) {
                    $status = 'raw_not_found';
                } elseif (count($rawMatches) > 1) {
                    $status = 'multiple_raw_rows';
                } else {
                    $status = 'matched';
                    $rawPunchId = $rawMatches[0];
                }
            }
            $updateDetail->execute([$workerNo, $workerId, $rawPunchId, $status, (int) $detail['id']]);
            $summary[$status]++;
        }
        $auditData = $summary;
        $auditData['deactivated_worker_nos'] = array_values(array_map(static fn ($worker) => (string) $worker['worker_no'], $outsideReviewWorkers));
        recordAudit('outsource', 'reconcile_overtime_attendance_reference', 'outsource_overtime_review_batch', (int) $batch['id'], $userId, $auditData);
        db()->commit();
    } catch (Throwable $error) {
        db()->rollBack();
        throw $error;
    }

    return $summary;
}

function outsourceAttendanceReferenceHistory(string $period): array
{
    $review = outsourceOvertimeReview($period);
    if (!$review) {
        return ['batch' => null, 'identity_summary' => [], 'identities' => [], 'overrides' => [], 'summary' => [], 'data' => []];
    }
    $batchId = (int) $review['batch']['id'];
    $identitySummaryStmt = db()->prepare(
        'SELECT identity_status, COUNT(*) AS total
         FROM outsource_overtime_review_identities
         WHERE batch_id = ?
         GROUP BY identity_status'
    );
    $identitySummaryStmt->execute([$batchId]);
    $identityRowsStmt = db()->prepare(
        'SELECT i.id, i.source_sheet, i.name_row, i.id_row, i.source_name, i.raw_worker_no, i.resolved_worker_no,
                i.salary_base, i.position, i.identity_status, i.updated_at, w.name AS worker_name
         FROM outsource_overtime_review_identities i
         LEFT JOIN outsource_workers w ON w.id = i.worker_id
         WHERE i.batch_id = ?
         ORDER BY i.source_sheet, i.name_row'
    );
    $identityRowsStmt->execute([$batchId]);
    $summaryStmt = db()->prepare(
        'SELECT reference_status, COUNT(*) AS total
         FROM outsource_overtime_review_details
         WHERE batch_id = ?
         GROUP BY reference_status'
    );
    $summaryStmt->execute([$batchId]);
    $summary = array_column($summaryStmt->fetchAll(), 'total', 'reference_status');
    $correctionSummaryStmt = db()->prepare(
        'SELECT status, COUNT(*) AS total
         FROM outsource_attendance_reconciliation_corrections
         WHERE batch_id = ?
         GROUP BY status'
    );
    $correctionSummaryStmt->execute([$batchId]);
    $rowsStmt = db()->prepare(
        'SELECT d.id, d.source_sheet, d.source_row, d.source_name, d.raw_worker_no, d.resolved_worker_no, d.overtime_date,
                d.start_time, d.end_time, d.actual_hours, d.paid_hours, d.funding_source,
                d.reference_status, d.linked_at, w.name AS worker_name,
                r.id AS raw_punch_id, r.source_sheet AS attendance_sheet, r.source_row AS attendance_row,
                r.raw_clock_in, r.raw_clock_out, r.punch_status,
                rc.id AS reconciliation_correction_id, rc.status AS reconciliation_correction_status,
                rc.reason AS reconciliation_correction_reason, rc.evidence_reference AS reconciliation_evidence_reference
         FROM outsource_overtime_review_details d
         LEFT JOIN outsource_workers w ON w.id = d.worker_id
         LEFT JOIN outsource_attendance_raw_punches r ON r.id = d.raw_punch_id
         LEFT JOIN outsource_attendance_reconciliation_corrections rc ON rc.review_detail_id = d.id
         WHERE d.batch_id = ?
         ORDER BY d.source_sheet, d.source_row'
    );
    $rowsStmt->execute([$batchId]);

    return [
        'batch' => $review['batch'],
        'identity_summary' => array_column($identitySummaryStmt->fetchAll(), 'total', 'identity_status'),
        'identities' => $identityRowsStmt->fetchAll(),
        'overrides' => $review['overrides'],
        'summary' => $summary,
        'reconciliation_correction_summary' => array_column($correctionSummaryStmt->fetchAll(), 'total', 'status'),
        'data' => $rowsStmt->fetchAll(),
    ];
}

function materializeOutsourceAttendanceReconciliationCorrections(string $period, int $userId): array
{
    $review = outsourceOvertimeReview($period);
    if (!$review) {
        throw new InvalidArgumentException('Workbook rincian lembur periode ini belum tersedia.');
    }
    $batchId = (int) $review['batch']['id'];
    db()->beginTransaction();
    try {
        $stmt = db()->prepare(
            'INSERT INTO outsource_attendance_reconciliation_corrections
             (review_detail_id, batch_id, worker_id, raw_punch_id, reference_status, status, reason, evidence_reference, created_by)
             SELECT d.id, d.batch_id, d.worker_id, d.raw_punch_id, d.reference_status,
                    IF(d.reference_status = "matched", "reconciled", "needs_review"),
                    "Rekonsiliasi koreksi dari rincian lembur; raw absensi tidak ditimpa.",
                    CONCAT(d.source_sheet, "!", d.source_row), ?
             FROM outsource_overtime_review_details d
             WHERE d.batch_id = ?
             ON DUPLICATE KEY UPDATE
                worker_id = VALUES(worker_id), raw_punch_id = VALUES(raw_punch_id),
                reference_status = VALUES(reference_status), status = VALUES(status),
                reason = VALUES(reason), evidence_reference = VALUES(evidence_reference),
                created_by = VALUES(created_by), updated_at = NOW()'
        );
        $stmt->execute([$userId, $batchId]);
        $summaryStmt = db()->prepare(
            'SELECT status, COUNT(*) AS total
             FROM outsource_attendance_reconciliation_corrections
             WHERE batch_id = ? GROUP BY status'
        );
        $summaryStmt->execute([$batchId]);
        $summary = array_column($summaryStmt->fetchAll(), 'total', 'status');
        $total = array_sum(array_map('intval', $summary));
        recordAudit('outsource', 'materialize_attendance_reconciliation_corrections', 'outsource_overtime_review_batch', $batchId, $userId, [
            'period_month' => $period,
            'total' => $total,
            'reconciled' => (int) ($summary['reconciled'] ?? 0),
            'needs_review' => (int) ($summary['needs_review'] ?? 0),
        ]);
        db()->commit();
    } catch (Throwable $error) {
        db()->rollBack();
        throw $error;
    }

    return [
        'period_month' => $period,
        'total' => $total,
        'reconciled' => (int) ($summary['reconciled'] ?? 0),
        'needs_review' => (int) ($summary['needs_review'] ?? 0),
    ];
}

function outsourceOvertimeReview(string $period): ?array
{
    $stmt = db()->prepare('SELECT * FROM outsource_overtime_review_batches WHERE period_month = ? AND status <> "cancelled" ORDER BY id DESC LIMIT 1');
    $stmt->execute([$period]);
    $batch = $stmt->fetch();
    if (!$batch) {
        return null;
    }
    $recipients = db()->prepare('SELECT * FROM outsource_overtime_review_recipients WHERE batch_id = ? ORDER BY source_row');
    $recipients->execute([(int) $batch['id']]);
    $identities = db()->prepare('SELECT * FROM outsource_overtime_review_identities WHERE batch_id = ? ORDER BY source_sheet, name_row');
    $identities->execute([(int) $batch['id']]);
    $overrides = db()->prepare('SELECT * FROM outsource_overtime_identity_overrides WHERE batch_id = ? ORDER BY source_sheet, name_row');
    $overrides->execute([(int) $batch['id']]);
    $details = db()->prepare('SELECT * FROM outsource_overtime_review_details WHERE batch_id = ? ORDER BY source_sheet, source_row');
    $details->execute([(int) $batch['id']]);

    return ['batch' => $batch, 'recipients' => $recipients->fetchAll(), 'identities' => $identities->fetchAll(), 'overrides' => $overrides->fetchAll(), 'details' => $details->fetchAll()];
}

function outsourceAssignmentPayload(array $data): array
{
    return [
        'worker_id' => (int) ($data['worker_id'] ?? 0),
        'location' => trim((string) ($data['location'] ?? '')),
        'unit' => trim((string) ($data['unit'] ?? '')),
        'supervisor' => trim((string) ($data['supervisor'] ?? '')),
        'start_date' => normalizeDate($data['start_date'] ?? null),
        'end_date' => normalizeDate($data['end_date'] ?? null),
        'status' => $data['status'] ?? 'aktif',
        'notes' => trim((string) ($data['notes'] ?? '')),
    ];
}

function saveOutsourceAssignment(array $data, ?int $id = null): int
{
    $payload = outsourceAssignmentPayload($data);
    foreach (['worker_id', 'location'] as $field) {
        if (empty($payload[$field])) {
            throw new InvalidArgumentException("Field {$field} wajib diisi.");
        }
    }

    if ($id === null) {
        $stmt = db()->prepare(
            'INSERT INTO outsource_assignments (worker_id, location, unit, supervisor, start_date, end_date, status, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $payload['worker_id'],
            $payload['location'],
            $payload['unit'],
            $payload['supervisor'],
            $payload['start_date'],
            $payload['end_date'],
            $payload['status'],
            $payload['notes'],
        ]);

        return (int) db()->lastInsertId();
    }

    $stmt = db()->prepare(
        'UPDATE outsource_assignments
         SET worker_id = ?, location = ?, unit = ?, supervisor = ?, start_date = ?, end_date = ?, status = ?, notes = ?, updated_at = NOW()
         WHERE id = ?'
    );
    $stmt->execute([
        $payload['worker_id'],
        $payload['location'],
        $payload['unit'],
        $payload['supervisor'],
        $payload['start_date'],
        $payload['end_date'],
        $payload['status'],
        $payload['notes'],
        $id,
    ]);

    return $id;
}

function outsourceOvertimeRulePayload(array $data): array
{
    return [
        'source_rule_id' => isset($data['source_rule_id']) && $data['source_rule_id'] !== '' ? (int) $data['source_rule_id'] : null,
        'position' => strtoupper(trim((string) ($data['position'] ?? ''))),
        'start_hour' => normalizeTimeValue($data['start_hour'] ?? null),
        'end_hour' => normalizeTimeValue($data['end_hour'] ?? null),
        'delay_start_hour' => (int) ($data['delay_start_hour'] ?? 0),
        'first_hours_limit' => (float) ($data['first_hours_limit'] ?? 1),
        'first_multiplier' => (float) ($data['first_multiplier'] ?? 1.5),
        'next_hours_limit' => (float) ($data['next_hours_limit'] ?? 3),
        'next_multiplier' => (float) ($data['next_multiplier'] ?? 2),
        'extra_flat_rate' => (float) ($data['extra_flat_rate'] ?? 0),
        'max_daily_hours' => (float) ($data['max_daily_hours'] ?? 4),
        'max_weekly_hours' => (float) ($data['max_weekly_hours'] ?? 18),
        'holiday_multiplier' => (float) ($data['holiday_multiplier'] ?? 2),
        'transport' => (float) ($data['transport'] ?? 0),
        'min_hour_transport' => isset($data['min_hour_transport']) && $data['min_hour_transport'] !== '' ? (float) $data['min_hour_transport'] : null,
        'min_hour_transport_holiday' => (float) ($data['min_hour_transport_holiday'] ?? 0),
        'status' => $data['status'] ?? 'aktif',
        'notes' => trim((string) ($data['notes'] ?? '')),
    ];
}

function saveOutsourceOvertimeRule(array $data, ?int $id = null): int
{
    $payload = outsourceOvertimeRulePayload($data);
    foreach (['position', 'start_hour', 'end_hour'] as $field) {
        if (empty($payload[$field])) {
            throw new InvalidArgumentException("Field {$field} wajib diisi.");
        }
    }

    if ($id === null) {
        $stmt = db()->prepare(
            'INSERT INTO outsource_overtime_rules
             (source_rule_id, position, start_hour, end_hour, delay_start_hour, first_hours_limit, first_multiplier,
              next_hours_limit, next_multiplier, extra_flat_rate, max_daily_hours, max_weekly_hours, holiday_multiplier,
              transport, min_hour_transport, min_hour_transport_holiday, status, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $payload['source_rule_id'],
            $payload['position'],
            $payload['start_hour'],
            $payload['end_hour'],
            $payload['delay_start_hour'],
            $payload['first_hours_limit'],
            $payload['first_multiplier'],
            $payload['next_hours_limit'],
            $payload['next_multiplier'],
            $payload['extra_flat_rate'],
            $payload['max_daily_hours'],
            $payload['max_weekly_hours'],
            $payload['holiday_multiplier'],
            $payload['transport'],
            $payload['min_hour_transport'],
            $payload['min_hour_transport_holiday'],
            $payload['status'],
            $payload['notes'],
        ]);

        return (int) db()->lastInsertId();
    }

    $stmt = db()->prepare(
        'UPDATE outsource_overtime_rules
         SET source_rule_id = ?, position = ?, start_hour = ?, end_hour = ?, delay_start_hour = ?,
             first_hours_limit = ?, first_multiplier = ?, next_hours_limit = ?, next_multiplier = ?,
             extra_flat_rate = ?, max_daily_hours = ?, max_weekly_hours = ?, holiday_multiplier = ?,
             transport = ?, min_hour_transport = ?, min_hour_transport_holiday = ?, status = ?, notes = ?, updated_at = NOW()
         WHERE id = ?'
    );
    $stmt->execute([
        $payload['source_rule_id'],
        $payload['position'],
        $payload['start_hour'],
        $payload['end_hour'],
        $payload['delay_start_hour'],
        $payload['first_hours_limit'],
        $payload['first_multiplier'],
        $payload['next_hours_limit'],
        $payload['next_multiplier'],
        $payload['extra_flat_rate'],
        $payload['max_daily_hours'],
        $payload['max_weekly_hours'],
        $payload['holiday_multiplier'],
        $payload['transport'],
        $payload['min_hour_transport'],
        $payload['min_hour_transport_holiday'],
        $payload['status'],
        $payload['notes'],
        $id,
    ]);

    return $id;
}

function seedOutsourceOvertimeRules(): void
{
    $rules = [
        ['source_rule_id' => 1, 'position' => 'DRIVER', 'start_hour' => '07:00:00', 'end_hour' => '08:00:00', 'delay_start_hour' => 0, 'first_hours_limit' => 1, 'first_multiplier' => 1.5, 'next_hours_limit' => 3, 'next_multiplier' => 2, 'extra_flat_rate' => 10000, 'max_daily_hours' => 4, 'max_weekly_hours' => 18, 'holiday_multiplier' => 2, 'transport' => 0, 'min_hour_transport' => null, 'min_hour_transport_holiday' => 0, 'status' => 'aktif', 'notes' => 'Import referensi ckbpayroll.overtime_rules window pagi.'],
        ['source_rule_id' => 2, 'position' => 'DRIVER', 'start_hour' => '17:00:00', 'end_hour' => '23:59:59', 'delay_start_hour' => 0, 'first_hours_limit' => 1, 'first_multiplier' => 1.5, 'next_hours_limit' => 3, 'next_multiplier' => 2, 'extra_flat_rate' => 10000, 'max_daily_hours' => 4, 'max_weekly_hours' => 18, 'holiday_multiplier' => 2, 'transport' => 10000, 'min_hour_transport' => 3, 'min_hour_transport_holiday' => 4, 'status' => 'aktif', 'notes' => 'Import referensi ckbpayroll.overtime_rules window sore.'],
        ['source_rule_id' => 3, 'position' => 'STAFF', 'start_hour' => '17:30:00', 'end_hour' => '23:59:59', 'delay_start_hour' => 0, 'first_hours_limit' => 1, 'first_multiplier' => 1.5, 'next_hours_limit' => 3, 'next_multiplier' => 2, 'extra_flat_rate' => 10000, 'max_daily_hours' => 4, 'max_weekly_hours' => 18, 'holiday_multiplier' => 2, 'transport' => 15000, 'min_hour_transport' => 3, 'min_hour_transport_holiday' => 4, 'status' => 'aktif', 'notes' => 'Import referensi ckbpayroll.overtime_rules staff.'],
        ['source_rule_id' => 4, 'position' => 'DRIVER2', 'start_hour' => '17:00:00', 'end_hour' => '23:59:59', 'delay_start_hour' => 0, 'first_hours_limit' => 1, 'first_multiplier' => 1.5, 'next_hours_limit' => 2, 'next_multiplier' => 2, 'extra_flat_rate' => 10000, 'max_daily_hours' => 4, 'max_weekly_hours' => 18, 'holiday_multiplier' => 2, 'transport' => 10000, 'min_hour_transport' => 3, 'min_hour_transport_holiday' => 4, 'status' => 'aktif', 'notes' => 'Import referensi ckbpayroll.overtime_rules DRIVER2 window sore.'],
        ['source_rule_id' => 5, 'position' => 'DRIVER2', 'start_hour' => '07:00:00', 'end_hour' => '08:00:00', 'delay_start_hour' => 0, 'first_hours_limit' => 1, 'first_multiplier' => 1.5, 'next_hours_limit' => 2, 'next_multiplier' => 2, 'extra_flat_rate' => 10000, 'max_daily_hours' => 4, 'max_weekly_hours' => 18, 'holiday_multiplier' => 2, 'transport' => 0, 'min_hour_transport' => null, 'min_hour_transport_holiday' => 0, 'status' => 'aktif', 'notes' => 'Import referensi ckbpayroll.overtime_rules DRIVER2 window pagi.'],
    ];

    foreach ($rules as $rule) {
        $stmt = db()->prepare('SELECT id FROM outsource_overtime_rules WHERE source_rule_id = ? LIMIT 1');
        $stmt->execute([$rule['source_rule_id']]);
        if (!$stmt->fetch()) {
            saveOutsourceOvertimeRule($rule);
        }
    }
}

function seedOutsourceHolidays2026(): void
{
    $source = 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025';
    $holidays = [
        ['2026-01-01', 'Tahun Baru 2026 Masehi', 'national', 1],
        ['2026-01-16', 'Isra Mikraj Nabi Muhammad SAW', 'national', 1],
        ['2026-02-16', 'Cuti Bersama Tahun Baru Imlek 2577 Kongzili', 'joint_leave', 0],
        ['2026-02-17', 'Tahun Baru Imlek 2577 Kongzili', 'national', 1],
        ['2026-03-18', 'Cuti Bersama Hari Suci Nyepi', 'joint_leave', 0],
        ['2026-03-19', 'Hari Suci Nyepi Tahun Baru Saka 1948', 'national', 1],
        ['2026-03-20', 'Cuti Bersama Hari Raya Idul Fitri 1447 H', 'joint_leave', 0],
        ['2026-03-21', 'Hari Raya Idul Fitri 1447 H', 'national', 1],
        ['2026-03-22', 'Hari Raya Idul Fitri 1447 H', 'national', 1],
        ['2026-03-23', 'Cuti Bersama Hari Raya Idul Fitri 1447 H', 'joint_leave', 0],
        ['2026-03-24', 'Cuti Bersama Hari Raya Idul Fitri 1447 H', 'joint_leave', 0],
        ['2026-04-03', 'Wafat Yesus Kristus', 'national', 1],
        ['2026-04-05', 'Hari Kebangkitan Yesus Kristus', 'national', 1],
        ['2026-05-01', 'Hari Buruh Internasional', 'national', 1],
        ['2026-05-14', 'Kenaikan Yesus Kristus', 'national', 1],
        ['2026-05-15', 'Cuti Bersama Kenaikan Yesus Kristus', 'joint_leave', 0],
        ['2026-05-27', 'Hari Raya Idul Adha 1447 H', 'national', 1],
        ['2026-05-28', 'Cuti Bersama Hari Raya Idul Adha 1447 H', 'joint_leave', 0],
        ['2026-05-31', 'Hari Raya Waisak 2570 BE', 'national', 1],
        ['2026-06-01', 'Hari Lahir Pancasila', 'national', 1],
        ['2026-06-16', 'Tahun Baru Islam 1448 H', 'national', 1],
        ['2026-08-17', 'Hari Proklamasi Kemerdekaan', 'national', 1],
        ['2026-08-25', 'Maulid Nabi Muhammad SAW', 'national', 1],
        ['2026-12-24', 'Cuti Bersama Kelahiran Yesus Kristus', 'joint_leave', 0],
        ['2026-12-25', 'Kelahiran Yesus Kristus', 'national', 1],
    ];
    $insert = db()->prepare(
        'INSERT IGNORE INTO outsource_holidays
         (holiday_date, name, holiday_type, applies_to_overtime, source)
         VALUES (?, ?, ?, ?, ?)'
    );
    foreach ($holidays as $holiday) {
        $insert->execute([$holiday[0], $holiday[1], $holiday[2], $holiday[3], $source]);
    }
}

function seedOutsourcePayComponents(): void
{
    $components = [
        ['GAJI_POKOK', 'Gaji Pokok', 'earning', 0, 1, 1],
        ['LEMBUR', 'Lembur', 'earning', 0, 1, 0],
        ['TRANSPORT_LEMBUR', 'Transport Lembur', 'earning', 0, 0, 0],
        ['BPJS_KES', 'BPJS Kesehatan', 'deduction', 0, 0, 1],
        ['BPJS_TK', 'BPJS Ketenagakerjaan', 'deduction', 0, 0, 1],
        ['PPH21', 'PPh 21', 'deduction', 0, 1, 0],
    ];

    foreach ($components as $component) {
        $stmt = db()->prepare('SELECT id FROM outsource_pay_components WHERE code = ? LIMIT 1');
        $stmt->execute([$component[0]]);
        if ($stmt->fetch()) {
            continue;
        }

        db()->prepare(
            'INSERT INTO outsource_pay_components (code, name, type, default_amount, taxable, bpjs, status)
             VALUES (?, ?, ?, ?, ?, ?, "aktif")'
        )->execute([$component[0], $component[1], $component[2], $component[3], $component[4], $component[5]]);
    }
}

function ensureOutsourcePayComponent(string $code, string $name, string $type, float $defaultAmount = 0, int $taxable = 0, int $bpjs = 0): int
{
    $normalizedCode = strtoupper(trim($code));
    $stmt = db()->prepare('SELECT id FROM outsource_pay_components WHERE code = ? LIMIT 1');
    $stmt->execute([$normalizedCode]);
    $row = $stmt->fetch();
    if ($row) {
        return (int) $row['id'];
    }

    db()->prepare(
        'INSERT INTO outsource_pay_components (code, name, type, default_amount, taxable, bpjs, status)
         VALUES (?, ?, ?, ?, ?, ?, "aktif")'
    )->execute([$normalizedCode, trim($name), $type === 'deduction' ? 'deduction' : 'earning', $defaultAmount, $taxable, $bpjs]);

    return (int) db()->lastInsertId();
}

function outsourcePayComponentPayload(array $data): array
{
    return [
        'code' => strtoupper(trim((string) ($data['code'] ?? ''))),
        'name' => trim((string) ($data['name'] ?? '')),
        'type' => ($data['type'] ?? 'earning') === 'deduction' ? 'deduction' : 'earning',
        'default_amount' => (float) ($data['default_amount'] ?? 0),
        'taxable' => !empty($data['taxable']) ? 1 : 0,
        'bpjs' => !empty($data['bpjs']) ? 1 : 0,
        'status' => ($data['status'] ?? 'aktif') === 'nonaktif' ? 'nonaktif' : 'aktif',
    ];
}

function saveOutsourcePayComponent(array $data, ?int $id = null): int
{
    $payload = outsourcePayComponentPayload($data);
    if ($payload['code'] === '' || $payload['name'] === '') {
        throw new InvalidArgumentException('Kode dan nama komponen wajib diisi.');
    }

    if ($id === null) {
        db()->prepare(
            'INSERT INTO outsource_pay_components (code, name, type, default_amount, taxable, bpjs, status)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        )->execute([$payload['code'], $payload['name'], $payload['type'], $payload['default_amount'], $payload['taxable'], $payload['bpjs'], $payload['status']]);

        return (int) db()->lastInsertId();
    }

    db()->prepare(
        'UPDATE outsource_pay_components
         SET code = ?, name = ?, type = ?, default_amount = ?, taxable = ?, bpjs = ?, status = ?, updated_at = NOW()
         WHERE id = ?'
    )->execute([$payload['code'], $payload['name'], $payload['type'], $payload['default_amount'], $payload['taxable'], $payload['bpjs'], $payload['status'], $id]);

    return $id;
}

function seedOutsourceEmployeeSalaries(): void
{
    $baseComponentId = ensureOutsourcePayComponent('GAJI_POKOK', 'Gaji Pokok', 'earning', 0, 1, 1);
    $workers = db()->query('SELECT id, salary_base FROM outsource_workers WHERE salary_base > 0')->fetchAll();
    $find = db()->prepare('SELECT id FROM outsource_employee_salaries WHERE worker_id = ? AND pay_component_id = ? LIMIT 1');
    $insert = db()->prepare(
        'INSERT INTO outsource_employee_salaries (worker_id, pay_component_id, amount, type, effective_date, notes)
         VALUES (?, ?, ?, "earning", CURDATE(), "Seed dari outsource_workers.salary_base")'
    );
    foreach ($workers as $worker) {
        $find->execute([(int) $worker['id'], $baseComponentId]);
        if (!$find->fetch()) {
            $insert->execute([(int) $worker['id'], $baseComponentId, (float) $worker['salary_base']]);
        }
    }
}

function outsourceEmployeeSalaryPayload(array $data): array
{
    return [
        'worker_id' => (int) ($data['worker_id'] ?? 0),
        'pay_component_id' => (int) ($data['pay_component_id'] ?? 0),
        'amount' => (float) ($data['amount'] ?? 0),
        'type' => ($data['type'] ?? 'earning') === 'deduction' ? 'deduction' : 'earning',
        'effective_date' => normalizeDate($data['effective_date'] ?? null),
        'notes' => trim((string) ($data['notes'] ?? '')),
    ];
}

function saveOutsourceEmployeeSalary(array $data, ?int $id = null): int
{
    $payload = outsourceEmployeeSalaryPayload($data);
    if ($payload['worker_id'] <= 0 || $payload['pay_component_id'] <= 0) {
        throw new InvalidArgumentException('Tenaga dan komponen gaji wajib diisi.');
    }

    if ($id === null) {
        db()->prepare(
            'INSERT INTO outsource_employee_salaries (worker_id, pay_component_id, amount, type, effective_date, notes)
             VALUES (?, ?, ?, ?, ?, ?)'
        )->execute([$payload['worker_id'], $payload['pay_component_id'], $payload['amount'], $payload['type'], $payload['effective_date'], $payload['notes']]);

        return (int) db()->lastInsertId();
    }

    db()->prepare(
        'UPDATE outsource_employee_salaries
         SET worker_id = ?, pay_component_id = ?, amount = ?, type = ?, effective_date = ?, notes = ?, updated_at = NOW()
         WHERE id = ?'
    )->execute([$payload['worker_id'], $payload['pay_component_id'], $payload['amount'], $payload['type'], $payload['effective_date'], $payload['notes'], $id]);

    return $id;
}

function importOutsourcePayComponentRows(array $rows, int $userId): array
{
    $batchStmt = db()->prepare('INSERT INTO import_batches (import_type, total_rows, notes) VALUES ("outsource_pay_components", ?, "Import XLSX/CSV komponen payroll outsource.")');
    $batchStmt->execute([count($rows)]);
    $batchId = (int) db()->lastInsertId();
    $find = db()->prepare('SELECT id FROM outsource_pay_components WHERE code = ? LIMIT 1');
    $success = 0;
    $failed = 0;

    foreach ($rows as $index => $row) {
        try {
            if (!is_array($row)) {
                throw new InvalidArgumentException('Baris import tidak valid.');
            }
            $payload = [
                'code' => $row['code'] ?? $row['kode'] ?? '',
                'name' => $row['name'] ?? $row['nama'] ?? $row['component_name'] ?? '',
                'type' => strtolower((string) ($row['type'] ?? $row['tipe'] ?? 'earning')) === 'deduction' ? 'deduction' : 'earning',
                'default_amount' => (float) ($row['default_amount'] ?? $row['amount'] ?? $row['nominal'] ?? 0),
                'taxable' => (int) !empty($row['taxable'] ?? $row['is_taxable'] ?? 0),
                'bpjs' => (int) !empty($row['bpjs'] ?? $row['is_bpjs'] ?? 0),
                'status' => strtolower((string) ($row['status'] ?? $row['active'] ?? 'aktif')) === 'nonaktif' ? 'nonaktif' : 'aktif',
            ];
            $code = strtoupper(trim((string) $payload['code']));
            $find->execute([$code]);
            $existing = $find->fetch();
            saveOutsourcePayComponent($payload, $existing ? (int) $existing['id'] : null);
            $success++;
        } catch (Throwable $error) {
            $failed++;
            db()->prepare('INSERT INTO import_errors (import_batch_id, row_number, message, raw_payload) VALUES (?, ?, ?, ?)')
                ->execute([$batchId, $index + 2, $error->getMessage(), json_encode($row, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)]);
        }
    }

    db()->prepare('UPDATE import_batches SET success_rows = ?, failed_rows = ? WHERE id = ?')->execute([$success, $failed, $batchId]);
    recordAudit('outsource', 'import_pay_components', 'import_batch', $batchId, $userId, ['success' => $success, 'failed' => $failed]);

    return ['batch_id' => $batchId, 'success_rows' => $success, 'failed_rows' => $failed];
}

function findOutsourceWorkerForSalaryRow(array $row): ?array
{
    if (!empty($row['worker_id'])) {
        $stmt = db()->prepare('SELECT id, worker_no, name FROM outsource_workers WHERE id = ? LIMIT 1');
        $stmt->execute([(int) $row['worker_id']]);
        $worker = $stmt->fetch();
        if ($worker) {
            return $worker;
        }
    }

    foreach (['worker_no', 'nik', 'employee_no'] as $field) {
        if (!empty($row[$field])) {
            $stmt = db()->prepare('SELECT id, worker_no, name FROM outsource_workers WHERE worker_no = ? OR nik = ? LIMIT 1');
            $stmt->execute([trim((string) $row[$field]), trim((string) $row[$field])]);
            $worker = $stmt->fetch();
            if ($worker) {
                return $worker;
            }
        }
    }

    if (!empty($row['name']) || !empty($row['worker_name']) || !empty($row['nama'])) {
        $name = trim((string) ($row['worker_name'] ?? $row['name'] ?? $row['nama']));
        $stmt = db()->prepare('SELECT id, worker_no, name FROM outsource_workers WHERE name LIKE ? LIMIT 1');
        $stmt->execute(['%' . $name . '%']);
        $worker = $stmt->fetch();
        if ($worker) {
            return $worker;
        }
    }

    return null;
}

function findOutsourcePayComponentForSalaryRow(array $row): ?array
{
    if (!empty($row['pay_component_id'])) {
        $stmt = db()->prepare('SELECT id, code, name, type FROM outsource_pay_components WHERE id = ? LIMIT 1');
        $stmt->execute([(int) $row['pay_component_id']]);
        $component = $stmt->fetch();
        if ($component) {
            return $component;
        }
    }

    $code = trim((string) ($row['component_code'] ?? $row['code'] ?? $row['kode_komponen'] ?? ''));
    if ($code !== '') {
        $stmt = db()->prepare('SELECT id, code, name, type FROM outsource_pay_components WHERE code = ? LIMIT 1');
        $stmt->execute([strtoupper($code)]);
        $component = $stmt->fetch();
        if ($component) {
            return $component;
        }
    }

    return null;
}

function importOutsourceEmployeeSalaryRows(array $rows, int $userId): array
{
    $batchStmt = db()->prepare('INSERT INTO import_batches (import_type, total_rows, notes) VALUES ("outsource_employee_salaries", ?, "Import XLSX/CSV komponen gaji tenaga outsource.")');
    $batchStmt->execute([count($rows)]);
    $batchId = (int) db()->lastInsertId();
    $findExisting = db()->prepare(
        'SELECT id FROM outsource_employee_salaries
         WHERE worker_id = ? AND pay_component_id = ? AND COALESCE(effective_date, "1000-01-01") = COALESCE(?, "1000-01-01")
         LIMIT 1'
    );
    $success = 0;
    $failed = 0;

    foreach ($rows as $index => $row) {
        try {
            if (!is_array($row)) {
                throw new InvalidArgumentException('Baris import tidak valid.');
            }
            $worker = findOutsourceWorkerForSalaryRow($row);
            if (!$worker) {
                throw new InvalidArgumentException('Tenaga tidak ditemukan.');
            }
            $component = findOutsourcePayComponentForSalaryRow($row);
            if (!$component) {
                throw new InvalidArgumentException('Komponen payroll tidak ditemukan.');
            }
            $effectiveDate = normalizeDate($row['effective_date'] ?? $row['tanggal_efektif'] ?? null);
            $payload = [
                'worker_id' => (int) $worker['id'],
                'pay_component_id' => (int) $component['id'],
                'amount' => (float) ($row['amount'] ?? $row['nominal'] ?? 0),
                'type' => strtolower((string) ($row['type'] ?? $row['tipe'] ?? $component['type'])) === 'deduction' ? 'deduction' : 'earning',
                'effective_date' => $effectiveDate,
                'notes' => trim((string) ($row['notes'] ?? $row['catatan'] ?? 'Import komponen gaji.')),
            ];
            $findExisting->execute([$payload['worker_id'], $payload['pay_component_id'], $effectiveDate]);
            $existing = $findExisting->fetch();
            saveOutsourceEmployeeSalary($payload, $existing ? (int) $existing['id'] : null);
            $success++;
        } catch (Throwable $error) {
            $failed++;
            db()->prepare('INSERT INTO import_errors (import_batch_id, row_number, message, raw_payload) VALUES (?, ?, ?, ?)')
                ->execute([$batchId, $index + 2, $error->getMessage(), json_encode($row, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)]);
        }
    }

    db()->prepare('UPDATE import_batches SET success_rows = ?, failed_rows = ? WHERE id = ?')->execute([$success, $failed, $batchId]);
    recordAudit('outsource', 'import_employee_salaries', 'import_batch', $batchId, $userId, ['success' => $success, 'failed' => $failed]);

    return ['batch_id' => $batchId, 'success_rows' => $success, 'failed_rows' => $failed];
}

function seedOutsourcePayrollTaxSettings(): void
{
    $count = (int) db()->query('SELECT COUNT(*) AS total FROM outsource_payroll_tax_settings')->fetch()['total'];
    if ($count > 0) {
        return;
    }

    db()->exec(
        'INSERT INTO outsource_payroll_tax_settings
         (bpjs_kes_percent, bpjs_tk_percent, pph21_percent, ptkp_tk0, ptkp_k0, ptkp_child, ptkp_max_children, notes)
         VALUES (1.00, 2.00, 5.00, 54000000, 58500000, 4500000, 3, "Default MVP. Sesuaikan dengan kebijakan koperasi/perusahaan sebelum payroll final.")'
    );
}

function outsourcePayrollTaxSettings(): array
{
    seedOutsourcePayrollTaxSettings();
    $row = db()->query(
        'SELECT id, bpjs_kes_percent, bpjs_tk_percent, pph21_percent, ptkp_tk0, ptkp_k0, ptkp_child, ptkp_max_children, notes, updated_at
         FROM outsource_payroll_tax_settings
         ORDER BY id DESC
         LIMIT 1'
    )->fetch();

    return $row ?: [
        'id' => null,
        'bpjs_kes_percent' => 1,
        'bpjs_tk_percent' => 2,
        'pph21_percent' => 5,
        'ptkp_tk0' => 54000000,
        'ptkp_k0' => 58500000,
        'ptkp_child' => 4500000,
        'ptkp_max_children' => 3,
        'notes' => '',
        'updated_at' => null,
    ];
}

function outsourcePayrollTaxSettingsPayload(array $data): array
{
    return [
        'bpjs_kes_percent' => max(0, (float) ($data['bpjs_kes_percent'] ?? 1)),
        'bpjs_tk_percent' => max(0, (float) ($data['bpjs_tk_percent'] ?? 2)),
        'pph21_percent' => max(0, (float) ($data['pph21_percent'] ?? 5)),
        'ptkp_tk0' => max(0, (float) ($data['ptkp_tk0'] ?? 54000000)),
        'ptkp_k0' => max(0, (float) ($data['ptkp_k0'] ?? 58500000)),
        'ptkp_child' => max(0, (float) ($data['ptkp_child'] ?? 4500000)),
        'ptkp_max_children' => max(0, min(10, (int) ($data['ptkp_max_children'] ?? 3))),
        'notes' => trim((string) ($data['notes'] ?? '')),
    ];
}

function saveOutsourcePayrollTaxSettings(array $data): array
{
    $payload = outsourcePayrollTaxSettingsPayload($data);
    seedOutsourcePayrollTaxSettings();
    $id = (int) db()->query('SELECT id FROM outsource_payroll_tax_settings ORDER BY id DESC LIMIT 1')->fetch()['id'];
    db()->prepare(
        'UPDATE outsource_payroll_tax_settings
         SET bpjs_kes_percent = ?, bpjs_tk_percent = ?, pph21_percent = ?, ptkp_tk0 = ?, ptkp_k0 = ?,
             ptkp_child = ?, ptkp_max_children = ?, notes = ?, updated_at = NOW()
         WHERE id = ?'
    )->execute([
        $payload['bpjs_kes_percent'],
        $payload['bpjs_tk_percent'],
        $payload['pph21_percent'],
        $payload['ptkp_tk0'],
        $payload['ptkp_k0'],
        $payload['ptkp_child'],
        $payload['ptkp_max_children'],
        $payload['notes'],
        $id,
    ]);

    return outsourcePayrollTaxSettings();
}

function outsourcePtkpAmount(array $worker, array $settings): float
{
    $marital = strtoupper(trim((string) ($worker['marital_status'] ?? '')));
    $base = strpos($marital, 'K') === 0 ? (float) $settings['ptkp_k0'] : (float) $settings['ptkp_tk0'];
    $children = max(0, min((int) ($worker['children'] ?? 0), (int) $settings['ptkp_max_children']));

    return $base + ($children * (float) $settings['ptkp_child']);
}

function calculateOutsourcePayrollTax(array $worker, float $gross, array $settings): array
{
    $bpjsKes = trim((string) ($worker['bpjs_kes'] ?? '')) !== '' ? round($gross * ((float) $settings['bpjs_kes_percent'] / 100), 2) : 0;
    $bpjsTk = trim((string) ($worker['bpjs_tk'] ?? '')) !== '' ? round($gross * ((float) $settings['bpjs_tk_percent'] / 100), 2) : 0;
    $ptkp = outsourcePtkpAmount($worker, $settings);
    $annualized = $gross * 12;
    $taxable = max(0, $annualized - $ptkp);
    $pph21 = round(($taxable * ((float) $settings['pph21_percent'] / 100)) / 12, 2);

    if (strtolower((string) ($worker['tax_method'] ?? '')) === 'gross_up') {
        $pph21 = round($pph21 * 1.05, 2);
    }

    return [
        'bpjs_kes' => $bpjsKes,
        'bpjs_tk' => $bpjsTk,
        'pph21' => $pph21,
        'annualized_income' => round($annualized, 2),
        'ptkp_amount' => round($ptkp, 2),
        'taxable_income' => round($taxable, 2),
        'calculation' => [
            'method' => 'mvp_monthly_annualized',
            'bpjs_kes_percent' => (float) $settings['bpjs_kes_percent'],
            'bpjs_tk_percent' => (float) $settings['bpjs_tk_percent'],
            'pph21_percent' => (float) $settings['pph21_percent'],
            'tax_method' => (string) ($worker['tax_method'] ?? ''),
            'marital_status' => (string) ($worker['marital_status'] ?? ''),
            'children' => (int) ($worker['children'] ?? 0),
        ],
    ];
}

function recordOutsourceTaxLog(int $payrollId, int $workerId, string $period, float $gross, array $taxCalc): void
{
    db()->prepare('DELETE FROM outsource_tax_pph21_logs WHERE payroll_id = ?')->execute([$payrollId]);
    db()->prepare(
        'INSERT INTO outsource_tax_pph21_logs
         (payroll_id, worker_id, period_month, gross_income, annualized_income, ptkp_amount, taxable_income,
          bpjs_kes, bpjs_tk, pph21_amount, calculation)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $payrollId,
        $workerId,
        $period,
        $gross,
        $taxCalc['annualized_income'],
        $taxCalc['ptkp_amount'],
        $taxCalc['taxable_income'],
        $taxCalc['bpjs_kes'],
        $taxCalc['bpjs_tk'],
        $taxCalc['pph21'],
        json_encode($taxCalc['calculation']),
    ]);
}

function periodMonth(?string $period = null): string
{
    $value = trim((string) ($period ?? ''));
    if ($value !== '' && preg_match('/^\d{4}-\d{2}$/', $value)) {
        return $value;
    }

    return date('Y-m');
}

function monthRange(string $period): array
{
    $start = DateTime::createFromFormat('Y-m-d', $period . '-01') ?: new DateTime(date('Y-m-01'));
    $end = clone $start;
    $end->modify('last day of this month');

    return [$start->format('Y-m-d'), $end->format('Y-m-d')];
}

function normalizeClockDateTime(string $date, ?string $time, bool $allowNextDay = false, ?string $reference = null): ?DateTime
{
    if ($time === null || trim($time) === '') {
        return null;
    }

    $value = DateTime::createFromFormat('Y-m-d H:i:s', $date . ' ' . normalizeTimeValue($time));
    if (!$value) {
        return null;
    }

    if ($allowNextDay && $reference !== null && normalizeTimeValue($time) < normalizeTimeValue($reference)) {
        $value->modify('+1 day');
    }

    return $value;
}

function roundedOvertimeHours(DateTime $start, DateTime $end): float
{
    $minutes = max(0, (int) floor(($end->getTimestamp() - $start->getTimestamp()) / 60));
    $hours = floor($minutes / 60);
    $remaining = $minutes % 60;
    if ($remaining >= 30) {
        $hours += 0.5;
    }

    return (float) $hours;
}

function isOutsourceHoliday(string $date): bool
{
    $day = (int) date('N', strtotime($date));
    if ($day >= 6) {
        return true;
    }

    $stmt = db()->prepare('SELECT id FROM outsource_holidays WHERE holiday_date = ? AND applies_to_overtime = 1 LIMIT 1');
    $stmt->execute([$date]);

    return (bool) $stmt->fetch();
}

function outsourceSalaryBaseAt(int $workerId, string $date, float $fallback): float
{
    $stmt = db()->prepare(
        'SELECT es.amount
         FROM outsource_employee_salaries es
         JOIN outsource_pay_components pc ON pc.id = es.pay_component_id
         WHERE es.worker_id = ? AND pc.code = "GAJI_POKOK" AND pc.status = "aktif"
           AND (es.effective_date IS NULL OR es.effective_date <= ?)
         ORDER BY es.effective_date DESC, es.id DESC
         LIMIT 1'
    );
    $stmt->execute([$workerId, $date]);
    $row = $stmt->fetch();

    return $row ? (float) $row['amount'] : $fallback;
}

function findOutsourceOvertimeRule(string $position, string $clockOut): ?array
{
    $normalized = strtoupper(trim($position));
    $time = normalizeTimeValue($clockOut);

    $stmt = db()->prepare(
        'SELECT *
         FROM outsource_overtime_rules
         WHERE status = "aktif" AND UPPER(position) = ?
           AND ? BETWEEN start_hour AND end_hour
         ORDER BY start_hour DESC
         LIMIT 1'
    );
    $stmt->execute([$normalized, $time]);
    $rule = $stmt->fetch();
    if ($rule) {
        return $rule;
    }

    $stmt = db()->prepare(
        'SELECT *
         FROM outsource_overtime_rules
         WHERE status = "aktif" AND UPPER(position) = ?
         ORDER BY start_hour DESC
         LIMIT 1'
    );
    $stmt->execute([$normalized]);
    $rule = $stmt->fetch();

    return $rule ?: null;
}

function calculateOutsourceOvertime(array $attendance): ?array
{
    if (empty($attendance['attendance_date']) || empty($attendance['clock_in']) || empty($attendance['clock_out'])) {
        return null;
    }

    $date = (string) $attendance['attendance_date'];
    $clockIn = normalizeTimeValue($attendance['clock_in']);
    $clockOut = normalizeTimeValue($attendance['clock_out']);
    $start = normalizeClockDateTime($date, $clockIn);
    $end = normalizeClockDateTime($date, $clockOut, true, $clockIn);
    if (!$start || !$end || $end <= $start) {
        return null;
    }

    $rule = findOutsourceOvertimeRule((string) ($attendance['position'] ?? ''), $clockOut);
    if (!$rule) {
        return null;
    }

    $isHoliday = isOutsourceHoliday($date);
    $actualHours = roundedOvertimeHours($start, $end);
    $duration = min($actualHours, (float) $rule['max_daily_hours']);
    if ($duration <= 0) {
        return null;
    }

    $salaryBase = outsourceSalaryBaseAt((int) ($attendance['worker_id'] ?? 0), $date, (float) ($attendance['salary_base'] ?? 0));
    $hourlyRate = $salaryBase > 0 ? $salaryBase / 173 : 0;
    $firstHours = min($duration, (float) $rule['first_hours_limit']);
    $nextHours = max(0, $duration - $firstHours);
    $multiplier = $isHoliday ? (float) $rule['holiday_multiplier'] : (float) $rule['next_multiplier'];
    $overtimeAmount = ($firstHours * $hourlyRate * (float) $rule['first_multiplier'])
        + ($nextHours * $hourlyRate * $multiplier)
        + (float) $rule['extra_flat_rate'];

    $transportMin = $isHoliday ? (float) $rule['min_hour_transport_holiday'] : (float) ($rule['min_hour_transport'] ?? 0);
    $transport = $duration >= $transportMin ? (float) $rule['transport'] : 0;

    return [
        'rule_id' => (int) $rule['id'],
        'period_month' => substr($date, 0, 7),
        'overtime_date' => $date,
        'start_time' => $clockIn,
        'end_time' => $clockOut,
        'duration_hours' => $duration,
        'actual_hours' => $actualHours,
        'paid_hours' => $duration,
        'excess_hours' => 0,
        'daily_limit_overridden' => 0,
        'first_hours' => $firstHours,
        'next_hours' => $nextHours,
        'overtime_amount' => round($overtimeAmount, 2),
        'transport_amount' => round($transport, 2),
        'total_amount' => round($overtimeAmount + $transport, 2),
        'is_holiday' => $isHoliday ? 1 : 0,
        '_hourly_rate' => $hourlyRate,
        '_first_multiplier' => (float) $rule['first_multiplier'],
        '_next_multiplier' => (float) $rule['next_multiplier'],
        '_holiday_multiplier' => (float) $rule['holiday_multiplier'],
        '_extra_rate' => (float) $rule['extra_flat_rate'],
        '_max_weekly_hours' => (float) $rule['max_weekly_hours'],
    ];
}

function applyWeeklyOvertimeLimit(array $calc, float $usedRegularHours): array
{
    $regularHours = (float) $calc['first_hours'] + (float) $calc['next_hours'];
    $weeklyRemaining = max(0, (float) $calc['_max_weekly_hours'] - $usedRegularHours);
    if ($regularHours <= $weeklyRemaining) {
        return $calc;
    }

    $weeklyOverflow = $regularHours - $weeklyRemaining;
    if (!empty($calc['is_holiday'])) {
        $calc['first_hours'] = 0;
        $calc['next_hours'] = $weeklyRemaining;
    } else {
        $calc['first_hours'] = min((float) $calc['first_hours'], $weeklyRemaining);
        $calc['next_hours'] = max(0, $weeklyRemaining - (float) $calc['first_hours']);
    }
    $calc['excess_hours'] = (float) $calc['excess_hours'] + $weeklyOverflow;
    $regularAmount = !empty($calc['is_holiday'])
        ? (float) $calc['next_hours'] * (float) $calc['_hourly_rate'] * (float) $calc['_holiday_multiplier']
        : ((float) $calc['first_hours'] * (float) $calc['_hourly_rate'] * (float) $calc['_first_multiplier'])
            + ((float) $calc['next_hours'] * (float) $calc['_hourly_rate'] * (float) $calc['_next_multiplier']);
    $calc['overtime_amount'] = round($regularAmount + ((float) $calc['excess_hours'] * (float) $calc['_extra_rate']), 2);
    $calc['total_amount'] = round((float) $calc['overtime_amount'] + (float) $calc['transport_amount'], 2);

    return $calc;
}

function calculateApprovedCorrectionOvertime(array $correction): ?array
{
    $date = (string) ($correction['attendance_date'] ?? '');
    $clockIn = normalizeTimeValue($correction['revised_clock_in'] ?? null);
    $clockOut = normalizeTimeValue($correction['revised_clock_out'] ?? null);
    $actualHours = (float) ($correction['actual_hours'] ?? 0);
    $paidHours = (float) ($correction['paid_hours'] ?? 0);
    if ($date === '' || $clockIn === null || $clockOut === null || $actualHours <= 0 || $paidHours <= 0 || $paidHours > $actualHours) {
        return null;
    }

    $rule = findOutsourceOvertimeRule((string) ($correction['position'] ?? ''), $clockOut);
    if (!$rule) {
        return null;
    }

    $isHoliday = isOutsourceHoliday($date);
    $regularLimit = $isHoliday ? 8.0 : (float) $rule['max_daily_hours'];
    $regularHours = min($paidHours, $regularLimit);
    $excessHours = max(0, $paidHours - $regularHours);
    $salaryBase = outsourceSalaryBaseAt((int) ($correction['worker_id'] ?? 0), $date, (float) ($correction['salary_base'] ?? 0));
    $hourlyRate = $salaryBase / 173;
    if ($isHoliday) {
        $firstHours = 0;
        $nextHours = $regularHours;
        $regularAmount = $regularHours * $hourlyRate * (float) $rule['holiday_multiplier'];
    } else {
        $firstHours = min($regularHours, (float) $rule['first_hours_limit']);
        $nextHours = max(0, $regularHours - $firstHours);
        $regularAmount = ($firstHours * $hourlyRate * (float) $rule['first_multiplier'])
            + ($nextHours * $hourlyRate * (float) $rule['next_multiplier']);
    }
    $overtimeAmount = $regularAmount + ($excessHours * (float) $rule['extra_flat_rate']);
    $transportMin = $isHoliday ? (float) $rule['min_hour_transport_holiday'] : (float) ($rule['min_hour_transport'] ?? 0);
    $transport = $paidHours >= $transportMin ? (float) $rule['transport'] : 0;

    return [
        'rule_id' => (int) $rule['id'],
        'period_month' => substr($date, 0, 7),
        'overtime_date' => $date,
        'start_time' => $clockIn,
        'end_time' => $clockOut,
        'duration_hours' => $paidHours,
        'actual_hours' => $actualHours,
        'paid_hours' => $paidHours,
        'excess_hours' => $excessHours,
        'daily_limit_overridden' => !empty($correction['daily_limit_overridden']) ? 1 : 0,
        'first_hours' => $firstHours,
        'next_hours' => $nextHours,
        'overtime_amount' => round($overtimeAmount, 2),
        'transport_amount' => round($transport, 2),
        'total_amount' => round($overtimeAmount + $transport, 2),
        'is_holiday' => $isHoliday ? 1 : 0,
        '_hourly_rate' => $hourlyRate,
        '_first_multiplier' => (float) $rule['first_multiplier'],
        '_next_multiplier' => (float) $rule['next_multiplier'],
        '_holiday_multiplier' => (float) $rule['holiday_multiplier'],
        '_extra_rate' => (float) $rule['extra_flat_rate'],
        '_max_weekly_hours' => (float) $rule['max_weekly_hours'],
    ];
}

function regenerateOutsourceOvertimeSummary(string $period): void
{
    db()->prepare('DELETE FROM outsource_overtime_summaries WHERE period_month = ?')->execute([$period]);
    db()->prepare(
        'INSERT INTO outsource_overtime_summaries
         (worker_id, period_month, total_days, total_hours, overtime_amount, transport_amount, total_amount, status)
         SELECT worker_id, period_month, COUNT(*), SUM(duration_hours), SUM(overtime_amount), SUM(transport_amount), SUM(total_amount), "draft"
         FROM outsource_overtimes
         WHERE period_month = ? AND status <> "rejected"
         GROUP BY worker_id, period_month'
    )->execute([$period]);
}

function generateOutsourceOvertimes(string $period): array
{
    [$start, $end] = monthRange($period);
    $weeklyStart = date('Y-m-d', strtotime('monday this week', strtotime($start)));
    $weeklyEnd = date('Y-m-d', strtotime('sunday this week', strtotime($end)));
    $legacyRows = db()->prepare(
        'SELECT a.id AS attendance_id, a.worker_id, a.attendance_date, a.clock_in, a.clock_out,
                w.position, w.salary_base
         FROM outsource_attendances a
         JOIN outsource_workers w ON w.id = a.worker_id
         WHERE a.attendance_date BETWEEN ? AND ?
           AND a.approved = 1
           AND a.clock_in IS NOT NULL
           AND a.clock_out IS NOT NULL
         ORDER BY a.attendance_date, a.id'
    );
    $legacyRows->execute([$start, $end]);
    $correctionRows = db()->prepare(
        'SELECT c.id AS correction_id, c.raw_punch_id, c.worker_id, c.revised_clock_in, c.revised_clock_out,
                c.actual_hours, c.paid_hours, c.daily_limit_overridden, c.limit_override_reason,
                c.overtime_reason, c.funding_source, r.attendance_date, w.position, w.salary_base
         FROM outsource_attendance_corrections c
         JOIN outsource_attendance_raw_punches r ON r.id = c.raw_punch_id
         JOIN outsource_workers w ON w.id = c.worker_id
         WHERE r.attendance_date BETWEEN ? AND ? AND c.status = "approved"
         ORDER BY r.attendance_date, c.id'
    );
    $correctionRows->execute([$weeklyStart, $weeklyEnd]);

    db()->beginTransaction();
    try {
        db()->prepare('DELETE FROM outsource_overtimes WHERE period_month = ? AND status = "generated"')->execute([$period]);
        $insert = db()->prepare(
            'INSERT INTO outsource_overtimes
             (attendance_id, source_raw_punch_id, source_correction_id, source_type, worker_id, period_month,
              overtime_date, start_time, end_time, duration_hours, actual_hours, paid_hours, excess_hours,
              daily_limit_overridden, first_hours, next_hours, overtime_amount, transport_amount, total_amount,
              rule_id, is_holiday, status, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "generated", ?)
             ON DUPLICATE KEY UPDATE
                worker_id = VALUES(worker_id), period_month = VALUES(period_month), overtime_date = VALUES(overtime_date),
                start_time = VALUES(start_time), end_time = VALUES(end_time), duration_hours = VALUES(duration_hours),
                actual_hours = VALUES(actual_hours), paid_hours = VALUES(paid_hours), excess_hours = VALUES(excess_hours),
                daily_limit_overridden = VALUES(daily_limit_overridden), first_hours = VALUES(first_hours), next_hours = VALUES(next_hours),
                overtime_amount = VALUES(overtime_amount), transport_amount = VALUES(transport_amount),
                total_amount = VALUES(total_amount), rule_id = VALUES(rule_id), is_holiday = VALUES(is_holiday),
                notes = VALUES(notes), updated_at = NOW()'
        );

        $legacyGenerated = 0;
        $correctionGenerated = 0;
        $skipped = 0;
        foreach ($legacyRows->fetchAll() as $attendance) {
            $calc = calculateOutsourceOvertime($attendance);
            if (!$calc) {
                $skipped++;
                continue;
            }

            $insert->execute([
                (int) $attendance['attendance_id'],
                null,
                null,
                'legacy_attendance',
                (int) $attendance['worker_id'],
                $calc['period_month'],
                $calc['overtime_date'],
                $calc['start_time'],
                $calc['end_time'],
                $calc['duration_hours'],
                $calc['actual_hours'],
                $calc['paid_hours'],
                $calc['excess_hours'],
                $calc['daily_limit_overridden'],
                $calc['first_hours'],
                $calc['next_hours'],
                $calc['overtime_amount'],
                $calc['transport_amount'],
                $calc['total_amount'],
                $calc['rule_id'],
                $calc['is_holiday'],
                'Generate otomatis dari absensi outsource.',
            ]);
            $legacyGenerated++;
        }
        $weeklyRegularHours = [];
        foreach ($correctionRows->fetchAll() as $correction) {
            $calc = calculateApprovedCorrectionOvertime($correction);
            if (!$calc) {
                $skipped++;
                continue;
            }
            $weekKey = (int) $correction['worker_id'] . '-' . date('o-W', strtotime((string) $correction['attendance_date']));
            $calc = applyWeeklyOvertimeLimit($calc, (float) ($weeklyRegularHours[$weekKey] ?? 0));
            $weeklyRegularHours[$weekKey] = (float) ($weeklyRegularHours[$weekKey] ?? 0)
                + (float) $calc['first_hours'] + (float) $calc['next_hours'];
            if ($calc['period_month'] !== $period) {
                continue;
            }
            $notes = 'Generate dari approved correction.';
            if (!empty($correction['limit_override_reason'])) {
                $notes .= ' Override: ' . trim((string) $correction['limit_override_reason']);
            }
            $insert->execute([
                null,
                (int) $correction['raw_punch_id'],
                (int) $correction['correction_id'],
                'approved_correction',
                (int) $correction['worker_id'],
                $calc['period_month'],
                $calc['overtime_date'],
                $calc['start_time'],
                $calc['end_time'],
                $calc['duration_hours'],
                $calc['actual_hours'],
                $calc['paid_hours'],
                $calc['excess_hours'],
                $calc['daily_limit_overridden'],
                $calc['first_hours'],
                $calc['next_hours'],
                $calc['overtime_amount'],
                $calc['transport_amount'],
                $calc['total_amount'],
                $calc['rule_id'],
                $calc['is_holiday'],
                $notes,
            ]);
            $correctionGenerated++;
        }
        regenerateOutsourceOvertimeSummary($period);
        db()->commit();
    } catch (Throwable $e) {
        db()->rollBack();
        throw $e;
    }

    return [
        'period_month' => $period,
        'generated' => $legacyGenerated + $correctionGenerated,
        'legacy_generated' => $legacyGenerated,
        'correction_generated' => $correctionGenerated,
        'skipped' => $skipped,
    ];
}

function outsourcePayrollNo(string $period, int $workerId): string
{
    return 'OPR-' . str_replace('-', '', $period) . '-' . str_pad((string) $workerId, 5, '0', STR_PAD_LEFT);
}

function generateOutsourcePayrolls(string $period): array
{
    $workers = db()->query(
        'SELECT id, name, worker_no, salary_base, npwp, bpjs_kes, bpjs_tk, tax_method, marital_status, children
         FROM outsource_workers
         WHERE status = "aktif"
         ORDER BY id'
    )->fetchAll();
    $taxSettings = outsourcePayrollTaxSettings();

    db()->beginTransaction();
    try {
        $generated = 0;
        foreach ($workers as $worker) {
            $summaryStmt = db()->prepare('SELECT * FROM outsource_overtime_summaries WHERE worker_id = ? AND period_month = ? LIMIT 1');
            $summaryStmt->execute([(int) $worker['id'], $period]);
            $summary = $summaryStmt->fetch() ?: ['overtime_amount' => 0, 'transport_amount' => 0];

            $componentStmt = db()->prepare(
                'SELECT es.id, pc.code, pc.name, es.type, es.amount
                 FROM outsource_employee_salaries es
                 JOIN outsource_pay_components pc ON pc.id = es.pay_component_id
                 WHERE es.worker_id = ?
                   AND pc.status = "aktif"
                   AND (es.effective_date IS NULL OR es.effective_date <= LAST_DAY(CONCAT(?, "-01")))
                 ORDER BY pc.code, es.effective_date DESC, es.id DESC'
            );
            $componentStmt->execute([(int) $worker['id'], $period]);
            $salaryComponents = $componentStmt->fetchAll();
            $componentCodes = [];
            $earningComponents = [];
            $deductionComponents = [];
            foreach ($salaryComponents as $component) {
                if (isset($componentCodes[$component['code']])) {
                    continue;
                }
                $componentCodes[$component['code']] = true;
                if ($component['type'] === 'deduction') {
                    $deductionComponents[] = $component;
                } else {
                    $earningComponents[] = $component;
                }
            }

            $salaryBase = (float) $worker['salary_base'];
            $componentBase = 0;
            foreach ($earningComponents as $component) {
                if ($component['code'] === 'GAJI_POKOK') {
                    $componentBase = (float) $component['amount'];
                    break;
                }
            }
            if ($componentBase > 0) {
                $salaryBase = $componentBase;
            }

            $overtimeAmount = (float) $summary['overtime_amount'];
            $transportAmount = (float) $summary['transport_amount'];
            $otherEarnings = array_sum(array_map(static fn ($component) => $component['code'] === 'GAJI_POKOK' ? 0 : (float) $component['amount'], $earningComponents));
            $componentDeductions = array_sum(array_map(static fn ($component) => (float) $component['amount'], $deductionComponents));
            $gross = $salaryBase + $otherEarnings + $overtimeAmount + $transportAmount;
            $taxCalc = calculateOutsourcePayrollTax($worker, $gross, $taxSettings);
            $bpjsKes = $taxCalc['bpjs_kes'];
            $bpjsTk = $taxCalc['bpjs_tk'];
            $pph21 = $taxCalc['pph21'];
            $deduction = $componentDeductions + $bpjsKes + $bpjsTk + $pph21;
            $net = $gross - $deduction;
            $payrollNo = outsourcePayrollNo($period, (int) $worker['id']);

            $stmt = db()->prepare('SELECT id FROM outsource_payrolls WHERE worker_id = ? AND period_month = ? LIMIT 1');
            $stmt->execute([(int) $worker['id'], $period]);
            $existing = $stmt->fetch();

            if ($existing) {
                $payrollId = (int) $existing['id'];
                db()->prepare(
                    'UPDATE outsource_payrolls
                     SET payroll_no = ?, salary_date = LAST_DAY(CONCAT(?, "-01")), salary_base = ?, overtime_amount = ?,
                         gross_income = ?, deduction_amount = ?, bpjs_kes = ?, bpjs_tk = ?, pph21 = ?, net_salary = ?,
                         status = "draft", notes = "Regenerate payroll outsource.", updated_at = NOW()
                     WHERE id = ?'
                )->execute([$payrollNo, $period, $salaryBase, $overtimeAmount + $transportAmount, $gross, $deduction, $bpjsKes, $bpjsTk, $pph21, $net, $payrollId]);
                db()->prepare('DELETE FROM outsource_payroll_details WHERE payroll_id = ?')->execute([$payrollId]);
            } else {
                db()->prepare(
                    'INSERT INTO outsource_payrolls
                     (payroll_no, worker_id, period_month, salary_date, salary_base, overtime_amount, gross_income,
                      deduction_amount, bpjs_kes, bpjs_tk, pph21, net_salary, status, notes)
                     VALUES (?, ?, ?, LAST_DAY(CONCAT(?, "-01")), ?, ?, ?, ?, ?, ?, ?, ?, "draft", "Generate payroll outsource.")'
                )->execute([$payrollNo, (int) $worker['id'], $period, $period, $salaryBase, $overtimeAmount + $transportAmount, $gross, $deduction, $bpjsKes, $bpjsTk, $pph21, $net]);
                $payrollId = (int) db()->lastInsertId();
            }

            $details = [
                ['GAJI_POKOK', 'Gaji Pokok', 'earning', $salaryBase],
            ];
            foreach ($earningComponents as $component) {
                if ($component['code'] !== 'GAJI_POKOK') {
                    $details[] = [$component['code'], $component['name'], 'earning', (float) $component['amount']];
                }
            }
            $details[] = ['LEMBUR', 'Lembur', 'earning', $overtimeAmount];
            $details[] = ['TRANSPORT_LEMBUR', 'Transport Lembur', 'earning', $transportAmount];
            foreach ($deductionComponents as $component) {
                $details[] = [$component['code'], $component['name'], 'deduction', (float) $component['amount']];
            }
            $details[] = ['BPJS_KES', 'BPJS Kesehatan', 'deduction', $bpjsKes];
            $details[] = ['BPJS_TK', 'BPJS Ketenagakerjaan', 'deduction', $bpjsTk];
            $details[] = ['PPH21', 'PPh 21', 'deduction', $pph21];
            $detailStmt = db()->prepare(
                'INSERT INTO outsource_payroll_details (payroll_id, component_code, component_name, component_type, amount)
                 VALUES (?, ?, ?, ?, ?)'
            );
            foreach ($details as $detail) {
                if ((float) $detail[3] <= 0 && $detail[0] !== 'GAJI_POKOK') {
                    continue;
                }
                $detailStmt->execute([$payrollId, $detail[0], $detail[1], $detail[2], $detail[3]]);
            }
            recordOutsourceTaxLog($payrollId, (int) $worker['id'], $period, $gross, $taxCalc);
            $generated++;
        }
        db()->commit();
    } catch (Throwable $e) {
        db()->rollBack();
        throw $e;
    }

    return ['period_month' => $period, 'generated' => $generated];
}

function generateOutsourceBilling(string $period, float $managementFee = 0, float $taxAmount = 0): array
{
    $rows = db()->prepare(
        'SELECT p.id AS payroll_id, p.worker_id, w.name AS worker_name, p.net_salary
         FROM outsource_payrolls p
         JOIN outsource_workers w ON w.id = p.worker_id
         WHERE p.period_month = ? AND p.status <> "void"
         ORDER BY w.name'
    );
    $rows->execute([$period]);
    $payrolls = $rows->fetchAll();
    $payrollAmount = array_sum(array_map(fn($row) => (float) $row['net_salary'], $payrolls));
    $total = $payrollAmount + $managementFee + $taxAmount;
    $billingNo = 'OBL-' . str_replace('-', '', $period);

    db()->beginTransaction();
    try {
        $stmt = db()->prepare('SELECT id FROM outsource_billings WHERE period_month = ? LIMIT 1');
        $stmt->execute([$period]);
        $existing = $stmt->fetch();
        if ($existing) {
            $billingId = (int) $existing['id'];
            db()->prepare(
                'UPDATE outsource_billings
                 SET billing_no = ?, total_workers = ?, payroll_amount = ?, management_fee = ?, tax_amount = ?,
                     total_amount = ?, status = "draft", updated_at = NOW()
                 WHERE id = ?'
            )->execute([$billingNo, count($payrolls), $payrollAmount, $managementFee, $taxAmount, $total, $billingId]);
            db()->prepare('DELETE FROM outsource_billing_details WHERE billing_id = ?')->execute([$billingId]);
        } else {
            db()->prepare(
                'INSERT INTO outsource_billings
                 (billing_no, period_month, total_workers, payroll_amount, management_fee, tax_amount, total_amount, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, "draft")'
            )->execute([$billingNo, $period, count($payrolls), $payrollAmount, $managementFee, $taxAmount, $total]);
            $billingId = (int) db()->lastInsertId();
        }

        $detailStmt = db()->prepare(
            'INSERT INTO outsource_billing_details (billing_id, payroll_id, worker_id, worker_name, amount)
             VALUES (?, ?, ?, ?, ?)'
        );
        foreach ($payrolls as $payroll) {
            $detailStmt->execute([$billingId, (int) $payroll['payroll_id'], (int) $payroll['worker_id'], $payroll['worker_name'], (float) $payroll['net_salary']]);
        }
        db()->commit();
    } catch (Throwable $e) {
        db()->rollBack();
        throw $e;
    }

    return ['period_month' => $period, 'billing_id' => $billingId, 'total_amount' => $total, 'total_workers' => count($payrolls)];
}

function nextOutsourceApprovalStage(string $stage): string
{
    $flow = ['atasan' => 'pengurus', 'pengurus' => 'comben', 'comben' => 'final_pengurus', 'final_pengurus' => 'done'];
    return $flow[$stage] ?? 'done';
}

function outsourceApprovalStageLabel(string $stage): string
{
    return [
        'atasan' => 'Atasan Langsung',
        'pengurus' => 'Pengurus Koperasi',
        'comben' => 'Comben / Penggajian',
        'final_pengurus' => 'Final Pengurus',
        'done' => 'Selesai',
    ][$stage] ?? $stage;
}

function outsourceApprovalDocument(string $type, int $id): ?array
{
    if ($type === 'payroll') {
        $stmt = db()->prepare(
            'SELECT p.id, p.payroll_no AS document_no, p.period_month, p.status, w.name AS subject_name, p.net_salary AS amount
             FROM outsource_payrolls p
             JOIN outsource_workers w ON w.id = p.worker_id
             WHERE p.id = ?
             LIMIT 1'
        );
    } elseif ($type === 'billing') {
        $stmt = db()->prepare(
            'SELECT id, billing_no AS document_no, period_month, status, customer_name AS subject_name, total_amount AS amount
             FROM outsource_billings
             WHERE id = ?
             LIMIT 1'
        );
    } elseif ($type === 'overtime') {
        $stmt = db()->prepare(
            'SELECT o.id, CONCAT("OT-", o.id) AS document_no, o.period_month, o.status, w.name AS subject_name, o.total_amount AS amount
             FROM outsource_overtimes o
             JOIN outsource_workers w ON w.id = o.worker_id
             WHERE o.id = ?
             LIMIT 1'
        );
    } else {
        return null;
    }
    $stmt->execute([$id]);
    $row = $stmt->fetch();

    return $row ?: null;
}

function createOutsourceApprovalSteps(int $approvalRequestId): void
{
    $stmt = db()->prepare('INSERT INTO outsource_approval_steps (approval_request_id, stage, stage_label) VALUES (?, ?, ?)');
    foreach (['atasan', 'pengurus', 'comben', 'final_pengurus'] as $stage) {
        $stmt->execute([$approvalRequestId, $stage, outsourceApprovalStageLabel($stage)]);
    }
}

function submitOutsourceApprovalRequest(string $type, int $documentId, array $user, string $notes = ''): int
{
    $document = outsourceApprovalDocument($type, $documentId);
    if (!$document) {
        throw new InvalidArgumentException('Dokumen approval outsource tidak ditemukan.');
    }

    $existing = db()->prepare('SELECT id, status FROM outsource_approval_requests WHERE document_type = ? AND document_id = ? LIMIT 1');
    $existing->execute([$type, $documentId]);
    $row = $existing->fetch();
    if ($row && (string) $row['status'] === 'PENDING') {
        return (int) $row['id'];
    }
    if ($row && (string) $row['status'] === 'APPROVED') {
        throw new InvalidArgumentException('Dokumen ini sudah approval final.');
    }

    db()->beginTransaction();
    try {
        if ($row) {
            $approvalRequestId = (int) $row['id'];
            db()->prepare(
                'UPDATE outsource_approval_requests
                 SET current_stage = "atasan", status = "PENDING", submitted_by = ?, decided_by = NULL,
                     notes = ?, submitted_at = NOW(), decided_at = NULL, updated_at = NOW()
                 WHERE id = ?'
            )->execute([(int) $user['id'], $notes, $approvalRequestId]);
            db()->prepare('DELETE FROM outsource_approval_steps WHERE approval_request_id = ?')->execute([$approvalRequestId]);
        } else {
            db()->prepare(
                'INSERT INTO outsource_approval_requests
                 (document_type, document_id, document_no, period_month, current_stage, status, submitted_by, notes)
                 VALUES (?, ?, ?, ?, "atasan", "PENDING", ?, ?)'
            )->execute([$type, $documentId, $document['document_no'], $document['period_month'], (int) $user['id'], $notes]);
            $approvalRequestId = (int) db()->lastInsertId();
        }
        createOutsourceApprovalSteps($approvalRequestId);
        recordAudit('outsource', 'submit_approval', 'outsource_approval_request', $approvalRequestId, (int) $user['id'], ['document_type' => $type, 'document_id' => $documentId]);
        db()->commit();
    } catch (Throwable $error) {
        db()->rollBack();
        throw $error;
    }

    return $approvalRequestId;
}

function finalizeOutsourceApprovalDocument(string $type, int $documentId, string $action, string $notes): void
{
    if ($type === 'payroll') {
        $status = $action === 'approve' ? 'approved' : 'void';
        db()->prepare('UPDATE outsource_payrolls SET status = ?, notes = CONCAT(COALESCE(notes, ""), " | Approval: ", ?), updated_at = NOW() WHERE id = ?')
            ->execute([$status, $notes, $documentId]);
        return;
    }
    if ($type === 'billing') {
        $status = $action === 'approve' ? 'sent' : 'void';
        db()->prepare('UPDATE outsource_billings SET status = ?, notes = CONCAT(COALESCE(notes, ""), " | Approval: ", ?), updated_at = NOW() WHERE id = ?')
            ->execute([$status, $notes, $documentId]);
        return;
    }
    if ($type === 'overtime') {
        $status = $action === 'approve' ? 'approved' : 'rejected';
        db()->prepare('UPDATE outsource_overtimes SET status = ?, notes = CONCAT(COALESCE(notes, ""), " | Approval: ", ?), updated_at = NOW() WHERE id = ?')
            ->execute([$status, $notes, $documentId]);
        $period = db()->prepare('SELECT period_month FROM outsource_overtimes WHERE id = ? LIMIT 1');
        $period->execute([$documentId]);
        $row = $period->fetch();
        if ($row) {
            regenerateOutsourceOvertimeSummary((string) $row['period_month']);
        }
    }
}

function outsourceApprovalRows(?string $period = null): array
{
    $where = '';
    $params = [];
    if ($period !== null && preg_match('/^\d{4}-\d{2}$/', $period)) {
        $where = 'WHERE r.period_month = ?';
        $params[] = $period;
    }
    $stmt = db()->prepare(
        "SELECT r.id, r.document_type, r.document_id, r.document_no, r.period_month, r.current_stage,
                r.status, r.notes, r.submitted_at, r.decided_at, u.name AS submitted_by_name
         FROM outsource_approval_requests r
         LEFT JOIN users u ON u.id = r.submitted_by
         {$where}
         ORDER BY FIELD(r.status, 'PENDING', 'REJECTED', 'APPROVED'), r.submitted_at DESC"
    );
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    if (count($rows) === 0) {
        return [];
    }

    $ids = array_map(static fn ($row) => (int) $row['id'], $rows);
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $stepStmt = db()->prepare(
        "SELECT s.approval_request_id, s.stage, s.stage_label, s.status, s.notes, s.acted_at, u.name AS approver_name
         FROM outsource_approval_steps s
         LEFT JOIN users u ON u.id = s.approver_user_id
         WHERE s.approval_request_id IN ({$placeholders})
         ORDER BY s.id"
    );
    $stepStmt->execute($ids);
    $steps = [];
    foreach ($stepStmt->fetchAll() as $step) {
        $steps[(int) $step['approval_request_id']][] = $step;
    }

    foreach ($rows as &$row) {
        $row['steps'] = $steps[(int) $row['id']] ?? [];
        $row['can_submit_again'] = $row['status'] !== 'PENDING';
    }

    return $rows;
}

function ensureCategoryId(string $name): int
{
    $categoryStmt = db()->prepare('SELECT id FROM product_categories WHERE name = ? LIMIT 1');
    $categoryStmt->execute([$name]);
    $category = $categoryStmt->fetch();

    if ($category) {
        return (int) $category['id'];
    }

    $insertCategory = db()->prepare('INSERT INTO product_categories (name, status) VALUES (?, "ACTIVE")');
    $insertCategory->execute([$name]);

    return (int) db()->lastInsertId();
}

function ensureProductOrderSchema(): void
{
    static $ready = false;

    if ($ready) {
        return;
    }

    db()->exec(
        'CREATE TABLE IF NOT EXISTS product_categories (
            id INT NOT NULL AUTO_INCREMENT,
            name VARCHAR(150) NOT NULL,
            status ENUM("ACTIVE","INACTIVE") NOT NULL DEFAULT "ACTIVE",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY product_categories_name_unique (name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS products (
            id INT NOT NULL AUTO_INCREMENT,
            category_id INT NOT NULL,
            name VARCHAR(180) NOT NULL,
            description TEXT NOT NULL,
            price DECIMAL(14,2) NOT NULL DEFAULT 0,
            stock INT NOT NULL DEFAULT 0,
            unit VARCHAR(30) NOT NULL DEFAULT "unit",
            status ENUM("Tayang","Draft") NOT NULL DEFAULT "Draft",
            image_url VARCHAR(255) DEFAULT "/images/pasar-murah-ckb.jpg",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY products_category_id_index (category_id),
            CONSTRAINT products_category_id_fk
                FOREIGN KEY (category_id) REFERENCES product_categories (id)
                ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    ensureColumn('products', 'sku', 'VARCHAR(80) NOT NULL DEFAULT "" AFTER category_id');
    ensureColumn('products', 'minimum_stock', 'INT NOT NULL DEFAULT 5 AFTER stock');
    ensureColumn('products', 'is_active', 'TINYINT(1) NOT NULL DEFAULT 1 AFTER status');
    ensureColumn('products', 'deleted_at', 'DATETIME NULL AFTER updated_at');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS stock_mutations (
            id INT NOT NULL AUTO_INCREMENT,
            product_id INT NOT NULL,
            mutation_type ENUM("INITIAL","IN","OUT","ADJUSTMENT","REVERSAL") NOT NULL,
            quantity INT NOT NULL,
            stock_before INT NOT NULL DEFAULT 0,
            stock_after INT NOT NULL DEFAULT 0,
            reference_type VARCHAR(60) NOT NULL DEFAULT "",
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    ensureColumn('stock_mutations', 'stock_before', 'INT NOT NULL DEFAULT 0 AFTER quantity');
    ensureColumn('stock_mutations', 'stock_after', 'INT NOT NULL DEFAULT 0 AFTER stock_before');
    ensureColumn('stock_mutations', 'reference_type', 'VARCHAR(60) NOT NULL DEFAULT "" AFTER stock_after');
    ensureColumn('stock_mutations', 'reference_id', 'INT NULL AFTER reference_type');
    db()->exec('ALTER TABLE stock_mutations MODIFY mutation_type ENUM("INITIAL","IN","OUT","ADJUSTMENT","REVERSAL") NOT NULL');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS orders (
            id INT NOT NULL AUTO_INCREMENT,
            order_no VARCHAR(60) NOT NULL,
            member_id INT NULL,
            member_name VARCHAR(180) NOT NULL DEFAULT "",
            member_email VARCHAR(190) NOT NULL DEFAULT "",
            status ENUM("Diajukan","Diproses","Siap Diambil","Selesai","Batal") NOT NULL DEFAULT "Diajukan",
            total_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            base_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            charges_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            unique_code INT NOT NULL DEFAULT 0,
            payable_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            financing_requested TINYINT(1) NOT NULL DEFAULT 0,
            financing_status ENUM("Tidak Ada","Diajukan","Disetujui","Ditolak") NOT NULL DEFAULT "Tidak Ada",
            down_payment DECIMAL(14,2) NOT NULL DEFAULT 0,
            financing_principal DECIMAL(14,2) NOT NULL DEFAULT 0,
            financing_tenor_months INT NOT NULL DEFAULT 0,
            financing_margin_percent DECIMAL(6,2) NOT NULL DEFAULT 0,
            loan_application_id INT NULL,
            monthly_installment DECIMAL(14,2) NOT NULL DEFAULT 0,
            fulfillment_method VARCHAR(40) NOT NULL DEFAULT "Ambil di Koperasi",
            payment_method VARCHAR(40) NOT NULL DEFAULT "Bayar di Koperasi",
            payment_status ENUM("Belum Bayar","Menunggu Verifikasi","Terverifikasi","Ditolak") NOT NULL DEFAULT "Belum Bayar",
            payment_reference_no VARCHAR(120) NOT NULL DEFAULT "",
            payment_proof_url VARCHAR(255) NOT NULL DEFAULT "",
            payment_proof_uploaded_at DATETIME NULL,
            paid_at DATETIME NULL,
            payment_verified_by INT NULL,
            contact_phone VARCHAR(60) NOT NULL DEFAULT "",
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureColumn('orders', 'base_amount', 'DECIMAL(14,2) NOT NULL DEFAULT 0 AFTER total_amount');
    ensureColumn('orders', 'charges_amount', 'DECIMAL(14,2) NOT NULL DEFAULT 0 AFTER base_amount');
    ensureColumn('orders', 'unique_code', 'INT NOT NULL DEFAULT 0 AFTER charges_amount');
    ensureColumn('orders', 'payable_amount', 'DECIMAL(14,2) NOT NULL DEFAULT 0 AFTER unique_code');
    ensureColumn('orders', 'financing_requested', 'TINYINT(1) NOT NULL DEFAULT 0 AFTER payable_amount');
    ensureColumn('orders', 'financing_status', 'ENUM("Tidak Ada","Diajukan","Disetujui","Ditolak") NOT NULL DEFAULT "Tidak Ada" AFTER financing_requested');
    ensureColumn('orders', 'down_payment', 'DECIMAL(14,2) NOT NULL DEFAULT 0 AFTER financing_status');
    ensureColumn('orders', 'financing_principal', 'DECIMAL(14,2) NOT NULL DEFAULT 0 AFTER down_payment');
    ensureColumn('orders', 'financing_tenor_months', 'INT NOT NULL DEFAULT 0 AFTER financing_principal');
    ensureColumn('orders', 'financing_margin_percent', 'DECIMAL(6,2) NOT NULL DEFAULT 0 AFTER financing_tenor_months');
    ensureColumn('orders', 'loan_application_id', 'INT NULL AFTER financing_margin_percent');
    ensureColumn('orders', 'monthly_installment', 'DECIMAL(14,2) NOT NULL DEFAULT 0 AFTER loan_application_id');
    ensureColumn('orders', 'fulfillment_method', 'VARCHAR(40) NOT NULL DEFAULT "Ambil di Koperasi" AFTER total_amount');
    ensureColumn('orders', 'payment_method', 'VARCHAR(40) NOT NULL DEFAULT "Bayar di Koperasi" AFTER fulfillment_method');
    ensureColumn('orders', 'payment_status', 'ENUM("Belum Bayar","Menunggu Verifikasi","Terverifikasi","Ditolak") NOT NULL DEFAULT "Belum Bayar" AFTER payment_method');
    db()->exec('ALTER TABLE orders MODIFY payment_status ENUM("Belum Bayar","Menunggu Verifikasi","Terverifikasi","Ditolak") NOT NULL DEFAULT "Belum Bayar"');
    ensureColumn('orders', 'payment_reference_no', 'VARCHAR(120) NOT NULL DEFAULT "" AFTER payment_status');
    ensureColumn('orders', 'payment_proof_url', 'VARCHAR(255) NOT NULL DEFAULT "" AFTER payment_reference_no');
    ensureColumn('orders', 'payment_proof_uploaded_at', 'DATETIME NULL AFTER payment_proof_url');
    ensureColumn('orders', 'paid_at', 'DATETIME NULL AFTER payment_reference_no');
    ensureColumn('orders', 'payment_verified_by', 'INT NULL AFTER paid_at');
    ensureColumn('orders', 'contact_phone', 'VARCHAR(60) NOT NULL DEFAULT "" AFTER payment_method');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS payment_settings (
            id INT NOT NULL AUTO_INCREMENT,
            transfer_enabled TINYINT(1) NOT NULL DEFAULT 1,
            unique_code_enabled TINYINT(1) NOT NULL DEFAULT 1,
            bank_name VARCHAR(120) NOT NULL DEFAULT "Bank BCA",
            account_no VARCHAR(80) NOT NULL DEFAULT "",
            account_name VARCHAR(160) NOT NULL DEFAULT "Koperasi Karyawan CKB",
            branch VARCHAR(120) NOT NULL DEFAULT "",
            instructions TEXT NULL,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    ensureColumn('payment_settings', 'transfer_enabled', 'TINYINT(1) NOT NULL DEFAULT 1 AFTER id');
    ensureColumn('payment_settings', 'unique_code_enabled', 'TINYINT(1) NOT NULL DEFAULT 1 AFTER transfer_enabled');
    ensurePaymentSetting();

    db()->exec(
        'CREATE TABLE IF NOT EXISTS order_items (
            id INT NOT NULL AUTO_INCREMENT,
            order_id INT NOT NULL,
            product_id INT NOT NULL,
            product_name VARCHAR(180) NOT NULL,
            price DECIMAL(14,2) NOT NULL DEFAULT 0,
            quantity INT NOT NULL DEFAULT 1,
            unit VARCHAR(30) NOT NULL DEFAULT "unit",
            subtotal DECIMAL(14,2) NOT NULL DEFAULT 0,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY order_items_order_id_index (order_id),
            KEY order_items_product_id_index (product_id),
            CONSTRAINT order_items_order_id_fk
                FOREIGN KEY (order_id) REFERENCES orders (id)
                ON DELETE CASCADE
                ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS order_charges (
            id INT NOT NULL AUTO_INCREMENT,
            order_id INT NOT NULL,
            charge_type VARCHAR(80) NOT NULL,
            description VARCHAR(180) NOT NULL DEFAULT "",
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY order_charges_order_id_index (order_id),
            CONSTRAINT order_charges_order_id_fk
                FOREIGN KEY (order_id) REFERENCES orders (id)
                ON DELETE CASCADE
                ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS charge_types (
            id INT NOT NULL AUTO_INCREMENT,
            name VARCHAR(120) NOT NULL,
            default_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            description VARCHAR(180) NOT NULL DEFAULT "",
            status ENUM("ACTIVE","INACTIVE") NOT NULL DEFAULT "ACTIVE",
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY charge_types_name_unique (name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );
    seedChargeType('Ongkir', 0, 'Biaya kirim');
    seedChargeType('Administrasi', 0, 'Biaya administrasi');
    seedChargeType('STNK', 0, 'Biaya pengurusan STNK');

    db()->exec(
        'CREATE TABLE IF NOT EXISTS order_status_logs (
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    db()->exec(
        'CREATE TABLE IF NOT EXISTS notifications (
            id INT NOT NULL AUTO_INCREMENT,
            user_id INT NULL,
            audience ENUM("admin","member") NOT NULL,
            title VARCHAR(180) NOT NULL,
            message TEXT NOT NULL,
            link VARCHAR(255) NOT NULL DEFAULT "",
            read_at DATETIME NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY notifications_user_index (user_id, audience),
            KEY notifications_audience_index (audience, read_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci'
    );

    ensureSeedProducts();
    $ready = true;
}

function ensureSeedProducts(): void
{
    ensureCategoryId('Buah Segar');
    ensureCategoryId('Elektronik dan Kendaraan');

    $seedProducts = [
        ['Buah Segar', 'ALP-MTG', 'Buah Alpukat Mentega', 'Alpukat matang pilihan untuk anggota koperasi. Pemesanan dapat diambil di koperasi.', 28000, 35, 10, 'kg', '/images/pasar-murah-ckb.jpg'],
        ['Elektronik dan Kendaraan', 'YAD-MTR', 'Motor Listrik Yadea', 'Contoh produk konsinyasi atau program cicilan anggota. Harga dan skema perlu dikonfirmasi pengurus.', 18500000, 3, 2, 'unit', '/images/pasar-murah-ckb.jpg'],
    ];

    foreach ($seedProducts as $product) {
        [$category, $sku, $name, $description, $price, $stock, $minimumStock, $unit, $image] = $product;
        $stmt = db()->prepare('SELECT id FROM products WHERE name = ? LIMIT 1');
        $stmt->execute([$name]);
        if ($stmt->fetch()) {
            continue;
        }

        $categoryId = ensureCategoryId($category);
        $insert = db()->prepare(
            'INSERT INTO products (category_id, sku, name, description, price, stock, minimum_stock, unit, status, image_url)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, "Tayang", ?)'
        );
        $insert->execute([$categoryId, $sku, $name, $description, $price, $stock, $minimumStock, $unit, $image]);
        $productId = (int) db()->lastInsertId();
        recordStockMutation($productId, 'INITIAL', (int) $stock, 0, (int) $stock, 'seed', null, 'Seed awal produk koperasi');
    }
}

function recordStockMutation(int $productId, string $type, int $quantity, int $before, int $after, string $referenceType = '', ?int $referenceId = null, string $notes = ''): void
{
    $stmt = db()->prepare(
        'INSERT INTO stock_mutations (product_id, mutation_type, quantity, stock_before, stock_after, reference_type, reference_id, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([$productId, $type, $quantity, $before, $after, $referenceType, $referenceId, $notes]);
}

function seedChargeType(string $name, float $amount, string $description): void
{
    $stmt = db()->prepare('SELECT id FROM charge_types WHERE name = ? LIMIT 1');
    $stmt->execute([$name]);
    if ($stmt->fetch()) {
        return;
    }

    db()->prepare('INSERT INTO charge_types (name, default_amount, description, status) VALUES (?, ?, ?, "ACTIVE")')
        ->execute([$name, $amount, $description]);
}

function ensurePaymentSetting(): void
{
    $stmt = db()->query('SELECT id FROM payment_settings ORDER BY id LIMIT 1');
    if ($stmt->fetch()) {
        return;
    }

    db()->exec(
        'INSERT INTO payment_settings (transfer_enabled, unique_code_enabled, bank_name, account_no, account_name, branch, instructions)
         VALUES (1, 1, "Bank BCA", "0000000000", "Koperasi Karyawan CKB", "Kantor Pusat", "Gunakan nominal persis sampai 3 digit terakhir agar pembayaran mudah diidentifikasi.")'
    );
}

function paymentSettingPayload(): array
{
    ensureProductOrderSchema();
    $setting = db()->query(
        'SELECT id, transfer_enabled, unique_code_enabled, bank_name, account_no, account_name, branch, instructions, updated_at
         FROM payment_settings
         ORDER BY id
         LIMIT 1'
    )->fetch();

    return [
        'id' => (int) $setting['id'],
        'transfer_enabled' => (int) $setting['transfer_enabled'],
        'unique_code_enabled' => (int) $setting['unique_code_enabled'],
        'bank_name' => $setting['bank_name'],
        'account_no' => $setting['account_no'],
        'account_name' => $setting['account_name'],
        'branch' => $setting['branch'],
        'instructions' => $setting['instructions'] ?? '',
        'updated_at' => $setting['updated_at'] ?? null,
    ];
}

function recalculateOrderAmounts(int $orderId): void
{
    $orderStmt = db()->prepare('SELECT payment_method, financing_requested, down_payment, financing_tenor_months, financing_margin_percent FROM orders WHERE id = ? LIMIT 1');
    $orderStmt->execute([$orderId]);
    $order = $orderStmt->fetch();
    if (!$order) {
        return;
    }

    $itemsStmt = db()->prepare('SELECT COALESCE(SUM(subtotal), 0) AS total FROM order_items WHERE order_id = ?');
    $itemsStmt->execute([$orderId]);
    $baseAmount = (float) $itemsStmt->fetch()['total'];

    $chargesStmt = db()->prepare('SELECT COALESCE(SUM(amount), 0) AS total FROM order_charges WHERE order_id = ?');
    $chargesStmt->execute([$orderId]);
    $chargesAmount = (float) $chargesStmt->fetch()['total'];
    $totalAmount = $baseAmount + $chargesAmount;

    $downPayment = (float) $order['down_payment'];
    $financingPrincipal = 0.0;
    $monthlyInstallment = 0.0;
    if ((int) $order['financing_requested'] === 1) {
        $financingPrincipal = max(0, $totalAmount - $downPayment);
        $tenor = max(1, (int) $order['financing_tenor_months']);
        $margin = max(0, (float) $order['financing_margin_percent']);
        $monthlyInstallment = ($financingPrincipal * (1 + ($margin / 100))) / $tenor;
    }

    $paymentSetting = paymentSettingPayload();
    $uniqueCode = ($order['payment_method'] === 'Transfer' && (int) $paymentSetting['unique_code_enabled'] === 1) ? random_int(100, 999) : 0;
    $payableBase = (int) $order['financing_requested'] === 1 ? $downPayment : $totalAmount;
    $payableAmount = $payableBase + $uniqueCode;

    db()->prepare(
        'UPDATE orders
         SET base_amount = ?, charges_amount = ?, total_amount = ?, unique_code = ?, payable_amount = ?,
             financing_principal = ?, monthly_installment = ?, updated_at = NOW()
         WHERE id = ?'
    )->execute([$baseAmount, $chargesAmount, $totalAmount, $uniqueCode, $payableAmount, $financingPrincipal, $monthlyInstallment, $orderId]);
}

function createNotification(?int $userId, string $audience, string $title, string $message, string $link = ''): void
{
    $stmt = db()->prepare('INSERT INTO notifications (user_id, audience, title, message, link) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$userId, $audience, $title, $message, $link]);
}

function findUserIdByEmail(string $email): ?int
{
    ensureAuthSchema();
    $stmt = db()->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    return $user ? (int) $user['id'] : null;
}

function notificationRowsForUser(array $user): array
{
    ensureProductOrderSchema();
    $isAdmin = isAdminLikeRole((string) $user['role']);
    if ($isAdmin) {
        $stmt = db()->prepare(
            'SELECT id, user_id, audience, title, message, link, read_at, created_at
             FROM notifications
             WHERE audience = "admin" AND (user_id IS NULL OR user_id = ?)
             ORDER BY id DESC
             LIMIT 80'
        );
        $stmt->execute([(int) $user['id']]);
    } else {
        $stmt = db()->prepare(
            'SELECT id, user_id, audience, title, message, link, read_at, created_at
             FROM notifications
             WHERE audience = "member" AND user_id = ?
             ORDER BY id DESC
             LIMIT 80'
        );
        $stmt->execute([(int) $user['id']]);
    }

    return array_map(static function ($row) {
        $row['id'] = (int) $row['id'];
        $row['user_id'] = $row['user_id'] !== null ? (int) $row['user_id'] : null;
        $row['is_read'] = $row['read_at'] !== null;
        return $row;
    }, $stmt->fetchAll());
}

function findMemberForUser(array $user): ?array
{
    ensureMemberSchema();
    $stmt = db()->prepare('SELECT id, name, email, phone, employee_status, member_status FROM members WHERE email = ? LIMIT 1');
    $stmt->execute([$user['email']]);
    $member = $stmt->fetch();

    return $member ?: null;
}

function memberDashboardSummary(array $user): array
{
    ensureSavingsLoanSchema();
    ensureProductOrderSchema();

    $member = savingLedgerMemberForRequest($user);
    $memberId = (int) $member['id'];

    $accountStmt = db()->prepare(
        'SELECT
            COALESCE(SUM(CASE WHEN status = "ACTIVE" THEN balance ELSE 0 END), 0) AS total_assets,
            COALESCE(SUM(CASE WHEN status = "ACTIVE" AND account_type = "POKOK" THEN balance ELSE 0 END), 0) AS principal,
            COALESCE(SUM(CASE WHEN status = "ACTIVE" AND account_type = "WAJIB" THEN balance ELSE 0 END), 0) AS mandatory,
            COALESCE(SUM(CASE WHEN status = "ACTIVE" AND account_type = "SUKARELA" THEN balance ELSE 0 END), 0) AS voluntary,
            COALESCE(SUM(CASE WHEN status = "ACTIVE" AND account_type = "BUNGA" THEN balance ELSE 0 END), 0) AS interest,
            COUNT(CASE WHEN status = "ACTIVE" THEN id ELSE NULL END) AS account_count,
            MAX(CASE WHEN status = "ACTIVE" THEN balance_as_of ELSE NULL END) AS balance_as_of
         FROM saving_accounts
         WHERE member_id = ?'
    );
    $accountStmt->execute([$memberId]);
    $accountSummary = $accountStmt->fetch() ?: [];

    $ledgerDateStmt = db()->prepare(
        'SELECT MAX(transaction_date) AS last_transaction_date
         FROM saving_ledger_transactions
         WHERE member_id = ? AND reversed_at IS NULL'
    );
    $ledgerDateStmt->execute([$memberId]);
    $lastLedgerDate = $ledgerDateStmt->fetch()['last_transaction_date'] ?? null;

    $applications = loanApplicationRowsForUser($user);
    $loans = loanRowsForUser($user);
    $schedules = loanScheduleRowsForUser($user);
    $orders = orderRowsForUser($user);
    $notifications = notificationRowsForUser($user);

    $activeLoans = array_values(array_filter($loans, static fn ($row) => in_array((string) ($row['status'] ?? ''), ['Berjalan', 'Macet'], true)));
    $pendingApplications = array_values(array_filter($applications, static fn ($row) => !in_array((string) ($row['status'] ?? ''), ['Ditolak', 'Dicairkan', 'Batal'], true)));
    $openSchedules = array_values(array_filter($schedules, static fn ($row) => (float) ($row['remaining_amount'] ?? 0) > 0));
    usort($openSchedules, static fn ($a, $b) => strcmp((string) ($a['due_date'] ?? ''), (string) ($b['due_date'] ?? '')));
    $nextSchedule = $openSchedules[0] ?? null;

    $activeOrders = array_values(array_filter($orders, static fn ($row) => !in_array((string) ($row['status'] ?? ''), ['Selesai', 'Batal'], true)));
    $unpaidOrders = array_values(array_filter($activeOrders, static fn ($row) => in_array((string) ($row['payment_status'] ?? ''), ['Belum Bayar', 'Menunggu Verifikasi', 'Ditolak'], true)));
    $unreadNotifications = array_values(array_filter($notifications, static fn ($row) => empty($row['is_read'])));
    $latestApplication = $applications[0] ?? null;
    $latestOrder = $orders[0] ?? null;
    $latestNotification = $notifications[0] ?? null;

    return [
        'user' => userPayload($user),
        'member' => $member,
        'savings' => [
            'total_assets' => (float) ($accountSummary['total_assets'] ?? 0),
            'principal' => (float) ($accountSummary['principal'] ?? 0),
            'mandatory' => (float) ($accountSummary['mandatory'] ?? 0),
            'voluntary' => (float) ($accountSummary['voluntary'] ?? 0),
            'interest' => (float) ($accountSummary['interest'] ?? 0),
            'account_count' => (int) ($accountSummary['account_count'] ?? 0),
            'balance_as_of' => $accountSummary['balance_as_of'] ?? null,
            'last_transaction_date' => $lastLedgerDate,
        ],
        'loans' => [
            'active_count' => count($activeLoans),
            'pending_application_count' => count($pendingApplications),
            'remaining_amount' => array_sum(array_map(static fn ($row) => (float) ($row['remaining_amount'] ?? 0), $activeLoans)),
            'overdue_amount' => array_sum(array_map(static fn ($row) => (float) ($row['overdue_amount'] ?? 0), $activeLoans)),
            'next_due_date' => $nextSchedule['due_date'] ?? null,
            'next_due_amount' => (float) ($nextSchedule['remaining_amount'] ?? 0),
            'latest_application_status' => $latestApplication['status'] ?? null,
        ],
        'orders' => [
            'active_count' => count($activeOrders),
            'unpaid_count' => count($unpaidOrders),
            'latest_status' => $latestOrder['status'] ?? null,
            'latest_payment_status' => $latestOrder['payment_status'] ?? null,
        ],
        'notifications' => [
            'unread_count' => count($unreadNotifications),
            'latest_title' => $latestNotification['title'] ?? null,
            'latest_created_at' => $latestNotification['created_at'] ?? null,
        ],
    ];
}

function loanSettingPayload(): array
{
    ensureSavingsLoanSchema();
    $row = db()->query('SELECT id, approval_mode, payroll_max_ratio, default_due_day, notes, updated_at FROM loan_settings ORDER BY id LIMIT 1')->fetch();
    return $row ?: ['id' => 1, 'approval_mode' => 'DOCUMENT', 'payroll_max_ratio' => 35, 'default_due_day' => 25, 'notes' => '', 'updated_at' => null];
}

function loanTypeSelectSql(): string
{
    return 'SELECT id, name, code, max_amount, default_tenor_months, max_tenor_months, margin_percent, limit_rule, salary_multiplier, next_month_deduction, status, updated_at FROM loan_types';
}

function findLoanTypeByCode(string $code): ?array
{
    ensureSavingsLoanSchema();
    $stmt = db()->prepare(loanTypeSelectSql() . ' WHERE code = ? AND status = "ACTIVE" LIMIT 1');
    $stmt->execute([$code]);
    $row = $stmt->fetch();

    return $row ?: null;
}

function memberSavingBalance(int $memberId): float
{
    ensureSavingsLoanSchema();
    $stmt = db()->prepare(
        "SELECT COALESCE(SUM(CASE WHEN transaction_type = 'TARIK' THEN -amount ELSE amount END), 0) AS balance
         FROM saving_transactions
         WHERE member_id = ? AND reversed_at IS NULL"
    );
    $stmt->execute([$memberId]);

    return (float) ($stmt->fetch()['balance'] ?? 0);
}

function memberSavingTypeBalance(int $memberId, int $savingTypeId): float
{
    ensureSavingsLoanSchema();
    $stmt = db()->prepare(
        "SELECT COALESCE(SUM(CASE WHEN transaction_type = 'TARIK' THEN -amount ELSE amount END), 0) AS balance
         FROM saving_transactions
         WHERE member_id = ? AND saving_type_id = ? AND reversed_at IS NULL"
    );
    $stmt->execute([$memberId, $savingTypeId]);

    return (float) ($stmt->fetch()['balance'] ?? 0);
}

function loanTypeLimit(array $loanType, float $takeHomePay, float $savingBalance): float
{
    $fixedLimit = (float) ($loanType['max_amount'] ?? 0);
    $salaryLimit = max(0, $takeHomePay * (float) ($loanType['salary_multiplier'] ?? 0));

    switch ((string) ($loanType['limit_rule'] ?? 'FIXED')) {
        case 'SAVING_BALANCE':
            return $savingBalance;
        case 'SALARY_MULTIPLE':
            return $salaryLimit;
        case 'SAVING_OR_SALARY_MULTIPLE':
            return max($savingBalance, $salaryLimit);
        default:
            return $fixedLimit;
    }
}

function nextMonthDeductionDate(string $date): string
{
    return (new DateTimeImmutable($date))->modify('first day of next month')->format('Y-m-d');
}

function savingPeriodMonth(string $date): string
{
    return (new DateTimeImmutable($date))->format('Y-m');
}

function isSavingPeriodLocked(string $date): bool
{
    ensureSavingsLoanSchema();
    $stmt = db()->prepare('SELECT status FROM saving_periods WHERE period_month = ? LIMIT 1');
    $stmt->execute([savingPeriodMonth($date)]);
    $row = $stmt->fetch();

    return $row && (string) $row['status'] === 'LOCKED';
}

function assertSavingPeriodOpen(string $date): void
{
    if (isSavingPeriodLocked($date)) {
        jsonResponse(['message' => 'Periode simpanan ' . savingPeriodMonth($date) . ' sudah dikunci.'], 422);
    }
}

function savingLedgerNetAmount(array $row): float
{
    return (float) ($row['principal_amount'] ?? 0)
        + (float) ($row['mandatory_amount'] ?? 0)
        + (float) ($row['voluntary_amount'] ?? 0)
        + (float) ($row['interest_amount'] ?? 0);
}

function savingLedgerRows(int $memberId, ?string $from = null, ?string $to = null, bool $includeReversed = false): array
{
    ensureSavingsLoanSchema();
    $where = ['member_id = ?'];
    $params = [$memberId];
    if ($to !== null) {
        $where[] = 'transaction_date <= ?';
        $params[] = $to;
    }
    if (!$includeReversed) {
        $where[] = 'reversed_at IS NULL';
    }
    $stmt = db()->prepare(
        'SELECT id, member_id, transaction_date, kode, sandi, description,
                principal_amount, mandatory_amount, voluntary_amount, interest_amount,
                reference_no, source_type, source_id, reversed_at, reversed_by, reversal_notes, created_by, created_at, updated_at
         FROM saving_ledger_transactions
         WHERE ' . implode(' AND ', $where) . '
         ORDER BY transaction_date ASC, id ASC'
    );
    $stmt->execute($params);

    $balance = 0.0;
    $rows = [];
    foreach ($stmt->fetchAll() as $row) {
        $row['id'] = (int) $row['id'];
        foreach (['principal_amount', 'mandatory_amount', 'voluntary_amount', 'interest_amount'] as $field) {
            $row[$field] = (float) $row[$field];
        }
        $balance += savingLedgerNetAmount($row);
        $row['balance'] = $balance;
        if ($from === null || (string) $row['transaction_date'] >= $from) {
            $rows[] = $row;
        }
    }

    return $rows;
}

function savingLedgerTotals(array $rows): array
{
    $totals = ['principal' => 0.0, 'mandatory' => 0.0, 'voluntary' => 0.0, 'interest' => 0.0, 'balance' => 0.0];
    foreach ($rows as $row) {
        $totals['principal'] += (float) ($row['principal_amount'] ?? 0);
        $totals['mandatory'] += (float) ($row['mandatory_amount'] ?? 0);
        $totals['voluntary'] += (float) ($row['voluntary_amount'] ?? 0);
        $totals['interest'] += (float) ($row['interest_amount'] ?? 0);
        $totals['balance'] = (float) ($row['balance'] ?? $totals['balance']);
    }
    return $totals;
}

function savingLedgerComponentBalances(int $memberId): array
{
    $rows = savingLedgerRows($memberId);
    $totals = savingLedgerTotals($rows);
    return [
        'principal_amount' => $totals['principal'],
        'mandatory_amount' => $totals['mandatory'],
        'voluntary_amount' => $totals['voluntary'],
        'interest_amount' => $totals['interest'],
    ];
}

function assertValidSavingLedgerPayload(array $data, ?int $memberId = null, bool $throw = false): array
{
    $fail = static function (string $message) use ($throw): void {
        if ($throw) {
            throw new RuntimeException($message);
        }
        jsonResponse(['message' => $message], 422);
    };
    if (trim((string) ($data['transaction_date'] ?? '')) === '' || trim((string) ($data['sandi'] ?? '')) === '') {
        $fail('Tanggal dan sandi transaksi wajib diisi.');
    }
    $transactionDate = normalizeDate($data['transaction_date']) ?? date('Y-m-d');
    if (isSavingPeriodLocked($transactionDate)) {
        $fail('Periode simpanan ' . savingPeriodMonth($transactionDate) . ' sudah dikunci.');
    }
    $sandi = strtoupper(trim((string) $data['sandi']));
    $codeStmt = db()->prepare('SELECT code FROM saving_transaction_codes WHERE code = ? AND status = "ACTIVE" LIMIT 1');
    $codeStmt->execute([$sandi]);
    if (!$codeStmt->fetch()) {
        $fail('Sandi transaksi simpanan tidak valid atau tidak aktif.');
    }

    $payload = [
        'member_id' => $memberId ?? (int) ($data['member_id'] ?? 0),
        'transaction_date' => $transactionDate,
        'kode' => trim((string) ($data['kode'] ?? '')),
        'sandi' => $sandi,
        'description' => trim((string) ($data['description'] ?? $data['notes'] ?? '')),
        'principal_amount' => (float) ($data['principal_amount'] ?? $data['principal'] ?? 0),
        'mandatory_amount' => (float) ($data['mandatory_amount'] ?? $data['mandatory'] ?? 0),
        'voluntary_amount' => (float) ($data['voluntary_amount'] ?? $data['voluntary'] ?? 0),
        'interest_amount' => (float) ($data['interest_amount'] ?? $data['interest'] ?? 0),
        'reference_no' => trim((string) ($data['reference_no'] ?? '')),
        'source_type' => trim((string) ($data['source_type'] ?? 'manual')) ?: 'manual',
        'source_id' => isset($data['source_id']) ? (int) $data['source_id'] : null,
    ];
    if ($payload['member_id'] <= 0 || abs(savingLedgerNetAmount($payload)) < 0.0001) {
        $fail('Anggota dan minimal satu nominal komponen tidak nol wajib diisi.');
    }

    if (!in_array($sandi, ['ADJ', 'KOR', 'SAL'], true)) {
        $balances = savingLedgerComponentBalances($payload['member_id']);
        foreach (['principal_amount', 'mandatory_amount', 'voluntary_amount', 'interest_amount'] as $field) {
            if ($balances[$field] + $payload[$field] < 0) {
                $fail('Transaksi akan membuat saldo komponen simpanan negatif.');
            }
        }
    }

    return $payload;
}

function insertSavingLedgerTransaction(array $payload, int $createdBy): int
{
    db()->prepare(
        'INSERT INTO saving_ledger_transactions
         (member_id, transaction_date, kode, sandi, description, principal_amount, mandatory_amount, voluntary_amount,
          interest_amount, reference_no, source_type, source_id, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $payload['member_id'], $payload['transaction_date'], $payload['kode'], $payload['sandi'], $payload['description'],
        $payload['principal_amount'], $payload['mandatory_amount'], $payload['voluntary_amount'], $payload['interest_amount'],
        $payload['reference_no'], $payload['source_type'], $payload['source_id'], $createdBy,
    ]);
    return (int) db()->lastInsertId();
}

function savingInterestPreview(int $memberId, string $period, float $annualRate = 0.015): array
{
    $monthStart = "{$period}-01";
    $month = new DateTimeImmutable($monthStart);
    $monthEnd = $month->format('Y-m-t');
    $allRows = savingLedgerRows($memberId, null, $monthEnd);
    $openingBalance = 0.0;
    $effectiveMutations = [];
    foreach ($allRows as $row) {
        if ((string) $row['transaction_date'] < $monthStart) {
            $openingBalance = (float) $row['balance'];
            continue;
        }
        if ((string) $row['sandi'] === 'BNG') {
            continue;
        }
        $effectiveDate = (new DateTimeImmutable((string) $row['transaction_date']))->modify('+1 day')->format('Y-m-d');
        $effectiveMutations[$effectiveDate] = ($effectiveMutations[$effectiveDate] ?? 0) + savingLedgerNetAmount($row);
    }

    $dailyRows = [];
    $dailyBalanceTotal = 0.0;
    $runningBalance = $openingBalance;
    $days = (int) $month->format('t');
    for ($day = 1; $day <= $days; $day++) {
        $date = $month->setDate((int) $month->format('Y'), (int) $month->format('m'), $day)->format('Y-m-d');
        $mutation = (float) ($effectiveMutations[$date] ?? 0);
        $runningBalance += $mutation;
        $dailyBalanceTotal += $runningBalance;
        $dailyRows[] = ['date' => $date, 'mutation' => $mutation, 'balance' => $runningBalance];
    }

    return [
        'member_id' => $memberId,
        'period' => $period,
        'posting_date' => $monthEnd,
        'annual_rate' => $annualRate,
        'opening_balance' => $openingBalance,
        'days_in_month' => $days,
        'daily_balance_total' => $dailyBalanceTotal,
        'average_daily_balance' => $days > 0 ? $dailyBalanceTotal / $days : 0,
        'interest' => round($dailyBalanceTotal * $annualRate / 365),
        'daily_rows' => $dailyRows,
    ];
}

function savingLedgerMemberForRequest(array $user, ?int $requestedMemberId = null): array
{
    ensureMemberSchema();
    if (in_array((string) $user['role'], ['admin', 'super_admin'], true)) {
        $memberId = $requestedMemberId ?? 0;
        if ($memberId <= 0) {
            jsonResponse(['message' => 'member_id wajib diisi untuk akses admin.'], 422);
        }
        $stmt = db()->prepare('SELECT id, member_no, employee_no, name, email, position, department, branch FROM members WHERE id = ? LIMIT 1');
        $stmt->execute([$memberId]);
    } else {
        $stmt = db()->prepare('SELECT id, member_no, employee_no, name, email, position, department, branch FROM members WHERE email = ? LIMIT 1');
        $stmt->execute([(string) $user['email']]);
    }
    $member = $stmt->fetch();
    if (!$member) {
        jsonResponse(['message' => 'Anggota tidak ditemukan.'], 404);
    }
    $member['id'] = (int) $member['id'];
    return $member;
}

function installmentDueDate(string $startDate, int $installmentNo, int $dueDay): string
{
    $month = (new DateTimeImmutable($startDate))->modify("+{$installmentNo} month");
    $lastDay = (int) $month->format('t');
    $day = max(1, min($dueDay, $lastDay));

    return $month->setDate((int) $month->format('Y'), (int) $month->format('m'), $day)->format('Y-m-d');
}

function savingSummaryForUser(array $user): array
{
    ensureSavingsLoanSchema();
    $isAdmin = isAdminLikeRole((string) $user['role']);
    $params = [];
    $where = '';
    if (!$isAdmin) {
        $member = findMemberForUser($user);
        if (!$member) {
            return ['balances' => [], 'transactions' => [], 'total_balance' => 0];
        }
        $where = 'WHERE st.member_id = ?';
        $params[] = (int) $member['id'];
    }

    $balanceStmt = db()->prepare(
        "SELECT m.id AS member_id, m.name AS member_name, ty.name AS saving_type,
                SUM(CASE WHEN st.transaction_type = 'TARIK' THEN -st.amount ELSE st.amount END) AS balance
         FROM saving_transactions st
         JOIN members m ON m.id = st.member_id
         JOIN saving_types ty ON ty.id = st.saving_type_id
         {$where}
         " . ($where === '' ? 'WHERE' : 'AND') . " st.reversed_at IS NULL
         GROUP BY m.id, m.name, ty.id, ty.name
         ORDER BY m.name, ty.name"
    );
    $balanceStmt->execute($params);
    $balances = array_map(static function ($row) {
        $row['member_id'] = (int) $row['member_id'];
        $row['balance'] = (float) $row['balance'];
        return $row;
    }, $balanceStmt->fetchAll());

    $trxStmt = db()->prepare(
        "SELECT st.id, st.transaction_date, st.transaction_type, st.amount, st.reference_no, st.notes,
                st.reversed_at, st.reversal_notes, m.name AS member_name, ty.name AS saving_type
         FROM saving_transactions st
         JOIN members m ON m.id = st.member_id
         JOIN saving_types ty ON ty.id = st.saving_type_id
         {$where}
         ORDER BY st.id DESC
         LIMIT 80"
    );
    $trxStmt->execute($params);
    $transactions = array_map(static function ($row) {
        $row['id'] = (int) $row['id'];
        $row['amount'] = (float) $row['amount'];
        $row['is_reversed'] = $row['reversed_at'] !== null;
        return $row;
    }, $trxStmt->fetchAll());

    return [
        'balances' => $balances,
        'transactions' => $transactions,
        'total_balance' => array_sum(array_map(static fn ($row) => (float) $row['balance'], $balances)),
    ];
}

function loanApplicationRowsForUser(array $user, ?int $requestedMemberId = null): array
{
    ensureSavingsLoanSchema();
    $isAdmin = isAdminLikeRole((string) $user['role']);
    $sql = 'SELECT id, application_no, member_id, member_name, member_email, loan_type_id, loan_type_name,
                   (SELECT max_tenor_months FROM loan_types WHERE loan_types.id = loan_applications.loan_type_id) AS max_tenor_months,
                   requested_amount, requested_tenor_months, amount, tenor_months, margin_percent,
                   monthly_installment, purpose, take_home_pay, existing_deduction, payroll_capacity, payroll_ratio, source_type, source_id, topup_loan_id,
                   first_deduction_date, approval_mode, current_stage, status, document_received, notes, decided_by, decided_at, created_at, updated_at
            FROM loan_applications';
    $params = [];
    if (in_array((string) $user['role'], ['admin', 'super_admin'], true) && ($requestedMemberId ?? 0) > 0) {
        $sql .= ' WHERE member_id = ?';
        $params[] = $requestedMemberId;
    } elseif (!$isAdmin) {
        $sql .= ' WHERE member_email = ?';
        $params[] = $user['email'];
    }
    $sql .= ' ORDER BY id DESC';
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    if (!$rows) {
        return [];
    }

    $ids = array_map(static fn ($row) => (int) $row['id'], $rows);
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $stepStmt = db()->prepare("SELECT loan_application_id, stage, stage_label, status, approver_user_id, notes, acted_at FROM loan_approval_steps WHERE loan_application_id IN ({$placeholders}) ORDER BY id");
    $stepStmt->execute($ids);
    $stepsByLoan = [];
    foreach ($stepStmt->fetchAll() as $step) {
        $stepsByLoan[(int) $step['loan_application_id']][] = $step;
    }

    foreach ($rows as &$row) {
        $row['id'] = (int) $row['id'];
        $row['member_id'] = (int) $row['member_id'];
        $row['loan_type_id'] = (int) $row['loan_type_id'];
        $row['max_tenor_months'] = max(1, (int) ($row['max_tenor_months'] ?? 24));
        $row['requested_amount'] = (float) $row['requested_amount'];
        $row['requested_tenor_months'] = (int) $row['requested_tenor_months'];
        $row['amount'] = (float) $row['amount'];
        $row['tenor_months'] = (int) $row['tenor_months'];
        $row['margin_percent'] = (float) $row['margin_percent'];
        $row['monthly_installment'] = (float) $row['monthly_installment'];
        $row['take_home_pay'] = (float) $row['take_home_pay'];
        $row['existing_deduction'] = (float) $row['existing_deduction'];
        $row['payroll_capacity'] = (float) $row['payroll_capacity'];
        $row['payroll_ratio'] = (float) $row['payroll_ratio'];
        $row['source_id'] = $row['source_id'] !== null ? (int) $row['source_id'] : null;
        $row['topup_loan_id'] = $row['topup_loan_id'] !== null ? (int) $row['topup_loan_id'] : null;
        $row['document_received'] = (int) $row['document_received'];
        $row['approval_steps'] = $stepsByLoan[$row['id']] ?? [];
    }

    return $rows;
}

function refreshLoanScheduleStatuses(int $loanId): void
{
    db()->prepare(
        'UPDATE loan_schedules
         SET status = CASE
             WHEN paid_amount >= installment_amount THEN "Lunas"
             WHEN paid_amount > 0 AND due_date < CURDATE() THEN "Tunggakan"
             WHEN paid_amount > 0 THEN "Sebagian"
             WHEN due_date < CURDATE() THEN "Tunggakan"
             ELSE "Belum Bayar"
         END,
         paid_at = CASE WHEN paid_amount >= installment_amount THEN COALESCE(paid_at, CURDATE()) ELSE paid_at END,
         updated_at = NOW()
         WHERE loan_id = ?'
    )->execute([$loanId]);

    $summary = loanPaymentSummary($loanId);
    $status = $summary['remaining_amount'] <= 0 ? 'Lunas' : ($summary['overdue_count'] > 0 ? 'Macet' : 'Berjalan');
    db()->prepare('UPDATE loans SET status = ?, updated_at = NOW() WHERE id = ? AND status <> "Dibatalkan"')
        ->execute([$status, $loanId]);
}

function loanPaymentSummary(int $loanId): array
{
    $stmt = db()->prepare(
        'SELECT
            COALESCE(SUM(installment_amount), 0) AS total_payable,
            COALESCE(SUM(paid_amount), 0) AS paid_amount,
            SUM(CASE WHEN due_date < CURDATE() AND paid_amount < installment_amount THEN 1 ELSE 0 END) AS overdue_count,
            COALESCE(SUM(CASE WHEN due_date < CURDATE() AND paid_amount < installment_amount THEN installment_amount - paid_amount ELSE 0 END), 0) AS overdue_amount
         FROM loan_schedules
         WHERE loan_id = ?'
    );
    $stmt->execute([$loanId]);
    $row = $stmt->fetch() ?: [];
    $total = (float) ($row['total_payable'] ?? 0);
    $paid = (float) ($row['paid_amount'] ?? 0);

    return [
        'total_payable' => $total,
        'paid_amount' => $paid,
        'remaining_amount' => max(0, $total - $paid),
        'overdue_count' => (int) ($row['overdue_count'] ?? 0),
        'overdue_amount' => (float) ($row['overdue_amount'] ?? 0),
    ];
}

function loanRowsForUser(array $user, ?int $requestedMemberId = null): array
{
    ensureSavingsLoanSchema();
    $where = '';
    $params = [];
    if (in_array((string) ($user['role'] ?? ''), ['admin', 'super_admin'], true) && ($requestedMemberId ?? 0) > 0) {
        $where = 'WHERE l.member_id = ?';
        $params[] = $requestedMemberId;
    } elseif (($user['role'] ?? '') === 'member') {
        $member = findMemberForUser($user);
        if (!$member) {
            return [];
        }
        $where = 'WHERE l.member_id = ?';
        $params[] = (int) $member['id'];
    }

    $stmt = db()->prepare(
        "SELECT l.*, la.application_no
         FROM loans l
         LEFT JOIN loan_applications la ON la.id = l.loan_application_id
         {$where}
         ORDER BY l.id DESC"
    );
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        refreshLoanScheduleStatuses((int) $row['id']);
        $summary = loanPaymentSummary((int) $row['id']);
        $row['id'] = (int) $row['id'];
        $row['loan_application_id'] = (int) $row['loan_application_id'];
        $row['member_id'] = (int) $row['member_id'];
        $row['loan_type_id'] = (int) $row['loan_type_id'];
        $row['principal_amount'] = (float) $row['principal_amount'];
        $row['margin_percent'] = (float) $row['margin_percent'];
        $row['margin_amount'] = (float) $row['margin_amount'];
        $row['total_payable'] = (float) $row['total_payable'];
        $row['tenor_months'] = (int) $row['tenor_months'];
        $row['monthly_installment'] = (float) $row['monthly_installment'];
        $row['paid_amount'] = $summary['paid_amount'];
        $row['remaining_amount'] = $summary['remaining_amount'];
        $row['overdue_count'] = $summary['overdue_count'];
        $row['overdue_amount'] = $summary['overdue_amount'];
        if ($row['status'] !== 'Dibatalkan') {
            $row['status'] = $summary['remaining_amount'] <= 0 ? 'Lunas' : ($summary['overdue_count'] > 0 ? 'Macet' : 'Berjalan');
        }
    }
    unset($row);

    return $rows;
}

function loanScheduleRowsForUser(array $user, ?int $requestedMemberId = null): array
{
    ensureSavingsLoanSchema();
    $where = '';
    $params = [];
    if (in_array((string) ($user['role'] ?? ''), ['admin', 'super_admin'], true) && ($requestedMemberId ?? 0) > 0) {
        $where = 'WHERE l.member_id = ?';
        $params[] = $requestedMemberId;
    } elseif (($user['role'] ?? '') === 'member') {
        $member = findMemberForUser($user);
        if (!$member) {
            return [];
        }
        $where = 'WHERE l.member_id = ?';
        $params[] = (int) $member['id'];
    }

    $stmt = db()->prepare(
        "SELECT ls.*, l.loan_no, l.member_name, l.member_email, l.status AS loan_status
         FROM loan_schedules ls
         JOIN loans l ON l.id = ls.loan_id
         {$where}
         ORDER BY ls.due_date ASC, ls.id ASC"
    );
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        refreshLoanScheduleStatuses((int) $row['loan_id']);
        $row['id'] = (int) $row['id'];
        $row['loan_id'] = (int) $row['loan_id'];
        $row['installment_no'] = (int) $row['installment_no'];
        $row['principal_amount'] = (float) $row['principal_amount'];
        $row['margin_amount'] = (float) $row['margin_amount'];
        $row['installment_amount'] = (float) $row['installment_amount'];
        $row['paid_amount'] = (float) $row['paid_amount'];
        $row['remaining_amount'] = max(0, $row['installment_amount'] - $row['paid_amount']);
        if ($row['paid_amount'] >= $row['installment_amount']) {
            $row['status'] = 'Lunas';
        } elseif ($row['paid_amount'] > 0 && strtotime((string) $row['due_date']) < strtotime(date('Y-m-d'))) {
            $row['status'] = 'Tunggakan';
        } elseif ($row['paid_amount'] > 0) {
            $row['status'] = 'Sebagian';
        } elseif (strtotime((string) $row['due_date']) < strtotime(date('Y-m-d'))) {
            $row['status'] = 'Tunggakan';
        } else {
            $row['status'] = 'Belum Bayar';
        }
    }
    unset($row);

    return $rows;
}

function loanPaymentRowsForUser(array $user, ?int $requestedMemberId = null): array
{
    ensureSavingsLoanSchema();
    $where = '';
    $params = [];
    if (in_array((string) ($user['role'] ?? ''), ['admin', 'super_admin'], true) && ($requestedMemberId ?? 0) > 0) {
        $where = 'WHERE l.member_id = ?';
        $params[] = $requestedMemberId;
    } elseif (($user['role'] ?? '') === 'member') {
        $member = findMemberForUser($user);
        if (!$member) {
            return [];
        }
        $where = 'WHERE l.member_id = ?';
        $params[] = (int) $member['id'];
    }

    $stmt = db()->prepare(
        "SELECT lp.*, ls.installment_no, ls.principal_amount, ls.margin_amount, l.loan_no, l.member_name, l.member_email, l.loan_type_name
         FROM loan_payments lp
         JOIN loan_schedules ls ON ls.id = lp.loan_schedule_id
         JOIN loans l ON l.id = lp.loan_id
         {$where}
         ORDER BY lp.id DESC
         LIMIT 120"
    );
    $stmt->execute($params);

    return array_map(static function ($row) {
        $row['id'] = (int) $row['id'];
        $row['loan_id'] = (int) $row['loan_id'];
        $row['loan_schedule_id'] = (int) $row['loan_schedule_id'];
        $row['installment_no'] = (int) $row['installment_no'];
        $row['principal_amount'] = (float) $row['principal_amount'];
        $row['margin_amount'] = (float) $row['margin_amount'];
        $row['amount'] = (float) $row['amount'];
        $row['is_reversed'] = $row['reversed_at'] !== null;
        return $row;
    }, $stmt->fetchAll());
}

function createLoanSchedules(int $loanId, float $principal, float $marginAmount, int $tenor, string $startDate, int $dueDay = 25): void
{
    $principalPart = $tenor > 0 ? round($principal / $tenor, 2) : $principal;
    $marginPart = $tenor > 0 ? round($marginAmount / $tenor, 2) : $marginAmount;
    $base = new DateTimeImmutable($startDate);
    $insert = db()->prepare(
        'INSERT INTO loan_schedules (loan_id, installment_no, due_date, principal_amount, margin_amount, installment_amount)
         VALUES (?, ?, ?, ?, ?, ?)'
    );

    for ($i = 1; $i <= $tenor; $i++) {
        $principalDue = $i === $tenor ? round($principal - ($principalPart * ($tenor - 1)), 2) : $principalPart;
        $marginDue = $i === $tenor ? round($marginAmount - ($marginPart * ($tenor - 1)), 2) : $marginPart;
        $dueDate = installmentDueDate($base->format('Y-m-d'), $i, $dueDay);
        $insert->execute([$loanId, $i, $dueDate, $principalDue, $marginDue, $principalDue + $marginDue]);
    }
}

function createLoanApprovalSteps(int $applicationId, string $mode): void
{
    $steps = $mode === 'MULTI'
        ? [
            ['atasan', 'Atasan Langsung'],
            ['pengurus', 'Pengurus Koperasi'],
            ['comben', 'Comben / Penggajian'],
            ['final_pengurus', 'Final Pengurus'],
        ]
        : [
            ['atasan', 'Atasan Langsung'],
            ['pengurus', 'Pengurus Koperasi'],
            ['comben', 'Comben / Penggajian'],
            ['final_pengurus', 'Final Pengurus'],
        ];

    $stmt = db()->prepare('INSERT INTO loan_approval_steps (loan_application_id, stage, stage_label, status, notes) VALUES (?, ?, ?, ?, ?)');
    foreach ($steps as [$stage, $label]) {
        $status = $mode === 'DOCUMENT' && $stage !== 'final_pengurus' ? 'SKIPPED' : 'PENDING';
        $notes = $status === 'SKIPPED' ? 'Dipenuhi lewat dokumen fisik/manual.' : '';
        $stmt->execute([$applicationId, $stage, $label, $status, $notes]);
    }
}

function createApprovedLoanApplicationFromOrder(array $order, array $user): int
{
    ensureSavingsLoanSchema();
    $loanType = findLoanTypeByCode('BIASA') ?? findLoanTypeByCode('PENDIDIKAN') ?? findLoanTypeByCode('DARURAT');
    if (!$loanType) {
        jsonResponse(['message' => 'Jenis pinjaman aktif untuk cicilan produk belum tersedia.'], 422);
    }
    if ((int) ($order['loan_application_id'] ?? 0) > 0) {
        return (int) $order['loan_application_id'];
    }

    $memberStmt = db()->prepare('SELECT id, name, email FROM members WHERE id = ? OR email = ? LIMIT 1');
    $memberStmt->execute([(int) ($order['member_id'] ?? 0), (string) $order['member_email']]);
    $member = $memberStmt->fetch();
    if (!$member) {
        jsonResponse(['message' => 'Data anggota untuk pesanan ini belum ditemukan.'], 422);
    }

    $amount = max(0, (float) $order['financing_principal']);
    if ($amount <= 0) {
        jsonResponse(['message' => 'Pokok pembiayaan pesanan belum valid.'], 422);
    }
    $tenor = max(1, (int) $order['financing_tenor_months']);
    if ($tenor > (int) $loanType['max_tenor_months']) {
        jsonResponse(['message' => "Tenor cicilan melebihi maksimal {$loanType['max_tenor_months']} bulan."], 422);
    }
    $margin = max(0, (float) $order['financing_margin_percent']);
    $installment = ($amount * (1 + ($margin / 100))) / $tenor;
    $applicationNo = 'LOAN-PROD-' . date('Ymd-His') . '-' . random_int(100, 999);
    $purpose = "Cicilan produk dari pesanan {$order['order_no']}";

    db()->prepare(
        'INSERT INTO loan_applications
         (application_no, member_id, member_name, member_email, loan_type_id, loan_type_name, amount, tenor_months, margin_percent,
          monthly_installment, purpose, take_home_pay, existing_deduction, payroll_capacity, payroll_ratio, source_type, source_id,
          approval_mode, current_stage, status, document_received, notes, created_by, decided_by, decided_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, "order_financing", ?, "DOCUMENT", "done", "Disetujui", 1, ?, ?, ?, NOW())'
    )->execute([
        $applicationNo,
        (int) $member['id'],
        $member['name'],
        $member['email'],
        (int) $loanType['id'],
        $loanType['name'],
        $amount,
        $tenor,
        $margin,
        $installment,
        $purpose,
        (int) $order['id'],
        'Otomatis dari cicilan produk yang disetujui admin.',
        (int) $user['id'],
        (int) $user['id'],
    ]);
    $applicationId = (int) db()->lastInsertId();
    createLoanApprovalSteps($applicationId, 'DOCUMENT');
    db()->prepare('UPDATE loan_approval_steps SET status = "SKIPPED", approver_user_id = ?, notes = "Dipenuhi lewat approval cicilan produk", acted_at = NOW() WHERE loan_application_id = ?')
        ->execute([(int) $user['id'], $applicationId]);
    db()->prepare('UPDATE orders SET loan_application_id = ? WHERE id = ?')->execute([$applicationId, (int) $order['id']]);
    recordAudit('loans', 'create_from_order_financing', 'loan_application', $applicationId, (int) $user['id'], ['order_id' => (int) $order['id'], 'order_no' => $order['order_no']]);

    return $applicationId;
}

function nextLoanStage(string $stage): string
{
    $flow = ['atasan' => 'pengurus', 'pengurus' => 'comben', 'comben' => 'final_pengurus', 'final_pengurus' => 'done'];
    return $flow[$stage] ?? 'done';
}

function loanStatusForStage(string $stage): string
{
    return [
        'atasan' => 'Menunggu Atasan',
        'pengurus' => 'Menunggu Pengurus',
        'comben' => 'Menunggu Comben',
        'final_pengurus' => 'Menunggu Final Pengurus',
        'done' => 'Disetujui',
    ][$stage] ?? 'Diajukan';
}

function orderRowsForUser(array $user): array
{
    ensureProductOrderSchema();
    $isAdmin = isAdminLikeRole((string) $user['role']);
    $sql = 'SELECT id, order_no, member_id, member_name, member_email, status, total_amount, base_amount, charges_amount, unique_code, payable_amount,
                   financing_requested, financing_status, down_payment, financing_principal, financing_tenor_months, financing_margin_percent, loan_application_id, monthly_installment,
                   fulfillment_method, payment_method, payment_status, payment_reference_no, payment_proof_url, payment_proof_uploaded_at, paid_at, payment_verified_by, contact_phone, notes, created_at, updated_at, cancelled_at, completed_at
            FROM orders';
    $params = [];
    $where = [];

    if (!$isAdmin) {
        $where[] = 'member_email = ?';
        $params[] = $user['email'];
    }

    if ($isAdmin && trim((string) ($_GET['status'] ?? '')) !== '') {
        $where[] = 'status = ?';
        $params[] = trim((string) $_GET['status']);
    }
    if ($isAdmin && trim((string) ($_GET['from'] ?? '')) !== '') {
        $where[] = 'DATE(created_at) >= ?';
        $params[] = trim((string) $_GET['from']);
    }
    if ($isAdmin && trim((string) ($_GET['to'] ?? '')) !== '') {
        $where[] = 'DATE(created_at) <= ?';
        $params[] = trim((string) $_GET['to']);
    }
    if ($isAdmin && trim((string) ($_GET['q'] ?? '')) !== '') {
        $where[] = '(order_no LIKE ? OR member_name LIKE ? OR member_email LIKE ?)';
        $keyword = '%' . trim((string) $_GET['q']) . '%';
        array_push($params, $keyword, $keyword, $keyword);
    }

    if ($where) {
        $sql .= ' WHERE ' . implode(' AND ', $where);
    }

    $sql .= ' ORDER BY id DESC';
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    $orders = $stmt->fetchAll();

    if (!$orders) {
        return [];
    }

    $ids = array_map(static fn ($order) => (int) $order['id'], $orders);
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $itemStmt = db()->prepare("SELECT order_id, product_id, product_name, price, quantity, unit, subtotal FROM order_items WHERE order_id IN ({$placeholders}) ORDER BY id");
    $itemStmt->execute($ids);
    $itemsByOrder = [];
    foreach ($itemStmt->fetchAll() as $item) {
        $itemsByOrder[(int) $item['order_id']][] = $item;
    }

    $chargeStmt = db()->prepare("SELECT order_id, charge_type, description, amount FROM order_charges WHERE order_id IN ({$placeholders}) ORDER BY id");
    $chargeStmt->execute($ids);
    $chargesByOrder = [];
    foreach ($chargeStmt->fetchAll() as $charge) {
        $chargesByOrder[(int) $charge['order_id']][] = $charge;
    }

    $logStmt = db()->prepare("SELECT order_id, status, notes, created_at FROM order_status_logs WHERE order_id IN ({$placeholders}) ORDER BY id");
    $logStmt->execute($ids);
    $logsByOrder = [];
    foreach ($logStmt->fetchAll() as $log) {
        $logsByOrder[(int) $log['order_id']][] = $log;
    }

    foreach ($orders as &$order) {
        $order['id'] = (int) $order['id'];
        $order['member_id'] = $order['member_id'] !== null ? (int) $order['member_id'] : null;
        $order['total_amount'] = (float) $order['total_amount'];
        $order['base_amount'] = (float) $order['base_amount'];
        $order['charges_amount'] = (float) $order['charges_amount'];
        $order['unique_code'] = (int) $order['unique_code'];
        $order['payable_amount'] = (float) $order['payable_amount'];
        $order['financing_requested'] = (int) $order['financing_requested'];
        $order['down_payment'] = (float) $order['down_payment'];
        $order['financing_principal'] = (float) $order['financing_principal'];
        $order['financing_tenor_months'] = (int) $order['financing_tenor_months'];
        $order['financing_margin_percent'] = (float) $order['financing_margin_percent'];
        $order['loan_application_id'] = $order['loan_application_id'] !== null ? (int) $order['loan_application_id'] : null;
        $order['monthly_installment'] = (float) $order['monthly_installment'];
        $order['items'] = array_map(static function ($item) {
            $item['product_id'] = (int) $item['product_id'];
            $item['price'] = (float) $item['price'];
            $item['quantity'] = (int) $item['quantity'];
            $item['subtotal'] = (float) $item['subtotal'];
            return $item;
        }, $itemsByOrder[$order['id']] ?? []);
        $order['charges'] = array_map(static function ($charge) {
            $charge['amount'] = (float) $charge['amount'];
            return $charge;
        }, $chargesByOrder[$order['id']] ?? []);
        $order['logs'] = $logsByOrder[$order['id']] ?? [];
    }

    return $orders;
}

function saveUploadedImage(string $fieldName = 'image'): string
{
    if (!isset($_FILES[$fieldName]) || !is_array($_FILES[$fieldName])) {
        jsonResponse(['message' => 'File gambar wajib diunggah.'], 422);
    }

    $file = $_FILES[$fieldName];

    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        jsonResponse(['message' => 'Upload gambar gagal.'], 422);
    }

    $tmpName = $file['tmp_name'] ?? '';
    if (!is_uploaded_file($tmpName) || @getimagesize($tmpName) === false) {
        jsonResponse(['message' => 'File harus berupa gambar valid.'], 422);
    }

    $extension = strtolower(pathinfo((string) ($file['name'] ?? ''), PATHINFO_EXTENSION));
    $allowed = ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'gif'];

    if (!in_array($extension, $allowed, true)) {
        jsonResponse(['message' => 'Format gambar harus jpg, jpeg, jfif, png, webp, atau gif.'], 422);
    }

    $root = dirname(__DIR__, 2);
    $uploadDir = $root . DIRECTORY_SEPARATOR . 'frontend' . DIRECTORY_SEPARATOR . 'public' . DIRECTORY_SEPARATOR . 'uploads';

    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0775, true);
    }

    $filename = 'ckb-' . date('YmdHis') . '-' . bin2hex(random_bytes(4)) . '.' . $extension;
    $target = $uploadDir . DIRECTORY_SEPARATOR . $filename;

    if (!move_uploaded_file($tmpName, $target)) {
        jsonResponse(['message' => 'Gagal menyimpan gambar.'], 500);
    }

    return '/uploads/' . $filename;
}

function uploadImage(): void
{
    $path = saveUploadedImage('image');
    jsonResponse([
        'message' => 'Gambar berhasil diupload.',
        'path' => $path,
    ], 201);
}

try {
    $method = $_SERVER['REQUEST_METHOD'];
    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
    $scriptName = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '');
    $scriptDir = rtrim(str_replace('\\', '/', dirname($scriptName)), '/');
    if ($scriptName !== '' && strpos($path, $scriptName) === 0) {
        $path = substr($path, strlen($scriptName)) ?: '/';
    } elseif ($scriptDir !== '' && $scriptDir !== '.' && strpos($path, $scriptDir) === 0) {
        $path = substr($path, strlen($scriptDir)) ?: '/';
    }
    $path = rtrim($path, '/') ?: '/';

    if ($path === '/api/health') {
        ensureAuthSchema();
        ensureMemberSchema();
        ensureOutsourceSchema();
        ensureProductOrderSchema();
        ensureSavingsLoanSchema();
        $version = db()->query('SELECT VERSION() AS version')->fetch();
        jsonResponse([
            'status' => 'ok',
            'database' => 'ckbweb',
            'mysql_version' => $version['version'] ?? null,
        ]);
    }

    if ($path === '/api/auth/login' && $method === 'POST') {
        ensureAuthSchema();
        $data = input();
        requireFields($data, ['email', 'password']);
        $identifier = trim((string) $data['email']);
        $loginAliases = [
            'admin' => 'admin',
        ];
        $identifier = $loginAliases[strtolower($identifier)] ?? $identifier;

        $stmt = db()->prepare('SELECT id, name, email, password_hash, role FROM users WHERE email = ? AND status = "ACTIVE" LIMIT 1');
        $stmt->execute([$identifier]);
        $user = $stmt->fetch();

        if (!$user || !password_verify((string) $data['password'], (string) $user['password_hash'])) {
            jsonResponse(['message' => 'Email atau password tidak cocok.'], 422);
        }

        $token = bin2hex(random_bytes(32));
        $insert = db()->prepare('INSERT INTO user_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 8 HOUR))');
        $insert->execute([(int) $user['id'], hash('sha256', $token)]);

        jsonResponse([
            'message' => 'Login berhasil.',
            'token' => $token,
            'user' => userPayload($user),
        ]);
    }

    if ($path === '/api/auth/me' && $method === 'GET') {
        $user = requireAuth();
        jsonResponse(['data' => userPayload($user)]);
    }

    if ($path === '/api/member/dashboard-summary' && $method === 'GET') {
        $user = requireAuth();
        jsonResponse(['data' => memberDashboardSummary($user)]);
    }

    if ($path === '/api/auth/logout' && $method === 'POST') {
        ensureAuthSchema();
        $token = bearerToken();
        if ($token !== '') {
            $stmt = db()->prepare('DELETE FROM user_tokens WHERE token_hash = ?');
            $stmt->execute([hash('sha256', $token)]);
        }

        jsonResponse(['message' => 'Logout berhasil.']);
    }

    if ($path === '/api/outsource/dashboard' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        $summary = [
            'workers' => (int) db()->query('SELECT COUNT(*) AS total FROM outsource_workers')->fetch()['total'],
            'active_workers' => (int) db()->query('SELECT COUNT(*) AS total FROM outsource_workers WHERE status = "aktif"')->fetch()['total'],
            'assignments' => (int) db()->query('SELECT COUNT(*) AS total FROM outsource_assignments')->fetch()['total'],
            'active_assignments' => (int) db()->query('SELECT COUNT(*) AS total FROM outsource_assignments WHERE status = "aktif"')->fetch()['total'],
        ];
        $byService = db()
            ->query(
                'SELECT st.name, COUNT(w.id) AS total
                 FROM outsource_service_types st
                 LEFT JOIN outsource_workers w ON w.service_type_id = st.id
                 GROUP BY st.id, st.name
                 ORDER BY st.name'
            )
            ->fetchAll();

        jsonResponse(['data' => ['summary' => $summary, 'by_service' => $byService]]);
    }

    if ($path === '/api/outsource/service-types' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        $rows = db()
            ->query('SELECT id, name, code, status, updated_at FROM outsource_service_types ORDER BY name')
            ->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/outsource/service-types' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        requireFields($data, ['name', 'code']);
        $id = ensureServiceType(trim((string) $data['name']), strtoupper(trim((string) $data['code'])));
        jsonResponse(['message' => 'Jenis layanan berhasil disimpan.', 'id' => $id], 201);
    }

    if ($path === '/api/outsource/workers' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        $rows = db()
            ->query(
                'SELECT w.id, w.source_employee_id, w.worker_no, w.nik, w.name, w.service_type_id, st.name AS service_type,
                        w.position, w.division, w.npwp, w.bpjs_kes, w.bpjs_tk, w.tax_method, w.marital_status,
                        w.children, w.phone, w.address, w.join_date, w.end_contract, w.salary_base, w.status, w.notes, w.updated_at
                 FROM outsource_workers w
                 JOIN outsource_service_types st ON st.id = w.service_type_id
                 ORDER BY COALESCE(w.source_employee_id, 999999), w.id'
            )
            ->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/outsource/workers' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        try {
            $id = saveOutsourceWorker(input());
            jsonResponse(['message' => 'Tenaga outsource berhasil ditambahkan.', 'id' => $id], 201);
        } catch (InvalidArgumentException $e) {
            jsonResponse(['message' => $e->getMessage()], 422);
        } catch (PDOException $e) {
            if ((string) $e->getCode() === '23000') {
                jsonResponse(['message' => 'Nomor tenaga outsource sudah digunakan.'], 422);
            }

            throw $e;
        }
    }

    if (preg_match('#^/api/outsource/workers/(\d+)$#', $path, $matches) && $method === 'PUT') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        try {
            saveOutsourceWorker(input(), (int) $matches[1]);
            jsonResponse(['message' => 'Tenaga outsource berhasil diperbarui.']);
        } catch (InvalidArgumentException $e) {
            jsonResponse(['message' => $e->getMessage()], 422);
        } catch (PDOException $e) {
            if ((string) $e->getCode() === '23000') {
                jsonResponse(['message' => 'Nomor tenaga outsource sudah digunakan.'], 422);
            }

            throw $e;
        }
    }

    if (preg_match('#^/api/outsource/workers/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        $stmt = db()->prepare('UPDATE outsource_workers SET status = "nonaktif", updated_at = NOW() WHERE id = ?');
        $stmt->execute([(int) $matches[1]]);
        jsonResponse(['message' => 'Tenaga outsource dinonaktifkan.']);
    }

    if ($path === '/api/outsource/assignments' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        $rows = db()
            ->query(
                'SELECT a.id, a.worker_id, w.name AS worker_name, w.worker_no, st.name AS service_type, a.location, a.unit,
                        a.supervisor, a.start_date, a.end_date, a.status, a.notes, a.updated_at
                 FROM outsource_assignments a
                 JOIN outsource_workers w ON w.id = a.worker_id
                 JOIN outsource_service_types st ON st.id = w.service_type_id
                 ORDER BY a.id DESC'
            )
            ->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/outsource/assignments' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        try {
            $id = saveOutsourceAssignment(input());
            jsonResponse(['message' => 'Penempatan berhasil ditambahkan.', 'id' => $id], 201);
        } catch (InvalidArgumentException $e) {
            jsonResponse(['message' => $e->getMessage()], 422);
        }
    }

    if (preg_match('#^/api/outsource/assignments/(\d+)$#', $path, $matches) && $method === 'PUT') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        try {
            saveOutsourceAssignment(input(), (int) $matches[1]);
            jsonResponse(['message' => 'Penempatan berhasil diperbarui.']);
        } catch (InvalidArgumentException $e) {
            jsonResponse(['message' => $e->getMessage()], 422);
        }
    }

    if (preg_match('#^/api/outsource/assignments/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        $stmt = db()->prepare('UPDATE outsource_assignments SET status = "selesai", updated_at = NOW() WHERE id = ?');
        $stmt->execute([(int) $matches[1]]);
        jsonResponse(['message' => 'Penempatan ditandai selesai.']);
    }

    if ($path === '/api/outsource/overtime-rules' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        $rows = db()
            ->query(
                'SELECT id, source_rule_id, position, start_hour, end_hour, delay_start_hour, first_hours_limit,
                        first_multiplier, next_hours_limit, next_multiplier, extra_flat_rate, max_daily_hours,
                        max_weekly_hours, holiday_multiplier, transport, min_hour_transport, min_hour_transport_holiday,
                        status, notes, updated_at
                 FROM outsource_overtime_rules
                 ORDER BY position, start_hour, id'
            )
            ->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/outsource/overtime-rules' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        try {
            $id = saveOutsourceOvertimeRule(input());
            jsonResponse(['message' => 'Aturan lembur berhasil ditambahkan.', 'id' => $id], 201);
        } catch (InvalidArgumentException $e) {
            jsonResponse(['message' => $e->getMessage()], 422);
        }
    }

    if (preg_match('#^/api/outsource/overtime-rules/(\d+)$#', $path, $matches) && $method === 'PUT') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        try {
            saveOutsourceOvertimeRule(input(), (int) $matches[1]);
            jsonResponse(['message' => 'Aturan lembur berhasil diperbarui.']);
        } catch (InvalidArgumentException $e) {
            jsonResponse(['message' => $e->getMessage()], 422);
        }
    }

    if (preg_match('#^/api/outsource/overtime-rules/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        $stmt = db()->prepare('UPDATE outsource_overtime_rules SET status = "nonaktif", updated_at = NOW() WHERE id = ?');
        $stmt->execute([(int) $matches[1]]);
        jsonResponse(['message' => 'Aturan lembur dinonaktifkan.']);
    }

    if ($path === '/api/outsource/attendance-staging/batches' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $rows = db()->query(
            'SELECT id, file_name, file_checksum, period_month, source_sheet, source_rows, total_rows, complete_rows,
                    exception_rows, mapped_rows, unmapped_rows, skipped_rows, status, notes, created_at, updated_at
             FROM outsource_attendance_import_batches
             ORDER BY id DESC LIMIT 50'
        )->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/outsource/attendance-staging' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);
        $status = isset($_GET['status']) && trim((string) $_GET['status']) !== '' ? trim((string) $_GET['status']) : null;
        $rows = attendanceStagingRows($period, $status);
        $summaryStmt = db()->prepare(
            'SELECT COUNT(*) AS total,
                    SUM(punch_status = "complete") AS complete_rows,
                    SUM(punch_status <> "complete") AS exception_rows,
                    SUM(punch_status = "missing_in") AS missing_in,
                    SUM(punch_status = "missing_out") AS missing_out,
                    SUM(punch_status = "missing_both") AS missing_both,
                    SUM(mapping_status = "unmapped") AS unmapped_rows
             FROM outsource_attendance_raw_punches
             WHERE attendance_date BETWEEN ? AND ?'
        );
        [$start, $end] = monthRange($period);
        $summaryStmt->execute([$start, $end]);
        $summary = $summaryStmt->fetch();
        $correctionStmt = db()->prepare(
            'SELECT c.status, COUNT(*) AS total
             FROM outsource_attendance_corrections c
             JOIN outsource_attendance_raw_punches r ON r.id = c.raw_punch_id
             WHERE r.attendance_date BETWEEN ? AND ?
             GROUP BY c.status'
        );
        $correctionStmt->execute([$start, $end]);
        $summary['corrections'] = array_column($correctionStmt->fetchAll(), 'total', 'status');
        jsonResponse(['data' => $rows, 'summary' => $summary, 'period_month' => $period]);
    }

    if ($path === '/api/outsource/attendance-reference-history' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);
        jsonResponse(outsourceAttendanceReferenceHistory($period));
    }

    if ($path === '/api/outsource/attendance-reference-history/reconcile' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        try {
            $period = periodMonth($data['period_month'] ?? null);
            $summary = reconcileOutsourceOvertimeReview($period, (int) $user['id']);
            jsonResponse(['message' => 'Rincian lembur berhasil dipetakan sebagai history acuan absensi.', 'data' => $summary]);
        } catch (InvalidArgumentException $error) {
            jsonResponse(['message' => $error->getMessage()], 422);
        }
    }

    if ($path === '/api/outsource/attendance-reference-history/materialize-corrections' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        try {
            $period = periodMonth($data['period_month'] ?? null);
            $summary = materializeOutsourceAttendanceReconciliationCorrections($period, (int) $user['id']);
            jsonResponse(['message' => 'Data rincian berhasil disimpan sebagai koreksi rekonsiliasi.', 'data' => $summary]);
        } catch (InvalidArgumentException $error) {
            jsonResponse(['message' => $error->getMessage()], 422);
        }
    }

    if ($path === '/api/outsource/overtime-review/identity-overrides' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        try {
            $period = periodMonth($data['period_month'] ?? null);
            $review = outsourceOvertimeReview($period);
            if (!$review) {
                throw new InvalidArgumentException('Workbook rincian lembur periode ini belum tersedia.');
            }
            $sourceSheet = trim((string) ($data['source_sheet'] ?? ''));
            $nameRow = (int) ($data['name_row'] ?? 0);
            $revisedWorkerNo = trim((string) ($data['revised_worker_no'] ?? ''));
            $reason = trim((string) ($data['reason'] ?? ''));
            if ($sourceSheet === '' || $nameRow <= 0 || $revisedWorkerNo === '' || $reason === '') {
                throw new InvalidArgumentException('Sheet, row nama, nomor revisi, dan alasan wajib diisi.');
            }
            $identityStmt = db()->prepare(
                'SELECT * FROM outsource_overtime_review_identities WHERE batch_id = ? AND source_sheet = ? AND name_row = ? LIMIT 1'
            );
            $identityStmt->execute([(int) $review['batch']['id'], $sourceSheet, $nameRow]);
            $identity = $identityStmt->fetch();
            if (!$identity) {
                throw new InvalidArgumentException('Blok identitas sumber tidak ditemukan.');
            }
            $workerStmt = db()->prepare('SELECT id FROM outsource_workers WHERE worker_no = ? LIMIT 1');
            $workerStmt->execute([$revisedWorkerNo]);
            if (!$workerStmt->fetch()) {
                throw new InvalidArgumentException('Nomor tenaga revisi belum tersedia pada master.');
            }
            db()->prepare(
                'INSERT INTO outsource_overtime_identity_overrides
                 (batch_id, source_sheet, name_row, source_name, original_worker_no, revised_worker_no, reason, status, created_by)
                 VALUES (?, ?, ?, ?, ?, ?, ?, "active", ?)
                 ON DUPLICATE KEY UPDATE revised_worker_no = VALUES(revised_worker_no), reason = VALUES(reason), status = "active", created_by = VALUES(created_by), updated_at = NOW()'
            )->execute([
                (int) $review['batch']['id'],
                $sourceSheet,
                $nameRow,
                (string) $identity['source_name'],
                (string) $identity['raw_worker_no'],
                $revisedWorkerNo,
                $reason,
                (int) $user['id'],
            ]);
            recordAudit('outsource', 'override_overtime_worker_identity', 'outsource_overtime_review_batch', (int) $review['batch']['id'], (int) $user['id'], [
                'source_sheet' => $sourceSheet,
                'name_row' => $nameRow,
                'source_name' => (string) $identity['source_name'],
                'original_worker_no' => (string) $identity['raw_worker_no'],
                'revised_worker_no' => $revisedWorkerNo,
                'reason' => $reason,
            ]);
            $summary = reconcileOutsourceOvertimeReview($period, (int) $user['id']);
            jsonResponse(['message' => 'Override identitas berhasil disimpan dan rekonsiliasi dijalankan.', 'data' => $summary]);
        } catch (InvalidArgumentException $error) {
            jsonResponse(['message' => $error->getMessage()], 422);
        }
    }

    if ($path === '/api/outsource/attendance-staging/import' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        try {
            $result = importOutsourceAttendanceStaging(input(), (int) $user['id']);
            jsonResponse([
                'message' => $result['idempotent'] ? 'Workbook ini sudah pernah diimport; data tidak digandakan.' : 'Raw attendance berhasil masuk staging.',
                'data' => $result,
            ], $result['idempotent'] ? 200 : 201);
        } catch (InvalidArgumentException $e) {
            jsonResponse(['message' => $e->getMessage()], 422);
        }
    }

    if ($path === '/api/outsource/attendance-staging/restore-worker' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        try {
            $result = restoreOutsourceAttendanceWorker(input(), (int) $user['id']);
            jsonResponse(['message' => 'Absensi tenaga aktif berhasil dipulihkan ke staging.', 'data' => $result]);
        } catch (InvalidArgumentException $error) {
            jsonResponse(['message' => $error->getMessage()], 422);
        }
    }

    if ($path === '/api/outsource/attendance-corrections' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        try {
            $rawPunchId = (int) ($data['raw_punch_id'] ?? 0);
            if ($rawPunchId <= 0) {
                throw new InvalidArgumentException('Raw punch wajib dipilih.');
            }
            $id = saveAttendanceCorrection($rawPunchId, $data, (int) $user['id']);
            jsonResponse(['message' => 'Draft koreksi berhasil disimpan.', 'id' => $id], 201);
        } catch (InvalidArgumentException $e) {
            jsonResponse(['message' => $e->getMessage()], 422);
        }
    }

    if (preg_match('#^/api/outsource/attendance-corrections/(\d+)$#', $path, $matches) && $method === 'PUT') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        try {
            $current = attendanceCorrectionById((int) $matches[1]);
            if (!$current) {
                throw new InvalidArgumentException('Koreksi absensi tidak ditemukan.');
            }
            $id = saveAttendanceCorrection((int) $current['raw_punch_id'], $data, (int) $user['id'], (int) $matches[1]);
            jsonResponse(['message' => 'Draft koreksi berhasil diperbarui.', 'id' => $id]);
        } catch (InvalidArgumentException $e) {
            jsonResponse(['message' => $e->getMessage()], 422);
        }
    }

    if (preg_match('#^/api/outsource/attendance-corrections/(\d+)/submit$#', $path, $matches) && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $id = (int) $matches[1];
        $correction = attendanceCorrectionById($id);
        if (!$correction) {
            jsonResponse(['message' => 'Koreksi absensi tidak ditemukan.'], 404);
        }
        if (!in_array((string) $correction['status'], ['draft', 'rejected'], true)) {
            jsonResponse(['message' => 'Hanya koreksi draft atau rejected yang dapat diajukan.'], 422);
        }
        if (trim((string) $correction['reason']) === '') {
            jsonResponse(['message' => 'Alasan koreksi wajib diisi sebelum submit.'], 422);
        }
        db()->prepare('UPDATE outsource_attendance_corrections SET status = "submitted", submitted_at = NOW(), updated_at = NOW() WHERE id = ?')->execute([$id]);
        recordAttendanceCorrectionRevision($id, 'submit', (int) $user['id']);
        recordAudit('outsource', 'submit_attendance_correction', 'outsource_attendance_correction', $id, (int) $user['id']);
        jsonResponse(['message' => 'Koreksi berhasil diajukan untuk approval.']);
    }

    if (preg_match('#^/api/outsource/attendance-corrections/(\d+)/decision$#', $path, $matches) && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $id = (int) $matches[1];
        $data = input();
        $action = strtolower(trim((string) ($data['action'] ?? '')));
        $notes = trim((string) ($data['notes'] ?? ''));
        $correction = attendanceCorrectionById($id);
        if (!$correction) {
            jsonResponse(['message' => 'Koreksi absensi tidak ditemukan.'], 404);
        }
        if ((string) $correction['status'] !== 'submitted') {
            jsonResponse(['message' => 'Hanya koreksi submitted yang dapat diputuskan.'], 422);
        }
        if (!in_array($action, ['approve', 'reject'], true)) {
            jsonResponse(['message' => 'Action harus approve atau reject.'], 422);
        }
        if ($action === 'reject' && $notes === '') {
            jsonResponse(['message' => 'Catatan reject wajib diisi.'], 422);
        }
        $status = $action === 'approve' ? 'approved' : 'rejected';
        db()->prepare(
            'UPDATE outsource_attendance_corrections
             SET status = ?, decided_by = ?, decided_at = NOW(), decision_notes = ?, updated_at = NOW()
             WHERE id = ?'
        )->execute([$status, (int) $user['id'], $notes, $id]);
        recordAttendanceCorrectionRevision($id, $action, (int) $user['id']);
        recordAudit('outsource', $action . '_attendance_correction', 'outsource_attendance_correction', $id, (int) $user['id'], ['notes' => $notes]);
        jsonResponse(['message' => $action === 'approve' ? 'Koreksi absensi disetujui.' : 'Koreksi absensi ditolak.']);
    }

    if (preg_match('#^/api/outsource/attendance-corrections/(\d+)/revisions$#', $path, $matches) && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $stmt = db()->prepare(
            'SELECT r.id, r.revision_no, r.action, r.user_id, u.name AS user_name, r.created_at
             FROM outsource_attendance_correction_revisions r
             LEFT JOIN users u ON u.id = r.user_id
             WHERE r.correction_id = ? ORDER BY r.revision_no DESC'
        );
        $stmt->execute([(int) $matches[1]]);
        jsonResponse(['data' => $stmt->fetchAll()]);
    }

    if (preg_match('#^/api/outsource/attendance-corrections/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $id = (int) $matches[1];
        $correction = attendanceCorrectionById($id);
        if (!$correction) {
            jsonResponse(['message' => 'Koreksi absensi tidak ditemukan.'], 404);
        }
        if (!in_array((string) $correction['status'], ['draft', 'rejected'], true)) {
            jsonResponse(['message' => 'Koreksi submitted atau approved tidak dapat dibatalkan.'], 422);
        }
        db()->prepare('UPDATE outsource_attendance_corrections SET status = "cancelled", updated_at = NOW() WHERE id = ?')->execute([$id]);
        recordAttendanceCorrectionRevision($id, 'cancel', (int) $user['id']);
        recordAudit('outsource', 'cancel_attendance_correction', 'outsource_attendance_correction', $id, (int) $user['id']);
        jsonResponse(['message' => 'Koreksi dibatalkan tanpa menghapus riwayat.']);
    }

    if ($path === '/api/outsource/attendances' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        $rows = db()
            ->query(
                'SELECT a.id, a.source_attendance_id, a.worker_id, w.source_employee_id, w.worker_no, w.name AS worker_name,
                        w.position, st.name AS service_type, a.attendance_date, a.clock_in, a.clock_out, a.approved,
                        a.approved_by, a.source_table, a.notes, a.updated_at
                 FROM outsource_attendances a
                 JOIN outsource_workers w ON w.id = a.worker_id
                 JOIN outsource_service_types st ON st.id = w.service_type_id
                 ORDER BY a.attendance_date DESC, a.id DESC
                 LIMIT 500'
            )
            ->fetchAll();

        $summary = [
            'total' => (int) db()->query('SELECT COUNT(*) AS total FROM outsource_attendances')->fetch()['total'],
            'workers' => (int) db()->query('SELECT COUNT(DISTINCT worker_id) AS total FROM outsource_attendances')->fetch()['total'],
            'first_date' => db()->query('SELECT MIN(attendance_date) AS value FROM outsource_attendances')->fetch()['value'],
            'last_date' => db()->query('SELECT MAX(attendance_date) AS value FROM outsource_attendances')->fetch()['value'],
        ];

        jsonResponse(['data' => $rows, 'summary' => $summary]);
    }

    if ($path === '/api/outsource/attendances' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        requireFields($data, ['worker_id', 'attendance_date']);

        $stmt = db()->prepare(
            'INSERT INTO outsource_attendances
             (source_attendance_id, worker_id, attendance_date, clock_in, clock_out, approved, approved_by, source_table, notes)
             VALUES (NULL, ?, ?, ?, ?, ?, ?, "manual", ?)'
        );
        $stmt->execute([
            (int) $data['worker_id'],
            normalizeDate($data['attendance_date']),
            normalizeTimeValue($data['clock_in'] ?? null),
            normalizeTimeValue($data['clock_out'] ?? null),
            !empty($data['approved']) ? 1 : 0,
            trim((string) ($data['approved_by'] ?? 'manual')),
            trim((string) ($data['notes'] ?? 'Input manual absensi outsource.')),
        ]);

        jsonResponse(['message' => 'Absensi outsource berhasil ditambahkan.', 'id' => (int) db()->lastInsertId()], 201);
    }

    if ($path === '/api/outsource/attendances/import' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        $rows = $data['rows'] ?? [];
        if (!is_array($rows) || count($rows) === 0) {
            jsonResponse(['message' => 'Rows import absensi wajib diisi.'], 422);
        }

        $result = importOutsourceAttendanceRows($rows, (int) $user['id'], trim((string) ($data['source'] ?? 'attendances_upload')) ?: 'attendances_upload');
        jsonResponse(['message' => 'Import absensi outsource selesai.', 'data' => $result], 201);
    }

    if (preg_match('#^/api/outsource/attendances/(\d+)$#', $path, $matches) && $method === 'PUT') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();

        $stmt = db()->prepare(
            'UPDATE outsource_attendances
             SET worker_id = ?, attendance_date = ?, clock_in = ?, clock_out = ?, approved = ?, approved_by = ?,
                 notes = ?, updated_at = NOW()
             WHERE id = ?'
        );
        $stmt->execute([
            (int) $data['worker_id'],
            normalizeDate($data['attendance_date']),
            normalizeTimeValue($data['clock_in'] ?? null),
            normalizeTimeValue($data['clock_out'] ?? null),
            !empty($data['approved']) ? 1 : 0,
            trim((string) ($data['approved_by'] ?? 'manual')),
            trim((string) ($data['notes'] ?? '')),
            (int) $matches[1],
        ]);

        jsonResponse(['message' => 'Absensi outsource berhasil diperbarui.']);
    }

    if ($path === '/api/outsource/attendances/approve' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        $ids = array_values(array_filter(array_map('intval', $data['ids'] ?? [])));
        if (count($ids) === 0) {
            jsonResponse(['message' => 'Pilih minimal satu absensi.'], 422);
        }
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $stmt = db()->prepare("UPDATE outsource_attendances SET approved = 1, approved_by = ?, updated_at = NOW() WHERE id IN ({$placeholders})");
        $stmt->execute([(string) ($user['name'] ?? 'admin'), ...$ids]);
        jsonResponse(['message' => 'Absensi berhasil di-approve.', 'updated' => count($ids)]);
    }

    if ($path === '/api/outsource/attendances/reject' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        $ids = array_values(array_filter(array_map('intval', $data['ids'] ?? [])));
        if (count($ids) === 0) {
            jsonResponse(['message' => 'Pilih minimal satu absensi.'], 422);
        }
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $stmt = db()->prepare("UPDATE outsource_attendances SET approved = 0, approved_by = 'rejected', notes = CONCAT(COALESCE(notes, ''), ' | Rejected: ', ?), updated_at = NOW() WHERE id IN ({$placeholders})");
        $stmt->execute([trim((string) ($data['notes'] ?? 'Perlu koreksi.')), ...$ids]);
        jsonResponse(['message' => 'Absensi berhasil ditandai reject/perlu koreksi.', 'updated' => count($ids)]);
    }

    if ($path === '/api/outsource/attendances/export' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);
        [$start, $end] = monthRange($period);
        $stmt = db()->prepare(
            'SELECT a.id, w.worker_no, w.name AS worker_name, w.position, st.name AS service_type, a.attendance_date,
                    a.clock_in, a.clock_out, a.approved, a.approved_by, a.source_table, a.notes
             FROM outsource_attendances a
             JOIN outsource_workers w ON w.id = a.worker_id
             JOIN outsource_service_types st ON st.id = w.service_type_id
             WHERE a.attendance_date BETWEEN ? AND ?
             ORDER BY a.attendance_date, w.name'
        );
        $stmt->execute([$start, $end]);
        csvResponse(
            'absensi-outsource-' . $period . '.csv',
            ['ID', 'Worker No', 'Nama', 'Posisi', 'Layanan', 'Tanggal', 'Masuk', 'Keluar', 'Approved', 'Approved By', 'Source', 'Catatan'],
            array_map(static fn ($row) => [$row['id'], $row['worker_no'], $row['worker_name'], $row['position'], $row['service_type'], $row['attendance_date'], $row['clock_in'], $row['clock_out'], $row['approved'], $row['approved_by'], $row['source_table'], $row['notes']], $stmt->fetchAll())
        );
    }

    if ($path === '/api/outsource/holidays' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        $rows = db()->query('SELECT id, holiday_date, name, holiday_type, applies_to_overtime, source, updated_at FROM outsource_holidays ORDER BY holiday_date DESC')->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/outsource/holidays' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        requireFields($data, ['holiday_date', 'name']);

        db()->prepare(
            'INSERT INTO outsource_holidays (holiday_date, name, holiday_type, applies_to_overtime, source)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE name = VALUES(name), holiday_type = VALUES(holiday_type),
                applies_to_overtime = VALUES(applies_to_overtime), source = VALUES(source), updated_at = NOW()'
        )->execute([
            normalizeDate($data['holiday_date']),
            trim((string) $data['name']),
            in_array(($data['holiday_type'] ?? ''), ['national', 'joint_leave', 'company'], true) ? $data['holiday_type'] : 'company',
            array_key_exists('applies_to_overtime', $data) ? (!empty($data['applies_to_overtime']) ? 1 : 0) : 1,
            trim((string) ($data['source'] ?? 'manual')),
        ]);

        jsonResponse(['message' => 'Kalender libur berhasil disimpan.'], 201);
    }

    if ($path === '/api/outsource/overtime-review/import' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        try {
            $period = periodMonth($data['period_month'] ?? null);
            $result = importOutsourceOvertimeReview($data, (int) $user['id']);
            $result['attendance_reference'] = reconcileOutsourceOvertimeReview($period, (int) $user['id']);
            jsonResponse(['message' => $result['idempotent'] ? 'Workbook review sudah pernah diimpor.' : 'Workbook review lembur berhasil diimpor.', 'data' => $result], $result['idempotent'] ? 200 : 201);
        } catch (InvalidArgumentException $error) {
            jsonResponse(['message' => $error->getMessage()], 422);
        }
    }

    if ($path === '/api/outsource/overtime-review' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);
        $review = outsourceOvertimeReview($period);
        if (!$review) {
            jsonResponse(['data' => null]);
        }
        $generated = db()->prepare(
            'SELECT COUNT(*) AS detail_count, COALESCE(SUM(overtime_amount), 0) AS overtime_total,
                    COALESCE(SUM(transport_amount), 0) AS transport_total, COALESCE(SUM(total_amount), 0) AS accepted_total
             FROM outsource_overtimes WHERE period_month = ? AND status <> "rejected"'
        );
        $generated->execute([$period]);
        $generatedTotals = $generated->fetch();
        $review['generated_totals'] = $generatedTotals;
        $recipientCarTotal = array_sum(array_map(static fn(array $row): float => (float) $row['car_amount'], $review['recipients']));
        $recipientCkbTotal = array_sum(array_map(static fn(array $row): float => (float) $row['ckb_amount'], $review['recipients']));
        $review['control'] = [
            'recipient_car_total' => $recipientCarTotal,
            'recipient_ckb_total' => $recipientCkbTotal,
            'unallocated_total' => (float) $review['batch']['accepted_total'] - $recipientCarTotal - $recipientCkbTotal,
        ];
        $review['variance'] = [
            'detail_count' => (int) $generatedTotals['detail_count'] - (int) $review['batch']['detail_count'],
            'overtime_total' => (float) $generatedTotals['overtime_total'] - (float) $review['batch']['overtime_total'],
            'transport_total' => (float) $generatedTotals['transport_total'] - (float) $review['batch']['transport_total'],
            'accepted_total' => (float) $generatedTotals['accepted_total'] - (float) $review['batch']['accepted_total'],
        ];
        jsonResponse(['data' => $review]);
    }

    if ($path === '/api/outsource/overtime-review/print' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);
        $review = outsourceOvertimeReview($period);
        if (!$review) {
            htmlResponse(printPage('Review Lembur Outsource', '<p>Baseline review belum tersedia.</p>'));
        }
        $batch = $review['batch'];
        $recipientCarTotal = array_sum(array_map(static fn(array $row): float => (float) $row['car_amount'], $review['recipients']));
        $recipientCkbTotal = array_sum(array_map(static fn(array $row): float => (float) $row['ckb_amount'], $review['recipients']));
        $unallocatedTotal = (float) $batch['accepted_total'] - $recipientCarTotal - $recipientCkbTotal;
        $summary = '<div class="summary">'
            . '<div class="box"><strong>Total lembur</strong><br>' . e(rupiah($batch['overtime_total'])) . '</div>'
            . '<div class="box"><strong>Transport + makan</strong><br>' . e(rupiah((float) $batch['transport_total'] + (float) $batch['meal_total'])) . '</div>'
            . '<div class="box"><strong>Adjustment</strong><br>' . e(rupiah($batch['adjustment_total'])) . '</div>'
            . '<div class="box"><strong>Total diterima</strong><br>' . e(rupiah($batch['accepted_total'])) . '</div></div>';
        $recipientRows = array_map(static fn ($row) => '<tr><td>' . e($row['sequence_no']) . '</td><td>' . e($row['source_name']) . '</td><td>' . e($row['division']) . '</td><td class="right">' . e(rupiah($row['overtime_amount'])) . '</td><td class="right">' . e(rupiah($row['transport_amount'])) . '</td><td class="right">' . e(rupiah($row['meal_amount'])) . '</td><td class="right">' . e(rupiah($row['adjustment_amount'])) . '</td><td class="right">' . e(rupiah($row['accepted_amount'])) . '</td><td class="right">' . e(rupiah($row['car_amount'])) . '</td><td class="right">' . e(rupiah($row['ckb_amount'])) . '</td></tr>', $review['recipients']);
        $detailRows = array_map(static fn ($row) => '<tr><td>' . e($row['source_sheet'] . '!' . $row['source_row']) . '</td><td>' . e($row['raw_worker_no']) . '</td><td>' . e($row['source_name']) . '</td><td>' . e($row['overtime_date']) . '</td><td>' . e($row['day_flag']) . '</td><td>' . e($row['start_time']) . ' - ' . e($row['end_time']) . '</td><td class="right">' . e($row['actual_hours']) . '</td><td class="right">' . e($row['paid_hours']) . '</td><td class="right">' . e($row['first_hours']) . '</td><td class="right">' . e($row['next_hours']) . '</td><td class="right">' . e($row['coefficient_hours']) . '</td><td class="right">' . e($row['special_hours']) . '</td><td class="right">' . e($row['excess_hours']) . '</td><td class="right">' . e(rupiah($row['meal_amount'])) . '</td><td>' . e($row['funding_source']) . '</td></tr>', $review['details']);
        $body = $summary
            . '<p><strong>Dibayar CAR:</strong> ' . e(rupiah($batch['car_total'])) . ' &nbsp; <strong>Beban CKB:</strong> ' . e(rupiah($batch['ckb_total'])) . '</p>'
            . ($unallocatedTotal !== 0.0 ? '<p><strong>Exception alokasi:</strong> ' . e(rupiah($unallocatedTotal)) . ' belum terisi pada kolom CAR/CKB penerima dan menunggu konfirmasi user.</p>' : '')
            . '<h2>Rekap Penerima</h2><table><thead><tr><th>No</th><th>Nama</th><th>Bagian</th><th>Lembur</th><th>Transport</th><th>Makan</th><th>Adjustment</th><th>Diterima</th><th>CAR</th><th>CKB</th></tr></thead><tbody>' . implode('', $recipientRows) . '</tbody></table>'
            . '<h2>Rincian Lembur</h2><table><thead><tr><th>Sumber</th><th>ID</th><th>Nama</th><th>Tanggal</th><th>Hari</th><th>Jam</th><th>Actual</th><th>Dibayar</th><th>1,5</th><th>2</th><th>Koef.</th><th>Khusus</th><th>Excess</th><th>Makan</th><th>Sumber Biaya</th></tr></thead><tbody>' . implode('', $detailRows) . '</tbody></table>';
        htmlResponse(printPage('Review Lembur Outsource ' . $period, $body));
    }

    if ($path === '/api/outsource/overtimes/periods' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $rows = db()->query(
            'SELECT period_month,
                    COUNT(*) AS detail_rows,
                    COUNT(DISTINCT worker_id) AS total_workers,
                    COALESCE(SUM(actual_hours), 0) AS actual_hours,
                    COALESCE(SUM(paid_hours), 0) AS paid_hours,
                    COALESCE(SUM(overtime_amount), 0) AS overtime_amount,
                    COALESCE(SUM(transport_amount), 0) AS transport_amount,
                    COALESCE(SUM(total_amount), 0) AS total_amount,
                    SUM(status = "approved") AS approved_rows,
                    SUM(status = "rejected") AS rejected_rows,
                    SUM(status = "generated") AS generated_rows,
                    MAX(updated_at) AS updated_at
             FROM outsource_overtimes
             GROUP BY period_month
             ORDER BY period_month DESC'
        )->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/outsource/overtimes' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);

        $stmt = db()->prepare(
            'SELECT o.id, o.attendance_id, o.source_raw_punch_id, o.source_correction_id, o.source_type,
                    o.worker_id, w.worker_no, w.name AS worker_name, w.position,
                    o.period_month, o.overtime_date, o.start_time, o.end_time, o.duration_hours, o.actual_hours,
                    o.paid_hours, o.excess_hours, o.daily_limit_overridden, o.first_hours,
                    o.next_hours, o.overtime_amount, o.transport_amount, o.total_amount, o.is_holiday, o.status, o.notes
             FROM outsource_overtimes o
             JOIN outsource_workers w ON w.id = o.worker_id
             WHERE o.period_month = ?
             ORDER BY o.overtime_date DESC, w.name'
        );
        $stmt->execute([$period]);
        jsonResponse(['data' => $stmt->fetchAll()]);
    }

    if ($path === '/api/outsource/overtimes/export' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);

        $stmt = db()->prepare(
            'SELECT o.id, w.worker_no, w.name AS worker_name, w.position, o.period_month, o.overtime_date,
                    o.start_time, o.end_time, o.duration_hours, o.first_hours, o.next_hours, o.overtime_amount,
                    o.transport_amount, o.total_amount, o.is_holiday, o.status
             FROM outsource_overtimes o
             JOIN outsource_workers w ON w.id = o.worker_id
             WHERE o.period_month = ?
             ORDER BY o.overtime_date, w.name'
        );
        $stmt->execute([$period]);
        csvResponse(
            'laporan-lembur-outsource-' . $period . '.csv',
            ['ID', 'Worker No', 'Nama', 'Posisi', 'Periode', 'Tanggal', 'Mulai', 'Selesai', 'Jam', 'Jam Pertama', 'Jam Berikut', 'Nominal Lembur', 'Transport', 'Total', 'Libur', 'Status'],
            array_map(static fn ($row) => [$row['id'], $row['worker_no'], $row['worker_name'], $row['position'], $row['period_month'], $row['overtime_date'], $row['start_time'], $row['end_time'], $row['duration_hours'], $row['first_hours'], $row['next_hours'], $row['overtime_amount'], $row['transport_amount'], $row['total_amount'], $row['is_holiday'], $row['status']], $stmt->fetchAll())
        );
    }

    if ($path === '/api/outsource/overtimes/print' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);
        $stmt = db()->prepare(
            'SELECT o.id, w.worker_no, w.name AS worker_name, w.position, o.overtime_date,
                    o.start_time, o.end_time, o.duration_hours, o.overtime_amount,
                    o.transport_amount, o.total_amount, o.status
             FROM outsource_overtimes o
             JOIN outsource_workers w ON w.id = o.worker_id
             WHERE o.period_month = ?
             ORDER BY o.overtime_date, w.name'
        );
        $stmt->execute([$period]);
        $rows = $stmt->fetchAll();
        $bodyRows = array_map(static fn ($row) => '<tr><td>' . e($row['overtime_date']) . '</td><td>' . e($row['worker_no']) . '</td><td>' . e($row['worker_name']) . '</td><td>' . e($row['position']) . '</td><td>' . e($row['start_time']) . ' - ' . e($row['end_time']) . '</td><td class="right">' . e($row['duration_hours']) . '</td><td class="right">' . e(rupiah($row['total_amount'])) . '</td><td>' . e($row['status']) . '</td></tr>', $rows);
        $body = '<h2>Periode ' . e($period) . '</h2><table><thead><tr><th>Tanggal</th><th>Worker No</th><th>Nama</th><th>Posisi</th><th>Jam</th><th>Durasi</th><th>Total</th><th>Status</th></tr></thead><tbody>' . implode('', $bodyRows) . '</tbody></table>';
        htmlResponse(printPage('Laporan Lembur Outsource', $body));
    }

    if ($path === '/api/outsource/overtimes/generate' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        $result = generateOutsourceOvertimes(periodMonth($data['period_month'] ?? null));
        jsonResponse(['message' => 'Generate lembur outsource selesai.', 'data' => $result]);
    }

    if ($path === '/api/outsource/overtimes/status' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        $ids = array_values(array_filter(array_map('intval', $data['ids'] ?? [])));
        $status = (string) ($data['status'] ?? '');
        if (count($ids) === 0) {
            jsonResponse(['message' => 'Pilih minimal satu baris lembur.'], 422);
        }
        if (!in_array($status, ['generated', 'approved', 'rejected'], true)) {
            jsonResponse(['message' => 'Status lembur tidak valid.'], 422);
        }

        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $periodStmt = db()->prepare("SELECT DISTINCT period_month FROM outsource_overtimes WHERE id IN ({$placeholders})");
        $periodStmt->execute($ids);
        $periods = array_map(static fn ($row) => $row['period_month'], $periodStmt->fetchAll());

        $stmt = db()->prepare("UPDATE outsource_overtimes SET status = ?, notes = CONCAT(COALESCE(notes, ''), ' | Status: ', ?), updated_at = NOW() WHERE id IN ({$placeholders})");
        $stmt->execute([$status, trim((string) ($data['notes'] ?? $status)), ...$ids]);
        foreach ($periods as $period) {
            regenerateOutsourceOvertimeSummary((string) $period);
        }

        jsonResponse(['message' => 'Status lembur berhasil diperbarui.', 'updated' => count($ids)]);
    }

    if ($path === '/api/outsource/overtime-summaries' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);

        $stmt = db()->prepare(
            'SELECT s.id, s.worker_id, w.worker_no, w.name AS worker_name, w.position, s.period_month,
                    s.total_days, s.total_hours, s.overtime_amount, s.transport_amount, s.total_amount, s.status, s.updated_at
             FROM outsource_overtime_summaries s
             JOIN outsource_workers w ON w.id = s.worker_id
             WHERE s.period_month = ?
             ORDER BY w.name'
        );
        $stmt->execute([$period]);
        jsonResponse(['data' => $stmt->fetchAll()]);
    }

    if ($path === '/api/outsource/overtime-summaries/export' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);
        $stmt = db()->prepare(
            'SELECT w.worker_no, w.name AS worker_name, w.position, s.period_month, s.total_days, s.total_hours,
                    s.overtime_amount, s.transport_amount, s.total_amount, s.status
             FROM outsource_overtime_summaries s
             JOIN outsource_workers w ON w.id = s.worker_id
             WHERE s.period_month = ?
             ORDER BY w.name'
        );
        $stmt->execute([$period]);
        csvResponse(
            'summary-lembur-outsource-' . $period . '.csv',
            ['Worker No', 'Nama', 'Posisi', 'Periode', 'Hari', 'Jam', 'Nominal Lembur', 'Transport', 'Total', 'Status'],
            array_map(static fn ($row) => [$row['worker_no'], $row['worker_name'], $row['position'], $row['period_month'], $row['total_days'], $row['total_hours'], $row['overtime_amount'], $row['transport_amount'], $row['total_amount'], $row['status']], $stmt->fetchAll())
        );
    }

    if ($path === '/api/outsource/approvals' && $method === 'GET') {
        requireRole(adminLikeRoles());
        ensureOutsourceSchema();
        $period = isset($_GET['period']) ? periodMonth($_GET['period']) : null;
        jsonResponse(['data' => outsourceApprovalRows($period)]);
    }

    if ($path === '/api/outsource/approvals/submit' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        $type = (string) ($data['document_type'] ?? '');
        $documentId = (int) ($data['document_id'] ?? 0);
        if (!in_array($type, ['overtime', 'payroll', 'billing'], true) || $documentId <= 0) {
            jsonResponse(['message' => 'Tipe dokumen dan ID dokumen wajib valid.'], 422);
        }
        try {
            $id = submitOutsourceApprovalRequest($type, $documentId, $user, trim((string) ($data['notes'] ?? '')));
            jsonResponse(['message' => 'Dokumen berhasil diajukan ke approval bertingkat.', 'id' => $id], 201);
        } catch (InvalidArgumentException $error) {
            jsonResponse(['message' => $error->getMessage()], 422);
        }
    }

    if (preg_match('#^/api/outsource/approvals/(\d+)/decision$#', $path, $matches) && $method === 'PUT') {
        $user = requireRole(adminLikeRoles());
        ensureOutsourceSchema();
        $data = input();
        $action = (string) ($data['action'] ?? '');
        if (!in_array($action, ['approve', 'reject'], true)) {
            jsonResponse(['message' => 'Aksi approval tidak valid.'], 422);
        }
        $approvalId = (int) $matches[1];
        $notes = trim((string) ($data['notes'] ?? ''));

        db()->beginTransaction();
        try {
            $stmt = db()->prepare('SELECT * FROM outsource_approval_requests WHERE id = ? FOR UPDATE');
            $stmt->execute([$approvalId]);
            $approval = $stmt->fetch();
            if (!$approval) {
                db()->rollBack();
                jsonResponse(['message' => 'Request approval tidak ditemukan.'], 404);
            }
            if ((string) $approval['status'] !== 'PENDING') {
                db()->rollBack();
                jsonResponse(['message' => 'Request approval sudah final.'], 422);
            }
            $stage = (string) $approval['current_stage'];
            if ($stage === 'done') {
                db()->rollBack();
                jsonResponse(['message' => 'Tidak ada tahap approval aktif.'], 422);
            }
            if (!in_array((string) $user['role'], approvalRolesForStage($stage), true)) {
                db()->rollBack();
                jsonResponse(['message' => 'Role akun ini tidak berwenang memproses tahap ' . outsourceApprovalStageLabel($stage) . '.'], 403);
            }

            db()->prepare(
                'UPDATE outsource_approval_steps
                 SET status = ?, approver_user_id = ?, notes = ?, acted_at = NOW()
                 WHERE approval_request_id = ? AND stage = ?'
            )->execute([$action === 'approve' ? 'APPROVED' : 'REJECTED', (int) $user['id'], $notes, $approvalId, $stage]);

            if ($action === 'reject') {
                db()->prepare(
                    'UPDATE outsource_approval_requests
                     SET status = "REJECTED", current_stage = "done", decided_by = ?, decided_at = NOW(), notes = CONCAT(COALESCE(notes, ""), " | Reject: ", ?), updated_at = NOW()
                     WHERE id = ?'
                )->execute([(int) $user['id'], $notes, $approvalId]);
                finalizeOutsourceApprovalDocument((string) $approval['document_type'], (int) $approval['document_id'], 'reject', $notes);
                recordAudit('outsource', 'reject_approval_stage', 'outsource_approval_request', $approvalId, (int) $user['id'], ['stage' => $stage, 'notes' => $notes]);
                db()->commit();
                jsonResponse(['message' => 'Approval outsource ditolak.']);
            }

            $nextStage = nextOutsourceApprovalStage($stage);
            $final = $nextStage === 'done';
            db()->prepare(
                'UPDATE outsource_approval_requests
                 SET current_stage = ?, status = ?, decided_by = ?, decided_at = IF(? = "done", NOW(), decided_at), updated_at = NOW()
                 WHERE id = ?'
            )->execute([$nextStage, $final ? 'APPROVED' : 'PENDING', (int) $user['id'], $nextStage, $approvalId]);
            if ($final) {
                finalizeOutsourceApprovalDocument((string) $approval['document_type'], (int) $approval['document_id'], 'approve', $notes);
            }
            recordAudit('outsource', 'approve_approval_stage', 'outsource_approval_request', $approvalId, (int) $user['id'], ['stage' => $stage, 'next_stage' => $nextStage, 'notes' => $notes]);
            db()->commit();

            jsonResponse(['message' => $final ? 'Approval outsource final selesai.' : 'Approval outsource berhasil diproses.']);
        } catch (Throwable $error) {
            if (db()->inTransaction()) {
                db()->rollBack();
            }
            throw $error;
        }
    }

    if ($path === '/api/outsource/payroll-tax-settings' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        jsonResponse(['data' => outsourcePayrollTaxSettings()]);
    }

    if ($path === '/api/outsource/payroll-tax-settings' && $method === 'PUT') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $settings = saveOutsourcePayrollTaxSettings(input());
        jsonResponse(['message' => 'Setting BPJS dan PPh21 berhasil disimpan.', 'data' => $settings]);
    }

    if ($path === '/api/outsource/tax-logs' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);
        $stmt = db()->prepare(
            'SELECT l.id, l.payroll_id, p.payroll_no, l.worker_id, w.worker_no, w.name AS worker_name, w.npwp,
                    w.tax_method, w.marital_status, w.children, l.period_month, l.gross_income, l.annualized_income,
                    l.ptkp_amount, l.taxable_income, l.bpjs_kes, l.bpjs_tk, l.pph21_amount, l.calculation, l.created_at
             FROM outsource_tax_pph21_logs l
             JOIN outsource_payrolls p ON p.id = l.payroll_id
             JOIN outsource_workers w ON w.id = l.worker_id
             WHERE l.period_month = ?
             ORDER BY w.name'
        );
        $stmt->execute([$period]);
        jsonResponse(['data' => $stmt->fetchAll()]);
    }

    if ($path === '/api/outsource/tax-logs/export' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);
        $stmt = db()->prepare(
            'SELECT p.payroll_no, w.worker_no, w.name AS worker_name, w.npwp, w.tax_method, w.marital_status,
                    w.children, l.period_month, l.gross_income, l.annualized_income, l.ptkp_amount,
                    l.taxable_income, l.bpjs_kes, l.bpjs_tk, l.pph21_amount
             FROM outsource_tax_pph21_logs l
             JOIN outsource_payrolls p ON p.id = l.payroll_id
             JOIN outsource_workers w ON w.id = l.worker_id
             WHERE l.period_month = ?
             ORDER BY w.name'
        );
        $stmt->execute([$period]);
        csvResponse(
            'log-pph21-outsource-' . $period . '.csv',
            ['No Payroll', 'Worker No', 'Nama', 'NPWP', 'Metode Pajak', 'Status Kawin', 'Anak', 'Periode', 'Gross', 'Annualized', 'PTKP', 'PKP', 'BPJS Kes', 'BPJS TK', 'PPh21'],
            array_map(static fn ($row) => [$row['payroll_no'], $row['worker_no'], $row['worker_name'], $row['npwp'], $row['tax_method'], $row['marital_status'], $row['children'], $row['period_month'], $row['gross_income'], $row['annualized_income'], $row['ptkp_amount'], $row['taxable_income'], $row['bpjs_kes'], $row['bpjs_tk'], $row['pph21_amount']], $stmt->fetchAll())
        );
    }

    if ($path === '/api/outsource/pay-components' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        $rows = db()->query('SELECT id, code, name, type, default_amount, taxable, bpjs, status FROM outsource_pay_components ORDER BY type, name')->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/outsource/pay-components' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        try {
            $id = saveOutsourcePayComponent(input());
            jsonResponse(['message' => 'Komponen payroll berhasil ditambahkan.', 'id' => $id], 201);
        } catch (InvalidArgumentException $error) {
            jsonResponse(['message' => $error->getMessage()], 422);
        } catch (PDOException $error) {
            if ((string) $error->getCode() === '23000') {
                jsonResponse(['message' => 'Kode komponen payroll sudah digunakan.'], 422);
            }
            throw $error;
        }
    }

    if ($path === '/api/outsource/pay-components/import' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        $rows = $data['rows'] ?? [];
        if (!is_array($rows) || count($rows) === 0) {
            jsonResponse(['message' => 'Rows import komponen payroll wajib diisi.'], 422);
        }
        $result = importOutsourcePayComponentRows($rows, (int) $user['id']);
        jsonResponse(['message' => 'Import komponen payroll selesai.', 'data' => $result]);
    }

    if (preg_match('#^/api/outsource/pay-components/(\d+)$#', $path, $matches) && $method === 'PUT') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        try {
            saveOutsourcePayComponent(input(), (int) $matches[1]);
            jsonResponse(['message' => 'Komponen payroll berhasil diperbarui.']);
        } catch (InvalidArgumentException $error) {
            jsonResponse(['message' => $error->getMessage()], 422);
        }
    }

    if (preg_match('#^/api/outsource/pay-components/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        db()->prepare('UPDATE outsource_pay_components SET status = "nonaktif", updated_at = NOW() WHERE id = ?')->execute([(int) $matches[1]]);
        jsonResponse(['message' => 'Komponen payroll dinonaktifkan.']);
    }

    if ($path === '/api/outsource/pay-components/export' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $rows = db()->query('SELECT code, name, type, default_amount, taxable, bpjs, status FROM outsource_pay_components ORDER BY type, name')->fetchAll();
        csvResponse(
            'komponen-payroll-outsource.csv',
            ['Kode', 'Nama', 'Tipe', 'Default Amount', 'Taxable', 'BPJS', 'Status'],
            array_map(static fn ($row) => [$row['code'], $row['name'], $row['type'], $row['default_amount'], $row['taxable'], $row['bpjs'], $row['status']], $rows)
        );
    }

    if ($path === '/api/outsource/employee-salaries' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $rows = db()->query(
            'SELECT es.id, es.worker_id, w.worker_no, w.name AS worker_name, w.position, es.pay_component_id,
                    pc.code AS component_code, pc.name AS component_name, es.amount, es.type, es.effective_date, es.notes, es.updated_at
             FROM outsource_employee_salaries es
             JOIN outsource_workers w ON w.id = es.worker_id
             JOIN outsource_pay_components pc ON pc.id = es.pay_component_id
             ORDER BY w.name, pc.type, pc.name, es.effective_date DESC, es.id DESC'
        )->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/outsource/employee-salaries' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        try {
            $id = saveOutsourceEmployeeSalary(input());
            jsonResponse(['message' => 'Komponen gaji tenaga berhasil ditambahkan.', 'id' => $id], 201);
        } catch (InvalidArgumentException $error) {
            jsonResponse(['message' => $error->getMessage()], 422);
        }
    }

    if ($path === '/api/outsource/employee-salaries/import' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        $rows = $data['rows'] ?? [];
        if (!is_array($rows) || count($rows) === 0) {
            jsonResponse(['message' => 'Rows import komponen gaji tenaga wajib diisi.'], 422);
        }
        $result = importOutsourceEmployeeSalaryRows($rows, (int) $user['id']);
        jsonResponse(['message' => 'Import komponen gaji tenaga selesai.', 'data' => $result]);
    }

    if (preg_match('#^/api/outsource/employee-salaries/(\d+)$#', $path, $matches) && $method === 'PUT') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        try {
            saveOutsourceEmployeeSalary(input(), (int) $matches[1]);
            jsonResponse(['message' => 'Komponen gaji tenaga berhasil diperbarui.']);
        } catch (InvalidArgumentException $error) {
            jsonResponse(['message' => $error->getMessage()], 422);
        }
    }

    if (preg_match('#^/api/outsource/employee-salaries/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        db()->prepare('DELETE FROM outsource_employee_salaries WHERE id = ?')->execute([(int) $matches[1]]);
        jsonResponse(['message' => 'Komponen gaji tenaga dihapus.']);
    }

    if ($path === '/api/outsource/employee-salaries/export' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $rows = db()->query(
            'SELECT w.worker_no, w.name AS worker_name, pc.code, pc.name AS component_name, es.amount, es.type, es.effective_date, es.notes
             FROM outsource_employee_salaries es
             JOIN outsource_workers w ON w.id = es.worker_id
             JOIN outsource_pay_components pc ON pc.id = es.pay_component_id
             ORDER BY w.name, pc.name'
        )->fetchAll();
        csvResponse(
            'employee-salaries-outsource.csv',
            ['Worker No', 'Nama', 'Kode Komponen', 'Komponen', 'Nominal', 'Tipe', 'Effective Date', 'Catatan'],
            array_map(static fn ($row) => [$row['worker_no'], $row['worker_name'], $row['code'], $row['component_name'], $row['amount'], $row['type'], $row['effective_date'], $row['notes']], $rows)
        );
    }

    if ($path === '/api/outsource/payrolls' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);

        $stmt = db()->prepare(
            'SELECT p.id, p.payroll_no, p.worker_id, w.worker_no, w.name AS worker_name, w.position, p.period_month,
                    p.salary_date, p.salary_base, p.overtime_amount, p.gross_income, p.deduction_amount,
                    p.bpjs_kes, p.bpjs_tk, p.pph21, p.net_salary, p.status, p.updated_at
             FROM outsource_payrolls p
             JOIN outsource_workers w ON w.id = p.worker_id
             WHERE p.period_month = ?
             ORDER BY w.name'
        );
        $stmt->execute([$period]);
        jsonResponse(['data' => $stmt->fetchAll()]);
    }

    if ($path === '/api/outsource/payrolls/export' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);
        $stmt = db()->prepare(
            'SELECT p.payroll_no, w.worker_no, w.name AS worker_name, w.position, p.period_month, p.salary_date,
                    p.salary_base, p.overtime_amount, p.gross_income, p.deduction_amount, p.bpjs_kes, p.bpjs_tk,
                    p.pph21, p.net_salary, p.status
             FROM outsource_payrolls p
             JOIN outsource_workers w ON w.id = p.worker_id
             WHERE p.period_month = ?
             ORDER BY w.name'
        );
        $stmt->execute([$period]);
        csvResponse(
            'rekap-payroll-outsource-' . $period . '.csv',
            ['No Payroll', 'Worker No', 'Nama', 'Posisi', 'Periode', 'Tanggal Gaji', 'Gaji Pokok', 'Lembur', 'Gross', 'Deduction', 'BPJS Kes', 'BPJS TK', 'PPh21', 'Net', 'Status'],
            array_map(static fn ($row) => [$row['payroll_no'], $row['worker_no'], $row['worker_name'], $row['position'], $row['period_month'], $row['salary_date'], $row['salary_base'], $row['overtime_amount'], $row['gross_income'], $row['deduction_amount'], $row['bpjs_kes'], $row['bpjs_tk'], $row['pph21'], $row['net_salary'], $row['status']], $stmt->fetchAll())
        );
    }

    if ($path === '/api/outsource/payrolls/print' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);
        $stmt = db()->prepare(
            'SELECT p.payroll_no, w.worker_no, w.name AS worker_name, w.position, p.salary_base, p.overtime_amount,
                    p.gross_income, p.deduction_amount, p.net_salary, p.status
             FROM outsource_payrolls p
             JOIN outsource_workers w ON w.id = p.worker_id
             WHERE p.period_month = ?
             ORDER BY w.name'
        );
        $stmt->execute([$period]);
        $rows = $stmt->fetchAll();
        $bodyRows = array_map(static fn ($row) => '<tr><td>' . e($row['payroll_no']) . '</td><td>' . e($row['worker_no']) . '</td><td>' . e($row['worker_name']) . '</td><td>' . e($row['position']) . '</td><td class="right">' . e(rupiah($row['salary_base'])) . '</td><td class="right">' . e(rupiah($row['overtime_amount'])) . '</td><td class="right">' . e(rupiah($row['gross_income'])) . '</td><td class="right">' . e(rupiah($row['net_salary'])) . '</td><td>' . e($row['status']) . '</td></tr>', $rows);
        $summary = '<div class="summary"><div class="box">Payroll<br><strong>' . count($rows) . '</strong></div><div class="box">Gross<br><strong>' . e(rupiah(array_sum(array_map(static fn ($row) => (float) $row['gross_income'], $rows)))) . '</strong></div><div class="box">Deduction<br><strong>' . e(rupiah(array_sum(array_map(static fn ($row) => (float) $row['deduction_amount'], $rows)))) . '</strong></div><div class="box">Net<br><strong>' . e(rupiah(array_sum(array_map(static fn ($row) => (float) $row['net_salary'], $rows)))) . '</strong></div></div>';
        $body = '<h2>Periode ' . e($period) . '</h2>' . $summary . '<table><thead><tr><th>No Payroll</th><th>Worker No</th><th>Nama</th><th>Posisi</th><th>Gaji Pokok</th><th>Lembur</th><th>Gross</th><th>Net</th><th>Status</th></tr></thead><tbody>' . implode('', $bodyRows) . '</tbody></table>';
        htmlResponse(printPage('Rekap Payroll Outsource', $body));
    }

    if ($path === '/api/outsource/payrolls/generate' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        $period = periodMonth($data['period_month'] ?? null);
        generateOutsourceOvertimes($period);
        $result = generateOutsourcePayrolls($period);
        jsonResponse(['message' => 'Generate payroll outsource selesai.', 'data' => $result]);
    }

    if (preg_match('#^/api/outsource/payrolls/(\d+)/status$#', $path, $matches) && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        $status = (string) ($data['status'] ?? '');
        if (!in_array($status, ['draft', 'approved', 'paid', 'void'], true)) {
            jsonResponse(['message' => 'Status payroll tidak valid.'], 422);
        }
        db()->prepare(
            'UPDATE outsource_payrolls
             SET status = ?, notes = CONCAT(COALESCE(notes, ""), " | Status: ", ?), updated_at = NOW()
             WHERE id = ?'
        )->execute([$status, trim((string) ($data['notes'] ?? $status)), (int) $matches[1]]);
        jsonResponse(['message' => 'Status payroll berhasil diperbarui.']);
    }

    if (preg_match('#^/api/outsource/payrolls/(\d+)/details$#', $path, $matches) && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        $payroll = db()->prepare(
            'SELECT p.*, w.worker_no, w.name AS worker_name, w.position, w.division
             FROM outsource_payrolls p
             JOIN outsource_workers w ON w.id = p.worker_id
             WHERE p.id = ?
             LIMIT 1'
        );
        $payroll->execute([(int) $matches[1]]);
        $row = $payroll->fetch();
        if (!$row) {
            jsonResponse(['message' => 'Payroll tidak ditemukan.'], 404);
        }

        $details = db()->prepare('SELECT component_code, component_name, component_type, amount FROM outsource_payroll_details WHERE payroll_id = ? ORDER BY id');
        $details->execute([(int) $matches[1]]);

        jsonResponse(['data' => ['payroll' => $row, 'details' => $details->fetchAll()]]);
    }

    if (preg_match('#^/api/outsource/payrolls/(\d+)/details/export$#', $path, $matches) && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $payroll = db()->prepare(
            'SELECT p.*, w.worker_no, w.name AS worker_name, w.position, w.division
             FROM outsource_payrolls p
             JOIN outsource_workers w ON w.id = p.worker_id
             WHERE p.id = ?
             LIMIT 1'
        );
        $payroll->execute([(int) $matches[1]]);
        $row = $payroll->fetch();
        if (!$row) {
            jsonResponse(['message' => 'Payroll tidak ditemukan.'], 404);
        }
        $details = db()->prepare('SELECT component_code, component_name, component_type, amount FROM outsource_payroll_details WHERE payroll_id = ? ORDER BY id');
        $details->execute([(int) $matches[1]]);
        $detailRows = array_map(static fn ($detail) => [$row['payroll_no'], $row['worker_no'], $row['worker_name'], $row['period_month'], $detail['component_code'], $detail['component_name'], $detail['component_type'], $detail['amount']], $details->fetchAll());
        csvResponse('slip-gaji-outsource-' . $row['payroll_no'] . '.csv', ['No Payroll', 'Worker No', 'Nama', 'Periode', 'Kode Komponen', 'Komponen', 'Tipe', 'Nominal'], $detailRows);
    }

    if (preg_match('#^/api/outsource/payrolls/(\d+)/details/print$#', $path, $matches) && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $payroll = db()->prepare(
            'SELECT p.*, w.worker_no, w.name AS worker_name, w.position, w.division
             FROM outsource_payrolls p
             JOIN outsource_workers w ON w.id = p.worker_id
             WHERE p.id = ?
             LIMIT 1'
        );
        $payroll->execute([(int) $matches[1]]);
        $row = $payroll->fetch();
        if (!$row) {
            jsonResponse(['message' => 'Payroll tidak ditemukan.'], 404);
        }
        $details = db()->prepare('SELECT component_code, component_name, component_type, amount FROM outsource_payroll_details WHERE payroll_id = ? ORDER BY id');
        $details->execute([(int) $matches[1]]);
        $detailRows = array_map(static fn ($detail) => '<tr><td>' . e($detail['component_code']) . '</td><td>' . e($detail['component_name']) . '</td><td>' . e($detail['component_type']) . '</td><td class="right">' . e(rupiah($detail['amount'])) . '</td></tr>', $details->fetchAll());
        $identity = '<div class="summary"><div class="box">No Payroll<br><strong>' . e($row['payroll_no']) . '</strong></div><div class="box">Nama<br><strong>' . e($row['worker_name']) . '</strong></div><div class="box">Periode<br><strong>' . e($row['period_month']) . '</strong></div><div class="box">Net Salary<br><strong>' . e(rupiah($row['net_salary'])) . '</strong></div></div>';
        $body = $identity . '<table><thead><tr><th>Kode</th><th>Komponen</th><th>Tipe</th><th>Nominal</th></tr></thead><tbody>' . implode('', $detailRows) . '</tbody></table><div class="sign"><div><div class="line">Tenaga</div></div><div><div class="line">Admin Payroll</div></div><div><div class="line">Pengurus</div></div></div>';
        htmlResponse(printPage('Slip Gaji Outsource', $body));
    }

    if ($path === '/api/outsource/billings' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();

        $rows = db()->query(
            'SELECT id, billing_no, period_month, customer_name, total_workers, payroll_amount, management_fee,
                    tax_amount, total_amount, status, updated_at
             FROM outsource_billings
             ORDER BY period_month DESC'
        )->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/outsource/billings/export' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $rows = db()->query(
            'SELECT billing_no, period_month, customer_name, total_workers, payroll_amount, management_fee,
                    tax_amount, total_amount, status
             FROM outsource_billings
             ORDER BY period_month DESC'
        )->fetchAll();
        csvResponse(
            'tagihan-jasa-outsource.csv',
            ['No Billing', 'Periode', 'Customer', 'Tenaga', 'Payroll', 'Management Fee', 'Tax', 'Total', 'Status'],
            array_map(static fn ($row) => [$row['billing_no'], $row['period_month'], $row['customer_name'], $row['total_workers'], $row['payroll_amount'], $row['management_fee'], $row['tax_amount'], $row['total_amount'], $row['status']], $rows)
        );
    }

    if ($path === '/api/outsource/billings/print' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $period = periodMonth($_GET['period'] ?? null);
        $stmt = db()->prepare('SELECT * FROM outsource_billings WHERE period_month = ? LIMIT 1');
        $stmt->execute([$period]);
        $billing = $stmt->fetch();
        if (!$billing) {
            jsonResponse(['message' => 'Tagihan periode ini belum ada.'], 404);
        }
        $details = db()->prepare(
            'SELECT worker_name, amount
             FROM outsource_billing_details
             WHERE billing_id = ?
             ORDER BY worker_name'
        );
        $details->execute([(int) $billing['id']]);
        $detailRows = array_map(static fn ($row) => '<tr><td>' . e($row['worker_name']) . '</td><td class="right">' . e(rupiah($row['amount'])) . '</td></tr>', $details->fetchAll());
        $summary = '<div class="summary"><div class="box">No Billing<br><strong>' . e($billing['billing_no']) . '</strong></div><div class="box">Tenaga<br><strong>' . e($billing['total_workers']) . '</strong></div><div class="box">Status<br><strong>' . e($billing['status']) . '</strong></div><div class="box">Total<br><strong>' . e(rupiah($billing['total_amount'])) . '</strong></div></div>';
        $body = '<h2>Periode ' . e($period) . '</h2>' . $summary . '<table><thead><tr><th>Tenaga</th><th>Nominal</th></tr></thead><tbody>' . implode('', $detailRows) . '</tbody><tfoot><tr><th>Payroll</th><th class="right">' . e(rupiah($billing['payroll_amount'])) . '</th></tr><tr><th>Management Fee</th><th class="right">' . e(rupiah($billing['management_fee'])) . '</th></tr><tr><th>Tax</th><th class="right">' . e(rupiah($billing['tax_amount'])) . '</th></tr><tr><th>Total</th><th class="right">' . e(rupiah($billing['total_amount'])) . '</th></tr></tfoot></table>';
        htmlResponse(printPage('Tagihan Jasa Outsource', $body));
    }

    if ($path === '/api/outsource/billings/generate' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        $period = periodMonth($data['period_month'] ?? null);
        $result = generateOutsourceBilling($period, (float) ($data['management_fee'] ?? 0), (float) ($data['tax_amount'] ?? 0));
        jsonResponse(['message' => 'Generate tagihan outsource selesai.', 'data' => $result]);
    }

    if (preg_match('#^/api/outsource/billings/(\d+)/status$#', $path, $matches) && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureOutsourceSchema();
        $data = input();
        $status = (string) ($data['status'] ?? '');
        if (!in_array($status, ['draft', 'sent', 'paid', 'void'], true)) {
            jsonResponse(['message' => 'Status tagihan tidak valid.'], 422);
        }
        db()->prepare(
            'UPDATE outsource_billings
             SET status = ?, notes = CONCAT(COALESCE(notes, ""), " | Status: ", ?), updated_at = NOW()
             WHERE id = ?'
        )->execute([$status, trim((string) ($data['notes'] ?? $status)), (int) $matches[1]]);
        jsonResponse(['message' => 'Status tagihan berhasil diperbarui.']);
    }

    if ($path === '/api/departments' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureMemberSchema();

        $rows = db()
            ->query('SELECT id, name, status, updated_at FROM departments ORDER BY name')
            ->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/departments' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureMemberSchema();
        $data = input();
        requireFields($data, ['name']);
        ensureLookupValue('departments', trim((string) $data['name']));
        jsonResponse(['message' => 'Departemen berhasil disimpan.'], 201);
    }

    if ($path === '/api/branches' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureMemberSchema();

        $rows = db()
            ->query('SELECT id, name, status, updated_at FROM branches ORDER BY name')
            ->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/branches' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureMemberSchema();
        $data = input();
        requireFields($data, ['name']);
        ensureLookupValue('branches', trim((string) $data['name']));
        jsonResponse(['message' => 'Cabang berhasil disimpan.'], 201);
    }

    if ($path === '/api/members' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureMemberSchema();

        $rows = db()
            ->query(
                'SELECT id, member_no, employee_no, name, department, branch, position, join_date, membership_date,
                        phone, email, address, employee_status, member_status, notes, updated_at
                 FROM members
                 ORDER BY id DESC'
            )
            ->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/members/template' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);

        jsonResponse([
            'headers' => ['member_no', 'employee_no', 'name', 'department', 'branch', 'position', 'phone', 'email'],
            'sample' => [
                ['CKB-0101', 'EMP-0101', 'Siti Aminah', 'Finance', 'Kantor Pusat', 'Staff', '08120000101', 'siti@ckb.local'],
                ['CKB-0102', 'EMP-0102', 'Rizky Pratama', 'Operasional', 'Cabang Jakarta', 'Driver', '08120000102', 'rizky@ckb.local'],
            ],
        ]);
    }

    if ($path === '/api/members' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureMemberSchema();

        try {
            $id = saveMember(input());
            jsonResponse(['message' => 'Anggota berhasil ditambahkan.', 'id' => $id], 201);
        } catch (InvalidArgumentException $e) {
            jsonResponse(['message' => $e->getMessage()], 422);
        } catch (PDOException $e) {
            if ((string) $e->getCode() === '23000') {
                jsonResponse(['message' => 'Nomor anggota sudah digunakan.'], 422);
            }

            throw $e;
        }
    }

    if (preg_match('#^/api/members/(\d+)$#', $path, $matches) && $method === 'PUT') {
        requireRole(['admin', 'super_admin']);
        ensureMemberSchema();

        try {
            saveMember(input(), (int) $matches[1]);
            jsonResponse(['message' => 'Anggota berhasil diperbarui.']);
        } catch (InvalidArgumentException $e) {
            jsonResponse(['message' => $e->getMessage()], 422);
        } catch (PDOException $e) {
            if ((string) $e->getCode() === '23000') {
                jsonResponse(['message' => 'Nomor anggota sudah digunakan.'], 422);
            }

            throw $e;
        }
    }

    if (preg_match('#^/api/members/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        requireRole(['admin', 'super_admin']);
        ensureMemberSchema();

        $stmt = db()->prepare('UPDATE members SET member_status = "nonaktif", updated_at = NOW() WHERE id = ?');
        $stmt->execute([(int) $matches[1]]);
        jsonResponse(['message' => 'Anggota dinonaktifkan.']);
    }

    if ($path === '/api/members/import' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureMemberSchema();

        $data = input();
        $rows = $data['rows'] ?? [];
        if (!is_array($rows)) {
            jsonResponse(['message' => 'Rows import tidak valid.'], 422);
        }

        db()->beginTransaction();

        $batchStmt = db()->prepare('INSERT INTO import_batches (import_type, total_rows, notes) VALUES ("members", ?, ?)');
        $batchStmt->execute([count($rows), $data['notes'] ?? 'Import anggota dari admin']);
        $batchId = (int) db()->lastInsertId();
        $success = 0;
        $failed = 0;

        foreach ($rows as $index => $row) {
            if (!is_array($row)) {
                continue;
            }

            try {
                $payload = memberPayload($row);

                $existing = db()->prepare('SELECT id FROM members WHERE member_no = ? LIMIT 1');
                $existing->execute([$payload['member_no']]);
                $member = $existing->fetch();

                saveMember($payload, $member ? (int) $member['id'] : null);
                $success++;
            } catch (Throwable $e) {
                $failed++;
                $errorStmt = db()->prepare(
                    'INSERT INTO import_errors (import_batch_id, row_number, message, raw_payload) VALUES (?, ?, ?, ?)'
                );
                $errorStmt->execute([
                    $batchId,
                    $index + 1,
                    $e->getMessage(),
                    json_encode($row, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
                ]);
            }
        }

        $updateBatch = db()->prepare('UPDATE import_batches SET success_rows = ?, failed_rows = ? WHERE id = ?');
        $updateBatch->execute([$success, $failed, $batchId]);

        db()->commit();

        jsonResponse([
            'message' => 'Import anggota selesai.',
            'batch_id' => $batchId,
            'total_rows' => count($rows),
            'success_rows' => $success,
            'failed_rows' => $failed,
        ], 201);
    }

    if ($path === '/api/import-batches' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureMemberSchema();
        $type = trim((string) ($_GET['type'] ?? 'members'));

        $params = [];
        $where = '';
        if ($type !== 'all') {
            $where = 'WHERE import_type = ?';
            $params[] = $type;
        }
        $stmt = db()->prepare(
            "SELECT id, import_type, total_rows, success_rows, failed_rows, notes, created_at
             FROM import_batches
             {$where}
             ORDER BY id DESC
             LIMIT 20"
        );
        $stmt->execute($params);
        $rows = $stmt->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if (preg_match('#^/api/import-batches/(\d+)/errors$#', $path, $matches) && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureMemberSchema();

        $stmt = db()->prepare(
            'SELECT id, row_number, message, raw_payload, created_at
             FROM import_errors
             WHERE import_batch_id = ?
             ORDER BY row_number'
        );
        $stmt->execute([(int) $matches[1]]);
        jsonResponse(['data' => $stmt->fetchAll()]);
    }

    if ($path === '/api/uploads' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        uploadImage();
    }

    if ($path === '/api/notifications' && $method === 'GET') {
        $user = requireAuth();
        $rows = notificationRowsForUser($user);
        $unread = count(array_filter($rows, static fn ($row) => empty($row['is_read'])));
        jsonResponse(['data' => $rows, 'unread' => $unread]);
    }

    if (preg_match('#^/api/notifications/(\d+)/read$#', $path, $matches) && $method === 'PUT') {
        $user = requireAuth();
        ensureProductOrderSchema();
        $isAdmin = isAdminLikeRole((string) $user['role']);
        $stmt = db()->prepare(
            'UPDATE notifications
             SET read_at = COALESCE(read_at, NOW())
             WHERE id = ?
               AND ((audience = "admin" AND ? = 1 AND (user_id IS NULL OR user_id = ?))
                    OR (audience = "member" AND user_id = ?))'
        );
        $stmt->execute([(int) $matches[1], $isAdmin ? 1 : 0, (int) $user['id'], (int) $user['id']]);
        jsonResponse(['message' => 'Notifikasi ditandai dibaca.']);
    }

    if ($path === '/api/notifications/read-all' && $method === 'POST') {
        $user = requireAuth();
        ensureProductOrderSchema();
        $isAdmin = isAdminLikeRole((string) $user['role']);
        if ($isAdmin) {
            db()->prepare('UPDATE notifications SET read_at = COALESCE(read_at, NOW()) WHERE audience = "admin" AND (user_id IS NULL OR user_id = ?)')->execute([(int) $user['id']]);
        } else {
            db()->prepare('UPDATE notifications SET read_at = COALESCE(read_at, NOW()) WHERE audience = "member" AND user_id = ?')->execute([(int) $user['id']]);
        }
        jsonResponse(['message' => 'Semua notifikasi ditandai dibaca.']);
    }

    if ($path === '/api/savings/transaction-codes' && $method === 'GET') {
        requireAuth();
        ensureSavingsLoanSchema();
        jsonResponse(['data' => db()->query('SELECT code, name, description, status FROM saving_transaction_codes WHERE status = "ACTIVE" ORDER BY code')->fetchAll()]);
    }

    if ($path === '/api/savings/accounts' && $method === 'GET') {
        $user = requireAuth();
        ensureSavingsLoanSchema();
        $member = savingLedgerMemberForRequest($user, isset($_GET['member_id']) ? (int) $_GET['member_id'] : null);
        $stmt = db()->prepare(
            'SELECT id, member_id, account_no, account_type, account_name, balance, status, opened_at, balance_as_of, source_type, notes, updated_at
             FROM saving_accounts
             WHERE member_id = ?
             ORDER BY FIELD(account_type, "POKOK", "BUNGA", "WAJIB", "SUKARELA", "DEPOSITO"), id'
        );
        $stmt->execute([(int) $member['id']]);
        $accounts = array_map(static function ($row) {
            $row['id'] = (int) $row['id'];
            $row['member_id'] = (int) $row['member_id'];
            $row['balance'] = (float) $row['balance'];
            return $row;
        }, $stmt->fetchAll());
        jsonResponse([
            'data' => [
                'member' => $member,
                'accounts' => $accounts,
                'summary' => [
                    'total_assets' => array_sum(array_map(static fn ($row) => (float) $row['balance'], $accounts)),
                    'saving_accounts' => count(array_filter($accounts, static fn ($row) => $row['account_type'] !== 'DEPOSITO' && $row['status'] === 'ACTIVE')),
                    'deposit_accounts' => count(array_filter($accounts, static fn ($row) => $row['account_type'] === 'DEPOSITO' && $row['status'] === 'ACTIVE')),
                    'active_loans' => 0,
                ],
            ],
        ]);
    }

    if ($path === '/api/savings/ledger-dashboard' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $keyword = trim((string) ($_GET['q'] ?? ''));
        $status = trim((string) ($_GET['status'] ?? 'active'));
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = max(10, min(100, (int) ($_GET['per_page'] ?? 50)));
        $where = [];
        $params = [];
        if ($status === 'active') {
            $where[] = 'm.member_status = "aktif"';
        } elseif ($status !== '') {
            $where[] = 'm.member_status = ?';
            $params[] = $status;
        }
        if ($keyword !== '') {
            $where[] = '(m.member_no LIKE ? OR m.employee_no LIKE ? OR m.name LIKE ? OR m.department LIKE ? OR m.branch LIKE ?)';
            $like = '%' . $keyword . '%';
            array_push($params, $like, $like, $like, $like, $like);
        }
        $whereSql = $where ? 'WHERE ' . implode(' AND ', $where) : '';
        $countStmt = db()->prepare('SELECT COUNT(*) AS total FROM members m ' . $whereSql);
        $countStmt->execute($params);
        $total = (int) ($countStmt->fetch()['total'] ?? 0);
        $offset = ($page - 1) * $perPage;
        $stmt = db()->prepare(
            'SELECT m.id, m.member_no, m.employee_no, m.name, m.department, m.branch, m.position, m.member_status,
                    COALESCE(SUM(CASE WHEN l.reversed_at IS NULL THEN l.principal_amount ELSE 0 END), 0) AS principal,
                    COALESCE(SUM(CASE WHEN l.reversed_at IS NULL THEN l.mandatory_amount ELSE 0 END), 0) AS mandatory,
                    COALESCE(SUM(CASE WHEN l.reversed_at IS NULL THEN l.voluntary_amount ELSE 0 END), 0) AS voluntary,
                    COALESCE(SUM(CASE WHEN l.reversed_at IS NULL THEN l.interest_amount ELSE 0 END), 0) AS interest,
                    COALESCE(SUM(CASE WHEN l.reversed_at IS NULL THEN l.principal_amount + l.mandatory_amount + l.voluntary_amount + l.interest_amount ELSE 0 END), 0) AS balance,
                    MAX(CASE WHEN l.reversed_at IS NULL THEN l.transaction_date ELSE NULL END) AS last_transaction_date,
                    COUNT(CASE WHEN l.reversed_at IS NULL THEN l.id ELSE NULL END) AS transaction_count
             FROM members m
             LEFT JOIN saving_ledger_transactions l ON l.member_id = m.id
             ' . $whereSql . '
             GROUP BY m.id, m.member_no, m.employee_no, m.name, m.department, m.branch, m.position, m.member_status
             ORDER BY m.name ASC
             LIMIT ' . $perPage . ' OFFSET ' . $offset
        );
        $stmt->execute($params);
        $rows = array_map(static function ($row) {
            $row['id'] = (int) $row['id'];
            foreach (['principal', 'mandatory', 'voluntary', 'interest', 'balance'] as $field) {
                $row[$field] = (float) $row[$field];
            }
            $row['transaction_count'] = (int) $row['transaction_count'];
            $row['activity_status'] = $row['last_transaction_date'] === null ? 'Belum Ada Transaksi' : 'Aktif';
            return $row;
        }, $stmt->fetchAll());
        if ($rows) {
            $memberIds = array_map(static fn ($row) => (int) $row['id'], $rows);
            $placeholders = implode(',', array_fill(0, count($memberIds), '?'));
            $accountStmt = db()->prepare(
                'SELECT member_id,
                        SUM(CASE WHEN account_type = "POKOK" AND status = "ACTIVE" THEN balance ELSE 0 END) AS principal,
                        SUM(CASE WHEN account_type = "WAJIB" AND status = "ACTIVE" THEN balance ELSE 0 END) AS mandatory,
                        SUM(CASE WHEN account_type = "SUKARELA" AND status = "ACTIVE" THEN balance ELSE 0 END) AS voluntary,
                        SUM(CASE WHEN account_type = "BUNGA" AND status = "ACTIVE" THEN balance ELSE 0 END) AS interest,
                        SUM(CASE WHEN status = "ACTIVE" THEN balance ELSE 0 END) AS balance,
                        COUNT(CASE WHEN status = "ACTIVE" THEN id ELSE NULL END) AS account_count
                 FROM saving_accounts
                 WHERE member_id IN (' . $placeholders . ')
                 GROUP BY member_id'
            );
            $accountStmt->execute($memberIds);
            $accountBalances = [];
            foreach ($accountStmt->fetchAll() as $accountBalance) {
                $accountBalances[(int) $accountBalance['member_id']] = $accountBalance;
            }
            foreach ($rows as &$row) {
                $accountBalance = $accountBalances[(int) $row['id']] ?? null;
                if (!$accountBalance || (int) $accountBalance['account_count'] === 0) {
                    continue;
                }
                foreach (['principal', 'mandatory', 'voluntary', 'interest', 'balance'] as $field) {
                    $row[$field] = (float) $accountBalance[$field];
                }
                $row['account_count'] = (int) $accountBalance['account_count'];
            }
            unset($row);
        }
        $summary = db()->query(
            'SELECT (SELECT COUNT(*) FROM members WHERE member_status = "aktif") AS active_members,
                    COUNT(DISTINCT CASE WHEN a.status = "ACTIVE" THEN a.member_id END) AS members_with_ledger,
                    COALESCE(SUM(CASE WHEN a.status = "ACTIVE" AND a.account_type = "POKOK" THEN a.balance ELSE 0 END), 0) AS principal,
                    COALESCE(SUM(CASE WHEN a.status = "ACTIVE" AND a.account_type = "WAJIB" THEN a.balance ELSE 0 END), 0) AS mandatory,
                    COALESCE(SUM(CASE WHEN a.status = "ACTIVE" AND a.account_type = "SUKARELA" THEN a.balance ELSE 0 END), 0) AS voluntary,
                    COALESCE(SUM(CASE WHEN a.status = "ACTIVE" AND a.account_type = "BUNGA" THEN a.balance ELSE 0 END), 0) AS interest,
                    COALESCE(SUM(CASE WHEN a.status = "ACTIVE" THEN a.balance ELSE 0 END), 0) AS total_balance,
                    (SELECT COUNT(*) FROM saving_ledger_transactions WHERE reversed_at IS NULL AND transaction_date >= DATE_FORMAT(CURRENT_DATE, "%Y-%m-01")) AS current_month_transactions
             FROM saving_accounts a'
        )->fetch();
        foreach (['active_members', 'members_with_ledger', 'current_month_transactions'] as $field) {
            $summary[$field] = (int) $summary[$field];
        }
        foreach (['principal', 'mandatory', 'voluntary', 'interest', 'total_balance'] as $field) {
            $summary[$field] = (float) $summary[$field];
        }
        jsonResponse(['data' => ['summary' => $summary, 'members' => $rows, 'pagination' => ['page' => $page, 'per_page' => $perPage, 'total' => $total, 'total_pages' => max(1, (int) ceil($total / $perPage))]]]);
    }

    if ($path === '/api/savings/ledger' && $method === 'GET') {
        $user = requireAuth();
        $member = savingLedgerMemberForRequest($user, isset($_GET['member_id']) ? (int) $_GET['member_id'] : null);
        $from = normalizeDate($_GET['from'] ?? '') ?? null;
        $to = normalizeDate($_GET['to'] ?? '') ?? null;
        $rows = savingLedgerRows((int) $member['id'], $from, $to);
        jsonResponse([
            'data' => [
                'member' => $member,
                'period' => ['from' => $from, 'to' => $to],
                'rows' => $rows,
                'totals' => savingLedgerTotals($rows),
            ],
        ]);
    }

    if (preg_match('#^/api/savings/ledger/(\d+)/summary$#', $path, $matches) && $method === 'GET') {
        $user = requireAuth();
        $member = savingLedgerMemberForRequest($user, (int) $matches[1]);
        $rows = savingLedgerRows((int) $member['id'], normalizeDate($_GET['from'] ?? '') ?? null, normalizeDate($_GET['to'] ?? '') ?? null);
        jsonResponse(['data' => ['member' => $member, 'totals' => savingLedgerTotals($rows), 'row_count' => count($rows)]]);
    }

    if ($path === '/api/savings/ledger-transactions' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $payload = assertValidSavingLedgerPayload(input());
        $id = insertSavingLedgerTransaction($payload, (int) $user['id']);
        recordAudit('savings_ledger', 'create_transaction', 'saving_ledger_transaction', $id, (int) $user['id'], $payload);
        jsonResponse(['message' => 'Transaksi ledger simpanan berhasil disimpan.', 'id' => $id], 201);
    }

    if (preg_match('#^/api/savings/ledger-transactions/(\d+)/reverse$#', $path, $matches) && $method === 'PUT') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        $stmt = db()->prepare('SELECT * FROM saving_ledger_transactions WHERE id = ? LIMIT 1');
        $stmt->execute([(int) $matches[1]]);
        $row = $stmt->fetch();
        if (!$row) {
            jsonResponse(['message' => 'Transaksi ledger tidak ditemukan.'], 404);
        }
        if ($row['reversed_at'] !== null) {
            jsonResponse(['message' => 'Transaksi ledger sudah direversal.'], 422);
        }
        assertSavingPeriodOpen((string) $row['transaction_date']);
        db()->prepare('UPDATE saving_ledger_transactions SET reversed_at = NOW(), reversed_by = ?, reversal_notes = ?, updated_at = NOW() WHERE id = ?')
            ->execute([(int) $user['id'], trim((string) ($data['notes'] ?? 'Reversal transaksi ledger')), (int) $row['id']]);
        recordAudit('savings_ledger', 'reverse_transaction', 'saving_ledger_transaction', (int) $row['id'], (int) $user['id'], $row);
        jsonResponse(['message' => 'Transaksi ledger berhasil direversal.']);
    }

    if (preg_match('#^/api/savings/ledger-transactions/(\d+)/correction$#', $path, $matches) && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        $stmt = db()->prepare('SELECT * FROM saving_ledger_transactions WHERE id = ? AND reversed_at IS NULL LIMIT 1');
        $stmt->execute([(int) $matches[1]]);
        $original = $stmt->fetch();
        if (!$original) {
            jsonResponse(['message' => 'Transaksi ledger aktif tidak ditemukan.'], 404);
        }
        $payload = assertValidSavingLedgerPayload([
            ...$data,
            'member_id' => (int) $original['member_id'],
            'transaction_date' => $data['transaction_date'] ?? $original['transaction_date'],
            'sandi' => 'KOR',
            'description' => $data['description'] ?? 'Koreksi transaksi #' . $original['id'],
            'principal_amount' => $data['principal_amount'] ?? -(float) $original['principal_amount'],
            'mandatory_amount' => $data['mandatory_amount'] ?? -(float) $original['mandatory_amount'],
            'voluntary_amount' => $data['voluntary_amount'] ?? -(float) $original['voluntary_amount'],
            'interest_amount' => $data['interest_amount'] ?? -(float) $original['interest_amount'],
            'source_type' => 'correction',
            'source_id' => (int) $original['id'],
        ], (int) $original['member_id']);
        $id = insertSavingLedgerTransaction($payload, (int) $user['id']);
        recordAudit('savings_ledger', 'correct_transaction', 'saving_ledger_transaction', $id, (int) $user['id'], ['original_id' => (int) $original['id'], 'correction' => $payload]);
        jsonResponse(['message' => 'Koreksi ledger berhasil dibuat.', 'id' => $id], 201);
    }

    if ($path === '/api/savings/interest-preview' && $method === 'GET') {
        $user = requireAuth();
        $period = trim((string) ($_GET['period'] ?? date('Y-m')));
        if (!preg_match('/^\d{4}-\d{2}$/', $period)) {
            jsonResponse(['message' => 'Periode wajib format YYYY-MM.'], 422);
        }
        $rate = max(0, (float) ($_GET['annual_rate'] ?? 0.015));
        if (isset($_GET['member_id']) || !in_array((string) $user['role'], ['admin', 'super_admin'], true)) {
            $member = savingLedgerMemberForRequest($user, isset($_GET['member_id']) ? (int) $_GET['member_id'] : null);
            jsonResponse(['data' => savingInterestPreview((int) $member['id'], $period, $rate)]);
        }
        $previews = [];
        foreach (db()->query('SELECT id, member_no, name FROM members WHERE member_status = "aktif" ORDER BY id')->fetchAll() as $member) {
            $previews[] = array_merge(['member' => $member], savingInterestPreview((int) $member['id'], $period, $rate));
        }
        jsonResponse(['data' => $previews]);
    }

    if ($path === '/api/savings/generate-interest' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        $period = trim((string) ($data['period'] ?? date('Y-m')));
        if (!preg_match('/^\d{4}-\d{2}$/', $period)) {
            jsonResponse(['message' => 'Periode wajib format YYYY-MM.'], 422);
        }
        assertSavingPeriodOpen("{$period}-01");
        $rate = max(0, (float) ($data['annual_rate'] ?? 0.015));
        $members = isset($data['member_id'])
            ? [['id' => (int) $data['member_id']]]
            : db()->query('SELECT id FROM members WHERE member_status = "aktif" ORDER BY id')->fetchAll();
        $generated = 0;
        $skipped = 0;
        foreach ($members as $member) {
            $memberId = (int) $member['id'];
            $referenceNo = "BNG-{$period}-{$memberId}";
            $exists = db()->prepare('SELECT id FROM saving_ledger_transactions WHERE member_id = ? AND reference_no = ? AND reversed_at IS NULL LIMIT 1');
            $exists->execute([$memberId, $referenceNo]);
            if ($exists->fetch()) {
                $skipped++;
                continue;
            }
            $preview = savingInterestPreview($memberId, $period, $rate);
            if ((float) $preview['interest'] <= 0) {
                $skipped++;
                continue;
            }
            $payload = assertValidSavingLedgerPayload([
                'member_id' => $memberId,
                'transaction_date' => $preview['posting_date'],
                'kode' => '01',
                'sandi' => 'BNG',
                'description' => "Bunga simpanan {$period}",
                'interest_amount' => $preview['interest'],
                'reference_no' => $referenceNo,
                'source_type' => 'interest_generation',
            ]);
            insertSavingLedgerTransaction($payload, (int) $user['id']);
            $generated++;
        }
        recordAudit('savings_ledger', 'generate_interest', 'saving_period', 0, (int) $user['id'], ['period' => $period, 'generated' => $generated, 'skipped' => $skipped]);
        jsonResponse(['message' => 'Generate bunga selesai.', 'generated_rows' => $generated, 'skipped_rows' => $skipped], 201);
    }

    if ($path === '/api/savings/ledger-import' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        $rows = is_array($data['rows'] ?? null) ? $data['rows'] : [];
        $batchStmt = db()->prepare('INSERT INTO import_batches (import_type, total_rows, notes) VALUES ("savings_ledger", ?, ?)');
        $batchStmt->execute([count($rows), trim((string) ($data['notes'] ?? 'Import ledger simpanan'))]);
        $batchId = (int) db()->lastInsertId();
        $success = 0;
        $failed = 0;
        foreach ($rows as $index => $row) {
            try {
                $memberStmt = db()->prepare(
                    'SELECT id FROM members WHERE (? <> "" AND member_no = ?) OR (? <> "" AND employee_no = ?) OR (? <> "" AND email = ?) LIMIT 1'
                );
                $memberNo = trim((string) ($row['member_no'] ?? ''));
                $employeeNo = trim((string) ($row['employee_no'] ?? $row['nik'] ?? ''));
                $email = trim((string) ($row['email'] ?? ''));
                $memberStmt->execute([$memberNo, $memberNo, $employeeNo, $employeeNo, $email, $email]);
                $member = $memberStmt->fetch();
                if (!$member) {
                    throw new RuntimeException('Anggota tidak ditemukan.');
                }
                $payload = assertValidSavingLedgerPayload($row, (int) $member['id'], true);
                $payload['source_type'] = 'import';
                $payload['source_id'] = $batchId;
                insertSavingLedgerTransaction($payload, (int) $user['id']);
                $success++;
            } catch (Throwable $error) {
                $failed++;
                db()->prepare('INSERT INTO import_errors (import_batch_id, row_number, message, raw_payload) VALUES (?, ?, ?, ?)')
                    ->execute([$batchId, $index + 2, $error->getMessage(), json_encode($row, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)]);
            }
        }
        db()->prepare('UPDATE import_batches SET success_rows = ?, failed_rows = ? WHERE id = ?')->execute([$success, $failed, $batchId]);
        recordAudit('savings_ledger', 'import', 'import_batch', $batchId, (int) $user['id'], ['success' => $success, 'failed' => $failed]);
        jsonResponse(['message' => 'Import ledger simpanan selesai.', 'batch_id' => $batchId, 'success_rows' => $success, 'failed_rows' => $failed], 201);
    }

    if ($path === '/api/savings/ledger-reports' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $from = normalizeDate($_GET['from'] ?? '') ?? null;
        $to = normalizeDate($_GET['to'] ?? '') ?? null;
        $balances = [];
        foreach (db()->query('SELECT id, member_no, name FROM members WHERE member_status = "aktif" ORDER BY name')->fetchAll() as $member) {
            $rows = savingLedgerRows((int) $member['id'], $from, $to);
            $balances[] = array_merge($member, savingLedgerTotals($rows));
        }
        $corrections = db()->query('SELECT * FROM saving_ledger_transactions WHERE sandi = "KOR" ORDER BY transaction_date DESC, id DESC LIMIT 100')->fetchAll();
        $reversals = db()->query('SELECT * FROM saving_ledger_transactions WHERE reversed_at IS NOT NULL ORDER BY reversed_at DESC LIMIT 100')->fetchAll();
        jsonResponse(['data' => ['balances' => $balances, 'corrections' => $corrections, 'reversals' => $reversals]]);
    }

    if ($path === '/api/savings/ledger/export' && $method === 'GET') {
        $user = requireAuth();
        $member = savingLedgerMemberForRequest($user, isset($_GET['member_id']) ? (int) $_GET['member_id'] : null);
        $rows = savingLedgerRows((int) $member['id'], normalizeDate($_GET['from'] ?? '') ?? null, normalizeDate($_GET['to'] ?? '') ?? null);
        csvResponse('buku-simpanan-' . $member['member_no'] . '.csv', ['Tanggal', 'Kode', 'Sandi', 'Keterangan', 'Pokok', 'Wajib', 'Sukarela', 'Bunga', 'Saldo'], array_map(static fn ($row) => [
            $row['transaction_date'], $row['kode'], $row['sandi'], $row['description'], $row['principal_amount'], $row['mandatory_amount'],
            $row['voluntary_amount'], $row['interest_amount'], $row['balance'],
        ], $rows));
    }

    if ($path === '/api/savings/ledger/print' && $method === 'GET') {
        $user = requireAuth();
        $member = savingLedgerMemberForRequest($user, isset($_GET['member_id']) ? (int) $_GET['member_id'] : null);
        $rows = savingLedgerRows((int) $member['id'], normalizeDate($_GET['from'] ?? '') ?? null, normalizeDate($_GET['to'] ?? '') ?? null);
        $tableRows = '';
        foreach ($rows as $row) {
            $tableRows .= '<tr><td>' . e($row['transaction_date']) . '</td><td>' . e($row['sandi']) . '</td><td>' . e($row['description']) . '</td><td class="right">' . rupiah($row['principal_amount']) . '</td><td class="right">' . rupiah($row['mandatory_amount']) . '</td><td class="right">' . rupiah($row['voluntary_amount']) . '</td><td class="right">' . rupiah($row['interest_amount']) . '</td><td class="right">' . rupiah($row['balance']) . '</td></tr>';
        }
        htmlResponse(printPage('Laporan Simpanan ' . $member['name'], '<p>' . e($member['member_no']) . '</p><table><thead><tr><th>Tanggal</th><th>Sandi</th><th>Keterangan</th><th>Pokok</th><th>Wajib</th><th>Sukarela</th><th>Bunga</th><th>Saldo</th></tr></thead><tbody>' . $tableRows . '</tbody></table>'));
    }

    if ($path === '/api/savings/summary' && $method === 'GET') {
        $user = requireAuth();
        jsonResponse(['data' => savingSummaryForUser($user)]);
    }

    if ($path === '/api/savings/periods' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $rows = db()->query('SELECT id, period_month, status, notes, locked_at, locked_by, created_at, updated_at FROM saving_periods ORDER BY period_month DESC LIMIT 24')->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/savings/periods' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        $period = trim((string) ($data['period_month'] ?? ''));
        $action = strtolower(trim((string) ($data['action'] ?? 'lock')));
        if (!preg_match('/^\d{4}-\d{2}$/', $period)) {
            jsonResponse(['message' => 'Periode wajib format YYYY-MM.'], 422);
        }
        if (!in_array($action, ['lock', 'unlock'], true)) {
            jsonResponse(['message' => 'Aksi periode tidak valid.'], 422);
        }
        $status = $action === 'lock' ? 'LOCKED' : 'OPEN';
        db()->prepare(
            'INSERT INTO saving_periods (period_month, status, notes, locked_at, locked_by)
             VALUES (?, ?, ?, IF(? = "LOCKED", NOW(), NULL), IF(? = "LOCKED", ?, NULL))
             ON DUPLICATE KEY UPDATE status = VALUES(status), notes = VALUES(notes), locked_at = VALUES(locked_at), locked_by = VALUES(locked_by), updated_at = NOW()'
        )->execute([
            $period,
            $status,
            trim((string) ($data['notes'] ?? '')),
            $status,
            $status,
            (int) $user['id'],
        ]);
        recordAudit('savings', $action === 'lock' ? 'lock_period' : 'unlock_period', 'saving_period', 0, (int) $user['id'], ['period_month' => $period, 'status' => $status]);
        jsonResponse(['message' => $action === 'lock' ? 'Periode simpanan dikunci.' : 'Periode simpanan dibuka kembali.']);
    }

    if ($path === '/api/savings/generate-mandatory' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        $period = trim((string) ($data['period_month'] ?? date('Y-m')));
        if (!preg_match('/^\d{4}-\d{2}$/', $period)) {
            jsonResponse(['message' => 'Periode wajib format YYYY-MM.'], 422);
        }
        $transactionDate = normalizeDate($data['transaction_date'] ?? "{$period}-01") ?? "{$period}-01";
        assertSavingPeriodOpen($transactionDate);

        $typeStmt = db()->prepare('SELECT id, default_amount FROM saving_types WHERE code = "WAJIB" AND status = "ACTIVE" LIMIT 1');
        $typeStmt->execute();
        $savingType = $typeStmt->fetch();
        if (!$savingType || (float) $savingType['default_amount'] <= 0) {
            jsonResponse(['message' => 'Jenis simpanan WAJIB belum aktif atau nominal default belum diatur.'], 422);
        }

        $members = db()->query('SELECT id, member_no, name FROM members WHERE employee_status = "aktif" AND member_status = "aktif" ORDER BY id')->fetchAll();
        $generated = 0;
        $skipped = 0;
        foreach ($members as $member) {
            $referenceNo = "WAJIB-{$period}-{$member['member_no']}";
            $exists = db()->prepare('SELECT id FROM saving_transactions WHERE reference_no = ? AND reversed_at IS NULL LIMIT 1');
            $exists->execute([$referenceNo]);
            if ($exists->fetch()) {
                $skipped++;
                continue;
            }
            db()->prepare(
                'INSERT INTO saving_transactions (member_id, saving_type_id, transaction_date, transaction_type, amount, reference_no, notes, created_by)
                 VALUES (?, ?, ?, "SETOR", ?, ?, ?, ?)'
            )->execute([
                (int) $member['id'],
                (int) $savingType['id'],
                $transactionDate,
                (float) $savingType['default_amount'],
                $referenceNo,
                trim((string) ($data['notes'] ?? "Generate simpanan wajib {$period}")),
                (int) $user['id'],
            ]);
            $generated++;
        }

        recordAudit('savings', 'generate_mandatory', 'saving_period', 0, (int) $user['id'], ['period_month' => $period, 'generated' => $generated, 'skipped' => $skipped]);
        jsonResponse(['message' => 'Generate simpanan wajib selesai.', 'generated_rows' => $generated, 'skipped_rows' => $skipped], 201);
    }

    if ($path === '/api/savings/transactions' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        requireFields($data, ['member_id', 'saving_type_id', 'transaction_date', 'transaction_type', 'amount']);
        $type = (string) $data['transaction_type'];
        if (!in_array($type, ['SETOR', 'TARIK', 'KOREKSI'], true)) {
            jsonResponse(['message' => 'Jenis transaksi simpanan tidak valid.'], 422);
        }
        $amount = abs((float) $data['amount']);
        if ($amount <= 0) {
            jsonResponse(['message' => 'Nominal simpanan wajib lebih dari nol.'], 422);
        }
        $memberId = (int) $data['member_id'];
        $savingTypeId = (int) $data['saving_type_id'];
        $transactionDate = normalizeDate($data['transaction_date']) ?? date('Y-m-d');
        assertSavingPeriodOpen($transactionDate);
        if ($type === 'TARIK' && $amount > memberSavingTypeBalance($memberId, $savingTypeId)) {
            jsonResponse(['message' => 'Saldo simpanan tidak mencukupi untuk transaksi tarik.'], 422);
        }
        db()->prepare(
            'INSERT INTO saving_transactions (member_id, saving_type_id, transaction_date, transaction_type, amount, reference_no, notes, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $memberId,
            $savingTypeId,
            $transactionDate,
            $type,
            $amount,
            trim((string) ($data['reference_no'] ?? '')),
            trim((string) ($data['notes'] ?? 'Input simpanan admin')),
            (int) $user['id'],
        ]);
        recordAudit('savings', 'create_transaction', 'saving_transaction', (int) db()->lastInsertId(), (int) $user['id'], $data);
        jsonResponse(['message' => 'Transaksi simpanan berhasil disimpan.'], 201);
    }

    if (preg_match('#^/api/savings/transactions/(\d+)/reverse$#', $path, $matches) && $method === 'PUT') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        $transactionId = (int) $matches[1];
        $notes = trim((string) ($data['notes'] ?? 'Transaksi simpanan dibatalkan admin'));

        db()->beginTransaction();
        $stmt = db()->prepare('SELECT * FROM saving_transactions WHERE id = ? FOR UPDATE');
        $stmt->execute([$transactionId]);
        $transaction = $stmt->fetch();
        if (!$transaction) {
            jsonResponse(['message' => 'Transaksi simpanan tidak ditemukan.'], 404);
        }
        if ($transaction['reversed_at'] !== null) {
            jsonResponse(['message' => 'Transaksi simpanan ini sudah dibatalkan.'], 422);
        }
        assertSavingPeriodOpen((string) $transaction['transaction_date']);
        if (in_array((string) $transaction['transaction_type'], ['SETOR', 'KOREKSI'], true)) {
            $balanceAfterReverse = memberSavingTypeBalance((int) $transaction['member_id'], (int) $transaction['saving_type_id']) - (float) $transaction['amount'];
            if ($balanceAfterReverse < 0) {
                db()->rollBack();
                jsonResponse(['message' => 'Reversal akan membuat saldo simpanan negatif.'], 422);
            }
        }
        db()->prepare('UPDATE saving_transactions SET reversed_at = NOW(), reversed_by = ?, reversal_notes = ? WHERE id = ?')
            ->execute([(int) $user['id'], $notes, $transactionId]);
        recordAudit('savings', 'reverse_transaction', 'saving_transaction', $transactionId, (int) $user['id'], ['amount' => (float) $transaction['amount'], 'notes' => $notes]);
        db()->commit();

        jsonResponse(['message' => 'Transaksi simpanan berhasil dibatalkan.']);
    }

    if ($path === '/api/savings/import' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        $rows = $data['rows'] ?? [];
        if (!is_array($rows)) {
            jsonResponse(['message' => 'Rows import simpanan tidak valid.'], 422);
        }

        $batchStmt = db()->prepare('INSERT INTO import_batches (import_type, total_rows, notes) VALUES ("savings", ?, ?)');
        $batchStmt->execute([count($rows), trim((string) ($data['notes'] ?? 'Import transaksi simpanan'))]);
        $batchId = (int) db()->lastInsertId();
        $success = 0;
        $failed = 0;

        foreach ($rows as $index => $row) {
            try {
                $memberNo = trim((string) ($row['member_no'] ?? ''));
                $employeeNo = trim((string) ($row['employee_no'] ?? ''));
                $email = trim((string) ($row['email'] ?? ''));
                $savingCode = strtoupper(trim((string) ($row['saving_code'] ?? $row['saving_type_code'] ?? '')));
                $transactionType = strtoupper(trim((string) ($row['transaction_type'] ?? 'SETOR')));
                $amount = abs((float) ($row['amount'] ?? 0));
                $transactionDate = normalizeDate($row['transaction_date'] ?? date('Y-m-d')) ?? date('Y-m-d');

                if ($savingCode === '' || $amount <= 0 || !in_array($transactionType, ['SETOR', 'TARIK', 'KOREKSI'], true)) {
                    throw new RuntimeException('saving_code, transaction_type, dan amount wajib valid.');
                }
                if (isSavingPeriodLocked($transactionDate)) {
                    throw new RuntimeException('Periode simpanan ' . savingPeriodMonth($transactionDate) . ' sudah dikunci.');
                }

                $memberStmt = db()->prepare(
                    'SELECT id FROM members
                     WHERE (? <> "" AND member_no = ?)
                        OR (? <> "" AND employee_no = ?)
                        OR (? <> "" AND email = ?)
                     LIMIT 1'
                );
                $memberStmt->execute([$memberNo, $memberNo, $employeeNo, $employeeNo, $email, $email]);
                $member = $memberStmt->fetch();
                if (!$member) {
                    throw new RuntimeException('Anggota tidak ditemukan.');
                }

                $typeStmt = db()->prepare('SELECT id FROM saving_types WHERE code = ? AND status = "ACTIVE" LIMIT 1');
                $typeStmt->execute([$savingCode]);
                $savingType = $typeStmt->fetch();
                if (!$savingType) {
                    throw new RuntimeException('Jenis simpanan tidak ditemukan atau tidak aktif.');
                }

                if ($transactionType === 'TARIK' && $amount > memberSavingTypeBalance((int) $member['id'], (int) $savingType['id'])) {
                    throw new RuntimeException('Saldo simpanan tidak mencukupi untuk transaksi tarik.');
                }

                db()->prepare(
                    'INSERT INTO saving_transactions (member_id, saving_type_id, transaction_date, transaction_type, amount, reference_no, notes, created_by)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
                )->execute([
                    (int) $member['id'],
                    (int) $savingType['id'],
                    $transactionDate,
                    $transactionType,
                    $amount,
                    trim((string) ($row['reference_no'] ?? '')),
                    trim((string) ($row['notes'] ?? 'Import simpanan')),
                    (int) $user['id'],
                ]);
                $success++;
            } catch (Throwable $error) {
                $failed++;
                db()->prepare('INSERT INTO import_errors (import_batch_id, row_number, message, raw_payload) VALUES (?, ?, ?, ?)')
                    ->execute([$batchId, $index + 2, $error->getMessage(), json_encode($row, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)]);
            }
        }

        db()->prepare('UPDATE import_batches SET success_rows = ?, failed_rows = ? WHERE id = ?')->execute([$success, $failed, $batchId]);
        recordAudit('savings', 'import_transactions', 'import_batch', $batchId, (int) $user['id'], ['success' => $success, 'failed' => $failed]);
        jsonResponse(['message' => 'Import simpanan selesai.', 'batch_id' => $batchId, 'success_rows' => $success, 'failed_rows' => $failed], 201);
    }

    if ($path === '/api/savings/reports' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        $summary = savingSummaryForUser(['role' => 'admin', 'email' => '']);
        $member = trim((string) ($_GET['member'] ?? ''));
        $type = trim((string) ($_GET['type'] ?? ''));
        if ($member !== '') {
            $summary['balances'] = array_values(array_filter($summary['balances'], static fn ($row) => stripos((string) $row['member_name'], $member) !== false));
        }
        if ($type !== '') {
            $summary['balances'] = array_values(array_filter($summary['balances'], static fn ($row) => stripos((string) $row['saving_type'], $type) !== false));
        }
        if (($_GET['format'] ?? '') === 'csv') {
            $rows = array_map(static fn ($row) => [$row['member_name'], $row['saving_type'], $row['balance']], $summary['balances']);
            csvResponse('laporan-saldo-simpanan.csv', ['Anggota', 'Jenis Simpanan', 'Saldo'], $rows);
        }
        jsonResponse(['data' => $summary]);
    }

    if ($path === '/api/savings/transactions/export' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $where = ['st.reversed_at IS NULL'];
        $params = [];
        if (($from = normalizeDate($_GET['from'] ?? '')) !== null) {
            $where[] = 'st.transaction_date >= ?';
            $params[] = $from;
        }
        if (($to = normalizeDate($_GET['to'] ?? '')) !== null) {
            $where[] = 'st.transaction_date <= ?';
            $params[] = $to;
        }
        if (trim((string) ($_GET['type'] ?? '')) !== '') {
            $where[] = 'ty.code = ?';
            $params[] = strtoupper(trim((string) $_GET['type']));
        }
        if (trim((string) ($_GET['member'] ?? '')) !== '') {
            $where[] = '(m.member_no LIKE ? OR m.name LIKE ? OR m.email LIKE ?)';
            $keyword = '%' . trim((string) $_GET['member']) . '%';
            array_push($params, $keyword, $keyword, $keyword);
        }
        $stmt = db()->prepare(
            'SELECT st.transaction_date, m.member_no, m.name AS member_name, ty.code AS saving_code, ty.name AS saving_type,
                    st.transaction_type, st.amount, st.reference_no, st.notes
             FROM saving_transactions st
             JOIN members m ON m.id = st.member_id
             JOIN saving_types ty ON ty.id = st.saving_type_id
             WHERE ' . implode(' AND ', $where) . '
             ORDER BY st.transaction_date DESC, st.id DESC'
        );
        $stmt->execute($params);
        $rows = array_map(static fn ($row) => [$row['transaction_date'], $row['member_no'], $row['member_name'], $row['saving_code'], $row['saving_type'], $row['transaction_type'], $row['amount'], $row['reference_no'], $row['notes']], $stmt->fetchAll());
        csvResponse('mutasi-simpanan.csv', ['Tanggal', 'No Anggota', 'Anggota', 'Kode Simpanan', 'Jenis Simpanan', 'Tipe', 'Nominal', 'Referensi', 'Catatan'], $rows);
    }

    if ($path === '/api/saving-types' && $method === 'GET') {
        requireAuth();
        ensureSavingsLoanSchema();
        jsonResponse(['data' => db()->query('SELECT id, name, code, default_amount, status, updated_at FROM saving_types ORDER BY id')->fetchAll()]);
    }

    if ($path === '/api/loan-settings' && $method === 'GET') {
        requireAuth();
        jsonResponse(['data' => loanSettingPayload()]);
    }

    if ($path === '/api/loan-settings' && $method === 'PUT') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        $mode = (string) ($data['approval_mode'] ?? 'DOCUMENT');
        if (!in_array($mode, ['DOCUMENT', 'MULTI'], true)) {
            jsonResponse(['message' => 'Mode approval tidak valid.'], 422);
        }
        $dueDay = max(1, min(31, (int) ($data['default_due_day'] ?? 25)));
        $setting = loanSettingPayload();
        db()->prepare('UPDATE loan_settings SET approval_mode = ?, payroll_max_ratio = ?, default_due_day = ?, notes = ?, updated_at = NOW() WHERE id = ?')
            ->execute([$mode, max(0, (float) ($data['payroll_max_ratio'] ?? 35)), $dueDay, trim((string) ($data['notes'] ?? '')), (int) $setting['id']]);
        recordAudit('loans', 'update_settings', 'loan_settings', (int) $setting['id'], (int) $user['id'], $data);
        jsonResponse(['message' => 'Setting approval pinjaman berhasil disimpan.', 'data' => loanSettingPayload()]);
    }

    if ($path === '/api/loan-types' && $method === 'GET') {
        requireAuth();
        ensureSavingsLoanSchema();
        jsonResponse(['data' => db()->query(loanTypeSelectSql() . ' ORDER BY status, name')->fetchAll()]);
    }

    if ($path === '/api/loan-types' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        requireFields($data, ['name', 'code']);
        $limitRule = (string) ($data['limit_rule'] ?? 'FIXED');
        if (!in_array($limitRule, ['FIXED', 'SAVING_BALANCE', 'SALARY_MULTIPLE', 'SAVING_OR_SALARY_MULTIPLE'], true)) {
            jsonResponse(['message' => 'Aturan limit pinjaman tidak valid.'], 422);
        }
        db()->prepare(
            'INSERT INTO loan_types
             (name, code, max_amount, default_tenor_months, max_tenor_months, margin_percent, limit_rule, salary_multiplier, next_month_deduction, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            trim((string) $data['name']),
            strtoupper(trim((string) $data['code'])),
            max(0, (float) ($data['max_amount'] ?? 0)),
            max(1, (int) ($data['default_tenor_months'] ?? 12)),
            max(1, (int) ($data['max_tenor_months'] ?? $data['default_tenor_months'] ?? 24)),
            max(0, (float) ($data['margin_percent'] ?? 0)),
            $limitRule,
            max(0, (float) ($data['salary_multiplier'] ?? 0)),
            !empty($data['next_month_deduction']) ? 1 : 0,
            in_array(($data['status'] ?? 'ACTIVE'), ['ACTIVE', 'INACTIVE'], true) ? $data['status'] : 'ACTIVE',
        ]);
        recordAudit('loans', 'create_type', 'loan_type', (int) db()->lastInsertId(), (int) $user['id'], $data);
        jsonResponse(['message' => 'Jenis pinjaman berhasil dibuat.'], 201);
    }

    if (preg_match('#^/api/loan-types/(\d+)$#', $path, $matches) && $method === 'PUT') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        requireFields($data, ['name', 'code']);
        $limitRule = (string) ($data['limit_rule'] ?? 'FIXED');
        if (!in_array($limitRule, ['FIXED', 'SAVING_BALANCE', 'SALARY_MULTIPLE', 'SAVING_OR_SALARY_MULTIPLE'], true)) {
            jsonResponse(['message' => 'Aturan limit pinjaman tidak valid.'], 422);
        }
        $typeId = (int) $matches[1];
        db()->prepare(
            'UPDATE loan_types
             SET name = ?, code = ?, max_amount = ?, default_tenor_months = ?, max_tenor_months = ?, margin_percent = ?,
                 limit_rule = ?, salary_multiplier = ?, next_month_deduction = ?, status = ?, updated_at = NOW()
             WHERE id = ?'
        )->execute([
            trim((string) $data['name']),
            strtoupper(trim((string) $data['code'])),
            max(0, (float) ($data['max_amount'] ?? 0)),
            max(1, (int) ($data['default_tenor_months'] ?? 12)),
            max(1, (int) ($data['max_tenor_months'] ?? $data['default_tenor_months'] ?? 24)),
            max(0, (float) ($data['margin_percent'] ?? 0)),
            $limitRule,
            max(0, (float) ($data['salary_multiplier'] ?? 0)),
            !empty($data['next_month_deduction']) ? 1 : 0,
            in_array(($data['status'] ?? 'ACTIVE'), ['ACTIVE', 'INACTIVE'], true) ? $data['status'] : 'ACTIVE',
            $typeId,
        ]);
        recordAudit('loans', 'update_type', 'loan_type', $typeId, (int) $user['id'], $data);
        jsonResponse(['message' => 'Jenis pinjaman berhasil diperbarui.']);
    }

    if (preg_match('#^/api/loan-types/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $typeId = (int) $matches[1];
        db()->prepare('UPDATE loan_types SET status = "INACTIVE", updated_at = NOW() WHERE id = ?')->execute([$typeId]);
        recordAudit('loans', 'deactivate_type', 'loan_type', $typeId, (int) $user['id']);
        jsonResponse(['message' => 'Jenis pinjaman dinonaktifkan.']);
    }

    if ($path === '/api/loan-applications' && $method === 'GET') {
        $user = requireAuth();
        jsonResponse(['data' => loanApplicationRowsForUser($user, isset($_GET['member_id']) ? (int) $_GET['member_id'] : null)]);
    }

    if ($path === '/api/member-previews' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureMemberSchema();
        $data = input();
        requireFields($data, ['member_id', 'module']);
        $memberId = (int) $data['member_id'];
        $module = trim((string) $data['module']);
        if (!in_array($module, ['savings', 'loans'], true)) {
            jsonResponse(['message' => 'Modul preview tidak valid.'], 422);
        }
        $stmt = db()->prepare('SELECT id, member_no, employee_no, name, email FROM members WHERE id = ? LIMIT 1');
        $stmt->execute([$memberId]);
        $member = $stmt->fetch();
        if (!$member) {
            jsonResponse(['message' => 'Anggota preview tidak ditemukan.'], 404);
        }
        $member['id'] = (int) $member['id'];
        recordAudit('member_preview', 'view_as_member', 'member', $memberId, (int) $user['id'], ['module' => $module, 'member_name' => $member['name']]);
        jsonResponse(['data' => $member]);
    }

    if ($path === '/api/loan-applications' && $method === 'POST') {
        $user = requireAuth();
        ensureSavingsLoanSchema();
        $data = input();
        requireFields($data, ['loan_type_id', 'amount', 'tenor_months', 'purpose']);
        $member = findMemberForUser($user);
        if (!$member) {
            jsonResponse(['message' => 'Data anggota untuk user ini belum ditemukan.'], 422);
        }
        if ((string) ($member['member_status'] ?? 'aktif') !== 'aktif' || (string) ($member['employee_status'] ?? 'aktif') !== 'aktif') {
            jsonResponse(['message' => 'Anggota tidak memenuhi status aktif untuk pengajuan pinjaman.'], 422);
        }
        $typeStmt = db()->prepare(loanTypeSelectSql() . ' WHERE id = ? AND status = "ACTIVE" LIMIT 1');
        $typeStmt->execute([(int) $data['loan_type_id']]);
        $loanType = $typeStmt->fetch();
        if (!$loanType) {
            jsonResponse(['message' => 'Jenis pinjaman tidak ditemukan atau tidak aktif.'], 422);
        }
        $amount = max(0, (float) $data['amount']);
        $tenor = max(1, (int) $data['tenor_months']);
        if ($tenor > (int) $loanType['max_tenor_months']) {
            jsonResponse(['message' => "Tenor pinjaman maksimal {$loanType['max_tenor_months']} bulan untuk {$loanType['name']}."], 422);
        }
        $margin = max(0, (float) ($data['margin_percent'] ?? $loanType['margin_percent']));
        $installment = ($amount * (1 + ($margin / 100))) / $tenor;
        $takeHomePay = max(0, (float) ($data['take_home_pay'] ?? 0));
        $inputExistingDeduction = max(0, (float) ($data['existing_deduction'] ?? 0));
        $activeObligationStmt = db()->prepare('SELECT COALESCE(SUM(monthly_installment), 0) AS total FROM loans WHERE member_id = ? AND status IN ("Berjalan", "Macet")');
        $activeObligationStmt->execute([(int) $member['id']]);
        $pendingObligationStmt = db()->prepare('SELECT COALESCE(SUM(monthly_installment), 0) AS total FROM loan_applications WHERE member_id = ? AND status NOT IN ("Ditolak", "Dicairkan", "Batal")');
        $pendingObligationStmt->execute([(int) $member['id']]);
        $systemExistingDeduction = (float) ($activeObligationStmt->fetch()['total'] ?? 0) + (float) ($pendingObligationStmt->fetch()['total'] ?? 0);
        $existingDeduction = max($inputExistingDeduction, $systemExistingDeduction);
        $savingBalance = memberSavingBalance((int) $member['id']);
        $effectiveLimit = loanTypeLimit($loanType, $takeHomePay, $savingBalance);
        if ($amount <= 0 || ($effectiveLimit > 0 && $amount > $effectiveLimit)) {
            jsonResponse(['message' => 'Nominal pinjaman tidak valid atau melebihi limit ' . number_format($effectiveLimit, 0, ',', '.') . '.'], 422);
        }
        $capacity = max(0, $takeHomePay - $existingDeduction);
        $ratio = $takeHomePay > 0 ? (($existingDeduction + $installment) / $takeHomePay) * 100 : 0;
        $setting = loanSettingPayload();
        if ($takeHomePay > 0 && $ratio > (float) ($setting['payroll_max_ratio'] ?? 35)) {
            jsonResponse(['message' => 'Rasio potong gaji melebihi batas kebijakan ' . (float) $setting['payroll_max_ratio'] . '%.'], 422);
        }
        $mode = (string) $setting['approval_mode'];
        $stage = $mode === 'MULTI' ? 'atasan' : 'final_pengurus';
        $status = loanStatusForStage($stage);
        $firstDeductionDate = (int) $loanType['next_month_deduction'] === 1 ? nextMonthDeductionDate(date('Y-m-d')) : null;
        $topupLoanId = !empty($data['topup_loan_id']) ? (int) $data['topup_loan_id'] : null;
        if ($topupLoanId !== null) {
            $topupStmt = db()->prepare('SELECT id FROM loans WHERE id = ? AND member_id = ? AND status IN ("Berjalan", "Macet") LIMIT 1');
            $topupStmt->execute([$topupLoanId, (int) $member['id']]);
            if (!$topupStmt->fetch()) {
                jsonResponse(['message' => 'Pinjaman referensi top up tidak ditemukan atau bukan pinjaman aktif anggota ini.'], 422);
            }
        }

        db()->beginTransaction();
        $applicationNo = 'LOAN-' . date('Ymd-His') . '-' . random_int(100, 999);
        db()->prepare(
            'INSERT INTO loan_applications
             (application_no, member_id, member_name, member_email, loan_type_id, loan_type_name, requested_amount, requested_tenor_months, amount, tenor_months, margin_percent,
              monthly_installment, purpose, take_home_pay, existing_deduction, payroll_capacity, payroll_ratio, topup_loan_id, first_deduction_date, approval_mode, current_stage,
              status, document_received, notes, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $applicationNo, (int) $member['id'], $member['name'], $member['email'], (int) $loanType['id'], $loanType['name'],
            $amount, $tenor, $amount, $tenor, $margin, $installment, trim((string) $data['purpose']), $takeHomePay, $existingDeduction,
            $capacity, $ratio, $topupLoanId, $firstDeductionDate, $mode, $stage, $status, !empty($data['document_received']) ? 1 : 0, trim((string) ($data['notes'] ?? '')), (int) $user['id'],
        ]);
        $applicationId = (int) db()->lastInsertId();
        createLoanApprovalSteps($applicationId, $mode);
        createNotification(null, 'admin', 'Pengajuan pinjaman baru', "Pengajuan {$applicationNo} menunggu proses approval.", '/admin/pinjaman/approval');
        createNotification((int) $user['id'], 'member', 'Pengajuan pinjaman terkirim', "Pengajuan {$applicationNo} sudah masuk dengan status {$status}.", '/member/pinjaman');
        recordAudit('loans', 'create_application', 'loan_application', $applicationId, (int) $user['id'], ['application_no' => $applicationNo, 'amount' => $amount, 'tenor_months' => $tenor, 'existing_obligation' => $existingDeduction]);
        db()->commit();

        jsonResponse(['message' => 'Pengajuan pinjaman berhasil dibuat.', 'id' => $applicationId, 'application_no' => $applicationNo], 201);
    }

    if (preg_match('#^/api/loan-applications/(\d+)/approval$#', $path, $matches) && $method === 'PUT') {
        $user = requireRole(adminLikeRoles());
        ensureSavingsLoanSchema();
        $data = input();
        requireFields($data, ['action']);
        $action = (string) $data['action'];
        if (!in_array($action, ['approve', 'reject'], true)) {
            jsonResponse(['message' => 'Aksi approval tidak valid.'], 422);
        }
        $applicationId = (int) $matches[1];

        db()->beginTransaction();
        $stmt = db()->prepare('SELECT * FROM loan_applications WHERE id = ? FOR UPDATE');
        $stmt->execute([$applicationId]);
        $loan = $stmt->fetch();
        if (!$loan) {
            jsonResponse(['message' => 'Pengajuan pinjaman tidak ditemukan.'], 404);
        }
        if (in_array((string) $loan['status'], ['Disetujui', 'Ditolak', 'Dicairkan', 'Batal'], true)) {
            jsonResponse(['message' => 'Pengajuan sudah berstatus final.'], 422);
        }
        $stage = (string) $loan['current_stage'];
        if ($stage === 'done') {
            jsonResponse(['message' => 'Tidak ada tahap approval aktif.'], 422);
        }
        if (!in_array((string) $user['role'], approvalRolesForStage($stage), true)) {
            jsonResponse(['message' => 'Role akun ini tidak berwenang memproses tahap ' . loanStatusForStage($stage) . '.'], 403);
        }
        $notes = trim((string) ($data['notes'] ?? ''));

        $decisionChanged = false;
        $decisionPayload = [];
        if ($action === 'approve' && (isset($data['approved_amount']) || isset($data['approved_tenor_months']))) {
            if (!in_array((string) $user['role'], ['pengurus', 'admin', 'super_admin'], true) || !in_array($stage, ['pengurus', 'final_pengurus'], true)) {
                jsonResponse(['message' => 'Perubahan nominal dan tenor hanya dapat dilakukan pengurus pada tahap pengurus.'], 403);
            }
            $approvedAmount = isset($data['approved_amount']) ? (float) $data['approved_amount'] : (float) $loan['amount'];
            $approvedTenor = isset($data['approved_tenor_months']) ? (int) $data['approved_tenor_months'] : (int) $loan['tenor_months'];
            $requestedAmount = (float) ($loan['requested_amount'] ?: $loan['amount']);
            $typeStmt = db()->prepare('SELECT max_tenor_months FROM loan_types WHERE id = ? LIMIT 1');
            $typeStmt->execute([(int) $loan['loan_type_id']]);
            $loanType = $typeStmt->fetch();
            $maxTenor = max(1, (int) ($loanType['max_tenor_months'] ?? 24));
            if ($approvedAmount <= 0 || $approvedAmount > $requestedAmount) {
                jsonResponse(['message' => 'Nominal disetujui harus lebih dari nol dan tidak boleh melebihi nominal pengajuan.'], 422);
            }
            if ($approvedTenor <= 0 || $approvedTenor > $maxTenor) {
                jsonResponse(['message' => "Tenor disetujui maksimal {$maxTenor} bulan."], 422);
            }
            $approvedInstallment = ($approvedAmount * (1 + ((float) $loan['margin_percent'] / 100))) / $approvedTenor;
            $approvedRatio = (float) $loan['take_home_pay'] > 0
                ? (((float) $loan['existing_deduction'] + $approvedInstallment) / (float) $loan['take_home_pay']) * 100
                : 0;
            $setting = loanSettingPayload();
            if ((float) $loan['take_home_pay'] > 0 && $approvedRatio > (float) ($setting['payroll_max_ratio'] ?? 35)) {
                jsonResponse(['message' => 'Simulasi keputusan masih melebihi batas rasio potong gaji ' . (float) $setting['payroll_max_ratio'] . '%.'], 422);
            }
            $decisionChanged = $approvedAmount !== (float) $loan['amount'] || $approvedTenor !== (int) $loan['tenor_months'];
            $decisionPayload = [
                'requested_amount' => $requestedAmount,
                'requested_tenor_months' => (int) ($loan['requested_tenor_months'] ?: $loan['tenor_months']),
                'approved_amount' => $approvedAmount,
                'approved_tenor_months' => $approvedTenor,
                'approved_monthly_installment' => $approvedInstallment,
                'approved_payroll_ratio' => $approvedRatio,
            ];
            db()->prepare('UPDATE loan_applications SET amount = ?, tenor_months = ?, monthly_installment = ?, payroll_ratio = ?, updated_at = NOW() WHERE id = ?')
                ->execute([$approvedAmount, $approvedTenor, $approvedInstallment, $approvedRatio, $applicationId]);
        }
        db()->prepare('UPDATE loan_approval_steps SET status = ?, approver_user_id = ?, notes = ?, acted_at = NOW() WHERE loan_application_id = ? AND stage = ?')
            ->execute([$action === 'approve' ? 'APPROVED' : 'REJECTED', (int) $user['id'], $notes, $applicationId, $stage]);

        if ($action === 'reject') {
            db()->prepare('UPDATE loan_applications SET status = "Ditolak", current_stage = "done", decided_by = ?, decided_at = NOW(), updated_at = NOW() WHERE id = ?')
                ->execute([(int) $user['id'], $applicationId]);
            createNotification(findUserIdByEmail((string) $loan['member_email']), 'member', 'Pinjaman ditolak', "Pengajuan {$loan['application_no']} ditolak pada tahap {$stage}.", '/member/pinjaman');
            recordAudit('loans', 'reject_application', 'loan_application', $applicationId, (int) $user['id'], ['stage' => $stage, 'notes' => $notes]);
            db()->commit();
            jsonResponse(['message' => 'Pengajuan pinjaman ditolak.']);
        }

        $nextStage = nextLoanStage($stage);
        $nextStatus = loanStatusForStage($nextStage);
        db()->prepare('UPDATE loan_applications SET current_stage = ?, status = ?, document_received = ?, decided_by = ?, decided_at = IF(? = "done", NOW(), decided_at), updated_at = NOW() WHERE id = ?')
            ->execute([$nextStage, $nextStatus, !empty($data['document_received']) ? 1 : (int) $loan['document_received'], (int) $user['id'], $nextStage, $applicationId]);
        createNotification(findUserIdByEmail((string) $loan['member_email']), 'member', 'Status pinjaman diperbarui', "Pengajuan {$loan['application_no']} sekarang {$nextStatus}.", '/member/pinjaman');
        if ($nextStage !== 'done') {
            createNotification(null, 'admin', 'Approval pinjaman berlanjut', "Pengajuan {$loan['application_no']} masuk tahap {$nextStatus}.", '/admin/pinjaman/approval');
        }
        recordAudit('loans', 'approve_application_stage', 'loan_application', $applicationId, (int) $user['id'], array_merge(['stage' => $stage, 'next_stage' => $nextStage, 'next_status' => $nextStatus, 'notes' => $notes, 'decision_changed' => $decisionChanged], $decisionPayload));
        db()->commit();

        jsonResponse(['message' => $nextStage === 'done' ? 'Pengajuan pinjaman disetujui final.' : 'Approval pinjaman berhasil diproses.']);
    }

    if ($path === '/api/loans' && $method === 'GET') {
        $user = requireAuth();
        jsonResponse(['data' => loanRowsForUser($user, isset($_GET['member_id']) ? (int) $_GET['member_id'] : null)]);
    }

    if ($path === '/api/loan-schedules' && $method === 'GET') {
        $user = requireAuth();
        jsonResponse(['data' => loanScheduleRowsForUser($user, isset($_GET['member_id']) ? (int) $_GET['member_id'] : null)]);
    }

    if ($path === '/api/loan-payments' && $method === 'GET') {
        $user = requireAuth();
        jsonResponse(['data' => loanPaymentRowsForUser($user, isset($_GET['member_id']) ? (int) $_GET['member_id'] : null)]);
    }

    if (preg_match('#^/api/loan-applications/(\d+)/disburse$#', $path, $matches) && $method === 'POST') {
        $user = requireRole(['pengurus', 'admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        $applicationId = (int) $matches[1];
        $disbursementDate = normalizeDate($data['disbursement_date'] ?? date('Y-m-d')) ?? date('Y-m-d');
        $setting = loanSettingPayload();
        $dueDay = max(1, min(31, (int) ($data['due_day'] ?? $setting['default_due_day'] ?? 25)));
        $notes = trim((string) ($data['notes'] ?? 'Pencairan pinjaman'));

        db()->beginTransaction();
        $stmt = db()->prepare('SELECT * FROM loan_applications WHERE id = ? FOR UPDATE');
        $stmt->execute([$applicationId]);
        $application = $stmt->fetch();
        if (!$application) {
            jsonResponse(['message' => 'Pengajuan pinjaman tidak ditemukan.'], 404);
        }
        if ((string) $application['status'] !== 'Disetujui') {
            jsonResponse(['message' => 'Hanya pengajuan berstatus Disetujui yang bisa dicairkan.'], 422);
        }

        $exists = db()->prepare('SELECT id FROM loans WHERE loan_application_id = ? LIMIT 1');
        $exists->execute([$applicationId]);
        if ($exists->fetch()) {
            jsonResponse(['message' => 'Pengajuan ini sudah dicairkan.'], 422);
        }

        $principal = (float) $application['amount'];
        $marginAmount = round($principal * ((float) $application['margin_percent'] / 100), 2);
        $tenor = max(1, (int) $application['tenor_months']);
        $totalPayable = $principal + $marginAmount;
        $monthlyInstallment = round($totalPayable / $tenor, 2);
        $loanNo = 'LN-' . date('Ymd-His') . '-' . random_int(100, 999);

        db()->prepare(
            'INSERT INTO loans
             (loan_application_id, loan_no, member_id, member_name, member_email, loan_type_id, loan_type_name,
              principal_amount, margin_percent, margin_amount, total_payable, tenor_months, monthly_installment,
              disbursement_date, first_deduction_date, notes, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $applicationId,
            $loanNo,
            (int) $application['member_id'],
            $application['member_name'],
            $application['member_email'],
            (int) $application['loan_type_id'],
            $application['loan_type_name'],
            $principal,
            (float) $application['margin_percent'],
            $marginAmount,
            $totalPayable,
            $tenor,
            $monthlyInstallment,
            $disbursementDate,
            $application['first_deduction_date'] ?: null,
            $notes,
            (int) $user['id'],
        ]);
        $loanId = (int) db()->lastInsertId();
        createLoanSchedules($loanId, $principal, $marginAmount, $tenor, $disbursementDate, $dueDay);
        db()->prepare('UPDATE loan_applications SET status = "Dicairkan", updated_at = NOW() WHERE id = ?')->execute([$applicationId]);
        createNotification(findUserIdByEmail((string) $application['member_email']), 'member', 'Pinjaman dicairkan', "Pinjaman {$loanNo} sudah dicairkan dan jadwal angsuran dibuat.", '/member/pinjaman');
        recordAudit('loans', 'disburse', 'loan', $loanId, (int) $user['id'], ['loan_no' => $loanNo, 'application_id' => $applicationId, 'total_payable' => $totalPayable, 'due_day' => $dueDay]);
        db()->commit();

        jsonResponse(['message' => 'Pinjaman berhasil dicairkan dan jadwal angsuran dibuat.', 'id' => $loanId, 'loan_no' => $loanNo], 201);
    }

    if ($path === '/api/loan-payments' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        if (!empty($data['auto_allocate'])) {
            requireFields($data, ['loan_id', 'payment_date', 'amount']);
            $loanId = (int) $data['loan_id'];
            $amount = max(0, (float) $data['amount']);
            if ($amount <= 0) {
                jsonResponse(['message' => 'Nominal pembayaran wajib lebih dari nol.'], 422);
            }

            db()->beginTransaction();
            $loanStmt = db()->prepare('SELECT id, loan_no FROM loans WHERE id = ? FOR UPDATE');
            $loanStmt->execute([$loanId]);
            $loan = $loanStmt->fetch();
            if (!$loan) {
                jsonResponse(['message' => 'Pinjaman tidak ditemukan.'], 404);
            }
            $scheduleStmt = db()->prepare(
                'SELECT *
                 FROM loan_schedules
                 WHERE loan_id = ? AND paid_amount < installment_amount
                 ORDER BY due_date ASC, installment_no ASC
                 FOR UPDATE'
            );
            $scheduleStmt->execute([$loanId]);
            $schedules = $scheduleStmt->fetchAll();
            $remainingPayment = $amount;
            $paymentDate = normalizeDate($data['payment_date']) ?? date('Y-m-d');
            $created = 0;

            foreach ($schedules as $schedule) {
                if ($remainingPayment <= 0) {
                    break;
                }
                $scheduleRemaining = max(0, (float) $schedule['installment_amount'] - (float) $schedule['paid_amount']);
                if ($scheduleRemaining <= 0) {
                    continue;
                }
                $allocated = min($remainingPayment, $scheduleRemaining);
                db()->prepare(
                    'INSERT INTO loan_payments (loan_id, loan_schedule_id, payment_date, amount, reference_no, notes, created_by)
                     VALUES (?, ?, ?, ?, ?, ?, ?)'
                )->execute([
                    $loanId,
                    (int) $schedule['id'],
                    $paymentDate,
                    $allocated,
                    trim((string) ($data['reference_no'] ?? '')),
                    trim((string) ($data['notes'] ?? 'Pembayaran otomatis ke jadwal tertua')),
                    (int) $user['id'],
                ]);
                db()->prepare('UPDATE loan_schedules SET paid_amount = paid_amount + ?, paid_at = ?, updated_at = NOW() WHERE id = ?')
                    ->execute([$allocated, $paymentDate, (int) $schedule['id']]);
                $remainingPayment -= $allocated;
                $created++;
            }

            if ($created === 0 || $remainingPayment > 0.0001) {
                db()->rollBack();
                jsonResponse(['message' => 'Nominal pembayaran melebihi total sisa angsuran pinjaman.'], 422);
            }

            refreshLoanScheduleStatuses($loanId);
            recordAudit('loans', 'auto_allocate_payment', 'loan', $loanId, (int) $user['id'], ['amount' => $amount, 'payment_rows' => $created]);
            db()->commit();

            jsonResponse(['message' => 'Pembayaran otomatis berhasil dialokasikan ke jadwal tertua.', 'payment_rows' => $created], 201);
        }
        requireFields($data, ['loan_schedule_id', 'payment_date', 'amount']);
        $scheduleId = (int) $data['loan_schedule_id'];
        $amount = max(0, (float) $data['amount']);
        if ($amount <= 0) {
            jsonResponse(['message' => 'Nominal pembayaran wajib lebih dari nol.'], 422);
        }

        db()->beginTransaction();
        $stmt = db()->prepare('SELECT * FROM loan_schedules WHERE id = ? FOR UPDATE');
        $stmt->execute([$scheduleId]);
        $schedule = $stmt->fetch();
        if (!$schedule) {
            jsonResponse(['message' => 'Jadwal angsuran tidak ditemukan.'], 404);
        }
        $remaining = max(0, (float) $schedule['installment_amount'] - (float) $schedule['paid_amount']);
        if ($amount > $remaining) {
            jsonResponse(['message' => 'Nominal pembayaran melebihi sisa angsuran jadwal ini.'], 422);
        }

        db()->prepare(
            'INSERT INTO loan_payments (loan_id, loan_schedule_id, payment_date, amount, reference_no, notes, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            (int) $schedule['loan_id'],
            $scheduleId,
            normalizeDate($data['payment_date']) ?? date('Y-m-d'),
            $amount,
            trim((string) ($data['reference_no'] ?? '')),
            trim((string) ($data['notes'] ?? 'Pembayaran angsuran')),
            (int) $user['id'],
        ]);
        $paymentId = (int) db()->lastInsertId();
        db()->prepare('UPDATE loan_schedules SET paid_amount = paid_amount + ?, paid_at = ?, updated_at = NOW() WHERE id = ?')
            ->execute([$amount, normalizeDate($data['payment_date']) ?? date('Y-m-d'), $scheduleId]);
        refreshLoanScheduleStatuses((int) $schedule['loan_id']);
        recordAudit('loans', 'create_payment', 'loan_payment', $paymentId, (int) $user['id'], ['loan_schedule_id' => $scheduleId, 'amount' => $amount]);
        db()->commit();

        jsonResponse(['message' => 'Pembayaran angsuran berhasil disimpan.'], 201);
    }

    if (preg_match('#^/api/loan-payments/(\d+)/reverse$#', $path, $matches) && $method === 'PUT') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        $paymentId = (int) $matches[1];
        $notes = trim((string) ($data['notes'] ?? 'Pembayaran angsuran dibatalkan admin'));

        db()->beginTransaction();
        $stmt = db()->prepare('SELECT * FROM loan_payments WHERE id = ? FOR UPDATE');
        $stmt->execute([$paymentId]);
        $payment = $stmt->fetch();
        if (!$payment) {
            jsonResponse(['message' => 'Pembayaran angsuran tidak ditemukan.'], 404);
        }
        if ($payment['reversed_at'] !== null) {
            jsonResponse(['message' => 'Pembayaran ini sudah dibatalkan.'], 422);
        }
        $scheduleStmt = db()->prepare('SELECT * FROM loan_schedules WHERE id = ? FOR UPDATE');
        $scheduleStmt->execute([(int) $payment['loan_schedule_id']]);
        $schedule = $scheduleStmt->fetch();
        if (!$schedule) {
            jsonResponse(['message' => 'Jadwal angsuran tidak ditemukan.'], 404);
        }
        $newPaidAmount = max(0, (float) $schedule['paid_amount'] - (float) $payment['amount']);
        db()->prepare('UPDATE loan_schedules SET paid_amount = ?, paid_at = NULL, updated_at = NOW() WHERE id = ?')
            ->execute([$newPaidAmount, (int) $schedule['id']]);
        db()->prepare('UPDATE loan_payments SET reversed_at = NOW(), reversed_by = ?, reversal_notes = ? WHERE id = ?')
            ->execute([(int) $user['id'], $notes, $paymentId]);
        refreshLoanScheduleStatuses((int) $payment['loan_id']);
        recordAudit('loans', 'reverse_payment', 'loan_payment', $paymentId, (int) $user['id'], ['amount' => (float) $payment['amount'], 'notes' => $notes]);
        db()->commit();

        jsonResponse(['message' => 'Pembayaran angsuran berhasil dibatalkan.']);
    }

    if (preg_match('#^/api/loans/(\d+)/settle$#', $path, $matches) && $method === 'POST') {
        $user = requireRole(['pengurus', 'admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        $loanId = (int) $matches[1];
        $paymentDate = normalizeDate($data['payment_date'] ?? date('Y-m-d')) ?? date('Y-m-d');

        db()->beginTransaction();
        $loanStmt = db()->prepare('SELECT * FROM loans WHERE id = ? FOR UPDATE');
        $loanStmt->execute([$loanId]);
        $loan = $loanStmt->fetch();
        if (!$loan) {
            jsonResponse(['message' => 'Pinjaman tidak ditemukan.'], 404);
        }
        if (in_array((string) $loan['status'], ['Lunas', 'Dibatalkan'], true)) {
            jsonResponse(['message' => 'Pinjaman sudah berstatus final.'], 422);
        }
        $scheduleStmt = db()->prepare(
            'SELECT *
             FROM loan_schedules
             WHERE loan_id = ? AND paid_amount < installment_amount
             ORDER BY due_date ASC, installment_no ASC
             FOR UPDATE'
        );
        $scheduleStmt->execute([$loanId]);
        $schedules = $scheduleStmt->fetchAll();
        if (!$schedules) {
            refreshLoanScheduleStatuses($loanId);
            db()->commit();
            jsonResponse(['message' => 'Pinjaman sudah tidak memiliki sisa angsuran.']);
        }

        $totalSettlement = 0;
        $rows = 0;
        foreach ($schedules as $schedule) {
            $remaining = max(0, (float) $schedule['installment_amount'] - (float) $schedule['paid_amount']);
            if ($remaining <= 0) {
                continue;
            }
            db()->prepare(
                'INSERT INTO loan_payments (loan_id, loan_schedule_id, payment_date, amount, reference_no, notes, created_by)
                 VALUES (?, ?, ?, ?, ?, ?, ?)'
            )->execute([
                $loanId,
                (int) $schedule['id'],
                $paymentDate,
                $remaining,
                trim((string) ($data['reference_no'] ?? 'PELUNASAN-' . $loan['loan_no'])),
                trim((string) ($data['notes'] ?? 'Pelunasan dipercepat')),
                (int) $user['id'],
            ]);
            db()->prepare('UPDATE loan_schedules SET paid_amount = installment_amount, paid_at = ?, updated_at = NOW() WHERE id = ?')
                ->execute([$paymentDate, (int) $schedule['id']]);
            $totalSettlement += $remaining;
            $rows++;
        }

        refreshLoanScheduleStatuses($loanId);
        recordAudit('loans', 'early_settlement', 'loan', $loanId, (int) $user['id'], ['amount' => $totalSettlement, 'payment_rows' => $rows]);
        db()->commit();

        jsonResponse(['message' => 'Pelunasan pinjaman berhasil diproses.', 'amount' => $totalSettlement, 'payment_rows' => $rows], 201);
    }

    if ($path === '/api/loan-payments/import' && $method === 'POST') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $data = input();
        $rows = $data['rows'] ?? [];
        if (!is_array($rows)) {
            jsonResponse(['message' => 'Rows import angsuran tidak valid.'], 422);
        }

        $batchStmt = db()->prepare('INSERT INTO import_batches (import_type, total_rows, notes) VALUES ("loan_payments", ?, ?)');
        $batchStmt->execute([count($rows), trim((string) ($data['notes'] ?? 'Import pembayaran angsuran'))]);
        $batchId = (int) db()->lastInsertId();
        $success = 0;
        $failed = 0;

        foreach ($rows as $index => $row) {
            try {
                $loanNo = trim((string) ($row['loan_no'] ?? ''));
                $installmentNo = (int) ($row['installment_no'] ?? 0);
                $amount = max(0, (float) ($row['amount'] ?? 0));
                $paymentDate = normalizeDate($row['payment_date'] ?? date('Y-m-d')) ?? date('Y-m-d');
                if ($loanNo === '' || $installmentNo <= 0 || $amount <= 0) {
                    throw new RuntimeException('loan_no, installment_no, dan amount wajib diisi.');
                }
                $stmt = db()->prepare(
                    'SELECT ls.*
                     FROM loan_schedules ls
                     JOIN loans l ON l.id = ls.loan_id
                     WHERE l.loan_no = ? AND ls.installment_no = ?
                     LIMIT 1'
                );
                $stmt->execute([$loanNo, $installmentNo]);
                $schedule = $stmt->fetch();
                if (!$schedule) {
                    throw new RuntimeException('Jadwal angsuran tidak ditemukan.');
                }
                $remaining = max(0, (float) $schedule['installment_amount'] - (float) $schedule['paid_amount']);
                if ($amount > $remaining) {
                    throw new RuntimeException('Nominal melebihi sisa angsuran.');
                }
                db()->prepare(
                    'INSERT INTO loan_payments (loan_id, loan_schedule_id, payment_date, amount, reference_no, notes, created_by)
                     VALUES (?, ?, ?, ?, ?, ?, ?)'
                )->execute([
                    (int) $schedule['loan_id'],
                    (int) $schedule['id'],
                    $paymentDate,
                    $amount,
                    trim((string) ($row['reference_no'] ?? '')),
                    trim((string) ($row['notes'] ?? 'Import angsuran')),
                    (int) $user['id'],
                ]);
                db()->prepare('UPDATE loan_schedules SET paid_amount = paid_amount + ?, paid_at = ?, updated_at = NOW() WHERE id = ?')
                    ->execute([$amount, $paymentDate, (int) $schedule['id']]);
                refreshLoanScheduleStatuses((int) $schedule['loan_id']);
                $success++;
            } catch (Throwable $error) {
                $failed++;
                db()->prepare('INSERT INTO import_errors (import_batch_id, row_number, message, raw_payload) VALUES (?, ?, ?, ?)')
                    ->execute([$batchId, $index + 2, $error->getMessage(), json_encode($row, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)]);
            }
        }
        db()->prepare('UPDATE import_batches SET success_rows = ?, failed_rows = ? WHERE id = ?')->execute([$success, $failed, $batchId]);
        recordAudit('loans', 'import_payments', 'import_batch', $batchId, (int) $user['id'], ['success' => $success, 'failed' => $failed]);
        jsonResponse(['message' => 'Import pembayaran angsuran selesai.', 'batch_id' => $batchId, 'success_rows' => $success, 'failed_rows' => $failed], 201);
    }

    if ($path === '/api/loan-reports' && $method === 'GET') {
        $user = requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $loans = loanRowsForUser($user);
        $schedules = loanScheduleRowsForUser($user);
        $statusFilter = trim((string) ($_GET['status'] ?? ''));
        $typeFilter = trim((string) ($_GET['type'] ?? ''));
        $memberFilter = trim((string) ($_GET['member'] ?? ''));
        if ($statusFilter !== '') {
            $loans = array_values(array_filter($loans, static fn ($loan) => (string) $loan['status'] === $statusFilter));
        }
        if ($typeFilter !== '') {
            $loans = array_values(array_filter($loans, static fn ($loan) => stripos((string) $loan['loan_type_name'], $typeFilter) !== false));
        }
        if ($memberFilter !== '') {
            $loans = array_values(array_filter($loans, static fn ($loan) => stripos((string) $loan['member_name'], $memberFilter) !== false || stripos((string) $loan['member_email'], $memberFilter) !== false));
        }
        $loanIds = array_map(static fn ($loan) => (int) $loan['id'], $loans);
        $schedules = array_values(array_filter($schedules, static fn ($schedule) => in_array((int) $schedule['loan_id'], $loanIds, true)));
        $summary = [
            'active_loans' => count(array_filter($loans, static fn ($loan) => in_array($loan['status'], ['Berjalan', 'Macet'], true))),
            'principal_amount' => array_sum(array_map(static fn ($loan) => (float) $loan['principal_amount'], $loans)),
            'remaining_amount' => array_sum(array_map(static fn ($loan) => (float) $loan['remaining_amount'], $loans)),
            'overdue_amount' => array_sum(array_map(static fn ($loan) => (float) $loan['overdue_amount'], $loans)),
            'overdue_count' => count(array_filter($schedules, static fn ($schedule) => $schedule['status'] === 'Tunggakan')),
        ];

        if (($_GET['format'] ?? '') === 'csv') {
            $rows = array_map(static fn ($loan) => [
                $loan['loan_no'],
                $loan['member_name'],
                $loan['loan_type_name'],
                $loan['status'],
                $loan['principal_amount'],
                $loan['total_payable'],
                $loan['paid_amount'],
                $loan['remaining_amount'],
                $loan['overdue_amount'],
            ], $loans);
            csvResponse('laporan-pinjaman-fase-5.csv', ['No Pinjaman', 'Anggota', 'Jenis', 'Status', 'Pokok', 'Total Tagihan', 'Terbayar', 'Sisa', 'Tunggakan'], $rows);
        }

        jsonResponse(['data' => ['summary' => $summary, 'loans' => $loans, 'schedules' => $schedules]]);
    }

    if ($path === '/api/loan-deductions' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $from = normalizeDate($_GET['from'] ?? date('Y-m-01')) ?? date('Y-m-01');
        $to = normalizeDate($_GET['to'] ?? date('Y-m-t')) ?? date('Y-m-t');
        $stmt = db()->prepare(
            'SELECT l.loan_no, l.member_name, l.member_email, l.loan_type_name, l.principal_amount, l.monthly_installment,
                    l.first_deduction_date, l.status, ls.installment_no, ls.due_date, ls.installment_amount, ls.paid_amount,
                    (ls.installment_amount - ls.paid_amount) AS deduction_amount, ls.status AS schedule_status
             FROM loan_schedules ls
             JOIN loans l ON l.id = ls.loan_id
             WHERE ls.due_date BETWEEN ? AND ?
               AND ls.paid_amount < ls.installment_amount
               AND l.status IN ("Berjalan", "Macet")
             ORDER BY ls.due_date, l.member_name, ls.installment_no'
        );
        $stmt->execute([$from, $to]);
        $rows = $stmt->fetchAll();
        if (($_GET['format'] ?? '') === 'csv') {
            csvResponse(
                'daftar-potongan-gaji-pinjaman.csv',
                ['No Pinjaman', 'Anggota', 'Email', 'Jenis', 'Angsuran Ke', 'Jatuh Tempo', 'Nominal Potong', 'Status Jadwal', 'Status Pinjaman'],
                array_map(static fn ($row) => [$row['loan_no'], $row['member_name'], $row['member_email'], $row['loan_type_name'], $row['installment_no'], $row['due_date'], $row['deduction_amount'], $row['schedule_status'], $row['status']], $rows)
            );
        }
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/audit-logs' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureSavingsLoanSchema();
        $module = trim((string) ($_GET['module'] ?? ''));
        $params = [];
        $where = '';
        if ($module !== '') {
            $where = 'WHERE al.module = ?';
            $params[] = $module;
        }
        $stmt = db()->prepare(
            "SELECT al.id, al.module, al.action, al.entity_type, al.entity_id, al.user_id, u.name AS user_name, al.payload, al.created_at
             FROM audit_logs al
             LEFT JOIN users u ON u.id = al.user_id
             {$where}
             ORDER BY al.id DESC
             LIMIT 150"
        );
        $stmt->execute($params);
        $rows = array_map(static function ($row) {
            $row['id'] = (int) $row['id'];
            $row['entity_id'] = (int) $row['entity_id'];
            $row['user_id'] = $row['user_id'] !== null ? (int) $row['user_id'] : null;
            $decoded = json_decode((string) ($row['payload'] ?? ''), true);
            $row['payload'] = is_array($decoded) ? $decoded : null;
            return $row;
        }, $stmt->fetchAll());
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/page-sections' && $method === 'GET') {
        $rows = db()
            ->query('SELECT id, page, section, title, summary, image_url, status, updated_at FROM page_sections ORDER BY sort_order, id')
            ->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/page-sections' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        $data = input();
        requireFields($data, ['page', 'section', 'title', 'summary', 'status']);

        $stmt = db()->prepare(
            'INSERT INTO page_sections (page, section, title, summary, image_url, status, sort_order, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, NOW())'
        );
        $stmt->execute([
            $data['page'],
            $data['section'],
            $data['title'],
            $data['summary'],
            $data['image_url'] ?? '',
            $data['status'],
            (int) ($data['sort_order'] ?? 99),
        ]);

        jsonResponse(['message' => 'Konten berhasil ditambahkan.', 'id' => (int) db()->lastInsertId()], 201);
    }

    if (preg_match('#^/api/page-sections/(\d+)$#', $path, $matches) && $method === 'PUT') {
        requireRole(['admin', 'super_admin']);
        $data = input();
        requireFields($data, ['title', 'summary', 'status']);

        $stmt = db()->prepare(
            'UPDATE page_sections SET title = ?, summary = ?, image_url = ?, status = ?, updated_at = NOW() WHERE id = ?'
        );
        $stmt->execute([
            $data['title'],
            $data['summary'],
            $data['image_url'] ?? '',
            $data['status'],
            (int) $matches[1],
        ]);

        jsonResponse(['message' => 'Konten berhasil disimpan.']);
    }

    if (preg_match('#^/api/page-sections/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        requireRole(['admin', 'super_admin']);
        $stmt = db()->prepare('DELETE FROM page_sections WHERE id = ?');
        $stmt->execute([(int) $matches[1]]);
        jsonResponse(['message' => 'Konten berhasil dihapus.']);
    }

    if ($path === '/api/payment-settings' && $method === 'GET') {
        requireAuth();
        jsonResponse(['data' => paymentSettingPayload()]);
    }

    if ($path === '/api/payment-settings' && $method === 'PUT') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $data = input();
        requireFields($data, ['bank_name', 'account_no', 'account_name']);
        $setting = paymentSettingPayload();
        $stmt = db()->prepare(
            'UPDATE payment_settings
             SET transfer_enabled = ?, unique_code_enabled = ?, bank_name = ?, account_no = ?, account_name = ?, branch = ?, instructions = ?, updated_at = NOW()
             WHERE id = ?'
        );
        $stmt->execute([
            !empty($data['transfer_enabled']) ? 1 : 0,
            !empty($data['unique_code_enabled']) ? 1 : 0,
            trim((string) $data['bank_name']),
            trim((string) $data['account_no']),
            trim((string) $data['account_name']),
            trim((string) ($data['branch'] ?? '')),
            trim((string) ($data['instructions'] ?? '')),
            (int) $setting['id'],
        ]);
        jsonResponse(['message' => 'Setting transfer berhasil disimpan.', 'data' => paymentSettingPayload()]);
    }

    if ($path === '/api/charge-types' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $rows = db()
            ->query('SELECT id, name, default_amount, description, status, updated_at FROM charge_types ORDER BY status, name')
            ->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/charge-types' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $data = input();
        requireFields($data, ['name']);
        $stmt = db()->prepare('INSERT INTO charge_types (name, default_amount, description, status) VALUES (?, ?, ?, ?)');
        $stmt->execute([
            trim((string) $data['name']),
            (float) ($data['default_amount'] ?? 0),
            trim((string) ($data['description'] ?? '')),
            $data['status'] ?? 'ACTIVE',
        ]);
        jsonResponse(['message' => 'Master biaya berhasil ditambahkan.', 'id' => (int) db()->lastInsertId()], 201);
    }

    if (preg_match('#^/api/charge-types/(\d+)$#', $path, $matches) && $method === 'PUT') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $data = input();
        requireFields($data, ['name', 'status']);
        $stmt = db()->prepare('UPDATE charge_types SET name = ?, default_amount = ?, description = ?, status = ?, updated_at = NOW() WHERE id = ?');
        $stmt->execute([
            trim((string) $data['name']),
            (float) ($data['default_amount'] ?? 0),
            trim((string) ($data['description'] ?? '')),
            $data['status'],
            (int) $matches[1],
        ]);
        jsonResponse(['message' => 'Master biaya berhasil diperbarui.']);
    }

    if (preg_match('#^/api/charge-types/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $stmt = db()->prepare('UPDATE charge_types SET status = "INACTIVE", updated_at = NOW() WHERE id = ?');
        $stmt->execute([(int) $matches[1]]);
        jsonResponse(['message' => 'Master biaya dinonaktifkan.']);
    }

    if ($path === '/api/product-categories' && $method === 'GET') {
        ensureProductOrderSchema();
        $rows = db()
            ->query(
                'SELECT c.id, c.name, c.status, COUNT(p.id) AS product_count, c.updated_at
                 FROM product_categories c
                 LEFT JOIN products p ON p.category_id = c.id AND p.deleted_at IS NULL
                 GROUP BY c.id, c.name, c.status, c.updated_at
                 ORDER BY c.name'
            )
            ->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/product-categories' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $data = input();
        requireFields($data, ['name']);
        $id = ensureCategoryId(trim((string) $data['name']));
        $stmt = db()->prepare('UPDATE product_categories SET status = ?, updated_at = NOW() WHERE id = ?');
        $stmt->execute([$data['status'] ?? 'ACTIVE', $id]);
        jsonResponse(['message' => 'Kategori produk berhasil disimpan.', 'id' => $id], 201);
    }

    if (preg_match('#^/api/product-categories/(\d+)$#', $path, $matches) && $method === 'PUT') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $data = input();
        requireFields($data, ['name', 'status']);
        $stmt = db()->prepare('UPDATE product_categories SET name = ?, status = ?, updated_at = NOW() WHERE id = ?');
        $stmt->execute([trim((string) $data['name']), $data['status'], (int) $matches[1]]);
        jsonResponse(['message' => 'Kategori produk berhasil diperbarui.']);
    }

    if (preg_match('#^/api/product-categories/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $stmt = db()->prepare('UPDATE product_categories SET status = "INACTIVE", updated_at = NOW() WHERE id = ?');
        $stmt->execute([(int) $matches[1]]);
        jsonResponse(['message' => 'Kategori produk dinonaktifkan.']);
    }

    if ($path === '/api/products' && $method === 'GET') {
        ensureProductOrderSchema();
        $onlyPublished = ($_GET['published'] ?? '') === '1';
        $where = 'WHERE p.deleted_at IS NULL';
        if ($onlyPublished) {
            $where .= ' AND p.status = "Tayang" AND p.is_active = 1 AND c.status = "ACTIVE"';
        }
        $rows = db()
            ->query(
                'SELECT p.id, p.category_id, p.sku, p.name, c.name AS category, p.price, p.stock, p.minimum_stock, p.unit, p.status, p.is_active, p.image_url AS image, p.description, p.updated_at
                 FROM products p
                 JOIN product_categories c ON c.id = p.category_id
                 ' . $where . '
                 ORDER BY p.id DESC'
            )
            ->fetchAll();
        jsonResponse(['data' => $rows]);
    }

    if ($path === '/api/products' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $data = input();
        requireFields($data, ['name', 'price', 'stock', 'unit', 'status', 'description']);

        db()->beginTransaction();

        $categoryId = (int) ($data['category_id'] ?? 0);
        if ($categoryId <= 0) {
            $categoryId = ensureCategoryId(trim((string) ($data['category'] ?? 'Umum')));
        }

        $stmt = db()->prepare(
            'INSERT INTO products (category_id, sku, name, description, price, stock, minimum_stock, unit, status, is_active, image_url)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $categoryId,
            trim((string) ($data['sku'] ?? '')),
            $data['name'],
            $data['description'],
            (float) $data['price'],
            (int) $data['stock'],
            (int) ($data['minimum_stock'] ?? 5),
            $data['unit'],
            $data['status'],
            (int) ($data['is_active'] ?? 1),
            $data['image'] ?? '/images/pasar-murah-ckb.jpg',
        ]);

        $productId = (int) db()->lastInsertId();
        recordStockMutation($productId, 'INITIAL', (int) $data['stock'], 0, (int) $data['stock'], 'product', $productId, 'Stok awal dari admin produk');

        db()->commit();

        jsonResponse(['message' => 'Produk berhasil ditambahkan.', 'id' => $productId], 201);
    }

    if (preg_match('#^/api/products/(\d+)$#', $path, $matches) && $method === 'PUT') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $data = input();
        requireFields($data, ['name', 'price', 'stock', 'unit', 'status', 'description']);

        db()->beginTransaction();

        $productId = (int) $matches[1];
        $currentStmt = db()->prepare('SELECT stock FROM products WHERE id = ? AND deleted_at IS NULL LIMIT 1');
        $currentStmt->execute([$productId]);
        $currentProduct = $currentStmt->fetch();
        if (!$currentProduct) {
            jsonResponse(['message' => 'Produk tidak ditemukan.'], 404);
        }
        $categoryId = (int) ($data['category_id'] ?? 0);
        if ($categoryId <= 0) {
            $categoryId = ensureCategoryId(trim((string) ($data['category'] ?? 'Umum')));
        }
        $oldStock = (int) $currentProduct['stock'];
        $newStock = (int) $data['stock'];

        $stmt = db()->prepare(
            'UPDATE products
             SET category_id = ?, sku = ?, name = ?, description = ?, price = ?, stock = ?, minimum_stock = ?, unit = ?, status = ?, is_active = ?, image_url = ?, updated_at = NOW()
             WHERE id = ?'
        );
        $stmt->execute([
            $categoryId,
            trim((string) ($data['sku'] ?? '')),
            $data['name'],
            $data['description'],
            (float) $data['price'],
            $newStock,
            (int) ($data['minimum_stock'] ?? 5),
            $data['unit'],
            $data['status'],
            (int) ($data['is_active'] ?? 1),
            $data['image'] ?? '/images/pasar-murah-ckb.jpg',
            $productId,
        ]);

        $delta = $newStock - $oldStock;
        if ($delta !== 0) {
            recordStockMutation($productId, 'ADJUSTMENT', $delta, $oldStock, $newStock, 'product', $productId, 'Adjustment stok dari edit produk');
        }

        db()->commit();

        jsonResponse(['message' => 'Produk berhasil diperbarui.']);
    }

    if (preg_match('#^/api/products/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $stmt = db()->prepare('UPDATE products SET is_active = 0, deleted_at = NOW(), updated_at = NOW() WHERE id = ?');
        $stmt->execute([(int) $matches[1]]);
        jsonResponse(['message' => 'Produk berhasil dinonaktifkan.']);
    }

    if ($path === '/api/stock-mutations' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $productId = (int) ($_GET['product_id'] ?? 0);
        $where = $productId > 0 ? 'WHERE sm.product_id = ?' : '';
        $stmt = db()->prepare(
            'SELECT sm.id, sm.product_id, p.name AS product_name, sm.mutation_type, sm.quantity, sm.stock_before, sm.stock_after,
                    sm.reference_type, sm.reference_id, sm.notes, sm.created_at
             FROM stock_mutations sm
             JOIN products p ON p.id = sm.product_id
             ' . $where . '
             ORDER BY sm.id DESC
             LIMIT 200'
        );
        $stmt->execute($productId > 0 ? [$productId] : []);
        jsonResponse(['data' => $stmt->fetchAll()]);
    }

    if ($path === '/api/stock-mutations' && $method === 'POST') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $data = input();
        requireFields($data, ['product_id', 'mutation_type', 'quantity']);
        $productId = (int) $data['product_id'];
        $type = (string) $data['mutation_type'];
        $quantity = abs((int) $data['quantity']);
        if (!in_array($type, ['IN', 'OUT', 'ADJUSTMENT'], true) || $quantity <= 0) {
            jsonResponse(['message' => 'Jenis mutasi atau jumlah stok tidak valid.'], 422);
        }

        db()->beginTransaction();
        $stmt = db()->prepare('SELECT stock FROM products WHERE id = ? AND deleted_at IS NULL FOR UPDATE');
        $stmt->execute([$productId]);
        $product = $stmt->fetch();
        if (!$product) {
            jsonResponse(['message' => 'Produk tidak ditemukan.'], 404);
        }
        $before = (int) $product['stock'];
        $delta = $type === 'OUT' ? -$quantity : $quantity;
        $after = $before + $delta;
        if ($after < 0) {
            jsonResponse(['message' => 'Stok tidak boleh minus.'], 422);
        }
        db()->prepare('UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?')->execute([$after, $productId]);
        recordStockMutation($productId, $type, $delta, $before, $after, 'manual', null, trim((string) ($data['notes'] ?? 'Mutasi stok manual')));
        db()->commit();
        jsonResponse(['message' => 'Mutasi stok berhasil disimpan.']);
    }

    if ($path === '/api/orders' && $method === 'GET') {
        $user = requireAuth();
        jsonResponse(['data' => orderRowsForUser($user)]);
    }

    if ($path === '/api/orders' && $method === 'POST') {
        $user = requireAuth();
        ensureProductOrderSchema();
        $data = input();
        $items = $data['items'] ?? [];
        if (!is_array($items) || count($items) === 0) {
            jsonResponse(['message' => 'Minimal satu produk harus dipilih.'], 422);
        }

        $member = findMemberForUser($user);
        $paymentSetting = paymentSettingPayload();
        $paymentMethod = trim((string) ($data['payment_method'] ?? 'Bayar di Koperasi'));
        if ($paymentMethod === 'Transfer' && (int) $paymentSetting['transfer_enabled'] !== 1) {
            jsonResponse(['message' => 'Pembayaran transfer sedang dinonaktifkan. Pilih metode pembayaran lain.'], 422);
        }
        db()->beginTransaction();

        $orderNo = 'ORD-' . date('Ymd-His') . '-' . random_int(100, 999);
        $financing = is_array($data['financing'] ?? null) ? $data['financing'] : [];
        $financingRequested = !empty($financing['requested']);
        $downPayment = max(0, (float) ($financing['down_payment'] ?? 0));
        $tenorMonths = $financingRequested ? max(1, (int) ($financing['tenor_months'] ?? 12)) : 0;
        $marginPercent = $financingRequested ? max(0, (float) ($financing['margin_percent'] ?? 0)) : 0;

        $insertOrder = db()->prepare(
            'INSERT INTO orders (order_no, member_id, member_name, member_email, status, total_amount, fulfillment_method, payment_method, contact_phone, notes, created_by,
                                financing_requested, financing_status, down_payment, financing_tenor_months, financing_margin_percent)
             VALUES (?, ?, ?, ?, "Diajukan", 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $insertOrder->execute([
            $orderNo,
            $member ? (int) $member['id'] : null,
            $member['name'] ?? $user['name'],
            $member['email'] ?? $user['email'],
            trim((string) ($data['fulfillment_method'] ?? 'Ambil di Koperasi')),
            $paymentMethod,
            trim((string) ($data['contact_phone'] ?? ($member['phone'] ?? ''))),
            trim((string) ($data['notes'] ?? '')),
            (int) $user['id'],
            $financingRequested ? 1 : 0,
            $financingRequested ? 'Diajukan' : 'Tidak Ada',
            $downPayment,
            $tenorMonths,
            $marginPercent,
        ]);
        $orderId = (int) db()->lastInsertId();
        $total = 0.0;

        foreach ($items as $item) {
            $productId = (int) ($item['product_id'] ?? 0);
            $quantity = max(1, (int) ($item['quantity'] ?? 0));
            $productStmt = db()->prepare(
                'SELECT p.id, p.name, p.price, p.stock, p.unit
                 FROM products p
                 JOIN product_categories c ON c.id = p.category_id
                 WHERE p.id = ? AND p.status = "Tayang" AND p.is_active = 1 AND p.deleted_at IS NULL AND c.status = "ACTIVE"
                 FOR UPDATE'
            );
            $productStmt->execute([$productId]);
            $product = $productStmt->fetch();
            if (!$product) {
                jsonResponse(['message' => 'Produk pesanan tidak ditemukan atau belum tayang.'], 422);
            }
            $before = (int) $product['stock'];
            if ($before < $quantity) {
                jsonResponse(['message' => "Stok {$product['name']} tidak cukup."], 422);
            }
            $after = $before - $quantity;
            $price = (float) $product['price'];
            $subtotal = $price * $quantity;
            $total += $subtotal;

            $itemStmt = db()->prepare(
                'INSERT INTO order_items (order_id, product_id, product_name, price, quantity, unit, subtotal)
                 VALUES (?, ?, ?, ?, ?, ?, ?)'
            );
            $itemStmt->execute([$orderId, $productId, $product['name'], $price, $quantity, $product['unit'], $subtotal]);
            db()->prepare('UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?')->execute([$after, $productId]);
            recordStockMutation($productId, 'OUT', -$quantity, $before, $after, 'order', $orderId, "Pesanan {$orderNo}");
        }

        $chargesTotal = 0.0;
        $grandTotal = $total;
        $financingPrincipal = 0.0;
        $monthlyInstallment = 0.0;
        if ($financingRequested) {
            $financingPrincipal = max(0, $grandTotal - $downPayment);
            $monthlyInstallment = $tenorMonths > 0 ? ($financingPrincipal * (1 + ($marginPercent / 100))) / $tenorMonths : 0;
        }

        $uniqueCode = ($paymentMethod === 'Transfer' && (int) $paymentSetting['unique_code_enabled'] === 1) ? random_int(100, 999) : 0;
        $payableBase = $financingRequested ? $downPayment : $grandTotal;
        $payableAmount = $payableBase + $uniqueCode;
        $paymentStatus = $paymentMethod === 'Transfer' ? 'Menunggu Verifikasi' : 'Belum Bayar';
        db()->prepare(
            'UPDATE orders
             SET total_amount = ?, base_amount = ?, charges_amount = ?, unique_code = ?, payable_amount = ?, payment_status = ?,
                 financing_principal = ?, monthly_installment = ?
             WHERE id = ?'
        )->execute([$grandTotal, $total, $chargesTotal, $uniqueCode, $payableAmount, $paymentStatus, $financingPrincipal, $monthlyInstallment, $orderId]);
        db()->prepare('INSERT INTO order_status_logs (order_id, status, notes, changed_by) VALUES (?, "Diajukan", "Pesanan dibuat anggota", ?)')->execute([$orderId, (int) $user['id']]);
        createNotification(null, 'admin', 'Pesanan baru', "Pesanan {$orderNo} dibuat oleh {$user['name']}.", '/admin/pesanan');
        createNotification((int) $user['id'], 'member', 'Pesanan dibuat', "Pesanan {$orderNo} berhasil dibuat dan menunggu proses admin.", '/member/pesanan');
        db()->commit();

        jsonResponse(['message' => 'Pesanan berhasil dibuat.', 'id' => $orderId, 'order_no' => $orderNo], 201);
    }

    if (preg_match('#^/api/orders/(\d+)/payment-proof$#', $path, $matches) && $method === 'POST') {
        $user = requireAuth();
        ensureProductOrderSchema();
        $orderId = (int) $matches[1];
        $proofPath = saveUploadedImage('image');

        db()->beginTransaction();
        $orderStmt = db()->prepare('SELECT * FROM orders WHERE id = ? FOR UPDATE');
        $orderStmt->execute([$orderId]);
        $order = $orderStmt->fetch();
        if (!$order) {
            jsonResponse(['message' => 'Pesanan tidak ditemukan.'], 404);
        }
        $isAdmin = isAdminLikeRole((string) $user['role']);
        $isOwner = (string) $order['member_email'] === (string) $user['email'];
        if (!$isAdmin && !$isOwner) {
            jsonResponse(['message' => 'Akun tidak memiliki akses ke pesanan ini.'], 403);
        }
        if ((string) $order['payment_method'] !== 'Transfer') {
            jsonResponse(['message' => 'Bukti transfer hanya untuk pesanan dengan metode transfer.'], 422);
        }
        if (in_array((string) $order['status'], ['Selesai', 'Batal'], true)) {
            jsonResponse(['message' => 'Bukti bayar tidak bisa diubah pada pesanan final.'], 422);
        }

        db()->prepare(
            'UPDATE orders
             SET payment_proof_url = ?, payment_proof_uploaded_at = NOW(), payment_status = "Menunggu Verifikasi", updated_at = NOW()
             WHERE id = ?'
        )->execute([$proofPath, $orderId]);
        db()->prepare('INSERT INTO order_status_logs (order_id, status, notes, changed_by) VALUES (?, "Bukti Bayar Diupload", ?, ?)')
            ->execute([$orderId, 'Bukti transfer diupload dan menunggu verifikasi admin', (int) $user['id']]);
        createNotification(null, 'admin', 'Bukti transfer baru', "Bukti transfer {$order['order_no']} menunggu verifikasi.", '/admin/pesanan');
        createNotification(findUserIdByEmail((string) $order['member_email']), 'member', 'Bukti transfer diterima', "Bukti transfer {$order['order_no']} sudah masuk dan menunggu verifikasi.", '/member/pesanan');
        db()->commit();

        jsonResponse(['message' => 'Bukti transfer berhasil diupload.', 'path' => $proofPath], 201);
    }

    if (preg_match('#^/api/orders/(\d+)/payment$#', $path, $matches) && $method === 'PUT') {
        $user = requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $data = input();
        requireFields($data, ['payment_status']);
        $status = (string) $data['payment_status'];
        if (!in_array($status, ['Terverifikasi', 'Ditolak'], true)) {
            jsonResponse(['message' => 'Status pembayaran tidak valid.'], 422);
        }
        $orderId = (int) $matches[1];
        $referenceNo = trim((string) ($data['payment_reference_no'] ?? ''));
        $paidAt = normalizeDate($data['paid_at'] ?? null);
        if ($status === 'Terverifikasi' && ($referenceNo === '' || $paidAt === null)) {
            jsonResponse(['message' => 'Nomor referensi dan tanggal bayar wajib diisi saat verifikasi pembayaran.'], 422);
        }

        db()->beginTransaction();
        $orderStmt = db()->prepare('SELECT * FROM orders WHERE id = ? FOR UPDATE');
        $orderStmt->execute([$orderId]);
        $order = $orderStmt->fetch();
        if (!$order) {
            jsonResponse(['message' => 'Pesanan tidak ditemukan.'], 404);
        }
        if ((string) $order['payment_method'] !== 'Transfer') {
            jsonResponse(['message' => 'Verifikasi pembayaran ini hanya untuk metode transfer.'], 422);
        }

        if ($status === 'Terverifikasi') {
            db()->prepare(
                'UPDATE orders
                 SET payment_status = "Terverifikasi", payment_reference_no = ?, paid_at = ?, payment_verified_by = ?, updated_at = NOW()
                 WHERE id = ?'
            )->execute([$referenceNo, $paidAt, (int) $user['id'], $orderId]);
            $logStatus = 'Pembayaran Terverifikasi';
            $message = 'Pembayaran berhasil diverifikasi.';
            $memberTitle = 'Pembayaran terverifikasi';
            $memberMessage = "Pembayaran {$order['order_no']} sudah diverifikasi admin.";
        } else {
            db()->prepare(
                'UPDATE orders
                 SET payment_status = "Ditolak", payment_reference_no = "", paid_at = NULL, payment_verified_by = ?, updated_at = NOW()
                 WHERE id = ?'
            )->execute([(int) $user['id'], $orderId]);
            $logStatus = 'Pembayaran Ditolak';
            $message = 'Bukti pembayaran ditolak.';
            $memberTitle = 'Bukti transfer ditolak';
            $memberMessage = "Bukti transfer {$order['order_no']} ditolak. Silakan upload ulang bukti yang benar.";
        }

        db()->prepare('INSERT INTO order_status_logs (order_id, status, notes, changed_by) VALUES (?, ?, ?, ?)')
            ->execute([$orderId, $logStatus, trim((string) ($data['notes'] ?? $logStatus)), (int) $user['id']]);
        createNotification(findUserIdByEmail((string) $order['member_email']), 'member', $memberTitle, $memberMessage, '/member/pesanan');
        db()->commit();

        jsonResponse(['message' => $message]);
    }

    if (preg_match('#^/api/orders/(\d+)/status$#', $path, $matches) && $method === 'PUT') {
        $user = requireAuth();
        ensureProductOrderSchema();
        $data = input();
        requireFields($data, ['status']);
        $orderId = (int) $matches[1];
        $targetStatus = (string) $data['status'];
        $allowedAdmin = ['Diajukan', 'Diproses', 'Siap Diambil', 'Selesai', 'Batal'];
        if (!in_array($targetStatus, $allowedAdmin, true)) {
            jsonResponse(['message' => 'Status pesanan tidak valid.'], 422);
        }

        db()->beginTransaction();
        $orderStmt = db()->prepare('SELECT * FROM orders WHERE id = ? FOR UPDATE');
        $orderStmt->execute([$orderId]);
        $order = $orderStmt->fetch();
        if (!$order) {
            jsonResponse(['message' => 'Pesanan tidak ditemukan.'], 404);
        }

        $isAdmin = isAdminLikeRole((string) $user['role']);
        $isOwner = (string) $order['member_email'] === (string) $user['email'];
        if (!$isAdmin && (!$isOwner || $targetStatus !== 'Batal' || $order['status'] !== 'Diajukan')) {
            jsonResponse(['message' => 'Akun tidak memiliki akses untuk mengubah status pesanan ini.'], 403);
        }

        $transitions = [
            'Diajukan' => ['Diproses', 'Batal'],
            'Diproses' => ['Siap Diambil', 'Batal'],
            'Siap Diambil' => ['Selesai', 'Batal'],
            'Selesai' => [],
            'Batal' => [],
        ];
        if ($targetStatus !== $order['status'] && !in_array($targetStatus, $transitions[$order['status']] ?? [], true)) {
            jsonResponse(['message' => "Status {$order['status']} tidak bisa langsung diubah ke {$targetStatus}."], 422);
        }

        if ($targetStatus === 'Batal' && $order['status'] !== 'Batal') {
            $itemsStmt = db()->prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?');
            $itemsStmt->execute([$orderId]);
            foreach ($itemsStmt->fetchAll() as $item) {
                $productStmt = db()->prepare('SELECT stock FROM products WHERE id = ? FOR UPDATE');
                $productStmt->execute([(int) $item['product_id']]);
                $product = $productStmt->fetch();
                if (!$product) {
                    continue;
                }
                $before = (int) $product['stock'];
                $quantity = (int) $item['quantity'];
                $after = $before + $quantity;
                db()->prepare('UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?')->execute([$after, (int) $item['product_id']]);
                recordStockMutation((int) $item['product_id'], 'REVERSAL', $quantity, $before, $after, 'order', $orderId, "Pembatalan pesanan {$order['order_no']}");
            }
        }

        $paymentReferenceNo = trim((string) ($data['payment_reference_no'] ?? ''));
        $paidAt = normalizeDate($data['paid_at'] ?? null);
        if ($targetStatus === 'Selesai' && $order['payment_method'] === 'Transfer') {
            $alreadyVerified = (string) $order['payment_status'] === 'Terverifikasi' && (string) $order['payment_reference_no'] !== '' && $order['paid_at'] !== null;
            if (!$alreadyVerified && ($paymentReferenceNo === '' || $paidAt === null)) {
                jsonResponse(['message' => 'Nomor referensi dan tanggal bayar wajib diisi untuk menyelesaikan pesanan transfer.'], 422);
            }
        }

        $completedAt = $targetStatus === 'Selesai' ? ', completed_at = NOW()' : '';
        $cancelledAt = $targetStatus === 'Batal' ? ', cancelled_at = NOW()' : '';
        $paymentSql = '';
        $paymentParams = [];
        if ($paymentReferenceNo !== '' || $paidAt !== null) {
            $paymentSql = ', payment_reference_no = ?, paid_at = ?, payment_status = "Terverifikasi", payment_verified_by = ?';
            $paymentParams = [$paymentReferenceNo, $paidAt, (int) $user['id']];
        }
        db()->prepare("UPDATE orders SET status = ?, updated_at = NOW() {$completedAt} {$cancelledAt} {$paymentSql} WHERE id = ?")
            ->execute(array_merge([$targetStatus], $paymentParams, [$orderId]));
        db()->prepare('INSERT INTO order_status_logs (order_id, status, notes, changed_by) VALUES (?, ?, ?, ?)')
            ->execute([$orderId, $targetStatus, trim((string) ($data['notes'] ?? 'Update status pesanan')), (int) $user['id']]);
        $memberUserId = findUserIdByEmail((string) $order['member_email']);
        if ($isAdmin) {
            createNotification($memberUserId, 'member', 'Status pesanan berubah', "Pesanan {$order['order_no']} sekarang {$targetStatus}.", '/member/pesanan');
        } elseif ($targetStatus === 'Batal') {
            createNotification(null, 'admin', 'Pesanan dibatalkan', "Pesanan {$order['order_no']} dibatalkan oleh anggota.", '/admin/pesanan');
        }
        db()->commit();

        jsonResponse(['message' => 'Status pesanan berhasil diperbarui.']);
    }

    if (preg_match('#^/api/orders/(\d+)/financing$#', $path, $matches) && $method === 'PUT') {
        $user = requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        ensureSavingsLoanSchema();
        $data = input();
        requireFields($data, ['financing_status']);
        $status = (string) $data['financing_status'];
        if (!in_array($status, ['Disetujui', 'Ditolak'], true)) {
            jsonResponse(['message' => 'Status pembiayaan tidak valid.'], 422);
        }
        $orderId = (int) $matches[1];
        db()->beginTransaction();
        $orderStmt = db()->prepare('SELECT * FROM orders WHERE id = ? AND financing_requested = 1 FOR UPDATE');
        $orderStmt->execute([$orderId]);
        $order = $orderStmt->fetch();
        if (!$order) {
            jsonResponse(['message' => 'Pesanan cicilan tidak ditemukan.'], 404);
        }
        $applicationId = null;
        if ($status === 'Disetujui') {
            $applicationId = createApprovedLoanApplicationFromOrder($order, $user);
        }
        db()->prepare('UPDATE orders SET financing_status = ?, loan_application_id = COALESCE(?, loan_application_id), updated_at = NOW() WHERE id = ? AND financing_requested = 1')
            ->execute([$status, $applicationId, $orderId]);
        db()->prepare('INSERT INTO order_status_logs (order_id, status, notes, changed_by) VALUES (?, ?, ?, ?)')
            ->execute([$orderId, "Pembiayaan {$status}", trim((string) ($data['notes'] ?? "Pembiayaan {$status}")), (int) $user['id']]);
        if ($order) {
            $extra = $applicationId ? ' Pengajuan pinjaman sudah dibuat dan siap dicairkan admin.' : '';
            createNotification(findUserIdByEmail((string) $order['member_email']), 'member', 'Status cicilan diperbarui', "Pengajuan cicilan {$order['order_no']} {$status}.{$extra}", '/member/pesanan');
        }
        db()->commit();
        jsonResponse(['message' => 'Status pembiayaan berhasil diperbarui.']);
    }

    if (preg_match('#^/api/orders/(\d+)/charges$#', $path, $matches) && $method === 'PUT') {
        $user = requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $orderId = (int) $matches[1];
        $data = input();
        $charges = is_array($data['charges'] ?? null) ? $data['charges'] : [];

        db()->beginTransaction();
        $orderStmt = db()->prepare('SELECT id FROM orders WHERE id = ? FOR UPDATE');
        $orderStmt->execute([$orderId]);
        if (!$orderStmt->fetch()) {
            jsonResponse(['message' => 'Pesanan tidak ditemukan.'], 404);
        }

        db()->prepare('DELETE FROM order_charges WHERE order_id = ?')->execute([$orderId]);
        $chargeStmt = db()->prepare(
            'INSERT INTO order_charges (order_id, charge_type, description, amount)
             VALUES (?, ?, ?, ?)'
        );
        foreach ($charges as $charge) {
            $amount = max(0, (float) ($charge['amount'] ?? 0));
            $description = trim((string) ($charge['description'] ?? ''));
            if ($amount <= 0 || $description === '') {
                continue;
            }
            $chargeType = trim((string) ($charge['charge_type'] ?? 'Biaya Tambahan'));
            $chargeStmt->execute([$orderId, $chargeType, $description, $amount]);
        }
        recalculateOrderAmounts($orderId);
        db()->prepare('INSERT INTO order_status_logs (order_id, status, notes, changed_by) VALUES (?, "Biaya Diperbarui", ?, ?)')
            ->execute([$orderId, trim((string) ($data['notes'] ?? 'Biaya tambahan diperbarui admin')), (int) $user['id']]);
        $notifyOrder = db()->prepare('SELECT order_no, member_email FROM orders WHERE id = ?');
        $notifyOrder->execute([$orderId]);
        $order = $notifyOrder->fetch();
        if ($order) {
            createNotification(findUserIdByEmail((string) $order['member_email']), 'member', 'Biaya pesanan diperbarui', "Admin memperbarui biaya tambahan {$order['order_no']}.", '/member/pesanan');
        }
        db()->commit();

        jsonResponse(['message' => 'Biaya tambahan pesanan berhasil disimpan.']);
    }

    if ($path === '/api/product-reports' && $method === 'GET') {
        requireRole(['admin', 'super_admin']);
        ensureProductOrderSchema();
        $status = trim((string) ($_GET['status'] ?? ''));
        $from = trim((string) ($_GET['from'] ?? ''));
        $to = trim((string) ($_GET['to'] ?? ''));
        $orderWhere = ['1=1'];
        $orderParams = [];
        if ($status !== '') {
            $orderWhere[] = 'o.status = ?';
            $orderParams[] = $status;
        }
        if ($from !== '') {
            $orderWhere[] = 'DATE(o.created_at) >= ?';
            $orderParams[] = $from;
        }
        if ($to !== '') {
            $orderWhere[] = 'DATE(o.created_at) <= ?';
            $orderParams[] = $to;
        }
        $orderWhereSql = implode(' AND ', $orderWhere);

        if (($_GET['format'] ?? '') === 'csv') {
            $stmt = db()->prepare(
                "SELECT o.order_no, o.member_name, o.member_email, o.status, o.fulfillment_method, o.payment_method, o.total_amount, o.created_at
                 FROM orders o
                 WHERE {$orderWhereSql}
                 ORDER BY o.id DESC"
            );
            $stmt->execute($orderParams);
            $rows = array_map(static fn ($row) => [
                $row['order_no'],
                $row['member_name'],
                $row['member_email'],
                $row['status'],
                $row['fulfillment_method'],
                $row['payment_method'],
                $row['total_amount'],
                $row['created_at'],
            ], $stmt->fetchAll());
            csvResponse('laporan-pesanan-fase-6.csv', ['No Pesanan', 'Anggota', 'Email', 'Status', 'Pengambilan', 'Pembayaran', 'Total', 'Tanggal'], $rows);
        }

        $ordersStmt = db()->prepare("SELECT COUNT(*) AS total FROM orders o WHERE {$orderWhereSql}");
        $ordersStmt->execute($orderParams);
        $salesStmt = db()->prepare("SELECT COALESCE(SUM(o.total_amount), 0) AS total FROM orders o WHERE {$orderWhereSql} AND o.status <> 'Batal'");
        $salesStmt->execute($orderParams);
        $summary = [
            'categories' => (int) db()->query('SELECT COUNT(*) AS total FROM product_categories WHERE status = "ACTIVE"')->fetch()['total'],
            'products' => (int) db()->query('SELECT COUNT(*) AS total FROM products WHERE deleted_at IS NULL')->fetch()['total'],
            'published_products' => (int) db()->query('SELECT COUNT(*) AS total FROM products WHERE status = "Tayang" AND is_active = 1 AND deleted_at IS NULL')->fetch()['total'],
            'low_stock' => (int) db()->query('SELECT COUNT(*) AS total FROM products WHERE stock <= minimum_stock AND deleted_at IS NULL')->fetch()['total'],
            'orders' => (int) $ordersStmt->fetch()['total'],
            'sales' => (float) $salesStmt->fetch()['total'],
        ];
        $lowStock = db()->query('SELECT id, name, stock, minimum_stock, unit FROM products WHERE stock <= minimum_stock AND deleted_at IS NULL ORDER BY stock, name LIMIT 10')->fetchAll();
        $topStmt = db()->prepare(
            "SELECT oi.product_id, oi.product_name AS name, SUM(oi.quantity) AS quantity, SUM(oi.subtotal) AS revenue
             FROM order_items oi
             JOIN orders o ON o.id = oi.order_id
             WHERE {$orderWhereSql} AND o.status <> 'Batal'
             GROUP BY oi.product_id, oi.product_name
             ORDER BY quantity DESC
             LIMIT 10"
        );
        $topStmt->execute($orderParams);
        $topProducts = $topStmt->fetchAll();
        $recentStmt = db()->prepare("SELECT o.order_no, o.member_name, o.status, o.total_amount, o.created_at FROM orders o WHERE {$orderWhereSql} ORDER BY o.id DESC LIMIT 10");
        $recentStmt->execute($orderParams);
        $recentOrders = $recentStmt->fetchAll();
        jsonResponse(['data' => ['summary' => $summary, 'low_stock' => $lowStock, 'top_products' => $topProducts, 'recent_orders' => $recentOrders]]);
    }

    jsonResponse(['message' => 'Endpoint tidak ditemukan.'], 404);
} catch (Throwable $e) {
    if (db()->inTransaction()) {
        db()->rollBack();
    }

    jsonResponse(['message' => 'Server error.', 'detail' => $e->getMessage()], 500);
}
