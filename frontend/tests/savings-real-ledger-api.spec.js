import { expect, test } from '@playwright/test'

const API = 'http://127.0.0.1:8000/api'

async function apiLogin(request) {
  const response = await request.post(`${API}/auth/login`, {
    data: { email: 'admin@ckb.local', password: 'admin123' },
  })
  expect(response.ok()).toBeTruthy()
  return (await response.json()).token
}

async function createMember(request, headers, overrides = {}) {
  const unique = Date.now()
  const payload = {
    member_no: `E2E-${unique}`,
    employee_no: `EMP-${unique}`,
    name: `E2E Member ${unique}`,
    department: 'QA',
    branch: 'Kantor Pusat',
    position: 'Tester',
    email: `e2e-${unique}@ckb.local`,
    phone: '081200000000',
    employee_status: 'aktif',
    member_status: 'aktif',
    ...overrides,
  }
  const response = await request.post(`${API}/members`, { headers, data: payload })
  expect(response.ok()).toBeTruthy()
  return { id: (await response.json()).id, payload }
}

test('ledger simpanan: entry, koreksi, reversal, bunga idempotent, dan lock periode', async ({ request }) => {
  const token = await apiLogin(request)
  const headers = { Authorization: `Bearer ${token}` }
  const membersResponse = await request.get(`${API}/members`, { headers })
  expect(membersResponse.ok()).toBeTruthy()
  const member = (await membersResponse.json()).data.find((item) => item.member_no === 'CKB-0001')
  expect(member).toBeTruthy()
  const dashboardResponse = await request.get(`${API}/savings/ledger-dashboard?page=1&per_page=50&status=active`, { headers })
  expect(dashboardResponse.ok()).toBeTruthy()
  const dashboard = (await dashboardResponse.json()).data
  expect(dashboard.pagination.per_page).toBe(50)
  expect(dashboard.members.length).toBeLessThanOrEqual(50)
  expect(dashboard.summary.active_members).toBeGreaterThan(0)
  const period = `204${Date.now() % 10}-01`
  const reference = `E2E-LEDGER-${Date.now()}`

  const create = await request.post(`${API}/savings/ledger-transactions`, {
    headers,
    data: {
      member_id: member.id,
      transaction_date: `${period}-01`,
      kode: '01',
      sandi: 'SAL',
      description: 'Saldo awal E2E',
      mandatory_amount: 1000000,
      reference_no: reference,
    },
  })
  expect(create.ok()).toBeTruthy()
  const transactionId = (await create.json()).id

  const ledger = await request.get(`${API}/savings/ledger?member_id=${member.id}&from=${period}-01&to=${period}-31`, { headers })
  expect(ledger.ok()).toBeTruthy()
  expect((await ledger.json()).data.rows.some((row) => row.reference_no === reference)).toBeTruthy()

  const correction = await request.post(`${API}/savings/ledger-transactions/${transactionId}/correction`, {
    headers,
    data: { transaction_date: `${period}-02`, description: 'Koreksi E2E' },
  })
  expect(correction.ok()).toBeTruthy()

  const reverseCorrection = await request.put(`${API}/savings/ledger-transactions/${(await correction.json()).id}/reverse`, {
    headers,
    data: { notes: 'Reversal koreksi E2E' },
  })
  expect(reverseCorrection.ok()).toBeTruthy()

  const generate = await request.post(`${API}/savings/generate-interest`, {
    headers,
    data: { member_id: member.id, period, annual_rate: 0.015 },
  })
  expect(generate.ok()).toBeTruthy()
  expect((await generate.json()).generated_rows).toBe(1)

  const generateAgain = await request.post(`${API}/savings/generate-interest`, {
    headers,
    data: { member_id: member.id, period, annual_rate: 0.015 },
  })
  expect(generateAgain.ok()).toBeTruthy()
  expect((await generateAgain.json()).skipped_rows).toBe(1)

  const lock = await request.post(`${API}/savings/periods`, {
    headers,
    data: { period_month: period, action: 'lock', notes: 'E2E ledger lock' },
  })
  expect(lock.ok()).toBeTruthy()

  const lockedCreate = await request.post(`${API}/savings/ledger-transactions`, {
    headers,
    data: { member_id: member.id, transaction_date: `${period}-15`, sandi: 'SIM', mandatory_amount: 1000 },
  })
  expect(lockedCreate.status()).toBe(422)

  const unlock = await request.post(`${API}/savings/periods`, {
    headers,
    data: { period_month: period, action: 'unlock', notes: 'E2E ledger unlock' },
  })
  expect(unlock.ok()).toBeTruthy()
})

