# Kontrak Endpoint Member CKB2026

Tanggal update: 2026-07-14

## Tujuan

Dokumen ini mengunci kontrak endpoint member yang saat ini benar-benar dipakai oleh mobile `CKB2026/mobile-member/` dan area member web. Fokus dokumen ini adalah payload aktual dari backend aktif `CKB2026/backend/public/index.php`, bukan rencana lama.

## Catatan Umum

- Base path lokal default: `/api`
- Auth memakai bearer token.
- Header minimum:
  - `Accept: application/json`
  - `Authorization: Bearer <token>` untuk endpoint yang butuh login
- Error saat ini dibaca client dari field `message`.
- Jika response tidak `2xx`, mobile client melempar error dari `payload.message` atau fallback `Request ke server gagal diproses.`

## Standar Response Saat Ini

Pola yang aktif:

- Login:
  - top-level `token`
  - top-level `user`
  - top-level `message`
- Endpoint read lain umumnya:
  - top-level `data`
- Endpoint aksi umumnya:
  - top-level `message`
  - kadang ada field tambahan seperti `id`, `application_no`, `generated_rows`, `skipped_rows`

## 1. Auth

### `POST /api/auth/login`

Dipakai oleh:
- mobile login
- web login

Request:

```json
{
  "email": "admin@ckb.local",
  "password": "admin123"
}
```

Response sukses:

```json
{
  "message": "Login berhasil.",
  "token": "plain-text-token",
  "user": {
    "id": 1,
    "name": "Admin",
    "email": "admin@ckb.local",
    "role": "admin"
  }
}
```

Field kontrak:
- `token: string`
- `user.id: number`
- `user.name: string`
- `user.email: string`
- `user.role: string`

Error umum:
- `422` jika email atau password tidak cocok

### `GET /api/auth/me`

Dipakai oleh:
- mobile restore session
- web restore session

Response sukses:

```json
{
  "data": {
    "id": 2,
    "name": "Anggota Demo",
    "email": "anggota@ckb.local",
    "role": "member"
  }
}
```

### `POST /api/auth/logout`

Dipakai oleh:
- mobile logout
- web logout

Response sukses:

```json
{
  "message": "Logout berhasil."
}
```

## 2. Dashboard Member

### `GET /api/member/dashboard-summary`

Dipakai oleh:
- mobile dashboard

Response sukses:

```json
{
  "data": {
    "user": {
      "id": 2,
      "name": "Anggota Demo",
      "email": "anggota@ckb.local",
      "role": "member"
    },
    "member": {
      "id": 1,
      "member_no": "CKB-0001",
      "employee_no": "EMP-0001",
      "name": "Anggota Demo",
      "email": "anggota@ckb.local",
      "position": "Staff",
      "department": "Operasional",
      "branch": "Kantor Pusat"
    },
    "savings": {
      "total_assets": 0,
      "principal": 0,
      "mandatory": 0,
      "voluntary": 0,
      "interest": 0,
      "account_count": 0,
      "balance_as_of": null,
      "last_transaction_date": null
    },
    "loans": {
      "active_count": 0,
      "pending_application_count": 0,
      "remaining_amount": 0,
      "overdue_amount": 0,
      "next_due_date": null,
      "next_due_amount": 0,
      "latest_application_status": null
    },
    "orders": {
      "active_count": 0,
      "unpaid_count": 0,
      "latest_status": null,
      "latest_payment_status": null
    },
    "notifications": {
      "unread_count": 0,
      "latest_title": null,
      "latest_created_at": null
    }
  }
}
```

Field yang saat ini dipakai mobile:
- `member.name`
- `savings.total_assets`
- `savings.balance_as_of`
- `savings.principal`
- `savings.mandatory`
- `savings.voluntary`
- `savings.interest`
- `loans.active_count`
- `loans.pending_application_count`
- `loans.remaining_amount`
- `loans.next_due_date`
- `loans.next_due_amount`
- `loans.latest_application_status`
- `orders.active_count`
- `orders.unpaid_count`
- `notifications.unread_count`
- `notifications.latest_title`

## 3. Simpanan Member

### `GET /api/savings/accounts`

Dipakai oleh:
- mobile simpanan
- web member simpanan

Untuk member biasa, endpoint membaca data milik akun login.
Untuk admin, `member_id` wajib diisi.

Query admin:
- `member_id`

Response sukses:

```json
{
  "data": {
    "member": {
      "id": 1,
      "member_no": "CKB-0001",
      "employee_no": "EMP-0001",
      "name": "Anggota Demo",
      "email": "anggota@ckb.local",
      "position": "Staff",
      "department": "Operasional",
      "branch": "Kantor Pusat"
    },
    "accounts": [
      {
        "id": 1,
        "member_id": 1,
        "account_no": "166-0101-00207",
        "account_type": "POKOK",
        "account_name": "Simpanan Pokok",
        "balance": 250000,
        "status": "ACTIVE",
        "opened_at": null,
        "balance_as_of": "2026-06-06",
        "source_type": "demo_member_seed",
        "notes": "Saldo demo berdasarkan transaksi simulasi.",
        "updated_at": "2026-06-06 08:00:00"
      }
    ],
    "summary": {
      "total_assets": 42138100,
      "saving_accounts": 4,
      "deposit_accounts": 0,
      "active_loans": 0
    }
  }
}
```

