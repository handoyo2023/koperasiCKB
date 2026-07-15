import { expect, test } from '@playwright/test'

const API = 'http://127.0.0.1:8000/api'

async function apiLogin(request, email, password) {
  const response = await request.post(`${API}/auth/login`, {
    data: { email, password },
  })
  expect(response.ok()).toBeTruthy()
  return (await response.json()).token
}

test('fase 4/5: reversal simpanan, batch error, dan role approval tetap jalan', async ({ page, request }) => {
  const adminToken = await apiLogin(request, 'admin@ckb.local', 'admin123')
  const adminHeaders = { Authorization: `Bearer ${adminToken}` }

  const saving = await request.post(`${API}/savings/transactions`, {
    headers: adminHeaders,
    data: {
      member_id: 1,
      saving_type_id: 3,
      transaction_date: '2026-06-01',
      transaction_type: 'SETOR',
      amount: 1234,
      reference_no: `E2E-SAV-${Date.now()}`,
      notes: 'E2E simpanan',
    },
  })
  expect(saving.ok()).toBeTruthy()

  const summary = await request.get(`${API}/savings/summary`, { headers: adminHeaders })
  expect(summary.ok()).toBeTruthy()
  const latestSaving = (await summary.json()).data.transactions[0]
  const reverse = await request.put(`${API}/savings/transactions/${latestSaving.id}/reverse`, {
    headers: adminHeaders,
    data: { notes: 'E2E reversal' },
  })
  expect(reverse.ok()).toBeTruthy()

  const badImport = await request.post(`${API}/savings/import`, {
    headers: adminHeaders,
    data: { rows: [{ member_no: 'TIDAK-ADA', saving_code: 'WAJIB', transaction_date: '2026-06-01', transaction_type: 'SETOR', amount: 50000 }] },
  })
  expect(badImport.ok()).toBeTruthy()
  const badImportJson = await badImport.json()
  expect(badImportJson.failed_rows).toBe(1)

  const errors = await request.get(`${API}/import-batches/${badImportJson.batch_id}/errors`, { headers: adminHeaders })
  expect(errors.ok()).toBeTruthy()
  expect((await errors.json()).data[0].message).toContain('Anggota')

  const atasanToken = await apiLogin(request, 'atasan@ckb.local', 'atasan123')
  const staffMembers = await request.get(`${API}/members`, { headers: { Authorization: `Bearer ${atasanToken}` } })
  expect(staffMembers.status()).toBe(403)

  await page.goto('/login')
  await page.getByLabel('Email').fill('admin@ckb.local')
  await page.getByLabel('Password').fill('admin123')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/admin/)

  await page.goto('/admin/simpanan/import')
  await expect(page.getByText('Batch import', { exact: true })).toBeVisible()
})
