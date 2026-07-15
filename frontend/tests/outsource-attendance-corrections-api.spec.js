import { expect, test } from '@playwright/test'

const API = 'http://127.0.0.1:8000/api'

async function apiLogin(request) {
  const response = await request.post(`${API}/auth/login`, {
    data: { email: 'admin@ckb.local', password: 'admin123' },
  })
  expect(response.ok()).toBeTruthy()
  return (await response.json()).token
}

test('kalender Indonesia 2026 memuat libur nasional aktif dan cuti bersama opsional', async ({ request }) => {
  const token = await apiLogin(request)
  const headers = { Authorization: `Bearer ${token}` }
  const response = await request.get(`${API}/outsource/holidays`, { headers })

  expect(response.ok()).toBeTruthy()
  const holidays = (await response.json()).data.filter((item) => item.holiday_date.startsWith('2026-'))
  const national = holidays.filter((item) => item.holiday_type === 'national')
  const jointLeave = holidays.filter((item) => item.holiday_type === 'joint_leave')

  expect(national).toHaveLength(17)
  expect(jointLeave).toHaveLength(8)
  expect(national.every((item) => Number(item.applies_to_overtime) === 1)).toBeTruthy()
  expect(jointLeave.every((item) => Number(item.applies_to_overtime) === 0)).toBeTruthy()
  expect(holidays.find((item) => item.holiday_date === '2026-05-01')).toMatchObject({
    name: 'Hari Buruh Internasional',
    holiday_type: 'national',
    applies_to_overtime: 1,
  })
  expect(holidays.find((item) => item.holiday_date === '2026-05-15')).toMatchObject({
    name: 'Cuti Bersama Kenaikan Yesus Kristus',
    holiday_type: 'joint_leave',
    applies_to_overtime: 0,
  })

  const overtimePeriodsResponse = await request.get(`${API}/outsource/overtimes/periods`, { headers })
  expect(overtimePeriodsResponse.ok()).toBeTruthy()
  expect(Array.isArray((await overtimePeriodsResponse.json()).data)).toBeTruthy()
})