### `GET /api/savings/ledger`

Dipakai oleh:
- mobile simpanan
- web member simpanan
- web admin buku simpanan

Query:
- `member_id` untuk admin
- `from` format `YYYY-MM-DD`
- `to` format `YYYY-MM-DD`

Response sukses:

```json
{
  "data": {
    "member": {
      "id": 1,
      "member_no": "CKB-0001",
      "employee_no": "EMP-0001",
      "name": "Anggota Demo",
      "email": "anggota@ckb.local",
      "position": "Staff",
      "department": "Operasional",
      "branch": "Kantor Pusat"
    },
    "period": {
      "from": "2026-01-01",
      "to": "2026-07-14"
    },
    "rows": [
      {
        "id": 12,
        "member_id": 1,
        "transaction_date": "2026-01-24",
        "kode": "01",
        "sandi": "SIM",
        "description": "Simpanan",
        "principal_amount": 0,
        "mandatory_amount": 150000,
        "voluntary_amount": 0,
        "interest_amount": 0,
        "reference_no": "DEMO-...",
        "source_type": "demo_member_seed",
        "source_id": 1,
        "reversed_at": null,
        "reversed_by": null,
        "reversal_notes": "",
        "created_by": null,
        "created_at": "2026-06-06 08:00:00",
        "updated_at": null,
        "balance": 32195974
      }
    ],
    "totals": {
      "principal": 250000,
      "mandatory": 36398926,
      "voluntary": 45418,
      "interest": 4494131,
      "balance": 41188475
    }
  }
}
```

Field yang saat ini dipakai mobile:
- `rows[].transaction_date`
- `rows[].sandi`
- `rows[].description`
- `rows[].balance`
- `totals.balance`

## 4. Pinjaman Member

### `GET /api/loan-types`

Dipakai oleh:
- mobile ajukan pinjaman
- web member pinjaman

Kontrak minimal yang dipakai mobile:
- `id`
- `name`
- `status`
- `margin_percent`
- `default_tenor_months`
- `max_tenor_months`
- `limit_rule`
- `salary_multiplier`
- `max_amount`
- `next_month_deduction`

### `GET /api/loan-settings`

Dipakai oleh:
- mobile ajukan pinjaman
- web member pinjaman

Kontrak minimal:
- `id`
- `approval_mode`
- `payroll_max_ratio`
- `default_due_day`
- `notes`
- `updated_at`

### `GET /api/loan-applications`

Dipakai oleh:
- mobile pinjaman
- web member pinjaman
- web admin approval

Response `data` adalah array. Field penting:
- `id`
- `application_no`
- `member_id`
- `loan_type_id`
- `loan_type_name`
- `max_tenor_months`
- `requested_amount`
- `requested_tenor_months`
- `amount`
- `tenor_months`
- `margin_percent`
- `monthly_installment`
- `purpose`
- `take_home_pay`
- `existing_deduction`
- `payroll_capacity`
- `payroll_ratio`
- `topup_loan_id`
- `first_deduction_date`
- `approval_mode`
- `current_stage`
- `status`
- `document_received`
- `notes`
- `created_at`
- `updated_at`
- `approval_steps: []`

### `POST /api/loan-applications`

Dipakai oleh:
- mobile ajukan pinjaman
- web member ajukan pinjaman

Request body yang saat ini dipakai mobile:

```json
{
  "loan_type_id": 1,
  "amount": 5000000,
  "tenor_months": 12,
  "margin_percent": 1.5,
  "purpose": "Biaya pendidikan",
  "take_home_pay": 7000000,
  "existing_deduction": 500000,
  "topup_loan_id": "",
  "notes": "Pengajuan dari mobile"
}
```

Response sukses:

```json
{
  "message": "Pengajuan pinjaman berhasil dibuat.",
  "id": 123,
  "application_no": "LOAN-20260714-..."
}
```

### `GET /api/loans`

Dipakai oleh:
- mobile pinjaman
- mobile ajukan pinjaman untuk top up
- web member pinjaman

Response `data` adalah array. Field penting:
- `id`
- `loan_application_id`
- `loan_no`
- `application_no`
- `member_id`
- `member_name`
- `member_email`
- `loan_type_id`
- `loan_type_name`
- `principal_amount`
- `margin_percent`
- `margin_amount`
- `total_payable`
- `tenor_months`
- `monthly_installment`
- `disbursement_date`
- `first_deduction_date`
- `notes`
- `created_at`
- `paid_amount`
- `remaining_amount`
- `overdue_count`
- `overdue_amount`
- `status`

### `GET /api/loan-schedules`

Dipakai oleh:
- mobile pinjaman
- web member pinjaman

