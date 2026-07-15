import { expect, test } from '@playwright/test'

const API = 'http://127.0.0.1:8000/api'

async function apiLogin(request, email, password) {
  const response = await request.post(`${API}/auth/login`, {
    data: { email, password },
  })
  expect(response.ok()).toBeTruthy()
  return (await response.json()).token
}

async function approveCurrentStage(request, approvalId, token, notes) {
  const response = await request.put(`${API}/outsource/approvals/${approvalId}/decision`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { action: 'approve', notes },
  })
  expect(response.ok()).toBeTruthy()
}

test('fase 7: proses outsource non-Amano dan non-import-export berjalan', async ({ request }) => {
  const runId = Date.now()
  const year = 2030 + (runId % 500)
  const month = String((Math.floor(runId / 1000) % 12) + 1).padStart(2, '0')
  const period = `${year}-${month}`
  const attendanceDate = `${period}-15`
  const adminToken = await apiLogin(request, 'admin@ckb.local', 'admin123')
  const atasanToken = await apiLogin(request, 'atasan@ckb.local', 'atasan123')
  const pengurusToken = await apiLogin(request, 'pengurus@ckb.local', 'pengurus123')
  const combenToken = await apiLogin(request, 'comben@ckb.local', 'comben123')
  const adminHeaders = { Authorization: `Bearer ${adminToken}` }

  const serviceTypesResponse = await request.get(`${API}/outsource/service-types`, { headers: adminHeaders })
  expect(serviceTypesResponse.ok()).toBeTruthy()
  const serviceTypes = (await serviceTypesResponse.json()).data
  const driverType = serviceTypes.find((item) => item.code === 'DRIVER') ?? serviceTypes[0]
  expect(driverType).toBeTruthy()

  const workerResponse = await request.post(`${API}/outsource/workers`, {
    headers: adminHeaders,
    data: {
      worker_no: `E2E-F7-${runId}`,
      nik: `F7${runId}`,
      name: `Tenaga Fase 7 ${runId}`,
      service_type_id: driverType.id,
      position: 'DRIVER',
      division: 'Operasional',
      salary_base: 5500000,
      status: 'aktif',
      join_date: `${period}-01`,
      tax_method: 'gross',
      marital_status: 'TK',
      children: 0,
      notes: 'E2E proses Fase 7 non-Amano.',
    },
  })
  expect(workerResponse.ok()).toBeTruthy()

  const workersResponse = await request.get(`${API}/outsource/workers`, { headers: adminHeaders })
  expect(workersResponse.ok()).toBeTruthy()
  const worker = (await workersResponse.json()).data.find((item) => item.worker_no === `E2E-F7-${runId}`)
  expect(worker).toBeTruthy()

  const attendanceResponse = await request.post(`${API}/outsource/attendances`, {
    headers: adminHeaders,
    data: {
      worker_id: worker.id,
      attendance_date: attendanceDate,
      clock_in: '08:00',
      clock_out: '20:00',
      approved: 0,
      approved_by: 'e2e',
      notes: 'E2E proses Fase 7 non-Amano.',
    },
  })
  expect(attendanceResponse.ok()).toBeTruthy()

  const attendancesResponse = await request.get(`${API}/outsource/attendances?period=${period}`, { headers: adminHeaders })
  expect(attendancesResponse.ok()).toBeTruthy()
  const attendance = (await attendancesResponse.json()).data.find((item) => Number(item.worker_id) === Number(worker.id) && item.attendance_date === attendanceDate)
  expect(attendance).toBeTruthy()

  const approveAttendance = await request.post(`${API}/outsource/attendances/approve`, {
    headers: adminHeaders,
    data: { ids: [attendance.id] },
  })
  expect(approveAttendance.ok()).toBeTruthy()

  const overtimeGenerate = await request.post(`${API}/outsource/overtimes/generate`, {
    headers: adminHeaders,
    data: { period_month: period },
  })
  expect(overtimeGenerate.ok()).toBeTruthy()

  const overtimesResponse = await request.get(`${API}/outsource/overtimes?period=${period}`, { headers: adminHeaders })
  expect(overtimesResponse.ok()).toBeTruthy()
  const overtimes = (await overtimesResponse.json()).data
  expect(overtimes.length).toBeGreaterThan(0)
  const overtime = overtimes.find((item) => Number(item.worker_id) === Number(worker.id)) ?? overtimes[0]

  const submitOvertime = await request.post(`${API}/outsource/approvals/submit`, {
    headers: adminHeaders,
    data: { document_type: 'overtime', document_id: overtime.id, notes: 'E2E approval lembur.' },
  })
  expect(submitOvertime.ok()).toBeTruthy()
  const overtimeApprovalId = (await submitOvertime.json()).id
  await approveCurrentStage(request, overtimeApprovalId, atasanToken, 'Atasan approve lembur.')
  await approveCurrentStage(request, overtimeApprovalId, pengurusToken, 'Pengurus approve lembur.')
  await approveCurrentStage(request, overtimeApprovalId, combenToken, 'Comben approve lembur.')
  await approveCurrentStage(request, overtimeApprovalId, pengurusToken, 'Final pengurus approve lembur.')

  const payrollGenerate = await request.post(`${API}/outsource/payrolls/generate`, {
    headers: adminHeaders,
    data: { period_month: period },
  })
  expect(payrollGenerate.ok()).toBeTruthy()

  const payrollsResponse = await request.get(`${API}/outsource/payrolls?period=${period}`, { headers: adminHeaders })
  expect(payrollsResponse.ok()).toBeTruthy()
  const payrolls = (await payrollsResponse.json()).data
  expect(payrolls.length).toBeGreaterThan(0)
  const payroll = payrolls.find((item) => Number(item.worker_id) === Number(worker.id)) ?? payrolls[0]

  const payrollDetails = await request.get(`${API}/outsource/payrolls/${payroll.id}/details`, { headers: adminHeaders })
  expect(payrollDetails.ok()).toBeTruthy()
  expect((await payrollDetails.json()).data.details.length).toBeGreaterThan(0)

  const submitPayroll = await request.post(`${API}/outsource/approvals/submit`, {
    headers: adminHeaders,
    data: { document_type: 'payroll', document_id: payroll.id, notes: 'E2E approval payroll.' },
  })
  expect(submitPayroll.ok()).toBeTruthy()
  const payrollApprovalId = (await submitPayroll.json()).id
  await approveCurrentStage(request, payrollApprovalId, atasanToken, 'Atasan approve payroll.')
  await approveCurrentStage(request, payrollApprovalId, pengurusToken, 'Pengurus approve payroll.')
  await approveCurrentStage(request, payrollApprovalId, combenToken, 'Comben approve payroll.')
  await approveCurrentStage(request, payrollApprovalId, pengurusToken, 'Final pengurus approve payroll.')

  const billingGenerate = await request.post(`${API}/outsource/billings/generate`, {
    headers: adminHeaders,
    data: { period_month: period, management_fee: 100000, tax_amount: 11000 },
  })
  expect(billingGenerate.ok()).toBeTruthy()

  const billingsResponse = await request.get(`${API}/outsource/billings`, { headers: adminHeaders })
  expect(billingsResponse.ok()).toBeTruthy()
  const billing = (await billingsResponse.json()).data.find((item) => item.period_month === period)
  expect(billing).toBeTruthy()

  const submitBilling = await request.post(`${API}/outsource/approvals/submit`, {
    headers: adminHeaders,
    data: { document_type: 'billing', document_id: billing.id, notes: 'E2E approval tagihan.' },
  })
  expect(submitBilling.ok()).toBeTruthy()
  const billingApprovalId = (await submitBilling.json()).id
  await approveCurrentStage(request, billingApprovalId, atasanToken, 'Atasan approve tagihan.')
  await approveCurrentStage(request, billingApprovalId, pengurusToken, 'Pengurus approve tagihan.')
  await approveCurrentStage(request, billingApprovalId, combenToken, 'Comben approve tagihan.')
  await approveCurrentStage(request, billingApprovalId, pengurusToken, 'Final pengurus approve tagihan.')

  const approvalsResponse = await request.get(`${API}/outsource/approvals?period=${period}`, { headers: adminHeaders })
  expect(approvalsResponse.ok()).toBeTruthy()
  const approvals = (await approvalsResponse.json()).data
  expect(approvals.some((item) => item.status === 'APPROVED')).toBeTruthy()
})
