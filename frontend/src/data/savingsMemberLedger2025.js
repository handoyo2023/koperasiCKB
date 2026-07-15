export const savingsTransactionCodes = [
  { code: 'ADJ', name: 'Penyesuaian', description: 'Transaksi penyesuaian saldo atau mutasi antar komponen.' },
  { code: 'BNG', name: 'Bunga', description: 'Bunga simpanan yang diposting pada akhir bulan.' },
  { code: 'KOR', name: 'Koreksi', description: 'Koreksi transaksi salah input atau double input.' },
  { code: 'MTK', name: 'Mutasi keluar', description: 'Mutasi keluar dari rekening simpanan.' },
  { code: 'MTM', name: 'Mutasi masuk', description: 'Mutasi masuk ke rekening simpanan.' },
  { code: 'PRD', name: 'Penarikan dana', description: 'Penarikan dana simpanan.' },
  { code: 'SAL', name: 'Saldo Awal', description: 'Saldo awal sebelum periode laporan.' },
  { code: 'SHU', name: 'Sisa Hasil Usaha', description: 'Posting sisa hasil usaha anggota.' },
  { code: 'SIM', name: 'Simpanan', description: 'Setoran simpanan pokok, wajib, atau sukarela.' },
  { code: 'TRK', name: 'Tutup rekening', description: 'Penutupan rekening simpanan anggota.' },
]

