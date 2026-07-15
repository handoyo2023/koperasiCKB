import { expect, test } from '@playwright/test'

const API = 'http://127.0.0.1:8000/api'

async function apiLogin(request, email, password) {
  const response = await request.post(`${API}/auth/login`, {
    data: { email, password },
  })
  expect(response.ok()).toBeTruthy()
  return (await response.json()).token
}

test('fase 6: anggota checkout produk dan admin memproses pesanan', async ({ page, request }) => {
  const uniqueName = `Produk Fase 6 ${Date.now()}`
  const adminToken = await apiLogin(request, 'admin@ckb.local', 'admin123')
  await request.put(`${API}/payment-settings`, {
    headers: { Authorization: `Bearer ${adminToken}` },
    data: {
      transfer_enabled: 1,
      unique_code_enabled: 1,
      bank_name: 'Bank Test',
      account_no: '1234567890',
      account_name: 'Koperasi Test',
      branch: 'Kantor Test',
      instructions: 'Transfer sesuai nominal sampai kode unik.',
    },
  })
  const createProduct = await request.post(`${API}/products`, {
    headers: { Authorization: `Bearer ${adminToken}` },
    data: {
      sku: `F6-${Date.now()}`,
      name: uniqueName,
      category: 'Buah Segar',
      price: 45000,
      stock: 6,
      minimum_stock: 2,
      unit: 'paket',
      status: 'Tayang',
      is_active: 1,
      image: '/images/pasar-murah-ckb.jpg',
      description: 'Produk khusus untuk test checkout fase 6.',
    },
  })
  expect(createProduct.ok()).toBeTruthy()

  await page.goto('/login')
  await page.getByLabel('Email').fill('anggota@ckb.local')
  await page.getByLabel('Password').fill('anggota123')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/member\/dashboard/)

  await page.goto('/member/produk')
  await page.getByPlaceholder('Cari produk').fill(uniqueName)
  const productCard = page.locator('article').filter({ hasText: uniqueName }).first()
  await expect(productCard).toBeVisible()
  await productCard.getByRole('button', { name: 'Pilih' }).click()
  await page.locator('aside').getByRole('combobox').nth(1).selectOption('Transfer')
  await expect(page.getByText('Transfer ke Bank Test')).toBeVisible()
  await page.getByText('Ajukan cicilan/pinjaman untuk pesanan ini').click()
  await page.getByPlaceholder('Uang muka').fill('10000')
  await page.getByPlaceholder('Margin/bunga %').fill('1')
  await expect(page.getByText('Pokok pembiayaan')).toBeVisible()
  await page.getByPlaceholder('No. HP konfirmasi').fill('081299990001')
  await page.getByPlaceholder('Catatan pesanan').fill('Diambil setelah jam makan siang.')
  await page.getByRole('button', { name: 'Checkout Pesanan' }).click()
  await expect(page.getByText('Pesanan berhasil dibuat.')).toBeVisible()

  await page.goto('/member/pesanan')
  const memberOrderCard = page.locator('article').filter({ hasText: uniqueName }).first()
  await expect(memberOrderCard).toBeVisible()
  await expect(memberOrderCard.getByText('Diajukan').first()).toBeVisible()
  await expect(memberOrderCard.getByText('Kode unik:')).toBeVisible()
  await expect(memberOrderCard.getByText('Ongkir internal')).not.toBeVisible()
  await expect(memberOrderCard.getByText('Pengajuan cicilan: Diajukan')).toBeVisible()
  await memberOrderCard.getByLabel('Upload bukti transfer').setInputFiles('public/images/pasar-murah-ckb.jpg')
  await memberOrderCard.getByRole('button', { name: 'Kirim Bukti Transfer' }).click()
  await expect(page.getByText('Bukti transfer berhasil diupload.')).toBeVisible()

  await page.getByRole('button', { name: 'Logout' }).click()
  await page.goto('/login')
  await page.getByLabel('Email').fill('admin@ckb.local')
  await page.getByLabel('Password').fill('admin123')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/admin/)

  await page.goto('/admin/pesanan')
  const orderCard = page.locator('article').filter({ hasText: uniqueName }).first()
  await expect(orderCard).toBeVisible()
  await expect(orderCard.getByText('081299990001')).toBeVisible()
  await expect(orderCard.getByText('Bukti transfer', { exact: true })).toBeVisible()
  await orderCard.locator('select').filter({ hasText: 'Ongkir' }).first().selectOption('Ongkir')
  await orderCard.locator('input[value="Biaya kirim"]').first().fill('Ongkir internal')
  await orderCard.getByPlaceholder('Nominal').first().fill('15000')
  await orderCard.locator('select').filter({ hasText: 'Administrasi' }).nth(1).selectOption('STNK')
  await orderCard.locator('input[value="Biaya pengurusan STNK"]').first().fill('Pengurusan STNK')
  await orderCard.getByPlaceholder('Nominal').nth(1).fill('250000')
  await orderCard.getByRole('button', { name: 'Simpan Biaya' }).click()
  await expect(page.getByText('Biaya tambahan berhasil disimpan.')).toBeVisible()
  await expect(orderCard.getByText('Pengurusan STNK')).toBeVisible()
  await orderCard.getByRole('button', { name: 'Setujui Cicilan' }).click()
  await expect(page.getByText('Status cicilan berhasil diperbarui.')).toBeVisible()
  await orderCard.getByPlaceholder('No referensi bayar').fill(`REF-${Date.now()}`)
  await orderCard.getByLabel('Tanggal bayar').fill('2026-05-31')
  await orderCard.getByRole('button', { name: 'Verifikasi Bayar' }).click()
  await expect(page.getByText('Pembayaran berhasil diverifikasi.')).toBeVisible()
  await expect(orderCard.getByText('Bayar: Transfer | Terverifikasi')).toBeVisible()
  await orderCard.getByRole('button', { name: 'Diproses' }).click()
  await expect(page.getByText('Status pesanan berhasil diperbarui.')).toBeVisible()
  await expect(orderCard.getByText('Diproses').first()).toBeVisible()
  await orderCard.getByRole('button', { name: 'Siap Diambil' }).click()
  await expect(page.getByText('Status pesanan berhasil diperbarui.')).toBeVisible()
  await orderCard.getByRole('button', { name: 'Selesai' }).click()
  await expect(page.getByText('Status pesanan berhasil diperbarui.')).toBeVisible()

  await page.goto('/admin/laporan')
  await expect(page.getByText('Export CSV')).toBeVisible()
  await expect(page.getByText('Pesanan terbaru')).toBeVisible()
})
