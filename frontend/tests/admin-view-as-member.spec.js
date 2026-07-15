import { expect, test } from '@playwright/test'

async function loginAsAdmin(page) {
  await page.goto('/login')
  await page.getByLabel('Email').fill('admin@ckb.local')
  await page.getByLabel('Password').fill('admin123')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/admin/)
}

test('admin dapat melihat simpanan sebagai anggota tanpa mengganti sesi', async ({ page }) => {
  await loginAsAdmin(page)
  await page.goto('/admin/simpanan')
  await page.getByPlaceholder(/Cari nama/).fill('MUAMAR HANDOYO')
  await page.getByRole('button', { name: 'View as Anggota' }).click()

  await expect(page).toHaveURL(/\/member\/simpanan\?preview_member_id=\d+/)
  await expect(page.getByText('Mode View as Anggota')).toBeVisible()
  await expect(page.getByText('MUAMAR HANDOYO').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Kembali ke Simpanan Admin' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ajukan Pinjaman' })).toHaveCount(0)
})

test('admin dapat melihat pinjaman sebagai anggota dari grid pinjaman', async ({ page }) => {
  await loginAsAdmin(page)
  await page.goto('/admin/pinjaman')
  const viewButton = page.getByRole('button', { name: 'View as Anggota' }).first()
  await expect(viewButton).toBeVisible()
  await viewButton.click()

  await expect(page).toHaveURL(/\/member\/pinjaman\?preview_member_id=\d+/)
  await expect(page.getByText('Mode View as Anggota')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Kembali ke Pinjaman Admin' })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Anggota' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Ajukan Pinjaman' })).toHaveCount(0)
})
