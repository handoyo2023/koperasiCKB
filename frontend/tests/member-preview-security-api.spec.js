import { expect, test } from '@playwright/test'

const API = 'http://127.0.0.1:8000/api'

async function login(request, email, password) {
  const response = await request.post(`${API}/auth/login`, { data: { email, password } })
  expect(response.ok()).toBeTruthy()
  return (await response.json()).token
}

test('preview pinjaman admin dibatasi oleh member_id di backend dan tercatat di audit', async ({ request }) => {
  const token = await login(request, 'admin@ckb.local', 'admin123')
  const headers = { Authorization: `Bearer ${token}` }
  const loansResponse = await request.get(`${API}/loans`, { headers })
  expect(loansResponse.ok()).toBeTruthy()
  const loans = (await loansResponse.json()).data
  expect(loans.length).toBeGreaterThan(0)
  const memberId = loans[0].member_id

  for (const endpoint of ['loans', 'loan-applications', 'loan-schedules']) {
    const response = await request.get(`${API}/${endpoint}?member_id=${memberId}`, { headers })
    expect(response.ok()).toBeTruthy()
    const rows = (await response.json()).data
    if (endpoint === 'loan-schedules') {
      const loanIds = new Set(loans.filter((loan) => loan.member_id === memberId).map((loan) => loan.id))
      expect(rows.every((row) => loanIds.has(row.loan_id))).toBeTruthy()
    } else {
      expect(rows.every((row) => row.member_id === memberId)).toBeTruthy()
    }
  }

  const previewResponse = await request.post(`${API}/member-previews`, {
    headers,
    data: { member_id: memberId, module: 'loans' },
  })
  expect(previewResponse.ok()).toBeTruthy()
  expect((await previewResponse.json()).data.id).toBe(memberId)

  const auditResponse = await request.get(`${API}/audit-logs`, { headers })
  expect(auditResponse.ok()).toBeTruthy()
  expect((await auditResponse.json()).data.some((row) => row.module === 'member_preview' && row.action === 'view_as_member' && row.entity_id === memberId)).toBeTruthy()
})

test('anggota tidak dapat memakai endpoint audit preview atau membaca pinjaman anggota lain', async ({ request }) => {
  const token = await login(request, 'anggota@ckb.local', 'anggota123')
  const headers = { Authorization: `Bearer ${token}` }
  const ownResponse = await request.get(`${API}/loans`, { headers })
  expect(ownResponse.ok()).toBeTruthy()
  const ownLoans = (await ownResponse.json()).data
  const ownMemberIds = new Set(ownLoans.map((loan) => loan.member_id))

  const forcedResponse = await request.get(`${API}/loans?member_id=4`, { headers })
  expect(forcedResponse.ok()).toBeTruthy()
  const forcedLoans = (await forcedResponse.json()).data
  expect(new Set(forcedLoans.map((loan) => loan.member_id))).toEqual(ownMemberIds)

  const previewResponse = await request.post(`${API}/member-previews`, {
    headers,
    data: { member_id: 4, module: 'loans' },
  })
  expect(previewResponse.status()).toBe(403)
})