Response `data` adalah array. Field penting:
- `id`
- `loan_id`
- `loan_no`
- `member_name`
- `member_email`
- `loan_status`
- `installment_no`
- `due_date`
- `principal_amount`
- `margin_amount`
- `installment_amount`
- `paid_amount`
- `remaining_amount`
- `status`

### `GET /api/loan-payments`

Status:
- sudah aktif di backend
- belum dipakai mobile saat ini

Response `data` adalah array. Field penting:
- `id`
- `loan_id`
- `loan_schedule_id`
- `loan_no`
- `loan_type_name`
- `member_name`
- `member_email`
- `installment_no`
- `principal_amount`
- `margin_amount`
- `payment_date`
- `amount`
- `reference_no`
- `notes`
- `reversed_at`
- `reversed_by`
- `reversal_notes`
- `created_by`
- `created_at`
- `is_reversed`

## 5. Pesanan Member

### `GET /api/orders`

Dipakai oleh:
- mobile pesanan
- web member pesanan
- web admin pesanan

Untuk member biasa, backend otomatis membatasi ke `member_email` milik user login.

Response `data` adalah array. Field penting:
- `id`
- `order_no`
- `member_id`
- `member_name`
- `member_email`
- `status`
- `total_amount`
- `base_amount`
- `charges_amount`
- `unique_code`
- `payable_amount`
- `financing_requested`
- `financing_status`
- `down_payment`
- `financing_principal`
- `financing_tenor_months`
- `financing_margin_percent`
- `loan_application_id`
- `monthly_installment`
- `fulfillment_method`
- `payment_method`
- `payment_status`
- `payment_reference_no`
- `payment_proof_url`
- `payment_proof_uploaded_at`
- `paid_at`
- `payment_verified_by`
- `contact_phone`
- `notes`
- `created_at`
- `updated_at`
- `cancelled_at`
- `completed_at`
- `items: []`
- `charges: []`
- `logs: []`

Field `items[]`:
- `product_id`
- `product_name`
- `price`
- `quantity`
- `unit`
- `subtotal`

Field `charges[]`:
- `charge_type`
- `description`
- `amount`

Field `logs[]`:
- `status`
- `notes`
- `created_at`

### `PUT /api/orders/{id}/status`

Dipakai oleh:
- mobile pesanan untuk batal
- web admin/member untuk ubah status sesuai role

Request mobile saat ini:

```json
{
  "status": "Batal",
  "notes": "Dibatalkan oleh anggota"
}
```

Response sukses:

```json
{
  "message": "Status pesanan berhasil diperbarui."
}
```

### `POST /api/orders/{id}/payment-proof`

Status:
- sudah aktif di backend
- belum dipakai mobile saat ini

Request:
- multipart form-data
- field file saat ini: `image`

Response sukses:

```json
{
  "message": "Bukti transfer berhasil diupload.",
  "path": "/uploads/ckb-20260714-xxxx.jpg"
}
```

## 6. Notifikasi Member

### `GET /api/notifications`

Dipakai oleh:
- mobile notifikasi
- web member/admin notifikasi

Untuk member, backend hanya mengirim notifikasi `audience = member` dan `user_id = current user`.

Response sukses:

```json
{
  "data": [
    {
      "id": 10,
      "user_id": 2,
      "audience": "member",
      "title": "Pengajuan pinjaman terkirim",
      "message": "Pengajuan LOAN-... sudah masuk.",
      "link": "/member/pinjaman",
      "read_at": null,
      "created_at": "2026-07-14 10:00:00",
      "is_read": false
    }
  ],
  "unread": 1
}
```

Catatan:
- Mobile saat ini memakai `data`.
- Web juga memakai `unread`.
- Karena backend saat ini memang mengirim `unread`, jangan hilangkan field itu tanpa audit impact.

### `PUT /api/notifications/{id}/read`

Dipakai oleh:
- mobile notifikasi
- web notifikasi

Response sukses:

```json
{
  "message": "Notifikasi ditandai dibaca."
}
```

### `POST /api/notifications/read-all`

Dipakai oleh:
- mobile notifikasi
- web notifikasi

Response sukses:

```json
{
  "message": "Semua notifikasi ditandai dibaca."
}
```

## Error Contract Yang Perlu Dijaga

Walau belum formal penuh, perilaku berikut sudah diasumsikan client:

- Semua error bisnis penting mengirim `message`.
- Error auth atau token invalid harus tetap mengirim response JSON dengan `message`.
- Jangan ubah endpoint read menjadi format selain top-level `data` tanpa audit impact ke mobile dan web.
- Jangan ubah nama field inti berikut tanpa migrasi client:
  - `token`
  - `user`
  - `data`
  - `message`
  - `is_read`
  - `remaining_amount`
  - `payment_status`
  - `monthly_installment`

## Gap Kontrak Yang Masih Perlu Dilanjutkan

1. Endpoint profil member khusus belum ada kontrak final.
2. Kontrak token expired dan unauthorized belum dibakukan tertulis.
3. Deep link notifikasi ke screen mobile belum dipetakan.
4. `loan-payments` dan upload bukti transfer masih perlu diadopsi oleh mobile agar kontrak ini benar-benar terpakai penuh.