export const muamarSavingsLedger2025 = {
  source: 'Data demo Laporan Simpanan Koperasi',
  period: {
    from: '2025-01-01',
    to: '2025-12-31',
    systemFrom: '2025-01-01',
    systemTo: '2026-06-06',
    label: '1 Jan 2025 s/d 31 Des 2025',
    systemLabel: 'Antara tanggal 1 Januari 2025 sampai 6 Juni 2026',
  },
  member: {
    nik: '3237',
    memberNo: '001981',
    name: 'Raka Handaya',
    position: '',
    grade: '08',
  },
  openingBalance: {
    transactionDate: '2024-12-31',
    description: 'Saldo s/d 31 Dec 2024',
    principal: 250000,
    mandatory: 31945974,
    voluntary: 8439,
    interest: 3913877,
    balance: 36118290,
  },
  totals: {
    principal: 250000,
    mandatory: 36398926,
    voluntary: 45418,
    interest: 4494131,
    balance: 41188475,
  },
  interestRule: {
    annualRate: 0.015,
    postingCode: 'BNG',
    postingDay: 'LAST_DAY_OF_MONTH',
    effectiveTransactionDay: 'NEXT_DAY',
    formula: 'interest = round(sum(daily_balance) * annualRate / 365)',
    note: 'Transaksi tanggal berjalan mulai mempengaruhi bunga pada H+1. Februari memakai tanggal akhir bulan: 28 atau 29.',
  },
  rows: [
    { transactionDate: '2024-12-31', displayDate: '31 Des 24', kode: '', sandi: 'SAL', description: 'Saldo s/d 31 Dec 2024', principal: 250000, mandatory: 31945974, voluntary: 8439, interest: 3913877, balance: 36118290 },
    { transactionDate: '2025-01-24', displayDate: '24 Jan 25', kode: '01', sandi: 'SIM', description: 'Simpanan', principal: 0, mandatory: 150000, voluntary: 0, interest: 0, balance: 36268290 },
    { transactionDate: '2025-01-31', displayDate: '31 Jan 25', kode: '01', sandi: 'BNG', description: 'Bunga', principal: 0, mandatory: 0, voluntary: 0, interest: 46057, balance: 36314347 },
    { transactionDate: '2025-02-25', displayDate: '25 Feb 25', kode: '01', sandi: 'SIM', description: 'Simpanan', principal: 0, mandatory: 150000, voluntary: 0, interest: 0, balance: 36464347 },
    { transactionDate: '2025-02-28', displayDate: '28 Feb 25', kode: '01', sandi: 'BNG', description: 'Bunga', principal: 0, mandatory: 0, voluntary: 0, interest: 41805, balance: 36506152 },
    { transactionDate: '2025-03-25', displayDate: '25 Mar 25', kode: '01', sandi: 'SIM', description: 'Simpanan', principal: 0, mandatory: 150000, voluntary: 0, interest: 0, balance: 36656152 },
    { transactionDate: '2025-03-31', displayDate: '31 Mar 25', kode: '01', sandi: 'BNG', description: 'Bunga', principal: 0, mandatory: 0, voluntary: 0, interest: 46545, balance: 36702697 },
    { transactionDate: '2025-04-17', displayDate: '17 Apr 25', kode: '01', sandi: 'SIM', description: 'Simp SR', principal: 0, mandatory: 0, voluntary: 6000000, interest: 0, balance: 42702697 },
    { transactionDate: '2025-04-24', displayDate: '24 Apr 25', kode: '01', sandi: 'PRD', description: 'Penarikan Simp SR', principal: 0, mandatory: 0, voluntary: -6000000, interest: 0, balance: 36702697 },
    { transactionDate: '2025-04-25', displayDate: '25 Apr 25', kode: '01', sandi: 'SIM', description: 'Simpanan', principal: 0, mandatory: 150000, voluntary: 0, interest: 0, balance: 36852697 },
    { transactionDate: '2025-04-30', displayDate: '30 Apr 25', kode: '01', sandi: 'BNG', description: 'Bunga', principal: 0, mandatory: 0, voluntary: 0, interest: 47006, balance: 36899703 },
    { transactionDate: '2025-05-23', displayDate: '23 Mei 25', kode: '01', sandi: 'SIM', description: 'Simpanan', principal: 0, mandatory: 150000, voluntary: 0, interest: 0, balance: 37049703 },
    { transactionDate: '2025-05-31', displayDate: '31 Mei 25', kode: '01', sandi: 'BNG', description: 'Bunga', principal: 0, mandatory: 0, voluntary: 0, interest: 47059, balance: 37096762 },
    { transactionDate: '2025-06-25', displayDate: '25 Jun 25', kode: '01', sandi: 'SIM', description: 'Simpanan', principal: 0, mandatory: 150000, voluntary: 0, interest: 0, balance: 37246762 },
    { transactionDate: '2025-06-30', displayDate: '30 Jun 25', kode: '01', sandi: 'BNG', description: 'Bunga', principal: 0, mandatory: 0, voluntary: 0, interest: 45766, balance: 37292528 },
    { transactionDate: '2025-07-05', displayDate: '5 Jul 25', kode: '01', sandi: 'SHU', description: 'SHU Jasa Modal 2024', principal: 0, mandatory: 0, voluntary: 3789931, interest: 0, balance: 41082459 },
    { transactionDate: '2025-07-05', displayDate: '5 Jul 25', kode: '01', sandi: 'ADJ', description: 'Pajak SHU -- UU HPP No. 7 Th 2021 (Psl 4 ay 3.i)', principal: 0, mandatory: 0, voluntary: 0, interest: 0, balance: 41082459 },
    { transactionDate: '2025-07-05', displayDate: '5 Jul 25', kode: '01', sandi: 'ADJ', description: 'Mutasi ke Simp. Wajib = 70% x SHU2024 Jasa Modal (RAT 2024)', principal: 0, mandatory: 2652952, voluntary: -2652952, interest: 0, balance: 41082459 },
    { transactionDate: '2025-07-10', displayDate: '10 Jul 25', kode: '01', sandi: 'PRD', description: 'Penarikan Simp SR', principal: 0, mandatory: 0, voluntary: -1100000, interest: 0, balance: 39982459 },
    { transactionDate: '2025-07-25', displayDate: '25 Jul 25', kode: '01', sandi: 'SIM', description: 'Simpanan', principal: 0, mandatory: 150000, voluntary: 0, interest: 0, balance: 40132459 },
    { transactionDate: '2025-07-31', displayDate: '31 Jul 25', kode: '01', sandi: 'BNG', description: 'Bunga', principal: 0, mandatory: 0, voluntary: 0, interest: 50648, balance: 40183107 },
    { transactionDate: '2025-08-25', displayDate: '25 Agu 25', kode: '01', sandi: 'SIM', description: 'Simpanan', principal: 0, mandatory: 150000, voluntary: 0, interest: 0, balance: 40333107 },
    { transactionDate: '2025-08-25', displayDate: '25 Agu 25', kode: '01', sandi: 'SIM', description: 'Simpanan', principal: 0, mandatory: 150000, voluntary: 0, interest: 0, balance: 40483107 },
    { transactionDate: '2025-08-25', displayDate: '25 Agu 25', kode: '01', sandi: 'KOR', description: 'Koreksi double input Simp Wajib Juli 2025 (25-08-2025)', principal: 0, mandatory: -150000, voluntary: 0, interest: 0, balance: 40333107 },
    { transactionDate: '2025-08-31', displayDate: '31 Agu 25', kode: '01', sandi: 'BNG', description: 'Bunga', principal: 0, mandatory: 0, voluntary: 0, interest: 51229, balance: 40384336 },
    { transactionDate: '2025-09-25', displayDate: '25 Sep 25', kode: '01', sandi: 'SIM', description: 'Simpanan', principal: 0, mandatory: 150000, voluntary: 0, interest: 0, balance: 40534336 },
    { transactionDate: '2025-09-30', displayDate: '30 Sep 25', kode: '01', sandi: 'BNG', description: 'Bunga', principal: 0, mandatory: 0, voluntary: 0, interest: 49820, balance: 40584156 },
    { transactionDate: '2025-10-24', displayDate: '24 Okt 25', kode: '01', sandi: 'SIM', description: 'Simpanan', principal: 0, mandatory: 150000, voluntary: 0, interest: 0, balance: 40734156 },
    { transactionDate: '2025-10-31', displayDate: '31 Okt 25', kode: '01', sandi: 'BNG', description: 'Bunga', principal: 0, mandatory: 0, voluntary: 0, interest: 51746, balance: 40785902 },
    { transactionDate: '2025-11-25', displayDate: '25 Nov 25', kode: '01', sandi: 'SIM', description: 'Simpanan', principal: 0, mandatory: 150000, voluntary: 0, interest: 0, balance: 40935902 },
    { transactionDate: '2025-11-30', displayDate: '30 Nov 25', kode: '01', sandi: 'BNG', description: 'Bunga', principal: 0, mandatory: 0, voluntary: 0, interest: 50314, balance: 40986216 },
    { transactionDate: '2025-12-24', displayDate: '24 Des 25', kode: '01', sandi: 'SIM', description: 'Simpanan', principal: 0, mandatory: 150000, voluntary: 0, interest: 0, balance: 41136216 },
    { transactionDate: '2025-12-31', displayDate: '31 Des 25', kode: '01', sandi: 'BNG', description: 'Bunga', principal: 0, mandatory: 0, voluntary: 0, interest: 52259, balance: 41188475 },
  ],
}