test('staging absensi immutable, idempotent, dan koreksi memiliki approval serta revision history', async ({ request }) => {
  const runId = Date.now()
  const year = 2040 + (runId % 400)
  const month = String((Math.floor(runId / 1000) % 12) + 1).padStart(2, '0')
  const period = `${year}-${month}`
  const token = await apiLogin(request)
  const headers = { Authorization: `Bearer ${token}` }

  const serviceTypesResponse = await request.get(`${API}/outsource/service-types`, { headers })
  expect(serviceTypesResponse.ok()).toBeTruthy()
  const serviceType = (await serviceTypesResponse.json()).data[0]

  const workerNo = `STG-${runId}`
  const workerResponse = await request.post(`${API}/outsource/workers`, {
    headers,
    data: {
      worker_no: workerNo,
      nik: workerNo,
      name: `Tenaga Staging ${runId}`,
      service_type_id: serviceType.id,
      position: 'DRIVER',
      division: 'Operasional',
      salary_base: 5407000,
      status: 'aktif',
    },
  })
  expect(workerResponse.ok()).toBeTruthy()

  const workersResponse = await request.get(`${API}/outsource/workers`, { headers })
  const worker = (await workersResponse.json()).data.find((item) => item.worker_no === workerNo)
  expect(worker).toBeTruthy()

  const checksum = runId.toString(16).padStart(64, '0').slice(-64)
  const importPayload = {
    file_name: `absensi-${period}-${runId}.xlsx`,
    file_checksum: checksum,
    period_month: period,
    source_sheet: 'Sheet1',
    rows: [
      { worker_no: workerNo, attendance_date: `${period}-20`, in_label: 'IN', clock_in: '08:00:00', out_label: 'OUT', clock_out: '17:00:00', source_sheet: 'Sheet1', source_row: 1 },
      { worker_no: workerNo, attendance_date: `${period}-21`, in_label: 'IN', clock_in: '06:34:51', out_label: '-', clock_out: '-', source_sheet: 'Sheet1', source_row: 2 },
      { worker_no: `UNKNOWN-${runId}`, attendance_date: `${period}-22`, in_label: '-', clock_in: '-', out_label: 'OUT', clock_out: '18:00:00', source_sheet: 'Sheet1', source_row: 3 },
    ],
  }

  const firstImport = await request.post(`${API}/outsource/attendance-staging/import`, { headers, data: importPayload })
  expect(firstImport.status()).toBe(201)
  const firstImportData = (await firstImport.json()).data
  expect(firstImportData).toMatchObject({ idempotent: false, source_rows: 3, total_rows: 2, complete_rows: 1, exception_rows: 1, mapped_rows: 2, unmapped_rows: 0, skipped_rows: 1 })

  const repeatedImport = await request.post(`${API}/outsource/attendance-staging/import`, { headers, data: importPayload })
  expect(repeatedImport.ok()).toBeTruthy()
  expect((await repeatedImport.json()).data).toMatchObject({ batch_id: firstImportData.batch_id, idempotent: true, source_rows: 3, total_rows: 2, skipped_rows: 1 })

  const stagingResponse = await request.get(`${API}/outsource/attendance-staging?period=${period}`, { headers })
  expect(stagingResponse.ok()).toBeTruthy()
  const stagingPayload = await stagingResponse.json()
  expect(Number(stagingPayload.summary.total)).toBe(2)
  expect(Number(stagingPayload.summary.exception_rows)).toBe(1)
  const missingOut = stagingPayload.data.find((item) => Number(item.source_row) === 2)
  expect(missingOut).toMatchObject({ raw_clock_in: '06:34:51', raw_clock_out: null, punch_status: 'missing_out' })

  const correctionResponse = await request.post(`${API}/outsource/attendance-corrections`, {
    headers,
    data: {
      raw_punch_id: missingOut.id,
      worker_id: worker.id,
      revised_clock_in: '08:00:00',
      revised_clock_out: '00:00:00',
      end_next_day: true,
      reason: 'Raw OUT kosong; koreksi berdasarkan surat tugas.',
      overtime_reason: 'Membantu rumah duka direksi.',
      funding_source: 'CAR',
      evidence_reference: `SURAT-${runId}`,
    },
  })
  expect(correctionResponse.status()).toBe(201)
  const correctionId = (await correctionResponse.json()).id

  const invalidOverrideResponse = await request.put(`${API}/outsource/attendance-corrections/${correctionId}`, {
    headers,
    data: {
      worker_id: worker.id,
      revised_clock_in: '08:00:00',
      revised_clock_out: '00:00:00',
      end_next_day: true,
      paid_hours: 15,
      reason: 'Raw OUT kosong; waktu disetujui berdasarkan surat tugas rumah duka.',
    },
  })
  expect(invalidOverrideResponse.status()).toBe(422)

  const updateResponse = await request.put(`${API}/outsource/attendance-corrections/${correctionId}`, {
    headers,
    data: {
      worker_id: worker.id,
      revised_clock_in: '08:00:00',
      revised_clock_out: '00:00:00',
      end_next_day: true,
      paid_hours: 15,
      limit_override_reason: 'Penugasan khusus melewati batas normal dan disetujui direksi.',
      reason: 'Raw OUT kosong; waktu disetujui berdasarkan surat tugas rumah duka.',
      overtime_reason: 'Membantu rumah duka direksi.',
      funding_source: 'CAR',
      evidence_reference: `SURAT-${runId}`,
    },
  })
  expect(updateResponse.ok()).toBeTruthy()

  const submitResponse = await request.post(`${API}/outsource/attendance-corrections/${correctionId}/submit`, { headers, data: {} })
  expect(submitResponse.ok()).toBeTruthy()
  const approveResponse = await request.post(`${API}/outsource/attendance-corrections/${correctionId}/decision`, {
    headers,
    data: { action: 'approve', notes: 'Bukti dan alasan sesuai.' },
  })
  expect(approveResponse.ok()).toBeTruthy()

  const finalResponse = await request.get(`${API}/outsource/attendance-staging?period=${period}`, { headers })
  const finalRow = (await finalResponse.json()).data.find((item) => Number(item.source_row) === 2)
  expect(finalRow).toMatchObject({
    raw_clock_in: '06:34:51',
    raw_clock_out: null,
    revised_clock_in: '08:00:00',
    revised_clock_out: '00:00:00',
    correction_status: 'approved',
    funding_source: 'CAR',
    daily_limit_overridden: 1,
  })
  expect(Number(finalRow.revised_duration_hours)).toBe(16)
  expect(Number(finalRow.actual_hours)).toBe(16)
  expect(Number(finalRow.paid_hours)).toBe(15)

  const holidayResponse = await request.post(`${API}/outsource/holidays`, {
    headers,
    data: { holiday_date: `${period}-21`, name: `Hari libur test ${runId}`, source: 'e2e' },
  })
  expect(holidayResponse.status()).toBe(201)
  const generateResponse = await request.post(`${API}/outsource/overtimes/generate`, {
    headers,
    data: { period_month: period },
  })
  expect(generateResponse.ok()).toBeTruthy()
  expect((await generateResponse.json()).data).toMatchObject({ correction_generated: 1 })

  const overtimeResponse = await request.get(`${API}/outsource/overtimes?period=${period}`, { headers })
  expect(overtimeResponse.ok()).toBeTruthy()
  const generatedCorrection = (await overtimeResponse.json()).data.find((item) => Number(item.source_correction_id) === Number(correctionId))
  expect(generatedCorrection).toMatchObject({ source_type: 'approved_correction', daily_limit_overridden: 1, is_holiday: 1 })
  expect(Number(generatedCorrection.actual_hours)).toBe(16)
  expect(Number(generatedCorrection.paid_hours)).toBe(15)
  expect(Number(generatedCorrection.next_hours)).toBe(8)
  expect(Number(generatedCorrection.excess_hours)).toBe(7)

  const repeatedGenerate = await request.post(`${API}/outsource/overtimes/generate`, {
    headers,
    data: { period_month: period },
  })
  expect(repeatedGenerate.ok()).toBeTruthy()
  const repeatedOvertimeResponse = await request.get(`${API}/outsource/overtimes?period=${period}`, { headers })
  const repeatedRows = (await repeatedOvertimeResponse.json()).data.filter((item) => Number(item.source_correction_id) === Number(correctionId))
  expect(repeatedRows).toHaveLength(1)

  const revisionsResponse = await request.get(`${API}/outsource/attendance-corrections/${correctionId}/revisions`, { headers })
  expect(revisionsResponse.ok()).toBeTruthy()
  const revisions = (await revisionsResponse.json()).data
  expect(revisions.map((item) => item.action)).toEqual(expect.arrayContaining(['create_draft', 'update_draft', 'submit', 'approve']))
})

