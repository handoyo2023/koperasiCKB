import { expect, test } from '@playwright/test'

const API = 'http://127.0.0.1:8000/api'

async function apiLogin(request) {
  const response = await request.post(`${API}/auth/login`, {
    data: { email: 'admin@ckb.local', password: 'admin123' },
  })
  expect(response.ok()).toBeTruthy()
  return (await response.json()).token
}

test('rincian lembur menjadi history acuan absensi tanpa menebak ID konflik', async ({ request }) => {
  const runId = Date.now()
  const year = 2060 + (runId % 30)
  const month = String((Math.floor(runId / 1000) % 12) + 1).padStart(2, '0')
  const period = `${year}-${month}`
  const token = await apiLogin(request)
  const headers = { Authorization: `Bearer ${token}` }

  const serviceTypes = await request.get(`${API}/outsource/service-types`, { headers })
  const serviceType = (await serviceTypes.json()).data[0]
  const safeWorkerNo = `REF-${runId}`
  const conflictWorkerNo = `CON-${runId}`
  const inactiveWorkerNo = `INA-${runId}`
  for (const workerNo of [safeWorkerNo, conflictWorkerNo]) {
    const response = await request.post(`${API}/outsource/workers`, {
      headers,
      data: {
        worker_no: workerNo,
        nik: workerNo,
        name: `Perlu Mapping Nama - ${workerNo}`,
        service_type_id: serviceType.id,
        position: 'Staff',
        division: 'Outsource CKB DM',
        salary_base: 5000000,
        status: 'aktif',
      },
    })
    expect(response.ok()).toBeTruthy()
  }
  const inactiveWorkerResponse = await request.post(`${API}/outsource/workers`, {
    headers,
    data: {
      worker_no: inactiveWorkerNo,
      nik: inactiveWorkerNo,
      name: `Tenaga Nonaktif ${runId}`,
      service_type_id: serviceType.id,
      position: 'Staff',
      division: 'Outsource CKB DM',
      salary_base: 5000000,
      status: 'nonaktif',
    },
  })
  expect(inactiveWorkerResponse.ok()).toBeTruthy()

  const stagingImport = await request.post(`${API}/outsource/attendance-staging/import`, {
    headers,
    data: {
      file_name: `reference-attendance-${runId}.xlsx`,
      file_checksum: runId.toString(16).padStart(64, 'a').slice(-64),
      period_month: period,
      source_sheet: 'Sheet1',
      rows: [
        {
          worker_no: safeWorkerNo,
          attendance_date: `${period}-10`,
          in_label: 'IN',
          clock_in: '08:00:00',
          out_label: 'OUT',
          clock_out: '17:00:00',
          source_sheet: 'Sheet1',
          source_row: 10,
        },
        {
          worker_no: inactiveWorkerNo,
          attendance_date: `${period}-10`,
          in_label: 'IN',
          clock_in: '08:00:00',
          out_label: 'OUT',
          clock_out: '17:00:00',
          source_sheet: 'Sheet1',
          source_row: 11,
        },
      ],
    },
  })
  expect(stagingImport.status()).toBe(201)
  expect((await stagingImport.json()).data).toMatchObject({ source_rows: 2, total_rows: 1, mapped_rows: 1, skipped_rows: 1 })
  const stagingRowsResponse = await request.get(`${API}/outsource/attendance-staging?period=${period}`, { headers })
  const stagingRows = (await stagingRowsResponse.json()).data
  expect(stagingRows.find((item) => item.raw_worker_no === inactiveWorkerNo)).toBeUndefined()

  const detail = (sourceRow, sourceName, workerNo, overtimeDate) => ({
    source_sheet: 'RINCIAN TEST',
    source_row: sourceRow,
    sequence_no: sourceRow,
    source_name: sourceName,
    raw_worker_no: workerNo,
    salary_base: 5000000,
    position: 'Staff',
    overtime_date: overtimeDate,
    day_flag: 'B',
    start_time: '17:00:00',
    end_time: '19:00:00',
    actual_hours: 2,
    paid_hours: 2,
    funding_source: 'CKB',
  })
  const reviewPayload = {
    file_name: `reference-overtime-${runId}.xlsx`,
    file_checksum: runId.toString(16).padStart(64, 'b').slice(-64),
    period_month: period,
    recipients: [{ source_row: 1, sequence_no: 1, source_name: 'Nama Rincian Final', accepted_amount: 100000 }],
    identities: [
      { source_sheet: 'RINCIAN TEST', name_row: 10, id_row: 10, source_name: 'Nama Rincian Final', raw_worker_no: safeWorkerNo, salary_base: 5000000, position: 'Staff' },
      { source_sheet: 'RINCIAN TEST', name_row: 30, id_row: 30, source_name: 'Kandidat Satu', raw_worker_no: conflictWorkerNo, salary_base: 5000000, position: 'Staff' },
      { source_sheet: 'RINCIAN TEST', name_row: 31, id_row: 31, source_name: 'Kandidat Dua', raw_worker_no: conflictWorkerNo, salary_base: 5000000, position: 'Staff' },
      { source_sheet: 'RINCIAN TEST', name_row: 40, id_row: null, source_name: 'Tanpa Nomor', raw_worker_no: '', salary_base: 5000000, position: 'Staff' },
    ],
    details: [
      detail(10, 'Nama Rincian Final', safeWorkerNo, `${period}-10`),
      detail(20, 'Nama Rincian Final', safeWorkerNo, `${period}-11`),
      detail(30, 'Kandidat Satu', conflictWorkerNo, `${period}-10`),
      detail(31, 'Kandidat Dua', conflictWorkerNo, `${period}-10`),
      detail(40, 'Tanpa Nomor', '', `${period}-10`),
    ],
    totals: { accepted: 100000 },
  }

  const firstImport = await request.post(`${API}/outsource/overtime-review/import`, { headers, data: reviewPayload })
  expect(firstImport.status()).toBe(201)
  expect((await firstImport.json()).data.attendance_reference).toMatchObject({
    detail_rows: 5,
    identity_confirmed: 1,
    matched: 1,
    raw_not_found: 1,
    identity_conflict: 2,
    missing_worker_no: 1,
  })

  const repeatedImport = await request.post(`${API}/outsource/overtime-review/import`, { headers, data: reviewPayload })
  expect(repeatedImport.ok()).toBeTruthy()
  expect((await repeatedImport.json()).data).toMatchObject({ idempotent: true })

  const reconcile = await request.post(`${API}/outsource/attendance-reference-history/reconcile`, {
    headers,
    data: { period_month: period },
  })
  expect(reconcile.ok()).toBeTruthy()
  expect((await reconcile.json()).data).toMatchObject({ matched: 1, identity_conflict: 2 })

  const historyResponse = await request.get(`${API}/outsource/attendance-reference-history?period=${period}`, { headers })
  expect(historyResponse.ok()).toBeTruthy()
  const history = await historyResponse.json()
  expect(history.data).toHaveLength(5)
  expect(history.summary).toMatchObject({ matched: 1, raw_not_found: 1, identity_conflict: 2, missing_worker_no: 1 })
  expect(history.data.find((item) => item.reference_status === 'matched')).toMatchObject({
    raw_worker_no: safeWorkerNo,
    source_name: 'Nama Rincian Final',
    attendance_sheet: 'Sheet1',
    attendance_row: 10,
  })

  const workers = await request.get(`${API}/outsource/workers`, { headers })
  const safeWorker = (await workers.json()).data.find((item) => item.worker_no === safeWorkerNo)
  expect(safeWorker.name).toBe('Nama Rincian Final')
  const conflictWorker = (await workers.json()).data.find((item) => item.worker_no === conflictWorkerNo)
  expect(conflictWorker.name).toBe(`Perlu Mapping Nama - ${conflictWorkerNo}`)

  const overrideResponse = await request.post(`${API}/outsource/overtime-review/identity-overrides`, {
    headers,
    data: {
      period_month: period,
      source_sheet: 'RINCIAN TEST',
      name_row: 31,
      revised_worker_no: inactiveWorkerNo,
      reason: 'Konfirmasi sementara acceptance test.',
    },
  })
  expect(overrideResponse.ok()).toBeTruthy()
  expect((await overrideResponse.json()).data).toMatchObject({ active_overrides: 1, worker_reactivated: 1, identity_conflict: 0 })

  const restoreResponse = await request.post(`${API}/outsource/attendance-staging/restore-worker`, {
    headers,
    data: {
      period_month: period,
      worker_no: inactiveWorkerNo,
      rows: [{
        worker_no: inactiveWorkerNo,
        attendance_date: `${period}-10`,
        in_label: 'IN',
        clock_in: '08:00:00',
        out_label: 'OUT',
        clock_out: '17:00:00',
        source_sheet: 'Sheet1',
        source_row: 11,
      }],
    },
  })
  expect(restoreResponse.ok()).toBeTruthy()
  expect((await restoreResponse.json()).data).toMatchObject({ worker_no: inactiveWorkerNo, restored_rows: 1 })

  const finalReconcile = await request.post(`${API}/outsource/attendance-reference-history/reconcile`, {
    headers,
    data: { period_month: period },
  })
  expect(finalReconcile.ok()).toBeTruthy()
  expect((await finalReconcile.json()).data).toMatchObject({ matched: 2, raw_not_found: 2, identity_conflict: 0 })

  const finalHistoryResponse = await request.get(`${API}/outsource/attendance-reference-history?period=${period}`, { headers })
  const finalHistory = await finalHistoryResponse.json()
  expect(finalHistory.overrides).toHaveLength(1)
  expect(finalHistory.data.find((item) => item.source_name === 'Kandidat Dua')).toMatchObject({
    raw_worker_no: conflictWorkerNo,
    resolved_worker_no: inactiveWorkerNo,
    reference_status: 'matched',
    attendance_row: 11,
  })

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const materializeResponse = await request.post(`${API}/outsource/attendance-reference-history/materialize-corrections`, {
      headers,
      data: { period_month: period },
    })
    expect(materializeResponse.ok()).toBeTruthy()
    expect((await materializeResponse.json()).data).toMatchObject({ total: 5, reconciled: 2, needs_review: 3 })
  }

  const correctionHistoryResponse = await request.get(`${API}/outsource/attendance-reference-history?period=${period}`, { headers })
  const correctionHistory = await correctionHistoryResponse.json()
  expect(correctionHistory.reconciliation_correction_summary).toMatchObject({ reconciled: 2, needs_review: 3 })
  expect(correctionHistory.data.find((item) => item.source_name === 'Kandidat Dua')).toMatchObject({
    reconciliation_correction_status: 'reconciled',
    reconciliation_evidence_reference: 'RINCIAN TEST!31',
  })

  const finalWorkers = await request.get(`${API}/outsource/workers`, { headers })
  const revisedWorker = (await finalWorkers.json()).data.find((item) => item.worker_no === inactiveWorkerNo)
  expect(revisedWorker).toMatchObject({ name: 'Kandidat Dua', status: 'aktif' })
})