export function calculateSavingsLedgerTotals(rows) {
  return rows.reduce((totals, row) => ({
    principal: totals.principal + Number(row.principal || 0),
    mandatory: totals.mandatory + Number(row.mandatory || 0),
    voluntary: totals.voluntary + Number(row.voluntary || 0),
    interest: totals.interest + Number(row.interest || 0),
    balance: Number(row.balance || totals.balance),
  }), {
    principal: 0,
    mandatory: 0,
    voluntary: 0,
    interest: 0,
    balance: 0,
  })
}

export const muamarSavingsLedger2025ComputedTotals = calculateSavingsLedgerTotals(muamarSavingsLedger2025.rows)

function parseDate(value) {
  const [year, month, day] = String(value).split('-').map(Number)
  return new Date(year, month - 1, day)
}

function toDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(date, days) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function getLastDayOfMonth(year, month) {
  return new Date(year, month, 0).getDate()
}

export function getInterestPostingDate(year, month) {
  return `${year}-${String(month).padStart(2, '0')}-${String(getLastDayOfMonth(year, month)).padStart(2, '0')}`
}

export function getLedgerRowsBeforeMonth(rows, year, month) {
  const monthStart = `${year}-${String(month).padStart(2, '0')}-01`
  return rows.filter((row) => row.transactionDate < monthStart)
}