test('generate lembur membatasi regular 18 jam per minggu dan memindahkan sisanya ke excess', async ({ request }) => {
  const runId = Date.now()
  const period = '2098-01'
  const dates = ['2098-01-06', '2098-01-07', '2098-01-08']
  const token = await apiLogin(request)
  const headers = { Authorization: `Bearer ${token}` }
  const serviceTypes = await request.get(`${API}/outsource/service-types`, { headers })
  const serviceType = (await serviceTypes.json()).data[0]
  const workerNo = `E2E-WEEK-${runId}`

  expect((await request.post(`${API}/outsource/workers`, {
    headers,
    data: { worker_no: workerNo, nik: workerNo, name: `Weekly Limit ${runId}`, service_type_id: serviceType.id, position: 'DRIVER', division: 'Operasional', salary_base: 5407000, status: 'aktif' },
  })).ok()).toBeTruthy()
  const workers = await request.get(`${API}/outsource/workers`, { headers })
  const worker = (await workers.json()).data.find((item) => item.worker_no === workerNo)

  const imported = await request.post(`${API}/outsource/attendance-staging/import`, {
    headers,
    data: {
      file_name: `weekly-limit-${runId}.xlsx`,
      file_checksum: runId.toString(16).padStart(64, 'f').slice(-64),
      period_month: period,
      source_sheet: 'WeeklyLimit',
      rows: dates.map((attendanceDate, index) => ({ worker_no: workerNo, attendance_date: attendanceDate, in_label: 'IN', clock_in: '08:00:00', out_label: '-', clock_out: '-', source_sheet: 'WeeklyLimit', source_row: index + 1 })),
    },
  })
  expect(imported.status()).toBe(201)
  const staging = await request.get(`${API}/outsource/attendance-staging?period=${period}`, { headers })
  const rawRows = (await staging.json()).data.filter((item) => item.raw_worker_no === workerNo)
  expect(rawRows).toHaveLength(3)

  for (const [index, raw] of rawRows.entries()) {
    expect((await request.post(`${API}/outsource/holidays`, { headers, data: { holiday_date: raw.attendance_date, name: `Weekly test ${runId}-${index}`, source: 'e2e' } })).status()).toBe(201)
    const created = await request.post(`${API}/outsource/attendance-corrections`, {
      headers,
      data: { raw_punch_id: raw.id, worker_id: worker.id, revised_clock_in: '08:00:00', revised_clock_out: '16:00:00', paid_hours: 8, limit_override_reason: 'Acceptance test batas mingguan.', reason: 'Koreksi test.', overtime_reason: 'Acceptance test.', funding_source: 'CAR' },
    })
    expect(created.status()).toBe(201)
    const correctionId = (await created.json()).id
    expect((await request.post(`${API}/outsource/attendance-corrections/${correctionId}/submit`, { headers, data: {} })).ok()).toBeTruthy()
    expect((await request.post(`${API}/outsource/attendance-corrections/${correctionId}/decision`, { headers, data: { action: 'approve', notes: 'Acceptance test.' } })).ok()).toBeTruthy()
  }

  const generated = await request.post(`${API}/outsource/overtimes/generate`, { headers, data: { period_month: period } })
  expect(generated.ok()).toBeTruthy()
  const overtimeResponse = await request.get(`${API}/outsource/overtimes?period=${period}`, { headers })
  const rows = (await overtimeResponse.json()).data.filter((item) => item.worker_no === workerNo)
  expect(rows).toHaveLength(3)
  expect(rows.reduce((sum, row) => sum + Number(row.first_hours) + Number(row.next_hours), 0)).toBe(18)
  expect(rows.reduce((sum, row) => sum + Number(row.excess_hours), 0)).toBe(6)
  expect([...rows].sort((left, right) => left.overtime_date.localeCompare(right.overtime_date)).map((row) => Number(row.excess_hours))).toEqual([0, 0, 6])

  expect((await request.post(`${API}/outsource/overtimes/generate`, { headers, data: { period_month: period } })).ok()).toBeTruthy()
  const repeated = await request.get(`${API}/outsource/overtimes?period=${period}`, { headers })
  expect((await repeated.json()).data.filter((item) => item.worker_no === workerNo)).toHaveLength(3)
})
