function csvValue(value) {
  const text = String(value ?? '')
  return `"${text.replaceAll('"', '""')}"`
}

function formatNumber(value) {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number(value || 0))
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

export function calculateLedgerReportTotals(rows) {
  if (!rows.length) {
    return { principal: 0, mandatory: 0, voluntary: 0, interest: 0, balance: 0 }
  }

  return rows.reduce((totals, row) => ({
    principal: totals.principal + Number(row.principal || 0),
    mandatory: totals.mandatory + Number(row.mandatory || 0),
    voluntary: totals.voluntary + Number(row.voluntary || 0),
    interest: totals.interest + Number(row.interest || 0),
    balance: Number(row.balance || totals.balance),
  }), { principal: 0, mandatory: 0, voluntary: 0, interest: 0, balance: 0 })
}

export function buildSavingsLedgerCsv(ledger, rows, period) {
  const totals = calculateLedgerReportTotals(rows)
  const metadata = [
    ['Nama', ledger.member.name],
    ['No Anggota', ledger.member.memberNo],
    ['NIK', ledger.member.nik],
    ['Periode', `${period.from} s/d ${period.to}`],
  ]
  const headers = ['Tanggal', 'Kode', 'Sandi', 'Keterangan', 'Pokok', 'Wajib', 'Sukarela', 'Bunga', 'Saldo']
  const lines = [
    ...metadata.map((row) => row.map(csvValue).join(',')),
    '',
    headers.map(csvValue).join(','),
    ...rows.map((row) => [
      row.transactionDate,
      row.kode,
      row.sandi,
      row.description,
      row.principal,
      row.mandatory,
      row.voluntary,
      row.interest,
      row.balance,
    ].map(csvValue).join(',')),
    ['TOTAL', '', '', '', totals.principal, totals.mandatory, totals.voluntary, totals.interest, totals.balance].map(csvValue).join(','),
  ]

  return `\uFEFF${lines.join('\r\n')}`
}

export function downloadCsv(filename, csv) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function buildSavingsLedgerPrintHtml(ledger, rows, period, transactionCodes) {
  const totals = calculateLedgerReportTotals(rows)
  const bodyRows = rows.map((row) => `
    <tr>
      <td>${escapeHtml(row.transactionDate)}</td>
      <td>${escapeHtml(row.kode || '-')}</td>
      <td>${escapeHtml(row.sandi)}</td>
      <td>${escapeHtml(row.description)}</td>
      <td class="number">${formatNumber(row.principal)}</td>
      <td class="number">${formatNumber(row.mandatory)}</td>
      <td class="number">${formatNumber(row.voluntary)}</td>
      <td class="number">${formatNumber(row.interest)}</td>
      <td class="number">${formatNumber(row.balance)}</td>
    </tr>
  `).join('')
  const codeRows = transactionCodes.map((item) => `<span><strong>${escapeHtml(item.code)}</strong> ${escapeHtml(item.name)}</span>`).join('')

  return `<!doctype html>
  <html lang="id">
    <head>
      <meta charset="utf-8">
      <title>Laporan Simpanan ${escapeHtml(ledger.member.memberNo)}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 24px; color: #172554; font-size: 11px; }
        h1 { margin: 0 0 6px; font-size: 20px; }
        .meta { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px 24px; margin: 16px 0; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #cbd5e1; padding: 5px; }
        th { background: #eff6ff; text-align: left; }
        .number { text-align: right; }
        tfoot td { font-weight: bold; background: #f8fafc; }
        .codes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px 16px; margin-top: 16px; }
        @media print { body { margin: 8mm; } }
      </style>
    </head>
    <body>
      <h1>Laporan Simpanan Koperasi</h1>
      <div class="meta">
        <span><strong>Nama:</strong> ${escapeHtml(ledger.member.name)}</span>
        <span><strong>No Anggota:</strong> ${escapeHtml(ledger.member.memberNo)}</span>
        <span><strong>NIK:</strong> ${escapeHtml(ledger.member.nik)}</span>
        <span><strong>Periode:</strong> ${escapeHtml(period.from)} s/d ${escapeHtml(period.to)}</span>
      </div>
      <table>
        <thead><tr><th>Tanggal</th><th>Kode</th><th>Sandi</th><th>Keterangan</th><th>Pokok</th><th>Wajib</th><th>Sukarela</th><th>Bunga</th><th>Saldo</th></tr></thead>
        <tbody>${bodyRows}</tbody>
        <tfoot><tr><td colspan="4">TOTAL</td><td class="number">${formatNumber(totals.principal)}</td><td class="number">${formatNumber(totals.mandatory)}</td><td class="number">${formatNumber(totals.voluntary)}</td><td class="number">${formatNumber(totals.interest)}</td><td class="number">${formatNumber(totals.balance)}</td></tr></tfoot>
      </table>
      <div class="codes">${codeRows}</div>
      <script>window.onload = () => window.print()</script>
    </body>
  </html>`
}

export function openSavingsLedgerPrint(ledger, rows, period, transactionCodes) {
  const popup = window.open('', '_blank', 'width=1200,height=800')
  if (!popup) {
    return false
  }
  popup.document.write(buildSavingsLedgerPrintHtml(ledger, rows, period, transactionCodes))
  popup.document.close()
  return true
}

export function buildSavingsOperationalReports(ledger, rows, interestRows) {
  const totals = calculateLedgerReportTotals(rows)
  return {
    memberBalances: [{ ...ledger.member, ...totals }],
    interest: interestRows.map((row) => ({
      postingDate: row.postingDate,
      calculated: row.interest,
      posted: row.postedInterest,
      difference: row.difference,
    })),
    corrections: rows.filter((row) => row.sandi === 'KOR'),
    reversals: rows.filter((row) => row.reversedAt || row.reversalNotes),
  }
}