export function getLedgerRowsForMonth(rows, year, month, { includeInterest = false } = {}) {
  const prefix = `${year}-${String(month).padStart(2, '0')}-`
  return rows.filter((row) => row.transactionDate.startsWith(prefix) && (includeInterest || row.sandi !== 'BNG'))
}

export function getBalanceBeforeMonth(rows, year, month) {
  const previousRows = getLedgerRowsBeforeMonth(rows, year, month)
  if (!previousRows.length) {
    return 0
  }
  return Number(previousRows[previousRows.length - 1].balance || 0)
}

export function getRowNetAmount(row) {
  return Number(row.principal || 0)
    + Number(row.mandatory || 0)
    + Number(row.voluntary || 0)
    + Number(row.interest || 0)
}

export function calculateMonthlyDailyBalanceInterest(rows, {
  year,
  month,
  annualRate = 0.015,
  openingBalance = getBalanceBeforeMonth(rows, year, month),
  includeInterestRows = false,
} = {}) {
  const daysInMonth = getLastDayOfMonth(year, month)
  const monthRows = getLedgerRowsForMonth(rows, year, month, { includeInterest: includeInterestRows })
  const effectiveMutations = new Map()

  monthRows.forEach((row) => {
    const effectiveDate = toDateKey(addDays(parseDate(row.transactionDate), 1))
    const amount = getRowNetAmount(row)
    effectiveMutations.set(effectiveDate, (effectiveMutations.get(effectiveDate) || 0) + amount)
  })

  let runningBalance = Number(openingBalance || 0)
  let dailyBalanceTotal = 0
  const dailyRows = []

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    runningBalance += Number(effectiveMutations.get(dateKey) || 0)
    dailyBalanceTotal += runningBalance
    dailyRows.push({
      date: dateKey,
      balance: runningBalance,
      mutation: Number(effectiveMutations.get(dateKey) || 0),
    })
  }

  const averageDailyBalance = dailyBalanceTotal / daysInMonth
  const interest = Math.round((dailyBalanceTotal * Number(annualRate || 0)) / 365)

  return {
    year,
    month,
    postingDate: getInterestPostingDate(year, month),
    annualRate,
    openingBalance,
    daysInMonth,
    dailyBalanceTotal,
    averageDailyBalance,
    interest,
    dailyRows,
  }
}

export function buildInterestPreviewFromLedger(ledger, year) {
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1
    const calculated = calculateMonthlyDailyBalanceInterest(ledger.rows, {
      year,
      month,
      annualRate: ledger.interestRule.annualRate,
    })
    const posted = ledger.rows.find((row) => row.sandi === 'BNG' && row.transactionDate === calculated.postingDate)
    return {
      ...calculated,
      postedInterest: Number(posted?.interest || 0),
      difference: calculated.interest - Number(posted?.interest || 0),
      postedBalance: posted?.balance ?? null,
    }
  })
}

export const muamarSavingsInterestPreview2025 = buildInterestPreviewFromLedger(muamarSavingsLedger2025, 2025)

export const muamarSavingsInterestValidation2025 = {
  targetMonths: [
    { month: 1, expected: 46057 },
    { month: 2, expected: 41805 },
    { month: 3, expected: 46545 },
  ].map((target) => {
    const preview = muamarSavingsInterestPreview2025.find((row) => row.month === target.month)
    return {
      ...target,
      calculated: preview?.interest ?? 0,
      matched: Number(preview?.interest ?? 0) === target.expected,
      postingDate: preview?.postingDate ?? '',
    }
  }),
  tolerance: 1,
  maxAbsoluteDifference: Math.max(...muamarSavingsInterestPreview2025.map((row) => Math.abs(row.difference))),
}
