import { expect, test } from '@playwright/test'
import {
  calculateMonthlyDailyBalanceInterest,
  getInterestPostingDate,
  muamarSavingsLedger2025,
} from '../src/data/savingsMemberLedger2025.js'
import {
  buildSavingsLedgerCsv,
  buildSavingsLedgerPrintHtml,
  buildSavingsOperationalReports,
} from '../src/data/savingsLedgerReports.js'

test('rule bunga ledger cocok dengan laporan dan kalender kabisat', () => {
  const january = calculateMonthlyDailyBalanceInterest(muamarSavingsLedger2025.rows, { year: 2025, month: 1 })
  const february = calculateMonthlyDailyBalanceInterest(muamarSavingsLedger2025.rows, { year: 2025, month: 2 })
  const march = calculateMonthlyDailyBalanceInterest(muamarSavingsLedger2025.rows, { year: 2025, month: 3 })

  expect(january.interest).toBe(46057)
  expect(february.interest).toBe(41805)
  expect(march.interest).toBe(46545)
  expect(february.postingDate).toBe('2025-02-28')
  expect(getInterestPostingDate(2024, 2)).toBe('2024-02-29')
})

test('export, print, dan laporan operasional memakai total grid yang sama', () => {
  const period = muamarSavingsLedger2025.period
  const rows = muamarSavingsLedger2025.rows
  const csv = buildSavingsLedgerCsv(muamarSavingsLedger2025, rows, period)
  const html = buildSavingsLedgerPrintHtml(muamarSavingsLedger2025, rows, period, [])
  const reports = buildSavingsOperationalReports(muamarSavingsLedger2025, rows, [])

  expect(csv).toContain('"MUAMAR HANDOYO"')
  expect(csv).toContain('"TOTAL"')
  expect(csv).toContain('"41188475"')
  expect(html).toContain('Laporan Simpanan Koperasi')
  expect(html).toContain('41.188.475')
  expect(reports.memberBalances[0].balance).toBe(41188475)
  expect(reports.corrections).toHaveLength(1)
  expect(reports.reversals).toHaveLength(0)
})