test('preview bunga MUAMAR HANDOYO cocok untuk Januari, Februari, dan Maret 2025', async ({ request }) => {
  const token = await apiLogin(request)
  const headers = { Authorization: `Bearer ${token}` }
  const membersResponse = await request.get(`${API}/members`, { headers })
  expect(membersResponse.ok()).toBeTruthy()
  const muamar = (await membersResponse.json()).data.find((member) => member.member_no === '001981')
  expect(muamar).toBeTruthy()

  const januaryResponse = await request.get(`${API}/savings/interest-preview?member_id=${muamar.id}&period=2025-01&annual_rate=0.015`, { headers })
  const februaryResponse = await request.get(`${API}/savings/interest-preview?member_id=${muamar.id}&period=2025-02&annual_rate=0.015`, { headers })
  const marchResponse = await request.get(`${API}/savings/interest-preview?member_id=${muamar.id}&period=2025-03&annual_rate=0.015`, { headers })

  expect(januaryResponse.ok()).toBeTruthy()
  expect(februaryResponse.ok()).toBeTruthy()
  expect(marchResponse.ok()).toBeTruthy()

  const january = (await januaryResponse.json()).data
  const february = (await februaryResponse.json()).data
  const march = (await marchResponse.json()).data

  expect(january.posting_date).toBe('2025-01-31')
  expect(january.interest).toBe(46057)
  expect(february.posting_date).toBe('2025-02-28')
  expect(february.days_in_month).toBe(28)
  expect(february.interest).toBe(41805)
  expect(march.posting_date).toBe('2025-03-31')
  expect(march.interest).toBe(46545)
})

test('preview bunga menghitung transaksi efektif H+1 dan mengikuti leap year', async ({ request }) => {
  const token = await apiLogin(request)
  const headers = { Authorization: `Bearer ${token}` }
  const member = await createMember(request, headers)

  const referencePrefix = `E2E-LEAP-${Date.now()}`
  const openingCreate = await request.post(`${API}/savings/ledger-transactions`, {
    headers,
    data: {
      member_id: member.id,
      transaction_date: '2048-01-31',
      kode: '01',
      sandi: 'SAL',
      description: 'Saldo awal leap year E2E',
      mandatory_amount: 100000,
      reference_no: `${referencePrefix}-OPEN`,
    },
  })
  expect(openingCreate.ok()).toBeTruthy()

  const sameMonthCreate = await request.post(`${API}/savings/ledger-transactions`, {
    headers,
    data: {
      member_id: member.id,
      transaction_date: '2048-02-01',
      kode: '01',
      sandi: 'SIM',
      description: 'Mutasi H+1 leap year E2E',
      mandatory_amount: 36500,
      reference_no: `${referencePrefix}-H1`,
    },
  })
  expect(sameMonthCreate.ok()).toBeTruthy()

  const previewResponse = await request.get(`${API}/savings/interest-preview?member_id=${member.id}&period=2048-02&annual_rate=0.015`, { headers })
  expect(previewResponse.ok()).toBeTruthy()
  const preview = (await previewResponse.json()).data

  expect(preview.posting_date).toBe('2048-02-29')
  expect(preview.days_in_month).toBe(29)
  expect(preview.opening_balance).toBe(100000)
  expect(preview.daily_rows[0]).toEqual({
    date: '2048-02-01',
    mutation: 0,
    balance: 100000,
  })
  expect(preview.daily_rows[1]).toEqual({
    date: '2048-02-02',
    mutation: 36500,
    balance: 136500,
  })
  expect(preview.interest).toBe(161)
})

test('seed real MUAMAR HANDOYO tersimpan idempotent dan sesuai laporan 2025', async ({ request }) => {
  const token = await apiLogin(request)
  const headers = { Authorization: `Bearer ${token}` }
  const membersResponse = await request.get(`${API}/members`, { headers })
  const muamar = (await membersResponse.json()).data.find((member) => member.member_no === '001981')
  expect(muamar).toBeTruthy()
  expect(muamar.employee_no).toBe('3237')
  expect(typeof muamar.name).toBe('string')
  expect(muamar.name.length).toBeGreaterThan(0)

  const ledgerResponse = await request.get(`${API}/savings/ledger?member_id=${muamar.id}`, { headers })
  expect(ledgerResponse.ok()).toBeTruthy()
  const ledger = (await ledgerResponse.json()).data
  const seedRows = ledger.rows.filter((row) => row.source_type === 'demo_member_seed')
  expect(seedRows).toHaveLength(33)
  expect(ledger.totals).toEqual({
    principal: 250000,
    mandatory: 36398926,
    voluntary: 45418,
    interest: 4494131,
    balance: 41188475,
  })
  expect(seedRows[32].transaction_date).toBe('2025-12-31')

  const accountsResponse = await request.get(`${API}/savings/accounts?member_id=${muamar.id}`, { headers })
  expect(accountsResponse.ok()).toBeTruthy()
  const accounts = (await accountsResponse.json()).data
  expect(accounts.summary).toEqual({
    total_assets: 42138100,
    saving_accounts: 4,
    deposit_accounts: 0,
    active_loans: 0,
  })
  expect(accounts.accounts.map((account) => [account.account_type, account.balance])).toEqual([
    ['POKOK', 250000],
    ['BUNGA', 4693756],
    ['WAJIB', 37148926],
    ['SUKARELA', 45418],
  ])
})
