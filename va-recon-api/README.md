# VA Recon API

API terpisah untuk Fase 8 rekonsiliasi pembayaran VA seperti FMS.

## Endpoint

- `GET /health`
- `GET /api/payment-milestones/{vaNo}`
- `GET /api/mutasi?dateFrom=2026-05-01&dateTo=2026-05-31&vaNo=025402831292&status=Valid`
- `POST /api/mutasi`

## Konfigurasi

Set connection string via environment variable agar credential tidak masuk repo:

```powershell
$env:ConnectionStrings__SqlServer='Server=jkv00dev01;Database=master;TrustServerCertificate=True;Encrypt=False;User Id=...;Password=...'
$env:VaRecon__ApiKey='internal-key'
$env:VaRecon__AllowWrites='false'
dotnet run
```

Untuk IIS, pakai `web.config.sample` sebagai acuan. Saat publish, `web.config` bisa diisi connection string dev/prod masing-masing.

Penting: nama `JKT00APS06...` dan `JKV00DBS12...` adalah referensi production legacy. Default service ini untuk development `jkv00dev01`, sehingga table ref memakai database lokal seperti `Car3INetwork.dbo...`, `FMS.dbo...`, `DB3iNetworks.dbo...`, dan `mlmcar.dbo...`, bukan linked server production. Endpoint write default mati lewat `VaRecon__AllowWrites=false`.

## Milestone VA

`GET /api/payment-milestones/{vaNo}` membaca:

- `DB3iNetworks.dbo.TRX_VA_CKB`
- `Car3INetwork.dbo.transaksi_pembelian_kit`
- `FMS.dbo.Mutasi`
- join pembelian kit + mutasi + `mlmcar.dbo.mmember`
- `Car3INetwork.dbo.TRX_STATERKIT`
- `Car3INetwork.dbo.TRX_STATERKIT_PAID`
- `Car3INetwork.dbo.tbl_staterkit`
- `Car3INetwork.dbo.mst_staterkit`

Response berisi `bottlenecks` agar posisi macet terlihat cepat.

## Tambah Mutasi Manual

`POST /api/mutasi` default `dryRun = true`.

```json
{
  "mutasiId": "BCA202605282831292",
  "vaNo": "025402831292",
  "mutasiTanggal": "2026-05-28T10:22:00",
  "mutasiVaDate": "2026-05-28T10:22:00",
  "mutasiVaKet": "NAMA PEMBAYAR",
  "status": "Valid",
  "mutasiUsedAmount": 0,
  "reason": "Pembayaran sudah ada bukti bank tetapi belum muncul di mutasi.",
  "dryRun": true
}
```

Jika kolom nominal di `FMS.dbo.Mutasi` sudah dipastikan, set `VaRecon__MutasiAmountColumn`, lalu payload boleh mengirim `amount`.
