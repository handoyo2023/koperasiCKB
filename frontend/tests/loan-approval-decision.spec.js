import { expect, test } from '@playwright/test'

const API = 'http://127.0.0.1:8000/api'

async function login(request, email, password) {
  const response = await request.post(`${API}/auth/login`, { data: { email, password } })
  expect(response.ok()).toBeTruthy()
  return (await response.json()).token
}

test('pengurus dapat menurunkan nominal, mengubah tenor, dan melihat simulasi saat approval', async ({ page, request }) => {
  const memberToken = await login(request, 'anggota@ckb.local', 'anggota123')
  const memberHeaders = { Authorization: `Bearer ${memberToken}` }
  const typesResponse = await request.get(`${API}/loan-types`, { headers: memberHeaders })
  expect(typesResponse.ok()).toBeTruthy()
  const loanType = (await typesResponse.json()).data.find((type) => type.status === 'ACTIVE' && Number(type.max_amount) >= 1000000)
  expect(loanType).toBeTruthy()

  const requestedAmount = 1000000
  const requestedTenor = Math.min(12, Number(loanType.max_tenor_months))
  const createResponse = await request.post(`${API}/loan-applications`, {
    headers: memberHeaders,
    data: {
      loan_type_id: loanType.id,
      amount: requestedAmount,
      tenor_months: requestedTenor,
      purpose: 'Pengujian keputusan pengurus',
      take_home_pay: 1000000000,
      existing_deduction: 0,
    },
  })
  expect(createResponse.ok()).toBeTruthy()
  const createdApplication = await createResponse.json()
  const applicationId = createdApplication.id

  const adminToken = await login(request, 'admin@ckb.local', 'admin123')
  const adminHeaders = { Authorization: `Bearer ${adminToken}` }

  await page.goto('/login')
  await page.getByLabel('Email').fill('admin@ckb.local')
  await page.getByLabel('Password').fill('admin123')
  await page.getByRole('button', { name: 'Login' }).click()
  await page.goto('/admin/pinjaman/approval')
  await page.getByPlaceholder('Cari ID, nama, jenis, status...').fill(createdApplication.application_no)
  await page.getByRole('button', { name: 'Proses' }).click()
  await expect(page.getByText('Keputusan dan simulasi pengurus')).toBeVisible()
  await page.getByLabel('Nominal disetujui').fill('800000')
  await page.getByLabel('Tenor disetujui').selectOption(String(Math.min(24, Number(loanType.max_tenor_months))))
  await expect(page.getByText('Rasio potong gaji')).toBeVisible()
  await page.getByRole('button', { name: 'Tutup' }).click()

  const tooHighResponse = await request.put(`${API}/loan-applications/${applicationId}/approval`, {
    headers: adminHeaders,
    data: { action: 'approve', approved_amount: requestedAmount + 1, approved_tenor_months: requestedTenor },
  })
  expect(tooHighResponse.status()).toBe(422)

  const approvedAmount = 800000
  const approvedTenor = Math.min(24, Number(loanType.max_tenor_months))
  const approveResponse = await request.put(`${API}/loan-applications/${applicationId}/approval`, {
    headers: adminHeaders,
    data: {
      action: 'approve',
      approved_amount: approvedAmount,
      approved_tenor_months: approvedTenor,
      notes: 'Disetujui lebih rendah sesuai kemampuan gaji',
      document_received: 1,
    },
  })
  expect(approveResponse.ok()).toBeTruthy()

  const applicationsResponse = await request.get(`${API}/loan-applications`, { headers: adminHeaders })
  const application = (await applicationsResponse.json()).data.find((item) => item.id === applicationId)
  expect(application.requested_amount).toBe(requestedAmount)
  expect(application.requested_tenor_months).toBe(requestedTenor)
  expect(application.amount).toBe(approvedAmount)
  expect(application.tenor_months).toBe(approvedTenor)
  expect(application.monthly_installment).toBeCloseTo((approvedAmount * (1 + Number(application.margin_percent) / 100)) / approvedTenor, 2)
})
