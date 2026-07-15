import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { june2025ExcelOutput } from './data/outsourceJune2025Excel'
import { muamarSavingsLedger2025, savingsTransactionCodes } from './data/savingsMemberLedger2025'
import { buildSavingsLedgerCsv, downloadCsv, openSavingsLedgerPrint } from './data/savingsLedgerReports'
import {
  ArrowRight,
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  Bell,
  Building2,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Edit3,
  Eye,
  FileText,
  HelpCircle,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Package,
  PanelLeft,
  Phone,
  Plus,
  Save,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
  WalletCards,
  X,
} from 'lucide-react'

const navItems = [
  { label: 'Informasi', path: '/tentang' },
  { label: 'Produk', path: '/produk' },
  { label: 'Pinjaman', path: '/layanan' },
  { label: 'Karir', path: '/jasa-outsource' },
  { label: 'FAQ', path: '/faq' },
  { label: 'Kontak', path: '/kontak' },
]

const informationLinks = [
  { label: 'Profil Badan Usaha', path: '/tentang' },
  { label: 'Struktur Organisasi', path: '/struktur-organisasi' },
]

const stats = [
  { value: '10.000+', label: 'anggota terlayani' },
  { value: '4', label: 'layanan utama' },
  { value: '2026', label: 'portal koperasi' },
]

const ADMIN_ROLES = ['admin', 'super_admin', 'atasan', 'pengurus', 'comben']
const CORE_ADMIN_ROLES = ['admin', 'super_admin']
const demoSavingsLedger = muamarSavingsLedger2025
const demoSavingsTransactionCodes = savingsTransactionCodes

const services = [
  {
    icon: WalletCards,
    title: 'Simpanan Pinjam',
    text: 'Simpanan pokok, wajib, sukarela, dan mutasi anggota dalam laporan yang transparan.',
  },
  {
    icon: CreditCard,
    title: 'Pinjaman Karyawan',
    text: 'Pengajuan, verifikasi, approval, pencairan, jadwal angsuran, dan status pinjaman.',
  },
  {
    icon: ShoppingBag,
    title: 'Produk Koperasi',
    text: 'Katalog produk internal, stok, pesanan anggota, dan laporan penjualan koperasi.',
  },
  {
    icon: Users,
    title: 'Jasa Outsource',
    text: 'Layanan tenaga outsource untuk driver dan office boy dengan rencana modul operasional terpisah.',
  },
]

const productHighlights = [
  'Kebutuhan harian anggota',
  'Paket sembako dan seasonal',
  'Produk konsinyasi koperasi',
  'Layanan pemesanan internal',
]

const initialProductCatalog = [
  {
    id: 1,
    name: 'Buah Alpukat Mentega',
    category: 'Buah Segar',
    price: 28000,
    stock: 35,
    minimum_stock: 10,
    unit: 'kg',
    status: 'Tayang',
    image: '/images/pasar-murah-ckb.jpg',
    description: 'Alpukat matang pilihan untuk anggota koperasi. Pemesanan dapat diambil di koperasi.',
  },
  {
    id: 2,
    name: 'Motor Listrik Yadea',
    category: 'Elektronik dan Kendaraan',
    price: 18500000,
    stock: 3,
    minimum_stock: 2,
    unit: 'unit',
    status: 'Tayang',
    image: '/images/pasar-murah-ckb.jpg',
    description: 'Contoh produk konsinyasi atau program cicilan anggota. Harga dan skema perlu dikonfirmasi pengurus.',
  },
]

const initialProductCategories = [
  { id: 1, name: 'Buah Segar', status: 'ACTIVE', product_count: 1 },
  { id: 2, name: 'Elektronik dan Kendaraan', status: 'ACTIVE', product_count: 1 },
]

const initialPaymentSettings = {
  transfer_enabled: 1,
  unique_code_enabled: 1,
  bank_name: 'Bank BCA',
  account_no: '0000000000',
  account_name: 'Koperasi Karyawan CKB',
  branch: 'Kantor Pusat',
  instructions: 'Gunakan nominal persis sampai 3 digit terakhir agar pembayaran mudah diidentifikasi.',
}

const initialChargeTypes = [
  { id: 1, name: 'Ongkir', default_amount: 0, description: 'Biaya kirim', status: 'ACTIVE' },
  { id: 2, name: 'Administrasi', default_amount: 0, description: 'Biaya administrasi', status: 'ACTIVE' },
  { id: 3, name: 'STNK', default_amount: 0, description: 'Biaya pengurusan STNK', status: 'ACTIVE' },
]

const initialCmsContent = [
  {
    id: 'home-hero',
    page: 'Home',
    section: 'Hero',
    title: 'Koperasi Web App untuk simpan pinjam, produk, dan layanan tenaga.',
    status: 'Tayang',
    updated: '17 Mei 2026',
  },
  {
    id: 'about-profile',
    page: 'Tentang',
    section: 'Profil Badan Usaha',
    title: 'Koperasi internal untuk kesejahteraan karyawan.',
    status: 'Review',
    updated: '17 Mei 2026',
  },
  {
    id: 'loan-service',
    page: 'Layanan',
    section: 'Simpan Pinjam',
    title: 'Simpanan, pinjaman, angsuran, dan laporan dasar',
    status: 'Tayang',
    updated: '17 Mei 2026',
  },
]

const initialMembers = [
  {
    id: 1,
    member_no: 'CKB-0001',
    employee_no: 'EMP-0001',
    name: 'Anggota Demo',
    department: 'Operasional',
    branch: 'Kantor Pusat',
    position: 'Staff',
    phone: '081200000001',
    email: 'anggota@ckb.local',
    employee_status: 'aktif',
    member_status: 'aktif',
  },
  {
    id: 2,
    member_no: 'CKB-0002',
    employee_no: 'EMP-0002',
    name: 'Budi Santoso',
    department: 'Finance',
    branch: 'Kantor Pusat',
    position: 'Supervisor',
    phone: '081200000002',
    email: 'budi.santoso@ckb.local',
    employee_status: 'aktif',
    member_status: 'aktif',
  },
]

const initialDepartments = ['Operasional', 'Finance', 'Human Capital', 'General Affairs']
const initialBranches = ['Kantor Pusat', 'Cabang Jakarta', 'Cabang Tangerang']
const initialOutsourceServiceTypes = [
  { id: 1, name: 'Driver', code: 'DRIVER', status: 'ACTIVE' },
  { id: 2, name: 'Office Boy', code: 'OB', status: 'ACTIVE' },
  { id: 3, name: 'Staff', code: 'STAFF', status: 'ACTIVE' },
]
const initialOutsourceWorkers = [
  {
    id: 1,
    source_employee_id: 4,
    worker_no: 'EMP004',
    nik: 'EMP004',
    name: 'test driver',
    service_type_id: 1,
    service_type: 'Driver',
    position: 'DRIVER',
    division: '-',
    npwp: '44.567.890.1-111.000',
    bpjs_kes: 'BPJSKES004',
    bpjs_tk: 'BPJSTK004',
    tax_method: 'Gross',
    marital_status: 'K',
    children: 1,
    join_date: '2020-03-20',
    salary_base: 4652000,
    status: 'aktif',
  },
  {
    id: 2,
    source_employee_id: 8,
    worker_no: '80118',
    nik: '80118',
    name: 'RONI ANWAR',
    service_type_id: 1,
    service_type: 'Driver',
    position: 'DRIVER',
    salary_base: 5407000,
    status: 'aktif',
  },
  {
    id: 3,
    source_employee_id: 21,
    worker_no: '80154',
    nik: '80154',
    name: 'MIKA ISMAIL',
    service_type_id: 2,
    service_type: 'Office Boy',
    position: 'OS',
    salary_base: 4652000,
    status: 'aktif',
  },
]
const initialOutsourceAssignments = [
  {
    id: 1,
    worker_id: 1,
    worker_name: 'Rahmat Hidayat',
    worker_no: 'OS-DRV-0001',
    service_type: 'Driver',
    location: 'Kantor Pusat',
    unit: 'Pool Driver',
    supervisor: 'Koordinator Operasional',
    start_date: '2026-01-01',
    status: 'aktif',
  },
]
const initialOutsourceOvertimeRules = [
  { id: 1, source_rule_id: 1, position: 'DRIVER', start_hour: '07:00:00', end_hour: '08:00:00', delay_start_hour: 0, first_hours_limit: 1, first_multiplier: 1.5, next_hours_limit: 3, next_multiplier: 2, extra_flat_rate: 10000, max_daily_hours: 4, max_weekly_hours: 18, holiday_multiplier: 2, transport: 0, min_hour_transport: '', min_hour_transport_holiday: 0, status: 'aktif', notes: 'Window pagi dari ckbpayroll.overtime_rules.' },
  { id: 2, source_rule_id: 2, position: 'DRIVER', start_hour: '17:00:00', end_hour: '23:59:59', delay_start_hour: 0, first_hours_limit: 1, first_multiplier: 1.5, next_hours_limit: 3, next_multiplier: 2, extra_flat_rate: 10000, max_daily_hours: 4, max_weekly_hours: 18, holiday_multiplier: 2, transport: 10000, min_hour_transport: 3, min_hour_transport_holiday: 4, status: 'aktif', notes: 'Window sore dari ckbpayroll.overtime_rules.' },
  { id: 3, source_rule_id: 3, position: 'STAFF', start_hour: '17:30:00', end_hour: '23:59:59', delay_start_hour: 0, first_hours_limit: 1, first_multiplier: 1.5, next_hours_limit: 3, next_multiplier: 2, extra_flat_rate: 10000, max_daily_hours: 4, max_weekly_hours: 18, holiday_multiplier: 2, transport: 15000, min_hour_transport: 3, min_hour_transport_holiday: 4, status: 'aktif', notes: 'Rule staff dari ckbpayroll.overtime_rules.' },
  { id: 4, source_rule_id: 4, position: 'DRIVER2', start_hour: '17:00:00', end_hour: '23:59:59', delay_start_hour: 0, first_hours_limit: 1, first_multiplier: 1.5, next_hours_limit: 2, next_multiplier: 2, extra_flat_rate: 10000, max_daily_hours: 4, max_weekly_hours: 18, holiday_multiplier: 2, transport: 10000, min_hour_transport: 3, min_hour_transport_holiday: 4, status: 'aktif', notes: 'Window sore DRIVER2 dari ckbpayroll.overtime_rules.' },
  { id: 5, source_rule_id: 5, position: 'DRIVER2', start_hour: '07:00:00', end_hour: '08:00:00', delay_start_hour: 0, first_hours_limit: 1, first_multiplier: 1.5, next_hours_limit: 2, next_multiplier: 2, extra_flat_rate: 10000, max_daily_hours: 4, max_weekly_hours: 18, holiday_multiplier: 2, transport: 0, min_hour_transport: '', min_hour_transport_holiday: 0, status: 'aktif', notes: 'Window pagi DRIVER2 dari ckbpayroll.overtime_rules.' },
]

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000/api'
const APP_BASE_PATH = (import.meta.env.VITE_APP_BASE_PATH ?? '').replace(/\/$/, '')
const AUTH_TOKEN_KEY = 'ckb2026_auth_token'

function publicUrl(path) {
  if (!path || /^(https?:|data:|blob:)/.test(path)) {
    return path
  }

  return path.startsWith('/') ? `${APP_BASE_PATH}${path}` : path
}

function getAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY) ?? ''
}

async function apiRequest(path, options = {}) {
  const token = getAuthToken()
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
    ...options,
  })

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload.message ?? 'Request API gagal.')
  }

  return payload
}

async function downloadApiFile(path, filename) {
  const token = getAuthToken()
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(payload.message ?? 'Download gagal.')
  }
  const blob = await response.blob()
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

function openApiPrint(path) {
  const token = getAuthToken()
  const separator = path.includes('?') ? '&' : '?'
  window.open(`${API_BASE_URL}${path}${token ? `${separator}token=${encodeURIComponent(token)}` : ''}`, '_blank')
}

async function uploadImage(file) {
  const formData = new FormData()
  formData.append('image', file)
  const token = getAuthToken()

  const response = await fetch(`${API_BASE_URL}/uploads`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  })
  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload.message ?? 'Upload gambar gagal.')
  }

  return payload
}

async function uploadPaymentProof(orderId, file) {
  const formData = new FormData()
  formData.append('image', file)
  const token = getAuthToken()

  const response = await fetch(`${API_BASE_URL}/orders/${orderId}/payment-proof`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  })
  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload.message ?? 'Upload bukti transfer gagal.')
  }

  return payload
}

const faqs = [
  {
    question: 'Apakah aplikasi ini terhubung ke HRD?',
    answer: 'Tidak. Sistem berdiri sendiri dan data anggota dikelola mandiri oleh admin koperasi.',
  },
  {
    question: 'Bagaimana data anggota dimasukkan?',
    answer: 'Admin dapat input manual atau upload dari Excel dengan batch log dan error log.',
  },
  {
    question: 'Apakah transaksi bisa dihapus?',
    answer: 'Transaksi keuangan tidak dihapus permanen. Koreksi dilakukan dengan batal atau reversal.',
  },
  {
    question: 'Apakah payroll deduction masuk MVP?',
    answer: 'Belum. Payroll deduction dan payment gateway berada di luar scope MVP.',
  },
]

const organization = [
  { role: 'Pembina', name: 'Manajemen Perusahaan' },
  { role: 'Ketua Koperasi', name: 'Pengurus Utama' },
  { role: 'Sekretaris', name: 'Administrasi dan Legal' },
  { role: 'Bendahara', name: 'Keuangan dan Simpan Pinjam' },
  { role: 'Unit Usaha', name: 'Produk dan Jasa Outsource' },
]

const referencePanels = [
  {
    title: 'Profil Badan Usaha',
    text: 'Materi profil lama dipakai sebagai sumber konten, lalu ditampilkan ulang dalam layout yang lebih nyaman dibaca di web.',
    image: '/images/profil-badan-usaha.png',
  },
  {
    title: 'Sejarah Koperasi',
    text: 'Dokumen sejarah menjadi dasar narasi halaman Tentang dan dapat dirapikan menjadi artikel saat konten final sudah disetujui.',
    image: '/images/sejarah-koperasi.png',
  },
  {
    title: 'Visi, Misi, dan Motto',
    text: 'Arah organisasi koperasi dipertahankan sebagai referensi utama untuk pesan, layanan, dan prioritas pengembangan aplikasi.',
    image: '/images/visi-misi.png',
  },
]

const adminComingSoonRoutes = [
  { path: '/admin/simpanan', phase: 'Fase 4', title: 'Simpanan', text: 'Master jenis simpanan, input transaksi, saldo anggota, mutasi, laporan, dan audit log akan dibangun di modul ini.', icon: WalletCards },
  { path: '/admin/simpanan/import', phase: 'Fase 4', title: 'Import Simpanan', text: 'Upload Excel simpanan, validasi batch, log error, dan preview data disiapkan untuk tahap implementasi simpanan.', icon: ClipboardList },
  { path: '/admin/pinjaman', phase: 'Fase 5', title: 'Pinjaman', text: 'Master jenis pinjaman, data pinjaman berjalan, status pencairan, dan laporan pinjaman akan tersedia di sini.', icon: CreditCard },
  { path: '/admin/pinjaman/approval', phase: 'Fase 5', title: 'Approval Pinjaman', text: 'Antrian verifikasi, approval, reject, pencairan, dan catatan keputusan pinjaman akan disiapkan di halaman ini.', icon: ShieldCheck },
  { path: '/admin/angsuran', phase: 'Fase 5', title: 'Angsuran', text: 'Jadwal angsuran, pembayaran, status tunggakan, dan koreksi transaksi akan dibangun setelah struktur pinjaman siap.', icon: CircleDollarSign },
  { path: '/admin/angsuran/import', phase: 'Fase 5', title: 'Import Angsuran', text: 'Import pembayaran angsuran dari Excel akan memakai batch log, error log, dan audit log.', icon: ClipboardList },
  { path: '/admin/kategori-produk', phase: 'Fase 6', title: 'Kategori Produk', text: 'Kategori produk koperasi, status kategori, dan relasi produk akan dipisahkan dari form produk utama.', icon: Package },
  { path: '/admin/pesanan', phase: 'Fase 6', title: 'Pesanan', text: 'Pesanan anggota, proses pesanan, pembatalan, histori status, dan laporan penjualan akan berada di halaman ini.', icon: ShoppingBag },
  { path: '/admin/master-biaya', phase: 'Fase 6', title: 'Master Biaya', text: 'Jenis biaya tambahan seperti ongkir, STNK, administrasi, atau biaya custom dikelola di halaman ini.', icon: CircleDollarSign },
  { path: '/admin/setting-transfer', phase: 'Fase 6', title: 'Setting Transfer', text: 'Informasi rekening koperasi, status enable transfer, dan kode unik pembayaran diatur di halaman ini.', icon: CreditCard },
  { path: '/admin/laporan', phase: 'Fase 6', title: 'Laporan Koperasi', text: 'Laporan anggota, simpanan, pinjaman, tunggakan, produk, dan pesanan akan disiapkan sebagai modul laporan dasar.', icon: FileText },
  { path: '/admin/outsource/payroll', phase: 'Fase 7', title: 'Payroll atau Tagihan Jasa', text: 'Rekap payroll atau billing jasa driver dan OB akan mengikuti pola data lama setelah mapping selesai.', icon: FileText },
  { path: '/admin/outsource/laporan', phase: 'Fase 7', title: 'Laporan Outsource', text: 'Laporan tenaga, penempatan, absensi, lembur, payroll, dan tagihan akan disiapkan di fase outsource.', icon: FileText },
]

const memberComingSoonRoutes = [
  { path: '/member/profil', phase: 'Member', title: 'Profil Anggota', text: 'Profil pribadi, nomor anggota, status, dan kontak anggota akan ditampilkan di sini.', icon: Users },
  { path: '/member/simpanan', phase: 'Fase 4', title: 'Simpanan Saya', text: 'Saldo simpanan, mutasi, dan rincian simpanan pokok/wajib/sukarela akan tersedia setelah modul simpanan dibuat.', icon: WalletCards },
  { path: '/member/pinjaman', phase: 'Fase 5', title: 'Pinjaman Saya', text: 'Riwayat pinjaman, status pengajuan, jadwal angsuran, dan sisa pinjaman akan tersedia di halaman ini.', icon: CreditCard },
  { path: '/member/pinjaman/ajukan', phase: 'Fase 5', title: 'Ajukan Pinjaman', text: 'Form pengajuan pinjaman anggota akan dibuat setelah aturan jenis pinjaman dan approval disepakati.', icon: Plus },
  { path: '/member/produk', phase: 'Fase 6', title: 'Belanja Produk', text: 'Katalog anggota, keranjang sederhana, dan pesanan produk koperasi akan dikembangkan pada fase produk/pesanan.', icon: ShoppingBag },
  { path: '/member/pesanan', phase: 'Fase 6', title: 'Pesanan Saya', text: 'Daftar pesanan, status proses, siap diambil/dikirim, selesai, dan batal akan muncul di sini.', icon: Package },
  { path: '/member/notifikasi', phase: 'Member', title: 'Notifikasi', text: 'Notifikasi pengajuan, approval, tagihan, pesanan, dan informasi koperasi akan disiapkan sebagai modul pendukung.', icon: Bell },
]

function App() {
  const [productCatalog, setProductCatalog] = useState(initialProductCatalog)
  const [productCategories, setProductCategories] = useState(initialProductCategories)
  const [stockMutations, setStockMutations] = useState([])
  const [orders, setOrders] = useState([])
  const [productReport, setProductReport] = useState(null)
  const [paymentSettings, setPaymentSettings] = useState(initialPaymentSettings)
  const [chargeTypes, setChargeTypes] = useState(initialChargeTypes)
  const [notifications, setNotifications] = useState([])
  const [notificationUnread, setNotificationUnread] = useState(0)
  const [savingSummary, setSavingSummary] = useState({ balances: [], transactions: [], total_balance: 0 })
  const [savingTypes, setSavingTypes] = useState([])
  const [loanTypes, setLoanTypes] = useState([])
  const [loanSettings, setLoanSettings] = useState({ approval_mode: 'DOCUMENT', payroll_max_ratio: 35, notes: '' })
  const [loanApplications, setLoanApplications] = useState([])
  const [loans, setLoans] = useState([])
  const [loanSchedules, setLoanSchedules] = useState([])
  const [loanPayments, setLoanPayments] = useState([])
  const [loanReport, setLoanReport] = useState(null)
  const [auditLogs, setAuditLogs] = useState([])
  const [cart, setCart] = useState([])
  const [pageSections, setPageSections] = useState(initialCmsContent)
  const [members, setMembers] = useState(initialMembers)
  const [departments, setDepartments] = useState(initialDepartments)
  const [branches, setBranches] = useState(initialBranches)
  const [outsourceServiceTypes, setOutsourceServiceTypes] = useState(initialOutsourceServiceTypes)
  const [outsourceWorkers, setOutsourceWorkers] = useState(initialOutsourceWorkers)
  const [outsourceAssignments, setOutsourceAssignments] = useState(initialOutsourceAssignments)
  const [outsourceOvertimeRules, setOutsourceOvertimeRules] = useState(initialOutsourceOvertimeRules)
  const [outsourceAttendances, setOutsourceAttendances] = useState([])
  const [outsourceAttendanceSummary, setOutsourceAttendanceSummary] = useState(null)
  const [outsourceDashboard, setOutsourceDashboard] = useState(null)
  const [apiStatus, setApiStatus] = useState('Menghubungkan API...')
  const [currentUser, setCurrentUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)

  useEffect(() => {
    let active = true

    async function loadData() {
      try {
        const [health, productsPayload, categoriesPayload, sectionsPayload] = await Promise.all([
          apiRequest('/health'),
          apiRequest('/products'),
          apiRequest('/product-categories'),
          apiRequest('/page-sections'),
        ])

        if (!active) {
          return
        }

        setProductCatalog(productsPayload.data)
        setProductCategories(categoriesPayload.data)
        setPageSections(sectionsPayload.data)
        setApiStatus(`API aktif: ${health.database}`)
      } catch (error) {
        if (active) {
          setApiStatus(`Mode offline: ${error.message}`)
        }
      }
    }

    loadData()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true

    async function loadAdminData() {
      if (!currentUser || !ADMIN_ROLES.includes(currentUser.role)) {
        return
      }

      try {
        if (!CORE_ADMIN_ROLES.includes(currentUser.role)) {
          const [notificationsPayload, loanTypesPayload, loanSettingsPayload, loanApplicationsPayload, loansPayload, loanSchedulesPayload, loanPaymentsPayload] = await Promise.all([
            apiRequest('/notifications'),
            apiRequest('/loan-types'),
            apiRequest('/loan-settings'),
            apiRequest('/loan-applications'),
            apiRequest('/loans'),
            apiRequest('/loan-schedules'),
            apiRequest('/loan-payments'),
          ])
          if (active) {
            setNotifications(notificationsPayload.data)
            setNotificationUnread(notificationsPayload.unread ?? 0)
            setLoanTypes(loanTypesPayload.data)
            setLoanSettings(loanSettingsPayload.data)
            setLoanApplications(loanApplicationsPayload.data)
            setLoans(loansPayload.data)
            setLoanSchedules(loanSchedulesPayload.data)
            setLoanPayments(loanPaymentsPayload.data)
          }
          return
        }

        const [
          membersPayload,
          departmentsPayload,
          branchesPayload,
          serviceTypesPayload,
          workersPayload,
          assignmentsPayload,
          overtimeRulesPayload,
          attendancesPayload,
          dashboardPayload,
          ordersPayload,
          mutationsPayload,
          reportPayload,
          paymentSettingsPayload,
          chargeTypesPayload,
          notificationsPayload,
          savingSummaryPayload,
          savingTypesPayload,
          loanTypesPayload,
          loanSettingsPayload,
          loanApplicationsPayload,
          loansPayload,
          loanSchedulesPayload,
          loanPaymentsPayload,
          loanReportPayload,
          auditLogsPayload,
        ] = await Promise.all([
          apiRequest('/members'),
          apiRequest('/departments'),
          apiRequest('/branches'),
          apiRequest('/outsource/service-types'),
          apiRequest('/outsource/workers'),
          apiRequest('/outsource/assignments'),
          apiRequest('/outsource/overtime-rules'),
          apiRequest('/outsource/attendances'),
          apiRequest('/outsource/dashboard'),
          apiRequest('/orders'),
          apiRequest('/stock-mutations'),
          apiRequest('/product-reports'),
          apiRequest('/payment-settings'),
          apiRequest('/charge-types'),
          apiRequest('/notifications'),
          apiRequest('/savings/summary'),
          apiRequest('/saving-types'),
          apiRequest('/loan-types'),
          apiRequest('/loan-settings'),
          apiRequest('/loan-applications'),
          apiRequest('/loans'),
          apiRequest('/loan-schedules'),
          apiRequest('/loan-payments'),
          apiRequest('/loan-reports'),
          apiRequest('/audit-logs'),
        ])
        if (active) {
          setMembers(membersPayload.data)
          setDepartments(departmentsPayload.data.map((item) => item.name))
          setBranches(branchesPayload.data.map((item) => item.name))
          setOutsourceServiceTypes(serviceTypesPayload.data)
          setOutsourceWorkers(workersPayload.data)
          setOutsourceAssignments(assignmentsPayload.data)
          setOutsourceOvertimeRules(overtimeRulesPayload.data)
          setOutsourceAttendances(attendancesPayload.data)
          setOutsourceAttendanceSummary(attendancesPayload.summary)
          setOutsourceDashboard(dashboardPayload.data)
          setOrders(ordersPayload.data)
          setStockMutations(mutationsPayload.data)
          setProductReport(reportPayload.data)
          setPaymentSettings(paymentSettingsPayload.data)
          setChargeTypes(chargeTypesPayload.data)
          setNotifications(notificationsPayload.data)
          setNotificationUnread(notificationsPayload.unread ?? 0)
          setSavingSummary(savingSummaryPayload.data)
          setSavingTypes(savingTypesPayload.data)
          setLoanTypes(loanTypesPayload.data)
          setLoanSettings(loanSettingsPayload.data)
          setLoanApplications(loanApplicationsPayload.data)
          setLoans(loansPayload.data)
          setLoanSchedules(loanSchedulesPayload.data)
          setLoanPayments(loanPaymentsPayload.data)
          setLoanReport(loanReportPayload.data)
          setAuditLogs(auditLogsPayload.data)
        }
      } catch {
        if (active) {
          setMembers(initialMembers)
          setOutsourceServiceTypes(initialOutsourceServiceTypes)
          setOutsourceWorkers(initialOutsourceWorkers)
          setOutsourceAssignments(initialOutsourceAssignments)
          setOutsourceOvertimeRules(initialOutsourceOvertimeRules)
          setOutsourceAttendances([])
          setOutsourceAttendanceSummary(null)
        }
      }
    }

    loadAdminData()

    return () => {
      active = false
    }
  }, [currentUser])

  useEffect(() => {
    let active = true

    async function loadMemberOrders() {
      if (!currentUser || !['member', ...CORE_ADMIN_ROLES].includes(currentUser.role)) {
        return
      }

      try {
        const [payload, settingsPayload, notificationsPayload, savingSummaryPayload, loanTypesPayload, loanSettingsPayload, loanApplicationsPayload, loansPayload, loanSchedulesPayload, loanPaymentsPayload] = await Promise.all([
          apiRequest('/orders'),
          apiRequest('/payment-settings'),
          apiRequest('/notifications'),
          apiRequest('/savings/summary'),
          apiRequest('/loan-types'),
          apiRequest('/loan-settings'),
          apiRequest('/loan-applications'),
          apiRequest('/loans'),
          apiRequest('/loan-schedules'),
          apiRequest('/loan-payments'),
        ])
        if (active) {
          setOrders(payload.data)
          setPaymentSettings(settingsPayload.data)
          setNotifications(notificationsPayload.data)
          setNotificationUnread(notificationsPayload.unread ?? 0)
          setSavingSummary(savingSummaryPayload.data)
          setLoanTypes(loanTypesPayload.data)
          setLoanSettings(loanSettingsPayload.data)
          setLoanApplications(loanApplicationsPayload.data)
          setLoans(loansPayload.data)
          setLoanSchedules(loanSchedulesPayload.data)
          setLoanPayments(loanPaymentsPayload.data)
        }
      } catch {
        if (active) {
          setOrders([])
        }
      }
    }

    loadMemberOrders()

    return () => {
      active = false
    }
  }, [currentUser])

  async function refreshPhase6Data() {
    const search = new URLSearchParams(window.location.search)
    const [productsPayload, categoriesPayload, ordersPayload, mutationsPayload, reportPayload, paymentSettingsPayload, chargeTypesPayload, notificationsPayload] = await Promise.all([
      apiRequest('/products'),
      apiRequest('/product-categories'),
      apiRequest(`/orders${search.toString() ? `?${search.toString()}` : ''}`),
      apiRequest('/stock-mutations'),
      apiRequest(`/product-reports${search.toString() ? `?${search.toString()}` : ''}`),
      apiRequest('/payment-settings'),
      apiRequest('/charge-types'),
      apiRequest('/notifications'),
    ])
    setProductCatalog(productsPayload.data)
    setProductCategories(categoriesPayload.data)
    setOrders(ordersPayload.data)
    setStockMutations(mutationsPayload.data)
    setProductReport(reportPayload.data)
    setPaymentSettings(paymentSettingsPayload.data)
    setChargeTypes(chargeTypesPayload.data)
    setNotifications(notificationsPayload.data)
    setNotificationUnread(notificationsPayload.unread ?? 0)
  }

  async function refreshMemberPhase6Data() {
    const [productsPayload, ordersPayload, paymentSettingsPayload, notificationsPayload] = await Promise.all([
      apiRequest('/products?published=1'),
      apiRequest('/orders'),
      apiRequest('/payment-settings'),
      apiRequest('/notifications'),
    ])
    setProductCatalog(productsPayload.data)
    setOrders(ordersPayload.data)
    setPaymentSettings(paymentSettingsPayload.data)
    setNotifications(notificationsPayload.data)
    setNotificationUnread(notificationsPayload.unread ?? 0)
  }

  async function refreshNotifications() {
    const payload = await apiRequest('/notifications')
    setNotifications(payload.data)
    setNotificationUnread(payload.unread ?? 0)
  }

  async function refreshPhase45Data() {
    if (currentUser && ADMIN_ROLES.includes(currentUser.role) && !CORE_ADMIN_ROLES.includes(currentUser.role)) {
      const [loanTypesPayload, loanSettingsPayload, loanApplicationsPayload, loansPayload, loanSchedulesPayload, loanPaymentsPayload, notificationsPayload] = await Promise.all([
        apiRequest('/loan-types'),
        apiRequest('/loan-settings'),
        apiRequest('/loan-applications'),
        apiRequest('/loans'),
        apiRequest('/loan-schedules'),
        apiRequest('/loan-payments'),
        apiRequest('/notifications'),
      ])
      setLoanTypes(loanTypesPayload.data)
      setLoanSettings(loanSettingsPayload.data)
      setLoanApplications(loanApplicationsPayload.data)
      setLoans(loansPayload.data)
      setLoanSchedules(loanSchedulesPayload.data)
      setLoanPayments(loanPaymentsPayload.data)
      setNotifications(notificationsPayload.data)
      setNotificationUnread(notificationsPayload.unread ?? 0)
      return
    }
    const [savingSummaryPayload, savingTypesPayload, loanTypesPayload, loanSettingsPayload, loanApplicationsPayload, loansPayload, loanSchedulesPayload, loanPaymentsPayload, loanReportPayload, auditLogsPayload, notificationsPayload] = await Promise.all([
      apiRequest('/savings/summary'),
      apiRequest('/saving-types'),
      apiRequest('/loan-types'),
      apiRequest('/loan-settings'),
      apiRequest('/loan-applications'),
      apiRequest('/loans'),
      apiRequest('/loan-schedules'),
      apiRequest('/loan-payments'),
      currentUser && CORE_ADMIN_ROLES.includes(currentUser.role) ? apiRequest('/loan-reports') : Promise.resolve({ data: loanReport }),
      currentUser && CORE_ADMIN_ROLES.includes(currentUser.role) ? apiRequest('/audit-logs') : Promise.resolve({ data: auditLogs }),
      apiRequest('/notifications'),
    ])
    setSavingSummary(savingSummaryPayload.data)
    setSavingTypes(savingTypesPayload.data)
    setLoanTypes(loanTypesPayload.data)
    setLoanSettings(loanSettingsPayload.data)
    setLoanApplications(loanApplicationsPayload.data)
    setLoans(loansPayload.data)
    setLoanSchedules(loanSchedulesPayload.data)
    setLoanPayments(loanPaymentsPayload.data)
    setLoanReport(loanReportPayload.data)
    setAuditLogs(auditLogsPayload.data)
    setNotifications(notificationsPayload.data)
    setNotificationUnread(notificationsPayload.unread ?? 0)
  }

  useEffect(() => {
    let active = true

    async function loadSession() {
      const token = getAuthToken()
      if (!token) {
        setAuthChecked(true)
        return
      }

      try {
        const payload = await apiRequest('/auth/me')
        if (active) {
          setCurrentUser(payload.data)
        }
      } catch {
        localStorage.removeItem(AUTH_TOKEN_KEY)
        if (active) {
          setCurrentUser(null)
        }
      } finally {
        if (active) {
          setAuthChecked(true)
        }
      }
    }

    loadSession()

    return () => {
      active = false
    }
  }, [])

  async function handleLogout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' })
    } catch {
      // Sesi lokal tetap dibersihkan walau API sedang tidak aktif.
    }

    localStorage.removeItem(AUTH_TOKEN_KEY)
    setCurrentUser(null)
  }

  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage productCatalog={productCatalog.filter((item) => item.status === 'Tayang' && Number(item.is_active ?? 1) === 1)} />} />
        <Route path="/tentang" element={<AboutPage />} />
        <Route path="/layanan" element={<ServicesPage />} />
        <Route path="/produk" element={<ProductsPage productCatalog={productCatalog.filter((item) => item.status === 'Tayang' && Number(item.is_active ?? 1) === 1)} />} />
        <Route path="/jasa-outsource" element={<OutsourcePage />} />
        <Route path="/struktur-organisasi" element={<OrganizationPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/kontak" element={<ContactPage />} />
        <Route path="/login" element={<LoginPage currentUser={currentUser} setCurrentUser={setCurrentUser} />} />
      </Route>
      <Route
        element={
          <ProtectedRoute user={currentUser} authChecked={authChecked} roles={ADMIN_ROLES}>
            <AdminLayout currentUser={currentUser} onLogout={handleLogout} notificationUnread={notificationUnread} />
          </ProtectedRoute>
        }
      >
        <Route path="/admin" element={<AdminDashboard productCatalog={productCatalog} pageSections={pageSections} members={members} apiStatus={apiStatus} />} />
        <Route
          path="/admin/anggota"
          element={
            <RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}>
              <AdminMembersPage
                members={members}
                setMembers={setMembers}
                departments={departments}
                setDepartments={setDepartments}
                branches={branches}
                setBranches={setBranches}
                savingSummary={savingSummary}
                loans={loans}
                loanSchedules={loanSchedules}
                loanPayments={loanPayments}
                apiStatus={apiStatus}
              />
            </RoleGate>
          }
        />
        <Route path="/admin/anggota/import" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminMemberImportPage setMembers={setMembers} departments={departments} branches={branches} /></RoleGate>} />
        <Route path="/admin/cms" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminCmsPage pageSections={pageSections} setPageSections={setPageSections} apiStatus={apiStatus} /></RoleGate>} />
        <Route path="/admin/simpanan" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminSavingsPage members={members} savingTypes={savingTypes} summary={savingSummary} onRefresh={refreshPhase45Data} /></RoleGate>} />
        <Route path="/admin/simpanan/buku" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminSavingsLedgerPage members={members} /></RoleGate>} />
        <Route path="/admin/simpanan/generate-bunga" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminSavingsInterestPage members={members} /></RoleGate>} />
        <Route path="/admin/simpanan/transaksi" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminSavingsTransactionEntryPage members={members} /></RoleGate>} />
        <Route path="/admin/simpanan/import" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminSavingsImportPage onRefresh={refreshPhase45Data} /></RoleGate>} />
        <Route path="/admin/pinjaman" element={<AdminLoansPage loanApplications={loanApplications} loans={loans} loanReport={loanReport} loanSettings={loanSettings} onRefresh={refreshPhase45Data} />} />
        <Route path="/admin/pinjaman/simulasi" element={<AdminLoanSimulationPage loanTypes={loanTypes} />} />
        <Route path="/admin/pinjaman/approval" element={<AdminLoanApprovalPage key={`${loanSettings.updated_at ?? ''}-${loanSettings.default_due_day ?? 25}`} currentUser={currentUser} loanApplications={loanApplications} loanSettings={loanSettings} setLoanSettings={setLoanSettings} onRefresh={refreshPhase45Data} />} />
        <Route path="/admin/master-jenis-pinjaman" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><LoanTypeManager loanTypes={loanTypes} onRefresh={refreshPhase45Data} /></RoleGate>} />
        <Route path="/admin/setting-pinjaman" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminLoanSettingsPage key={`${loanSettings.updated_at ?? ''}-${loanSettings.default_due_day ?? 25}`} loanSettings={loanSettings} setLoanSettings={setLoanSettings} onRefresh={refreshPhase45Data} /></RoleGate>} />
        <Route path="/admin/angsuran" element={<RoleGate user={currentUser} roles={['pengurus', ...CORE_ADMIN_ROLES]}><AdminInstallmentsPage loanSchedules={loanSchedules} loanPayments={loanPayments} loans={loans} loanReport={loanReport} onRefresh={refreshPhase45Data} /></RoleGate>} />
        <Route path="/admin/angsuran/import" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminInstallmentImportPage onRefresh={refreshPhase45Data} /></RoleGate>} />
        <Route path="/admin/produk" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminProductsPage products={productCatalog} categories={productCategories} mutations={stockMutations} onRefresh={refreshPhase6Data} setProducts={setProductCatalog} /></RoleGate>} />
        <Route path="/admin/kategori-produk" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminProductCategoriesPage categories={productCategories} onRefresh={refreshPhase6Data} /></RoleGate>} />
        <Route path="/admin/pesanan" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminOrdersPage orders={orders} chargeTypes={chargeTypes} onRefresh={refreshPhase6Data} /></RoleGate>} />
        <Route path="/admin/notifikasi" element={<NotificationsPage notifications={notifications} onRefresh={refreshNotifications} />} />
        <Route path="/admin/audit-log" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminAuditLogPage auditLogs={auditLogs} /></RoleGate>} />
        <Route path="/admin/master-biaya" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminChargeTypesPage chargeTypes={chargeTypes} onRefresh={refreshPhase6Data} /></RoleGate>} />
        <Route path="/admin/setting-transfer" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminPaymentSettingsPage key={`${paymentSettings.updated_at ?? ''}-${paymentSettings.account_no ?? ''}`} settings={paymentSettings} setSettings={setPaymentSettings} /></RoleGate>} />
        <Route path="/admin/laporan" element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminProductReportsPage report={productReport} /></RoleGate>} />
        <Route
          path="/admin/outsource/dashboard"
          element={<OutsourceDashboardPage dashboard={outsourceDashboard} workers={outsourceWorkers} assignments={outsourceAssignments} serviceTypes={outsourceServiceTypes} />}
        />
        <Route
          path="/admin/outsource/tenaga"
          element={<OutsourceWorkersPage workers={outsourceWorkers} setWorkers={setOutsourceWorkers} serviceTypes={outsourceServiceTypes} setServiceTypes={setOutsourceServiceTypes} />}
        />
        <Route
          path="/admin/outsource/penempatan"
          element={<OutsourceAssignmentsPage assignments={outsourceAssignments} setAssignments={setOutsourceAssignments} workers={outsourceWorkers} />}
        />
        <Route
          path="/admin/outsource/absensi"
          element={<OutsourceAttendancePeriodsPage />}
        />
        <Route path="/admin/outsource/absensi/detail" element={<OutsourceAttendancesPage attendances={outsourceAttendances} summary={outsourceAttendanceSummary} workers={outsourceWorkers} />} />
        <Route
          path="/admin/outsource/lembur"
          element={<OutsourceOvertimePeriodsPage />}
        />
        <Route path="/admin/outsource/lembur/detail" element={<OutsourceOvertimeDetailPage />} />
        <Route path="/admin/outsource/setup/aturan-lembur" element={<OutsourceOvertimeRulesPage rules={outsourceOvertimeRules} setRules={setOutsourceOvertimeRules} />} />
        <Route path="/admin/outsource/setup/kalender" element={<OutsourceHolidayCalendarPage />} />
        <Route
          path="/admin/outsource/payroll"
          element={<OutsourcePayrollPage />}
        />
        <Route
          path="/admin/outsource/approval"
          element={<OutsourceApprovalPage currentUser={currentUser} />}
        />
        <Route
          path="/admin/outsource/laporan"
          element={<OutsourceReportsPage />}
        />
        <Route
          path="/admin/rekon-va"
          element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminVaReconPage /></RoleGate>}
        />
        <Route
          path="/admin/rekon-va/mutasi"
          element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminVaReconPage /></RoleGate>}
        />
        <Route
          path="/admin/rekon-va/tambah"
          element={<RoleGate user={currentUser} roles={CORE_ADMIN_ROLES}><AdminVaReconPage /></RoleGate>}
        />
        {adminComingSoonRoutes.filter((item) => !['/admin/simpanan', '/admin/simpanan/import', '/admin/pinjaman', '/admin/pinjaman/approval', '/admin/angsuran', '/admin/angsuran/import', '/admin/kategori-produk', '/admin/pesanan', '/admin/master-biaya', '/admin/setting-transfer', '/admin/laporan', '/admin/audit-log', '/admin/outsource/payroll', '/admin/outsource/laporan'].includes(item.path)).map((item) => (
          <Route
            key={item.path}
            path={item.path}
            element={<ComingSoonPage phase={item.phase} title={item.title} text={item.text} icon={item.icon} />}
          />
        ))}
      </Route>
      <Route
        element={
          <ProtectedRoute user={currentUser} authChecked={authChecked} roles={['member', ...CORE_ADMIN_ROLES]}>
            <MemberLayout currentUser={currentUser} onLogout={handleLogout} notificationUnread={notificationUnread} />
          </ProtectedRoute>
        }
      >
        <Route path="/member/dashboard" element={<MemberDashboard currentUser={currentUser} productCatalog={productCatalog} />} />
        <Route path="/member/simpanan" element={<MemberSavingsSelfPage />} />
        <Route path="/member/pinjaman" element={<MemberLoansPage members={members} loanApplications={loanApplications} loans={loans} loanSchedules={loanSchedules} loanPayments={loanPayments} />} />
        <Route path="/member/pinjaman/ajukan" element={<MemberLoanApplyPage loanTypes={loanTypes} loans={loans} loanSettings={loanSettings} savingSummary={savingSummary} onRefresh={refreshPhase45Data} />} />
        <Route path="/member/produk" element={<MemberProductsPage products={productCatalog.filter((item) => item.status === 'Tayang' && Number(item.is_active ?? 1) === 1)} categories={productCategories} cart={cart} setCart={setCart} paymentSettings={paymentSettings} onRefresh={refreshMemberPhase6Data} />} />
        <Route path="/member/pesanan" element={<MemberOrdersPage orders={orders} paymentSettings={paymentSettings} onRefresh={refreshMemberPhase6Data} />} />
        <Route path="/member/notifikasi" element={<NotificationsPage notifications={notifications} onRefresh={refreshNotifications} />} />
        {memberComingSoonRoutes.filter((item) => !['/member/simpanan', '/member/pinjaman', '/member/pinjaman/ajukan', '/member/produk', '/member/pesanan', '/member/notifikasi'].includes(item.path)).map((item) => (
          <Route
            key={item.path}
            path={item.path}
            element={<ComingSoonPage phase={item.phase} title={item.title} text={item.text} icon={item.icon} />}
          />
        ))}
      </Route>
      <Route path="*" element={<HomePage productCatalog={productCatalog.filter((item) => item.status === 'Tayang' && Number(item.is_active ?? 1) === 1)} />} />
    </Routes>
  )
}

function ProtectedRoute({ user, authChecked, roles, children }) {
  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-center">
        <div>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-blue-50 text-brand-blue">
            <KeyRound className="h-6 w-6" />
          </div>
          <p className="font-semibold text-ink">Memeriksa sesi login...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (roles?.length && !roles.includes(user.role)) {
    return <Navigate to={user.role === 'member' ? '/member/dashboard' : '/admin'} replace />
  }

  return children
}

function RoleGate({ user, roles, children }) {
  if (!roles.includes(user?.role)) {
    return <Navigate to="/admin/pinjaman/approval" replace />
  }

  return children
}

function PublicLayout() {
  const [mobileMenuPath, setMobileMenuPath] = useState('')
  const location = useLocation()
  const informationActive = informationLinks.some((item) => item.path === location.pathname)
  const open = mobileMenuPath === location.pathname

  function toggleMobileMenu() {
    setMobileMenuPath((current) => (current === location.pathname ? '' : location.pathname))
  }

  return (
    <div className="min-h-screen bg-white text-ink">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3" onClick={() => setMobileMenuPath('')}>
            <img
              src={publicUrl('/images/logo-koperasi-ckb.jpg')}
              alt="Logo Koperasi CKB"
              className="h-10 w-10 rounded-md object-cover ring-1 ring-blue-100"
            />
            <div className="leading-tight">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-blue">CKB 2026</p>
              <p className="font-bold">Koperasi Karyawan</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 lg:flex">
            {navItems.map((item) => (
              item.label === 'Informasi' ? (
                <div key={item.path} className="group relative">
                  <NavLink
                    to={item.path}
                    className={`inline-flex items-center gap-1 text-sm font-semibold transition ${
                      informationActive ? 'text-blue-700' : 'text-slate-600 hover:text-blue-700'
                    }`}
                  >
                    {item.label}
                    <ChevronRight className="h-3.5 w-3.5 rotate-90 transition group-hover:text-blue-700" />
                  </NavLink>
                  <div className="invisible absolute left-0 top-full z-50 mt-4 w-64 translate-y-2 rounded-md border border-slate-200 bg-white p-2 opacity-0 shadow-[0_24px_70px_rgba(15,46,97,0.16)] transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                    {informationLinks.map((link) => (
                      <Link
                        key={link.path}
                        to={link.path}
                        className="block rounded-md px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `text-sm font-semibold transition ${
                      isActive ? 'text-blue-700' : 'text-slate-600 hover:text-blue-700'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Link to="/login" className="rounded-md px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Masuk
            </Link>
            <Link
              to="/kontak"
              className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
            >
              Daftar
            </Link>
          </div>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line lg:hidden"
            onClick={toggleMobileMenu}
            aria-label="Buka menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

      </header>

      {open && (
        <MobileDrawer
          title="Menu Koperasi"
          subtitle="Akses cepat halaman publik"
          onClose={() => setMobileMenuPath('')}
        >
          <nav className="grid gap-2">
            {navItems.map((item) => (
              item.label === 'Informasi' ? (
                <div key={item.path} className="rounded-md bg-slate-50 p-2">
                  <p className="px-2 py-2 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Informasi</p>
                  {informationLinks.map((link) => (
                    <NavLink
                      key={link.path}
                      to={link.path}
                      onClick={() => setMobileMenuPath('')}
                      className={({ isActive }) =>
                        `block rounded-md px-3 py-3 text-sm font-medium ${
                          isActive ? 'bg-blue-50 text-brand-blue' : 'text-slate-700 hover:bg-white'
                        }`
                      }
                    >
                      {link.label}
                    </NavLink>
                  ))}
                </div>
              ) : (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuPath('')}
                  className={({ isActive }) =>
                    `rounded-md border px-3 py-3 text-sm font-medium ${
                      isActive ? 'border-blue-100 bg-blue-50 text-brand-blue' : 'border-line bg-white text-slate-700 hover:bg-slate-50'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            ))}
          </nav>
          <div className="mt-4 grid gap-2">
            <Link
              to="/login"
              onClick={() => setMobileMenuPath('')}
              className="rounded-md bg-brand-blue px-3 py-3 text-center text-sm font-semibold text-white"
            >
              Masuk Anggota
            </Link>
            <Link
              to="/kontak"
              onClick={() => setMobileMenuPath('')}
              className="rounded-md border border-line px-3 py-3 text-center text-sm font-semibold text-slate-700"
            >
              Hubungi Pengurus
            </Link>
          </div>
        </MobileDrawer>
      )}

      <main>
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}

function SectionHeader({ eyebrow, title, text }) {
  return (
    <div className="mx-auto mb-10 max-w-3xl text-center">
      <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">{eyebrow}</p>
      <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h2>
      {text && <p className="mt-4 text-base leading-7 text-muted">{text}</p>}
    </div>
  )
}

function HomePage({ productCatalog = [] }) {
  return (
    <>
      <section className="relative">
        <div className="relative min-h-[560px] overflow-hidden sm:min-h-[680px]">
          <img src={publicUrl('/images/hero-koperasi.jpg')} alt="Layanan koperasi karyawan" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-blue-950/92 via-blue-950/72 to-blue-950/22" />
          <div className="relative mx-auto flex min-h-[560px] max-w-7xl items-center px-4 py-16 sm:min-h-[680px] sm:px-6 sm:py-20 lg:px-8">
            <div className="motion-rise max-w-3xl text-white">
              <p className="mb-5 inline-flex items-center gap-2 rounded-md border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur">
                <BadgeCheck className="h-4 w-4 text-emerald-300" />
                CKB 2026 Koperasi Karyawan
              </p>
              <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-7xl">
                Tumbuh Bersama Mensejahterakan Anggota
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-blue-50 sm:mt-6 sm:text-lg sm:leading-8">
                Portal koperasi modern untuk informasi anggota, simpan pinjam, produk, dan layanan operasional yang tertata rapi dalam satu ekosistem terpercaya.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/tentang" className="inline-flex items-center justify-center gap-2 rounded-md bg-white px-5 py-3 font-semibold text-blue-950 shadow-sm hover:bg-blue-50">
                  Pelajari Selengkapnya
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <Link to="/layanan" className="inline-flex items-center justify-center rounded-md border border-white/45 px-5 py-3 font-semibold text-white hover:bg-white/10">
                  Ajukan Pinjaman
                </Link>
              </div>
            </div>
          </div>
        </div>
        <LandingStats />
      </section>

      <ServicesPreview />
      <ProductsPreview productCatalog={productCatalog} />
      <OutsourcePreview />
      <CtaBand />
    </>
  )
}

function LandingStats() {
  return (
    <div className="relative z-10 mx-auto -mt-10 max-w-6xl px-4 sm:-mt-16 sm:px-6 lg:px-8">
        <div className="motion-rise grid overflow-hidden rounded-md border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,46,97,0.16)] md:grid-cols-3">
        {stats.map((item) => (
          <div key={item.label} className="border-b border-slate-200 p-5 text-center last:border-b-0 md:border-b-0 md:border-r md:p-7 md:last:border-r-0">
            <p className="text-3xl font-bold tracking-tight text-blue-950 sm:text-4xl">{item.value}</p>
            <p className="mt-2 text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">{item.label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function ServicesPreview() {
  return (
    <section className="bg-white px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="Layanan utama"
          title="Solusi koperasi yang tertata rapi"
          text="Setiap layanan ditempatkan dalam kartu yang jelas, seimbang, dan mudah dipindai oleh anggota maupun pengurus."
        />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {services.map((item) => {
            const Icon = item.icon
            return (
              <article key={item.title} className="motion-rise border-t-4 border-blue-700 bg-white p-7 shadow-[0_14px_45px_rgba(15,46,97,0.08)] ring-1 ring-slate-200 transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-[0_22px_60px_rgba(15,46,97,0.14)]">
                <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-md bg-blue-50 text-blue-800">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-blue-950">{item.title}</h3>
                <p className="mt-4 text-sm leading-6 text-slate-600">{item.text}</p>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function ProductsPreview({ productCatalog = [] }) {
  const featuredProducts = productCatalog.slice(0, 3)

  return (
    <section className="bg-slate-50 px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Produk katalog</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-blue-950 sm:text-4xl">Katalog produk koperasi tetap tersedia</h2>
            <p className="mt-4 max-w-2xl leading-7 text-slate-600">
              Anggota dapat melihat produk koperasi, stok, dan harga sebelum melakukan pemesanan melalui portal.
            </p>
          </div>
          <Link to="/produk" className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800">
            Lihat Semua Produk
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {(featuredProducts.length ? featuredProducts : initialProductCatalog).map((item) => (
            <article key={item.id} className="motion-rise overflow-hidden bg-white shadow-[0_14px_45px_rgba(15,46,97,0.08)] ring-1 ring-slate-200 transition hover:-translate-y-1 hover:ring-blue-200 hover:shadow-[0_22px_60px_rgba(15,46,97,0.14)]">
              <img src={publicUrl(item.image || '/images/pasar-murah-ckb.jpg')} alt={item.name} className="h-52 w-full object-cover" />
              <div className="p-6">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">{item.category || 'Produk Koperasi'}</p>
                <h3 className="mt-3 text-xl font-bold text-blue-950">{item.name}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{item.description || 'Produk koperasi untuk kebutuhan anggota.'}</p>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <span className="text-lg font-bold text-emerald-600">{formatCurrency(item.price || 0)}</span>
                  <span className="rounded-md bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">Stok {item.stock ?? '-'}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function OutsourcePreview() {
  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl rounded-md bg-brand-navy p-6 text-white shadow-soft sm:p-10 lg:p-12">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-gold">Jasa outsource</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Driver dan OB sebagai domain operasional terpisah.</h2>
            <p className="mt-5 leading-7 text-blue-100">
              Referensi prosesnya berasal dari `CKBSYS`: data tenaga, absensi, lembur, payroll, slip, dan laporan. Di
              `CKB2026`, modul ini akan dibuat bersih agar tidak bercampur dengan simpan pinjam.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {['Master tenaga', 'Penempatan', 'Absensi dan lembur', 'Payroll/tagihan jasa'].map((item) => (
              <div key={item} className="rounded-md border border-white/15 bg-white/10 p-5">
                <p className="font-semibold">{item}</p>
                <p className="mt-2 text-sm text-blue-100">Disiapkan untuk fase setelah core koperasi stabil.</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function CtaBand() {
  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 rounded-md border border-line bg-white p-6 shadow-soft sm:p-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Fase 1</p>
          <h2 className="mt-2 text-2xl font-bold">Landing page siap menjadi pintu masuk aplikasi.</h2>
          <p className="mt-2 text-muted">Berikutnya: auth, role, dashboard admin, dan dashboard anggota.</p>
        </div>
        <Link
          to="/kontak"
          className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-gold px-5 py-3 font-semibold text-ink transition hover:bg-amber-300"
        >
          Kontak Pengurus
          <ChevronRight className="h-5 w-5" />
        </Link>
      </div>
    </section>
  )
}

function AboutPage() {
  return (
    <PageShell>
      <div className="grid gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:items-center">
        <div>
          <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-md bg-blue-50 text-brand-blue">
            <Building2 className="h-7 w-7" />
          </div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Tentang koperasi</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight">Koperasi internal untuk kesejahteraan karyawan.</h1>
          <p className="mt-5 text-lg leading-8 text-muted">
            Koperasi dikelola mandiri oleh admin dan pengurus, tanpa integrasi HRD. Semua karyawan perusahaan menjadi
            anggota koperasi dan dapat mengakses layanan sesuai status keanggotaan.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {[
              ['Profil badan usaha', '/tentang'],
              ['Sejarah koperasi', '/tentang'],
              ['Visi dan misi', '/tentang'],
              ['Struktur organisasi', '/struktur-organisasi'],
            ].map(([item, path]) => (
              <Link key={item} to={path} className="flex items-center gap-3 rounded-md border border-line bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
                <BadgeCheck className="h-5 w-5 shrink-0 text-brand-green" />
                <span className="font-semibold">{item}</span>
              </Link>
            ))}
          </div>
        </div>
        <div className="overflow-hidden rounded-md border border-line bg-white shadow-soft">
          <img src={publicUrl('/images/logo-depan-ckb.jpg')} alt="Identitas Koperasi CKB" className="h-[480px] w-full object-contain p-4" />
        </div>
      </div>

      <div className="mt-16 grid gap-5 lg:grid-cols-3">
        {referencePanels.map((item) => (
          <article key={item.title} className="overflow-hidden rounded-md border border-line bg-white shadow-sm">
            <div className="flex h-72 items-center justify-center bg-slate-100 p-3">
              <img src={publicUrl(item.image)} alt={item.title} className="max-h-full w-full object-contain" />
            </div>
            <div className="p-5">
              <h2 className="text-lg font-bold">{item.title}</h2>
              <p className="mt-3 text-sm leading-6 text-muted">{item.text}</p>
            </div>
          </article>
        ))}
      </div>
    </PageShell>
  )
}

function ServicesPage() {
  return (
    <PageShell>
      <div className="grid gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
        <div>
          <SectionHeader
            eyebrow="Layanan simpan pinjam"
            title="Simpanan, pinjaman, angsuran, dan laporan dasar"
            text="Modul core koperasi mengikuti PRD: master anggota, simpanan pokok/wajib/sukarela, pinjaman dasar, angsuran, laporan, import Excel, dan audit log."
          />
          <div className="grid gap-5 md:grid-cols-3">
            {[
              ['Simpanan', 'Pokok, wajib, sukarela, mutasi, dan saldo anggota.', CircleDollarSign],
              ['Pinjaman', 'Pengajuan, verifikasi, approval, pencairan, dan jadwal.', CreditCard],
              ['Laporan', 'Ringkasan anggota, saldo, pinjaman, tunggakan, dan ekspor.', ClipboardList],
            ].map(([title, text, Icon]) => (
              <article key={title} className="rounded-md border border-line bg-white p-6 shadow-sm">
                <Icon className="h-8 w-8 text-brand-blue" />
                <h3 className="mt-5 text-xl font-bold">{title}</h3>
                <p className="mt-3 leading-7 text-muted">{text}</p>
              </article>
            ))}
          </div>
        </div>
        <aside className="overflow-hidden rounded-md border border-line bg-white shadow-soft">
          <div className="bg-brand-navy p-5 text-white">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-gold">Referensi layanan</p>
            <h2 className="mt-2 text-2xl font-bold">Materi simpan pinjam CKB</h2>
          </div>
          <div className="bg-slate-100 p-4">
            <img src={publicUrl('/images/simpan-pinjam-detail.png')} alt="Detail simpan pinjam CKB" className="max-h-[520px] w-full object-contain" />
          </div>
        </aside>
      </div>
    </PageShell>
  )
}

function formatCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatReceiptCurrency(value) {
  return `Rp. ${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value || 0))}`
}

function terbilangRupiah(value) {
  const words = ['', 'SATU', 'DUA', 'TIGA', 'EMPAT', 'LIMA', 'ENAM', 'TUJUH', 'DELAPAN', 'SEMBILAN', 'SEPULUH', 'SEBELAS']
  const spell = (number) => {
    const n = Math.floor(Number(number || 0))
    if (n < 12) return words[n]
    if (n < 20) return `${spell(n - 10)} BELAS`
    if (n < 100) return `${spell(Math.floor(n / 10))} PULUH ${spell(n % 10)}`.trim()
    if (n < 200) return `SERATUS ${spell(n - 100)}`.trim()
    if (n < 1000) return `${spell(Math.floor(n / 100))} RATUS ${spell(n % 100)}`.trim()
    if (n < 2000) return `SERIBU ${spell(n - 1000)}`.trim()
    if (n < 1000000) return `${spell(Math.floor(n / 1000))} RIBU ${spell(n % 1000)}`.trim()
    if (n < 1000000000) return `${spell(Math.floor(n / 1000000))} JUTA ${spell(n % 1000000)}`.trim()
    return `${spell(Math.floor(n / 1000000000))} MILYAR ${spell(n % 1000000000)}`.trim()
  }
  return `${spell(Math.round(Number(value || 0))).replace(/\s+/g, ' ')} RUPIAH`
}

function formatDateTime(value) {
  if (!value) {
    return '-'
  }
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(String(value).replace(' ', 'T')))
}

function formatDate(value) {
  if (!value) {
    return '-'
  }
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(String(value).replace(' ', 'T')))
}

function compareGridValue(a, b) {
  const first = a ?? ''
  const second = b ?? ''
  const firstNumber = Number(first)
  const secondNumber = Number(second)
  if (first !== '' && second !== '' && Number.isFinite(firstNumber) && Number.isFinite(secondNumber)) {
    return firstNumber - secondNumber
  }
  return String(first).localeCompare(String(second), 'id-ID', { numeric: true, sensitivity: 'base' })
}

function SortableDataGrid({ columns, rows, rowKey = (row) => row.id, empty = 'Belum ada data.', minWidth = '900px' }) {
  const firstSortable = columns.find((column) => column.sortable !== false)
  const [sort, setSort] = useState(firstSortable ? { key: firstSortable.key, direction: 'asc' } : { key: '', direction: 'asc' })
  const activeColumn = columns.find((column) => column.key === sort.key)
  const sortableColumns = columns.filter((column) => column.sortable !== false)
  const mobileColumns = columns.filter((column) => column.mobileHidden !== true)
  const sortedRows = [...rows].sort((a, b) => {
    if (!activeColumn) {
      return 0
    }
    const getValue = activeColumn.sortValue ?? ((row) => row[activeColumn.key])
    const result = compareGridValue(getValue(a), getValue(b))
    return sort.direction === 'asc' ? result : -result
  })

  function updateSort(column) {
    if (column.sortable === false) {
      return
    }
    setSort((current) => ({
      key: column.key,
      direction: current.key === column.key && current.direction === 'asc' ? 'desc' : 'asc',
    }))
  }

  return (
    <>
      <div className="space-y-3 sm:hidden">
        {sortableColumns.length > 0 && (
          <div className="rounded-md border border-line bg-slate-50 p-3">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Urutkan data</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {sortableColumns.map((column) => {
                const active = sort.key === column.key
                return (
                  <button
                    key={column.key}
                    type="button"
                    onClick={() => updateSort(column)}
                    className={`inline-flex items-center gap-1 rounded-md border px-3 py-2 text-xs font-semibold ${
                      active ? 'border-blue-100 bg-blue-50 text-brand-blue' : 'border-line bg-white text-slate-600'
                    }`}
                  >
                    <span>{column.label}</span>
                    {active && sort.direction === 'asc' && <ArrowUp aria-label="Urut naik" className="h-3 w-3 shrink-0 text-emerald-600" />}
                    {active && sort.direction === 'desc' && <ArrowDown aria-label="Urut turun" className="h-3 w-3 shrink-0 text-red-600" />}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {sortedRows.length > 0 && (
          <div className="grid gap-3">
            {sortedRows.map((row, index) => (
              <article key={rowKey(row, index)} className={`rounded-md border border-line p-4 shadow-card ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}`}>
                <div className="grid gap-3">
                  {mobileColumns.map((column) => (
                    <div key={column.key} className="grid gap-1 border-b border-slate-100 pb-3 last:border-b-0 last:pb-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">{column.label}</p>
                      <div className={`text-sm text-ink ${column.align === 'right' ? 'text-left' : ''}`}>
                        {column.render ? column.render(row) : row[column.key]}
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}

        {rows.length === 0 && <p className="rounded-md border border-line bg-white p-4 text-sm text-muted">{empty}</p>}
      </div>

      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full border-collapse text-left text-sm" style={{ minWidth }}>
          <thead className="bg-slate-100 text-xs font-bold uppercase tracking-[0.12em] text-slate-600">
            <tr>
              {columns.map((column) => {
                const active = sort.key === column.key
                return (
                  <th key={column.key} className={`px-5 py-4 ${column.headerClassName ?? ''}`}>
                    <button
                      type="button"
                      disabled={column.sortable === false}
                      onClick={() => updateSort(column)}
                      className={`inline-flex items-center gap-1 text-left font-bold uppercase tracking-[0.12em] ${column.sortable === false ? 'cursor-default' : 'hover:text-brand-blue'} ${column.align === 'right' ? 'justify-end text-right' : ''}`}
                    >
                      {column.label}
                      {active && sort.direction === 'asc' && <ArrowUp aria-label="Urut naik" className="h-3 w-3 shrink-0 text-emerald-600" />}
                      {active && sort.direction === 'desc' && <ArrowDown aria-label="Urut turun" className="h-3 w-3 shrink-0 text-red-600" />}
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row, index) => (
              <tr key={rowKey(row, index)} className={`${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'} border-b border-line align-top last:border-b-0 hover:bg-blue-50/50`}>
                {columns.map((column) => (
                  <td key={column.key} className={`px-5 py-4 ${column.align === 'right' ? 'text-right' : ''} ${column.className ?? ''}`}>
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="border-t border-line p-6 text-sm text-muted">{empty}</p>}
      </div>
    </>
  )
}

function MobileDrawer({ title, subtitle = '', onClose, side = 'right', children }) {
  const panelRef = useRef(null)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => panelRef.current?.focus(), 0)

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  return createPortal(
    <div className="fixed inset-0 z-[95] bg-blue-950/55 backdrop-blur-sm lg:hidden">
      <button type="button" className="absolute inset-0 h-full w-full cursor-default" onClick={onClose} aria-label="Tutup menu mobile" />
      <section
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        className={`absolute inset-y-0 ${side === 'left' ? 'left-0' : 'right-0'} flex w-[min(92vw,24rem)] max-w-full flex-col bg-white shadow-[0_24px_70px_rgba(15,23,42,0.28)] outline-none`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line bg-slate-50 px-5 py-5">
          <div>
            <h2 className="text-lg font-bold text-blue-950">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-white text-slate-700 hover:bg-slate-100" title="Tutup">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {children}
        </div>
      </section>
    </div>,
    document.body,
  )
}

function CenteredModal({ title, subtitle = '', onClose, children, footer = null, maxWidth = 'max-w-2xl' }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => dialogRef.current?.focus(), 0)

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-blue-950/55 p-3 backdrop-blur-sm">
      <section
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        className={`my-auto w-full ${maxWidth} max-h-[calc(100vh-1.5rem)] overflow-hidden rounded-lg bg-white shadow-[0_24px_70px_rgba(15,23,42,0.28)] outline-none`}
      >
        <div className="flex min-h-16 items-center justify-between gap-4 border-b border-line bg-slate-50 px-5 py-3">
          <div>
            <h2 className="text-xl font-bold text-blue-950">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-white text-slate-700 hover:bg-slate-100" title="Tutup">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[calc(100vh-8.5rem)] overflow-y-auto">
          {children}
        </div>
        {footer && <div className="border-t border-line bg-white px-5 py-3">{footer}</div>}
      </section>
    </div>,
    document.body,
  )
}

function addMonths(date, months) {
  const result = new Date(date)
  const day = result.getDate()
  result.setMonth(result.getMonth() + months)
  if (result.getDate() < day) {
    result.setDate(0)
  }
  return result
}

function toInputDateValue(date) {
  return date.toISOString().slice(0, 10)
}

function buildInstallmentPreview({ principal, tenor, rate, method, startDate }) {
  const amount = Math.max(0, Number(principal || 0))
  const months = Math.max(1, Number(tenor || 1))
  const monthlyRate = Math.max(0, Number(rate || 0)) / 100
  const mode = String(method || 'FLAT').toUpperCase()
  const start = startDate ? new Date(startDate) : new Date()
  let remaining = amount

  return Array.from({ length: months }, (_, index) => {
    const dueDate = addMonths(start, index + 1)
    let principalPart = Math.min(Math.ceil(amount / months), remaining)
    let interestPart

    if (mode === 'EFEKTIF') {
      interestPart = Math.round(remaining * monthlyRate)
    } else if (mode === 'ANUITAS' && monthlyRate > 0) {
      const payment = Math.round((amount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months)))
      interestPart = Math.round(remaining * monthlyRate)
      principalPart = Math.max(0, Math.min(remaining, payment - interestPart))
    } else {
      interestPart = Math.round(amount * monthlyRate)
    }

    const total = Math.max(0, principalPart + interestPart)
    remaining = Math.max(0, remaining - principalPart)

    return {
      no: index + 1,
      dueDate: toInputDateValue(dueDate),
      principal: principalPart,
      interest: interestPart,
      total,
      remaining,
    }
  })
}

function stageLabel(stage) {
  return {
    atasan: 'Atasan',
    pengurus: 'Pengurus',
    comben: 'Comben',
    final_pengurus: 'Final Pengurus',
    done: 'Selesai',
  }[stage] ?? stage
}

function canApproveStage(role, stage) {
  if (CORE_ADMIN_ROLES.includes(role)) {
    return true
  }
  if (stage === 'atasan') {
    return role === 'atasan'
  }
  if (stage === 'pengurus' || stage === 'final_pengurus') {
    return role === 'pengurus'
  }
  if (stage === 'comben') {
    return role === 'comben'
  }
  return false
}

function ProductsPage({ productCatalog }) {
  return (
    <PageShell>
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Produk koperasi</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight">Katalog produk untuk kebutuhan anggota.</h1>
          <p className="mt-5 leading-7 text-muted">
            Modul produk akan mengelola kategori, stok, mutasi, katalog anggota, pesanan, dan status pemrosesan.
          </p>
          <div className="mt-7 grid gap-3">
            {productHighlights.map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-md border border-line bg-white p-4">
                <Package className="h-5 w-5 text-brand-green" />
                <span className="font-semibold">{item}</span>
              </div>
            ))}
          </div>
        </div>
        <img src={publicUrl('/images/pasar-murah-ckb.jpg')} alt="Poster pasar murah CKB" className="h-[420px] w-full rounded-md object-cover shadow-soft" />
      </div>

      <div className="mt-16">
        <SectionHeader
          eyebrow="Katalog contoh"
          title="Produk yang dapat dikelola dari admin"
          text="Contoh ini menunjukkan bagaimana koperasi dapat memasukkan produk harian seperti buah alpukat atau produk konsinyasi seperti motor listrik."
        />
        <div className="grid gap-5 md:grid-cols-2">
          {productCatalog.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-md border border-line bg-white shadow-sm">
              <div className="flex h-56 items-center justify-center bg-slate-100">
                <img src={publicUrl(item.image)} alt={item.name} className="h-full w-full object-cover" />
              </div>
              <div className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-brand-blue">{item.category}</p>
                    <h2 className="mt-1 text-xl font-bold">{item.name}</h2>
                  </div>
                  <span className="rounded-md bg-green-50 px-3 py-1 text-xs font-bold text-brand-green">{item.status}</span>
                </div>
                <p className="mt-3 text-sm leading-6 text-muted">{item.description}</p>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <p className="text-lg font-bold">{formatCurrency(item.price)}</p>
                  <p className="text-sm text-muted">Stok {item.stock} {item.unit}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </PageShell>
  )
}

function OutsourcePage() {
  return (
    <ContentPage
      eyebrow="Jasa outsource"
      title="Layanan driver dan OB akan dibangun sebagai modul operasional."
      text="Domain ini memakai CKBSYS sebagai referensi proses lama: master tenaga, penempatan, absensi, lembur, payroll, slip gaji, dan laporan. Implementasi final dilakukan setelah analisis detail modul lama."
      icon={Users}
    />
  )
}

function OrganizationPage() {
  return (
    <PageShell>
      <SectionHeader
        eyebrow="Struktur organisasi"
        title="Susunan pengurus koperasi"
        text="Placeholder konten resmi untuk pengurus, unit usaha, dan layanan. Struktur final dapat disesuaikan saat data organisasi sudah lengkap."
      />
      <div className="mx-auto max-w-4xl space-y-4">
        {organization.map((item, index) => (
          <div key={item.role} className="flex gap-4 rounded-md border border-line bg-white p-5 shadow-sm">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-50 font-bold text-brand-blue">
              {index + 1}
            </div>
            <div>
              <h3 className="font-bold">{item.role}</h3>
              <p className="mt-1 text-muted">{item.name}</p>
            </div>
          </div>
        ))}
      </div>
    </PageShell>
  )
}

function FaqPage() {
  return (
    <PageShell>
      <SectionHeader eyebrow="FAQ" title="Pertanyaan yang sering muncul" text="Ringkasan aturan penting dari PRD dan planning CKB2026." />
      <div className="mx-auto max-w-4xl space-y-4">
        {faqs.map((item) => (
          <article key={item.question} className="rounded-md border border-line bg-white p-5 shadow-sm">
            <div className="flex gap-3">
              <HelpCircle className="mt-1 h-5 w-5 shrink-0 text-brand-blue" />
              <div>
                <h3 className="font-bold">{item.question}</h3>
                <p className="mt-2 leading-7 text-muted">{item.answer}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </PageShell>
  )
}

function ContactPage() {
  return (
    <PageShell>
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Kontak pengurus</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight">Hubungi pengurus koperasi.</h1>
          <p className="mt-5 leading-7 text-muted">
            Informasi kontak ini masih placeholder untuk Fase 1. Nanti bisa dipindahkan ke settings atau CMS ringan.
          </p>
        </div>
        <div className="grid gap-4">
          {[
            [Phone, 'Telepon', '(021) 0000-0000'],
            [Mail, 'Email', 'pengurus@koperasi.local'],
            [MapPin, 'Alamat', 'Kantor koperasi karyawan'],
          ].map(([Icon, label, value]) => (
            <div key={label} className="flex gap-4 rounded-md border border-line bg-white p-5 shadow-sm">
              <Icon className="h-6 w-6 text-brand-blue" />
              <div>
                <p className="font-bold">{label}</p>
                <p className="mt-1 text-muted">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageShell>
  )
}

function LoginPage({ currentUser, setCurrentUser }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: 'admin', password: 'car' })
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (currentUser?.role === 'member') {
      navigate('/member/dashboard', { replace: true })
      return
    }

    if (currentUser) {
      navigate('/admin', { replace: true })
    }
  }, [currentUser, navigate])

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleLogin(event) {
    event.preventDefault()
    setLoading(true)
    setMessage('Memeriksa akun...')

    try {
      const payload = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(form),
      })

      localStorage.setItem(AUTH_TOKEN_KEY, payload.token)
      setCurrentUser(payload.user)
      setMessage('Login berhasil.')
      navigate(payload.user.role === 'member' ? '/member/dashboard' : '/admin', { replace: true })
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageShell>
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-stretch">
        <div className="kt-card p-6 sm:p-8">
          <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-md bg-blue-50 text-brand-blue">
            <KeyRound className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Login Fase 2</p>
          <h1 className="mt-3 text-3xl font-bold">Masuk ke Koperasi Web App</h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            Auth sementara sudah aktif lewat API PHP lokal. Saat migrasi Laravel, alur ini menjadi dasar untuk Sanctum,
            role, dan guard dashboard.
          </p>

          <form className="mt-6 space-y-4" onSubmit={handleLogin}>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Username / Email</span>
              <input
                className="w-full rounded-md border border-line px-4 py-3"
                value={form.email}
                onChange={(event) => updateForm('email', event.target.value)}
                placeholder="admin"
                type="text"
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Password</span>
              <input
                className="w-full rounded-md border border-line px-4 py-3"
                value={form.password}
                onChange={(event) => updateForm('password', event.target.value)}
                placeholder="car"
                type="password"
              />
            </label>
            {message && <p className="rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
            <button className="w-full rounded-md bg-brand-blue px-4 py-3 font-semibold text-white disabled:opacity-60" disabled={loading}>
              {loading ? 'Memproses...' : 'Login'}
            </button>
          </form>
        </div>

        <div className="rounded-md border border-slate-800 bg-brand-navy p-6 text-white shadow-float sm:p-8">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-gold">Akun demo</p>
          <div className="mt-5 grid gap-4">
            {[
              ['Admin Koperasi', 'admin', 'car', 'Akses dashboard, CMS konten, dan produk.'],
              ['Admin Email', 'admin@ckb.local', 'admin123', 'Akses admin demo lama.'],
              ['Anggota Demo', 'anggota@ckb.local', 'anggota123', 'Akses dashboard anggota awal.'],
            ].map(([name, email, password, text]) => (
              <button
                key={email}
                type="button"
                onClick={() => setForm({ email, password })}
                className="rounded-md border border-white/10 bg-white/5 p-4 text-left transition hover:bg-white/10"
              >
                <p className="font-bold">{name}</p>
                <p className="mt-2 text-sm text-blue-100">{email}</p>
                <p className="mt-1 text-sm text-blue-100">{password}</p>
                <p className="mt-3 text-sm leading-6 text-slate-300">{text}</p>
              </button>
            ))}
          </div>
          <Link to="/" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-gold">
            Kembali ke website
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </PageShell>
  )
}

function UserMenu({ user, onLogout, notificationUnread = 0, mobileStack = false }) {
  const navigate = useNavigate()
  const notificationPath = ADMIN_ROLES.includes(user?.role) ? '/admin/notifikasi' : '/member/notifikasi'

  async function logout() {
    await onLogout()
    navigate('/login', { replace: true })
  }

  return (
    <div className={`flex gap-2 ${mobileStack ? 'w-full flex-col sm:w-auto sm:flex-row sm:flex-wrap sm:items-center' : 'flex-wrap items-center'}`}>
      <Link
        to={notificationPath}
        className={`relative inline-flex items-center justify-center rounded-md border border-line bg-white text-muted shadow-card hover:text-brand-blue ${mobileStack ? 'h-10 w-full sm:w-10' : 'h-10 w-10'}`}
        aria-label="Notifikasi"
      >
        <Bell className="h-4 w-4" />
        {notificationUnread > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-5 text-white">{notificationUnread}</span>}
      </Link>
      <div className={`flex h-10 items-center gap-2 rounded-md border border-line bg-white px-3 text-sm shadow-card ${mobileStack ? 'w-full sm:w-auto' : ''}`}>
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-50 font-bold text-brand-blue">
          {(user?.name ?? 'U').slice(0, 1)}
        </div>
        <div className="leading-tight">
          <p className="font-semibold">{user?.name ?? 'User'}</p>
          <p className="text-xs uppercase tracking-wide text-muted">{user?.role ?? 'member'}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={logout}
        className={`inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-blue px-4 text-sm font-semibold text-white shadow-card hover:bg-blue-600 ${mobileStack ? 'w-full sm:w-auto' : ''}`}
      >
        <LogOut className="h-4 w-4" />
        Logout
      </button>
    </div>
  )
}

function ComingSoonPage({ phase, title, text, icon: Icon }) {
  return (
    <div className="space-y-6">
      <section className="kt-card overflow-hidden">
        <div className="grid gap-6 p-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">{phase}</p>
            <h1 className="mt-2 text-3xl font-bold">{title}</h1>
            <p className="mt-3 max-w-3xl leading-7 text-muted">{text}</p>
          </div>
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-md bg-blue-50 text-brand-blue">
            <Icon className="h-8 w-8" />
          </span>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          ['Status', 'Coming soon', ShieldCheck],
          ['Prioritas', phase === 'Fase 7' ? 'Mulai dianalisis' : 'Menu disiapkan', ClipboardList],
          ['Catatan', 'Belum ada transaksi', FileText],
        ].map(([label, value, CardIcon]) => (
          <article key={label} className="kt-card-hover p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">{label}</p>
              <span className="kt-icon-box">
                <CardIcon className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-4 text-xl font-bold">{value}</p>
          </article>
        ))}
      </div>

      {phase === 'Fase 7' && (
        <section className="kt-card p-6">
          <h2 className="text-xl font-bold">Langkah awal Fase 7</h2>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {['Analisis tabel dan halaman CKBSYS untuk karyawan outsource.', 'Petakan absensi, lembur, payroll, slip, dan laporan lama.', 'Tentukan skema CKB2026 yang terpisah dari koperasi simpan pinjam.', 'Buat baseline master tenaga, penempatan, absensi, dan rekap tagihan.'].map((item, index) => (
              <div key={item} className="flex gap-3 rounded-md border border-line p-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-sm font-bold text-brand-blue">
                  {index + 1}
                </div>
                <p className="text-sm leading-6 text-muted">{item}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function NotificationsPage({ notifications, onRefresh }) {
  const [message, setMessage] = useState('')

  async function markRead(notificationId) {
    setMessage('Menandai notifikasi...')
    try {
      await apiRequest(`/notifications/${notificationId}/read`, { method: 'PUT' })
      await onRefresh()
      setMessage('Notifikasi ditandai dibaca.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function markAllRead() {
    setMessage('Menandai semua notifikasi...')
    try {
      await apiRequest('/notifications/read-all', { method: 'POST' })
      await onRefresh()
      setMessage('Semua notifikasi ditandai dibaca.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-5">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Notifikasi</p>
            <h1 className="mt-1 text-2xl font-bold">Aktivitas terbaru koperasi</h1>
          </div>
          <button type="button" onClick={markAllRead} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">
            Tandai Semua Dibaca
          </button>
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>
      <section className="grid gap-3">
        {notifications.map((item) => (
          <article key={item.id} className={`rounded-md border p-4 shadow-sm ${item.is_read ? 'border-line bg-white' : 'border-blue-100 bg-blue-50'}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-bold text-ink">{item.title}</p>
                <p className="mt-1 text-sm leading-6 text-muted">{item.message}</p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted">{formatDateTime(item.created_at)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {item.link && (
                  <Link to={item.link} className="rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold">
                    Buka
                  </Link>
                )}
                {!item.is_read && (
                  <button type="button" onClick={() => markRead(item.id)} className="rounded-md bg-brand-blue px-3 py-2 text-sm font-semibold text-white">
                    Dibaca
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
        {notifications.length === 0 && <p className="kt-card p-6 text-sm text-muted">Belum ada notifikasi.</p>}
      </section>
    </div>
  )
}

function MemberLayout({ currentUser, onLogout, notificationUnread = 0 }) {
  const [mobileNavOpenPath, setMobileNavOpenPath] = useState('')
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const previewMemberId = searchParams.get('preview_member_id')
  const isAdminPreview = Boolean(previewMemberId && CORE_ADMIN_ROLES.includes(currentUser?.role))
  const previewSuffix = isAdminPreview ? `?preview_member_id=${encodeURIComponent(previewMemberId)}` : ''
  const routeSignature = `${location.pathname}${location.search}`
  const mobileNavOpen = mobileNavOpenPath === routeSignature
  const memberNav = [
    { label: 'Dashboard', path: '/member/dashboard' },
    { label: 'Profil', path: '/member/profil' },
    { label: 'Simpanan', path: `/member/simpanan${previewSuffix}` },
    { label: 'Pinjaman', path: `/member/pinjaman${previewSuffix}` },
    { label: 'Ajukan Pinjaman', path: '/member/pinjaman/ajukan' },
    { label: 'Produk', path: '/member/produk' },
    { label: 'Pesanan', path: '/member/pesanan' },
    { label: 'Notifikasi', path: '/member/notifikasi' },
  ].filter((item) => !isAdminPreview || ['Simpanan', 'Pinjaman'].includes(item.label))

  function toggleMobileNav() {
    setMobileNavOpenPath((current) => (current === routeSignature ? '' : routeSignature))
  }

  return (
    <div className="min-h-screen kt-page">
      <header className="border-b border-line bg-white/90 shadow-card backdrop-blur">
        <div className="mx-auto flex min-h-20 max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <img src={publicUrl('/images/logo-koperasi-ckb.jpg')} alt="Logo Koperasi CKB" className="h-11 w-11 rounded-md object-cover" />
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-blue">Member Area</p>
              <p className="font-bold">Koperasi CKB</p>
            </div>
          </Link>
          <UserMenu user={currentUser} onLogout={onLogout} notificationUnread={notificationUnread} mobileStack />
        </div>
        <div className="border-t border-line sm:hidden">
          <div className="mx-auto max-w-7xl px-4 py-3">
            <button
              type="button"
              onClick={toggleMobileNav}
              className="flex w-full items-center justify-between rounded-md border border-line bg-white px-4 py-3 text-sm font-semibold text-ink shadow-card"
              aria-expanded={mobileNavOpen}
            >
              <span>Menu Anggota</span>
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <nav className="mx-auto hidden max-w-7xl gap-2 overflow-x-auto border-t border-line px-4 py-3 sm:flex sm:px-6 lg:px-8">
          {memberNav.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/member/dashboard'}
              className={({ isActive }) =>
                `shrink-0 rounded-md px-3 py-2 text-sm font-semibold ${
                  isActive ? 'bg-blue-50 text-brand-blue' : 'text-muted hover:bg-slate-50 hover:text-ink'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      {mobileNavOpen && (
        <MobileDrawer
          title="Menu Anggota"
          subtitle="Navigasi area member"
          onClose={() => setMobileNavOpenPath('')}
        >
          <nav className="grid gap-2">
            {memberNav.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/member/dashboard'}
                onClick={() => setMobileNavOpenPath('')}
                className={({ isActive }) =>
                  `rounded-md border px-3 py-3 text-sm font-semibold ${
                    isActive ? 'border-blue-100 bg-blue-50 text-brand-blue' : 'border-line bg-white text-muted shadow-card hover:bg-slate-50 hover:text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </MobileDrawer>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  )
}

function MemberDashboard({ currentUser, productCatalog }) {
  const memberCards = [
    ['Saldo simpanan', 'Rp 0', WalletCards],
    ['Pinjaman berjalan', '0', CreditCard],
    ['Pesanan aktif', '0', ShoppingBag],
    ['Notifikasi', '0', Mail],
  ]

  return (
    <div className="space-y-6">
      <section className="rounded-md border border-line bg-white p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Dashboard anggota</p>
        <h1 className="mt-2 text-3xl font-bold">Selamat datang, {currentUser?.name ?? 'Anggota'}.</h1>
        <p className="mt-3 max-w-3xl leading-7 text-muted">
          Area anggota ini adalah baseline Fase 2. Modul profil, simpanan, pinjaman, produk, pesanan, dan notifikasi
          akan dipecah menjadi halaman sendiri pada fase berikutnya.
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-4">
        {memberCards.map(([label, value, Icon]) => (
          <article key={label} className="kt-card-hover p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">{label}</p>
              <span className="kt-icon-box">
                <Icon className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold">{value}</p>
          </article>
        ))}
      </div>

      <section className="kt-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Produk koperasi terbaru</h2>
            <p className="mt-1 text-sm text-muted">Katalog publik mulai disiapkan untuk area anggota.</p>
          </div>
          <Link to="/produk" className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-2 text-sm font-semibold">
            Lihat katalog
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {productCatalog.slice(0, 3).map((item) => (
            <article key={item.id} className="rounded-md border border-line p-4">
              <img src={publicUrl(item.image)} alt={item.name} className="h-32 w-full rounded-md object-cover" />
              <p className="mt-3 font-bold">{item.name}</p>
              <p className="mt-1 text-sm text-muted">{formatCurrency(item.price)} / {item.unit}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

function AdminAuditLogPage({ auditLogs }) {
  const [filters, setFilters] = useState({ module: '', q: '' })
  const [selectedLog, setSelectedLog] = useState(null)
  const filteredLogs = auditLogs.filter((log) => {
    const matchModule = filters.module ? log.module === filters.module : true
    const keyword = filters.q.toLowerCase()
    const matchKeyword = keyword ? `${log.action} ${log.entity_type} ${log.user_name ?? ''}`.toLowerCase().includes(keyword) : true
    return matchModule && matchKeyword
  })

  return (
    <div className="space-y-5">
      <section className="rounded-md border border-line bg-white p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Audit Log</p>
        <h1 className="mt-1 text-2xl font-bold">Jejak aktivitas sistem</h1>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <select className="rounded-md border border-line px-3 py-2 text-sm" value={filters.module} onChange={(event) => setFilters((current) => ({ ...current, module: event.target.value }))}>
            <option value="">Semua modul</option>
            <option value="savings">Simpanan</option>
            <option value="loans">Pinjaman</option>
            <option value="orders">Pesanan</option>
            <option value="products">Produk</option>
          </select>
          <input className="rounded-md border border-line px-3 py-2 text-sm" placeholder="Cari aksi/user" value={filters.q} onChange={(event) => setFilters((current) => ({ ...current, q: event.target.value }))} />
        </div>
      </section>
      <section className="kt-card overflow-hidden">
        <SortableDataGrid
          rows={filteredLogs}
          empty="Belum ada audit log."
          minWidth="900px"
          columns={[
            { key: 'module', label: 'Modul', render: (log) => <span className="font-bold text-blue-950">{log.module}</span> },
            { key: 'action', label: 'Aksi', render: (log) => <span className="font-semibold">{log.action}</span> },
            { key: 'entity', label: 'Entity', sortValue: (log) => `${log.entity_type} ${log.entity_id}`, render: (log) => <span>{log.entity_type} #{log.entity_id}</span> },
            { key: 'user_name', label: 'User', render: (log) => log.user_name || 'Sistem' },
            { key: 'created_at', label: 'Waktu', sortValue: (log) => log.created_at, render: (log) => formatDateTime(log.created_at) },
            {
              key: 'actions',
              label: 'Aksi',
              sortable: false,
              align: 'right',
              render: (log) => (
                <button type="button" onClick={() => setSelectedLog(log)} className="rounded-md border border-line bg-white px-3 py-2 text-xs font-semibold text-blue-950 hover:bg-slate-50">
                  Detail
                </button>
              ),
            },
          ]}
        />
      </section>
      {selectedLog && (
        <CenteredModal
          title={`${selectedLog.module} / ${selectedLog.action}`}
          subtitle={`${selectedLog.entity_type} #${selectedLog.entity_id} oleh ${selectedLog.user_name || 'Sistem'} pada ${formatDateTime(selectedLog.created_at)}`}
          onClose={() => setSelectedLog(null)}
        >
          <pre className="m-6 max-h-[420px] overflow-auto rounded-md bg-slate-950 p-4 text-xs text-slate-100">
            {JSON.stringify(selectedLog.payload ?? {}, null, 2)}
          </pre>
        </CenteredModal>
      )}
    </div>
  )
}

function AdminSavingsPage() {
  const navigate = useNavigate()
  const [filters, setFilters] = useState({ q: '', status: 'active' })
  const [dashboard, setDashboard] = useState({
    summary: { active_members: 0, members_with_ledger: 0, current_month_transactions: 0, principal: 0, mandatory: 0, voluntary: 0, interest: 0, total_balance: 0 },
    members: [],
    pagination: { page: 1, per_page: 50, total: 0, total_pages: 1 },
  })
  const [page, setPage] = useState(1)
  const [periodForm, setPeriodForm] = useState({ period_month: new Date().toISOString().slice(0, 7), notes: '' })
  const [periods, setPeriods] = useState([])
  const [message, setMessage] = useState('')

  async function loadDashboard(targetPage = page) {
    try {
      const query = new URLSearchParams({ q: filters.q, status: filters.status, page: String(targetPage), per_page: '50' })
      const payload = await apiRequest(`/savings/ledger-dashboard?${query}`)
      setDashboard(payload.data)
      setMessage('')
    } catch (error) {
      setMessage(error.message)
    }
  }

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      try {
        const query = new URLSearchParams({ q: filters.q, status: filters.status, page: String(page), per_page: '50' })
        const payload = await apiRequest(`/savings/ledger-dashboard?${query}`)
        if (active) {
          setDashboard(payload.data)
          setMessage('')
        }
      } catch (error) {
        if (active) setMessage(error.message)
      }
    }, 250)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [filters.q, filters.status, page])

  async function loadPeriods() {
    const payload = await apiRequest('/savings/periods')
    setPeriods(payload.data)
  }

  async function updatePeriod(action) {
    setMessage(action === 'lock' ? 'Mengunci periode simpanan...' : 'Membuka periode simpanan...')
    try {
      await apiRequest('/savings/periods', { method: 'POST', body: JSON.stringify({ ...periodForm, action }) })
      await loadPeriods()
      await loadDashboard()
      setMessage(action === 'lock' ? 'Periode simpanan berhasil dikunci.' : 'Periode simpanan berhasil dibuka.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function generateMandatorySavings() {
    setMessage('Generate simpanan wajib bulanan...')
    try {
      const result = await apiRequest('/savings/generate-mandatory', { method: 'POST', body: JSON.stringify(periodForm) })
      await loadPeriods()
      await loadDashboard()
      setMessage(`${result.message} Dibuat ${result.generated_rows}, dilewati ${result.skipped_rows}.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Control Center Simpanan</p>
            <h1 className="mt-1 text-3xl font-bold">Kelola saldo simpanan karyawan</h1>
            <p className="mt-2 text-sm text-muted">Pantau portofolio anggota, temukan data yang belum lengkap, lalu buka buku atau transaksi per karyawan.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/simpanan/import" className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Import Ledger</Link>
            <Link to="/admin/simpanan/generate-bunga" className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Generate Bunga</Link>
            <Link to="/admin/simpanan/transaksi" className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Tambah Transaksi</Link>
          </div>
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
        <div className="mt-5 grid gap-3 md:grid-cols-[1fr_220px_auto] md:items-end">
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Cari anggota</span>
            <input className="rounded-md border border-line px-4 py-3 text-sm" placeholder="Nama, NIK, no anggota, departemen, atau cabang" value={filters.q} onChange={(event) => { setFilters((current) => ({ ...current, q: event.target.value })); setPage(1) }} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Status anggota</span>
            <select className="rounded-md border border-line px-4 py-3 text-sm" value={filters.status} onChange={(event) => { setFilters((current) => ({ ...current, status: event.target.value })); setPage(1) }}>
              <option value="active">Anggota aktif</option>
              <option value="">Semua status</option>
              <option value="nonaktif">Nonaktif</option>
              <option value="keluar">Keluar</option>
            </select>
          </label>
          <button type="button" onClick={() => loadDashboard()} className="rounded-md border border-line px-4 py-3 text-sm font-semibold">Refresh</button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {[
          ['Total saldo', dashboard.summary.total_balance, 'Nominal seluruh ledger aktif'],
          ['Pokok + wajib', dashboard.summary.principal + dashboard.summary.mandatory, 'Dana inti anggota'],
          ['Sukarela', dashboard.summary.voluntary, 'Saldo fleksibel anggota'],
          ['Bunga', dashboard.summary.interest, 'Bunga sudah diposting'],
          ['Anggota berledger', `${dashboard.summary.members_with_ledger}/${dashboard.summary.active_members}`, `${dashboard.summary.current_month_transactions} transaksi bulan ini`],
        ].map(([label, value, note]) => (
          <article key={label} className="kt-card p-5">
            <p className="text-sm font-semibold text-muted">{label}</p>
            <p className="mt-2 text-2xl font-bold text-blue-950">{typeof value === 'number' ? formatCurrency(value) : value}</p>
            <p className="mt-2 text-xs text-slate-500">{note}</p>
          </article>
        ))}
      </section>

      <section className="kt-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-6">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Portofolio anggota</p>
            <h2 className="mt-1 text-2xl font-bold">{dashboard.pagination.total} karyawan ditemukan</h2>
          </div>
          <p className="text-sm text-muted">Menampilkan 50 anggota per halaman</p>
        </div>
        <SortableDataGrid
          rows={dashboard.members}
          rowKey={(row) => row.id}
          empty="Tidak ada anggota sesuai filter."
          minWidth="1380px"
          columns={[
            { key: 'member_no', label: 'No Anggota', render: (row) => <span className="font-bold text-brand-blue">{row.member_no}</span> },
            { key: 'name', label: 'Nama Karyawan', render: (row) => <div><p className="font-semibold text-blue-950">{row.name}</p><p className="text-xs text-muted">{row.employee_no || '-'} · {row.department || '-'}</p></div> },
            { key: 'principal', label: 'Pokok', align: 'right', render: (row) => formatLedgerAmount(row.principal) || '0' },
            { key: 'mandatory', label: 'Wajib', align: 'right', render: (row) => formatLedgerAmount(row.mandatory) || '0' },
            { key: 'voluntary', label: 'Sukarela', align: 'right', render: (row) => formatLedgerAmount(row.voluntary) || '0' },
            { key: 'interest', label: 'Bunga', align: 'right', render: (row) => formatLedgerAmount(row.interest) || '0' },
            { key: 'balance', label: 'Total Saldo', align: 'right', render: (row) => <span className="font-bold text-blue-950">{formatLedgerAmount(row.balance) || '0'}</span> },
            { key: 'last_transaction_date', label: 'Transaksi Terakhir', render: (row) => row.last_transaction_date ? formatDate(row.last_transaction_date) : '-' },
            { key: 'activity_status', label: 'Status Data', render: (row) => <span className={`rounded-md px-2 py-1 text-xs font-bold ${row.transaction_count > 0 ? 'bg-green-50 text-brand-green' : 'bg-amber-50 text-amber-700'}`}>{row.activity_status}</span> },
            {
              key: 'actions',
              label: 'Aksi',
              sortable: false,
              align: 'right',
              render: (row) => (
                <div className="flex min-w-[230px] justify-end gap-2">
                  <button type="button" onClick={() => navigate(`/member/simpanan?preview_member_id=${row.id}`)} className="rounded-md bg-brand-blue px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800">View as Anggota</button>
                  <button type="button" onClick={() => navigate(`/admin/simpanan/buku?member_id=${row.id}`)} className="rounded-md border border-line bg-white px-3 py-2 text-xs font-semibold text-blue-950 hover:bg-blue-50">Buka Buku</button>
                </div>
              ),
            },
          ]}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4">
          <p className="text-sm text-muted">Halaman {dashboard.pagination.page} dari {dashboard.pagination.total_pages}</p>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-md border border-line px-4 py-2 text-sm font-semibold disabled:opacity-40">Sebelumnya</button>
            <button type="button" disabled={page >= dashboard.pagination.total_pages} onClick={() => setPage((current) => current + 1)} className="rounded-md border border-line px-4 py-2 text-sm font-semibold disabled:opacity-40">Berikutnya</button>
          </div>
        </div>
      </section>

      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Tutup Buku</p>
            <h2 className="mt-1 text-xl font-bold">Periode dan simpanan wajib bulanan</h2>
          </div>
          <button type="button" onClick={loadPeriods} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Refresh Periode</button>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-[180px_1fr_auto_auto_auto] md:items-end">
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Periode</span>
            <input type="month" className="rounded-md border border-line px-3 py-2 text-sm" value={periodForm.period_month} onChange={(event) => setPeriodForm((current) => ({ ...current, period_month: event.target.value }))} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Catatan periode</span>
            <input className="rounded-md border border-line px-3 py-2 text-sm" placeholder="Opsional" value={periodForm.notes} onChange={(event) => setPeriodForm((current) => ({ ...current, notes: event.target.value }))} />
          </label>
          <button type="button" onClick={generateMandatorySavings} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Generate Wajib</button>
          <button type="button" onClick={() => updatePeriod('lock')} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Kunci</button>
          <button type="button" onClick={() => updatePeriod('unlock')} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Buka</button>
        </div>
        <div className="mt-5 overflow-hidden rounded-md border border-line">
          {periods.map((period) => (
            <div key={period.id} className="grid gap-2 border-b border-line p-3 text-sm last:border-b-0 md:grid-cols-[1fr_auto_auto]">
              <span>{period.period_month} - {period.notes || '-'}</span>
              <span className={period.status === 'LOCKED' ? 'font-semibold text-red-600' : 'font-semibold text-brand-blue'}>{period.status}</span>
              <span>{period.locked_at ? formatDateTime(period.locked_at) : '-'}</span>
            </div>
          ))}
          {periods.length === 0 && <p className="p-4 text-sm text-muted">Klik Refresh Periode untuk melihat status tutup buku.</p>}
        </div>
      </section>
    </div>
  )
}

function formatLedgerAmount(value) {
  const amount = Number(value || 0)
  if (!amount) {
    return ''
  }
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(amount)
}

function toPlainAmount(value) {
  const cleaned = String(value ?? '').replace(/[^\d-]/g, '')
  return Number(cleaned || 0)
}

function recalculateSavingsLedgerRows(rows) {
  let runningBalance = 0
  return [...rows]
    .map((row, index) => ({ row, originalIndex: index }))
    .sort((a, b) => compareGridValue(`${a.row.transactionDate}-${String(a.originalIndex).padStart(4, '0')}`, `${b.row.transactionDate}-${String(b.originalIndex).padStart(4, '0')}`))
    .map(({ row }, index) => {
      const netAmount = Number(row.principal || 0) + Number(row.mandatory || 0) + Number(row.voluntary || 0) + Number(row.interest || 0)
      if (index === 0 && row.sandi === 'SAL') {
        runningBalance = Number(row.balance || netAmount)
      } else {
        runningBalance += netAmount
      }
      return { ...row, balance: runningBalance }
    })
}

function normalizeSavingsLedgerApiRows(rows) {
  return rows.map((row) => ({
    ...row,
    transactionDate: row.transaction_date,
    displayDate: formatDate(row.transaction_date),
    principal: Number(row.principal_amount || 0),
    mandatory: Number(row.mandatory_amount || 0),
    voluntary: Number(row.voluntary_amount || 0),
    interest: Number(row.interest_amount || 0),
    balance: Number(row.balance || 0),
  }))
}

const savingsLedgerColumns = [
  { key: 'transactionDate', label: 'Tgl Transaksi', render: (row) => row.displayDate || formatDate(row.transactionDate) },
  { key: 'kode', label: 'Kode', render: (row) => row.kode || '-' },
  { key: 'sandi', label: 'Sandi', render: (row) => <span className="font-bold text-brand-blue">{row.sandi}</span> },
  { key: 'description', label: 'Keterangan', render: (row) => <span className="font-semibold text-blue-950">{row.description}</span> },
  { key: 'principal', label: 'Pokok', align: 'right', render: (row) => formatLedgerAmount(row.principal) },
  { key: 'mandatory', label: 'Wajib', align: 'right', render: (row) => formatLedgerAmount(row.mandatory) },
  { key: 'voluntary', label: 'Sukarela', align: 'right', render: (row) => formatLedgerAmount(row.voluntary) },
  { key: 'interest', label: 'Bunga', align: 'right', render: (row) => formatLedgerAmount(row.interest) },
  { key: 'balance', label: 'Saldo', align: 'right', render: (row) => <span className="font-bold text-blue-950">{formatLedgerAmount(row.balance)}</span> },
]

function savingsLedgerMovement(row) {
  const principal = Number(row.principal || 0)
  const mandatory = Number(row.mandatory || 0)
  const voluntary = Number(row.voluntary || 0)
  const interest = Number(row.interest || 0)
  const total = principal + mandatory + voluntary + interest

  return {
    inAmount: total > 0 ? total : 0,
    outAmount: total < 0 ? Math.abs(total) : 0,
  }
}

function AdminSavingsLedgerPage({ members }) {
  const [searchParams] = useSearchParams()
  const currentYear = new Date().getFullYear()
  const [filters, setFilters] = useState({
    memberId: searchParams.get('member_id') || '',
    from: `${currentYear - 2}-01-01`,
    to: new Date().toISOString().slice(0, 10),
  })
  const [ledger, setLedger] = useState({ member: null, rows: [], source: 'api' })
  const [message, setMessage] = useState('')
  const effectiveMemberId = filters.memberId || String(members[0]?.id || '')
  const rows = ledger.rows
  const visibleTotals = calculateSavingsLedgerVisibleTotals(rows)
  const reportLedger = { member: { name: ledger.member?.name || '', memberNo: ledger.member?.member_no || '', nik: ledger.member?.employee_no || '' } }

  useEffect(() => {
    if (!effectiveMemberId) {
      return
    }
    let active = true
    apiRequest(`/savings/ledger?member_id=${effectiveMemberId}&from=${filters.from}&to=${filters.to}`)
      .then((payload) => {
        if (active) {
          setLedger({ member: payload.data.member, rows: normalizeSavingsLedgerApiRows(payload.data.rows), source: 'api' })
          setMessage('')
        }
      })
      .catch((error) => active && setMessage(error.message))
    return () => {
      active = false
    }
  }, [effectiveMemberId, filters.from, filters.to])

  function exportLedger() {
    downloadCsv(`buku-simpanan-${reportLedger.member.memberNo}-${filters.from}-${filters.to}.csv`, buildSavingsLedgerCsv(reportLedger, rows, filters))
  }

  function printLedger() {
    openSavingsLedgerPrint(reportLedger, rows, filters, demoSavingsTransactionCodes)
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-blue-950">Buku Simpanan</h1>
            <p className="mt-1 text-sm text-muted">Mutasi simpanan anggota dalam format sederhana.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportLedger} className="rounded-md border border-line px-3 py-2 text-sm font-semibold">CSV</button>
            <button type="button" onClick={printLedger} className="rounded-md bg-brand-blue px-3 py-2 text-sm font-semibold text-white">Cetak</button>
          </div>
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
        <div className="mt-5 grid gap-3 md:grid-cols-[minmax(260px,1fr)_160px_160px]">
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Anggota</span>
            <select className="rounded-md border border-line px-4 py-3 text-sm" value={effectiveMemberId} onChange={(event) => setFilters((current) => ({ ...current, memberId: event.target.value }))}>
              <option value="">Pilih anggota</option>
              {members.map((member) => <option key={member.id} value={member.id}>{member.member_no} - {member.name}</option>)}
            </select>
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Dari tanggal</span>
            <input type="date" className="rounded-md border border-line px-4 py-3 text-sm" value={filters.from} onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Sampai tanggal</span>
            <input type="date" className="rounded-md border border-line px-4 py-3 text-sm" value={filters.to} onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))} />
          </label>
        </div>
      </section>

      <section className="kt-card p-5">
        <div className="grid gap-4 md:grid-cols-[150px_150px_1fr_160px]">
          <div>
            <p className="text-xs font-semibold text-slate-500">No. Anggota</p>
            <p className="mt-1 font-bold text-blue-950">{ledger.member?.member_no || ledger.member?.memberNo || '-'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">NIK</p>
            <p className="mt-1 font-bold text-blue-950">{ledger.member?.employee_no || ledger.member?.nik || '-'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Nama</p>
            <p className="mt-1 font-bold text-blue-950">{ledger.member?.name || '-'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Golongan</p>
            <p className="mt-1 font-bold text-blue-950">{ledger.member?.position || ledger.member?.grade || '-'}</p>
          </div>
        </div>
        <div className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ['Pokok', visibleTotals.principal],
            ['Wajib', visibleTotals.mandatory],
            ['Sukarela', visibleTotals.voluntary],
            ['Bunga', visibleTotals.interest],
            ['Saldo Akhir', visibleTotals.balance],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md bg-slate-50 px-4 py-3">
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <p className="mt-1 text-lg font-bold text-blue-950">{formatCurrency(value)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="kt-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-lg font-bold text-blue-950">Mutasi Simpanan</h2>
          <p className="text-sm text-muted">{rows.length} transaksi</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-5 py-3">Tanggal</th>
                <th className="px-5 py-3">Uraian</th>
                <th className="px-5 py-3 text-right">Masuk</th>
                <th className="px-5 py-3 text-right">Keluar</th>
                <th className="px-5 py-3 text-right">Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row, index) => {
                const movement = savingsLedgerMovement(row)
                return (
                  <tr key={`${row.transactionDate}-${row.sandi}-${index}`} className={index % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">{row.displayDate || formatDate(row.transactionDate)}</td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-blue-950">{row.description || '-'}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{row.sandi || '-'}{row.kode ? ` / ${row.kode}` : ''}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-medium text-blue-950">{movement.inAmount ? formatLedgerAmount(movement.inAmount) : '-'}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-medium text-blue-950">{movement.outAmount ? formatLedgerAmount(movement.outAmount) : '-'}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-bold text-blue-950">{formatLedgerAmount(row.balance)}</td>
                  </tr>
                )
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-5 py-8 text-center text-sm text-muted">Belum ada transaksi pada periode ini.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function AdminSavingsInterestPage({ members }) {
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7))
  const [rate, setRate] = useState(String(demoSavingsLedger.interestRule.annualRate * 100))
  const [scope, setScope] = useState('ALL')
  const [message, setMessage] = useState('')
  const [memberId, setMemberId] = useState('')
  const [apiPreview, setApiPreview] = useState(null)
  const effectiveMemberId = memberId || String(members[0]?.id || '')
  const rateDecimal = Math.max(0, Number(rate || 0)) / 100
  const isAllMembers = scope === 'ALL'
  const previewRows = Array.isArray(apiPreview) ? apiPreview : []
  const singlePreview = !Array.isArray(apiPreview) && apiPreview ? {
    ...apiPreview,
    postingDate: apiPreview.posting_date,
    daysInMonth: apiPreview.days_in_month,
    averageDailyBalance: apiPreview.average_daily_balance,
    dailyRows: apiPreview.daily_rows,
  } : { postingDate: '', daysInMonth: 0, averageDailyBalance: 0, interest: 0, opening_balance: 0, dailyRows: [] }
  const eligibleRows = previewRows.filter((row) => Number(row.interest || 0) > 0)
  const totalBatchInterest = previewRows.reduce((sum, row) => sum + Number(row.interest || 0), 0)
  const batchPostingDate = previewRows[0]?.posting_date ?? ''
  const batchDaysInMonth = previewRows[0]?.days_in_month ?? 0

  useEffect(() => {
    if (!isAllMembers && !effectiveMemberId) return
    const params = new URLSearchParams({ period, annual_rate: String(rateDecimal) })
    if (!isAllMembers) {
      params.set('member_id', effectiveMemberId)
    }
    apiRequest(`/savings/interest-preview?${params.toString()}`)
      .then((payload) => setApiPreview(payload.data))
      .catch((error) => setMessage(error.message))
  }, [effectiveMemberId, isAllMembers, period, rateDecimal])

  async function generateInterest() {
    if (isAllMembers) {
      const ok = window.confirm(`Posting bunga simpanan periode ${period} untuk semua anggota aktif?`)
      if (!ok) {
        return
      }
    }
    try {
      const payload = await apiRequest('/savings/generate-interest', {
        method: 'POST',
        body: JSON.stringify({
          ...(isAllMembers ? {} : { member_id: Number(effectiveMemberId) }),
          period,
          annual_rate: rateDecimal,
        }),
      })
      setMessage(`${payload.message} Generated ${payload.generated_rows}, skipped ${payload.skipped_rows}.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Generate Bunga</p>
            <h1 className="mt-2 text-3xl font-bold">Posting bunga simpanan bulanan</h1>
            <p className="mt-2 text-sm text-muted">Proses normalnya dijalankan sekali per bulan untuk semua anggota aktif. Pilih satu anggota hanya untuk cek detail perhitungan.</p>
          </div>
          <button type="button" onClick={generateInterest} className="inline-flex items-center gap-2 rounded-md bg-brand-blue px-4 py-3 text-sm font-semibold text-white">
            <CircleDollarSign className="h-4 w-4" />
            {isAllMembers ? 'Posting Semua Anggota' : 'Posting Anggota Ini'}
          </button>
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
        <div className="mt-5 grid gap-3 md:grid-cols-[220px_180px_180px_1fr]">
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Mode proses</span>
            <select className="rounded-md border border-line px-4 py-3 text-sm" value={scope} onChange={(event) => setScope(event.target.value)}>
              <option value="ALL">Semua anggota aktif</option>
              <option value="ONE">Cek satu anggota</option>
            </select>
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Periode bunga</span>
            <input type="month" className="rounded-md border border-line px-4 py-3 text-sm" value={period} onChange={(event) => setPeriod(event.target.value)} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Bunga per tahun (%)</span>
            <input className="rounded-md border border-line px-4 py-3 text-sm" inputMode="decimal" value={rate} onChange={(event) => setRate(event.target.value)} />
          </label>
          <div className="rounded-md bg-slate-50 px-4 py-3 text-sm text-muted">
            Langkah kerja: pilih periode, cek total preview, klik posting. Transaksi dengan referensi periode yang sama akan dilewati agar tidak dobel.
          </div>
        </div>
        {!isAllMembers && (
          <div className="mt-4 grid gap-3 md:grid-cols-[minmax(260px,420px)_1fr]">
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-blue-950">Anggota untuk dicek</span>
              <select className="rounded-md border border-line px-4 py-3 text-sm" value={effectiveMemberId} onChange={(event) => setMemberId(event.target.value)}>
                <option value="">Pilih anggota</option>
                {members.map((member) => <option key={member.id} value={member.id}>{member.member_no} - {member.name}</option>)}
              </select>
            </label>
            <div className="rounded-md border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-brand-blue">
              Mode ini hanya untuk audit/pengecekan. Untuk operasional 700 karyawan, gunakan mode Semua anggota aktif.
            </div>
          </div>
        )}
      </section>

      {isAllMembers ? (
        <>
          <section className="grid gap-4 md:grid-cols-4">
            {[
              ['Anggota aktif', previewRows.length],
              ['Akan diposting', eligibleRows.length],
              ['Total bunga', formatCurrency(totalBatchInterest)],
              ['Tanggal posting', formatDate(batchPostingDate)],
            ].map(([label, value]) => (
              <article key={label} className="kt-card p-5">
                <p className="text-sm text-muted">{label}</p>
                <p className="mt-2 text-xl font-bold text-blue-950">{value}</p>
              </article>
            ))}
          </section>

          <section className="kt-card overflow-hidden">
            <div className="border-b border-line p-6">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Preview massal</p>
              <h2 className="mt-1 text-2xl font-bold">Bunga yang akan diposting</h2>
              <p className="mt-2 text-sm text-muted">Menampilkan semua anggota aktif. Baris dengan bunga 0 akan dilewati saat posting.</p>
            </div>
            <SortableDataGrid
              rows={previewRows}
              rowKey={(row) => row.member?.id ?? row.member?.member_no}
              minWidth="860px"
              columns={[
                { key: 'member_no', label: 'No Anggota', render: (row) => <span className="font-bold text-brand-blue">{row.member?.member_no ?? '-'}</span> },
                { key: 'name', label: 'Nama', render: (row) => <span className="font-semibold text-blue-950">{row.member?.name ?? '-'}</span> },
                { key: 'average_daily_balance', label: 'Saldo Rata-rata', align: 'right', render: (row) => formatCurrency(Math.round(Number(row.average_daily_balance || 0))) },
                { key: 'interest', label: 'Bunga', align: 'right', render: (row) => <span className="font-bold text-blue-950">{formatCurrency(row.interest)}</span> },
                { key: 'posting_date', label: 'Posting', render: (row) => formatDate(row.posting_date) },
              ]}
            />
          </section>
        </>
      ) : (
        <>
          <section className="grid gap-4 md:grid-cols-5">
            {[
              ['Tanggal posting', formatDate(singlePreview.postingDate)],
              ['Hari bulan', `${singlePreview.daysInMonth} hari`],
              ['Saldo awal', formatCurrency(singlePreview.opening_balance ?? 0)],
              ['Saldo rata-rata', formatCurrency(Math.round(singlePreview.averageDailyBalance))],
              ['Bunga hitung', formatCurrency(singlePreview.interest)],
            ].map(([label, value]) => (
              <article key={label} className="kt-card p-5">
                <p className="text-sm text-muted">{label}</p>
                <p className="mt-2 text-xl font-bold text-blue-950">{value}</p>
              </article>
            ))}
          </section>

          <section className="kt-card overflow-hidden">
              <div className="border-b border-line p-6">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Detail cek anggota</p>
                <h2 className="mt-1 text-2xl font-bold">Dasar hitung saldo harian</h2>
              </div>
              <SortableDataGrid
                rows={singlePreview.dailyRows}
                rowKey={(row) => row.date}
                minWidth="640px"
                columns={[
                  { key: 'date', label: 'Tanggal', render: (row) => formatDate(row.date) },
                  { key: 'mutation', label: 'Mutasi Efektif', align: 'right', render: (row) => formatLedgerAmount(row.mutation) || '0' },
                  { key: 'balance', label: 'Saldo Harian', align: 'right', render: (row) => <span className="font-bold text-blue-950">{formatLedgerAmount(row.balance)}</span> },
                ]}
              />
          </section>
        </>
      )}

      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Cara pakai</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {[
            ['1', 'Akhir bulan', 'Pastikan transaksi simpanan periode tersebut sudah lengkap.'],
            ['2', 'Preview', `Pilih periode dan cek total bunga ${batchDaysInMonth ? `${batchDaysInMonth} hari` : 'bulan berjalan'}.`],
            ['3', 'Posting', 'Klik Posting Semua Anggota. Jika dijalankan ulang, transaksi periode yang sama otomatis dilewati.'],
          ].map(([step, title, text]) => (
            <div key={step} className="rounded-md border border-line bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-blue">Langkah {step}</p>
              <p className="mt-2 font-bold text-blue-950">{title}</p>
              <p className="mt-1 text-sm leading-6 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function AdminSavingsTransactionEntryPage({ members }) {
  const [rows, setRows] = useState([])
  const [formOpen, setFormOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [memberId, setMemberId] = useState('')
  const effectiveMemberId = memberId || String(members[0]?.id || '')
  const [form, setForm] = useState({
    transactionDate: '2025-12-31',
    kode: '01',
    sandi: 'SIM',
    description: 'Simpanan',
    principal: '',
    mandatory: '150000',
    voluntary: '',
    interest: '',
  })
  const ledgerRows = recalculateSavingsLedgerRows(rows)
  const totals = calculateSavingsLedgerVisibleTotals(ledgerRows)

  async function refreshLedger(selectedMemberId = effectiveMemberId) {
    if (!selectedMemberId) return
    try {
      const payload = await apiRequest(`/savings/ledger?member_id=${selectedMemberId}`)
      setRows(normalizeSavingsLedgerApiRows(payload.data.rows))
    } catch (error) {
      setMessage(error.message)
    }
  }

  useEffect(() => {
    if (!effectiveMemberId) return
    let active = true
    apiRequest(`/savings/ledger?member_id=${effectiveMemberId}`)
      .then((payload) => active && setRows(normalizeSavingsLedgerApiRows(payload.data.rows)))
      .catch((error) => active && setMessage(error.message))
    return () => {
      active = false
    }
  }, [effectiveMemberId])

  function openAddForm() {
    setForm({
      transactionDate: '2025-12-31',
      kode: '01',
      sandi: 'SIM',
      description: 'Simpanan',
      principal: '',
      mandatory: '150000',
      voluntary: '',
      interest: '',
      sourceId: null,
    })
    setFormOpen(true)
  }

  function openCorrection(row) {
    setForm({
      transactionDate: row.transactionDate,
      kode: row.kode || '01',
      sandi: 'KOR',
      description: `Koreksi ${row.description}`,
      principal: row.principal ? String(-Number(row.principal)) : '',
      mandatory: row.mandatory ? String(-Number(row.mandatory)) : '',
      voluntary: row.voluntary ? String(-Number(row.voluntary)) : '',
      interest: row.interest ? String(-Number(row.interest)) : '',
      sourceId: row.id,
    })
    setFormOpen(true)
  }

  async function saveLedgerTransaction(event) {
    event.preventDefault()
    const body = {
      member_id: Number(effectiveMemberId),
      transaction_date: form.transactionDate,
      kode: form.kode,
      sandi: form.sandi,
      description: form.description,
      principal_amount: toPlainAmount(form.principal),
      mandatory_amount: toPlainAmount(form.mandatory),
      voluntary_amount: toPlainAmount(form.voluntary),
      interest_amount: toPlainAmount(form.interest),
    }
    try {
      const payload = form.sourceId
        ? await apiRequest(`/savings/ledger-transactions/${form.sourceId}/correction`, { method: 'POST', body: JSON.stringify(body) })
        : await apiRequest('/savings/ledger-transactions', { method: 'POST', body: JSON.stringify(body) })
      setFormOpen(false)
      setMessage(payload.message)
      await refreshLedger()
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Entry Simpanan</p>
            <h1 className="mt-2 text-3xl font-bold">Input transaksi dan koreksi saldo anggota</h1>
            <p className="mt-2 text-sm text-muted">Fase 5 dibuat grid-first. Aksi tambah dan koreksi dibuka melalui popup tengah layar.</p>
          </div>
          <button type="button" onClick={openAddForm} className="inline-flex items-center gap-2 rounded-md bg-brand-blue px-4 py-3 text-sm font-semibold text-white">
            <Plus className="h-4 w-4" />
            Tambah Transaksi
          </button>
        </div>
        <select className="mt-5 rounded-md border border-line px-4 py-3 text-sm" value={effectiveMemberId} onChange={(event) => setMemberId(event.target.value)}>
          <option value="">Pilih anggota</option>
          {members.map((member) => <option key={member.id} value={member.id}>{member.member_no} - {member.name}</option>)}
        </select>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>

      <section className="grid gap-4 md:grid-cols-5">
        {[
          ['Pokok', totals.principal],
          ['Wajib', totals.mandatory],
          ['Sukarela', totals.voluntary],
          ['Bunga', totals.interest],
          ['Saldo akhir', totals.balance],
        ].map(([label, value]) => (
          <article key={label} className="kt-card p-5">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-2 text-xl font-bold text-blue-950">{formatCurrency(value)}</p>
          </article>
        ))}
      </section>

      <section className="kt-card overflow-hidden">
        <div className="border-b border-line p-6">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Grid transaksi</p>
          <h2 className="mt-1 text-2xl font-bold">{ledgerRows.length} baris transaksi</h2>
        </div>
        <SortableDataGrid
          rows={ledgerRows}
          rowKey={(row, index) => `${row.transactionDate}-${row.sandi}-${index}`}
          minWidth="1240px"
          columns={[
            ...savingsLedgerColumns,
            {
              key: 'actions',
              label: 'Aksi',
              sortable: false,
              align: 'right',
              render: (row) => (
                <button type="button" onClick={() => openCorrection(row)} className="rounded-md border border-line bg-white px-3 py-2 text-xs font-semibold text-blue-950 hover:bg-slate-50">
                  Koreksi
                </button>
              ),
            },
          ]}
        />
      </section>

      {formOpen && (
        <CenteredModal
          title="Transaksi simpanan"
          subtitle={members.find((member) => String(member.id) === effectiveMemberId)?.name || 'Pilih anggota'}
          onClose={() => setFormOpen(false)}
          footer={(
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Batal</button>
              <button type="submit" form="savings-transaction-form" className="inline-flex items-center gap-2 rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">
                <Save className="h-4 w-4" />
                Simpan
              </button>
            </div>
          )}
        >
          <form id="savings-transaction-form" className="grid gap-4 p-6 md:grid-cols-2" onSubmit={saveLedgerTransaction}>
            <label className="grid gap-2 text-sm font-semibold">
              Tanggal
              <input type="date" className="rounded-md border border-line px-3 py-2 font-normal" value={form.transactionDate} onChange={(event) => setForm((current) => ({ ...current, transactionDate: event.target.value }))} required />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              Kode
              <input className="rounded-md border border-line px-3 py-2 font-normal" value={form.kode} onChange={(event) => setForm((current) => ({ ...current, kode: event.target.value }))} />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              Sandi
              <select className="rounded-md border border-line px-3 py-2 font-normal" value={form.sandi} onChange={(event) => setForm((current) => ({ ...current, sandi: event.target.value }))}>
                {demoSavingsTransactionCodes.map((item) => <option key={item.code} value={item.code}>{item.code} - {item.name}</option>)}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-semibold md:col-span-2">
              Keterangan
              <input className="rounded-md border border-line px-3 py-2 font-normal" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} required />
            </label>
            {[
              ['principal', 'Pokok'],
              ['mandatory', 'Wajib'],
              ['voluntary', 'Sukarela'],
              ['interest', 'Bunga'],
            ].map(([key, label]) => (
              <label key={key} className="grid gap-2 text-sm font-semibold">
                {label}
                <input className="rounded-md border border-line px-3 py-2 font-normal" inputMode="numeric" value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} />
              </label>
            ))}
          </form>
        </CenteredModal>
      )}
    </div>
  )
}

function MemberSavingsSelfPage() {
  const [searchParams] = useSearchParams()
  const previewMemberId = searchParams.get('preview_member_id')
  const previewQuery = previewMemberId ? `member_id=${encodeURIComponent(previewMemberId)}&` : ''
  const [filters, setFilters] = useState({
    from: demoSavingsLedger.period.from,
    to: demoSavingsLedger.period.to,
  })
  const [ledger, setLedger] = useState({ member: null, rows: [] })
  const [accounts, setAccounts] = useState({ accounts: [], summary: { total_assets: 0, saving_accounts: 0, deposit_accounts: 0, active_loans: 0 } })
  const [message, setMessage] = useState('')
  const rows = ledger.rows
  const totals = calculateSavingsLedgerVisibleTotals(rows)
  const reportLedger = ledger.member ? { ...demoSavingsLedger, member: { ...demoSavingsLedger.member, ...ledger.member, memberNo: ledger.member.member_no } } : demoSavingsLedger

  useEffect(() => {
    Promise.all([
      apiRequest(`/savings/ledger?${previewQuery}from=${filters.from}&to=${filters.to}`),
      apiRequest(`/savings/accounts${previewMemberId ? `?member_id=${encodeURIComponent(previewMemberId)}` : ''}`),
    ])
      .then(([payload, accountPayload]) => {
        setLedger({ member: payload.data.member, rows: normalizeSavingsLedgerApiRows(payload.data.rows) })
        setAccounts(accountPayload.data)
      })
      .catch((error) => setMessage(error.message))
  }, [filters.from, filters.to, previewMemberId, previewQuery])

  useEffect(() => {
    if (previewMemberId) {
      apiRequest('/member-previews', { method: 'POST', body: JSON.stringify({ member_id: Number(previewMemberId), module: 'savings' }) })
        .catch((error) => setMessage(error.message))
    }
  }, [previewMemberId])

  function exportLedger() {
    downloadCsv(`simpanan-saya-${filters.from}-${filters.to}.csv`, buildSavingsLedgerCsv(reportLedger, rows, filters))
  }

  function printLedger() {
    openSavingsLedgerPrint(reportLedger, rows, filters, demoSavingsTransactionCodes)
  }

  return (
    <div className="space-y-6">
      {previewMemberId && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-5 py-4">
          <div>
            <p className="text-sm font-bold text-amber-900">Mode View as Anggota</p>
            <p className="mt-1 text-xs text-amber-800">Anda masih login sebagai admin dan sedang melihat tampilan milik {ledger.member?.name || 'anggota terpilih'}.</p>
          </div>
          <Link to="/admin/simpanan" className="rounded-md border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100">Kembali ke Simpanan Admin</Link>
        </section>
      )}
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Simpanan Saya</p>
            <h1 className="mt-2 text-3xl font-bold">Laporan simpanan anggota</h1>
            <p className="mt-2 text-sm text-muted">{ledger.member?.name || '-'} | No. Anggota {ledger.member?.member_no || '-'} | NIK {ledger.member?.employee_no || '-'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportLedger} className="rounded-md border border-line px-4 py-3 text-sm font-semibold">Export CSV</button>
            <button type="button" onClick={printLedger} className="rounded-md bg-brand-blue px-4 py-3 text-sm font-semibold text-white">Cetak Laporan</button>
          </div>
        </div>
        {message && <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{message}</p>}
        <div className="mt-5 grid gap-3 md:grid-cols-[180px_180px_auto]">
          <input type="date" className="rounded-md border border-line px-4 py-3 text-sm" value={filters.from} onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))} />
          <input type="date" className="rounded-md border border-line px-4 py-3 text-sm" value={filters.to} onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))} />
          <Link to={`/member/pinjaman${previewMemberId ? `?preview_member_id=${encodeURIComponent(previewMemberId)}` : ''}`} className="inline-flex items-center justify-center rounded-md bg-brand-blue px-4 py-3 text-sm font-semibold text-white">
            Lihat Pinjaman
          </Link>
        </div>
      </section>

      <SavingsAccountOverview accounts={accounts.accounts} summary={accounts.summary} />

      <section className="grid gap-4 md:grid-cols-5">
        {[
          ['Pokok', totals.principal],
          ['Wajib', totals.mandatory],
          ['Sukarela', totals.voluntary],
          ['Bunga', totals.interest],
          ['Saldo', totals.balance],
        ].map(([label, value]) => (
          <article key={label} className="kt-card p-5">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-2 text-xl font-bold text-blue-950">{formatCurrency(value)}</p>
          </article>
        ))}
      </section>

      <section className="kt-card overflow-hidden">
        <div className="border-b border-line p-6">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Mutasi simpanan</p>
          <h2 className="mt-1 text-2xl font-bold">Riwayat transaksi periode terpilih</h2>
        </div>
        <SortableDataGrid
          rows={rows}
          rowKey={(row, index) => `${row.transactionDate}-${row.sandi}-${index}`}
          empty="Belum ada transaksi pada periode ini."
          minWidth="1120px"
          columns={savingsLedgerColumns}
        />
      </section>

      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Keterangan sandi</p>
        <div className="mt-4 grid gap-2 md:grid-cols-2">
          {demoSavingsTransactionCodes.map((item) => (
            <div key={item.code} className="grid grid-cols-[64px_1fr] gap-3 rounded-md bg-slate-50 p-3 text-sm">
              <span className="font-bold text-brand-blue">{item.code}</span>
              <span>{item.name}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function SavingsAccountOverview({ accounts, summary }) {
  return (
    <section className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          ['Total Aset', formatCurrency(summary.total_assets || 0)],
          ['Rekening Tabungan', `${summary.saving_accounts || 0} Tabungan`],
          ['Rekening Deposito', `${summary.deposit_accounts || 0} Deposito`],
          ['Pinjaman Aktif', `${summary.active_loans || 0} Pinjaman`],
        ].map(([label, value]) => (
          <article key={label} className="kt-card p-5">
            <p className="text-sm font-semibold text-muted">{label}</p>
            <p className="mt-2 text-2xl font-bold text-blue-950">{value}</p>
          </article>
        ))}
      </div>
      <section className="kt-card p-6">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Daftar Simpanan</p>
          <h2 className="mt-1 text-2xl font-bold">Rekening simpanan aktif</h2>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {accounts.map((account) => (
            <article key={account.id} className="rounded-md border border-line bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-blue-950">{account.account_name}</p>
                  <p className="mt-1 font-mono text-sm text-slate-500">{account.account_no}</p>
                </div>
                <span className="rounded-md bg-green-50 px-2 py-1 text-xs font-bold text-brand-green">{account.status === 'ACTIVE' ? 'Aktif' : account.status}</span>
              </div>
              <p className="mt-5 text-2xl font-bold text-blue-950">{formatCurrency(account.balance)}</p>
              <p className="mt-2 text-xs text-muted">Saldo per {account.balance_as_of ? formatDate(account.balance_as_of) : '-'}</p>
            </article>
          ))}
          {accounts.length === 0 && <p className="text-sm text-muted">Belum ada rekening simpanan untuk anggota ini.</p>}
        </div>
      </section>
    </section>
  )
}

function calculateSavingsLedgerVisibleTotals(rows) {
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

function AdminSavingsImportPage({ onRefresh }) {
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState([])
  const [batches, setBatches] = useState([])
  const [errors, setErrors] = useState([])

  async function loadBatches() {
    const payload = await apiRequest('/import-batches?type=savings_ledger')
    setBatches(payload.data)
  }

  function parseDelimited(text) {
    const [headerLine, ...lines] = text.trim().split(/\r?\n/)
    const delimiter = headerLine.includes('\t') ? '\t' : headerLine.includes(';') ? ';' : ','
    const headers = headerLine.split(delimiter).map((item) => item.trim())
    return lines.filter(Boolean).map((line) => {
      const values = line.split(delimiter).map((item) => item.trim())
      return headers.reduce((row, header, index) => ({ ...row, [header]: values[index] ?? '' }), {})
    })
  }

  async function handleFile(event) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }
    const rows = parseDelimited(await file.text())
    setPreview(rows.slice(0, 8))
    setMessage(`${rows.length} baris siap diimport.`)
  }

  async function importRows(event) {
    event.preventDefault()
    const file = event.currentTarget.elements.file.files?.[0]
    if (!file) {
      setMessage('Pilih file CSV/TSV terlebih dahulu.')
      return
    }
    const rows = parseDelimited(await file.text())
    setMessage('Mengimport transaksi simpanan...')
    try {
      const result = await apiRequest('/savings/ledger-import', { method: 'POST', body: JSON.stringify({ rows }) })
      await onRefresh()
      await loadBatches()
      setMessage(`${result.message} Berhasil ${result.success_rows}, gagal ${result.failed_rows}.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  function downloadTemplate() {
    const csv = 'member_no,employee_no,email,transaction_date,kode,sandi,description,principal,mandatory,voluntary,interest,balance,reference_no\nCKB-0001,,anggota@ckb.local,2026-06-01,01,SIM,Simpanan wajib Juni,0,50000,0,0,50000,PR-202606\n'
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'template-import-simpanan-ckb2026.csv'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  async function showErrors(batchId) {
    const payload = await apiRequest(`/import-batches/${batchId}/errors`)
    setErrors(payload.data)
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Import simpanan</p>
            <h2 className="mt-1 text-2xl font-bold">Upload CSV transaksi simpanan</h2>
          </div>
          <button type="button" onClick={loadBatches} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Refresh Batch</button>
        </div>
        <p className="mt-3 text-sm text-muted">Kolom wajib: salah satu member_no/employee_no/email, transaction_date, sandi, dan minimal satu nominal principal/mandatory/voluntary/interest.</p>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>
      <form className="kt-card grid gap-4 p-6 md:grid-cols-[1fr_auto_auto]" onSubmit={importRows}>
        <input name="file" type="file" accept=".csv,.txt,.tsv,text/csv,text/tab-separated-values" className="rounded-md border border-line px-3 py-2 text-sm" onChange={handleFile} />
        <button type="button" onClick={downloadTemplate} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Template CSV</button>
        <button type="submit" className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Import</button>
      </form>
      {preview.length > 0 && (
        <section className="kt-card p-6">
          <p className="font-bold">Preview</p>
          <div className="mt-4 overflow-hidden rounded-md border border-line">
            {preview.map((row, index) => (
              <div key={`${row.member_no || row.email}-${index}`} className="grid gap-2 border-b border-line p-3 text-sm last:border-b-0 md:grid-cols-6">
                <span>{row.member_no || row.employee_no || row.email}</span>
                <span>{row.transaction_date}</span>
                <span>{row.sandi}</span>
                <span>{row.description}</span>
                <span>Wajib {formatCurrency(row.mandatory || 0)}</span>
                <span>Sukarela {formatCurrency(row.voluntary || 0)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
      <ImportBatchList batches={batches} errors={errors} onShowErrors={showErrors} />
    </div>
  )
}

function ImportBatchList({ batches, errors, onShowErrors }) {
  return (
    <section className="kt-card overflow-hidden">
      <div className="border-b border-line p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Batch import</p>
      </div>
      <SortableDataGrid
        rows={batches}
        empty="Belum ada batch import."
        minWidth="920px"
        columns={[
          { key: 'id', label: 'Batch', render: (batch) => <span className="font-mono font-semibold">#{batch.id}</span> },
          { key: 'import_type', label: 'Tipe' },
          { key: 'created_at', label: 'Waktu', render: (batch) => formatDateTime(batch.created_at) },
          { key: 'success_rows', label: 'Sukses', align: 'right', render: (batch) => `${batch.success_rows}/${batch.total_rows}` },
          { key: 'failed_rows', label: 'Gagal', align: 'right', render: (batch) => <span className={Number(batch.failed_rows) > 0 ? 'font-bold text-red-600' : 'font-bold text-brand-blue'}>{batch.failed_rows}</span> },
          { key: 'notes', label: 'Catatan', render: (batch) => batch.notes || '-' },
          {
            key: 'actions',
            label: 'Aksi',
            sortable: false,
            align: 'right',
            render: (batch) => <button type="button" onClick={() => onShowErrors(batch.id)} className="rounded-md border border-line bg-white px-3 py-2 text-xs font-semibold hover:bg-slate-50">Error</button>,
          },
        ]}
      />
      {errors.length > 0 && (
        <div className="mt-5 overflow-hidden rounded-md border border-red-100">
          {errors.map((error) => (
            <div key={error.id} className="grid gap-2 border-b border-red-100 p-3 text-sm last:border-b-0 md:grid-cols-[120px_1fr]">
              <span className="font-semibold text-red-600">Baris {error.row_number}</span>
              <span>{error.message}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function loanLimitRuleLabel(type) {
  const labels = {
    FIXED: `Plafon tetap ${formatCurrency(type.max_amount || 0)}`,
    SAVING_BALANCE: 'Maksimal saldo simpanan',
    SALARY_MULTIPLE: `Maksimal ${Number(type.salary_multiplier || 0)}x gaji`,
    SAVING_OR_SALARY_MULTIPLE: `Maksimal saldo simpanan atau ${Number(type.salary_multiplier || 0)}x gaji`,
  }
  return labels[type.limit_rule] ?? labels.FIXED
}

function calculateLoanLimit(type, takeHomePay, savingBalance = 0) {
  const fixed = Number(type?.max_amount) || 0
  const salaryLimit = (Number(takeHomePay) || 0) * (Number(type?.salary_multiplier) || 0)
  if (type?.limit_rule === 'SAVING_BALANCE') {
    return savingBalance
  }
  if (type?.limit_rule === 'SALARY_MULTIPLE') {
    return salaryLimit
  }
  if (type?.limit_rule === 'SAVING_OR_SALARY_MULTIPLE') {
    return Math.max(savingBalance, salaryLimit)
  }
  return fixed
}

function MemberLoanApplyPage({ loanTypes, loans = [], loanSettings, savingSummary, onRefresh }) {
  const firstType = loanTypes.find((item) => item.status === 'ACTIVE')
  const [form, setForm] = useState({ loan_type_id: firstType?.id ?? '', amount: '', tenor_months: firstType?.default_tenor_months ?? 12, margin_percent: firstType?.margin_percent ?? 0, purpose: '', take_home_pay: '', existing_deduction: '', topup_loan_id: '', notes: '' })
  const [message, setMessage] = useState('')
  const selectedType = loanTypes.find((item) => String(item.id) === String(form.loan_type_id))
  const amount = Number(form.amount) || 0
  const tenor = Number(form.tenor_months) || 1
  const margin = Number(form.margin_percent) || 0
  const monthly = (amount * (1 + margin / 100)) / tenor
  const takeHome = Number(form.take_home_pay) || 0
  const existing = Number(form.existing_deduction) || 0
  const ratio = takeHome > 0 ? ((existing + monthly) / takeHome) * 100 : 0
  const estimatedLimit = selectedType ? calculateLoanLimit(selectedType, takeHome, Number(savingSummary?.total_balance) || 0) : 0

  function selectLoanType(value) {
    const selected = loanTypes.find((item) => String(item.id) === String(value))
    setForm((current) => ({ ...current, loan_type_id: value, tenor_months: selected?.default_tenor_months ?? current.tenor_months, margin_percent: selected?.margin_percent ?? current.margin_percent }))
  }

  async function submitLoan(event) {
    event.preventDefault()
    setMessage('Mengirim pengajuan pinjaman...')
    try {
      await apiRequest('/loan-applications', { method: 'POST', body: JSON.stringify(form) })
      await onRefresh()
      setMessage('Pengajuan pinjaman berhasil dibuat.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Ajukan Pinjaman</p>
        <h2 className="mt-1 text-2xl font-bold">Form pengajuan pinjaman anggota</h2>
        <p className="mt-3 text-sm text-muted">Mode approval saat ini: {loanSettings.approval_mode === 'MULTI' ? 'Multi approval' : 'Dokumen fisik, approval final pengurus'}.</p>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>
      <form className="kt-card grid gap-4 p-6 md:grid-cols-2" onSubmit={submitLoan}>
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold text-slate-600">Jenis pinjaman</span>
          <select className="rounded-md border border-line px-3 py-2 text-sm" value={form.loan_type_id} onChange={(event) => selectLoanType(event.target.value)} required>
            <option value="">Pilih jenis pinjaman</option>
            {loanTypes.filter((item) => item.status === 'ACTIVE').map((type) => <option key={type.id} value={type.id}>{type.name} - {loanLimitRuleLabel(type)}</option>)}
          </select>
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold text-slate-600">Nominal pinjaman</span>
          <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="numeric" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} required />
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold text-slate-600">Tenor bulan</span>
          <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="numeric" value={form.tenor_months} onChange={(event) => setForm((current) => ({ ...current, tenor_months: event.target.value }))} required />
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold text-slate-600">Margin dari master</span>
          <input className="rounded-md border border-line bg-slate-50 px-3 py-2 text-sm text-slate-700" value={`${form.margin_percent}%`} readOnly />
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold text-slate-600">Take home pay</span>
          <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="numeric" value={form.take_home_pay} onChange={(event) => setForm((current) => ({ ...current, take_home_pay: event.target.value }))} />
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold text-slate-600">Potongan berjalan</span>
          <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="numeric" value={form.existing_deduction} onChange={(event) => setForm((current) => ({ ...current, existing_deduction: event.target.value }))} />
        </label>
        <label className="grid gap-1.5 md:col-span-2">
          <span className="text-xs font-semibold text-slate-600">Top up pinjaman lama</span>
          <select className="rounded-md border border-line px-3 py-2 text-sm" value={form.topup_loan_id} onChange={(event) => setForm((current) => ({ ...current, topup_loan_id: event.target.value }))}>
            <option value="">Bukan top up pinjaman lama</option>
            {loans.filter((loan) => ['Berjalan', 'Macet'].includes(loan.status)).map((loan) => (
              <option key={loan.id} value={loan.id}>Top up dari {loan.loan_no} - {loan.loan_type_name} - sisa {formatCurrency(loan.remaining_amount)}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 md:col-span-2">
          <span className="text-xs font-semibold text-slate-600">Tujuan pinjaman</span>
          <textarea className="min-h-24 rounded-md border border-line px-3 py-2 text-sm" value={form.purpose} onChange={(event) => setForm((current) => ({ ...current, purpose: event.target.value }))} required />
        </label>
        <div className="rounded-md bg-slate-50 p-4 text-sm text-muted md:col-span-2">
          Estimasi angsuran {formatCurrency(monthly)} / bulan. Rasio potong gaji {ratio.toFixed(1)}% dari batas rekomendasi comben {Number(loanSettings.payroll_max_ratio ?? 35)}%.
          {selectedType && <span> Tenor maksimal {selectedType.max_tenor_months} bulan. {loanLimitRuleLabel(selectedType)}{estimatedLimit > 0 ? `, estimasi limit ${formatCurrency(estimatedLimit)}` : ''}.</span>}
          {selectedType?.next_month_deduction ? <span> Dana darurat dipotong gaji bulan depan.</span> : null}
        </div>
        <button type="submit" className="rounded-md bg-brand-blue px-5 py-3 text-sm font-semibold text-white md:col-span-2">Kirim Pengajuan</button>
      </form>
    </div>
  )
}

function MemberLoansPage({ members, loanApplications, loans, loanSchedules, loanPayments = [] }) {
  const [searchParams] = useSearchParams()
  const previewMemberId = searchParams.get('preview_member_id')
  const [previewData, setPreviewData] = useState({ member: null, applications: [], loans: [], schedules: [], payments: [] })
  const [previewMessage, setPreviewMessage] = useState('')
  const previewMatchesMember = previewMemberId && String(previewData.member?.id) === previewMemberId
  const visibleLoans = previewMemberId ? (previewMatchesMember ? previewData.loans : []) : loans
  const visibleApplications = previewMemberId ? (previewMatchesMember ? previewData.applications : []) : loanApplications
  const visibleSchedules = previewMemberId ? (previewMatchesMember ? previewData.schedules : []) : loanSchedules
  const visiblePayments = previewMemberId ? (previewMatchesMember ? previewData.payments : []) : loanPayments
  const previewMemberName = previewData.member?.name || members.find((member) => String(member.id) === previewMemberId)?.name || 'anggota terpilih'
  const previewLoading = Boolean(previewMemberId && !previewMatchesMember && !previewMessage)

  useEffect(() => {
    if (!previewMemberId) {
      return
    }
    const memberQuery = `member_id=${encodeURIComponent(previewMemberId)}`
    Promise.all([
      apiRequest(`/loan-applications?${memberQuery}`),
      apiRequest(`/loans?${memberQuery}`),
      apiRequest(`/loan-schedules?${memberQuery}`),
      apiRequest(`/loan-payments?${memberQuery}`),
      apiRequest('/member-previews', { method: 'POST', body: JSON.stringify({ member_id: Number(previewMemberId), module: 'loans' }) }),
    ])
      .then(([applicationPayload, loanPayload, schedulePayload, paymentPayload, previewPayload]) => {
        setPreviewData({
          member: previewPayload.data,
          applications: applicationPayload.data,
          loans: loanPayload.data,
          schedules: schedulePayload.data,
          payments: paymentPayload.data,
        })
      })
      .catch((error) => {
        setPreviewData((current) => ({ ...current, applications: [], loans: [], schedules: [], payments: [] }))
        setPreviewMessage(error.message)
      })
  }, [previewMemberId])

  return (
    <div className="space-y-5">
      {previewMemberId && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-5 py-4">
          <div>
            <p className="text-sm font-bold text-amber-900">Mode View as Anggota</p>
            <p className="mt-1 text-xs text-amber-800">Anda masih login sebagai admin dan sedang melihat tampilan milik {previewMemberName}.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/member/simpanan?preview_member_id=${encodeURIComponent(previewMemberId)}`} className="rounded-md border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100">Lihat Simpanan</Link>
            <Link to="/admin/pinjaman" className="rounded-md border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100">Kembali ke Pinjaman Admin</Link>
          </div>
        </section>
      )}
      {previewLoading && <p className="rounded-md bg-blue-50 px-5 py-4 text-sm font-semibold text-brand-blue">Memuat data anggota dari server...</p>}
      {previewMessage && <p className="rounded-md bg-red-50 px-5 py-4 text-sm font-semibold text-red-600">{previewMessage}</p>}
      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Pinjaman saya</p>
        <h2 className="mt-1 text-2xl font-bold">Riwayat, status, dan jadwal angsuran</h2>
      </section>
      <LoanPortfolioList loans={visibleLoans} memberView />
      <MemberLoanReceiptPanel member={previewData.member} payments={visiblePayments} />
      <LoanScheduleList schedules={visibleSchedules} memberView />
      <LoanApplicationList loanApplications={visibleApplications} memberView />
    </div>
  )
}

function buildMemberLoanReceipts(payments = []) {
  const activePayments = payments.filter((payment) => !payment.is_reversed)
  const groups = new Map()
  activePayments.forEach((payment) => {
    const reference = payment.reference_no || `PAY-${payment.payment_date || payment.id}`
    const key = `${payment.payment_date || ''}-${reference}`
    const current = groups.get(key) ?? {
      key,
      reference_no: reference,
      payment_date: payment.payment_date,
      member_name: payment.member_name,
      member_email: payment.member_email,
      items: [],
    }
    current.items.push(payment)
    groups.set(key, current)
  })

  return Array.from(groups.values())
    .map((receipt) => ({
      ...receipt,
      total: receipt.items.reduce((sum, item) => sum + Number(item.amount || 0), 0),
      principal: receipt.items.reduce((sum, item) => sum + Number(item.principal_amount || 0), 0),
      margin: receipt.items.reduce((sum, item) => sum + Number(item.margin_amount || 0), 0),
    }))
    .sort((a, b) => String(b.payment_date || '').localeCompare(String(a.payment_date || '')))
}

function loanReceiptDescription(payment) {
  const type = String(payment.loan_type_name || '').toUpperCase()
  if (type.includes('PENDIDIKAN')) {
    return `PINJAMAN PENDIDIKAN KE - ${payment.installment_no || '-'}`
  }
  if (type.includes('MOTOR')) {
    return `ANGSURAN MOTOR KE - ${payment.installment_no || '-'}`
  }
  if (type.includes('SIAGA')) {
    return 'PINJAMAN DANA SIAGA'
  }
  return `ANGSURAN KE - ${payment.installment_no || '-'}`
}

function MemberLoanReceiptPanel({ member, payments = [] }) {
  const [selectedReceipt, setSelectedReceipt] = useState(null)
  const receipts = buildMemberLoanReceipts(payments)
  const memberName = member?.name || receipts[0]?.member_name || '-'
  const memberAddress = member?.department || 'IT PROJECT SOLUTIONS AND NEW INITIATIVES'

  function printReceipt(receipt) {
    const lines = receipt.items.flatMap((item) => ([
      `<tr><td>1-10111</td><td>Pinjaman Anggota</td><td>${loanReceiptDescription(item)}</td><td class="right">${formatReceiptCurrency(item.principal_amount)}</td></tr>`,
      `<tr><td>4-40001</td><td>Pendapatan Bunga<br/>Pinjaman Anggota</td><td></td><td class="right">${formatReceiptCurrency(item.margin_amount)}</td></tr>`,
    ])).join('')
    const html = `
      <html><head><title>Bukti Kas Masuk ${receipt.reference_no}</title><style>
        body{font-family:Arial,sans-serif;margin:28px;color:#111827;font-size:12px}
        h1{font-size:18px;text-align:center;margin:18px 0}
        table{width:100%;border-collapse:collapse}
        th,td{border:1px solid #d1d5db;padding:7px;text-align:left;vertical-align:top}
        .no-border td{border:0;padding:2px 0}
        .right{text-align:right}
        .total{font-weight:bold}
        .sign{display:grid;grid-template-columns:repeat(4,1fr);gap:24px;margin-top:48px;text-align:center}
        @media print{button{display:none}}
      </style></head><body>
        <button onclick="window.print()">Cetak</button>
        <p><b>Koperasi Konsumen Karyawan Central Karya Bersama</b><br/>Komp Duta Merlin Blok A 6-7 Jl. Gajah Mada no 3-5 Gambir,<br/>Petojo Utara, JAKARTA PUSAT, DKI JAKARTA, 10130<br/>Telp: 02156963386 &nbsp; Fax: 021-56963386<br/>Email: kopkary.centralkaryabersama@gmail.com<br/>NPWP : 00164545550029000</p>
        <h1>BUKTI KAS MASUK</h1>
        <table class="no-border"><tbody>
          <tr><td>Telah Diterima Dari</td><td>: ${memberName}</td><td>No Transaksi</td><td>: ${receipt.reference_no}</td></tr>
          <tr><td>Alamat</td><td>: ${memberAddress}</td><td>Tanggal</td><td>: ${formatDate(receipt.payment_date)}</td></tr>
          <tr><td>Akun Setoran</td><td>: BCA Simpan Pinjam</td><td></td><td></td></tr>
        </tbody></table>
        <table><thead><tr><th>KODE AKUN</th><th>NAMA AKUN</th><th>DESKRIPSI</th><th class="right">JUMLAH</th></tr></thead><tbody>${lines}
          <tr class="total"><td colspan="3" class="right">Subtotal</td><td class="right">${formatReceiptCurrency(receipt.total)}</td></tr>
          <tr class="total"><td colspan="3" class="right">TOTAL</td><td class="right">${formatReceiptCurrency(receipt.total)}</td></tr>
        </tbody></table>
        <p><b>Terbilang:</b> ${terbilangRupiah(receipt.total)}</p>
        <p><b>Keterangan:</b><br/>${memberName}</p>
        <div class="sign"><p>Dibuat oleh,</p><p>Diperiksa oleh,</p><p>Disetujui oleh,</p><p>Diterima oleh,</p></div>
      </body></html>
    `
    const popup = window.open('', '_blank')
    popup?.document.write(html)
    popup?.document.close()
  }

  return (
    <section className="kt-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Bukti kas masuk</p>
          <h2 className="mt-1 text-xl font-bold text-blue-950">Pembayaran bulanan</h2>
        </div>
        <span className="rounded-md bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">{receipts.length} bukti</span>
      </div>
      <div className="divide-y divide-line">
        {receipts.map((receipt) => (
          <div key={receipt.key} className="grid gap-3 p-4 md:grid-cols-[150px_1fr_150px_auto] md:items-center">
            <div>
              <p className="text-xs font-semibold text-slate-500">Tanggal</p>
              <p className="font-bold text-blue-950">{formatDate(receipt.payment_date)}</p>
            </div>
            <div>
              <p className="font-mono text-sm font-semibold text-blue-950">{receipt.reference_no}</p>
              <p className="mt-1 text-xs text-slate-500">{receipt.items.length} pinjaman dibayar</p>
            </div>
            <div className="md:text-right">
              <p className="text-xs font-semibold text-slate-500">Total</p>
              <p className="font-bold text-blue-950">{formatCurrency(receipt.total)}</p>
            </div>
            <button type="button" onClick={() => setSelectedReceipt(receipt)} className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-blue-950 hover:bg-blue-50">Detail</button>
          </div>
        ))}
        {receipts.length === 0 && <p className="p-5 text-sm text-muted">Belum ada bukti kas masuk pinjaman.</p>}
      </div>
      {selectedReceipt && (
        <CenteredModal
          title="Bukti Kas Masuk"
          subtitle={`${selectedReceipt.reference_no} | ${formatDate(selectedReceipt.payment_date)}`}
          onClose={() => setSelectedReceipt(null)}
          maxWidth="max-w-5xl"
          footer={(
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSelectedReceipt(null)} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Tutup</button>
              <button type="button" onClick={() => printReceipt(selectedReceipt)} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Cetak</button>
            </div>
          )}
        >
          <div className="p-6">
            <div className="text-sm leading-6 text-slate-700">
              <p className="font-bold text-blue-950">Koperasi Konsumen Karyawan Central Karya Bersama</p>
              <p>Komp Duta Merlin Blok A 6-7 Jl. Gajah Mada no 3-5 Gambir, Petojo Utara, JAKARTA PUSAT, DKI JAKARTA, 10130</p>
              <p>Telp: 02156963386 | Fax: 021-56963386 | Email: kopkary.centralkaryabersama@gmail.com</p>
              <p>NPWP : 00164545550029000</p>
            </div>
            <h3 className="mt-6 text-center text-xl font-bold text-blue-950">BUKTI KAS MASUK</h3>
            <div className="mt-5 grid gap-3 rounded-md bg-slate-50 p-4 text-sm md:grid-cols-2">
              <p><span className="font-semibold">Telah Diterima Dari:</span> {memberName}</p>
              <p><span className="font-semibold">No Transaksi:</span> {selectedReceipt.reference_no}</p>
              <p><span className="font-semibold">Alamat:</span> {memberAddress}</p>
              <p><span className="font-semibold">Tanggal:</span> {formatDate(selectedReceipt.payment_date)}</p>
              <p><span className="font-semibold">Akun Setoran:</span> BCA Simpan Pinjam</p>
            </div>
            <div className="mt-5 overflow-x-auto rounded-md border border-line">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="bg-slate-50 text-left text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                  <tr><th className="px-4 py-3">Kode Akun</th><th className="px-4 py-3">Nama Akun</th><th className="px-4 py-3">Deskripsi</th><th className="px-4 py-3 text-right">Jumlah</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {selectedReceipt.items.flatMap((item) => ([
                    <tr key={`${item.id}-principal`}><td className="px-4 py-3">1-10111</td><td className="px-4 py-3">Pinjaman Anggota</td><td className="px-4 py-3">{loanReceiptDescription(item)}</td><td className="px-4 py-3 text-right font-semibold">{formatReceiptCurrency(item.principal_amount)}</td></tr>,
                    <tr key={`${item.id}-margin`}><td className="px-4 py-3">4-40001</td><td className="px-4 py-3">Pendapatan Bunga Pinjaman Anggota</td><td className="px-4 py-3"></td><td className="px-4 py-3 text-right font-semibold">{formatReceiptCurrency(item.margin_amount)}</td></tr>,
                  ]))}
                  <tr className="bg-slate-50 font-bold"><td colSpan="3" className="px-4 py-3 text-right">TOTAL</td><td className="px-4 py-3 text-right">{formatReceiptCurrency(selectedReceipt.total)}</td></tr>
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-sm"><span className="font-bold">Terbilang:</span> {terbilangRupiah(selectedReceipt.total)}</p>
            <p className="mt-3 text-sm"><span className="font-bold">Keterangan:</span> {memberName}</p>
          </div>
        </CenteredModal>
      )}
    </section>
  )
}

function AdminLoansPage({ loans, loanReport }) {
  const navigate = useNavigate()
  const [message, setMessage] = useState('')
  const [filters, setFilters] = useState({ status: '', type: '', member: '', from: new Date().toISOString().slice(0, 7) + '-01', to: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().slice(0, 10) })
  const loanQuery = new URLSearchParams(Object.entries({ status: filters.status, type: filters.type, member: filters.member }).filter(([, value]) => value !== '')).toString()
  const deductionQuery = new URLSearchParams(Object.entries({ from: filters.from, to: filters.to }).filter(([, value]) => value !== '')).toString()

  async function exportLoans() {
    setMessage('Menyiapkan laporan pinjaman...')
    try {
      await downloadApiFile(`/loan-reports?format=csv${loanQuery ? `&${loanQuery}` : ''}`, 'laporan-pinjaman-fase-5.csv')
      setMessage('Laporan pinjaman berhasil diunduh.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function exportDeductions() {
    setMessage('Menyiapkan daftar potongan gaji...')
    try {
      await downloadApiFile(`/loan-deductions?format=csv${deductionQuery ? `&${deductionQuery}` : ''}`, 'daftar-potongan-gaji-pinjaman.csv')
      setMessage('Daftar potongan gaji berhasil diunduh.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  function printLoanSummary() {
    const rows = loans.map((loan) => `
      <tr>
        <td>${loan.loan_no}</td>
        <td>${loan.member_name}</td>
        <td>${loan.loan_type_name}</td>
        <td>${loan.status}</td>
        <td>${formatCurrency(loan.principal_amount)}</td>
        <td>${formatCurrency(loan.remaining_amount)}</td>
      </tr>
    `).join('')
    const popup = window.open('', '_blank')
    popup?.document.write(`
      <html><head><title>Ringkasan Pinjaman</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ccc;padding:8px;text-align:left}h1{font-size:20px}</style></head>
      <body><h1>Ringkasan Pinjaman Koperasi</h1><table><thead><tr><th>No Pinjaman</th><th>Anggota</th><th>Jenis</th><th>Status</th><th>Pokok</th><th>Sisa</th></tr></thead><tbody>${rows}</tbody></table></body></html>
    `)
    popup?.document.close()
    popup?.print()
  }

  function quickPayLoan(loan) {
    navigate(`/admin/angsuran?loan_id=${encodeURIComponent(loan.id)}`)
  }

  function viewAsMember(loan) {
    navigate(`/member/pinjaman?preview_member_id=${encodeURIComponent(loan.member_id)}`)
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Fase 5 Pinjaman</p>
            <h2 className="mt-1 text-2xl font-bold">Data pinjaman, pencairan, dan tunggakan</h2>
            <p className="mt-3 text-sm text-muted">Halaman ini fokus ke pinjaman yang sudah berjalan. Proses pengajuan dan approval ada di menu Approval Pinjaman.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/pinjaman/simulasi" className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Buat Simulasi</Link>
            <Link to="/admin/pinjaman/approval" className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Approval Pinjaman</Link>
            <button type="button" onClick={exportLoans} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Export Pinjaman</button>
            <button type="button" onClick={exportDeductions} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Export Potongan Gaji</button>
            <button type="button" onClick={printLoanSummary} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Cetak Ringkasan</button>
          </div>
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
        <div className="mt-5 grid gap-3 md:grid-cols-5">
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Status pinjaman</span>
            <select className="rounded-md border border-line px-3 py-2 text-sm" value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}>
              <option value="">Semua status</option>
              <option value="Berjalan">Berjalan</option>
              <option value="Macet">Macet</option>
              <option value="Lunas">Lunas</option>
            </select>
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Jenis pinjaman</span>
            <input className="rounded-md border border-line px-3 py-2 text-sm" placeholder="Contoh: Reguler" value={filters.type} onChange={(event) => setFilters((current) => ({ ...current, type: event.target.value }))} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Anggota</span>
            <input className="rounded-md border border-line px-3 py-2 text-sm" placeholder="Nama atau no anggota" value={filters.member} onChange={(event) => setFilters((current) => ({ ...current, member: event.target.value }))} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Potongan dari</span>
            <input type="date" className="rounded-md border border-line px-3 py-2 text-sm" value={filters.from} onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Potongan sampai</span>
            <input type="date" className="rounded-md border border-line px-3 py-2 text-sm" value={filters.to} onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))} />
          </label>
        </div>
      </section>
      <LoanReportSummary report={loanReport} />
      <LoanPortfolioList loans={loans} onQuickPay={quickPayLoan} onViewAsMember={viewAsMember} />
    </div>
  )
}

function AdminLoanSimulationPage({ loanTypes = [] }) {
  const activeLoanTypes = loanTypes.filter((item) => item.status === 'ACTIVE')
  const firstType = activeLoanTypes[0]
  const [previewForm, setPreviewForm] = useState({
    loanTypeId: firstType?.id ?? '',
    principal: '25000000',
    tenor: firstType?.default_tenor_months ?? '24',
    rate: firstType?.margin_percent ?? '1',
    method: 'FLAT',
    startDate: new Date().toISOString().slice(0, 10),
  })
  const effectiveLoanTypeId = previewForm.loanTypeId || firstType?.id || ''
  const selectedLoanType = activeLoanTypes.find((item) => String(item.id) === String(effectiveLoanTypeId))
  const effectivePreviewForm = {
    ...previewForm,
    loanTypeId: effectiveLoanTypeId,
    tenor: previewForm.loanTypeId ? previewForm.tenor : selectedLoanType?.default_tenor_months ?? previewForm.tenor,
    rate: previewForm.loanTypeId ? previewForm.rate : selectedLoanType?.margin_percent ?? previewForm.rate,
  }
  const previewRows = buildInstallmentPreview(effectivePreviewForm)
  const previewTotals = previewRows.reduce((acc, row) => ({
    principal: acc.principal + row.principal,
    interest: acc.interest + row.interest,
    total: acc.total + row.total,
  }), { principal: 0, interest: 0, total: 0 })

  function selectSimulationLoanType(value) {
    const selected = activeLoanTypes.find((item) => String(item.id) === String(value))
    setPreviewForm((current) => ({
      ...current,
      loanTypeId: value,
      tenor: selected?.default_tenor_months ?? current.tenor,
      rate: selected?.margin_percent ?? current.rate,
    }))
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Simulasi Pinjaman</p>
            <h2 className="mt-1 text-2xl font-bold">Hitung estimasi jadwal angsuran</h2>
            <p className="mt-2 text-sm text-muted">Halaman ini hanya simulasi untuk membantu pengurus menjelaskan tenor, margin, dan estimasi pembayaran.</p>
          </div>
          <Link to="/admin/pinjaman" className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Kembali ke Pinjaman</Link>
        </div>
      </section>
      <section className="grid gap-4 md:grid-cols-4">
        <article className="kt-card-hover p-5">
          <p className="text-sm text-muted">Pokok</p>
          <p className="mt-2 text-xl font-bold">{formatCurrency(previewTotals.principal)}</p>
        </article>
        <article className="kt-card-hover p-5">
          <p className="text-sm text-muted">Margin</p>
          <p className="mt-2 text-xl font-bold">{formatCurrency(previewTotals.interest)}</p>
        </article>
        <article className="kt-card-hover p-5">
          <p className="text-sm text-muted">Total bayar</p>
          <p className="mt-2 text-xl font-bold">{formatCurrency(previewTotals.total)}</p>
        </article>
        <article className="kt-card-hover p-5">
          <p className="text-sm text-muted">Angsuran pertama</p>
          <p className="mt-2 text-xl font-bold">{formatCurrency(previewRows[0]?.total ?? 0)}</p>
        </article>
      </section>
      <section className="kt-card overflow-hidden">
        <div className="grid gap-4 border-b border-line p-5 lg:grid-cols-3">
          <label className="grid gap-1.5">
            <span className="text-xs font-semibold text-slate-600">Jenis pinjaman</span>
            <select className="rounded-md border border-line px-3 py-3 text-sm" value={effectiveLoanTypeId} onChange={(event) => selectSimulationLoanType(event.target.value)}>
              <option value="">Pilih jenis pinjaman</option>
              {activeLoanTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5">
            <span className="text-xs font-semibold text-slate-600">Pokok pinjaman</span>
            <input className="rounded-md border border-line px-3 py-3 text-sm" inputMode="numeric" value={previewForm.principal} onChange={(event) => setPreviewForm((current) => ({ ...current, principal: event.target.value }))} />
          </label>
          <label className="grid gap-1.5">
            <span className="text-xs font-semibold text-slate-600">Tenor bulan</span>
            <input className="rounded-md border border-line px-3 py-3 text-sm" inputMode="numeric" value={effectivePreviewForm.tenor} onChange={(event) => setPreviewForm((current) => ({ ...current, tenor: event.target.value, loanTypeId: effectiveLoanTypeId }))} />
          </label>
          <label className="grid gap-1.5">
            <span className="text-xs font-semibold text-slate-600">Margin dari master</span>
            <input className="rounded-md border border-line bg-slate-50 px-3 py-3 text-sm text-slate-700" inputMode="decimal" value={`${effectivePreviewForm.rate}%`} readOnly />
          </label>
          <label className="grid gap-1.5">
            <span className="text-xs font-semibold text-slate-600">Metode simulasi</span>
            <select className="rounded-md border border-line px-3 py-3 text-sm" value={previewForm.method} onChange={(event) => setPreviewForm((current) => ({ ...current, method: event.target.value }))}>
              <option value="FLAT">Flat</option>
              <option value="EFEKTIF">Efektif</option>
              <option value="ANUITAS">Anuitas</option>
            </select>
          </label>
          <label className="grid gap-1.5">
            <span className="text-xs font-semibold text-slate-600">Tanggal mulai</span>
            <input type="date" className="rounded-md border border-line px-3 py-3 text-sm" value={previewForm.startDate} onChange={(event) => setPreviewForm((current) => ({ ...current, startDate: event.target.value }))} />
          </label>
          {selectedLoanType && (
            <p className="rounded-md bg-slate-50 px-4 py-3 text-sm text-muted lg:col-span-3">
              Margin {selectedLoanType.margin_percent}% dan tenor default {selectedLoanType.default_tenor_months} bulan diambil dari master jenis pinjaman. {loanLimitRuleLabel(selectedLoanType)}.
            </p>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[880px] w-full border-collapse text-left text-sm">
            <thead className="bg-slate-100 text-xs font-bold uppercase tracking-[0.12em] text-slate-600">
              <tr>
                <th className="px-5 py-4">Bulan</th>
                <th className="px-5 py-4">Jatuh Tempo</th>
                <th className="px-5 py-4">Pokok</th>
                <th className="px-5 py-4">Margin</th>
                <th className="px-5 py-4">Angsuran</th>
                <th className="px-5 py-4">Sisa Pokok</th>
              </tr>
            </thead>
            <tbody>
              {previewRows.map((row) => (
                <tr key={row.no} className="border-b border-line last:border-b-0 hover:bg-blue-50/40">
                  <td className="px-5 py-4 font-semibold">#{row.no}</td>
                  <td className="px-5 py-4">{formatDate(row.dueDate)}</td>
                  <td className="px-5 py-4">{formatCurrency(row.principal)}</td>
                  <td className="px-5 py-4">{formatCurrency(row.interest)}</td>
                  <td className="px-5 py-4 font-bold text-brand-blue">{formatCurrency(row.total)}</td>
                  <td className="px-5 py-4">{formatCurrency(row.remaining)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function AdminLoanSettingsPage({ loanSettings, setLoanSettings, onRefresh }) {
  const [settingForm, setSettingForm] = useState({ approval_mode: loanSettings.approval_mode ?? 'DOCUMENT', payroll_max_ratio: loanSettings.payroll_max_ratio ?? 35, default_due_day: loanSettings.default_due_day ?? 25, notes: loanSettings.notes ?? '' })
  const [message, setMessage] = useState('')

  async function saveSettings(event) {
    event.preventDefault()
    setMessage('Menyimpan setting approval...')
    try {
      const payload = await apiRequest('/loan-settings', { method: 'PUT', body: JSON.stringify(settingForm) })
      setLoanSettings?.(payload.data)
      await onRefresh()
      setMessage('Setting approval pinjaman berhasil disimpan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Setup Pinjaman</p>
            <h2 className="mt-1 text-2xl font-bold">Setting approval dan jatuh tempo pinjaman</h2>
            <p className="mt-2 text-sm text-muted">Pengaturan ini dipakai oleh proses approval dan pencairan pinjaman.</p>
          </div>
          <span className="rounded-md bg-blue-50 px-3 py-1 text-xs font-bold text-brand-blue">Setup & Master</span>
        </div>
        <form className="mt-5 grid gap-3 md:grid-cols-[220px_150px_150px_1fr_auto] md:items-end" onSubmit={saveSettings}>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Alur approval</span>
            <select className="rounded-md border border-line px-3 py-2 text-sm" value={settingForm.approval_mode} onChange={(event) => setSettingForm((current) => ({ ...current, approval_mode: event.target.value }))}>
              <option value="DOCUMENT">Dokumen Fisik</option>
              <option value="MULTI">Multi Approval</option>
            </select>
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Batas potong gaji (%)</span>
            <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="decimal" value={settingForm.payroll_max_ratio} onChange={(event) => setSettingForm((current) => ({ ...current, payroll_max_ratio: event.target.value }))} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Tanggal jatuh tempo</span>
            <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="numeric" value={settingForm.default_due_day} onChange={(event) => setSettingForm((current) => ({ ...current, default_due_day: event.target.value }))} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Catatan kebijakan</span>
            <input className="rounded-md border border-line px-3 py-2 text-sm" value={settingForm.notes} onChange={(event) => setSettingForm((current) => ({ ...current, notes: event.target.value }))} placeholder="Opsional" />
          </label>
          <button type="submit" className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Simpan</button>
        </form>
        <div className="mt-4 rounded-md bg-slate-50 p-4 text-sm text-muted">
          <p>Dokumen fisik: pengurus melakukan approval final setelah berkas manual lengkap.</p>
          <p className="mt-1">Multi approval: atasan, pengurus, comben cek kemampuan potong gaji, lalu final pengurus.</p>
          <p className="mt-1">Jatuh tempo default tanggal {Number(settingForm.default_due_day || 25)} setiap bulan.</p>
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>
    </div>
  )
}

function AdminLoanApprovalPage({ currentUser = null, loanApplications, loanSettings, onRefresh }) {
  const [notes, setNotes] = useState({})
  const [decisions, setDecisions] = useState({})
  const [message, setMessage] = useState('')

  async function approveLoan(loan, action, decision = null) {
    setMessage(action === 'approve' ? 'Memproses approval...' : 'Menolak pengajuan...')
    try {
      await apiRequest(`/loan-applications/${loan.id}/approval`, {
        method: 'PUT',
        body: JSON.stringify({
          action,
          notes: notes[loan.id] ?? '',
          document_received: 1,
          ...(action === 'approve' && decision ? {
            approved_amount: Number(decision.amount),
            approved_tenor_months: Number(decision.tenor),
          } : {}),
        }),
      })
      await onRefresh()
      setMessage(action === 'approve' ? 'Approval pinjaman berhasil diproses.' : 'Pengajuan pinjaman ditolak.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function disburseLoan(loan) {
    setMessage('Mencairkan pinjaman dan membuat jadwal angsuran...')
    try {
      await apiRequest(`/loan-applications/${loan.id}/disburse`, {
        method: 'POST',
        body: JSON.stringify({ disbursement_date: new Date().toISOString().slice(0, 10), due_day: loanSettings.default_due_day ?? 25, notes: notes[loan.id] ?? '' }),
      })
      await onRefresh()
      setMessage('Pinjaman berhasil dicairkan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Approval Pinjaman</p>
        <h2 className="mt-1 text-2xl font-bold">Tinjau dan proses pengajuan pinjaman</h2>
        <p className="mt-2 text-sm text-muted">Setting mode approval dipindahkan ke Setup & Master agar halaman ini fokus ke pekerjaan harian.</p>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>
      <LoanApplicationList loanApplications={loanApplications} admin currentUser={currentUser} loanSettings={loanSettings} notes={notes} setNotes={setNotes} decisions={decisions} setDecisions={setDecisions} onAction={approveLoan} onDisburse={disburseLoan} />
    </div>
  )
}

function AdminInstallmentsPage({ loanSchedules, loanPayments, loans, loanReport, onRefresh }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [form, setForm] = useState({ loan_schedule_id: '', payment_date: new Date().toISOString().slice(0, 10), amount: '', reference_no: '', notes: '' })
  const [autoForm, setAutoForm] = useState({ loan_id: '', payment_date: new Date().toISOString().slice(0, 10), amount: '', reference_no: '', notes: '' })
  const [message, setMessage] = useState('')
  const payableSchedules = loanSchedules.filter((item) => item.status !== 'Lunas')
  const payableLoans = loans.filter((item) => Number(item.remaining_amount ?? 0) > 0 && !['Lunas', 'Dibatalkan'].includes(item.status))

  useEffect(() => {
    const selectedLoanId = searchParams.get('loan_id')
    if (!selectedLoanId) {
      return undefined
    }
    const selected = payableLoans.find((item) => String(item.id) === selectedLoanId)
    if (!selected) {
      return undefined
    }
    const timer = window.setTimeout(() => {
      setAutoForm((current) => ({
        ...current,
        loan_id: selectedLoanId,
        amount: String(selected.remaining_amount ?? ''),
        reference_no: `BAYAR-${selected.loan_no}`,
        notes: `Bayar cepat ${selected.loan_no}`,
      }))
      setMessage(`Bayar cepat disiapkan untuk ${selected.loan_no} - ${selected.member_name}.`)
      setSearchParams({}, { replace: true })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [payableLoans, searchParams, setSearchParams])

  async function submitPayment(event) {
    event.preventDefault()
    setMessage('Menyimpan pembayaran angsuran...')
    try {
      await apiRequest('/loan-payments', { method: 'POST', body: JSON.stringify(form) })
      setForm((current) => ({ ...current, loan_schedule_id: '', amount: '', reference_no: '', notes: '' }))
      await onRefresh()
      setMessage('Pembayaran angsuran berhasil disimpan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function reversePayment(payment) {
    setMessage('Membatalkan pembayaran angsuran...')
    try {
      await apiRequest(`/loan-payments/${payment.id}/reverse`, {
        method: 'PUT',
        body: JSON.stringify({ notes: `Reversal pembayaran ${payment.reference_no || payment.id}` }),
      })
      await onRefresh()
      setMessage('Pembayaran angsuran berhasil dibatalkan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function submitAutoPayment(event) {
    event.preventDefault()
    setMessage('Mengalokasikan pembayaran ke jadwal tertua...')
    try {
      await apiRequest('/loan-payments', { method: 'POST', body: JSON.stringify({ ...autoForm, auto_allocate: true }) })
      setAutoForm((current) => ({ ...current, loan_id: '', amount: '', reference_no: '', notes: '' }))
      await onRefresh()
      setMessage('Pembayaran otomatis berhasil dialokasikan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function settleLoan(loan) {
    const ok = window.confirm(`Lunasi seluruh sisa pinjaman ${loan.loan_no} sebesar ${formatCurrency(loan.remaining_amount)}?`)
    if (!ok) {
      return
    }
    setMessage('Memproses pelunasan dipercepat...')
    try {
      await apiRequest(`/loans/${loan.id}/settle`, {
        method: 'POST',
        body: JSON.stringify({ payment_date: new Date().toISOString().slice(0, 10), reference_no: `PELUNASAN-${loan.loan_no}`, notes: 'Pelunasan dipercepat dari admin' }),
      })
      await onRefresh()
      setMessage('Pelunasan pinjaman berhasil diproses.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Angsuran</p>
        <h2 className="mt-1 text-2xl font-bold">Jadwal, pembayaran, dan tunggakan</h2>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>
      <LoanReportSummary report={loanReport} />
      <form className="kt-card grid gap-3 p-6 md:grid-cols-[1fr_160px_160px_1fr_auto] md:items-end" onSubmit={submitPayment}>
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-blue-950">Jadwal angsuran</span>
          <select className="rounded-md border border-line px-3 py-2 text-sm" value={form.loan_schedule_id} onChange={(event) => {
            const selected = payableSchedules.find((item) => String(item.id) === event.target.value)
            setForm((current) => ({ ...current, loan_schedule_id: event.target.value, amount: selected ? String(selected.remaining_amount) : current.amount }))
          }} required>
            <option value="">Pilih jadwal angsuran</option>
            {payableSchedules.map((item) => (
              <option key={item.id} value={item.id}>{item.loan_no} - {item.member_name} - #{item.installment_no} - sisa {formatCurrency(item.remaining_amount)}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-blue-950">Tanggal bayar</span>
          <input type="date" className="rounded-md border border-line px-3 py-2 text-sm" value={form.payment_date} onChange={(event) => setForm((current) => ({ ...current, payment_date: event.target.value }))} required />
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-blue-950">Nominal bayar</span>
          <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="numeric" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} required />
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-blue-950">Referensi / catatan</span>
          <input className="rounded-md border border-line px-3 py-2 text-sm" placeholder="Opsional" value={form.reference_no} onChange={(event) => setForm((current) => ({ ...current, reference_no: event.target.value }))} />
        </label>
        <button type="submit" className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Bayar</button>
      </form>
      <form className="kt-card grid gap-3 p-6 md:grid-cols-[1fr_160px_160px_1fr_auto] md:items-end" onSubmit={submitAutoPayment}>
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-blue-950">Pinjaman</span>
          <select className="rounded-md border border-line px-3 py-2 text-sm" value={autoForm.loan_id} onChange={(event) => {
            const selected = payableLoans.find((item) => String(item.id) === event.target.value)
            setAutoForm((current) => ({ ...current, loan_id: event.target.value, amount: selected ? String(selected.remaining_amount) : current.amount }))
          }} required>
            <option value="">Pilih pinjaman untuk auto alokasi</option>
            {payableLoans.map((item) => (
              <option key={item.id} value={item.id}>{item.loan_no} - {item.member_name} - sisa {formatCurrency(item.remaining_amount)}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-blue-950">Tanggal bayar</span>
          <input type="date" className="rounded-md border border-line px-3 py-2 text-sm" value={autoForm.payment_date} onChange={(event) => setAutoForm((current) => ({ ...current, payment_date: event.target.value }))} required />
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-blue-950">Nominal bayar</span>
          <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="numeric" value={autoForm.amount} onChange={(event) => setAutoForm((current) => ({ ...current, amount: event.target.value }))} required />
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-semibold text-blue-950">Referensi / catatan</span>
          <input className="rounded-md border border-line px-3 py-2 text-sm" placeholder="Opsional" value={autoForm.reference_no} onChange={(event) => setAutoForm((current) => ({ ...current, reference_no: event.target.value }))} />
        </label>
        <button type="submit" className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Auto Alokasi</button>
      </form>
      <LoanPortfolioList loans={loans} onSettle={settleLoan} />
      <LoanScheduleList schedules={loanSchedules} />
      <LoanPaymentList payments={loanPayments} onReverse={reversePayment} />
    </div>
  )
}

function LoanTypeManager({ loanTypes, onRefresh }) {
  const emptyForm = { id: '', name: '', code: '', max_amount: '', default_tenor_months: 12, max_tenor_months: 24, margin_percent: 0, limit_rule: 'FIXED', salary_multiplier: 0, next_month_deduction: false, status: 'ACTIVE' }
  const [form, setForm] = useState(emptyForm)
  const [formOpen, setFormOpen] = useState(false)
  const [message, setMessage] = useState('')

  function editType(type) {
    setForm({
      id: type.id,
      name: type.name,
      code: type.code,
      max_amount: type.max_amount,
      default_tenor_months: type.default_tenor_months,
      max_tenor_months: type.max_tenor_months,
      margin_percent: type.margin_percent,
      limit_rule: type.limit_rule ?? 'FIXED',
      salary_multiplier: type.salary_multiplier ?? 0,
      next_month_deduction: Boolean(Number(type.next_month_deduction)),
      status: type.status,
    })
    setFormOpen(true)
  }

  async function saveType(event) {
    event.preventDefault()
    setMessage('Menyimpan jenis pinjaman...')
    try {
      await apiRequest(form.id ? `/loan-types/${form.id}` : '/loan-types', {
        method: form.id ? 'PUT' : 'POST',
        body: JSON.stringify(form),
      })
      setForm(emptyForm)
      setFormOpen(false)
      await onRefresh()
      setMessage('Jenis pinjaman berhasil disimpan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function deactivateType(type) {
    setMessage('Menonaktifkan jenis pinjaman...')
    try {
      await apiRequest(`/loan-types/${type.id}`, { method: 'DELETE' })
      await onRefresh()
      setMessage('Jenis pinjaman dinonaktifkan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <section className="kt-card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-6">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Master jenis pinjaman</p>
          <h2 className="mt-1 text-xl font-bold">Jenis, plafon, tenor, dan margin</h2>
        </div>
        <button type="button" onClick={() => { setForm(emptyForm); setFormOpen(true) }} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Tambah Jenis</button>
      </div>
      {message && <p className="m-6 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      <SortableDataGrid
        rows={loanTypes}
        empty="Belum ada master jenis pinjaman."
        minWidth="1100px"
        columns={[
          { key: 'name', label: 'Nama', render: (type) => <span className="font-bold text-blue-950">{type.name}</span> },
          { key: 'code', label: 'Kode', render: (type) => <span className="font-mono font-semibold">{type.code}</span> },
          { key: 'max_amount', label: 'Plafon', align: 'right', render: (type) => formatCurrency(type.max_amount) },
          { key: 'max_tenor_months', label: 'Tenor Max', align: 'right', render: (type) => `${type.max_tenor_months} bln` },
          { key: 'margin_percent', label: 'Margin', align: 'right', render: (type) => `${type.margin_percent}%` },
          { key: 'limit_rule', label: 'Rule Limit', render: (type) => loanLimitRuleLabel(type) },
          { key: 'status', label: 'Status', render: (type) => <span className={`rounded-md px-3 py-1 text-xs font-bold ${type.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{type.status}</span> },
          {
            key: 'actions',
            label: 'Aksi',
            sortable: false,
            align: 'right',
            render: (type) => (
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => editType(type)} className="rounded-md border border-line bg-white px-3 py-2 text-xs font-semibold hover:bg-slate-50">Edit</button>
                <button type="button" onClick={() => deactivateType(type)} className="rounded-md border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50">Nonaktif</button>
              </div>
            ),
          },
        ]}
      />
      {formOpen && (
        <CenteredModal
          title={form.id ? 'Edit jenis pinjaman' : 'Tambah jenis pinjaman'}
          subtitle="Pengaturan plafon, tenor, margin, dan rule limit."
          onClose={() => { setForm(emptyForm); setFormOpen(false) }}
          footer={(
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setForm(emptyForm); setFormOpen(false) }} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Batal</button>
              <button type="submit" form="loan-type-form" className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">{form.id ? 'Update' : 'Tambah'}</button>
            </div>
          )}
        >
          <form id="loan-type-form" className="grid gap-4 p-6 md:grid-cols-2" onSubmit={saveType}>
            <label className="grid gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Nama jenis pinjaman</span>
              <input className="rounded-md border border-line px-3 py-2 text-sm" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} required />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Kode</span>
              <input className="rounded-md border border-line px-3 py-2 text-sm font-mono" value={form.code} onChange={(event) => setForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))} required />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Plafon maksimal</span>
              <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="numeric" value={form.max_amount} onChange={(event) => setForm((current) => ({ ...current, max_amount: event.target.value }))} />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Tenor default bulan</span>
              <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="numeric" value={form.default_tenor_months} onChange={(event) => setForm((current) => ({ ...current, default_tenor_months: event.target.value }))} />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Tenor maksimal bulan</span>
              <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="numeric" value={form.max_tenor_months} onChange={(event) => setForm((current) => ({ ...current, max_tenor_months: event.target.value }))} />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Margin persen</span>
              <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="decimal" value={form.margin_percent} onChange={(event) => setForm((current) => ({ ...current, margin_percent: event.target.value }))} />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Aturan limit</span>
              <select className="rounded-md border border-line px-3 py-2 text-sm" value={form.limit_rule} onChange={(event) => setForm((current) => ({ ...current, limit_rule: event.target.value }))}>
                <option value="FIXED">Plafon tetap</option>
                <option value="SAVING_BALANCE">Saldo simpanan</option>
                <option value="SALARY_MULTIPLE">Kali gaji</option>
                <option value="SAVING_OR_SALARY_MULTIPLE">Saldo simpanan atau kali gaji</option>
              </select>
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Pengali gaji</span>
              <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="decimal" value={form.salary_multiplier} onChange={(event) => setForm((current) => ({ ...current, salary_multiplier: event.target.value }))} />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Status</span>
              <select className="rounded-md border border-line px-3 py-2 text-sm" value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}>
                <option value="ACTIVE">Aktif</option>
                <option value="INACTIVE">Nonaktif</option>
              </select>
            </label>
            <label className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm">
              <input type="checkbox" checked={form.next_month_deduction} onChange={(event) => setForm((current) => ({ ...current, next_month_deduction: event.target.checked }))} />
              Potong bulan depan
            </label>
          </form>
        </CenteredModal>
      )}
    </section>
  )
}

function AdminInstallmentImportPage({ onRefresh }) {
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState([])
  const [batches, setBatches] = useState([])
  const [errors, setErrors] = useState([])

  async function loadBatches() {
    const payload = await apiRequest('/import-batches?type=loan_payments')
    setBatches(payload.data)
  }

  function parseCsv(text) {
    const [headerLine, ...lines] = text.trim().split(/\r?\n/)
    const delimiter = headerLine.includes('\t') ? '\t' : headerLine.includes(';') ? ';' : ','
    const headers = headerLine.split(delimiter).map((item) => item.trim())
    return lines.filter(Boolean).map((line) => {
      const values = line.split(delimiter).map((item) => item.trim())
      return headers.reduce((row, header, index) => ({ ...row, [header]: values[index] ?? '' }), {})
    })
  }

  async function handleFile(event) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }
    const rows = parseCsv(await file.text())
    setPreview(rows.slice(0, 8))
    setMessage(`${rows.length} baris siap diimport.`)
  }

  async function importRows(event) {
    event.preventDefault()
    const file = event.currentTarget.elements.file.files?.[0]
    if (!file) {
      setMessage('Pilih file CSV terlebih dahulu.')
      return
    }
    const rows = parseCsv(await file.text())
    setMessage('Mengimport pembayaran angsuran...')
    try {
      const result = await apiRequest('/loan-payments/import', { method: 'POST', body: JSON.stringify({ rows }) })
      await onRefresh()
      await loadBatches()
      setMessage(`${result.message} Berhasil ${result.success_rows}, gagal ${result.failed_rows}.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  function downloadTemplate() {
    const csv = 'loan_no,installment_no,payment_date,amount,reference_no,notes\nLN-20260531-001,1,2026-06-30,500000,TRF-001,Pembayaran bulan pertama\n'
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'template-import-angsuran-ckb2026.csv'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  async function showErrors(batchId) {
    const payload = await apiRequest(`/import-batches/${batchId}/errors`)
    setErrors(payload.data)
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Import angsuran</p>
            <h2 className="mt-1 text-2xl font-bold">Upload CSV pembayaran angsuran</h2>
          </div>
          <button type="button" onClick={loadBatches} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Refresh Batch</button>
        </div>
        <p className="mt-3 text-sm text-muted">Kolom wajib: loan_no, installment_no, payment_date, amount. Kolom tambahan: reference_no dan notes.</p>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>
      <form className="kt-card grid gap-4 p-6 md:grid-cols-[1fr_auto_auto]" onSubmit={importRows}>
        <input name="file" type="file" accept=".csv,.txt,.tsv,text/csv,text/tab-separated-values" className="rounded-md border border-line px-3 py-2 text-sm" onChange={handleFile} />
        <button type="button" onClick={downloadTemplate} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Template CSV</button>
        <button type="submit" className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Import</button>
      </form>
      {preview.length > 0 && (
        <section className="kt-card p-6">
          <p className="font-bold">Preview</p>
          <div className="mt-4 overflow-hidden rounded-md border border-line">
            {preview.map((row, index) => (
              <div key={`${row.loan_no}-${index}`} className="grid gap-2 border-b border-line p-3 text-sm last:border-b-0 md:grid-cols-5">
                <span>{row.loan_no}</span>
                <span>#{row.installment_no}</span>
                <span>{row.payment_date}</span>
                <span>{formatCurrency(row.amount || 0)}</span>
                <span>{row.reference_no || '-'}</span>
              </div>
            ))}
          </div>
        </section>
      )}
      <ImportBatchList batches={batches} errors={errors} onShowErrors={showErrors} />
    </div>
  )
}

function LoanReportSummary({ report }) {
  const summary = report?.summary ?? {}
  const items = [
    ['Pinjaman aktif', summary.active_loans ?? 0],
    ['Pokok pinjaman', formatCurrency(summary.principal_amount ?? 0)],
    ['Sisa tagihan', formatCurrency(summary.remaining_amount ?? 0)],
    ['Tunggakan', formatCurrency(summary.overdue_amount ?? 0)],
  ]

  return (
    <section className="grid gap-4 md:grid-cols-4">
      {items.map(([label, value]) => (
        <article key={label} className="kt-card p-5">
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-2 text-xl font-bold">{value}</p>
        </article>
      ))}
    </section>
  )
}

function LoanPortfolioList({ loans, onSettle = null, onQuickPay = null, onViewAsMember = null, memberView = false }) {
  const [statusFilter, setStatusFilter] = useState('Semua')
  const [query, setQuery] = useState('')
  const tabs = ['Semua', 'Berjalan', 'Tunggakan', 'Lunas']
  const filteredLoans = loans.filter((loan) => {
    const status = String(loan.status || '')
    const haystack = `${loan.loan_no} ${loan.member_name} ${loan.loan_type_name} ${status}`.toLowerCase()
    const matchStatus = statusFilter === 'Semua' || status.toLowerCase().includes(statusFilter.toLowerCase())
    return matchStatus && haystack.includes(query.toLowerCase())
  })

  function statusBadgeClass(status) {
    const normalized = String(status || '').toLowerCase()
    if (normalized.includes('lunas')) {
      return 'bg-emerald-50 text-emerald-700'
    }
    if (normalized.includes('tunggakan')) {
      return 'bg-red-50 text-red-700'
    }
    return 'bg-blue-50 text-brand-blue'
  }

  return (
    <section className="kt-card overflow-hidden">
      <div className="grid gap-4 border-b border-line bg-white p-5 xl:grid-cols-[auto_1fr] xl:items-center">
        <div className="flex flex-wrap gap-2 rounded-md bg-slate-100 p-1">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-4 py-2 text-sm font-semibold transition ${statusFilter === tab ? 'bg-white text-blue-950 shadow-card' : 'text-slate-600 hover:text-brand-blue'}`}
            >
              {tab}
            </button>
          ))}
        </div>
        <label className="relative xl:justify-self-end">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            className="w-full rounded-md border border-line bg-white py-3 pl-10 pr-4 text-sm xl:w-96"
            placeholder="Cari nomor, anggota, jenis pinjaman..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      <SortableDataGrid
        rows={filteredLoans}
        empty={loans.length === 0 ? 'Belum ada pinjaman berjalan.' : 'Belum ada pinjaman sesuai filter.'}
        minWidth="1080px"
        columns={[
          { key: 'loan_no', label: 'No Pinjaman', render: (loan) => <><p className="font-mono text-sm font-semibold text-blue-950">{loan.loan_no}</p><p className="mt-1 text-xs text-slate-500">Cair {formatDate(loan.disbursement_date)}</p></> },
          ...(!memberView ? [{ key: 'member_name', label: 'Anggota', render: (loan) => <><p className="font-bold text-blue-950">{loan.member_name}</p><p className="mt-1 text-xs text-slate-500">{loan.tenor_months} bulan</p></> }] : []),
          { key: 'loan_type_name', label: 'Jenis' },
          { key: 'principal_amount', label: 'Pokok', align: 'right', render: (loan) => <span className="font-bold text-blue-950">{formatCurrency(loan.principal_amount)}</span> },
          { key: 'remaining_amount', label: 'Total / Sisa', align: 'right', render: (loan) => <><p className="font-bold text-blue-950">{formatCurrency(loan.total_payable)}</p><p className="mt-1 text-xs font-semibold text-slate-500">Sisa {formatCurrency(loan.remaining_amount)}</p><p className="mt-1 text-xs text-slate-500">Terbayar {formatCurrency(loan.paid_amount)}</p></> },
          { key: 'first_deduction_date', label: 'Potong Gaji', render: (loan) => <><p className="font-semibold text-slate-700">{loan.first_deduction_date ? formatDate(loan.first_deduction_date) : '-'}</p>{loan.overdue_amount > 0 && <p className="mt-1 text-xs font-semibold text-red-600">Tunggakan {formatCurrency(loan.overdue_amount)}</p>}</> },
          { key: 'status', label: 'Status', render: (loan) => <span className={`rounded-md px-3 py-1 text-xs font-bold ${statusBadgeClass(loan.status)}`}>{loan.status}</span> },
          {
            key: 'actions',
            label: 'Aksi',
            sortable: false,
            align: 'right',
            render: (loan) => {
              const canPay = Number(loan.remaining_amount ?? 0) > 0 && !['Lunas', 'Dibatalkan'].includes(loan.status)
              return (
                <div className="flex min-w-[280px] justify-end gap-2">
                  {onViewAsMember && <button type="button" onClick={() => onViewAsMember(loan)} className="rounded-md border border-line bg-white px-4 py-2 text-xs font-semibold text-blue-950 hover:bg-blue-50">View as Anggota</button>}
                  {canPay && onQuickPay && <button type="button" onClick={() => onQuickPay(loan)} className="rounded-md bg-brand-blue px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800">Bayar Cepat</button>}
                  {canPay && onSettle && <button type="button" onClick={() => onSettle(loan)} className="rounded-md border border-line bg-white px-4 py-2 text-xs font-semibold text-blue-950 hover:bg-slate-50">Lunasi</button>}
                  {!canPay && !onViewAsMember && <span className="text-xs text-muted">-</span>}
                </div>
              )
            },
          },
        ]}
      />
    </section>
  )
}

function LoanScheduleList({ schedules, memberView = false }) {
  return (
    <section className="kt-card overflow-hidden">
      <div className="border-b border-line p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Jadwal angsuran</p>
      </div>
      <SortableDataGrid
        rows={schedules}
        empty="Belum ada jadwal angsuran."
        minWidth="980px"
        columns={[
          { key: 'loan_no', label: 'No Pinjaman', render: (item) => <span className="font-mono font-semibold text-blue-950">{item.loan_no}</span> },
          ...(!memberView ? [{ key: 'member_name', label: 'Anggota', render: (item) => <span className="font-bold text-blue-950">{item.member_name}</span> }] : []),
          { key: 'installment_no', label: 'Ke', align: 'right', render: (item) => `#${item.installment_no}` },
          { key: 'due_date', label: 'Jatuh Tempo', render: (item) => formatDate(item.due_date) },
          { key: 'installment_amount', label: 'Tagihan', align: 'right', render: (item) => <span className="font-bold text-blue-950">{formatCurrency(item.installment_amount)}</span> },
          { key: 'paid_amount', label: 'Terbayar', align: 'right', render: (item) => formatCurrency(item.paid_amount) },
          { key: 'remaining_amount', label: 'Sisa', align: 'right', render: (item) => formatCurrency(item.remaining_amount ?? Math.max(0, Number(item.installment_amount ?? 0) - Number(item.paid_amount ?? 0))) },
          { key: 'status', label: 'Status', render: (item) => <span className={`rounded-md px-3 py-1 text-xs font-bold ${item.status === 'Tunggakan' ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-brand-blue'}`}>{item.status}</span> },
        ]}
      />
    </section>
  )
}

function LoanPaymentList({ payments, onReverse }) {
  return (
    <section className="kt-card overflow-hidden">
      <div className="border-b border-line p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Pembayaran terbaru</p>
      </div>
      <SortableDataGrid
        rows={payments}
        empty="Belum ada pembayaran angsuran."
        minWidth="980px"
        columns={[
          { key: 'loan_no', label: 'No Pinjaman', render: (payment) => <span className="font-mono font-semibold text-blue-950">{payment.loan_no}</span> },
          { key: 'member_name', label: 'Anggota', render: (payment) => <span className="font-bold text-blue-950">{payment.member_name}</span> },
          { key: 'installment_no', label: 'Angsuran', align: 'right', render: (payment) => `#${payment.installment_no}` },
          { key: 'payment_date', label: 'Tanggal', render: (payment) => formatDate(payment.payment_date) },
          { key: 'reference_no', label: 'Referensi', render: (payment) => payment.reference_no || '-' },
          { key: 'amount', label: 'Nominal', align: 'right', render: (payment) => <span className={payment.is_reversed ? 'font-bold text-red-600' : 'font-bold text-brand-blue'}>{formatCurrency(payment.amount)}</span> },
          { key: 'status', label: 'Status', sortValue: (payment) => payment.is_reversed ? 'Batal' : 'Valid', render: (payment) => payment.is_reversed ? <span className="rounded-md bg-red-50 px-3 py-1 text-xs font-bold text-red-700">Batal</span> : <span className="rounded-md bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Valid</span> },
          {
            key: 'actions',
            label: 'Aksi',
            sortable: false,
            align: 'right',
            render: (payment) => (
              <button type="button" disabled={payment.is_reversed} onClick={() => onReverse(payment)} className="rounded-md border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40">
                Batalkan
              </button>
            ),
          },
        ]}
      />
    </section>
  )
}

function LoanApplicationList({ loanApplications, admin = false, memberView = false, currentUser = null, loanSettings = {}, notes = {}, setNotes = () => {}, decisions = {}, setDecisions = () => {}, onAction = () => {}, onDisburse = () => {} }) {
  const [statusFilter, setStatusFilter] = useState('Semua')
  const [query, setQuery] = useState('')
  const [selectedLoan, setSelectedLoan] = useState(null)
  const tabs = ['Semua', 'Menunggu', 'Disetujui', 'Ditolak']
  const filteredApplications = loanApplications.filter((loan) => {
    const status = String(loan.status || '')
    const waiting = !['Disetujui', 'Ditolak', 'Dicairkan', 'Batal'].includes(status)
    const matchStatus =
      statusFilter === 'Semua' ||
      (statusFilter === 'Menunggu' ? waiting : status.toLowerCase().includes(statusFilter.toLowerCase()))
    const haystack = `${loan.application_no} ${loan.member_name} ${loan.loan_type_name} ${loan.status}`.toLowerCase()
    return matchStatus && haystack.includes(query.toLowerCase())
  })

  function statusBadgeClass(status) {
    const normalized = String(status || '').toLowerCase()
    if (normalized.includes('tolak') || normalized.includes('batal')) {
      return 'bg-red-50 text-red-700'
    }
    if (normalized.includes('setuju') || normalized.includes('cair')) {
      return 'bg-emerald-50 text-emerald-700'
    }
    return 'bg-amber-50 text-amber-700'
  }

  function canActLoan(loan) {
    return admin && canApproveStage(currentUser?.role, loan.current_stage)
  }

  function canDisburseLoan(loan) {
    return admin && ['pengurus', ...CORE_ADMIN_ROLES].includes(currentUser?.role) && loan.status === 'Disetujui'
  }

  function isLockedLoan(loan) {
    return ['Disetujui', 'Ditolak', 'Dicairkan', 'Batal'].includes(loan.status)
  }

  async function processApproval(loan, action) {
    await onAction(loan, action, decisions[loan.id] ?? null)
    setSelectedLoan(null)
  }

  async function processDisbursement(loan) {
    await onDisburse(loan)
    setSelectedLoan(null)
  }

  function openLoanDetail(loan) {
    setDecisions((current) => ({
      ...current,
      [loan.id]: current[loan.id] ?? { amount: String(loan.amount), tenor: String(loan.tenor_months) },
    }))
    setSelectedLoan(loan)
  }

  function printApplication(loan) {
    const popup = window.open('', '_blank')
    popup?.document.write(`
      <html><head><title>Pengajuan ${loan.application_no}</title><style>body{font-family:Arial,sans-serif;padding:24px;line-height:1.5}h1{font-size:20px}.row{display:grid;grid-template-columns:180px 1fr;border-bottom:1px solid #ddd;padding:6px 0}.sign{display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px;margin-top:48px;text-align:center}.box{padding-top:60px;border-top:1px solid #333}</style></head>
      <body>
        <h1>Form Pengajuan Pinjaman</h1>
        <div class="row"><strong>No Pengajuan</strong><span>${loan.application_no}</span></div>
        <div class="row"><strong>Anggota</strong><span>${loan.member_name}</span></div>
        <div class="row"><strong>Jenis</strong><span>${loan.loan_type_name}</span></div>
        <div class="row"><strong>Nominal</strong><span>${formatCurrency(loan.amount)}</span></div>
        <div class="row"><strong>Tenor</strong><span>${loan.tenor_months} bulan</span></div>
        <div class="row"><strong>Angsuran</strong><span>${formatCurrency(loan.monthly_installment)} / bulan</span></div>
        <div class="row"><strong>Status</strong><span>${loan.status}</span></div>
        <div class="row"><strong>Tujuan</strong><span>${loan.purpose || '-'}</span></div>
        <div class="sign"><div class="box">Anggota</div><div class="box">Comben</div><div class="box">Pengurus</div></div>
      </body></html>
    `)
    popup?.document.close()
    popup?.print()
  }

  return (
    <section className="kt-card overflow-hidden">
      <div className="grid gap-4 border-b border-line p-5 xl:grid-cols-[auto_1fr] xl:items-center">
        <div className="flex flex-wrap gap-2 rounded-md bg-blue-50 p-1">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-4 py-2 text-sm font-semibold ${statusFilter === tab ? 'bg-white text-blue-950 shadow-card' : 'text-slate-600 hover:text-blue-800'}`}
            >
              {tab}
            </button>
          ))}
        </div>
        <label className="relative xl:justify-self-end">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            className="w-full rounded-md border border-line bg-white py-3 pl-10 pr-4 text-sm xl:w-96"
            placeholder="Cari ID, nama, jenis, status..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      <SortableDataGrid
        rows={filteredApplications}
        empty="Belum ada pengajuan pinjaman sesuai filter."
        minWidth="980px"
        columns={[
          {
            key: 'application_no',
            label: 'ID Pengajuan',
            render: (loan) => (
              <>
                <p className="font-mono text-sm font-semibold text-slate-700">{loan.application_no}</p>
                {loan.source_type === 'order_financing' && <p className="mt-1 text-xs font-semibold text-brand-green">Cicilan produk #{loan.source_id}</p>}
              </>
            ),
          },
          ...(!memberView ? [{
            key: 'member_name',
            label: 'Anggota',
            render: (loan) => (
              <>
                <p className="font-bold text-blue-950">{loan.member_name}</p>
                <p className="mt-1 text-xs text-slate-500">{loan.loan_type_name} | {stageLabel(loan.current_stage)}</p>
              </>
            ),
          }] : [{ key: 'loan_type_name', label: 'Jenis Pinjaman', render: (loan) => <><p className="font-bold text-blue-950">{loan.loan_type_name}</p><p className="mt-1 text-xs text-slate-500">{stageLabel(loan.current_stage)}</p></> }]),
          {
            key: 'amount',
            label: 'Nominal',
            align: 'right',
            render: (loan) => (
              <>
                <p className="font-bold text-blue-950">{formatCurrency(loan.amount)}</p>
                <p className="mt-1 text-xs text-slate-500">Angsuran {formatCurrency(loan.monthly_installment)}</p>
              </>
            ),
          },
          { key: 'tenor_months', label: 'Tenor', align: 'right', render: (loan) => `${loan.tenor_months} bln` },
          { key: 'status', label: 'Status', render: (loan) => <span className={`rounded-md px-3 py-1 text-xs font-bold ${statusBadgeClass(loan.status)}`}>{loan.status}</span> },
          { key: 'created_at', label: 'Tanggal', sortValue: (loan) => loan.created_at || loan.application_date || loan.updated_at, render: (loan) => formatDate(loan.created_at || loan.application_date || loan.updated_at) },
          {
            key: 'actions',
            label: 'Aksi',
            sortable: false,
            align: 'right',
            render: (loan) => {
              const canProcess = (canActLoan(loan) && !isLockedLoan(loan)) || canDisburseLoan(loan)

              return (
                <div className="flex min-w-[150px] justify-end gap-2">
                  <button type="button" onClick={() => printApplication(loan)} className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-white text-slate-700 hover:bg-blue-50" title="Cetak pengajuan">
                    <Eye className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => openLoanDetail(loan)} className={`${canProcess ? 'bg-brand-blue text-white hover:bg-blue-800' : 'border border-line bg-white text-blue-950 hover:bg-slate-50'} rounded-md px-4 py-2 text-sm font-semibold`}>
                    {canProcess ? 'Proses' : 'Detail'}
                  </button>
                </div>
              )
            },
          },
        ]}
      />
      {selectedLoan && (
        (() => {
          const decision = decisions[selectedLoan.id] ?? { amount: String(selectedLoan.amount), tenor: String(selectedLoan.tenor_months) }
          const approvedAmount = Number(decision.amount) || 0
          const approvedTenor = Math.max(1, Number(decision.tenor) || 1)
          const approvedInstallment = (approvedAmount * (1 + Number(selectedLoan.margin_percent || 0) / 100)) / approvedTenor
          const approvedRatio = Number(selectedLoan.take_home_pay || 0) > 0
            ? ((Number(selectedLoan.existing_deduction || 0) + approvedInstallment) / Number(selectedLoan.take_home_pay)) * 100
            : 0
          const canEditDecision = canActLoan(selectedLoan)
            && ['pengurus', 'admin', 'super_admin'].includes(currentUser?.role)
            && ['pengurus', 'final_pengurus'].includes(selectedLoan.current_stage)
          const ratioSafe = Number(selectedLoan.take_home_pay || 0) <= 0 || approvedRatio <= Number(loanSettings.payroll_max_ratio ?? 35)
          const amountSafe = approvedAmount > 0 && approvedAmount <= Number(selectedLoan.requested_amount || selectedLoan.amount)
          const maxTenor = Number(selectedLoan.max_tenor_months || 24)
          const tenorOptions = [...new Set([3, 6, 12, 18, 24, 28, Number(selectedLoan.tenor_months), Number(selectedLoan.requested_tenor_months)].filter((month) => month > 0 && month <= maxTenor))].sort((a, b) => a - b)

          return (
        <CenteredModal
          title={selectedLoan.member_name}
          subtitle={`${selectedLoan.application_no} | ${selectedLoan.loan_type_name} | tahap ${stageLabel(selectedLoan.current_stage)}`}
          onClose={() => setSelectedLoan(null)}
          footer={(
            <div className="flex flex-wrap justify-between gap-2">
              <button type="button" onClick={() => printApplication(selectedLoan)} className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-blue-950 hover:bg-slate-50">Cetak</button>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setSelectedLoan(null)} className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-blue-950 hover:bg-slate-50">Tutup</button>
                {canActLoan(selectedLoan) && !isLockedLoan(selectedLoan) && (
                  <>
                    <button type="button" onClick={() => processApproval(selectedLoan, 'reject')} className="rounded-md border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Tolak</button>
                    <button type="button" disabled={canEditDecision && (!ratioSafe || !amountSafe)} onClick={() => processApproval(selectedLoan, 'approve')} className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40">Setujui</button>
                  </>
                )}
                {canDisburseLoan(selectedLoan) && (
                  <button type="button" onClick={() => processDisbursement(selectedLoan)} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">Cairkan</button>
                )}
              </div>
            </div>
          )}
        >
            <div className="grid gap-4 px-6 py-5 md:grid-cols-3">
              <div className="rounded-md bg-blue-50 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Nominal</p>
                <p className="mt-2 text-lg font-bold text-blue-950">{formatCurrency(selectedLoan.amount)}</p>
              </div>
              <div className="rounded-md bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Angsuran</p>
                <p className="mt-2 text-lg font-bold text-blue-950">{formatCurrency(selectedLoan.monthly_installment)}</p>
              </div>
              <div className="rounded-md bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Tenor</p>
                <p className="mt-2 text-lg font-bold text-blue-950">{selectedLoan.tenor_months} bulan</p>
              </div>
            </div>
            <div className="space-y-4 px-6 pb-6">
              {canEditDecision && (
                <section className="rounded-md border border-blue-200 bg-blue-50 p-4">
                  <div>
                    <p className="text-sm font-bold text-blue-950">Keputusan dan simulasi pengurus</p>
                    <p className="mt-1 text-xs text-slate-600">Nominal boleh diturunkan dari pengajuan. Nilai pengajuan asli tetap tersimpan pada audit.</p>
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <label className="grid gap-2 text-sm font-semibold text-blue-950">
                      Nominal disetujui
                      <input className="rounded-md border border-blue-200 bg-white px-3 py-2 font-normal" inputMode="numeric" value={decision.amount} onChange={(event) => setDecisions((current) => ({ ...current, [selectedLoan.id]: { ...decision, amount: event.target.value } }))} />
                      <span className="text-xs font-normal text-slate-500">Diajukan {formatCurrency(selectedLoan.requested_amount || selectedLoan.amount)}</span>
                    </label>
                    <label className="grid gap-2 text-sm font-semibold text-blue-950">
                      Tenor disetujui
                      <select className="rounded-md border border-blue-200 bg-white px-3 py-2 font-normal" value={decision.tenor} onChange={(event) => setDecisions((current) => ({ ...current, [selectedLoan.id]: { ...decision, tenor: event.target.value } }))}>
                        {tenorOptions.map((month) => <option key={month} value={month}>{month} bulan</option>)}
                      </select>
                      <span className="text-xs font-normal text-slate-500">Diajukan {selectedLoan.requested_tenor_months || selectedLoan.tenor_months} bulan · maksimal {maxTenor} bulan</span>
                    </label>
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-3">
                    <div className="rounded-md bg-white p-3">
                      <p className="text-xs font-semibold text-slate-500">Estimasi angsuran</p>
                      <p className="mt-1 font-bold text-blue-950">{formatCurrency(approvedInstallment)} / bulan</p>
                    </div>
                    <div className="rounded-md bg-white p-3">
                      <p className="text-xs font-semibold text-slate-500">Total pembayaran</p>
                      <p className="mt-1 font-bold text-blue-950">{formatCurrency(approvedAmount * (1 + Number(selectedLoan.margin_percent || 0) / 100))}</p>
                    </div>
                    <div className={`rounded-md p-3 ${ratioSafe ? 'bg-emerald-50' : 'bg-red-50'}`}>
                      <p className="text-xs font-semibold text-slate-500">Rasio potong gaji</p>
                      <p className={`mt-1 font-bold ${ratioSafe ? 'text-emerald-700' : 'text-red-700'}`}>{approvedRatio.toFixed(1)}% / batas {Number(loanSettings.payroll_max_ratio ?? 35)}%</p>
                    </div>
                  </div>
                  {!amountSafe && <p className="mt-3 text-xs font-semibold text-red-600">Nominal keputusan harus lebih dari nol dan tidak boleh melebihi pengajuan.</p>}
                  {!ratioSafe && <p className="mt-3 text-xs font-semibold text-red-600">Keputusan belum dapat disetujui karena rasio potong gaji masih melampaui batas.</p>}
                </section>
              )}
              <div className="grid gap-3 text-sm md:grid-cols-2">
                <p><span className="font-semibold text-slate-500">Status:</span> <span className={`ml-2 rounded-md px-3 py-1 text-xs font-bold ${statusBadgeClass(selectedLoan.status)}`}>{selectedLoan.status}</span></p>
                <p><span className="font-semibold text-slate-500">Tanggal:</span> {formatDate(selectedLoan.created_at || selectedLoan.application_date || selectedLoan.updated_at)}</p>
              </div>
              <div>
                <label className="text-sm font-semibold text-blue-950" htmlFor={`approval-note-${selectedLoan.id}`}>
                  Catatan {canDisburseLoan(selectedLoan) ? 'pencairan' : stageLabel(selectedLoan.current_stage)}
                </label>
                <textarea
                  id={`approval-note-${selectedLoan.id}`}
                  className="mt-2 min-h-28 w-full rounded-md border border-line px-3 py-2 text-sm"
                  placeholder="Tulis catatan singkat bila diperlukan"
                  value={notes[selectedLoan.id] ?? ''}
                  onChange={(event) => setNotes((current) => ({ ...current, [selectedLoan.id]: event.target.value }))}
                />
              </div>
            </div>
        </CenteredModal>
          )
        })()
      )}
    </section>
  )
}

function AdminLayout({ currentUser, onLogout, notificationUnread = 0 }) {
  const [collapsedSections, setCollapsedSections] = useState({})
  const [menuCollapsed, setMenuCollapsed] = useState(false)
  const [mobileMenuOpenPath, setMobileMenuOpenPath] = useState('')
  const location = useLocation()
  const adminNavSections = [
    {
      title: 'Dashboard',
      items: [
        { label: 'Dashboard', path: '/admin', icon: LayoutDashboard },
        { label: 'Notifikasi', path: '/admin/notifikasi', icon: Bell },
      ],
    },
    {
      title: 'Simpanan',
      items: [
        { label: 'Daftar Simpanan', path: '/admin/simpanan', icon: WalletCards },
        { label: 'Buku Simpanan', path: '/admin/simpanan/buku', icon: FileText },
        { label: 'Entry Simpanan', path: '/admin/simpanan/transaksi', icon: Edit3 },
        { label: 'Generate Bunga', path: '/admin/simpanan/generate-bunga', icon: CircleDollarSign },
        { label: 'Import Simpanan', path: '/admin/simpanan/import', icon: ClipboardList },
      ],
    },
    {
      title: 'Pinjaman',
      items: [
        { label: 'Pinjaman', path: '/admin/pinjaman', icon: CreditCard },
        { label: 'Simulasi Pinjaman', path: '/admin/pinjaman/simulasi', icon: CircleDollarSign },
        { label: 'Approval Pinjaman', path: '/admin/pinjaman/approval', icon: ShieldCheck },
        { label: 'Angsuran', path: '/admin/angsuran', icon: CircleDollarSign },
        { label: 'Import Angsuran', path: '/admin/angsuran/import', icon: ClipboardList },
        { label: 'Master Jenis Pinjaman', path: '/admin/master-jenis-pinjaman', icon: CreditCard },
        { label: 'Setting Pinjaman', path: '/admin/setting-pinjaman', icon: ShieldCheck },
      ],
    },
    {
      title: 'Produk',
      items: [
        { label: 'Produk', path: '/admin/produk', icon: ShoppingBag },
        { label: 'Kategori Produk', path: '/admin/kategori-produk', icon: Package },
        { label: 'Pesanan', path: '/admin/pesanan', icon: ShoppingBag },
        { label: 'Master Biaya', path: '/admin/master-biaya', icon: CircleDollarSign },
        { label: 'Setting Transfer', path: '/admin/setting-transfer', icon: CreditCard },
        { label: 'Laporan Produk', path: '/admin/laporan', icon: FileText },
      ],
    },
    {
      title: 'Anggota & Konten',
      items: [
        { label: 'Anggota', path: '/admin/anggota', icon: Users },
        { label: 'Import Anggota', path: '/admin/anggota/import', icon: ClipboardList },
        { label: 'CMS Konten', path: '/admin/cms', icon: FileText },
      ],
    },
    {
      title: 'Outsource',
      items: [
        { label: 'Dashboard Outsource', path: '/admin/outsource/dashboard', icon: LayoutDashboard },
        { label: 'Absensi', path: '/admin/outsource/absensi', icon: ClipboardList },
        { label: 'Lembur', path: '/admin/outsource/lembur', icon: CircleDollarSign },
        { label: 'Payroll/Tagihan', path: '/admin/outsource/payroll', icon: FileText },
        { label: 'Approval Outsource', path: '/admin/outsource/approval', icon: ShieldCheck },
        { label: 'Laporan Outsource', path: '/admin/outsource/laporan', icon: FileText },
      ],
    },
    {
      title: 'Setup Outsource',
      items: [
        { label: 'Tenaga', path: '/admin/outsource/tenaga', icon: Users },
        { label: 'Penempatan', path: '/admin/outsource/penempatan', icon: MapPin },
        { label: 'Aturan Lembur', path: '/admin/outsource/setup/aturan-lembur', icon: Settings },
        { label: 'Kalender Libur', path: '/admin/outsource/setup/kalender', icon: FileText },
      ],
    },
    {
      title: 'Rekon VA',
      items: [
        { label: 'Milestone VA', path: '/admin/rekon-va', icon: CreditCard },
        { label: 'Mutasi Masuk', path: '/admin/rekon-va/mutasi', icon: ClipboardList },
        { label: 'Tambah Mutasi', path: '/admin/rekon-va/tambah', icon: Plus },
      ],
    },
    {
      title: 'Log & Monitoring',
      items: [
        { label: 'Audit Log', path: '/admin/audit-log', icon: ClipboardList },
      ],
    },
  ]
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        if (CORE_ADMIN_ROLES.includes(currentUser?.role)) {
          return true
        }
        if (item.path === '/admin' || item.path === '/admin/notifikasi' || item.path === '/admin/pinjaman' || item.path === '/admin/pinjaman/approval' || item.path === '/admin/outsource/approval') {
          return true
        }
        return currentUser?.role === 'pengurus' && item.path === '/admin/angsuran'
      }),
    }))
    .filter((section) => section.items.length > 0)
  const mobileMenuOpen = mobileMenuOpenPath === location.pathname

  function toggleSection(title) {
    setCollapsedSections((current) => ({ ...current, [title]: !current[title] }))
  }

  function toggleMobileMenu() {
    setMobileMenuOpenPath((current) => (current === location.pathname ? '' : location.pathname))
  }

  return (
    <div className="admin-shell min-h-screen kt-page">
      <aside className={`fixed inset-y-0 left-0 hidden border-r border-blue-900/20 bg-gradient-to-b from-blue-950 via-blue-900 to-slate-950 text-white shadow-[18px_0_55px_rgba(15,46,97,0.24)] transition-all duration-200 lg:block ${menuCollapsed ? 'w-16' : 'w-64'}`}>
        <div className={`flex h-16 items-center border-b border-white/10 ${menuCollapsed ? 'justify-center px-2' : 'gap-3 px-4'}`}>
          <img src={publicUrl('/images/logo-koperasi-ckb.jpg')} alt="Logo Koperasi CKB" className="h-9 w-9 rounded-md object-cover ring-1 ring-white/20" />
          <div className={menuCollapsed ? 'hidden' : ''}>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-200">Admin Panel</p>
            <p className="font-bold">Koperasi CKB</p>
          </div>
          <button
            type="button"
            onClick={() => setMenuCollapsed((value) => !value)}
            className={`${menuCollapsed ? 'absolute -right-3 top-4' : 'ml-auto'} inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/20 bg-white/95 text-blue-900 shadow-card hover:scale-105 hover:text-blue-700`}
            aria-label={menuCollapsed ? 'Buka menu admin' : 'Collapse menu admin'}
            title={menuCollapsed ? 'Buka menu' : 'Collapse menu'}
          >
            <PanelLeft className={`h-4 w-4 transition ${menuCollapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>
        <div className={menuCollapsed ? 'hidden' : 'px-3 pt-3'}>
          <div className="motion-pulse-soft rounded-md border border-white/15 bg-white/10 px-3 py-2 backdrop-blur">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-200">Workspace</p>
            <p className="mt-1 text-sm font-semibold text-white">Operasional Koperasi</p>
          </div>
        </div>
        <nav className={`grid overflow-y-auto ${menuCollapsed ? 'max-h-[calc(100vh-64px)] gap-2 p-2 pt-4' : 'max-h-[calc(100vh-119px)] gap-2 p-3'}`}>
          {adminNavSections.map((section) => (
            <div key={section.title}>
              {!menuCollapsed && (
                <button
                  type="button"
                  onClick={() => toggleSection(section.title)}
                  className="mb-1 flex w-full items-center justify-between rounded-md px-3 py-1.5 text-left text-xs font-extrabold uppercase tracking-[0.14em] text-blue-100/90 hover:bg-white/10 hover:text-white"
                  aria-expanded={!collapsedSections[section.title]}
                >
                  <span>{section.title}</span>
                  <ChevronRight className={`h-4 w-4 transition ${collapsedSections[section.title] ? '' : 'rotate-90'}`} />
                </button>
              )}
              <div className={`grid gap-1 ${!menuCollapsed && collapsedSections[section.title] ? 'hidden' : ''}`}>
                {section.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end
                      title={menuCollapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center rounded-md text-sm font-semibold ${menuCollapsed ? 'justify-center px-0 py-2.5' : 'gap-3 px-3 py-2.5'} ${
                          isActive ? 'soft-glow bg-white text-blue-950 shadow-card' : 'text-blue-100 hover:translate-x-0.5 hover:bg-white/10 hover:text-white'
                        }`
                      }
                    >
                      <Icon className="h-5 w-5" />
                      {!menuCollapsed && item.label}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      <div className={`transition-all duration-200 ${menuCollapsed ? 'lg:pl-16' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-40 border-b border-white/70 bg-white/82 shadow-card backdrop-blur">
          <div className="flex min-h-16 flex-col gap-2 px-4 py-2 sm:px-5 lg:flex-row lg:items-center lg:justify-between lg:px-6">
            <div>
              <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-blue-700">
                <PanelLeft className="h-4 w-4 text-emerald-500" />
                Panel pengurus
              </p>
              <h1 className="bg-gradient-to-r from-blue-950 via-blue-800 to-emerald-700 bg-clip-text text-lg font-bold text-transparent sm:text-xl">Kelola konten website dan katalog produk</h1>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={toggleMobileMenu}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-blue-100 bg-white px-4 text-sm font-semibold text-blue-900 shadow-card lg:hidden"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                Menu Admin
              </button>
              <Link to="/" className="inline-flex h-10 items-center gap-2 rounded-md border border-blue-100 bg-white px-4 text-sm font-semibold text-blue-900 shadow-card hover:-translate-y-0.5 hover:bg-blue-50">
                <Eye className="h-4 w-4" />
                Lihat Website
              </Link>
              <UserMenu user={currentUser} onLogout={onLogout} notificationUnread={notificationUnread} mobileStack />
            </div>
          </div>
        </header>
        {mobileMenuOpen && (
          <MobileDrawer
            title="Menu Admin"
            subtitle="Navigasi modul operasional"
            side="left"
            onClose={() => setMobileMenuOpenPath('')}
          >
            <div className="grid gap-4">
              {adminNavSections.map((section) => (
                <div key={section.title} className="rounded-md border border-line bg-slate-50/80 p-3">
                  <p className="px-1 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">{section.title}</p>
                  <div className="mt-2 grid gap-2">
                    {section.items.map((item) => {
                      const Icon = item.icon
                      return (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          end
                          onClick={() => setMobileMenuOpenPath('')}
                          className={({ isActive }) =>
                            `flex items-center gap-3 rounded-md px-3 py-3 text-sm font-semibold ${
                              isActive ? 'bg-blue-700 text-white shadow-card' : 'bg-white text-slate-800 shadow-card hover:bg-blue-50 hover:text-blue-800'
                            }`
                          }
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </NavLink>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </MobileDrawer>
        )}
        <main className="motion-rise px-4 py-4 sm:px-5 lg:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function AdminDashboard({ productCatalog, pageSections, members, apiStatus }) {
  const publishedProducts = productCatalog.filter((item) => item.status === 'Tayang').length
  const metrics = [
    ['Anggota aktif', members.filter((item) => item.member_status === 'aktif').length, Users],
    ['Konten halaman', pageSections.length, FileText],
    ['Produk katalog', productCatalog.length, ShoppingBag],
    ['Produk tayang', publishedProducts, Eye],
  ]

  return (
    <div className="space-y-6">
      <section className="kt-card overflow-hidden">
        <div className="grid gap-6 p-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Ringkasan Operasional</p>
            <h2 className="mt-2 text-2xl font-bold">Dashboard koperasi yang lebih ringkas dan siap kerja.</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
              Tampilan admin mengikuti referensi Metronic: panel bersih, kartu tipis, navigasi jelas, dan fokus pada data harian.
            </p>
          </div>
          <Link to="/admin/anggota" className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand-blue px-5 text-sm font-semibold text-white shadow-card hover:bg-blue-600">
            <Users className="h-4 w-4" />
            Kelola Anggota
          </Link>
        </div>
      </section>
      <div className="grid gap-4 md:grid-cols-4">
        {metrics.map(([label, value, Icon]) => (
          <article key={label} className="kt-card-hover p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">{label}</p>
              <span className="kt-icon-box">
                <Icon className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold">{value}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="kt-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Aktivitas konten</h2>
              <p className="mt-1 text-sm text-muted">{apiStatus}</p>
            </div>
            <Link to="/admin/cms" className="inline-flex items-center gap-2 rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">
              <Edit3 className="h-4 w-4" />
              Edit Konten
            </Link>
          </div>
          <div className="mt-5 overflow-hidden rounded-md border border-line">
            {pageSections.map((item) => (
              <div key={item.id} className="grid gap-2 border-b border-line p-4 last:border-b-0 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <p className="font-bold">{item.page} - {item.section}</p>
                  <p className="mt-1 text-sm text-muted">{item.title}</p>
                </div>
                <span className="kt-badge w-fit bg-blue-50 text-brand-blue">{item.status}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="kt-card p-6">
          <h2 className="text-xl font-bold">Cara input produk</h2>
          <div className="mt-5 space-y-4">
            {[
              'Buka menu Produk dan tekan Tambah Produk.',
              'Isi nama, kategori, harga, stok, satuan, gambar, status tayang, dan deskripsi.',
              'Simpan. Data tersimpan ke MySQL lewat API lokal dan langsung tampil di website publik.',
            ].map((item, index) => (
              <div key={item} className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-sm font-bold text-brand-blue">
                  {index + 1}
                </div>
                <p className="pt-1 text-sm leading-6 text-muted">{item}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

function AdminCmsPage({ pageSections, setPageSections, apiStatus }) {
  const [selectedId, setSelectedId] = useState(pageSections[0]?.id)
  const [message, setMessage] = useState('')
  const [mode, setMode] = useState('edit')
  const selected = pageSections.find((item) => item.id === selectedId) ?? pageSections[0]
  const draftSection = {
    page: '',
    section: '',
    title: '',
    summary: '',
    image_url: '',
    status: 'Draft',
  }
  const activeSection = mode === 'create' ? draftSection : selected

  async function saveSection(event) {
    event.preventDefault()

    if (!activeSection) {
      return
    }

    const formData = new FormData(event.currentTarget)
    const payload = {
      page: formData.get('page')?.toString() ?? '',
      section: formData.get('section')?.toString() ?? '',
      title: formData.get('title')?.toString() ?? '',
      summary: formData.get('summary')?.toString() ?? '',
      image_url: formData.get('image_url')?.toString() ?? '',
      status: formData.get('status')?.toString() ?? 'Draft',
    }

    setMessage('Menyimpan konten...')
    try {
      const result = await apiRequest(mode === 'create' ? '/page-sections' : `/page-sections/${selected.id}`, {
        method: mode === 'create' ? 'POST' : 'PUT',
        body: JSON.stringify(payload),
      })

      if (mode === 'create') {
        const created = { ...payload, id: result.id, updated_at: new Date().toISOString() }
        setPageSections((current) => [...current, created])
        setSelectedId(result.id)
        setMode('edit')
        setMessage('Konten baru berhasil ditambahkan ke MySQL.')
        return
      }

      setPageSections((current) => current.map((item) => (item.id === selected.id ? { ...item, ...payload, updated_at: new Date().toISOString() } : item)))
      setMessage('Konten berhasil disimpan ke MySQL.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function deleteSection() {
    if (!selected) {
      return
    }

    setMessage('Menghapus konten...')
    try {
      await apiRequest(`/page-sections/${selected.id}`, { method: 'DELETE' })
      setPageSections((current) => current.filter((item) => item.id !== selected.id))
      setSelectedId(pageSections.find((item) => item.id !== selected.id)?.id)
      setMessage('Konten berhasil dihapus dari MySQL.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function handleCmsUpload(event) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    setMessage('Mengupload gambar konten...')
    try {
      const result = await uploadImage(file)
      event.target.form.elements.image_url.value = result.path
      setMessage(`Gambar konten berhasil diupload: ${result.path}`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
      <section className="rounded-md border border-line bg-white p-5 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Daftar konten</h2>
          <button
            type="button"
            onClick={() => {
              setMode('create')
              setMessage('')
            }}
            className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            Section
          </button>
        </div>
        <div className="mt-4 -mx-5">
          <SortableDataGrid
            rows={pageSections}
            empty="Belum ada konten."
            minWidth="720px"
            columns={[
              { key: 'page', label: 'Halaman', render: (item) => <span className="font-bold text-blue-950">{item.page}</span> },
              { key: 'section', label: 'Section' },
              { key: 'status', label: 'Status', render: (item) => <span className={`rounded-md px-3 py-1 text-xs font-bold ${item.status === 'Tayang' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{item.status}</span> },
              { key: 'updated_at', label: 'Update', sortValue: (item) => item.updated_at ?? item.updated, render: (item) => formatDateTime(item.updated_at ?? item.updated) },
              {
                key: 'actions',
                label: 'Aksi',
                sortable: false,
                align: 'right',
                render: (item) => (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id)
                      setMode('edit')
                      setMessage('')
                    }}
                    className={`rounded-md px-3 py-2 text-xs font-semibold ${selectedId === item.id ? 'bg-brand-blue text-white' : 'border border-line bg-white text-blue-950 hover:bg-slate-50'}`}
                  >
                    Edit
                  </button>
                ),
              },
            ]}
          />
        </div>
      </section>

      <form key={`${mode}-${activeSection?.id ?? 'new'}`} className="rounded-md border border-line bg-white p-6 shadow-sm" onSubmit={saveSection}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Editor konten</p>
            <h2 className="mt-1 text-2xl font-bold">{mode === 'create' ? 'Tambah section baru' : `${selected.page} - ${selected.section}`}</h2>
            <p className="mt-1 text-sm text-muted">{apiStatus}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {mode === 'edit' && (
              <button
                type="button"
                onClick={deleteSection}
                className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-2 text-sm font-semibold text-red-600"
              >
                <Trash2 className="h-4 w-4" />
                Hapus
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white"
            >
              <Save className="h-4 w-4" />
              {mode === 'create' ? 'Tambah Konten' : 'Simpan Draft'}
            </button>
          </div>
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
        <div className="mt-6 grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Halaman</span>
              <input name="page" className="rounded-md border border-line px-4 py-3" defaultValue={activeSection?.page ?? ''} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Nama section</span>
              <input name="section" className="rounded-md border border-line px-4 py-3" defaultValue={activeSection?.section ?? ''} />
            </label>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Judul section</span>
            <input name="title" className="rounded-md border border-line px-4 py-3" defaultValue={activeSection?.title ?? ''} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Ringkasan</span>
            <textarea
              name="summary"
              className="min-h-32 rounded-md border border-line px-4 py-3"
              defaultValue={activeSection?.summary ?? ''}
            />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Status</span>
              <select name="status" className="rounded-md border border-line px-4 py-3" defaultValue={activeSection?.status ?? 'Draft'}>
                <option>Tayang</option>
                <option>Draft</option>
                <option>Review</option>
              </select>
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Path gambar</span>
              <div className="flex items-center gap-2 rounded-md border border-line px-4 py-3">
                <ImagePlus className="h-5 w-5 text-brand-blue" />
                <input
                  name="image_url"
                  className="w-full outline-none"
                  defaultValue={activeSection?.image_url ?? ''}
                  placeholder="/images/hero-koperasi.jpg"
                />
              </div>
            </label>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Upload gambar konten</span>
            <input
              aria-label="Upload gambar konten"
              type="file"
              accept="image/*"
              onChange={handleCmsUpload}
              className="rounded-md border border-dashed border-line bg-slate-50 px-4 py-3 text-sm"
            />
          </label>
        </div>
      </form>
    </div>
  )
}

const emptyMemberForm = {
  member_no: '',
  employee_no: '',
  name: '',
  department: '',
  branch: 'Kantor Pusat',
  position: '',
  join_date: '',
  membership_date: '',
  phone: '',
  email: '',
  address: '',
  employee_status: 'aktif',
  member_status: 'aktif',
  notes: '',
}

function AdminMembersPage({ members, setMembers, departments, setDepartments, branches, setBranches, savingSummary = {}, loans = [], loanSchedules = [], loanPayments = [], apiStatus }) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('semua')
  const [departmentFilter, setDepartmentFilter] = useState('semua')
  const [editingId, setEditingId] = useState(null)
  const [selectedMember, setSelectedMember] = useState(null)
  const [detailTab, setDetailTab] = useState('ringkas')
  const [message, setMessage] = useState('')
  const [lookupMessage, setLookupMessage] = useState('')
  const [newDepartment, setNewDepartment] = useState('')
  const [newBranch, setNewBranch] = useState('')
  const [form, setForm] = useState({ ...emptyMemberForm, member_no: 'CKB-0003' })

  const filteredMembers = members.filter((item) => {
    const haystack = `${item.member_no} ${item.employee_no} ${item.name} ${item.department} ${item.branch}`.toLowerCase()
    const matchQuery = haystack.includes(query.toLowerCase())
    const matchStatus = statusFilter === 'semua' || item.member_status === statusFilter
    const matchDepartment = departmentFilter === 'semua' || item.department === departmentFilter
    return matchQuery && matchStatus && matchDepartment
  })
  const activeCount = members.filter((item) => item.member_status === 'aktif').length
  const inactiveCount = members.length - activeCount

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function startEdit(member) {
    setEditingId(member.id)
    setMessage('')
    setForm({
      ...emptyMemberForm,
      ...member,
      join_date: member.join_date ?? '',
      membership_date: member.membership_date ?? '',
      address: member.address ?? '',
      notes: member.notes ?? '',
    })
  }

  function resetForm() {
    setEditingId(null)
    setMessage('')
    setForm({ ...emptyMemberForm })
  }

  async function saveMember(event) {
    event.preventDefault()
    setMessage(editingId ? 'Memperbarui anggota...' : 'Menyimpan anggota...')

    try {
      const result = await apiRequest(editingId ? `/members/${editingId}` : '/members', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(form),
      })

      if (editingId) {
        setMembers((current) => current.map((item) => (item.id === editingId ? { ...item, ...form } : item)))
        setMessage('Anggota berhasil diperbarui.')
        return
      }

      setMembers((current) => [{ id: result.id, ...form }, ...current])
      setMessage('Anggota berhasil ditambahkan.')
      setEditingId(result.id)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function deactivateMember(id) {
    setMessage('Menonaktifkan anggota...')

    try {
      await apiRequest(`/members/${id}`, { method: 'DELETE' })
      setMembers((current) => current.map((item) => (item.id === id ? { ...item, member_status: 'nonaktif' } : item)))
      setMessage('Anggota berhasil dinonaktifkan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  function openMemberDetail(member) {
    setSelectedMember(member)
    setDetailTab('ringkas')
  }

  async function addLookup(type) {
    const value = type === 'department' ? newDepartment.trim() : newBranch.trim()
    if (!value) {
      setLookupMessage('Nama master wajib diisi.')
      return
    }

    setLookupMessage('Menyimpan master...')

    try {
      await apiRequest(type === 'department' ? '/departments' : '/branches', {
        method: 'POST',
        body: JSON.stringify({ name: value }),
      })

      if (type === 'department') {
        setDepartments((current) => [...new Set([...current, value])].sort())
        setNewDepartment('')
        setLookupMessage('Departemen berhasil ditambahkan.')
        return
      }

      setBranches((current) => [...new Set([...current, value])].sort())
      setNewBranch('')
      setLookupMessage('Cabang berhasil ditambahkan.')
    } catch (error) {
      setLookupMessage(error.message)
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
      <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Master anggota</p>
            <h2 className="mt-1 text-2xl font-bold">{editingId ? 'Edit anggota' : 'Tambah anggota'}</h2>
            <p className="mt-1 text-sm text-muted">{apiStatus}</p>
          </div>
          {editingId && (
            <button type="button" onClick={resetForm} className="rounded-md border border-line px-3 py-2 text-sm font-semibold">
              Input baru
            </button>
          )}
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
        <form className="mt-6 grid gap-4" onSubmit={saveMember}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Nomor anggota</span>
              <input className="rounded-md border border-line px-4 py-3" value={form.member_no} onChange={(event) => updateForm('member_no', event.target.value)} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Nomor karyawan</span>
              <input className="rounded-md border border-line px-4 py-3" value={form.employee_no} onChange={(event) => updateForm('employee_no', event.target.value)} />
            </label>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Nama anggota</span>
            <input className="rounded-md border border-line px-4 py-3" value={form.name} onChange={(event) => updateForm('name', event.target.value)} />
          </label>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Departemen</span>
              <select className="rounded-md border border-line px-4 py-3" value={form.department} onChange={(event) => updateForm('department', event.target.value)}>
                <option value="">Pilih departemen</option>
                {departments.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Cabang</span>
              <select className="rounded-md border border-line px-4 py-3" value={form.branch} onChange={(event) => updateForm('branch', event.target.value)}>
                <option value="">Pilih cabang</option>
                {branches.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Jabatan</span>
              <input className="rounded-md border border-line px-4 py-3" value={form.position} onChange={(event) => updateForm('position', event.target.value)} />
            </label>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Tanggal masuk kerja</span>
              <input className="rounded-md border border-line px-4 py-3" type="date" value={form.join_date} onChange={(event) => updateForm('join_date', event.target.value)} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Tanggal jadi anggota</span>
              <input className="rounded-md border border-line px-4 py-3" type="date" value={form.membership_date} onChange={(event) => updateForm('membership_date', event.target.value)} />
            </label>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Telepon</span>
              <input className="rounded-md border border-line px-4 py-3" value={form.phone} onChange={(event) => updateForm('phone', event.target.value)} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Email</span>
              <input className="rounded-md border border-line px-4 py-3" value={form.email} onChange={(event) => updateForm('email', event.target.value)} />
            </label>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Alamat</span>
            <textarea className="min-h-24 rounded-md border border-line px-4 py-3" value={form.address} onChange={(event) => updateForm('address', event.target.value)} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Catatan</span>
            <textarea className="min-h-20 rounded-md border border-line px-4 py-3" value={form.notes} onChange={(event) => updateForm('notes', event.target.value)} />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Status karyawan</span>
              <select className="rounded-md border border-line px-4 py-3" value={form.employee_status} onChange={(event) => updateForm('employee_status', event.target.value)}>
                {['aktif', 'resign', 'pensiun', 'meninggal', 'mutasi', 'nonaktif'].map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Status anggota</span>
              <select className="rounded-md border border-line px-4 py-3" value={form.member_status} onChange={(event) => updateForm('member_status', event.target.value)}>
                {['belum_aktif', 'aktif', 'nonaktif', 'keluar', 'diblokir'].map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
          </div>
          <button className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-blue px-5 py-3 font-semibold text-white" type="submit">
            <Save className="h-5 w-5" />
            {editingId ? 'Update Anggota' : 'Tambah Anggota'}
          </button>
        </form>
      </section>
      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Master pendukung</p>
        <h2 className="mt-1 text-xl font-bold">Departemen dan cabang</h2>
        {lookupMessage && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{lookupMessage}</p>}
        <div className="mt-5 grid gap-4">
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <input className="rounded-md border border-line px-4 py-3" placeholder="Nama departemen baru" value={newDepartment} onChange={(event) => setNewDepartment(event.target.value)} />
            <button type="button" onClick={() => addLookup('department')} className="inline-flex items-center justify-center gap-2 rounded-md border border-line px-4 py-3 text-sm font-semibold">
              <Plus className="h-4 w-4" />
              Departemen
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <input className="rounded-md border border-line px-4 py-3" placeholder="Nama cabang baru" value={newBranch} onChange={(event) => setNewBranch(event.target.value)} />
            <button type="button" onClick={() => addLookup('branch')} className="inline-flex items-center justify-center gap-2 rounded-md border border-line px-4 py-3 text-sm font-semibold">
              <Plus className="h-4 w-4" />
              Cabang
            </button>
          </div>
        </div>
      </section>
      </div>

      <section className="kt-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Daftar anggota</p>
            <h2 className="mt-1 text-2xl font-bold">{filteredMembers.length} dari {members.length} anggota</h2>
            <p className="mt-1 text-sm text-muted">Aktif {activeCount}, nonaktif/keluar {inactiveCount}</p>
          </div>
          <Link to="/admin/anggota/import" className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-blue px-4 text-sm font-semibold text-white">
            <ClipboardList className="h-4 w-4" />
            Import
          </Link>
        </div>
        <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_180px_180px]">
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              aria-label="Cari anggota"
              className="w-full rounded-md border border-line py-2 pl-9 pr-3 text-sm"
              placeholder="Cari anggota"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <select aria-label="Filter status anggota" className="rounded-md border border-line px-3 py-2 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="semua">Semua status</option>
            {['belum_aktif', 'aktif', 'nonaktif', 'keluar', 'diblokir'].map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
          <select aria-label="Filter departemen" className="rounded-md border border-line px-3 py-2 text-sm" value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)}>
            <option value="semua">Semua departemen</option>
            {departments.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="mt-5 -mx-6">
          <SortableDataGrid
            rows={filteredMembers}
            empty="Belum ada anggota sesuai filter."
            minWidth="1040px"
            columns={[
              { key: 'member_no', label: 'No Anggota', render: (item) => <span className="font-mono font-semibold text-blue-950">{item.member_no}</span> },
              { key: 'name', label: 'Nama', render: (item) => <><p className="font-bold text-blue-950">{item.name}</p><p className="mt-1 text-xs text-slate-500">{item.employee_no || '-'}</p></> },
              { key: 'department', label: 'Departemen' },
              { key: 'branch', label: 'Cabang' },
              { key: 'phone', label: 'Kontak', render: (item) => <><p>{item.phone || '-'}</p><p className="mt-1 text-xs text-slate-500">{item.email || '-'}</p></> },
              { key: 'member_status', label: 'Status', render: (item) => <span className={`rounded-md px-3 py-1 text-xs font-bold ${item.member_status === 'aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{item.member_status}</span> },
              {
                key: 'actions',
                label: 'Aksi',
                sortable: false,
                align: 'right',
                render: (item) => (
                  <div className="flex justify-end gap-2">
                    <button className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-white text-brand-blue hover:bg-blue-50" type="button" aria-label="Detail anggota" onClick={() => openMemberDetail(item)}>
                      <Eye className="h-4 w-4" />
                    </button>
                    <button className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-white hover:bg-slate-50" type="button" aria-label="Edit anggota" onClick={() => startEdit(item)}>
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50" type="button" aria-label="Nonaktifkan anggota" onClick={() => deactivateMember(item.id)}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </section>
      {selectedMember && (
        <MemberDetailModal
          member={selectedMember}
          activeTab={detailTab}
          setActiveTab={setDetailTab}
          onClose={() => setSelectedMember(null)}
          savingSummary={savingSummary}
          loans={loans}
          loanSchedules={loanSchedules}
          loanPayments={loanPayments}
        />
      )}
    </div>
  )
}

function MemberDetailModal({ member, activeTab, setActiveTab, onClose, savingSummary = {}, loans = [], loanSchedules = [], loanPayments = [] }) {
  const matchMember = (item) => {
    const memberId = String(member.id ?? '')
    const memberNo = String(member.member_no ?? '').toLowerCase()
    const memberName = String(member.name ?? '').toLowerCase()
    return (
      String(item.member_id ?? '') === memberId ||
      String(item.member_no ?? '').toLowerCase() === memberNo ||
      String(item.member_name ?? '').toLowerCase() === memberName
    )
  }
  const memberLoans = loans.filter(matchMember)
  const loanNos = new Set(memberLoans.map((loan) => String(loan.loan_no ?? '')))
  const memberSchedules = loanSchedules.filter((item) => matchMember(item) || loanNos.has(String(item.loan_no ?? '')))
  const memberPayments = loanPayments.filter((item) => matchMember(item) || loanNos.has(String(item.loan_no ?? '')))
  const memberBalances = (savingSummary.balances ?? []).filter(matchMember)
  const memberSavings = (savingSummary.transactions ?? []).filter(matchMember)
  const totalSaving = memberBalances.reduce((sum, item) => sum + Number(item.balance || 0), 0)
  const totalPrincipal = memberLoans.reduce((sum, item) => sum + Number(item.principal_amount || 0), 0)
  const remainingLoan = memberLoans.reduce((sum, item) => sum + Number(item.remaining_amount || 0), 0)
  const totalPaid = memberPayments.reduce((sum, item) => sum + (Number(item.is_reversed) ? 0 : Number(item.amount || 0)), 0)
  const tabs = [
    ['ringkas', 'Ringkas'],
    ['pinjaman', 'Pinjaman'],
    ['angsuran', 'Angsuran'],
    ['simpanan', 'Simpanan'],
  ]

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-blue-950/55 p-4 backdrop-blur-sm">
      <section className="motion-rise max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-md bg-white shadow-[0_30px_90px_rgba(15,46,97,0.32)]">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line bg-gradient-to-r from-blue-950 to-blue-800 p-5 text-white">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">Detail anggota</p>
            <h2 className="mt-1 text-2xl font-bold">{member.name}</h2>
            <p className="mt-1 text-sm text-blue-100">{member.member_no || '-'} | {member.department || '-'} | {member.branch || '-'}</p>
          </div>
          <button type="button" onClick={onClose} className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20" aria-label="Tutup detail anggota">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="border-b border-line bg-slate-50 px-5 py-3">
          <div className="flex flex-wrap gap-2">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`rounded-md px-4 py-2 text-sm font-semibold ${activeTab === key ? 'bg-brand-blue text-white shadow-card' : 'bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-800'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="max-h-[64vh] overflow-auto p-5">
          {activeTab === 'ringkas' && (
            <div className="grid gap-4 md:grid-cols-4">
              {[
                ['Total simpanan', formatCurrency(totalSaving)],
                ['Pokok pinjaman', formatCurrency(totalPrincipal)],
                ['Sisa pinjaman', formatCurrency(remainingLoan)],
                ['Angsuran masuk', formatCurrency(totalPaid)],
              ].map(([label, value]) => (
                <article key={label} className="kt-card-hover p-5">
                  <p className="text-sm text-muted">{label}</p>
                  <p className="mt-2 text-xl font-bold">{value}</p>
                </article>
              ))}
            </div>
          )}
          {activeTab === 'pinjaman' && (
            <DetailRows
              rows={memberLoans}
              empty="Belum ada pinjaman untuk anggota ini."
              render={(loan) => `${loan.loan_no} | ${loan.loan_type_name || '-'} | ${loan.status} | sisa ${formatCurrency(loan.remaining_amount || 0)}`}
            />
          )}
          {activeTab === 'angsuran' && (
            <DetailRows
              rows={memberSchedules}
              empty="Belum ada jadwal angsuran untuk anggota ini."
              render={(item) => `${item.loan_no} | #${item.installment_no} | jatuh tempo ${formatDate(item.due_date)} | ${item.status} | ${formatCurrency(item.remaining_amount ?? item.installment_amount ?? 0)}`}
            />
          )}
          {activeTab === 'simpanan' && (
            <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
              <DetailRows
                rows={memberBalances}
                empty="Belum ada saldo simpanan."
                render={(item) => `${item.saving_type} | saldo ${formatCurrency(item.balance || 0)}`}
              />
              <DetailRows
                rows={memberSavings}
                empty="Belum ada mutasi simpanan."
                render={(item) => `${item.transaction_date} | ${item.saving_type} | ${item.transaction_type} | ${formatCurrency(item.amount || 0)}`}
              />
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

function DetailRows({ rows, empty, render }) {
  return (
    <div className="overflow-hidden rounded-md border border-line bg-white">
      {rows.map((item, index) => (
        <div key={item.id ?? `${render(item)}-${index}`} className="border-b border-line p-4 text-sm last:border-b-0">
          {render(item)}
        </div>
      ))}
      {rows.length === 0 && <p className="p-4 text-sm text-muted">{empty}</p>}
    </div>
  )
}

function parseCsvLine(line) {
  const cells = []
  let current = ''
  let quoted = false

  for (const char of line) {
    if (char === '"') {
      quoted = !quoted
      continue
    }

    if (char === ',' && !quoted) {
      cells.push(current.trim())
      current = ''
      continue
    }

    current += char
  }

  cells.push(current.trim())
  return cells
}

function parseDelimitedObjects(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length === 0) {
    return []
  }

  const separator = lines[0].includes('\t') ? '\t' : ','
  const splitLine = (line) => (separator === '\t' ? line.split('\t').map((cell) => cell.trim()) : parseCsvLine(line))
  const headers = splitLine(lines[0]).map((header) => header.trim().toLowerCase())
  return lines.slice(1).map((line) => {
    const cells = splitLine(line)
    return Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? '']))
  })
}

async function parseImportFile(file) {
  const lowerName = file.name.toLowerCase()
  if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
    const { default: readXlsxFile } = await import('read-excel-file/browser')
    const [headers = [], ...rows] = await readXlsxFile(file)
    const normalizedHeaders = headers.map((header) => String(header ?? '').trim().toLowerCase())
    return rows
      .filter((row) => row.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== ''))
      .map((row) => Object.fromEntries(normalizedHeaders.map((header, index) => [header, formatImportCell(row[index])])))
  }

  return parseDelimitedObjects(await file.text())
}

async function attendanceWorkbookPayload(file) {
  const { readSheet } = await import('read-excel-file/browser')
  const supportedSheets = ['Sheet1', 'Sheet1 (2)']
  let sourceSheet = ''
  let rows = []
  for (const sheetName of supportedSheets) {
    try {
      const candidateRows = await readSheet(file, sheetName)
      if (candidateRows.length > 0) {
        sourceSheet = sheetName
        rows = candidateRows
        break
      }
    } catch {
      // Coba nama sheet baseline berikutnya.
    }
  }
  if (!sourceSheet) {
    throw new Error(`Sheet absensi tidak ditemukan. Gunakan salah satu: ${supportedSheets.join(', ')}.`)
  }
  const rawRows = rows
    .map((row, index) => ({
      worker_no: String(row[0] ?? '').trim(),
      attendance_date: formatImportCell(row[1]),
      in_label: String(row[2] ?? '').trim(),
      clock_in: formatImportTime(row[3]),
      out_label: String(row[4] ?? '').trim(),
      clock_out: formatImportTime(row[5]),
      source_sheet: sourceSheet,
      source_row: index + 1,
    }))
    .filter((row) => row.worker_no || row.attendance_date)
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  const fileChecksum = [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, '0')).join('')

  return { file_name: file.name, file_checksum: fileChecksum, source_sheet: sourceSheet, rows: rawRows }
}

function formatImportTime(value) {
  if (value instanceof Date) {
    return [value.getHours(), value.getMinutes(), value.getSeconds()].map((part) => String(part).padStart(2, '0')).join(':')
  }
  return value ?? ''
}

function formatImportCell(value) {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10)
  }
  return value ?? ''
}

function parseMemberCsv(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [member_no, employee_no, name, department, branch, position, phone, email] = parseCsvLine(line)
      return { member_no, employee_no, name, department, branch, position, phone, email, employee_status: 'aktif', member_status: 'aktif' }
    })
}

function AdminMemberImportPage({ setMembers, departments, branches }) {
  const [csvText, setCsvText] = useState('CKB-0101,EMP-0101,Siti Aminah,Finance,Kantor Pusat,Staff,08120000101,siti@ckb.local')
  const [message, setMessage] = useState('')
  const [batches, setBatches] = useState([])
  const previewRows = parseMemberCsv(csvText)

  useEffect(() => {
    let active = true

    async function loadBatches() {
      try {
        const payload = await apiRequest('/import-batches')
        if (active) {
          setBatches(payload.data)
        }
      } catch {
        if (active) {
          setBatches([])
        }
      }
    }

    loadBatches()

    return () => {
      active = false
    }
  }, [])

  async function useTemplate() {
    try {
      const payload = await apiRequest('/members/template')
      const rows = [payload.headers, ...payload.sample].map((row) => row.join(',')).join('\n')
      setCsvText(rows.split('\n').slice(1).join('\n'))
      setMessage('Template contoh berhasil dimuat.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  function downloadTemplate() {
    const header = 'member_no,employee_no,name,department,branch,position,phone,email'
    const sample = `CKB-0101,EMP-0101,Siti Aminah,${departments[0] ?? 'Finance'},${branches[0] ?? 'Kantor Pusat'},Staff,08120000101,siti@ckb.local`
    const blob = new Blob([`${header}\n${sample}\n`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'template-import-anggota-ckb2026.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function importMembers(event) {
    event.preventDefault()
    setMessage('Mengimport anggota...')

    try {
      const result = await apiRequest('/members/import', {
        method: 'POST',
        body: JSON.stringify({ rows: previewRows, notes: 'Import anggota dari UI admin' }),
      })
      const [membersPayload, batchesPayload] = await Promise.all([
        apiRequest('/members'),
        apiRequest('/import-batches'),
      ])
      setMembers(membersPayload.data)
      setBatches(batchesPayload.data)
      setMessage(`Import selesai. Berhasil ${result.success_rows}, gagal ${result.failed_rows}.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Import anggota</p>
        <h2 className="mt-1 text-2xl font-bold">Tempel data dari Excel</h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          Baseline sementara menerima format CSV per baris. Pada migrasi Laravel, bagian ini akan diganti upload Excel
          memakai Laravel Excel dengan batch log dan error log.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={useTemplate} className="inline-flex h-10 items-center gap-2 rounded-md border border-line px-4 text-sm font-semibold">
            <FileText className="h-4 w-4" />
            Muat Contoh
          </button>
          <button type="button" onClick={downloadTemplate} className="inline-flex h-10 items-center gap-2 rounded-md border border-line px-4 text-sm font-semibold">
            <ClipboardList className="h-4 w-4" />
            Download CSV
          </button>
        </div>
        <form className="mt-6 grid gap-4" onSubmit={importMembers}>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Format: nomor anggota, nomor karyawan, nama, departemen, cabang, jabatan, telepon, email</span>
            <textarea
              className="min-h-56 rounded-md border border-line px-4 py-3 font-mono text-sm"
              value={csvText}
              onChange={(event) => setCsvText(event.target.value)}
            />
          </label>
          {message && <p className="rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
          <button className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-blue px-5 py-3 font-semibold text-white" type="submit">
            <ClipboardList className="h-5 w-5" />
            Import Anggota
          </button>
        </form>
      </section>

      <section className="kt-card p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Preview</p>
            <h2 className="mt-1 text-2xl font-bold">{previewRows.length} baris</h2>
          </div>
          <Link to="/admin/anggota" className="rounded-md border border-line px-4 py-2 text-sm font-semibold">
            Master Anggota
          </Link>
        </div>
        <div className="mt-5 overflow-hidden rounded-md border border-line">
          {previewRows.map((item, index) => (
            <div key={`${item.member_no}-${index}`} className="border-b border-line p-4 last:border-b-0">
              <p className="font-bold">{item.name || 'Nama kosong'}</p>
              <p className="mt-1 text-sm text-muted">{item.member_no || 'Nomor anggota kosong'} - {item.employee_no || '-'}</p>
              <p className="mt-1 text-sm text-muted">{item.department || '-'} - {item.branch || '-'}</p>
            </div>
          ))}
        </div>
        <div className="mt-6">
          <h3 className="font-bold">Riwayat import terakhir</h3>
          <div className="mt-3 overflow-hidden rounded-md border border-line">
            {batches.length === 0 && <p className="p-4 text-sm text-muted">Belum ada batch import.</p>}
            {batches.map((batch) => (
              <div key={batch.id} className="grid gap-2 border-b border-line p-4 text-sm last:border-b-0 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <p className="font-semibold">Batch #{batch.id} - {batch.notes ?? 'Import anggota'}</p>
                  <p className="mt-1 text-muted">{batch.created_at}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="kt-badge bg-blue-50 text-brand-blue">Total {batch.total_rows}</span>
                  <span className="kt-badge bg-green-50 text-brand-green">Berhasil {batch.success_rows}</span>
                  <span className="kt-badge bg-red-50 text-red-600">Gagal {batch.failed_rows}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

const emptyOutsourceWorkerForm = {
  source_employee_id: '',
  worker_no: '',
  nik: '',
  name: '',
  service_type_id: '',
  position: '',
  division: '',
  npwp: '',
  bpjs_kes: '',
  bpjs_tk: '',
  tax_method: '',
  marital_status: '',
  children: 0,
  phone: '',
  address: '',
  join_date: '',
  end_contract: '',
  salary_base: '',
  status: 'aktif',
  notes: '',
}

function OutsourceDashboardPage({ dashboard, workers, assignments, serviceTypes }) {
  const summary = dashboard?.summary ?? {
    workers: workers.length,
    active_workers: workers.filter((item) => item.status === 'aktif').length,
    assignments: assignments.length,
    active_assignments: assignments.filter((item) => item.status === 'aktif').length,
  }
  const byService = dashboard?.by_service ?? serviceTypes.map((type) => ({
    name: type.name,
    total: workers.filter((worker) => Number(worker.service_type_id) === Number(type.id)).length,
  }))
  const metrics = [
    ['Total tenaga', summary.workers, Users],
    ['Tenaga aktif', summary.active_workers, ShieldCheck],
    ['Penempatan', summary.assignments, MapPin],
    ['Penempatan aktif', summary.active_assignments, ClipboardList],
  ]

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Fase 7</p>
        <h1 className="mt-2 text-3xl font-bold">Dashboard Outsource Driver dan OB</h1>
        <p className="mt-3 max-w-3xl leading-7 text-muted">
          Baseline awal Fase 7 sudah aktif untuk master tenaga, jenis layanan, penempatan, absensi, lembur,
          payroll, dan laporan setelah fondasi tenaga stabil.
        </p>
      </section>
      <div className="grid gap-4 md:grid-cols-4">
        {metrics.map(([label, value, Icon]) => (
          <article key={label} className="kt-card-hover p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">{label}</p>
              <span className="kt-icon-box">
                <Icon className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold">{value}</p>
          </article>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="kt-card p-6">
          <h2 className="text-xl font-bold">Komposisi layanan</h2>
          <div className="mt-5 space-y-3">
            {byService.map((item) => (
              <div key={item.name} className="flex items-center justify-between rounded-md border border-line p-4">
                <p className="font-semibold">{item.name}</p>
                <span className="kt-badge bg-blue-50 text-brand-blue">{item.total} tenaga</span>
              </div>
            ))}
          </div>
        </section>
        <section className="kt-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Penempatan terbaru</h2>
            <Link to="/admin/outsource/penempatan" className="rounded-md border border-line px-4 py-2 text-sm font-semibold">
              Kelola penempatan
            </Link>
          </div>
          <div className="mt-5 overflow-hidden rounded-md border border-line">
            {assignments.slice(0, 5).map((item) => (
              <div key={item.id} className="grid gap-2 border-b border-line p-4 last:border-b-0 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <p className="font-bold">{item.worker_name}</p>
                  <p className="mt-1 text-sm text-muted">{item.location} - {item.unit || '-'}</p>
                </div>
                <span className="kt-badge bg-green-50 text-brand-green">{item.status}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

function OutsourceWorkersPage({ workers, setWorkers, serviceTypes, setServiceTypes }) {
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [serviceFormOpen, setServiceFormOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [serviceMessage, setServiceMessage] = useState('')
  const [newService, setNewService] = useState({ name: '', code: '' })
  const [form, setForm] = useState({ ...emptyOutsourceWorkerForm, worker_no: 'OS-NEW-0001', service_type_id: serviceTypes[0]?.id ?? '' })
  const filteredWorkers = workers.filter((item) => `${item.worker_no} ${item.nik} ${item.name} ${item.service_type} ${item.position}`.toLowerCase().includes(query.toLowerCase()))

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function startEdit(worker) {
    setEditingId(worker.id)
    setMessage('')
    setForm({
      ...emptyOutsourceWorkerForm,
      ...worker,
      source_employee_id: worker.source_employee_id ?? '',
      service_type_id: worker.service_type_id,
      salary_base: String(Number(worker.salary_base || 0)),
      children: String(Number(worker.children || 0)),
      join_date: worker.join_date ?? '',
      end_contract: worker.end_contract ?? '',
      npwp: worker.npwp ?? '',
      bpjs_kes: worker.bpjs_kes ?? '',
      bpjs_tk: worker.bpjs_tk ?? '',
      tax_method: worker.tax_method ?? '',
      marital_status: worker.marital_status ?? '',
      address: worker.address ?? '',
      notes: worker.notes ?? '',
    })
    setFormOpen(true)
  }

  function resetForm() {
    setEditingId(null)
    setMessage('')
    setForm({ ...emptyOutsourceWorkerForm, service_type_id: serviceTypes[0]?.id ?? '' })
  }

  function startCreate() {
    resetForm()
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditingId(null)
  }

  async function saveWorker(event) {
    event.preventDefault()
    setMessage(editingId ? 'Memperbarui tenaga...' : 'Menyimpan tenaga...')
    const payload = {
      ...form,
      source_employee_id: form.source_employee_id === '' ? null : Number(form.source_employee_id),
      service_type_id: Number(form.service_type_id),
      salary_base: Number(form.salary_base) || 0,
      children: Number(form.children) || 0,
    }

    try {
      const result = await apiRequest(editingId ? `/outsource/workers/${editingId}` : '/outsource/workers', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })
      const serviceType = serviceTypes.find((item) => Number(item.id) === Number(payload.service_type_id))
      const nextWorker = { ...payload, id: editingId ?? result.id, service_type: serviceType?.name ?? '' }

      if (editingId) {
        setWorkers((current) => current.map((item) => (item.id === editingId ? { ...item, ...nextWorker } : item)))
        setMessage('Tenaga outsource berhasil diperbarui.')
        closeForm()
        return
      }

      setWorkers((current) => [nextWorker, ...current])
      setMessage('Tenaga outsource berhasil ditambahkan.')
      closeForm()
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function deactivateWorker(id) {
    setMessage('Menonaktifkan tenaga...')
    try {
      await apiRequest(`/outsource/workers/${id}`, { method: 'DELETE' })
      setWorkers((current) => current.map((item) => (item.id === id ? { ...item, status: 'nonaktif' } : item)))
      setMessage('Tenaga outsource berhasil dinonaktifkan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function addServiceType() {
    if (!newService.name.trim() || !newService.code.trim()) {
      setServiceMessage('Nama dan kode layanan wajib diisi.')
      return
    }

    setServiceMessage('Menyimpan jenis layanan...')
    try {
      const result = await apiRequest('/outsource/service-types', {
        method: 'POST',
        body: JSON.stringify(newService),
      })
      setServiceTypes((current) => [...current, { id: result.id, name: newService.name, code: newService.code.toUpperCase(), status: 'ACTIVE' }])
      setNewService({ name: '', code: '' })
      setServiceMessage('Jenis layanan berhasil ditambahkan.')
    } catch (error) {
      setServiceMessage(error.message)
    }
  }

  const fieldClass = 'rounded-md border border-line px-3 py-2 text-sm'

  return (
    <div className="space-y-4">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Master tenaga outsource</p>
            <h2 className="mt-1 text-2xl font-bold">{filteredWorkers.length} dari {workers.length} tenaga</h2>
            <p className="mt-1 text-sm text-muted">Data utama ditampilkan sebagai grid. Tambah dan edit dilakukan melalui popup.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setServiceFormOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-white px-4 text-sm font-semibold text-blue-950">
              <Settings className="h-4 w-4" /> Jenis layanan
            </button>
            <button type="button" onClick={startCreate} className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-blue px-4 text-sm font-semibold text-white">
              <Plus className="h-4 w-4" /> Tambah tenaga
            </button>
          </div>
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
        <div className="mt-4 flex justify-end">
          <label className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input aria-label="Cari tenaga outsource" className="h-10 w-full rounded-md border border-line pl-9 pr-3 text-sm" placeholder="Cari nomor, nama, atau jabatan" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
        </div>
        <div className="mt-4 -mx-6">
          <SortableDataGrid
            rows={filteredWorkers}
            minWidth="980px"
            empty="Belum ada tenaga sesuai pencarian."
            columns={[
              { key: 'worker_no', label: 'No. Tenaga', render: (item) => <span className="font-mono font-semibold text-blue-950">{item.worker_no}</span> },
              { key: 'name', label: 'Nama', render: (item) => <><p className="font-bold text-blue-950">{item.name}</p><p className="text-xs text-muted">NIK {item.nik || '-'}</p></> },
              { key: 'service_type', label: 'Layanan' },
              { key: 'position', label: 'Jabatan / Divisi', render: (item) => <><p>{item.position || '-'}</p><p className="text-xs text-muted">{item.division || '-'}</p></> },
              { key: 'salary_base', label: 'Gaji Dasar', align: 'right', render: (item) => formatCurrency(item.salary_base || 0) },
              { key: 'status', label: 'Status', render: (item) => <span className={`kt-badge ${item.status === 'aktif' ? 'bg-green-50 text-brand-green' : 'bg-slate-100 text-slate-600'}`}>{item.status}</span> },
              { key: 'actions', label: 'Aksi', sortable: false, align: 'right', render: (item) => <div className="flex justify-end gap-2"><button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-white" type="button" aria-label="Edit tenaga" onClick={() => startEdit(item)}><Edit3 className="h-4 w-4" /></button><button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-red-200 bg-white text-red-600" type="button" aria-label="Nonaktifkan tenaga" onClick={() => deactivateWorker(item.id)}><Trash2 className="h-4 w-4" /></button></div> },
            ]}
          />
        </div>
      </section>

      {formOpen && (
        <CenteredModal title={editingId ? 'Edit tenaga outsource' : 'Tambah tenaga outsource'} subtitle="Lengkapi identitas, penempatan, payroll, dan status tenaga." onClose={closeForm} maxWidth="max-w-5xl">
          <form className="grid gap-4 p-5" onSubmit={saveWorker}>
            <div className="grid gap-3 md:grid-cols-3">
              <label className="grid gap-1"><span className="text-sm font-semibold">ID employees lama</span><input className={fieldClass} inputMode="numeric" value={form.source_employee_id} onChange={(event) => updateForm('source_employee_id', event.target.value)} /></label>
              <label className="grid gap-1"><span className="text-sm font-semibold">Nomor tenaga</span><input required className={fieldClass} value={form.worker_no} onChange={(event) => updateForm('worker_no', event.target.value)} /></label>
              <label className="grid gap-1"><span className="text-sm font-semibold">NIK</span><input className={fieldClass} value={form.nik} onChange={(event) => updateForm('nik', event.target.value)} /></label>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <label className="grid gap-1 md:col-span-2"><span className="text-sm font-semibold">Nama tenaga</span><input required className={fieldClass} value={form.name} onChange={(event) => updateForm('name', event.target.value)} /></label>
              <label className="grid gap-1"><span className="text-sm font-semibold">Telepon</span><input className={fieldClass} value={form.phone} onChange={(event) => updateForm('phone', event.target.value)} /></label>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <label className="grid gap-1"><span className="text-sm font-semibold">Jenis layanan</span><select required className={fieldClass} value={form.service_type_id} onChange={(event) => updateForm('service_type_id', event.target.value)}><option value="">Pilih layanan</option>{serviceTypes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
              <label className="grid gap-1"><span className="text-sm font-semibold">Jabatan</span><input className={fieldClass} value={form.position} onChange={(event) => updateForm('position', event.target.value)} /></label>
              <label className="grid gap-1"><span className="text-sm font-semibold">Divisi</span><input className={fieldClass} value={form.division} onChange={(event) => updateForm('division', event.target.value)} /></label>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <label className="grid gap-1"><span className="text-sm font-semibold">NPWP</span><input className={fieldClass} value={form.npwp} onChange={(event) => updateForm('npwp', event.target.value)} /></label>
              <label className="grid gap-1"><span className="text-sm font-semibold">BPJS Kesehatan</span><input className={fieldClass} value={form.bpjs_kes} onChange={(event) => updateForm('bpjs_kes', event.target.value)} /></label>
              <label className="grid gap-1"><span className="text-sm font-semibold">BPJS TK</span><input className={fieldClass} value={form.bpjs_tk} onChange={(event) => updateForm('bpjs_tk', event.target.value)} /></label>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <label className="grid gap-1"><span className="text-sm font-semibold">Metode pajak</span><select className={fieldClass} value={form.tax_method} onChange={(event) => updateForm('tax_method', event.target.value)}>{['', 'Gross', 'Gross-up', 'Nett'].map((status) => <option key={status} value={status}>{status || 'Kosong'}</option>)}</select></label>
              <label className="grid gap-1"><span className="text-sm font-semibold">Status kawin</span><select className={fieldClass} value={form.marital_status} onChange={(event) => updateForm('marital_status', event.target.value)}>{['', 'TK', 'K', 'K1', 'K2', 'K3'].map((status) => <option key={status} value={status}>{status || 'Kosong'}</option>)}</select></label>
              <label className="grid gap-1"><span className="text-sm font-semibold">Anak</span><input className={fieldClass} inputMode="numeric" value={form.children} onChange={(event) => updateForm('children', event.target.value)} /></label>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <label className="grid gap-1"><span className="text-sm font-semibold">Tanggal masuk</span><input type="date" className={fieldClass} value={form.join_date} onChange={(event) => updateForm('join_date', event.target.value)} /></label>
              <label className="grid gap-1"><span className="text-sm font-semibold">Akhir kontrak</span><input type="date" className={fieldClass} value={form.end_contract} onChange={(event) => updateForm('end_contract', event.target.value)} /></label>
              <label className="grid gap-1"><span className="text-sm font-semibold">Status</span><select className={fieldClass} value={form.status} onChange={(event) => updateForm('status', event.target.value)}>{['aktif', 'nonaktif', 'resign', 'habis_kontrak'].map((status) => <option key={status}>{status}</option>)}</select></label>
            </div>
            <label className="grid gap-1"><span className="text-sm font-semibold">Gaji dasar</span><input className={fieldClass} inputMode="numeric" value={form.salary_base} onChange={(event) => updateForm('salary_base', event.target.value)} /></label>
            {message && <p className="rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <button type="button" onClick={closeForm} className="inline-flex h-10 items-center rounded-md border border-line px-4 text-sm font-semibold">Batal</button>
              <button className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-blue px-5 text-sm font-semibold text-white" type="submit"><Save className="h-4 w-4" />{editingId ? 'Update Tenaga' : 'Tambah Tenaga'}</button>
            </div>
          </form>
        </CenteredModal>
      )}

      {serviceFormOpen && (
        <CenteredModal title="Jenis layanan outsource" subtitle="Tambah layanan yang dapat dipilih pada master tenaga." onClose={() => setServiceFormOpen(false)} maxWidth="max-w-lg">
          <div className="grid gap-4 p-5">
            {serviceMessage && <p className="rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{serviceMessage}</p>}
            <label className="grid gap-1"><span className="text-sm font-semibold">Nama layanan</span><input className={fieldClass} placeholder="Contoh: Driver" value={newService.name} onChange={(event) => setNewService((current) => ({ ...current, name: event.target.value }))} /></label>
            <label className="grid gap-1"><span className="text-sm font-semibold">Kode</span><input className={fieldClass} placeholder="Contoh: DRIVER" value={newService.code} onChange={(event) => setNewService((current) => ({ ...current, code: event.target.value }))} /></label>
            <div className="flex flex-wrap gap-2">{serviceTypes.map((item) => <span key={item.id} className="kt-badge bg-slate-100 text-slate-700">{item.name} ({item.code})</span>)}</div>
            <div className="flex justify-end gap-2 border-t border-line pt-4"><button type="button" onClick={() => setServiceFormOpen(false)} className="inline-flex h-10 items-center rounded-md border border-line px-4 text-sm font-semibold">Tutup</button><button type="button" onClick={addServiceType} className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-blue px-4 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Tambah layanan</button></div>
          </div>
        </CenteredModal>
      )}
    </div>
  )
}

const emptyAssignmentForm = {
  worker_id: '',
  location: 'Kantor Pusat',
  unit: '',
  supervisor: '',
  start_date: '',
  end_date: '',
  status: 'aktif',
  notes: '',
}

function OutsourceAssignmentsPage({ assignments, setAssignments, workers }) {
  const [editingId, setEditingId] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [form, setForm] = useState({ ...emptyAssignmentForm, worker_id: workers[0]?.id ?? '' })

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function startEdit(assignment) {
    setEditingId(assignment.id)
    setMessage('')
    setForm({
      ...emptyAssignmentForm,
      ...assignment,
      start_date: assignment.start_date ?? '',
      end_date: assignment.end_date ?? '',
      notes: assignment.notes ?? '',
    })
    setFormOpen(true)
  }

  function resetForm() {
    setEditingId(null)
    setMessage('')
    setForm({ ...emptyAssignmentForm, worker_id: workers[0]?.id ?? '' })
  }

  function startCreate() {
    resetForm()
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditingId(null)
  }

  async function saveAssignment(event) {
    event.preventDefault()
    setMessage(editingId ? 'Memperbarui penempatan...' : 'Menyimpan penempatan...')
    const payload = { ...form, worker_id: Number(form.worker_id) }

    try {
      const result = await apiRequest(editingId ? `/outsource/assignments/${editingId}` : '/outsource/assignments', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })
      const worker = workers.find((item) => Number(item.id) === Number(payload.worker_id))
      const nextAssignment = {
        ...payload,
        id: editingId ?? result.id,
        worker_name: worker?.name ?? '',
        worker_no: worker?.worker_no ?? '',
        service_type: worker?.service_type ?? '',
      }

      if (editingId) {
        setAssignments((current) => current.map((item) => (item.id === editingId ? { ...item, ...nextAssignment } : item)))
        setMessage('Penempatan berhasil diperbarui.')
        closeForm()
        return
      }

      setAssignments((current) => [nextAssignment, ...current])
      setMessage('Penempatan berhasil ditambahkan.')
      closeForm()
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function closeAssignment(id) {
    setMessage('Menutup penempatan...')
    try {
      await apiRequest(`/outsource/assignments/${id}`, { method: 'DELETE' })
      setAssignments((current) => current.map((item) => (item.id === id ? { ...item, status: 'selesai' } : item)))
      setMessage('Penempatan ditandai selesai.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-4">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Daftar penempatan</p><h2 className="mt-1 text-2xl font-bold">{assignments.length} penempatan</h2><p className="mt-1 text-sm text-muted">Kelola lokasi kerja tenaga melalui grid dan popup.</p></div><button type="button" onClick={startCreate} className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-blue px-4 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Tambah penempatan</button></div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
        <div className="mt-4 -mx-6"><SortableDataGrid rows={assignments} minWidth="900px" empty="Belum ada penempatan." columns={[
          { key: 'worker_name', label: 'Tenaga', render: (item) => <><p className="font-bold text-blue-950">{item.worker_name}</p><p className="text-xs text-muted">{item.worker_no}</p></> },
          { key: 'service_type', label: 'Layanan' },
          { key: 'location', label: 'Lokasi / Unit', render: (item) => <><p>{item.location || '-'}</p><p className="text-xs text-muted">{item.unit || '-'}</p></> },
          { key: 'supervisor', label: 'Supervisor' },
          { key: 'start_date', label: 'Periode', render: (item) => `${item.start_date || '-'} s.d. ${item.end_date || 'sekarang'}` },
          { key: 'status', label: 'Status', render: (item) => <span className="kt-badge bg-green-50 text-brand-green">{item.status}</span> },
          { key: 'actions', label: 'Aksi', sortable: false, align: 'right', render: (item) => <div className="flex justify-end gap-2"><button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line" type="button" aria-label="Edit penempatan" onClick={() => startEdit(item)}><Edit3 className="h-4 w-4" /></button><button className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-red-200 text-red-600" type="button" aria-label="Selesaikan penempatan" onClick={() => closeAssignment(item.id)}><Trash2 className="h-4 w-4" /></button></div> },
        ]} /></div>
      </section>
      {formOpen && <CenteredModal title={editingId ? 'Edit penempatan' : 'Tambah penempatan'} subtitle="Pilih tenaga, lokasi, dan periode penempatan." onClose={closeForm} maxWidth="max-w-2xl"><form className="grid gap-4 p-5" onSubmit={saveAssignment}>
        <label className="grid gap-1"><span className="text-sm font-semibold">Tenaga</span><select required className="rounded-md border border-line px-3 py-2 text-sm" value={form.worker_id} onChange={(event) => updateForm('worker_id', event.target.value)}><option value="">Pilih tenaga</option>{workers.map((item) => <option key={item.id} value={item.id}>{item.name} - {item.service_type}</option>)}</select></label>
        <label className="grid gap-1"><span className="text-sm font-semibold">Lokasi</span><input required className="rounded-md border border-line px-3 py-2 text-sm" value={form.location} onChange={(event) => updateForm('location', event.target.value)} /></label>
        <div className="grid gap-3 md:grid-cols-2"><label className="grid gap-1"><span className="text-sm font-semibold">Unit</span><input className="rounded-md border border-line px-3 py-2 text-sm" value={form.unit} onChange={(event) => updateForm('unit', event.target.value)} /></label><label className="grid gap-1"><span className="text-sm font-semibold">Supervisor</span><input className="rounded-md border border-line px-3 py-2 text-sm" value={form.supervisor} onChange={(event) => updateForm('supervisor', event.target.value)} /></label></div>
        <div className="grid gap-3 md:grid-cols-2"><label className="grid gap-1"><span className="text-sm font-semibold">Mulai</span><input type="date" className="rounded-md border border-line px-3 py-2 text-sm" value={form.start_date} onChange={(event) => updateForm('start_date', event.target.value)} /></label><label className="grid gap-1"><span className="text-sm font-semibold">Selesai</span><input type="date" className="rounded-md border border-line px-3 py-2 text-sm" value={form.end_date} onChange={(event) => updateForm('end_date', event.target.value)} /></label></div>
        <div className="flex justify-end gap-2 border-t border-line pt-4"><button type="button" onClick={closeForm} className="inline-flex h-10 items-center rounded-md border border-line px-4 text-sm font-semibold">Batal</button><button type="submit" className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-blue px-4 text-sm font-semibold text-white"><Save className="h-4 w-4" />{editingId ? 'Update' : 'Simpan'}</button></div>
      </form></CenteredModal>}
    </div>
  )
}

const emptyAttendanceCorrectionForm = {
  worker_id: '',
  revised_clock_in: '',
  revised_clock_out: '',
  end_next_day: false,
  paid_hours: '',
  limit_override_reason: '',
  reason: '',
  overtime_reason: '',
  funding_source: 'CKB',
  evidence_reference: '',
}

const OUTSOURCE_PERIODS_2026 = Array.from({ length: 6 }, (_, index) => `2026-${String(index + 1).padStart(2, '0')}`)

function formatPeriodName(period) {
  const [year, month] = period.split('-').map(Number)
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1))
}

function OutsourceAttendancePeriodsPage() {
  const [batches, setBatches] = useState([])
  const [message, setMessage] = useState('')

  useEffect(() => {
    apiRequest('/outsource/attendance-staging/batches')
      .then((payload) => setBatches(payload.data ?? []))
      .catch((error) => setMessage(error.message))
  }, [])

  const rows = OUTSOURCE_PERIODS_2026.map((period) => {
    const periodBatches = batches.filter((batch) => batch.period_month === period)
    return periodBatches.reduce((summary, batch) => ({
      ...summary,
      batch_count: summary.batch_count + 1,
      total_rows: summary.total_rows + Number(batch.total_rows || 0),
      complete_rows: summary.complete_rows + Number(batch.complete_rows || 0),
      exception_rows: summary.exception_rows + Number(batch.exception_rows || 0),
      unmapped_rows: summary.unmapped_rows + Number(batch.unmapped_rows || 0),
      updated_at: !summary.updated_at || String(batch.updated_at) > String(summary.updated_at) ? batch.updated_at : summary.updated_at,
    }), { period_month: period, batch_count: 0, total_rows: 0, complete_rows: 0, exception_rows: 0, unmapped_rows: 0, updated_at: null })
  }).reverse()

  return (
    <div className="space-y-4">
      <section className="kt-card p-6"><p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Absensi Outsource</p><h1 className="mt-1 text-3xl font-bold">Rekap Absensi Bulanan</h1><p className="mt-2 text-sm text-muted">Pilih periode untuk upload, memeriksa detail punch, dan menyelesaikan koreksi. Raw attendance tetap disimpan per bulan.</p></section>
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-bold">Periode 2026</h2><p className="mt-1 text-sm text-muted">Januari sampai Mei adalah histori; Juni menjadi periode upload dan pemeriksaan berikutnya.</p></div><Link to="/admin/outsource/absensi/detail?period=2026-06" className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-blue px-4 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Upload Juni 2026</Link></div>
        {message && <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{message}</p>}
        <div className="mt-4 -mx-6"><SortableDataGrid rows={rows} rowKey={(row) => row.period_month} minWidth="900px" columns={[
          { key: 'period_month', label: 'Periode', render: (row) => <><p className="font-bold text-blue-950">{formatPeriodName(row.period_month)}</p><p className="text-xs text-muted">{row.batch_count} batch upload</p></> },
          { key: 'total_rows', label: 'Raw Punch', align: 'right' },
          { key: 'complete_rows', label: 'Lengkap', align: 'right' },
          { key: 'exception_rows', label: 'Exception', align: 'right', render: (row) => <span className={row.exception_rows ? 'font-bold text-amber-700' : ''}>{row.exception_rows}</span> },
          { key: 'unmapped_rows', label: 'Unmapped', align: 'right' },
          { key: 'status', label: 'Status', sortValue: (row) => row.total_rows > 0 ? 'tersedia' : 'belum_upload', render: (row) => <span className={`kt-badge ${row.total_rows > 0 ? 'bg-green-50 text-brand-green' : 'bg-slate-100 text-slate-600'}`}>{row.total_rows > 0 ? 'Data tersedia' : 'Belum upload'}</span> },
          { key: 'actions', label: 'Aksi', sortable: false, align: 'right', render: (row) => <Link to={`/admin/outsource/absensi/detail?period=${row.period_month}`} className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-sm font-semibold text-brand-blue">{row.total_rows > 0 ? 'Detail & Koreksi' : 'Upload Data'}</Link> },
        ]} /></div>
      </section>
    </div>
  )
}

function OutsourceOvertimePeriodsPage() {
  const [periodData, setPeriodData] = useState([])
  const [message, setMessage] = useState('')

  useEffect(() => {
    apiRequest('/outsource/overtimes/periods')
      .then((payload) => setPeriodData(payload.data ?? []))
      .catch((error) => setMessage(error.message))
  }, [])

  const rows = OUTSOURCE_PERIODS_2026.map((period) => ({ period_month: period, detail_rows: 0, total_workers: 0, paid_hours: 0, total_amount: 0, approved_rows: 0, ...periodData.find((item) => item.period_month === period) })).reverse()

  return (
    <div className="space-y-4">
      <section className="kt-card p-6"><p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Lembur Outsource</p><h1 className="mt-1 text-3xl font-bold">Rekap Lembur Bulanan</h1><p className="mt-2 text-sm text-muted">Lembur diproses setelah detail absensi periode selesai dikoreksi dan disetujui.</p></section>
      <section className="kt-card p-6">
        <h2 className="text-2xl font-bold">Periode 2026</h2>
        {message && <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{message}</p>}
        <div className="mt-4 -mx-6"><SortableDataGrid rows={rows} rowKey={(row) => row.period_month} minWidth="900px" columns={[
          { key: 'period_month', label: 'Periode', render: (row) => <p className="font-bold text-blue-950">{formatPeriodName(row.period_month)}</p> },
          { key: 'total_workers', label: 'Tenaga', align: 'right' },
          { key: 'detail_rows', label: 'Baris Lembur', align: 'right' },
          { key: 'paid_hours', label: 'Jam Dibayar', align: 'right', render: (row) => Number(row.paid_hours || 0).toFixed(2) },
          { key: 'approved_rows', label: 'Approved', align: 'right' },
          { key: 'total_amount', label: 'Total', align: 'right', render: (row) => formatCurrency(row.total_amount || 0) },
          { key: 'status', label: 'Status', sortValue: (row) => row.detail_rows > 0 ? 'diproses' : 'belum', render: (row) => <span className={`kt-badge ${Number(row.detail_rows) > 0 ? 'bg-blue-50 text-brand-blue' : 'bg-slate-100 text-slate-600'}`}>{Number(row.detail_rows) > 0 ? 'Sudah diproses' : 'Belum diproses'}</span> },
          { key: 'actions', label: 'Aksi', sortable: false, align: 'right', render: (row) => <Link to={`/admin/outsource/lembur/detail?period=${row.period_month}`} className="inline-flex h-9 items-center rounded-md border border-line bg-white px-3 text-sm font-semibold text-brand-blue">Buka Detail</Link> },
        ]} /></div>
      </section>
    </div>
  )
}

function OutsourceOvertimeDetailPage() {
  const [searchParams] = useSearchParams()
  const period = searchParams.get('period') || '2026-06'
  const [rows, setRows] = useState([])
  const [summaries, setSummaries] = useState([])
  const [message, setMessage] = useState('')

  async function loadData() {
    const [detailPayload, summaryPayload] = await Promise.all([apiRequest(`/outsource/overtimes?period=${period}`), apiRequest(`/outsource/overtime-summaries?period=${period}`)])
    setRows(detailPayload.data ?? [])
    setSummaries(summaryPayload.data ?? [])
  }

  useEffect(() => {
    let active = true
    Promise.all([apiRequest(`/outsource/overtimes?period=${period}`), apiRequest(`/outsource/overtime-summaries?period=${period}`)])
      .then(([detailPayload, summaryPayload]) => {
        if (active) {
          setRows(detailPayload.data ?? [])
          setSummaries(summaryPayload.data ?? [])
        }
      })
      .catch((error) => active && setMessage(error.message))
    return () => { active = false }
  }, [period])

  async function generate() {
    setMessage('Generate lembur berjalan...')
    try {
      const payload = await apiRequest('/outsource/overtimes/generate', { method: 'POST', body: JSON.stringify({ period_month: period }) })
      await loadData()
      setMessage(payload.message)
    } catch (error) { setMessage(error.message) }
  }

  return <div className="space-y-4">
    <section className="kt-card p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><Link to="/admin/outsource/lembur" className="text-sm font-semibold text-brand-blue">Kembali ke rekap bulanan</Link><h1 className="mt-2 text-3xl font-bold">Detail Lembur {formatPeriodName(period)}</h1><p className="mt-2 text-sm text-muted">Buat draft setelah exception absensi selesai dikoreksi dan disetujui.</p></div><button type="button" onClick={generate} className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-blue px-4 text-sm font-semibold text-white"><CircleDollarSign className="h-4 w-4" />Buat / Perbarui Draft</button></div></section>
    <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><strong>Batas draft saat ini:</strong> perhitungan membaca absensi legacy approved dan koreksi staging approved. Raw punch lengkap belum otomatis dipecah menjadi segmen lembur sebelum/sesudah shift, sehingga draft belum boleh dianggap sama dengan Excel final.</div>
    {message && <p className="rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
    <div className="grid gap-4 md:grid-cols-4">{[['Tenaga', summaries.length], ['Baris lembur', rows.length], ['Jam dibayar', rows.reduce((sum, row) => sum + Number(row.paid_hours || 0), 0).toFixed(2)], ['Total', formatCurrency(rows.reduce((sum, row) => sum + Number(row.total_amount || 0), 0))]].map(([label, value]) => <article key={label} className="kt-card p-5"><p className="text-sm text-muted">{label}</p><p className="mt-2 text-2xl font-bold">{value}</p></article>)}</div>
    <section className="kt-card p-6"><div className="-mx-6"><SortableDataGrid rows={rows} minWidth="1000px" empty="Belum ada lembur untuk periode ini." columns={[
      { key: 'overtime_date', label: 'Tanggal' }, { key: 'worker_name', label: 'Tenaga', render: (row) => <><p className="font-bold">{row.worker_name}</p><p className="text-xs text-muted">{row.worker_no}</p></> }, { key: 'position', label: 'Jabatan' }, { key: 'actual_hours', label: 'Actual', align: 'right' }, { key: 'paid_hours', label: 'Dibayar', align: 'right' }, { key: 'total_amount', label: 'Total', align: 'right', render: (row) => formatCurrency(row.total_amount || 0) }, { key: 'status', label: 'Status', render: (row) => <span className="kt-badge bg-blue-50 text-brand-blue">{row.status}</span> },
    ]} /></div></section>
  </div>
}

function OutsourceAttendancesPage({ attendances, summary, workers }) {
  const [searchParams] = useSearchParams()
  const [rows, setRows] = useState(attendances)
  const [pageSummary, setPageSummary] = useState(summary)
  const [query, setQuery] = useState('')
  const [period, setPeriod] = useState(searchParams.get('period') || '2026-06')
  const [stagingPeriod, setStagingPeriod] = useState(searchParams.get('period') || '2026-06')
  const [stagingRows, setStagingRows] = useState([])
  const [stagingSummary, setStagingSummary] = useState(null)
  const [referenceRows, setReferenceRows] = useState([])
  const [referenceSummary, setReferenceSummary] = useState({})
  const [identityRows, setIdentityRows] = useState([])
  const [identitySummary, setIdentitySummary] = useState({})
  const [referenceBatch, setReferenceBatch] = useState(null)
  const [stagingFilter, setStagingFilter] = useState('exceptions')
  const [stagingView, setStagingView] = useState('employees')
  const [stagingQuery, setStagingQuery] = useState('')
  const [stagingImport, setStagingImport] = useState(null)
  const [selectedRaw, setSelectedRaw] = useState(null)
  const [correctionForm, setCorrectionForm] = useState(emptyAttendanceCorrectionForm)
  const [correctionRevisions, setCorrectionRevisions] = useState([])
  const [csvText, setCsvText] = useState('worker_no,attendance_date,clock_in,clock_out,approved,notes\nOS-DRV-0001,2026-06-01,08:00,18:30,1,Import contoh')
  const [fileRows, setFileRows] = useState([])
  const [selectedIds, setSelectedIds] = useState([])
  const [message, setMessage] = useState('')
  const filteredAttendances = rows.filter((item) => `${item.worker_no} ${item.worker_name} ${item.position} ${item.attendance_date}`.toLowerCase().includes(query.toLowerCase()))
  const metrics = [
    ['Total absensi', pageSummary?.total ?? rows.length, ClipboardList],
    ['Tenaga terbaca', pageSummary?.workers ?? new Set(rows.map((item) => item.worker_id)).size, Users],
    ['Tanggal awal', pageSummary?.first_date ?? '-', FileText],
    ['Tanggal akhir', pageSummary?.last_date ?? '-', ShieldCheck],
  ]
  const previewRows = fileRows.length > 0 ? fileRows : parseDelimitedObjects(csvText)
  const filteredStagingRows = stagingRows.filter((item) => {
    const matchesQuery = `${item.raw_worker_no} ${item.worker_name || ''} ${item.attendance_date} ${item.reason || ''}`.toLowerCase().includes(stagingQuery.toLowerCase())
    const matchesStatus = stagingFilter === 'all'
      || (stagingFilter === 'exceptions' && (item.punch_status !== 'complete' || item.mapping_status === 'unmapped'))
      || (stagingFilter === 'corrected' && item.correction_id)
      || item.punch_status === stagingFilter
      || item.correction_status === stagingFilter
    return matchesQuery && matchesStatus
  })
  const stagingWorkerSummaries = [...stagingRows.reduce((groups, item) => {
    const key = String(item.worker_id || item.raw_worker_no || `raw-${item.id}`)
    const current = groups.get(key) ?? {
      key,
      worker_no: item.raw_worker_no || '-',
      worker_name: item.correction_worker_name || item.worker_name || 'Belum dipetakan',
      total_rows: 0,
      complete_rows: 0,
      exception_rows: 0,
      corrected_rows: 0,
      approved_rows: 0,
    }
    current.total_rows += 1
    current.complete_rows += item.punch_status === 'complete' ? 1 : 0
    current.exception_rows += item.punch_status !== 'complete' || item.mapping_status === 'unmapped' ? 1 : 0
    current.corrected_rows += item.correction_id ? 1 : 0
    current.approved_rows += item.correction_status === 'approved' ? 1 : 0
    groups.set(key, current)
    return groups
  }, new Map()).values()].filter((item) => `${item.worker_no} ${item.worker_name}`.toLowerCase().includes(stagingQuery.toLowerCase()))
  const filteredReferenceRows = referenceRows.filter((item) => `${item.raw_worker_no} ${item.source_name} ${item.worker_name || ''} ${item.overtime_date} ${item.source_sheet} ${item.reference_status}`.toLowerCase().includes(stagingQuery.toLowerCase()))
  const filteredIdentityRows = identityRows.filter((item) => `${item.raw_worker_no} ${item.source_name} ${item.worker_name || ''} ${item.source_sheet} ${item.identity_status}`.toLowerCase().includes(stagingQuery.toLowerCase()))

  useEffect(() => {
    let active = true

    async function boot() {
      try {
        const payload = await apiRequest('/outsource/attendances')
        if (active) {
          setRows(payload.data)
          setPageSummary(payload.summary)
        }
      } catch {
        if (active) {
          setRows(attendances)
          setPageSummary(summary)
        }
      }
    }

    boot()

    return () => {
      active = false
    }
  }, [attendances, summary])

  useEffect(() => {
    let active = true
    Promise.all([
      apiRequest(`/outsource/attendance-staging?period=${stagingPeriod}`),
      apiRequest(`/outsource/attendance-reference-history?period=${stagingPeriod}`),
    ])
      .then(([payload, referencePayload]) => {
        if (active) {
          setStagingRows(payload.data)
          setStagingSummary(payload.summary)
          setReferenceRows(referencePayload.data ?? [])
          setReferenceSummary(referencePayload.summary ?? {})
          setIdentityRows(referencePayload.identities ?? [])
          setIdentitySummary(referencePayload.identity_summary ?? {})
          setReferenceBatch(referencePayload.batch ?? null)
        }
      })
      .catch((error) => active && setMessage(error.message))

    return () => {
      active = false
    }
  }, [stagingPeriod])

  async function refreshAttendances() {
    const payload = await apiRequest('/outsource/attendances')
    setRows(payload.data)
    setPageSummary(payload.summary)
    setSelectedIds([])
  }

  async function refreshStaging() {
    const [payload, referencePayload] = await Promise.all([
      apiRequest(`/outsource/attendance-staging?period=${stagingPeriod}`),
      apiRequest(`/outsource/attendance-reference-history?period=${stagingPeriod}`),
    ])
    setStagingRows(payload.data)
    setStagingSummary(payload.summary)
    setReferenceRows(referencePayload.data ?? [])
    setReferenceSummary(referencePayload.summary ?? {})
    setIdentityRows(referencePayload.identities ?? [])
    setIdentitySummary(referencePayload.identity_summary ?? {})
    setReferenceBatch(referencePayload.batch ?? null)
  }

  async function reconcileReferenceHistory() {
    setMessage('Mencocokkan rincian lembur dengan master tenaga dan raw attendance...')
    try {
      const result = await apiRequest('/outsource/attendance-reference-history/reconcile', {
        method: 'POST',
        body: JSON.stringify({ period_month: stagingPeriod }),
      })
      await refreshStaging()
      setMessage(`${result.message} Terhubung ${result.data.matched}, tanpa pasangan absensi ${result.data.raw_not_found}, konflik ID ${result.data.identity_conflict}, nomor kosong ${result.data.missing_worker_no}.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function handleStagingWorkbook(event) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }
    setMessage('Membaca sheet absensi dan menghitung checksum workbook...')
    try {
      const payload = await attendanceWorkbookPayload(file)
      setStagingImport(payload)
      setMessage(`${payload.rows.length} raw punch siap masuk staging. Checksum ${payload.file_checksum.slice(0, 12)}...`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function importStagingWorkbook() {
    if (!stagingImport) {
      setMessage('Pilih workbook absensi terlebih dahulu.')
      return
    }
    setMessage('Menyimpan raw attendance tanpa mengubah data sumber...')
    try {
      const result = await apiRequest('/outsource/attendance-staging/import', {
        method: 'POST',
        body: JSON.stringify({ ...stagingImport, period_month: stagingPeriod, notes: 'Import raw attendance untuk review koreksi.' }),
      })
      await refreshStaging()
      setStagingView('employees')
      setMessage(`${result.message} Diterima ${result.data.total_rows} dari ${result.data.source_rows || result.data.total_rows} baris, dilewati ${result.data.skipped_rows || 0}, exception ${result.data.exception_rows}.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function openCorrection(raw) {
    setSelectedRaw(raw)
    setCorrectionForm({
      worker_id: raw.correction_worker_id || raw.worker_id || '',
      revised_clock_in: timeShort(raw.revised_clock_in || raw.raw_clock_in),
      revised_clock_out: timeShort(raw.revised_clock_out || raw.raw_clock_out),
      end_next_day: Boolean(Number(raw.end_next_day || 0)),
      paid_hours: raw.paid_hours || '',
      limit_override_reason: raw.limit_override_reason || '',
      reason: raw.reason || '',
      overtime_reason: raw.overtime_reason || '',
      funding_source: raw.funding_source || 'CKB',
      evidence_reference: raw.evidence_reference || '',
    })
    if (raw.correction_id) {
      try {
        const payload = await apiRequest(`/outsource/attendance-corrections/${raw.correction_id}/revisions`)
        setCorrectionRevisions(payload.data)
      } catch {
        setCorrectionRevisions([])
      }
    } else {
      setCorrectionRevisions([])
    }
  }

  async function saveCorrection(submitAfterSave = false) {
    if (!selectedRaw) {
      return
    }
    setMessage('Menyimpan koreksi absensi...')
    try {
      const endpoint = selectedRaw.correction_id ? `/outsource/attendance-corrections/${selectedRaw.correction_id}` : '/outsource/attendance-corrections'
      const result = await apiRequest(endpoint, {
        method: selectedRaw.correction_id ? 'PUT' : 'POST',
        body: JSON.stringify({ ...correctionForm, raw_punch_id: selectedRaw.id }),
      })
      if (submitAfterSave) {
        await apiRequest(`/outsource/attendance-corrections/${result.id}/submit`, { method: 'POST', body: '{}' })
      }
      setSelectedRaw(null)
      await refreshStaging()
      setMessage(submitAfterSave ? 'Koreksi disimpan dan diajukan untuk approval.' : result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function decideCorrection(action) {
    if (!selectedRaw?.correction_id) {
      return
    }
    const notes = action === 'reject' ? window.prompt('Catatan reject wajib diisi:') : 'Koreksi sesuai bukti dan alasan.'
    if (action === 'reject' && !notes) {
      return
    }
    try {
      const result = await apiRequest(`/outsource/attendance-corrections/${selectedRaw.correction_id}/decision`, {
        method: 'POST',
        body: JSON.stringify({ action, notes }),
      })
      setSelectedRaw(null)
      await refreshStaging()
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function cancelCorrection() {
    if (!selectedRaw?.correction_id) {
      return
    }
    try {
      const result = await apiRequest(`/outsource/attendance-corrections/${selectedRaw.correction_id}`, { method: 'DELETE' })
      setSelectedRaw(null)
      await refreshStaging()
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function handleAttendanceFile(event) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }
    try {
      const parsedRows = await parseImportFile(file)
      setFileRows(parsedRows)
      setMessage(`${parsedRows.length} baris dari ${file.name} siap diimport.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function importAttendances() {
    setMessage('Mengimport absensi upload...')
    try {
      const result = await apiRequest('/outsource/attendances/import', {
        method: 'POST',
        body: JSON.stringify({ rows: previewRows, source: 'attendances_upload' }),
      })
      await refreshAttendances()
      setMessage(`${result.message} Sukses ${result.data.success_rows}, gagal ${result.data.failed_rows}.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function approveSelected() {
    setMessage('Approve absensi...')
    try {
      const result = await apiRequest('/outsource/attendances/approve', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds }),
      })
      await refreshAttendances()
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function rejectSelected() {
    setMessage('Menandai absensi perlu koreksi...')
    try {
      const result = await apiRequest('/outsource/attendances/reject', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds, notes: 'Ditolak dari review admin.' }),
      })
      await refreshAttendances()
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function exportAttendances() {
    setMessage('Menyiapkan export absensi...')
    try {
      await downloadApiFile(`/outsource/attendances/export?period=${period}`, `absensi-outsource-${period}.csv`)
      setMessage('Export absensi selesai.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  function toggleSelection(id) {
    setSelectedIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  const stagingColumns = [
    { key: 'source_row', label: 'Row', render: (item) => `${item.source_sheet}!${item.source_row}` },
    { key: 'raw_worker_no', label: 'ID Tenaga', render: (item) => <span className="font-semibold">{item.raw_worker_no || '-'}</span> },
    { key: 'worker_name', label: 'Nama Tenaga', render: (item) => <><p className="font-bold text-blue-950">{item.correction_worker_name || item.worker_name || 'Belum dipetakan'}</p>{!item.worker_name && <p className="text-xs text-amber-700">Perlu mapping master</p>}</> },
    { key: 'attendance_date', label: 'Tanggal', render: (item) => formatDate(item.attendance_date) },
    { key: 'raw_clock_in', label: 'Raw IN', render: (item) => timeShort(item.raw_clock_in) || '-' },
    { key: 'raw_clock_out', label: 'Raw OUT', render: (item) => timeShort(item.raw_clock_out) || '-' },
    {
      key: 'punch_status',
      label: 'Exception',
      render: (item) => <span className={`kt-badge ${item.punch_status === 'complete' ? 'bg-green-50 text-brand-green' : 'bg-amber-50 text-amber-700'}`}>{item.punch_status}</span>,
    },
    {
      key: 'correction_status',
      label: 'Koreksi',
      render: (item) => item.correction_id
        ? <span className={`kt-badge ${item.correction_status === 'approved' ? 'bg-green-50 text-brand-green' : item.correction_status === 'rejected' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-brand-blue'}`}>{item.correction_status}</span>
        : <span className="text-muted">belum ada</span>,
    },
    {
      key: 'actions',
      label: 'Aksi',
      sortable: false,
      align: 'right',
      render: (item) => <button type="button" onClick={() => openCorrection(item)} className="rounded-md border border-line px-3 py-2 text-xs font-semibold text-brand-blue">{item.correction_id ? 'Detail Koreksi' : 'Buat Koreksi'}</button>,
    },
  ]
  const referenceColumns = [
    { key: 'source_row', label: 'Sumber Rincian', render: (item) => <><p className="font-semibold text-blue-950">{item.source_sheet}</p><p className="text-xs text-muted">row {item.source_row}</p></> },
    { key: 'raw_worker_no', label: 'No. Tenaga', render: (item) => <><span className="font-mono font-semibold">{item.resolved_worker_no || item.raw_worker_no || '-'}</span>{item.resolved_worker_no && item.resolved_worker_no !== item.raw_worker_no && <p className="text-xs text-amber-700">Excel: {item.raw_worker_no}</p>}</> },
    { key: 'source_name', label: 'Nama di Rincian', render: (item) => <><p className="font-bold text-blue-950">{item.source_name}</p>{item.worker_name && item.worker_name !== item.source_name && <p className="text-xs text-muted">Master: {item.worker_name}</p>}</> },
    { key: 'overtime_date', label: 'Tanggal', render: (item) => formatDate(item.overtime_date) },
    { key: 'start_time', label: 'Segmen Lembur', render: (item) => `${timeShort(item.start_time) || '-'} - ${timeShort(item.end_time) || '-'}` },
    { key: 'paid_hours', label: 'Jam Dibayar', align: 'right' },
    { key: 'attendance_row', label: 'Pasangan Absensi', render: (item) => item.raw_punch_id ? <><p className="font-semibold">{item.attendance_sheet}!{item.attendance_row}</p><p className="text-xs text-muted">{timeShort(item.raw_clock_in) || '-'} - {timeShort(item.raw_clock_out) || '-'}</p></> : <span className="text-muted">-</span> },
    {
      key: 'reference_status',
      label: 'Status Mapping',
      render: (item) => <span className={`kt-badge ${item.reference_status === 'matched' ? 'bg-green-50 text-brand-green' : item.reference_status === 'identity_conflict' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700'}`}>{item.reference_status}</span>,
    },
  ]
  const identityColumns = [
    { key: 'name_row', label: 'Lokasi Blok', render: (item) => <><p className="font-semibold text-blue-950">{item.source_sheet}</p><p className="text-xs text-muted">nama row {item.name_row}{item.id_row ? `, ID row ${item.id_row}` : ''}</p></> },
    { key: 'raw_worker_no', label: 'No. Tenaga', render: (item) => <><span className="font-mono font-semibold">{item.resolved_worker_no || item.raw_worker_no || '-'}</span>{item.resolved_worker_no && item.resolved_worker_no !== item.raw_worker_no && <p className="text-xs text-amber-700">Excel: {item.raw_worker_no}</p>}</> },
    { key: 'source_name', label: 'Nama Patokan Rincian', render: (item) => <p className="font-bold text-blue-950">{item.source_name}</p> },
    { key: 'worker_name', label: 'Nama Master Saat Ini', render: (item) => item.worker_name || '-' },
    { key: 'position', label: 'Jabatan Rincian', render: (item) => item.position || '-' },
    { key: 'salary_base', label: 'Gaji Dasar', align: 'right', render: (item) => formatCurrency(item.salary_base || 0) },
    {
      key: 'identity_status',
      label: 'Status Identitas',
      render: (item) => <span className={`kt-badge ${item.identity_status === 'confirmed' ? 'bg-green-50 text-brand-green' : item.identity_status === 'identity_conflict' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700'}`}>{item.identity_status}</span>,
    },
  ]

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link to="/admin/outsource/absensi" className="text-sm font-semibold text-brand-blue">Kembali ke rekap bulanan</Link>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Fase 7 - Absensi</p>
            <h1 className="mt-2 text-3xl font-bold">Detail Absensi {formatPeriodName(stagingPeriod)}</h1>
            <p className="mt-3 max-w-3xl leading-7 text-muted">
              Data ini adalah salinan awal dari `ckbpayroll.attendances`. Relasi mengikuti `attendances.employee_id`
              ke `employees.id`, lalu dipetakan ke `outsource_workers.source_employee_id`.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Periode export</span>
              <input type="month" className="rounded-md border border-line px-4 py-2 text-sm" value={period} onChange={(event) => setPeriod(event.target.value)} />
            </label>
            <button type="button" onClick={exportAttendances} className="self-end rounded-md border border-line px-4 py-2 text-sm font-semibold">Export Absensi</button>
          </div>
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>

      <div className="grid gap-4 md:grid-cols-4">
        {metrics.map(([label, value, Icon]) => (
          <article key={label} className="kt-card-hover p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">{label}</p>
              <span className="kt-icon-box"><Icon className="h-5 w-5" /></span>
            </div>
            <p className="mt-4 text-2xl font-bold">{value || '-'}</p>
          </article>
        ))}
      </div>

      <section className="kt-card overflow-hidden">
        <div className="border-b border-line p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Staging & Koreksi</p>
              <h2 className="mt-1 text-2xl font-bold">Review raw attendance tanpa menimpa sumber</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">Import khusus memakai `Sheet1`. Sheet lain tidak diposting ulang. Raw IN/OUT tetap immutable dan revisi disimpan dengan alasan serta approval.</p>
            </div>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Periode staging</span>
              <input type="month" className="rounded-md border border-line px-4 py-2 text-sm" value={stagingPeriod} onChange={(event) => setStagingPeriod(event.target.value)} />
            </label>
          </div>
          <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto]">
            <input type="file" accept=".xlsx,.xls" className="rounded-md border border-line px-4 py-3 text-sm" onChange={handleStagingWorkbook} />
            <button type="button" disabled={!stagingImport} onClick={importStagingWorkbook} className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-blue px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
              <Save className="h-4 w-4" /> Import Raw Staging
            </button>
          </div>
          {stagingImport && <p className="mt-3 text-xs text-muted">{stagingImport.file_name} | {stagingImport.rows.length} baris | SHA-256 {stagingImport.file_checksum}</p>}
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
            {[
              ['Raw', stagingSummary?.total || 0],
              ['Lengkap', stagingSummary?.complete_rows || 0],
              ['Exception', stagingSummary?.exception_rows || 0],
              ['Missing IN', stagingSummary?.missing_in || 0],
              ['Missing OUT', stagingSummary?.missing_out || 0],
              ['Unmapped', stagingSummary?.unmapped_rows || 0],
            ].map(([label, value]) => (
              <div key={label} className="rounded-md border border-line bg-slate-50 p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-muted">{label}</p>
                <p className="mt-1 text-xl font-bold">{value}</p>
              </div>
            ))}
          </div>
          {referenceBatch && <div className="mt-5 rounded-md border border-blue-200 bg-blue-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-blue-950">Acuan akhir: {referenceBatch.file_name}</p>
                <p className="mt-1 text-xs text-blue-800">Master: {identityRows.length} blok, {identitySummary.confirmed || 0} terkonfirmasi, {identitySummary.identity_conflict || 0} konflik, {identitySummary.missing_worker_no || 0} tanpa nomor. History absensi: {referenceRows.length} baris, {referenceSummary.matched || 0} terhubung, {referenceSummary.raw_not_found || 0} tanpa pasangan tanggal.</p>
              </div>
              <button type="button" onClick={reconcileReferenceHistory} className="rounded-md border border-blue-300 bg-white px-4 py-2 text-sm font-semibold text-brand-blue">Proses Ulang Mapping Rincian</button>
            </div>
          </div>}
          <div className="mt-5 grid gap-3 md:grid-cols-4">
            {[
              ['1. Upload Absensi', Number(stagingSummary?.total || 0) > 0 ? 'Selesai' : 'Belum upload', Number(stagingSummary?.total || 0) > 0],
              ['2. Review Exception', `${stagingSummary?.exception_rows || 0} perlu dicek`, Number(stagingSummary?.exception_rows || 0) === 0],
              ['3. Approval Koreksi', `${stagingSummary?.corrections?.approved || 0} approved`, Number(stagingSummary?.exception_rows || 0) > 0 && Number(stagingSummary?.corrections?.approved || 0) >= Number(stagingSummary?.exception_rows || 0)],
              ['4. Draft Lembur', 'Buka setelah review', false],
            ].map(([label, text, complete]) => <div key={label} className={`rounded-md border p-3 ${complete ? 'border-green-200 bg-green-50' : 'border-line bg-white'}`}><p className="text-xs font-bold uppercase tracking-wide text-muted">{label}</p><p className={`mt-1 font-semibold ${complete ? 'text-brand-green' : 'text-blue-950'}`}>{text}</p></div>)}
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-[180px_1fr_auto]">
            {stagingView === 'details' ? <select className="rounded-md border border-line px-3 py-2 text-sm" value={stagingFilter} onChange={(event) => setStagingFilter(event.target.value)}>
              <option value="exceptions">Semua exception</option>
              <option value="all">Semua raw punch</option>
              <option value="missing_in">Missing IN</option>
              <option value="missing_out">Missing OUT</option>
              <option value="unmapped">Belum mapping</option>
              <option value="corrected">Sudah dikoreksi</option>
              <option value="submitted">Menunggu approval</option>
              <option value="approved">Koreksi approved</option>
            </select> : <div className="flex h-10 items-center rounded-md border border-line bg-slate-50 px-3 text-sm font-semibold text-slate-600">{stagingView === 'references' ? 'Semua status mapping rincian' : stagingView === 'identities' ? 'Semua status master rincian' : 'Semua karyawan'}</div>}
            <input className="rounded-md border border-line px-3 py-2 text-sm" placeholder="Cari ID tenaga, nama, tanggal, atau alasan" value={stagingQuery} onChange={(event) => setStagingQuery(event.target.value)} />
            <button type="button" onClick={refreshStaging} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Refresh</button>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-md border border-line bg-slate-50 p-1">
              <button type="button" onClick={() => setStagingView('employees')} className={`rounded px-4 py-2 text-sm font-semibold ${stagingView === 'employees' ? 'bg-white text-brand-blue shadow-sm' : 'text-muted'}`}>Ringkasan per Karyawan</button>
              <button type="button" onClick={() => setStagingView('details')} className={`rounded px-4 py-2 text-sm font-semibold ${stagingView === 'details' ? 'bg-white text-brand-blue shadow-sm' : 'text-muted'}`}>Semua Detail</button>
              <button type="button" onClick={() => setStagingView('identities')} className={`rounded px-4 py-2 text-sm font-semibold ${stagingView === 'identities' ? 'bg-white text-brand-blue shadow-sm' : 'text-muted'}`}>Master dari Rincian</button>
              <button type="button" onClick={() => setStagingView('references')} className={`rounded px-4 py-2 text-sm font-semibold ${stagingView === 'references' ? 'bg-white text-brand-blue shadow-sm' : 'text-muted'}`}>History Acuan Rincian</button>
            </div>
            <div className="flex flex-wrap gap-2"><button type="button" onClick={() => { setStagingView('details'); setStagingFilter('exceptions'); setStagingQuery('') }} className="inline-flex h-10 items-center rounded-md border border-amber-200 bg-amber-50 px-4 text-sm font-semibold text-amber-800">Review {stagingSummary?.exception_rows || 0} Exception</button><Link to={`/admin/outsource/lembur/detail?period=${stagingPeriod}`} className="inline-flex h-10 items-center rounded-md border border-line bg-white px-4 text-sm font-semibold text-brand-blue">Lanjut ke Draft Lembur</Link></div>
          </div>
        </div>
        {stagingView === 'employees' ? <SortableDataGrid rows={stagingWorkerSummaries} rowKey={(item) => item.key} minWidth="900px" empty="Belum ada data karyawan untuk periode ini." columns={[
          { key: 'worker_no', label: 'No. Tenaga', render: (item) => <span className="font-mono font-semibold text-blue-950">{item.worker_no}</span> },
          { key: 'worker_name', label: 'Nama Karyawan', render: (item) => <><span className={`font-bold ${item.worker_name === 'Belum dipetakan' || item.worker_name.startsWith('Perlu Mapping Nama') ? 'text-amber-700' : 'text-blue-950'}`}>{item.worker_name}</span>{item.worker_name.startsWith('Perlu Mapping Nama') && <p className="text-xs text-amber-700">Nama belum dikonfirmasi</p>}</> },
          { key: 'total_rows', label: 'Hari/Baris', align: 'right' },
          { key: 'complete_rows', label: 'Lengkap', align: 'right' },
          { key: 'exception_rows', label: 'Exception', align: 'right', render: (item) => <span className={item.exception_rows ? 'font-bold text-amber-700' : 'text-brand-green'}>{item.exception_rows}</span> },
          { key: 'corrected_rows', label: 'Dikoreksi', align: 'right' },
          { key: 'approved_rows', label: 'Approved', align: 'right' },
          { key: 'actions', label: 'Aksi', sortable: false, align: 'right', render: (item) => <button type="button" onClick={() => { setStagingView('details'); setStagingFilter('all'); setStagingQuery(item.worker_no) }} className="inline-flex h-9 items-center rounded-md border border-line px-3 text-sm font-semibold text-brand-blue">Lihat Detail</button> },
        ]} /> : stagingView === 'identities' ? <SortableDataGrid rows={filteredIdentityRows} columns={identityColumns} minWidth="1200px" empty="Belum ada blok identitas dari workbook rincian lembur." /> : stagingView === 'references' ? <SortableDataGrid rows={filteredReferenceRows} columns={referenceColumns} minWidth="1400px" empty="Belum ada workbook rincian lembur untuk periode ini." /> : <SortableDataGrid rows={filteredStagingRows.slice(0, 300)} columns={stagingColumns} minWidth="1200px" empty="Belum ada raw attendance untuk filter ini." />}
      </section>

      <details className="kt-card overflow-hidden">
        <summary className="cursor-pointer px-6 py-4 text-sm font-bold text-blue-950">Fitur legacy: import attendances_upload dan approval lama</summary>
        <div className="space-y-4 border-t border-line p-4">
      <section className="rounded-md border border-line bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Import attendances_upload</p>
            <h2 className="mt-1 text-2xl font-bold">Upload absensi XLSX/CSV/TSV</h2>
            <p className="mt-2 text-sm text-muted">Header yang didukung: worker_no/nik/employee_id/name, attendance_date/tanggal, clock_in/jam_masuk, clock_out/jam_keluar, approved, notes.</p>
          </div>
          <button type="button" onClick={importAttendances} className="inline-flex items-center gap-2 rounded-md bg-brand-blue px-4 py-3 text-sm font-semibold text-white">
            <Save className="h-4 w-4" />
            Import {previewRows.length} Baris
          </button>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto]">
          <input type="file" accept=".xlsx,.xls,.csv,.txt,.tsv,text/csv,text/tab-separated-values" className="rounded-md border border-line px-4 py-3 text-sm" onChange={handleAttendanceFile} />
          {fileRows.length > 0 && <button type="button" onClick={() => setFileRows([])} className="rounded-md border border-line px-4 py-3 text-sm font-semibold">Pakai Textarea</button>}
        </div>
        <textarea className="mt-5 min-h-36 w-full rounded-md border border-line px-4 py-3 font-mono text-sm" value={csvText} onChange={(event) => {
          setCsvText(event.target.value)
          setFileRows([])
        }} />
      </section>

      <section className="rounded-md border border-line bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Daftar absensi</p>
            <h2 className="mt-1 text-2xl font-bold">{filteredAttendances.length} baris ditampilkan</h2>
          </div>
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input aria-label="Cari absensi outsource" className="w-full rounded-md border border-line py-2 pl-9 pr-3 text-sm sm:w-72" placeholder="Cari tenaga atau tanggal" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={selectedIds.length === 0} onClick={approveSelected} className="rounded-md border border-line px-4 py-2 text-sm font-semibold disabled:opacity-50">Approve Terpilih</button>
          <button type="button" disabled={selectedIds.length === 0} onClick={rejectSelected} className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-red-600 disabled:opacity-50">Reject/Koreksi</button>
          <button type="button" onClick={refreshAttendances} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Refresh</button>
          <span className="self-center text-sm text-muted">{selectedIds.length} dipilih</span>
        </div>
        <div className="mt-5 overflow-hidden rounded-md border border-line">
          {filteredAttendances.slice(0, 120).map((item) => (
            <div key={item.id} className="grid gap-3 border-b border-line p-4 last:border-b-0 lg:grid-cols-[auto_1.1fr_0.9fr_auto] lg:items-center">
              <input type="checkbox" className="h-4 w-4" checked={selectedIds.includes(item.id)} onChange={() => toggleSelection(item.id)} aria-label={`Pilih absensi ${item.id}`} />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold">{item.worker_name}</p>
                  <span className="kt-badge bg-blue-50 text-brand-blue">{item.worker_no}</span>
                  <span className="kt-badge bg-amber-50 text-amber-700">{item.source_table} #{item.source_attendance_id ?? item.id}</span>
                </div>
                <p className="mt-2 text-sm text-muted">{item.position || '-'} - {item.service_type}</p>
              </div>
              <div className="text-sm text-muted">
                <p className="font-semibold text-ink">{item.attendance_date || '-'}</p>
                <p className="mt-1">{item.clock_in || '-'} sampai {item.clock_out || '-'}</p>
              </div>
              <span className={`kt-badge ${Number(item.approved) === 1 ? 'bg-green-50 text-brand-green' : 'bg-slate-100 text-slate-600'}`}>
                {Number(item.approved) === 1 ? 'approved' : 'belum approved'}
              </span>
            </div>
          ))}
        </div>
      </section>
        </div>
      </details>

      {selectedRaw && (
        <CenteredModal
          title={`Koreksi ${selectedRaw.raw_worker_no || 'tanpa ID'} - ${selectedRaw.attendance_date}`}
          subtitle={`${selectedRaw.source_sheet} row ${selectedRaw.source_row} | ${selectedRaw.punch_status} | raw tidak akan diubah`}
          onClose={() => setSelectedRaw(null)}
          footer={(
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setSelectedRaw(null)} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Tutup</button>
              {selectedRaw.correction_id && ['draft', 'rejected'].includes(selectedRaw.correction_status) && <button type="button" onClick={cancelCorrection} className="rounded-md border border-red-200 px-4 py-2 text-sm font-semibold text-red-600">Batalkan</button>}
              {(!selectedRaw.correction_status || ['draft', 'rejected'].includes(selectedRaw.correction_status)) && (
                <>
                  <button type="button" onClick={() => saveCorrection(false)} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Simpan Draft</button>
                  <button type="button" onClick={() => saveCorrection(true)} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Simpan & Submit</button>
                </>
              )}
              {selectedRaw.correction_status === 'submitted' && (
                <>
                  <button type="button" onClick={() => decideCorrection('reject')} className="rounded-md border border-red-200 px-4 py-2 text-sm font-semibold text-red-600">Reject</button>
                  <button type="button" onClick={() => decideCorrection('approve')} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Approve</button>
                </>
              )}
            </div>
          )}
        >
          <div className="space-y-5 p-6">
            <div className="grid gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 sm:grid-cols-3">
              <div><p className="text-xs font-bold uppercase text-amber-800">Raw IN</p><p className="mt-1 font-bold">{timeShort(selectedRaw.raw_clock_in) || '-'}</p></div>
              <div><p className="text-xs font-bold uppercase text-amber-800">Raw OUT</p><p className="mt-1 font-bold">{timeShort(selectedRaw.raw_clock_out) || '-'}</p></div>
              <div><p className="text-xs font-bold uppercase text-amber-800">Status</p><p className="mt-1 font-bold">{selectedRaw.punch_status}</p></div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-2 md:col-span-2"><span className="text-sm font-semibold">Mapping tenaga</span><select className="rounded-md border border-line px-3 py-2 text-sm" value={correctionForm.worker_id} onChange={(event) => setCorrectionForm((current) => ({ ...current, worker_id: event.target.value }))}><option value="">Pilih tenaga</option>{workers.map((worker) => <option key={worker.id} value={worker.id}>{worker.worker_no} - {worker.name}</option>)}</select></label>
              <label className="grid gap-2"><span className="text-sm font-semibold">Revisi mulai</span><input type="time" step="1" className="rounded-md border border-line px-3 py-2 text-sm" value={correctionForm.revised_clock_in} onChange={(event) => setCorrectionForm((current) => ({ ...current, revised_clock_in: event.target.value }))} /></label>
              <label className="grid gap-2"><span className="text-sm font-semibold">Revisi selesai</span><input type="time" step="1" className="rounded-md border border-line px-3 py-2 text-sm" value={correctionForm.revised_clock_out} onChange={(event) => setCorrectionForm((current) => ({ ...current, revised_clock_out: event.target.value }))} /></label>
              <label className="flex items-center gap-2 rounded-md border border-line px-3 py-3 text-sm font-semibold"><input type="checkbox" checked={correctionForm.end_next_day} onChange={(event) => setCorrectionForm((current) => ({ ...current, end_next_day: event.target.checked }))} /> Selesai hari berikutnya</label>
              <label className="grid gap-2"><span className="text-sm font-semibold">Sumber biaya</span><select className="rounded-md border border-line px-3 py-2 text-sm" value={correctionForm.funding_source} onChange={(event) => setCorrectionForm((current) => ({ ...current, funding_source: event.target.value }))}><option>CKB</option><option>CAR</option><option>AGENCY</option><option>LAINNYA</option></select></label>
              <label className="grid gap-2"><span className="text-sm font-semibold">Jam dibayar</span><input type="number" min="0.5" step="0.5" className="rounded-md border border-line px-3 py-2 text-sm" value={correctionForm.paid_hours} onChange={(event) => setCorrectionForm((current) => ({ ...current, paid_hours: event.target.value }))} placeholder="Kosong = maksimal 4 jam" /></label>
              <label className="grid gap-2"><span className="text-sm font-semibold">Actual hours</span><input readOnly className="rounded-md border border-line bg-slate-50 px-3 py-2 text-sm" value={selectedRaw.actual_hours || 'Dihitung saat disimpan'} /></label>
              <label className="grid gap-2 md:col-span-2"><span className="text-sm font-semibold">Alasan override batas 4 jam</span><textarea className="min-h-20 rounded-md border border-line px-3 py-2 text-sm" value={correctionForm.limit_override_reason} onChange={(event) => setCorrectionForm((current) => ({ ...current, limit_override_reason: event.target.value }))} placeholder="Wajib jika jam dibayar lebih dari 4 jam. Contoh: penugasan khusus disetujui direksi." /></label>
              <label className="grid gap-2 md:col-span-2"><span className="text-sm font-semibold">Alasan koreksi *</span><textarea className="min-h-20 rounded-md border border-line px-3 py-2 text-sm" value={correctionForm.reason} onChange={(event) => setCorrectionForm((current) => ({ ...current, reason: event.target.value }))} placeholder="Contoh: raw OUT kosong, waktu disesuaikan berdasarkan surat tugas." /></label>
              <label className="grid gap-2 md:col-span-2"><span className="text-sm font-semibold">Alasan lembur</span><input className="rounded-md border border-line px-3 py-2 text-sm" value={correctionForm.overtime_reason} onChange={(event) => setCorrectionForm((current) => ({ ...current, overtime_reason: event.target.value }))} placeholder="Contoh: membantu rumah duka direksi" /></label>
              <label className="grid gap-2 md:col-span-2"><span className="text-sm font-semibold">Referensi bukti</span><input className="rounded-md border border-line px-3 py-2 text-sm" value={correctionForm.evidence_reference} onChange={(event) => setCorrectionForm((current) => ({ ...current, evidence_reference: event.target.value }))} placeholder="Nomor surat tugas, lokasi file, atau catatan bukti" /></label>
            </div>
            {selectedRaw.correction_id && (
              <div className="rounded-md border border-line p-4">
                <p className="font-bold">Audit revisi ({correctionRevisions.length})</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {correctionRevisions.map((revision) => <div key={revision.id} className="rounded-md bg-slate-50 p-3 text-xs"><p className="font-bold">#{revision.revision_no} {revision.action}</p><p className="mt-1 text-muted">{revision.user_name || '-'} | {formatDateTime(revision.created_at)}</p></div>)}
                </div>
              </div>
            )}
          </div>
        </CenteredModal>
      )}
    </div>
  )
}

const emptyOvertimeRuleForm = {
  source_rule_id: '',
  position: 'DRIVER',
  start_hour: '17:00:00',
  end_hour: '23:59:59',
  delay_start_hour: 0,
  first_hours_limit: 1,
  first_multiplier: 1.5,
  next_hours_limit: 3,
  next_multiplier: 2,
  extra_flat_rate: 10000,
  max_daily_hours: 4,
  max_weekly_hours: 18,
  holiday_multiplier: 2,
  transport: 10000,
  min_hour_transport: 3,
  min_hour_transport_holiday: 4,
  status: 'aktif',
  notes: '',
}

const numericOvertimeFields = [
  'delay_start_hour',
  'first_hours_limit',
  'first_multiplier',
  'next_hours_limit',
  'next_multiplier',
  'extra_flat_rate',
  'max_daily_hours',
  'max_weekly_hours',
  'holiday_multiplier',
  'transport',
  'min_hour_transport',
  'min_hour_transport_holiday',
]

function timeShort(value) {
  return String(value || '').slice(0, 5)
}

function OutsourceHolidayCalendarPage() {
  const [holidays, setHolidays] = useState([])
  const [holidayForm, setHolidayForm] = useState({ holiday_date: '', name: '', holiday_type: 'company', applies_to_overtime: true, source: 'Kebijakan perusahaan' })
  const [holidayMessage, setHolidayMessage] = useState('')

  useEffect(() => {
    apiRequest('/outsource/holidays').then((payload) => setHolidays(payload.data ?? [])).catch((error) => setHolidayMessage(error.message))
  }, [])

  async function saveHoliday(event) {
    event.preventDefault()
    setHolidayMessage('Menyimpan kalender libur...')
    try {
      const result = await apiRequest('/outsource/holidays', { method: 'POST', body: JSON.stringify(holidayForm) })
      const payload = await apiRequest('/outsource/holidays')
      setHolidays(payload.data)
      setHolidayForm({ holiday_date: '', name: '', holiday_type: 'company', applies_to_overtime: true, source: 'Kebijakan perusahaan' })
      setHolidayMessage(result.message)
    } catch (error) { setHolidayMessage(error.message) }
  }

  async function toggleHolidayOvertime(holiday) {
    setHolidayMessage('Memperbarui pemakaian multiplier hari libur...')
    try {
      await apiRequest('/outsource/holidays', { method: 'POST', body: JSON.stringify({ ...holiday, applies_to_overtime: !Number(holiday.applies_to_overtime) }) })
      setHolidays((current) => current.map((item) => (item.id === holiday.id ? { ...item, applies_to_overtime: Number(holiday.applies_to_overtime) ? 0 : 1 } : item)))
      setHolidayMessage('Status multiplier hari libur diperbarui.')
    } catch (error) { setHolidayMessage(error.message) }
  }

  return <div className="space-y-4"><section className="kt-card p-6"><p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Setup Outsource</p><h1 className="mt-1 text-3xl font-bold">Master Kalender Libur</h1><p className="mt-2 text-sm text-muted">Kelola libur nasional, cuti bersama, dan kebijakan libur perusahaan untuk multiplier lembur.</p></section><section className="kt-card p-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-2xl font-bold">Kalender Indonesia 2026</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-muted">Libur nasional resmi aktif otomatis. Cuti bersama dicatat tetapi default tidak aktif sampai perusahaan menetapkannya.</p></div><div className="flex gap-2"><span className="kt-badge bg-green-50 text-brand-green">{holidays.filter((item) => Number(item.applies_to_overtime)).length} aktif</span><span className="kt-badge bg-amber-50 text-amber-700">{holidays.filter((item) => item.holiday_type === 'joint_leave').length} cuti bersama</span></div></div>
    {holidayMessage && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{holidayMessage}</p>}
    <form className="mt-5 grid gap-3 lg:grid-cols-[170px_1fr_180px_180px_auto]" onSubmit={saveHoliday}><input type="date" required className="rounded-md border border-line px-3 py-2 text-sm" value={holidayForm.holiday_date} onChange={(event) => setHolidayForm((current) => ({ ...current, holiday_date: event.target.value }))} /><input required className="rounded-md border border-line px-3 py-2 text-sm" placeholder="Nama hari libur perusahaan" value={holidayForm.name} onChange={(event) => setHolidayForm((current) => ({ ...current, name: event.target.value }))} /><select className="rounded-md border border-line px-3 py-2 text-sm" value={holidayForm.holiday_type} onChange={(event) => setHolidayForm((current) => ({ ...current, holiday_type: event.target.value }))}><option value="national">Libur Nasional</option><option value="joint_leave">Cuti Bersama</option><option value="company">Libur Perusahaan</option></select><label className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm font-semibold"><input type="checkbox" checked={holidayForm.applies_to_overtime} onChange={(event) => setHolidayForm((current) => ({ ...current, applies_to_overtime: event.target.checked }))} /> Pakai multiplier</label><button type="submit" className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Simpan</button></form>
    <div className="mt-5 overflow-auto rounded-md border border-line"><table className="min-w-[900px] w-full text-left text-sm"><thead className="bg-slate-100 text-xs uppercase tracking-wide text-muted"><tr><th className="px-3 py-3">Tanggal</th><th className="px-3 py-3">Nama</th><th className="px-3 py-3">Jenis</th><th className="px-3 py-3">Sumber</th><th className="px-3 py-3 text-right">Multiplier lembur</th></tr></thead><tbody>{holidays.map((holiday) => <tr key={holiday.id} className="border-t border-line odd:bg-white even:bg-slate-50/70"><td className="px-3 py-3 font-semibold">{formatDate(holiday.holiday_date)}</td><td className="px-3 py-3">{holiday.name}</td><td className="px-3 py-3"><span className={`kt-badge ${holiday.holiday_type === 'national' ? 'bg-green-50 text-brand-green' : holiday.holiday_type === 'joint_leave' ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-brand-blue'}`}>{holiday.holiday_type === 'national' ? 'Libur Nasional' : holiday.holiday_type === 'joint_leave' ? 'Cuti Bersama' : 'Perusahaan'}</span></td><td className="px-3 py-3 text-xs text-muted">{holiday.source}</td><td className="px-3 py-3 text-right"><button type="button" onClick={() => toggleHolidayOvertime(holiday)} className={`rounded-md border px-3 py-2 text-xs font-semibold ${Number(holiday.applies_to_overtime) ? 'border-green-200 bg-green-50 text-brand-green' : 'border-line text-muted'}`}>{Number(holiday.applies_to_overtime) ? 'Aktif' : 'Tidak aktif'}</button></td></tr>)}</tbody></table></div>
  </section></div>
}

function OutsourceOvertimeRulesPage({ rules, setRules }) {
  const [editingId, setEditingId] = useState(null)
  const [ruleFormOpen, setRuleFormOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [query, setQuery] = useState('')
  const [form, setForm] = useState(emptyOvertimeRuleForm)
  const filteredRules = rules.filter((item) => `${item.position} ${item.start_hour} ${item.end_hour}`.toLowerCase().includes(query.toLowerCase()))
  const positions = [...new Set(rules.map((item) => item.position))].filter(Boolean)
  const activeRules = rules.filter((item) => item.status === 'aktif')

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function normalizeRulePayload() {
    return Object.fromEntries(
      Object.entries(form).map(([key, value]) => {
        if (key === 'source_rule_id') {
          return [key, value === '' ? null : Number(value)]
        }
        if (numericOvertimeFields.includes(key)) {
          return [key, value === '' ? null : Number(value)]
        }

        return [key, value]
      }),
    )
  }

  function startEdit(rule) {
    setEditingId(rule.id)
    setMessage('')
    setForm({
      ...emptyOvertimeRuleForm,
      ...rule,
      source_rule_id: rule.source_rule_id ?? '',
      start_hour: timeShort(rule.start_hour),
      end_hour: timeShort(rule.end_hour),
      min_hour_transport: rule.min_hour_transport ?? '',
      notes: rule.notes ?? '',
    })
    setRuleFormOpen(true)
  }

  function resetForm() {
    setEditingId(null)
    setMessage('')
    setForm(emptyOvertimeRuleForm)
  }

  function startCreate() {
    resetForm()
    setRuleFormOpen(true)
  }

  function closeRuleForm() {
    setRuleFormOpen(false)
    setEditingId(null)
  }

  async function saveRule(event) {
    event.preventDefault()
    setMessage(editingId ? 'Memperbarui aturan lembur...' : 'Menyimpan aturan lembur...')
    const payload = normalizeRulePayload()

    try {
      const result = await apiRequest(editingId ? `/outsource/overtime-rules/${editingId}` : '/outsource/overtime-rules', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })
      const nextRule = { ...payload, id: editingId ?? result.id }

      if (editingId) {
        setRules((current) => current.map((item) => (item.id === editingId ? { ...item, ...nextRule } : item)))
        setMessage('Aturan lembur berhasil diperbarui.')
        closeRuleForm()
        return
      }

      setRules((current) => [nextRule, ...current])
      setMessage('Aturan lembur berhasil ditambahkan.')
      closeRuleForm()
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function deactivateRule(id) {
    setMessage('Menonaktifkan aturan lembur...')
    try {
      await apiRequest(`/outsource/overtime-rules/${id}`, { method: 'DELETE' })
      setRules((current) => current.map((item) => (item.id === id ? { ...item, status: 'nonaktif' } : item)))
      setMessage('Aturan lembur berhasil dinonaktifkan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Fase 7 - Lembur</p>
            <h1 className="mt-2 text-3xl font-bold">Aturan Lembur Outsource</h1>
            <p className="mt-3 max-w-3xl leading-7 text-muted">
              Tampilan ini memindahkan struktur `ckbpayroll.overtime_rules` ke CKB2026. Semua kolom penting dari rule lama
              ditampilkan agar formula stored procedure tidak hilang saat modul lembur dilanjutkan.
            </p>
          </div>
          <span className="kt-badge bg-green-50 text-brand-green">{activeRules.length} rule aktif</span>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          ['Total rule', rules.length, ClipboardList],
          ['Posisi', positions.length, Users],
          ['Batas harian', `${Math.max(...rules.map((item) => Number(item.max_daily_hours || 0)), 0)} jam`, ShieldCheck],
          ['Batas mingguan', `${Math.max(...rules.map((item) => Number(item.max_weekly_hours || 0)), 0)} jam`, CircleDollarSign],
        ].map(([label, value, Icon]) => (
          <article key={label} className="kt-card-hover p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">{label}</p>
              <span className="kt-icon-box"><Icon className="h-5 w-5" /></span>
            </div>
            <p className="mt-4 text-2xl font-bold">{value}</p>
          </article>
        ))}
      </div>

      <div className="space-y-4">
        {ruleFormOpen && (
        <CenteredModal title={editingId ? 'Edit aturan lembur' : 'Tambah aturan lembur'} subtitle="Atur window, multiplier, batas jam, dan komponen transport." onClose={closeRuleForm} maxWidth="max-w-5xl">
        <section className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Rule editor</p>
              <h2 className="mt-1 text-2xl font-bold">{editingId ? 'Edit aturan lembur' : 'Tambah aturan lembur'}</h2>
            </div>
          </div>
          {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
          <form className="mt-6 grid gap-4" onSubmit={saveRule}>
            <div className="grid gap-4 md:grid-cols-3">
              <label className="grid gap-2">
                <span className="text-sm font-semibold">Source rule ID</span>
                <input className="rounded-md border border-line px-4 py-3" inputMode="numeric" value={form.source_rule_id} onChange={(event) => updateForm('source_rule_id', event.target.value)} />
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-semibold">Posisi</span>
                <input className="rounded-md border border-line px-4 py-3 uppercase" value={form.position} onChange={(event) => updateForm('position', event.target.value.toUpperCase())} />
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-semibold">Status</span>
                <select className="rounded-md border border-line px-4 py-3" value={form.status} onChange={(event) => updateForm('status', event.target.value)}>
                  {['aktif', 'nonaktif'].map((status) => <option key={status}>{status}</option>)}
                </select>
              </label>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <label className="grid gap-2">
                <span className="text-sm font-semibold">Mulai lembur</span>
                <input type="time" className="rounded-md border border-line px-4 py-3" value={timeShort(form.start_hour)} onChange={(event) => updateForm('start_hour', event.target.value)} />
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-semibold">Selesai window</span>
                <input type="time" className="rounded-md border border-line px-4 py-3" value={timeShort(form.end_hour)} onChange={(event) => updateForm('end_hour', event.target.value)} />
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-semibold">Delay start</span>
                <input className="rounded-md border border-line px-4 py-3" inputMode="numeric" value={form.delay_start_hour} onChange={(event) => updateForm('delay_start_hour', event.target.value)} />
              </label>
            </div>
            <div className="grid gap-4 md:grid-cols-4">
              {[
                ['first_hours_limit', 'Limit jam pertama'],
                ['first_multiplier', 'Multiplier pertama'],
                ['next_hours_limit', 'Limit jam berikut'],
                ['next_multiplier', 'Multiplier berikut'],
              ].map(([field, label]) => (
                <label key={field} className="grid gap-2">
                  <span className="text-sm font-semibold">{label}</span>
                  <input className="rounded-md border border-line px-4 py-3" inputMode="decimal" value={form[field]} onChange={(event) => updateForm(field, event.target.value)} />
                </label>
              ))}
            </div>
            <div className="grid gap-4 md:grid-cols-4">
              {[
                ['extra_flat_rate', 'Flat rate ekstra'],
                ['max_daily_hours', 'Maks harian'],
                ['max_weekly_hours', 'Maks mingguan'],
                ['holiday_multiplier', 'Multiplier libur'],
              ].map(([field, label]) => (
                <label key={field} className="grid gap-2">
                  <span className="text-sm font-semibold">{label}</span>
                  <input className="rounded-md border border-line px-4 py-3" inputMode="decimal" value={form[field]} onChange={(event) => updateForm(field, event.target.value)} />
                </label>
              ))}
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                ['transport', 'Uang transport'],
                ['min_hour_transport', 'Minimal jam transport'],
                ['min_hour_transport_holiday', 'Minimal jam transport libur'],
              ].map(([field, label]) => (
                <label key={field} className="grid gap-2">
                  <span className="text-sm font-semibold">{label}</span>
                  <input className="rounded-md border border-line px-4 py-3" inputMode="decimal" value={form[field]} onChange={(event) => updateForm(field, event.target.value)} />
                </label>
              ))}
            </div>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Catatan</span>
              <textarea className="min-h-24 rounded-md border border-line px-4 py-3" value={form.notes} onChange={(event) => updateForm('notes', event.target.value)} />
            </label>
            <div className="flex justify-end gap-2 border-t border-line pt-4"><button type="button" onClick={closeRuleForm} className="inline-flex h-10 items-center rounded-md border border-line px-4 text-sm font-semibold">Batal</button><button className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-blue px-5 text-sm font-semibold text-white" type="submit"><Save className="h-4 w-4" />{editingId ? 'Update Aturan' : 'Tambah Aturan'}</button></div>
          </form>
        </section>
        </CenteredModal>
        )}

        <section className="kt-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Daftar rule</p>
              <h2 className="mt-1 text-2xl font-bold">{filteredRules.length} aturan lembur</h2>
            </div>
            <div className="flex flex-wrap gap-2"><label className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input aria-label="Cari aturan lembur" className="h-10 w-full rounded-md border border-line pl-9 pr-3 text-sm sm:w-64" placeholder="Cari posisi" value={query} onChange={(event) => setQuery(event.target.value)} /></label><button type="button" onClick={startCreate} className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-blue px-4 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Tambah aturan</button></div>
          </div>
          <div className="mt-5 overflow-hidden rounded-md border border-line">
            {filteredRules.map((item) => (
              <div key={item.id} className="grid gap-4 border-b border-line p-4 last:border-b-0 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold">{item.position}</p>
                    <span className="kt-badge bg-blue-50 text-brand-blue">{timeShort(item.start_hour)}-{timeShort(item.end_hour)}</span>
                    <span className={`kt-badge ${item.status === 'aktif' ? 'bg-green-50 text-brand-green' : 'bg-slate-100 text-slate-600'}`}>{item.status}</span>
                    {item.source_rule_id && <span className="kt-badge bg-amber-50 text-amber-700">old #{item.source_rule_id}</span>}
                  </div>
                  <p className="mt-2 text-sm text-muted">
                    {item.first_hours_limit} jam x {item.first_multiplier}, lanjut {item.next_hours_limit} jam x {item.next_multiplier}, libur x {item.holiday_multiplier}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Maks {item.max_daily_hours} jam/hari, {item.max_weekly_hours} jam/minggu, flat ekstra {formatCurrency(item.extra_flat_rate || 0)}, transport {formatCurrency(item.transport || 0)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line" type="button" aria-label="Edit aturan lembur" onClick={() => startEdit(item)}>
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line text-red-600" type="button" aria-label="Nonaktifkan aturan lembur" onClick={() => deactivateRule(item.id)}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Catatan stored procedure lama</p>
        <h2 className="mt-1 text-2xl font-bold">Rule yang harus dipertahankan saat kalkulasi lembur dibuat</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {[
            'Hitung lembur per bulan dan tahun, lalu hapus kalkulasi lama untuk periode yang sama sebelum generate ulang.',
            'Hari libur berasal dari weekend atau tabel holidays, lalu memakai holiday_multiplier.',
            'Jam pulang lintas tengah malam harus digeser ke tanggal berikutnya sebelum durasi dihitung.',
            'Durasi lembur dibulatkan ke 0,5 jam jika sisa menit minimal 30.',
            'Tarif per jam memakai gaji dasar dibagi 173.',
            'Batas harian, batas mingguan, flat rate ekstra, dan uang transport mengikuti rule posisi dan window jam.',
          ].map((item) => (
            <div key={item} className="rounded-md border border-line bg-slate-50 p-4 text-sm leading-6 text-muted">
              {item}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function AdminProductsPage({ products, categories, mutations, onRefresh, setProducts }) {
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const [editingProductId, setEditingProductId] = useState(null)
  const [productFormOpen, setProductFormOpen] = useState(false)
  const firstCategory = categories.find((item) => item.status === 'ACTIVE') ?? categories[0]
  const [form, setForm] = useState({
    sku: 'ALP-MTG',
    name: 'Buah Alpukat Mentega',
    category_id: firstCategory?.id ? String(firstCategory.id) : '',
    price: '28000',
    stock: '35',
    minimum_stock: '10',
    unit: 'kg',
    status: 'Tayang',
    is_active: '1',
    image: '/images/pasar-murah-ckb.jpg',
    description: 'Alpukat matang pilihan untuk anggota koperasi.',
  })
  const [stockForm, setStockForm] = useState({ product_id: '', mutation_type: 'IN', quantity: '', notes: '' })

  const filteredProducts = products.filter((item) => `${item.name} ${item.category} ${item.sku ?? ''}`.toLowerCase().includes(query.toLowerCase()))

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function resetProductForm() {
    setEditingProductId(null)
    setProductFormOpen(false)
    setForm({
      sku: '',
      name: '',
      category_id: firstCategory?.id ? String(firstCategory.id) : '',
      price: '',
      stock: '',
      minimum_stock: '5',
      unit: 'unit',
      status: 'Tayang',
      is_active: '1',
      image: '/images/pasar-murah-ckb.jpg',
      description: '',
    })
  }

  function startEditProduct(product) {
    setEditingProductId(product.id)
    setProductFormOpen(true)
    setMessage('')
    setForm({
      sku: product.sku ?? '',
      name: product.name,
      category_id: String(product.category_id ?? ''),
      price: String(Number(product.price)),
      stock: String(product.stock),
      minimum_stock: String(product.minimum_stock ?? 5),
      unit: product.unit,
      status: product.status,
      is_active: String(product.is_active ?? 1),
      image: product.image,
      description: product.description,
    })
  }

  async function handleProductUpload(event) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    setMessage('Mengupload gambar produk...')
    try {
      const result = await uploadImage(file)
      updateForm('image', result.path)
      setMessage(`Gambar produk berhasil diupload: ${result.path}`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function saveProduct(event) {
    event.preventDefault()
    setMessage(editingProductId ? 'Memperbarui produk...' : 'Menyimpan produk...')

    const payload = {
      ...form,
      price: Number(form.price) || 0,
      stock: Number(form.stock) || 0,
      minimum_stock: Number(form.minimum_stock) || 0,
      category_id: Number(form.category_id) || 0,
      is_active: Number(form.is_active),
    }

    try {
      await apiRequest(editingProductId ? `/products/${editingProductId}` : '/products', {
        method: editingProductId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })

      if (editingProductId) {
        await onRefresh()
        setProductFormOpen(false)
        setMessage('Produk berhasil diperbarui di MySQL.')
        return
      }

      await onRefresh()
      setProductFormOpen(false)
      setMessage('Produk berhasil disimpan ke MySQL.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function removeProduct(id) {
    setMessage('Menghapus produk...')
    try {
      await apiRequest(`/products/${id}`, { method: 'DELETE' })
      setProducts((current) => current.filter((item) => item.id !== id))
      await onRefresh()
      setMessage('Produk berhasil dinonaktifkan dari katalog.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function saveStockMutation(event) {
    event.preventDefault()
    setMessage('Menyimpan mutasi stok...')
    try {
      await apiRequest('/stock-mutations', {
        method: 'POST',
        body: JSON.stringify({ ...stockForm, product_id: Number(stockForm.product_id), quantity: Number(stockForm.quantity) }),
      })
      setStockForm({ product_id: '', mutation_type: 'IN', quantity: '', notes: '' })
      await onRefresh()
      setMessage('Mutasi stok berhasil disimpan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card overflow-hidden">
        <div className="grid gap-4 border-b border-line p-6 xl:grid-cols-[1fr_auto_auto] xl:items-center">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Katalog</p>
            <h2 className="mt-1 text-2xl font-bold">Daftar produk koperasi</h2>
          </div>
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              aria-label="Cari produk"
              className="w-full rounded-md border border-line py-3 pl-9 pr-3 text-sm xl:w-72"
              placeholder="Cari produk"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <button type="button" onClick={() => { resetProductForm(); setProductFormOpen(true) }} className="rounded-md bg-brand-blue px-4 py-3 text-sm font-semibold text-white">Tambah Produk</button>
        </div>
        {message && <p className="m-6 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
        <SortableDataGrid
          rows={filteredProducts}
          empty="Belum ada produk sesuai filter."
          minWidth="1120px"
          columns={[
            {
              key: 'name',
              label: 'Produk',
              render: (item) => (
                <div className="flex items-center gap-3">
                  <img src={publicUrl(item.image)} alt={item.name} className="h-12 w-12 rounded-md object-cover ring-1 ring-line" />
                  <div>
                    <p className="font-bold text-blue-950">{item.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{item.sku || '-'} | {item.category}</p>
                  </div>
                </div>
              ),
            },
            { key: 'price', label: 'Harga', align: 'right', render: (item) => <span className="font-bold text-blue-950">{formatCurrency(item.price)}</span> },
            { key: 'stock', label: 'Stok', align: 'right', render: (item) => <span className={Number(item.stock) <= Number(item.minimum_stock ?? 0) ? 'font-bold text-red-600' : 'font-bold text-blue-950'}>{item.stock} {item.unit}</span> },
            { key: 'minimum_stock', label: 'Min', align: 'right', render: (item) => item.minimum_stock ?? 5 },
            { key: 'status', label: 'Status', render: (item) => <span className={`rounded-md px-3 py-1 text-xs font-bold ${item.status === 'Tayang' && Number(item.is_active ?? 1) === 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{Number(item.is_active ?? 1) === 1 ? item.status : 'Nonaktif'}</span> },
            {
              key: 'actions',
              label: 'Aksi',
              sortable: false,
              align: 'right',
              render: (item) => (
                <div className="flex justify-end gap-2">
                  <button className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-white hover:bg-slate-50" type="button" aria-label="Edit produk" onClick={() => startEditProduct(item)}>
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50" type="button" aria-label="Hapus produk" onClick={() => removeProduct(item.id)}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </section>

      {productFormOpen && (
        <CenteredModal
          title={editingProductId ? 'Edit produk koperasi' : 'Tambah produk koperasi'}
          onClose={resetProductForm}
          maxWidth="max-w-4xl"
          footer={(
            <div className="flex justify-end gap-2">
              <button type="button" onClick={resetProductForm} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Batal</button>
              <button type="submit" form="product-form" className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">{editingProductId ? 'Update Produk' : 'Tambah Produk'}</button>
            </div>
          )}
        >
        <form id="product-form" className="grid gap-4 p-6" onSubmit={saveProduct}>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">SKU</span>
            <input className="rounded-md border border-line px-4 py-3" value={form.sku} onChange={(event) => updateForm('sku', event.target.value.toUpperCase())} placeholder="Kode produk opsional" />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Nama produk</span>
            <input className="rounded-md border border-line px-4 py-3" value={form.name} onChange={(event) => updateForm('name', event.target.value)} />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Kategori</span>
              <select className="rounded-md border border-line px-4 py-3" value={form.category_id} onChange={(event) => updateForm('category_id', event.target.value)}>
                <option value="">Pilih kategori</option>
                {categories.filter((item) => item.status === 'ACTIVE').map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Status</span>
              <select className="rounded-md border border-line px-4 py-3" value={form.status} onChange={(event) => updateForm('status', event.target.value)}>
                <option>Tayang</option>
                <option>Draft</option>
              </select>
            </label>
          </div>
          <label className="flex items-center gap-3 rounded-md border border-line px-4 py-3 text-sm font-semibold">
            <input type="checkbox" checked={form.is_active === '1'} onChange={(event) => updateForm('is_active', event.target.checked ? '1' : '0')} />
            Aktif di katalog
          </label>
          <div className="grid gap-4 md:grid-cols-4">
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Harga</span>
              <input className="rounded-md border border-line px-4 py-3" inputMode="numeric" value={form.price} onChange={(event) => updateForm('price', event.target.value)} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Stok</span>
              <input className="rounded-md border border-line px-4 py-3" inputMode="numeric" value={form.stock} onChange={(event) => updateForm('stock', event.target.value)} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Stok minimum</span>
              <input className="rounded-md border border-line px-4 py-3" inputMode="numeric" value={form.minimum_stock} onChange={(event) => updateForm('minimum_stock', event.target.value)} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Satuan</span>
              <input className="rounded-md border border-line px-4 py-3" value={form.unit} onChange={(event) => updateForm('unit', event.target.value)} />
            </label>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Deskripsi</span>
            <textarea className="min-h-28 rounded-md border border-line px-4 py-3" value={form.description} onChange={(event) => updateForm('description', event.target.value)} />
          </label>
          <div className="grid gap-4 md:grid-cols-[160px_1fr] md:items-end">
            <div className="overflow-hidden rounded-md border border-line bg-slate-100">
              <img src={publicUrl(form.image || '/images/pasar-murah-ckb.jpg')} alt="Preview produk" className="h-36 w-full object-cover" />
            </div>
            <div className="grid gap-3">
              <label className="grid gap-2">
                <span className="text-sm font-semibold">Path gambar produk</span>
                <input
                  className="rounded-md border border-line px-4 py-3"
                  value={form.image}
                  onChange={(event) => updateForm('image', event.target.value)}
                  placeholder="/uploads/produk.jpg"
                />
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-semibold">Upload gambar produk</span>
                <input
                  aria-label="Upload gambar produk"
                  type="file"
                  accept="image/*"
                  onChange={handleProductUpload}
                  className="rounded-md border border-dashed border-line bg-slate-50 px-4 py-3 text-sm"
                />
              </label>
            </div>
          </div>
        </form>
        </CenteredModal>
      )}

      <section className="rounded-md border border-line bg-white p-6 shadow-sm">
        <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Mutasi stok</p>
            <h2 className="mt-1 text-2xl font-bold">Input stok masuk atau keluar</h2>
            <form className="mt-5 grid gap-4" onSubmit={saveStockMutation}>
              <label className="grid gap-2">
                <span className="text-sm font-semibold text-blue-950">Produk</span>
                <select className="rounded-md border border-line px-4 py-3" value={stockForm.product_id} onChange={(event) => setStockForm((current) => ({ ...current, product_id: event.target.value }))}>
                  <option value="">Pilih produk</option>
                  {products.map((item) => (
                    <option key={item.id} value={item.id}>{item.name} - stok {item.stock}</option>
                  ))}
                </select>
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-2">
                  <span className="text-sm font-semibold text-blue-950">Jenis mutasi</span>
                  <select className="rounded-md border border-line px-4 py-3" value={stockForm.mutation_type} onChange={(event) => setStockForm((current) => ({ ...current, mutation_type: event.target.value }))}>
                    <option value="IN">Stok masuk</option>
                    <option value="OUT">Stok keluar</option>
                    <option value="ADJUSTMENT">Adjustment tambah</option>
                  </select>
                </label>
                <label className="grid gap-2">
                  <span className="text-sm font-semibold text-blue-950">Jumlah</span>
                  <input className="rounded-md border border-line px-4 py-3" inputMode="numeric" value={stockForm.quantity} onChange={(event) => setStockForm((current) => ({ ...current, quantity: event.target.value }))} />
                </label>
              </div>
              <label className="grid gap-2">
                <span className="text-sm font-semibold text-blue-950">Catatan</span>
                <input className="rounded-md border border-line px-4 py-3" placeholder="Opsional" value={stockForm.notes} onChange={(event) => setStockForm((current) => ({ ...current, notes: event.target.value }))} />
              </label>
              <button className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-blue px-5 py-3 font-semibold text-white" type="submit">
                <Save className="h-5 w-5" />
                Simpan Mutasi
              </button>
            </form>
          </div>
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Riwayat terakhir</p>
            <div className="mt-5 overflow-hidden rounded-md border border-line">
              {mutations.slice(0, 8).map((item) => (
                <div key={item.id} className="grid gap-2 border-b border-line p-4 text-sm last:border-b-0 md:grid-cols-[1fr_auto]">
                  <div>
                    <p className="font-bold">{item.product_name}</p>
                    <p className="text-muted">{item.mutation_type} {item.quantity} | {item.stock_before} ke {item.stock_after}</p>
                  </div>
                  <p className="text-muted">{item.notes}</p>
                </div>
              ))}
              {mutations.length === 0 && <p className="p-4 text-sm text-muted">Belum ada mutasi stok.</p>}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

function defaultPeriodMonth() {
  return new Date().toISOString().slice(0, 7)
}

const DEFAULT_OUTSOURCE_TAX_SETTINGS = {
  bpjs_kes_percent: 1,
  bpjs_tk_percent: 2,
  pph21_percent: 5,
  ptkp_tk0: 54000000,
  ptkp_k0: 58500000,
  ptkp_child: 4500000,
  ptkp_max_children: 3,
  notes: '',
}

function OutsourcePayrollPage() {
  const [period, setPeriod] = useState(defaultPeriodMonth())
  const [summaries, setSummaries] = useState([])
  const [payrolls, setPayrolls] = useState([])
  const [billings, setBillings] = useState([])
  const [workers, setWorkers] = useState([])
  const [payComponents, setPayComponents] = useState([])
  const [employeeSalaries, setEmployeeSalaries] = useState([])
  const [taxLogs, setTaxLogs] = useState([])
  const [taxForm, setTaxForm] = useState(DEFAULT_OUTSOURCE_TAX_SETTINGS)
  const [componentImportRows, setComponentImportRows] = useState([])
  const [salaryImportRows, setSalaryImportRows] = useState([])
  const [componentForm, setComponentForm] = useState({ code: '', name: '', type: 'earning', default_amount: 0, taxable: 0, bpjs: 0, status: 'aktif' })
  const [salaryForm, setSalaryForm] = useState({ worker_id: '', pay_component_id: '', amount: 0, type: 'earning', effective_date: new Date().toISOString().slice(0, 10), notes: '' })
  const [selectedSlip, setSelectedSlip] = useState(null)
  const [message, setMessage] = useState('')

  async function loadData(targetPeriod = period) {
    const [summaryPayload, payrollPayload, billingPayload, workersPayload, componentsPayload, salariesPayload, taxSettingsPayload, taxLogsPayload] = await Promise.all([
      apiRequest(`/outsource/overtime-summaries?period=${targetPeriod}`),
      apiRequest(`/outsource/payrolls?period=${targetPeriod}`),
      apiRequest('/outsource/billings'),
      apiRequest('/outsource/workers'),
      apiRequest('/outsource/pay-components'),
      apiRequest('/outsource/employee-salaries'),
      apiRequest('/outsource/payroll-tax-settings'),
      apiRequest(`/outsource/tax-logs?period=${targetPeriod}`),
    ])
    setSummaries(summaryPayload.data)
    setPayrolls(payrollPayload.data)
    setBillings(billingPayload.data)
    setWorkers(workersPayload.data)
    setPayComponents(componentsPayload.data)
    setEmployeeSalaries(salariesPayload.data)
    setTaxForm({ ...DEFAULT_OUTSOURCE_TAX_SETTINGS, ...taxSettingsPayload.data })
    setTaxLogs(taxLogsPayload.data)
  }

  useEffect(() => {
    let active = true

    async function boot() {
      try {
        const [summaryPayload, payrollPayload, billingPayload, workersPayload, componentsPayload, salariesPayload, taxSettingsPayload, taxLogsPayload] = await Promise.all([
          apiRequest(`/outsource/overtime-summaries?period=${period}`),
          apiRequest(`/outsource/payrolls?period=${period}`),
          apiRequest('/outsource/billings'),
          apiRequest('/outsource/workers'),
          apiRequest('/outsource/pay-components'),
          apiRequest('/outsource/employee-salaries'),
          apiRequest('/outsource/payroll-tax-settings'),
          apiRequest(`/outsource/tax-logs?period=${period}`),
        ])
        if (active) {
          setSummaries(summaryPayload.data)
          setPayrolls(payrollPayload.data)
          setBillings(billingPayload.data)
          setWorkers(workersPayload.data)
          setPayComponents(componentsPayload.data)
          setEmployeeSalaries(salariesPayload.data)
          setTaxForm({ ...DEFAULT_OUTSOURCE_TAX_SETTINGS, ...taxSettingsPayload.data })
          setTaxLogs(taxLogsPayload.data)
        }
      } catch (error) {
        if (active) {
          setMessage(error.message)
        }
      }
    }

    boot()

    return () => {
      active = false
    }
  }, [period])

  async function runGenerateOvertime() {
    setMessage('Generate lembur berjalan...')
    try {
      const result = await apiRequest('/outsource/overtimes/generate', {
        method: 'POST',
        body: JSON.stringify({ period_month: period }),
      })
      await loadData()
      setMessage(`${result.message} Generated: ${result.data.generated}, skipped: ${result.data.skipped}.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function runGeneratePayroll() {
    setMessage('Generate payroll berjalan...')
    try {
      const result = await apiRequest('/outsource/payrolls/generate', {
        method: 'POST',
        body: JSON.stringify({ period_month: period }),
      })
      await loadData()
      setMessage(`${result.message} ${result.data.generated} payroll dibuat/diperbarui.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function runGenerateBilling() {
    setMessage('Generate tagihan berjalan...')
    try {
      const result = await apiRequest('/outsource/billings/generate', {
        method: 'POST',
        body: JSON.stringify({ period_month: period }),
      })
      await loadData()
      setMessage(`${result.message} Total ${formatCurrency(result.data.total_amount)}.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function openSlip(payrollId) {
    setMessage('Mengambil detail slip...')
    try {
      const payload = await apiRequest(`/outsource/payrolls/${payrollId}/details`)
      setSelectedSlip(payload.data)
      setMessage('')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function exportPayrolls() {
    setMessage('Menyiapkan export payroll...')
    try {
      await downloadApiFile(`/outsource/payrolls/export?period=${period}`, `rekap-payroll-outsource-${period}.csv`)
      setMessage('Export payroll selesai.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function exportBillings() {
    setMessage('Menyiapkan export tagihan...')
    try {
      await downloadApiFile('/outsource/billings/export', 'tagihan-jasa-outsource.csv')
      setMessage('Export tagihan selesai.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function exportSelectedSlip() {
    if (!selectedSlip) {
      return
    }
    setMessage('Menyiapkan export slip...')
    try {
      await downloadApiFile(`/outsource/payrolls/${selectedSlip.payroll.id}/details/export`, `slip-gaji-${selectedSlip.payroll.payroll_no}.csv`)
      setMessage('Export slip selesai.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function savePayComponent(event) {
    event.preventDefault()
    setMessage('Menyimpan komponen payroll...')
    try {
      const result = await apiRequest('/outsource/pay-components', {
        method: 'POST',
        body: JSON.stringify(componentForm),
      })
      await loadData()
      setComponentForm({ code: '', name: '', type: 'earning', default_amount: 0, taxable: 0, bpjs: 0, status: 'aktif' })
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function saveEmployeeSalary(event) {
    event.preventDefault()
    setMessage('Menyimpan komponen gaji tenaga...')
    try {
      const result = await apiRequest('/outsource/employee-salaries', {
        method: 'POST',
        body: JSON.stringify(salaryForm),
      })
      await loadData()
      setSalaryForm((current) => ({ ...current, amount: 0, notes: '' }))
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function deleteEmployeeSalary(id) {
    setMessage('Menghapus komponen gaji tenaga...')
    try {
      const result = await apiRequest(`/outsource/employee-salaries/${id}`, { method: 'DELETE' })
      await loadData()
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function exportPayComponents() {
    setMessage('Menyiapkan export komponen payroll...')
    try {
      await downloadApiFile('/outsource/pay-components/export', 'komponen-payroll-outsource.csv')
      setMessage('Export komponen payroll selesai.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function exportEmployeeSalaries() {
    setMessage('Menyiapkan export komponen gaji tenaga...')
    try {
      await downloadApiFile('/outsource/employee-salaries/export', 'employee-salaries-outsource.csv')
      setMessage('Export komponen gaji tenaga selesai.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function handleComponentImportFile(event) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }
    try {
      const parsedRows = await parseImportFile(file)
      setComponentImportRows(parsedRows)
      setMessage(`${parsedRows.length} baris komponen payroll dari ${file.name} siap diimport.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function importPayComponents() {
    if (componentImportRows.length === 0) {
      setMessage('Pilih file komponen payroll terlebih dahulu.')
      return
    }
    setMessage('Mengimport komponen payroll...')
    try {
      const result = await apiRequest('/outsource/pay-components/import', {
        method: 'POST',
        body: JSON.stringify({ rows: componentImportRows }),
      })
      await loadData()
      setComponentImportRows([])
      setMessage(`${result.message} Sukses ${result.data.success_rows}, gagal ${result.data.failed_rows}.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function handleSalaryImportFile(event) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }
    try {
      const parsedRows = await parseImportFile(file)
      setSalaryImportRows(parsedRows)
      setMessage(`${parsedRows.length} baris komponen gaji dari ${file.name} siap diimport.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function importEmployeeSalaries() {
    if (salaryImportRows.length === 0) {
      setMessage('Pilih file komponen gaji tenaga terlebih dahulu.')
      return
    }
    setMessage('Mengimport komponen gaji tenaga...')
    try {
      const result = await apiRequest('/outsource/employee-salaries/import', {
        method: 'POST',
        body: JSON.stringify({ rows: salaryImportRows }),
      })
      await loadData()
      setSalaryImportRows([])
      setMessage(`${result.message} Sukses ${result.data.success_rows}, gagal ${result.data.failed_rows}.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function saveTaxSettings(event) {
    event.preventDefault()
    setMessage('Menyimpan setting BPJS dan PPh21...')
    try {
      const result = await apiRequest('/outsource/payroll-tax-settings', {
        method: 'PUT',
        body: JSON.stringify(taxForm),
      })
      setTaxForm({ ...DEFAULT_OUTSOURCE_TAX_SETTINGS, ...result.data })
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function exportTaxLogs() {
    setMessage('Menyiapkan export log PPh21...')
    try {
      await downloadApiFile(`/outsource/tax-logs/export?period=${period}`, `log-pph21-outsource-${period}.csv`)
      setMessage('Export log PPh21 selesai.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function updatePayrollStatus(payrollId, status) {
    setMessage('Memperbarui status payroll...')
    try {
      const result = await apiRequest(`/outsource/payrolls/${payrollId}/status`, {
        method: 'POST',
        body: JSON.stringify({ status, notes: `Set ${status} dari halaman payroll.` }),
      })
      await loadData()
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function updateBillingStatus(billingId, status) {
    setMessage('Memperbarui status tagihan...')
    try {
      const result = await apiRequest(`/outsource/billings/${billingId}/status`, {
        method: 'POST',
        body: JSON.stringify({ status, notes: `Set ${status} dari halaman payroll.` }),
      })
      await loadData()
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function submitOutsourceApproval(documentType, documentId) {
    setMessage('Mengajukan dokumen ke approval bertingkat...')
    try {
      const result = await apiRequest('/outsource/approvals/submit', {
        method: 'POST',
        body: JSON.stringify({ document_type: documentType, document_id: documentId, notes: `Diajukan dari halaman payroll periode ${period}.` }),
      })
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  const activeBilling = billings.find((item) => item.period_month === period)
  const totalPayroll = payrolls.reduce((sum, item) => sum + Number(item.net_salary || 0), 0)
  const totalTaxDeduction = payrolls.reduce((sum, item) => sum + Number(item.bpjs_kes || 0) + Number(item.bpjs_tk || 0) + Number(item.pph21 || 0), 0)
  const activeComponents = payComponents.filter((item) => item.status === 'aktif')

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Fase 7 - Payroll</p>
            <h1 className="mt-2 text-3xl font-bold">Payroll dan Tagihan Jasa Outsource</h1>
            <p className="mt-3 max-w-3xl leading-7 text-muted">
              Jalur ini menyambungkan absensi, lembur, summary, payroll detail, slip gaji, dan billing jasa seperti modul lama CKBSYS.
            </p>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Periode</span>
            <input type="month" className="rounded-md border border-line px-4 py-3" value={period} onChange={(event) => setPeriod(event.target.value)} />
          </label>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          ['Summary lembur', summaries.length, CircleDollarSign],
          ['Payroll', payrolls.length, FileText],
          ['Total net salary', formatCurrency(totalPayroll), WalletCards],
          ['Potongan pajak/BPJS', formatCurrency(totalTaxDeduction), ShieldCheck],
          ['Billing periode', activeBilling ? formatCurrency(activeBilling.total_amount) : '-', ClipboardList],
        ].map(([label, value, Icon]) => (
          <article key={label} className="kt-card-hover p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">{label}</p>
              <span className="kt-icon-box"><Icon className="h-5 w-5" /></span>
            </div>
            <p className="mt-4 text-2xl font-bold">{value}</p>
          </article>
        ))}
      </div>

      <section className="kt-card p-6">
        <div className="flex flex-wrap gap-3">
          <button type="button" className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-3 text-sm font-semibold" onClick={runGenerateOvertime}>
            <CircleDollarSign className="h-4 w-4" />
            Generate Lembur
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-md bg-brand-blue px-4 py-3 text-sm font-semibold text-white" onClick={runGeneratePayroll}>
            <FileText className="h-4 w-4" />
            Generate Payroll
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-3 text-sm font-semibold" onClick={runGenerateBilling}>
            <ClipboardList className="h-4 w-4" />
            Generate Tagihan
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-3 text-sm font-semibold" onClick={exportPayrolls}>
            <FileText className="h-4 w-4" />
            Export Payroll
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-3 text-sm font-semibold" onClick={exportTaxLogs}>
            <FileText className="h-4 w-4" />
            Export PPh21
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-3 text-sm font-semibold" onClick={() => openApiPrint(`/outsource/payrolls/print?period=${period}`)}>
            <FileText className="h-4 w-4" />
            Print Payroll
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-3 text-sm font-semibold" onClick={exportBillings}>
            <FileText className="h-4 w-4" />
            Export Tagihan
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-3 text-sm font-semibold" onClick={() => openApiPrint(`/outsource/billings/print?period=${period}`)}>
            <FileText className="h-4 w-4" />
            Print Tagihan
          </button>
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>

      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">BPJS dan PPh21</p>
            <h2 className="mt-1 text-2xl font-bold">Setting potongan payroll outsource</h2>
          </div>
          <span className="kt-badge bg-blue-50 text-brand-blue">{taxLogs.length} log periode {period}</span>
        </div>
        <form className="mt-5 grid gap-4" onSubmit={saveTaxSettings}>
          <div className="grid gap-3 md:grid-cols-3">
            <label className="grid gap-2 text-sm font-semibold">
              BPJS Kesehatan (%)
              <input className="rounded-md border border-line px-4 py-3 text-sm" inputMode="decimal" value={taxForm.bpjs_kes_percent} onChange={(event) => setTaxForm((current) => ({ ...current, bpjs_kes_percent: Number(event.target.value) || 0 }))} />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              BPJS TK (%)
              <input className="rounded-md border border-line px-4 py-3 text-sm" inputMode="decimal" value={taxForm.bpjs_tk_percent} onChange={(event) => setTaxForm((current) => ({ ...current, bpjs_tk_percent: Number(event.target.value) || 0 }))} />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              PPh21 (%)
              <input className="rounded-md border border-line px-4 py-3 text-sm" inputMode="decimal" value={taxForm.pph21_percent} onChange={(event) => setTaxForm((current) => ({ ...current, pph21_percent: Number(event.target.value) || 0 }))} />
            </label>
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            <label className="grid gap-2 text-sm font-semibold">
              PTKP TK/0
              <input className="rounded-md border border-line px-4 py-3 text-sm" inputMode="decimal" value={taxForm.ptkp_tk0} onChange={(event) => setTaxForm((current) => ({ ...current, ptkp_tk0: Number(event.target.value) || 0 }))} />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              PTKP K/0
              <input className="rounded-md border border-line px-4 py-3 text-sm" inputMode="decimal" value={taxForm.ptkp_k0} onChange={(event) => setTaxForm((current) => ({ ...current, ptkp_k0: Number(event.target.value) || 0 }))} />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              PTKP Anak
              <input className="rounded-md border border-line px-4 py-3 text-sm" inputMode="decimal" value={taxForm.ptkp_child} onChange={(event) => setTaxForm((current) => ({ ...current, ptkp_child: Number(event.target.value) || 0 }))} />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              Max Anak
              <input className="rounded-md border border-line px-4 py-3 text-sm" inputMode="numeric" value={taxForm.ptkp_max_children} onChange={(event) => setTaxForm((current) => ({ ...current, ptkp_max_children: Number(event.target.value) || 0 }))} />
            </label>
          </div>
          <textarea className="min-h-20 rounded-md border border-line px-4 py-3 text-sm" placeholder="Catatan kebijakan payroll" value={taxForm.notes || ''} onChange={(event) => setTaxForm((current) => ({ ...current, notes: event.target.value }))} />
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-blue px-4 py-3 text-sm font-semibold text-white">
            <Save className="h-4 w-4" />
            Simpan Setting
          </button>
        </form>
        <div className="mt-5 max-h-72 overflow-auto rounded-md border border-line">
          {taxLogs.slice(0, 8).map((item) => (
            <div key={item.id} className="grid gap-2 border-b border-line p-3 text-sm last:border-b-0 md:grid-cols-[1fr_1fr]">
              <div>
                <p className="font-bold">{item.worker_name}</p>
                <p className="text-muted">{item.worker_no} | {item.marital_status || 'TK'} | anak {item.children || 0}</p>
              </div>
              <div className="text-muted md:text-right">
                <p>BPJS {formatCurrency(Number(item.bpjs_kes || 0) + Number(item.bpjs_tk || 0))}</p>
                <p>PPh21 <span className="font-semibold text-ink">{formatCurrency(item.pph21_amount)}</span></p>
              </div>
            </div>
          ))}
          {taxLogs.length === 0 && <p className="p-4 text-sm text-muted">Log PPh21 akan muncul setelah payroll digenerate.</p>}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="kt-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Pay components</p>
              <h2 className="mt-1 text-2xl font-bold">Master komponen payroll</h2>
            </div>
            <button type="button" onClick={exportPayComponents} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Export</button>
          </div>
          <form className="mt-5 grid gap-3" onSubmit={savePayComponent}>
            <div className="grid gap-3 md:grid-cols-2">
              <input className="rounded-md border border-line px-4 py-3 text-sm uppercase" placeholder="Kode" value={componentForm.code} onChange={(event) => setComponentForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))} />
              <input className="rounded-md border border-line px-4 py-3 text-sm" placeholder="Nama komponen" value={componentForm.name} onChange={(event) => setComponentForm((current) => ({ ...current, name: event.target.value }))} />
            </div>
            <div className="grid gap-3 md:grid-cols-4">
              <select className="rounded-md border border-line px-4 py-3 text-sm" value={componentForm.type} onChange={(event) => setComponentForm((current) => ({ ...current, type: event.target.value }))}>
                <option value="earning">earning</option>
                <option value="deduction">deduction</option>
              </select>
              <input className="rounded-md border border-line px-4 py-3 text-sm" inputMode="decimal" placeholder="Default" value={componentForm.default_amount} onChange={(event) => setComponentForm((current) => ({ ...current, default_amount: Number(event.target.value) || 0 }))} />
              <label className="flex items-center gap-2 rounded-md border border-line px-4 py-3 text-sm"><input type="checkbox" checked={Boolean(componentForm.taxable)} onChange={(event) => setComponentForm((current) => ({ ...current, taxable: event.target.checked ? 1 : 0 }))} /> Tax</label>
              <label className="flex items-center gap-2 rounded-md border border-line px-4 py-3 text-sm"><input type="checkbox" checked={Boolean(componentForm.bpjs)} onChange={(event) => setComponentForm((current) => ({ ...current, bpjs: event.target.checked ? 1 : 0 }))} /> BPJS</label>
            </div>
            <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-blue px-4 py-3 text-sm font-semibold text-white">
              <Save className="h-4 w-4" />
              Tambah Komponen
            </button>
          </form>
          <div className="mt-5 grid gap-3 rounded-md border border-line p-4 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="text-sm font-bold">Import XLSX/CSV komponen</p>
              <p className="mt-1 text-xs text-muted">Kolom: code, name, type, default_amount, taxable, bpjs, status.</p>
              {componentImportRows.length > 0 && <p className="mt-2 text-sm font-semibold text-brand-blue">{componentImportRows.length} baris siap diimport.</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <input type="file" accept=".xlsx,.xls,.csv,.txt,.tsv,text/csv,text/tab-separated-values" className="max-w-60 rounded-md border border-line px-3 py-2 text-sm" onChange={handleComponentImportFile} />
              <button type="button" onClick={importPayComponents} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Import</button>
            </div>
          </div>
          <div className="mt-5 max-h-80 overflow-auto rounded-md border border-line">
            {payComponents.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 border-b border-line p-3 text-sm last:border-b-0">
                <div>
                  <p className="font-bold">{item.code} - {item.name}</p>
                  <p className="text-muted">{item.type} | taxable {Number(item.taxable) === 1 ? 'ya' : 'tidak'} | bpjs {Number(item.bpjs) === 1 ? 'ya' : 'tidak'}</p>
                </div>
                <span className={`kt-badge ${item.status === 'aktif' ? 'bg-green-50 text-brand-green' : 'bg-slate-100 text-muted'}`}>{item.status}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="kt-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Employee salaries</p>
              <h2 className="mt-1 text-2xl font-bold">Komponen gaji per tenaga</h2>
            </div>
            <button type="button" onClick={exportEmployeeSalaries} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Export</button>
          </div>
          <form className="mt-5 grid gap-3" onSubmit={saveEmployeeSalary}>
            <div className="grid gap-3 md:grid-cols-2">
              <select className="rounded-md border border-line px-4 py-3 text-sm" value={salaryForm.worker_id} onChange={(event) => setSalaryForm((current) => ({ ...current, worker_id: event.target.value }))}>
                <option value="">Pilih tenaga</option>
                {workers.map((worker) => <option key={worker.id} value={worker.id}>{worker.worker_no} - {worker.name}</option>)}
              </select>
              <select className="rounded-md border border-line px-4 py-3 text-sm" value={salaryForm.pay_component_id} onChange={(event) => {
                const component = payComponents.find((item) => String(item.id) === event.target.value)
                setSalaryForm((current) => ({ ...current, pay_component_id: event.target.value, type: component?.type ?? current.type }))
              }}>
                <option value="">Pilih komponen</option>
                {activeComponents.map((component) => <option key={component.id} value={component.id}>{component.code} - {component.name}</option>)}
              </select>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <input className="rounded-md border border-line px-4 py-3 text-sm" inputMode="decimal" placeholder="Nominal" value={salaryForm.amount} onChange={(event) => setSalaryForm((current) => ({ ...current, amount: Number(event.target.value) || 0 }))} />
              <select className="rounded-md border border-line px-4 py-3 text-sm" value={salaryForm.type} onChange={(event) => setSalaryForm((current) => ({ ...current, type: event.target.value }))}>
                <option value="earning">earning</option>
                <option value="deduction">deduction</option>
              </select>
              <input type="date" className="rounded-md border border-line px-4 py-3 text-sm" value={salaryForm.effective_date} onChange={(event) => setSalaryForm((current) => ({ ...current, effective_date: event.target.value }))} />
            </div>
            <input className="rounded-md border border-line px-4 py-3 text-sm" placeholder="Catatan" value={salaryForm.notes} onChange={(event) => setSalaryForm((current) => ({ ...current, notes: event.target.value }))} />
            <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-blue px-4 py-3 text-sm font-semibold text-white">
              <Save className="h-4 w-4" />
              Tambah Komponen Gaji
            </button>
          </form>
          <div className="mt-5 grid gap-3 rounded-md border border-line p-4 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="text-sm font-bold">Import XLSX/CSV gaji tenaga</p>
              <p className="mt-1 text-xs text-muted">Kolom: worker_no/name, component_code, amount, type, effective_date, notes.</p>
              {salaryImportRows.length > 0 && <p className="mt-2 text-sm font-semibold text-brand-blue">{salaryImportRows.length} baris siap diimport.</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <input type="file" accept=".xlsx,.xls,.csv,.txt,.tsv,text/csv,text/tab-separated-values" className="max-w-60 rounded-md border border-line px-3 py-2 text-sm" onChange={handleSalaryImportFile} />
              <button type="button" onClick={importEmployeeSalaries} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Import</button>
            </div>
          </div>
          <div className="mt-5 max-h-80 overflow-auto rounded-md border border-line">
            {employeeSalaries.map((item) => (
              <div key={item.id} className="grid gap-3 border-b border-line p-3 text-sm last:border-b-0 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <p className="font-bold">{item.worker_name}</p>
                  <p className="text-muted">{item.component_code} - {item.component_name} | {item.type} | {formatCurrency(item.amount)}</p>
                  <p className="text-xs text-muted">{item.effective_date || '-'} | {item.notes || '-'}</p>
                </div>
                <button type="button" onClick={() => deleteEmployeeSalary(item.id)} className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line text-red-600" aria-label="Hapus komponen gaji">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="kt-card p-6">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Daftar payroll</p>
            <h2 className="mt-1 text-2xl font-bold">{payrolls.length} payroll periode {period}</h2>
          </div>
          <div className="mt-5 overflow-hidden rounded-md border border-line">
            {payrolls.map((item) => (
              <div key={item.id} className="grid gap-3 border-b border-line p-4 last:border-b-0 lg:grid-cols-[1fr_1fr_auto] lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold">{item.worker_name}</p>
                    <span className="kt-badge bg-blue-50 text-brand-blue">{item.status}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">{item.worker_no} - {item.position || '-'}</p>
                </div>
                <div className="text-sm text-muted">
                  <p>Gaji pokok: <span className="font-semibold text-ink">{formatCurrency(item.salary_base)}</span></p>
                  <p>Lembur: <span className="font-semibold text-ink">{formatCurrency(item.overtime_amount)}</span></p>
                  <p>BPJS/PPh21: <span className="font-semibold text-red-600">{formatCurrency(Number(item.bpjs_kes || 0) + Number(item.bpjs_tk || 0) + Number(item.pph21 || 0))}</span></p>
                  <p>Net: <span className="font-semibold text-brand-green">{formatCurrency(item.net_salary)}</span></p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="inline-flex items-center justify-center gap-2 rounded-md border border-line px-3 py-2 text-sm font-semibold" onClick={() => openSlip(item.id)}>
                    <Eye className="h-4 w-4" />
                    Slip
                  </button>
                  {item.status === 'draft' && <button type="button" className="rounded-md border border-line px-3 py-2 text-sm font-semibold text-brand-blue" onClick={() => submitOutsourceApproval('payroll', item.id)}>Ajukan Approval</button>}
                  {item.status === 'draft' && <button type="button" className="rounded-md border border-line px-3 py-2 text-sm font-semibold text-brand-green" onClick={() => updatePayrollStatus(item.id, 'approved')}>Approve</button>}
                  {item.status === 'approved' && <button type="button" className="rounded-md border border-line px-3 py-2 text-sm font-semibold text-brand-blue" onClick={() => updatePayrollStatus(item.id, 'paid')}>Paid</button>}
                  {item.status !== 'void' && <button type="button" className="rounded-md border border-line px-3 py-2 text-sm font-semibold text-red-600" onClick={() => updatePayrollStatus(item.id, 'void')}>Void</button>}
                </div>
              </div>
            ))}
            {payrolls.length === 0 && <p className="p-4 text-sm text-muted">Belum ada payroll untuk periode ini.</p>}
          </div>
        </section>

        <section className="kt-card p-6">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Slip gaji</p>
            <h2 className="mt-1 text-2xl font-bold">{selectedSlip ? selectedSlip.payroll.worker_name : 'Pilih payroll'}</h2>
          </div>
          {selectedSlip ? (
            <div className="mt-5 space-y-4">
              <button type="button" onClick={exportSelectedSlip} className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-2 text-sm font-semibold">
                <FileText className="h-4 w-4" />
                Export Slip
              </button>
              <button type="button" onClick={() => openApiPrint(`/outsource/payrolls/${selectedSlip.payroll.id}/details/print`)} className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-2 text-sm font-semibold">
                <FileText className="h-4 w-4" />
                Print Slip
              </button>
              <div className="rounded-md border border-line p-4 text-sm">
                <p className="font-bold">{selectedSlip.payroll.payroll_no}</p>
                <p className="mt-1 text-muted">{selectedSlip.payroll.period_month} - {formatDate(selectedSlip.payroll.salary_date)}</p>
              </div>
              <div className="overflow-hidden rounded-md border border-line">
                {selectedSlip.details.map((detail) => (
                  <div key={`${detail.component_code}-${detail.amount}`} className="flex items-center justify-between border-b border-line px-4 py-3 text-sm last:border-b-0">
                    <span>{detail.component_name}</span>
                    <span className={detail.component_type === 'deduction' ? 'font-semibold text-red-600' : 'font-semibold text-ink'}>
                      {formatCurrency(detail.amount)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="rounded-md bg-green-50 p-4">
                <p className="text-sm font-semibold text-brand-green">Net salary</p>
                <p className="mt-1 text-2xl font-bold text-brand-green">{formatCurrency(selectedSlip.payroll.net_salary)}</p>
              </div>
            </div>
          ) : (
            <p className="mt-5 text-sm text-muted">Detail slip akan muncul setelah tombol Slip diklik.</p>
          )}
        </section>
      </div>

      {activeBilling && (
        <section className="kt-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Status tagihan</p>
              <h2 className="mt-1 text-2xl font-bold">{activeBilling.billing_no}</h2>
              <p className="mt-2 text-sm text-muted">Status {activeBilling.status} | Total {formatCurrency(activeBilling.total_amount)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeBilling.status === 'draft' && <button type="button" className="rounded-md border border-line px-4 py-2 text-sm font-semibold" onClick={() => updateBillingStatus(activeBilling.id, 'sent')}>Kirim</button>}
              {activeBilling.status === 'draft' && <button type="button" className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-brand-blue" onClick={() => submitOutsourceApproval('billing', activeBilling.id)}>Ajukan Approval</button>}
              {activeBilling.status === 'sent' && <button type="button" className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-brand-green" onClick={() => updateBillingStatus(activeBilling.id, 'paid')}>Paid</button>}
              {activeBilling.status !== 'void' && <button type="button" className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-red-600" onClick={() => updateBillingStatus(activeBilling.id, 'void')}>Void</button>}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

function OutsourceApprovalPage({ currentUser }) {
  const [period, setPeriod] = useState(defaultPeriodMonth())
  const [approvals, setApprovals] = useState([])
  const [notes, setNotes] = useState({})
  const [selectedApproval, setSelectedApproval] = useState(null)
  const [message, setMessage] = useState('')

  async function loadApprovals(targetPeriod = period) {
    const payload = await apiRequest(`/outsource/approvals?period=${targetPeriod}`)
    setApprovals(payload.data)
  }

  useEffect(() => {
    let active = true

    async function boot() {
      try {
        const payload = await apiRequest(`/outsource/approvals?period=${period}`)
        if (active) {
          setApprovals(payload.data)
        }
      } catch (error) {
        if (active) {
          setMessage(error.message)
        }
      }
    }

    boot()

    return () => {
      active = false
    }
  }, [period])

  async function decideApproval(item, action) {
    setMessage(action === 'approve' ? 'Memproses approval outsource...' : 'Menolak approval outsource...')
    try {
      const result = await apiRequest(`/outsource/approvals/${item.id}/decision`, {
        method: 'PUT',
        body: JSON.stringify({ action, notes: notes[item.id] ?? '' }),
      })
      await loadApprovals()
      setSelectedApproval(null)
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  const pendingCount = approvals.filter((item) => item.status === 'PENDING').length
  const actionableCount = approvals.filter((item) => item.status === 'PENDING' && canApproveStage(currentUser?.role, item.current_stage)).length

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Fase 7 - Approval</p>
            <h1 className="mt-2 text-3xl font-bold">Approval Bertingkat Outsource</h1>
            <p className="mt-3 max-w-3xl leading-7 text-muted">
              Antrian ini memproses lembur, payroll, dan tagihan jasa lewat tahap Atasan, Pengurus, Comben, lalu Final Pengurus.
            </p>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Periode</span>
            <input type="month" className="rounded-md border border-line px-4 py-3" value={period} onChange={(event) => setPeriod(event.target.value)} />
          </label>
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          ['Request periode', approvals.length, ClipboardList],
          ['Menunggu approval', pendingCount, ShieldCheck],
          ['Bisa diproses role ini', actionableCount, BadgeCheck],
        ].map(([label, value, Icon]) => (
          <article key={label} className="kt-card-hover p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">{label}</p>
              <span className="kt-icon-box"><Icon className="h-5 w-5" /></span>
            </div>
            <p className="mt-4 text-2xl font-bold">{value}</p>
          </article>
        ))}
      </div>

      <section className="kt-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Antrian dokumen</p>
            <h2 className="mt-1 text-2xl font-bold">{approvals.length} request approval</h2>
          </div>
          <button type="button" onClick={() => loadApprovals()} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Refresh</button>
        </div>
        <div className="mt-5 -mx-6">
          <SortableDataGrid
            rows={approvals}
            empty="Belum ada request approval untuk periode ini."
            minWidth="980px"
            columns={[
              { key: 'document_no', label: 'Dokumen', render: (item) => <span className="font-mono font-semibold text-blue-950">{item.document_no}</span> },
              { key: 'document_type', label: 'Tipe', render: (item) => <span className="rounded-md bg-blue-50 px-3 py-1 text-xs font-bold text-brand-blue">{item.document_type}</span> },
              { key: 'period_month', label: 'Periode' },
              { key: 'current_stage', label: 'Tahap', render: (item) => stageLabel(item.current_stage) },
              { key: 'status', label: 'Status', render: (item) => <span className={`rounded-md px-3 py-1 text-xs font-bold ${item.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : item.status === 'REJECTED' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>{item.status}</span> },
              { key: 'submitted_at', label: 'Diajukan', render: (item) => formatDateTime(item.submitted_at) },
              {
                key: 'actions',
                label: 'Aksi',
                sortable: false,
                align: 'right',
                render: (item) => {
                  const canAct = item.status === 'PENDING' && canApproveStage(currentUser?.role, item.current_stage)
                  return <button type="button" onClick={() => setSelectedApproval(item)} className={`${canAct ? 'bg-brand-blue text-white hover:bg-blue-800' : 'border border-line bg-white text-blue-950 hover:bg-slate-50'} rounded-md px-4 py-2 text-sm font-semibold`}>{canAct ? 'Proses' : 'Detail'}</button>
                },
              },
            ]}
          />
        </div>
      </section>
      {selectedApproval && (
        <CenteredModal
          title={selectedApproval.document_no}
          subtitle={`${selectedApproval.document_type} | periode ${selectedApproval.period_month} | tahap ${stageLabel(selectedApproval.current_stage)}`}
          onClose={() => setSelectedApproval(null)}
          footer={(
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSelectedApproval(null)} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Tutup</button>
              {selectedApproval.status === 'PENDING' && canApproveStage(currentUser?.role, selectedApproval.current_stage) && (
                <>
                  <button type="button" onClick={() => decideApproval(selectedApproval, 'reject')} className="rounded-md border border-red-200 px-4 py-2 text-sm font-semibold text-red-600">Reject</button>
                  <button type="button" onClick={() => decideApproval(selectedApproval, 'approve')} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Approve {stageLabel(selectedApproval.current_stage)}</button>
                </>
              )}
            </div>
          )}
        >
          <div className="space-y-4 p-6">
            <p className="rounded-md bg-slate-50 p-4 text-sm text-muted">{selectedApproval.notes || '-'}</p>
            <textarea className="min-h-28 w-full rounded-md border border-line px-3 py-2 text-sm" placeholder="Catatan keputusan" value={notes[selectedApproval.id] ?? ''} onChange={(event) => setNotes((current) => ({ ...current, [selectedApproval.id]: event.target.value }))} />
            <div className="grid gap-2 md:grid-cols-4">
              {(selectedApproval.steps ?? []).map((step) => (
                <div key={`${selectedApproval.id}-${step.stage}`} className="rounded-md border border-line p-3 text-sm">
                  <p className="font-bold">{step.stage_label}</p>
                  <p className={step.status === 'APPROVED' ? 'text-brand-green' : step.status === 'REJECTED' ? 'text-red-600' : 'text-muted'}>{step.status}</p>
                  <p className="mt-1 text-xs text-muted">{step.approver_name || '-'} {step.acted_at ? `| ${formatDateTime(step.acted_at)}` : ''}</p>
                </div>
              ))}
            </div>
          </div>
        </CenteredModal>
      )}
    </div>
  )
}

function OutsourceReportsPage() {
  const [period, setPeriod] = useState(defaultPeriodMonth())
  const [overtimes, setOvertimes] = useState([])
  const [summaries, setSummaries] = useState([])
  const [payrolls, setPayrolls] = useState([])
  const [billings, setBillings] = useState([])
  const [overtimeReview, setOvertimeReview] = useState(null)
  const [selectedOvertimeIds, setSelectedOvertimeIds] = useState([])
  const [message, setMessage] = useState('')

  async function loadReportData(targetPeriod = period) {
    const [overtimePayload, summaryPayload, payrollPayload, billingPayload, reviewPayload] = await Promise.all([
      apiRequest(`/outsource/overtimes?period=${targetPeriod}`),
      apiRequest(`/outsource/overtime-summaries?period=${targetPeriod}`),
      apiRequest(`/outsource/payrolls?period=${targetPeriod}`),
      apiRequest('/outsource/billings'),
      apiRequest(`/outsource/overtime-review?period=${targetPeriod}`),
    ])
    setOvertimes(overtimePayload.data)
    setSummaries(summaryPayload.data)
    setPayrolls(payrollPayload.data)
    setBillings(billingPayload.data)
    setOvertimeReview(reviewPayload.data)
    setSelectedOvertimeIds([])
  }

  useEffect(() => {
    let active = true

    async function boot() {
      try {
        const [overtimePayload, summaryPayload, payrollPayload, billingPayload, reviewPayload] = await Promise.all([
          apiRequest(`/outsource/overtimes?period=${period}`),
          apiRequest(`/outsource/overtime-summaries?period=${period}`),
          apiRequest(`/outsource/payrolls?period=${period}`),
          apiRequest('/outsource/billings'),
          apiRequest(`/outsource/overtime-review?period=${period}`),
        ])
        if (active) {
          setOvertimes(overtimePayload.data)
          setSummaries(summaryPayload.data)
          setPayrolls(payrollPayload.data)
          setBillings(billingPayload.data)
          setOvertimeReview(reviewPayload.data)
          setSelectedOvertimeIds([])
        }
      } catch (error) {
        if (active) {
          setMessage(error.message)
        }
      }
    }

    boot()

    return () => {
      active = false
    }
  }, [period])

  const totalOvertime = summaries.reduce((sum, item) => sum + Number(item.total_amount || 0), 0)
  const totalPayroll = payrolls.reduce((sum, item) => sum + Number(item.net_salary || 0), 0)
  const activeBilling = billings.find((item) => item.period_month === period)
  const expectedExcelOutput = period === '2025-06' ? june2025ExcelOutput : null
  const expectedCarPaidTotal = expectedExcelOutput?.recapRows.reduce((sum, item) => sum + item.paidByCar, 0) ?? 0
  const expectedCarBurdenTotal = expectedExcelOutput?.recapRows.reduce((sum, item) => sum + item.ckbBurden, 0) ?? 0
  const reviewBatch = overtimeReview?.batch
  const reviewRecipients = overtimeReview?.recipients ?? []
  const reviewDetails = overtimeReview?.details ?? []
  const reviewVariance = overtimeReview?.variance
  const reviewControl = overtimeReview?.control

  async function exportOvertimes() {
    setMessage('Menyiapkan export laporan lembur...')
    try {
      await downloadApiFile(`/outsource/overtimes/export?period=${period}`, `laporan-lembur-outsource-${period}.csv`)
      setMessage('Export laporan lembur selesai.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function exportOvertimeSummaries() {
    setMessage('Menyiapkan export summary lembur...')
    try {
      await downloadApiFile(`/outsource/overtime-summaries/export?period=${period}`, `summary-lembur-outsource-${period}.csv`)
      setMessage('Export summary lembur selesai.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  function toggleOvertimeSelection(id) {
    setSelectedOvertimeIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  async function updateSelectedOvertimes(status) {
    setMessage('Memperbarui status lembur...')
    try {
      const result = await apiRequest('/outsource/overtimes/status', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedOvertimeIds, status, notes: `Set ${status} dari laporan outsource.` }),
      })
      await loadReportData()
      setMessage(result.message)
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function submitSelectedOvertimeApprovals() {
    setMessage('Mengajukan lembur terpilih ke approval bertingkat...')
    try {
      const results = await Promise.all(selectedOvertimeIds.map((id) => apiRequest('/outsource/approvals/submit', {
        method: 'POST',
        body: JSON.stringify({ document_type: 'overtime', document_id: id, notes: `Diajukan dari laporan outsource periode ${period}.` }),
      })))
      setSelectedOvertimeIds([])
      setMessage(`${results.length} baris lembur berhasil diajukan ke approval.`)
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Fase 7 - Laporan</p>
            <h1 className="mt-2 text-3xl font-bold">Laporan Outsource</h1>
            <p className="mt-3 max-w-3xl leading-7 text-muted">
              Rekap ini menggantikan laporan lama seperti report lembur, rekap payroll, slip gaji, dan tagihan jasa dalam satu layar operasional.
            </p>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Periode</span>
            <input type="month" className="rounded-md border border-line px-4 py-3" value={period} onChange={(event) => setPeriod(event.target.value)} />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={exportOvertimes} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Export Detail Lembur</button>
          <button type="button" onClick={exportOvertimeSummaries} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Export Summary Lembur</button>
          <button type="button" onClick={() => openApiPrint(`/outsource/overtimes/print?period=${period}`)} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Print Lembur</button>
          {reviewBatch && <button type="button" onClick={() => openApiPrint(`/outsource/overtime-review/print?period=${period}`)} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Print Sesuai Excel</button>}
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          ['Baris lembur', overtimes.length, ClipboardList],
          ['Summary tenaga', summaries.length, Users],
          ['Total lembur', formatCurrency(totalOvertime), CircleDollarSign],
          ['Total payroll', formatCurrency(totalPayroll), WalletCards],
        ].map(([label, value, Icon]) => (
          <article key={label} className="kt-card-hover p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">{label}</p>
              <span className="kt-icon-box"><Icon className="h-5 w-5" /></span>
            </div>
            <p className="mt-4 text-2xl font-bold">{value}</p>
          </article>
        ))}
      </div>

      {reviewBatch && <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Golden review workbook</p>
            <h2 className="mt-1 text-2xl font-bold">Rekap Lembur CKB DM</h2>
            <p className="mt-2 text-sm text-muted">{reviewBatch.file_name} | {reviewBatch.recipient_count} penerima | {reviewBatch.detail_count} detail</p>
          </div>
          <span className="kt-badge bg-green-50 text-brand-green">Snapshot tervalidasi</span>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          {[
            ['Lembur', reviewBatch.overtime_total],
            ['Transport', reviewBatch.transport_total],
            ['Uang makan', reviewBatch.meal_total],
            ['Penyesuaian', reviewBatch.adjustment_total],
            ['Diterima', reviewBatch.accepted_total],
            ['CAR / CKB', `${formatCurrency(reviewBatch.car_total)} / ${formatCurrency(reviewBatch.ckb_total)}`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md border border-line p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">{label}</p>
              <p className="mt-2 text-lg font-bold">{typeof value === 'string' ? value : formatCurrency(value)}</p>
            </div>
          ))}
        </div>

        {reviewVariance && <div className={`mt-5 rounded-md border p-4 ${Number(reviewVariance.accepted_total) === 0 && Number(reviewVariance.detail_count) === 0 ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'}`}>
          <p className="font-bold">Rekonsiliasi hasil generate terhadap Excel</p>
          <p className="mt-1 text-sm text-muted">Selisih detail {reviewVariance.detail_count} | lembur {formatCurrency(reviewVariance.overtime_total)} | transport {formatCurrency(reviewVariance.transport_total)} | diterima {formatCurrency(reviewVariance.accepted_total)}</p>
        </div>}
        {Number(reviewControl?.unallocated_total || 0) !== 0 && <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">Catatan workbook: {formatCurrency(reviewControl.unallocated_total)} belum dialokasikan pada kolom CAR/CKB di baris penerima. Nilai ini tidak dibagi otomatis dan menunggu konfirmasi user.</p>}

        <div className="mt-6 overflow-auto rounded-md border border-line">
          <table className="min-w-[920px] w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted"><tr><th className="px-3 py-3">No</th><th className="px-3 py-3">Nama</th><th className="px-3 py-3">Bagian</th><th className="px-3 py-3 text-right">Lembur</th><th className="px-3 py-3 text-right">Makan + transport</th><th className="px-3 py-3 text-right">Penyesuaian</th><th className="px-3 py-3 text-right">Diterima</th><th className="px-3 py-3 text-right">CAR</th><th className="px-3 py-3 text-right">CKB</th></tr></thead>
            <tbody>{reviewRecipients.map((row) => <tr key={row.id} className="border-t border-line odd:bg-white even:bg-slate-50/60"><td className="px-3 py-3">{row.sequence_no}</td><td className="px-3 py-3 font-semibold">{row.source_name}</td><td className="px-3 py-3">{row.division || '-'}</td><td className="px-3 py-3 text-right">{formatCurrency(row.overtime_amount)}</td><td className="px-3 py-3 text-right">{formatCurrency(Number(row.meal_amount) + Number(row.transport_amount))}</td><td className="px-3 py-3 text-right">{formatCurrency(row.adjustment_amount)}</td><td className="px-3 py-3 text-right font-bold">{formatCurrency(row.accepted_amount)}</td><td className="px-3 py-3 text-right">{formatCurrency(row.car_amount)}</td><td className="px-3 py-3 text-right">{formatCurrency(row.ckb_amount)}</td></tr>)}</tbody>
          </table>
        </div>

        <div className="mt-6 overflow-auto rounded-md border border-line">
          <table className="min-w-[1000px] w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted"><tr><th className="px-3 py-3">Sheet / row</th><th className="px-3 py-3">ID</th><th className="px-3 py-3">Nama</th><th className="px-3 py-3">Tanggal</th><th className="px-3 py-3">Jam</th><th className="px-3 py-3 text-right">Actual</th><th className="px-3 py-3 text-right">Dibayar</th><th className="px-3 py-3 text-right">1,5</th><th className="px-3 py-3 text-right">2</th><th className="px-3 py-3 text-right">Koef</th><th className="px-3 py-3 text-right">Makan</th></tr></thead>
            <tbody>{reviewDetails.slice(0, 160).map((row) => <tr key={row.id} className="border-t border-line odd:bg-white even:bg-slate-50/60"><td className="px-3 py-3 text-xs text-muted">{row.source_sheet} / {row.source_row}</td><td className="px-3 py-3">{row.raw_worker_no || '-'}</td><td className="px-3 py-3 font-semibold">{row.source_name}</td><td className="px-3 py-3">{row.overtime_date || '-'}</td><td className="px-3 py-3">{row.start_time || '-'} - {row.end_time || '-'}</td><td className="px-3 py-3 text-right">{row.actual_hours ?? '-'}</td><td className="px-3 py-3 text-right">{row.paid_hours ?? '-'}</td><td className="px-3 py-3 text-right">{row.first_hours ?? '-'}</td><td className="px-3 py-3 text-right">{row.next_hours ?? '-'}</td><td className="px-3 py-3 text-right font-bold">{row.coefficient ?? '-'}</td><td className="px-3 py-3 text-right">{formatCurrency(row.meal_amount)}</td></tr>)}</tbody>
          </table>
          {reviewDetails.length > 160 && <p className="border-t border-line p-3 text-sm text-muted">Menampilkan 160 dari {reviewDetails.length} detail. Gunakan Print Sesuai Excel untuk seluruh data.</p>}
        </div>
      </section>}

      {expectedExcelOutput && <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Output target Excel</p>
            <h2 className="mt-1 text-2xl font-bold">Rekap Lembur CKB DM</h2>
            <p className="mt-2 text-sm text-muted">
              {expectedExcelOutput.periodLabel} | {expectedExcelOutput.sourceFile} | {expectedExcelOutput.recapRows.length} rekap | {expectedExcelOutput.detailRows.length} detail
            </p>
          </div>
          <span className="kt-badge bg-green-50 text-brand-green">Data Excel Juni penuh</span>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-4">
          {[
            ['Total diterima', expectedExcelOutput.acceptedTotal],
            ['Permintaan dana', expectedExcelOutput.fundRequestTotal],
            ['Dibayar CAR', expectedCarPaidTotal],
            ['Beban CKB', expectedCarBurdenTotal],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md border border-line p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">{label}</p>
              <p className="mt-2 text-xl font-bold">{formatCurrency(value)}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 overflow-auto rounded-md border border-line">
          <table className="min-w-[960px] w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-3">No</th>
                <th className="px-3 py-3">Nama</th>
                <th className="px-3 py-3">No Rek</th>
                <th className="px-3 py-3">Bagian</th>
                <th className="px-3 py-3 text-right">Lembur</th>
                <th className="px-3 py-3 text-right">U Makan</th>
                <th className="px-3 py-3 text-right">Potongan</th>
                <th className="px-3 py-3 text-right">Diterima</th>
                <th className="px-3 py-3 text-right">Dibayar CAR</th>
                <th className="px-3 py-3 text-right">Beban CKB DM</th>
              </tr>
            </thead>
            <tbody>
              {expectedExcelOutput.recapRows.map((row) => (
                <tr key={row.no} className="border-t border-line">
                  <td className="px-3 py-3">{row.no}</td>
                  <td className="px-3 py-3 font-semibold">{row.name}</td>
                  <td className="px-3 py-3">{row.account}</td>
                  <td className="px-3 py-3">{row.division}</td>
                  <td className="px-3 py-3 text-right">{formatCurrency(row.overtime)}</td>
                  <td className="px-3 py-3 text-right">{formatCurrency(row.meal)}</td>
                  <td className="px-3 py-3 text-right text-red-600">{formatCurrency(row.adjustment)}</td>
                  <td className="px-3 py-3 text-right font-bold">{formatCurrency(row.received)}</td>
                  <td className="px-3 py-3 text-right">{formatCurrency(row.paidByCar)}</td>
                  <td className="px-3 py-3 text-right text-brand-blue">{formatCurrency(row.ckbBurden)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="overflow-auto rounded-md border border-line">
            <table className="min-w-[620px] w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-3">Permintaan Dana</th>
                  <th className="px-3 py-3 text-right">Lembur</th>
                  <th className="px-3 py-3 text-right">Makan</th>
                  <th className="px-3 py-3 text-right">Selisih</th>
                  <th className="px-3 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {expectedExcelOutput.fundRows.map((row) => (
                  <tr key={row.group} className="border-t border-line">
                    <td className="px-3 py-3 font-semibold">{row.group}</td>
                    <td className="px-3 py-3 text-right">{formatCurrency(row.overtime)}</td>
                    <td className="px-3 py-3 text-right">{formatCurrency(row.meal)}</td>
                    <td className="px-3 py-3 text-right text-red-600">{formatCurrency(row.adjustment)}</td>
                    <td className="px-3 py-3 text-right font-bold">{formatCurrency(row.total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-line bg-slate-50 font-bold">
                <tr>
                  <td className="px-3 py-3">Total</td>
                  <td className="px-3 py-3 text-right">{formatCurrency(expectedExcelOutput.fundRows.reduce((sum, row) => sum + row.overtime, 0))}</td>
                  <td className="px-3 py-3 text-right">{formatCurrency(expectedExcelOutput.fundRows.reduce((sum, row) => sum + row.meal, 0))}</td>
                  <td className="px-3 py-3 text-right text-red-600">{formatCurrency(expectedExcelOutput.fundRows.reduce((sum, row) => sum + row.adjustment, 0))}</td>
                  <td className="px-3 py-3 text-right text-brand-green">{formatCurrency(expectedExcelOutput.fundRequestTotal)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="overflow-auto rounded-md border border-line">
            <table className="min-w-[900px] w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-3">Sheet</th>
                  <th className="px-3 py-3">Nama</th>
                  <th className="px-3 py-3">Tanggal</th>
                  <th className="px-3 py-3">Hari</th>
                  <th className="px-3 py-3">Mulai</th>
                  <th className="px-3 py-3">Selesai</th>
                  <th className="px-3 py-3 text-right">Actual</th>
                  <th className="px-3 py-3 text-right">Dibayar</th>
                  <th className="px-3 py-3 text-right">1.5</th>
                  <th className="px-3 py-3 text-right">2</th>
                  <th className="px-3 py-3 text-right">Koef</th>
                  <th className="px-3 py-3 text-right">Makan</th>
                </tr>
              </thead>
              <tbody>
                {expectedExcelOutput.detailRows.map((row) => (
                  <tr key={`${row.sheet}-${row.row}`} className="border-t border-line">
                    <td className="px-3 py-3 text-xs text-muted">{row.sheet}</td>
                    <td className="px-3 py-3 font-semibold">{row.name}</td>
                    <td className="px-3 py-3">{row.date}</td>
                    <td className="px-3 py-3">{row.flag ? `${row.day} (${row.flag})` : row.day}</td>
                    <td className="px-3 py-3">{row.start}</td>
                    <td className="px-3 py-3">{row.end}</td>
                    <td className="px-3 py-3 text-right">{row.actualHours}</td>
                    <td className="px-3 py-3 text-right">{row.paidHours}</td>
                    <td className="px-3 py-3 text-right">{row.firstHours}</td>
                    <td className="px-3 py-3 text-right">{row.nextHours}</td>
                    <td className="px-3 py-3 text-right font-bold">{row.coefficient}</td>
                    <td className="px-3 py-3 text-right">{formatCurrency(row.meal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>}

      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Summary lembur</p>
        <div className="mt-5 overflow-hidden rounded-md border border-line">
          {summaries.map((item) => (
            <div key={item.id} className="grid gap-3 border-b border-line p-4 last:border-b-0 lg:grid-cols-[1fr_1fr_1fr]">
              <div>
                <p className="font-bold">{item.worker_name}</p>
                <p className="mt-1 text-sm text-muted">{item.worker_no} - {item.position || '-'}</p>
              </div>
              <p className="text-sm text-muted">{item.total_days} hari - {item.total_hours} jam</p>
              <p className="font-semibold text-brand-green">{formatCurrency(item.total_amount)}</p>
            </div>
          ))}
          {summaries.length === 0 && <p className="p-4 text-sm text-muted">Belum ada summary lembur untuk periode ini.</p>}
        </div>
      </section>

      <section className="kt-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Detail lembur</p>
            <h2 className="mt-1 text-2xl font-bold">{overtimes.length} baris lembur</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={selectedOvertimeIds.length === 0} onClick={submitSelectedOvertimeApprovals} className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-brand-blue disabled:opacity-50">Ajukan Approval</button>
            <button type="button" disabled={selectedOvertimeIds.length === 0} onClick={() => updateSelectedOvertimes('approved')} className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-brand-green disabled:opacity-50">Approve</button>
            <button type="button" disabled={selectedOvertimeIds.length === 0} onClick={() => updateSelectedOvertimes('rejected')} className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-red-600 disabled:opacity-50">Reject</button>
            <span className="self-center text-sm text-muted">{selectedOvertimeIds.length} dipilih</span>
          </div>
        </div>
        <div className="mt-5 overflow-hidden rounded-md border border-line">
          {overtimes.slice(0, 160).map((item) => (
            <div key={item.id} className="grid gap-3 border-b border-line p-4 text-sm last:border-b-0 lg:grid-cols-[auto_1fr_1fr_auto] lg:items-center">
              <input type="checkbox" className="h-4 w-4" checked={selectedOvertimeIds.includes(item.id)} onChange={() => toggleOvertimeSelection(item.id)} aria-label={`Pilih lembur ${item.id}`} />
              <div>
                <p className="font-bold">{item.worker_name}</p>
                <p className="text-muted">{item.worker_no} - {item.position || '-'}</p>
              </div>
              <div className="text-muted">
                <p>{item.overtime_date} | {item.start_time || '-'} - {item.end_time || '-'}</p>
                <p>Actual {item.actual_hours ?? item.duration_hours} | dibayar {item.paid_hours ?? item.duration_hours} | excess {item.excess_hours ?? 0} jam</p>
                <p>{formatCurrency(item.total_amount)} | {item.source_type === 'approved_correction' ? 'approved correction' : 'absensi legacy'}</p>
              </div>
              <span className={`kt-badge ${item.status === 'approved' ? 'bg-green-50 text-brand-green' : item.status === 'rejected' ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-muted'}`}>{item.status}</span>
            </div>
          ))}
          {overtimes.length === 0 && <p className="p-4 text-sm text-muted">Belum ada detail lembur untuk periode ini.</p>}
        </div>
      </section>

      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Tagihan jasa</p>
        {activeBilling ? (
          <div className="mt-5 grid gap-4 md:grid-cols-4">
            <div>
              <p className="text-sm text-muted">Nomor</p>
              <p className="font-bold">{activeBilling.billing_no}</p>
            </div>
            <div>
              <p className="text-sm text-muted">Tenaga</p>
              <p className="font-bold">{activeBilling.total_workers}</p>
            </div>
            <div>
              <p className="text-sm text-muted">Payroll</p>
              <p className="font-bold">{formatCurrency(activeBilling.payroll_amount)}</p>
            </div>
            <div>
              <p className="text-sm text-muted">Total</p>
              <p className="font-bold text-brand-green">{formatCurrency(activeBilling.total_amount)}</p>
            </div>
          </div>
        ) : (
          <p className="mt-5 text-sm text-muted">Belum ada tagihan untuk periode ini.</p>
        )}
      </section>
    </div>
  )
}

function AdminProductCategoriesPage({ categories, onRefresh }) {
  const [form, setForm] = useState({ id: null, name: '', status: 'ACTIVE' })
  const [formOpen, setFormOpen] = useState(false)
  const [message, setMessage] = useState('')

  function resetForm() {
    setForm({ id: null, name: '', status: 'ACTIVE' })
    setFormOpen(false)
  }

  async function saveCategory(event) {
    event.preventDefault()
    setMessage(form.id ? 'Memperbarui kategori...' : 'Menyimpan kategori...')
    try {
      await apiRequest(form.id ? `/product-categories/${form.id}` : '/product-categories', {
        method: form.id ? 'PUT' : 'POST',
        body: JSON.stringify(form),
      })
      resetForm()
      await onRefresh()
      setMessage('Kategori produk berhasil disimpan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function deactivateCategory(id) {
    setMessage('Menonaktifkan kategori...')
    try {
      await apiRequest(`/product-categories/${id}`, { method: 'DELETE' })
      await onRefresh()
      setMessage('Kategori produk dinonaktifkan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-6">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Master kategori</p>
            <h2 className="mt-1 text-2xl font-bold">Daftar kategori produk</h2>
          </div>
          <button type="button" onClick={() => { setForm({ id: null, name: '', status: 'ACTIVE' }); setFormOpen(true) }} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Tambah Kategori</button>
        </div>
        {message && <p className="m-6 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
        <SortableDataGrid
          rows={categories}
          empty="Belum ada kategori produk."
          minWidth="760px"
          columns={[
            { key: 'name', label: 'Kategori', render: (item) => <span className="font-bold text-blue-950">{item.name}</span> },
            { key: 'product_count', label: 'Produk', align: 'right', render: (item) => item.product_count ?? 0 },
            { key: 'status', label: 'Status', render: (item) => <span className={`rounded-md px-3 py-1 text-xs font-bold ${item.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{item.status}</span> },
            {
              key: 'actions',
              label: 'Aksi',
              sortable: false,
              align: 'right',
              render: (item) => (
                <div className="flex justify-end gap-2">
                  <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-white hover:bg-slate-50" aria-label="Edit kategori" onClick={() => { setForm({ id: item.id, name: item.name, status: item.status }); setFormOpen(true) }}>
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50" aria-label="Nonaktifkan kategori" onClick={() => deactivateCategory(item.id)}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </section>
      {formOpen && (
        <CenteredModal
          title={form.id ? 'Edit kategori produk' : 'Tambah kategori produk'}
          onClose={resetForm}
          footer={(
            <div className="flex justify-end gap-2">
              <button type="button" onClick={resetForm} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Batal</button>
              <button type="submit" form="category-form" className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Simpan</button>
            </div>
          )}
        >
          <form id="category-form" className="grid gap-4 p-6" onSubmit={saveCategory}>
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-blue-950">Nama kategori</span>
              <input className="rounded-md border border-line px-4 py-3" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-blue-950">Status kategori</span>
              <select className="rounded-md border border-line px-4 py-3" value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </label>
          </form>
        </CenteredModal>
      )}
    </div>
  )
}

function AdminPaymentSettingsPage({ settings, setSettings }) {
  const [form, setForm] = useState({
    transfer_enabled: Number(settings.transfer_enabled ?? 1) === 1,
    unique_code_enabled: Number(settings.unique_code_enabled ?? 1) === 1,
    bank_name: settings.bank_name ?? '',
    account_no: settings.account_no ?? '',
    account_name: settings.account_name ?? '',
    branch: settings.branch ?? '',
    instructions: settings.instructions ?? '',
  })
  const [message, setMessage] = useState('')

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function saveSettings(event) {
    event.preventDefault()
    setMessage('Menyimpan setting transfer...')
    try {
      const payload = await apiRequest('/payment-settings', {
        method: 'PUT',
        body: JSON.stringify({
          ...form,
          transfer_enabled: form.transfer_enabled ? 1 : 0,
          unique_code_enabled: form.unique_code_enabled ? 1 : 0,
        }),
      })
      setSettings(payload.data)
      setMessage('Setting transfer berhasil disimpan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Setting pembayaran</p>
        <h2 className="mt-1 text-2xl font-bold">Rekening transfer koperasi</h2>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
        <form className="mt-6 grid gap-4" onSubmit={saveSettings}>
          <label className="flex items-center justify-between gap-3 rounded-md border border-line px-4 py-3 text-sm font-semibold">
            Enable pembayaran transfer
            <input type="checkbox" checked={form.transfer_enabled} onChange={(event) => updateForm('transfer_enabled', event.target.checked)} />
          </label>
          <label className="flex items-center justify-between gap-3 rounded-md border border-line px-4 py-3 text-sm font-semibold">
            Pakai kode unik 3 digit
            <input type="checkbox" checked={form.unique_code_enabled} onChange={(event) => updateForm('unique_code_enabled', event.target.checked)} />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm font-semibold">Nama bank</span>
              <input className="rounded-md border border-line px-4 py-3" value={form.bank_name} onChange={(event) => updateForm('bank_name', event.target.value)} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold">No rekening</span>
              <input className="rounded-md border border-line px-4 py-3" value={form.account_no} onChange={(event) => updateForm('account_no', event.target.value)} />
            </label>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Atas nama</span>
            <input className="rounded-md border border-line px-4 py-3" value={form.account_name} onChange={(event) => updateForm('account_name', event.target.value)} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Cabang/keterangan</span>
            <input className="rounded-md border border-line px-4 py-3" value={form.branch} onChange={(event) => updateForm('branch', event.target.value)} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold">Instruksi untuk anggota</span>
            <textarea className="min-h-28 rounded-md border border-line px-4 py-3" value={form.instructions} onChange={(event) => updateForm('instructions', event.target.value)} />
          </label>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-blue px-5 py-3 font-semibold text-white">
            <Save className="h-5 w-5" />
            Simpan Setting
          </button>
        </form>
      </section>
      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Preview instruksi</p>
        <div className="mt-5 rounded-md border border-line bg-slate-50 p-5">
          <p className="text-sm font-semibold text-muted">Status transfer</p>
          <p className="mt-1 text-xl font-bold">{form.transfer_enabled ? 'Aktif' : 'Nonaktif'}</p>
          <div className="mt-5 grid gap-3 text-sm">
            <p><span className="font-semibold">Bank:</span> {form.bank_name || '-'}</p>
            <p><span className="font-semibold">No rekening:</span> {form.account_no || '-'}</p>
            <p><span className="font-semibold">Atas nama:</span> {form.account_name || '-'}</p>
            <p><span className="font-semibold">Kode unik:</span> {form.unique_code_enabled ? 'Ditambahkan 3 digit ke total bayar' : 'Tidak dipakai'}</p>
          </div>
          <p className="mt-5 text-sm leading-6 text-muted">{form.instructions}</p>
        </div>
      </section>
    </div>
  )
}

function AdminChargeTypesPage({ chargeTypes, onRefresh }) {
  const [form, setForm] = useState({ id: null, name: '', default_amount: '', description: '', status: 'ACTIVE' })
  const [formOpen, setFormOpen] = useState(false)
  const [message, setMessage] = useState('')

  function resetForm() {
    setForm({ id: null, name: '', default_amount: '', description: '', status: 'ACTIVE' })
    setFormOpen(false)
  }

  async function saveChargeType(event) {
    event.preventDefault()
    setMessage(form.id ? 'Memperbarui master biaya...' : 'Menyimpan master biaya...')
    try {
      await apiRequest(form.id ? `/charge-types/${form.id}` : '/charge-types', {
        method: form.id ? 'PUT' : 'POST',
        body: JSON.stringify({ ...form, default_amount: Number(form.default_amount) || 0 }),
      })
      resetForm()
      await onRefresh()
      setMessage('Master biaya berhasil disimpan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function deactivateChargeType(id) {
    setMessage('Menonaktifkan master biaya...')
    try {
      await apiRequest(`/charge-types/${id}`, { method: 'DELETE' })
      await onRefresh()
      setMessage('Master biaya dinonaktifkan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-6">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Master biaya</p>
            <h2 className="mt-1 text-2xl font-bold">Daftar master biaya</h2>
          </div>
          <button type="button" onClick={() => { resetForm(); setFormOpen(true) }} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Tambah Biaya</button>
        </div>
        {message && <p className="m-6 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
        <SortableDataGrid
          rows={chargeTypes}
          empty="Belum ada master biaya."
          minWidth="860px"
          columns={[
            { key: 'name', label: 'Nama Biaya', render: (item) => <span className="font-bold text-blue-950">{item.name}</span> },
            { key: 'description', label: 'Deskripsi', render: (item) => item.description || '-' },
            { key: 'default_amount', label: 'Default', align: 'right', render: (item) => formatCurrency(item.default_amount) },
            { key: 'status', label: 'Status', render: (item) => <span className={`rounded-md px-3 py-1 text-xs font-bold ${item.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{item.status}</span> },
            {
              key: 'actions',
              label: 'Aksi',
              sortable: false,
              align: 'right',
              render: (item) => (
                <div className="flex justify-end gap-2">
                  <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-white hover:bg-slate-50" aria-label="Edit master biaya" onClick={() => { setForm({ id: item.id, name: item.name, default_amount: String(item.default_amount), description: item.description ?? '', status: item.status }); setFormOpen(true) }}>
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50" aria-label="Nonaktifkan master biaya" onClick={() => deactivateChargeType(item.id)}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </section>
      {formOpen && (
        <CenteredModal
          title={form.id ? 'Edit master biaya' : 'Tambah master biaya'}
          onClose={resetForm}
          footer={(
            <div className="flex justify-end gap-2">
              <button type="button" onClick={resetForm} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Batal</button>
              <button type="submit" form="charge-type-form" className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Simpan</button>
            </div>
          )}
        >
          <form id="charge-type-form" className="grid gap-4 p-6" onSubmit={saveChargeType}>
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-blue-950">Nama biaya</span>
              <input className="rounded-md border border-line px-4 py-3" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-blue-950">Nominal default</span>
              <input className="rounded-md border border-line px-4 py-3" inputMode="numeric" value={form.default_amount} onChange={(event) => setForm((current) => ({ ...current, default_amount: event.target.value }))} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-blue-950">Deskripsi default</span>
              <input className="rounded-md border border-line px-4 py-3" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-blue-950">Status biaya</span>
              <select className="rounded-md border border-line px-4 py-3" value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </label>
          </form>
        </CenteredModal>
      )}
    </div>
  )
}

function AdminOrdersPage({ orders, chargeTypes, onRefresh }) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [paymentForms, setPaymentForms] = useState({})
  const [chargeForms, setChargeForms] = useState({})
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [message, setMessage] = useState('')
  const filteredOrders = orders.filter((item) => {
    const matchQuery = `${item.order_no} ${item.member_name} ${item.member_email} ${item.status}`.toLowerCase().includes(query.toLowerCase())
    const matchStatus = !statusFilter || item.status === statusFilter
    return matchQuery && matchStatus
  })

  const nextStatuses = {
    Diajukan: ['Diproses', 'Batal'],
    Diproses: ['Siap Diambil', 'Batal'],
    'Siap Diambil': ['Selesai', 'Batal'],
    Selesai: [],
    Batal: [],
  }

  async function updateStatus(order, status) {
    setMessage(`Mengubah status menjadi ${status}...`)
    const paymentForm = paymentForms[order.id] ?? {}
    try {
      await apiRequest(`/orders/${order.id}/status`, {
        method: 'PUT',
        body: JSON.stringify({
          status,
          notes: `Update admin ke ${status}`,
          payment_reference_no: paymentForm.payment_reference_no ?? '',
          paid_at: paymentForm.paid_at ?? '',
        }),
      })
      await onRefresh()
      setMessage('Status pesanan berhasil diperbarui.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function updateFinancing(orderId, financingStatus) {
    setMessage(`Mengubah status cicilan menjadi ${financingStatus}...`)
    try {
      await apiRequest(`/orders/${orderId}/financing`, {
        method: 'PUT',
        body: JSON.stringify({ financing_status: financingStatus, notes: `Cicilan ${financingStatus}` }),
      })
      await onRefresh()
      setMessage('Status cicilan berhasil diperbarui.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function updatePayment(order, paymentStatus) {
    const paymentForm = paymentForms[order.id] ?? {}
    setMessage(paymentStatus === 'Terverifikasi' ? 'Memverifikasi pembayaran...' : 'Menolak bukti pembayaran...')
    try {
      await apiRequest(`/orders/${order.id}/payment`, {
        method: 'PUT',
        body: JSON.stringify({
          payment_status: paymentStatus,
          payment_reference_no: paymentForm.payment_reference_no ?? order.payment_reference_no ?? '',
          paid_at: paymentForm.paid_at ?? '',
          notes: paymentStatus === 'Terverifikasi' ? 'Pembayaran transfer diverifikasi admin' : 'Bukti transfer ditolak admin',
        }),
      })
      await onRefresh()
      setMessage(paymentStatus === 'Terverifikasi' ? 'Pembayaran berhasil diverifikasi.' : 'Bukti pembayaran ditolak.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  function chargeRows(order) {
    return chargeForms[order.id] ?? (
      order.charges?.length
        ? order.charges.map((item) => ({ charge_type: item.charge_type, description: item.description, amount: String(item.amount) }))
        : chargeTypes.filter((item) => item.status === 'ACTIVE').slice(0, 2).map((item) => ({ charge_type: item.name, description: item.description, amount: String(Number(item.default_amount) || '') }))
    )
  }

  function updateChargeRow(orderId, index, field, value) {
    setChargeForms((current) => {
      const rows = current[orderId] ?? chargeTypes.filter((item) => item.status === 'ACTIVE').slice(0, 2).map((item) => ({ charge_type: item.name, description: item.description, amount: String(Number(item.default_amount) || '') }))
      return {
        ...current,
        [orderId]: rows.map((row, rowIndex) => (rowIndex === index ? { ...row, [field]: value } : row)),
      }
    })
  }

  function selectChargeType(orderId, index, value) {
    const selected = chargeTypes.find((item) => item.name === value)
    setChargeForms((current) => {
      const rows = current[orderId] ?? chargeRows({ id: orderId, charges: [] })
      return {
        ...current,
        [orderId]: rows.map((row, rowIndex) => (
          rowIndex === index
            ? {
                ...row,
                charge_type: value,
                description: selected?.description ?? row.description,
                amount: selected ? String(Number(selected.default_amount) || '') : row.amount,
              }
            : row
        )),
      }
    })
  }

  function addChargeRow(order) {
    setChargeForms((current) => ({
      ...current,
      [order.id]: [...chargeRows(order), { charge_type: 'Custom', description: '', amount: '' }],
    }))
  }

  function removeChargeRow(order, index) {
    setChargeForms((current) => ({
      ...current,
      [order.id]: chargeRows(order).filter((_, rowIndex) => rowIndex !== index),
    }))
  }

  async function saveCharges(order) {
    setMessage('Menyimpan biaya tambahan...')
    try {
      await apiRequest(`/orders/${order.id}/charges`, {
        method: 'PUT',
        body: JSON.stringify({ charges: chargeRows(order), notes: 'Biaya tambahan ditentukan admin koperasi' }),
      })
      await onRefresh()
      setMessage('Biaya tambahan berhasil disimpan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Pesanan anggota</p>
            <h2 className="mt-1 text-2xl font-bold">Proses pesanan produk koperasi</h2>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Cari pesanan</span>
            <span className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input aria-label="Cari pesanan" className="w-full rounded-md border border-line py-2 pl-9 pr-3 text-sm sm:w-72" placeholder="No pesanan atau nama anggota" value={query} onChange={(event) => setQuery(event.target.value)} />
            </span>
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Status pesanan</span>
            <select className="rounded-md border border-line px-3 py-2 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="">Semua status</option>
              {['Diajukan', 'Diproses', 'Siap Diambil', 'Selesai', 'Batal'].map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
        </div>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>
      <section className="kt-card overflow-hidden">
        <SortableDataGrid
          rows={filteredOrders}
          empty="Belum ada pesanan."
          minWidth="1080px"
          columns={[
            { key: 'order_no', label: 'No Pesanan', render: (order) => <span className="font-mono font-semibold text-blue-950">{order.order_no}</span> },
            { key: 'member_name', label: 'Anggota', render: (order) => <><p className="font-bold text-blue-950">{order.member_name}</p><p className="mt-1 text-xs text-slate-500">{order.member_email}</p></> },
            { key: 'total_amount', label: 'Total', align: 'right', render: (order) => <><p className="font-bold text-blue-950">{formatCurrency(order.total_amount)}</p><p className="mt-1 text-xs text-slate-500">Tagihan {formatCurrency(order.payable_amount || order.total_amount)}</p></> },
            { key: 'payment_method', label: 'Pembayaran', render: (order) => <><p className="font-semibold">{order.payment_method}</p><p className="mt-1 text-xs text-slate-500">{order.payment_status}</p></> },
            { key: 'status', label: 'Status', render: (order) => <OrderStatusBadge status={order.status} /> },
            { key: 'created_at', label: 'Tanggal', render: (order) => formatDate(order.created_at || order.updated_at) },
            {
              key: 'actions',
              label: 'Aksi',
              sortable: false,
              align: 'right',
              render: (order) => <button type="button" onClick={() => setSelectedOrder(order)} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">Detail</button>,
            },
          ]}
        />
      </section>
      {selectedOrder && (
        <CenteredModal
          title={selectedOrder.order_no}
          subtitle={`${selectedOrder.member_name} | ${selectedOrder.member_email} | tagihan ${formatCurrency(selectedOrder.payable_amount || selectedOrder.total_amount)}`}
          onClose={() => setSelectedOrder(null)}
          maxWidth="max-w-5xl"
          footer={(
            <div className="flex flex-wrap justify-between gap-2">
              <button type="button" onClick={() => window.print()} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Cetak Nota</button>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setSelectedOrder(null)} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Tutup</button>
                {(nextStatuses[selectedOrder.status] ?? []).map((status) => (
                  <button key={status} type="button" onClick={() => updateStatus(selectedOrder, status)} className={`rounded-md border px-4 py-2 text-sm font-semibold ${status === 'Batal' ? 'border-red-200 text-red-600' : 'border-line'}`}>
                    {status}
                  </button>
                ))}
              </div>
            </div>
          )}
        >
          <div className="grid gap-5 p-6 lg:grid-cols-[1fr_0.9fr]">
            <div className="space-y-4">
              <div className="grid gap-3 rounded-md bg-slate-50 p-4 text-sm text-muted sm:grid-cols-3">
                <p><span className="font-semibold text-ink">Barang:</span> {formatCurrency(selectedOrder.base_amount || selectedOrder.total_amount)}</p>
                <p><span className="font-semibold text-ink">Biaya:</span> {formatCurrency(selectedOrder.charges_amount || 0)}</p>
                <p><span className="font-semibold text-ink">Total:</span> {formatCurrency(selectedOrder.total_amount)}</p>
              </div>
              <div className="grid gap-2">
                {selectedOrder.items.map((item) => (
                  <div key={`${selectedOrder.id}-${item.product_id}`} className="flex justify-between gap-3 rounded-md bg-slate-50 px-3 py-2 text-sm">
                    <span>{item.product_name} x {item.quantity} {item.unit}</span>
                    <span className="font-semibold">{formatCurrency(item.subtotal)}</span>
                  </div>
                ))}
              </div>
              <OrderTimeline logs={selectedOrder.logs} />
            </div>
            <div className="space-y-4">
              <div className="rounded-md border border-line p-4">
                <p className="text-sm font-bold text-ink">Pembayaran</p>
                <p className="mt-2 text-sm text-muted">{selectedOrder.payment_method} | {selectedOrder.payment_status} | ref {selectedOrder.payment_reference_no || '-'}</p>
                {selectedOrder.payment_method === 'Transfer' && !['Selesai', 'Batal'].includes(selectedOrder.status) && (
                  <div className="mt-3 grid gap-2">
                    <label className="grid gap-2">
                      <span className="text-sm font-semibold text-blue-950">No referensi bayar</span>
                      <input className="rounded-md border border-line px-3 py-2 text-sm" value={paymentForms[selectedOrder.id]?.payment_reference_no ?? selectedOrder.payment_reference_no ?? ''} onChange={(event) => setPaymentForms((current) => ({ ...current, [selectedOrder.id]: { ...(current[selectedOrder.id] ?? {}), payment_reference_no: event.target.value } }))} />
                    </label>
                    <label className="grid gap-2">
                      <span className="text-sm font-semibold text-blue-950">Tanggal bayar</span>
                      <input aria-label="Tanggal bayar" type="date" className="rounded-md border border-line px-3 py-2 text-sm" value={paymentForms[selectedOrder.id]?.paid_at ?? ''} onChange={(event) => setPaymentForms((current) => ({ ...current, [selectedOrder.id]: { ...(current[selectedOrder.id] ?? {}), paid_at: event.target.value } }))} />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => updatePayment(selectedOrder, 'Terverifikasi')} className="rounded-md bg-brand-blue px-3 py-2 text-sm font-semibold text-white">Verifikasi Bayar</button>
                      <button type="button" onClick={() => updatePayment(selectedOrder, 'Ditolak')} className="rounded-md border border-red-200 px-3 py-2 text-sm font-semibold text-red-600">Tolak Bukti</button>
                    </div>
                  </div>
                )}
              </div>
              <div className="rounded-md border border-line p-4">
                <p className="text-sm font-bold text-ink">Biaya tambahan admin</p>
                <div className="mt-3 grid gap-2">
                  <div className="hidden grid-cols-[130px_1fr_120px_40px] gap-2 text-xs font-bold uppercase tracking-[0.12em] text-slate-500 sm:grid">
                    <span>Jenis</span>
                    <span>Deskripsi</span>
                    <span>Nominal</span>
                    <span></span>
                  </div>
                  {chargeRows(selectedOrder).map((charge, index) => (
                    <div key={`${selectedOrder.id}-charge-form-${index}`} className="grid gap-2 sm:grid-cols-[130px_1fr_120px_auto]">
                      <label className="grid gap-1 sm:block">
                        <span className="text-xs font-semibold text-slate-500 sm:hidden">Jenis biaya</span>
                        <select className="w-full rounded-md border border-line px-3 py-2 text-sm" value={charge.charge_type} onChange={(event) => selectChargeType(selectedOrder.id, index, event.target.value)}>
                          {chargeTypes.filter((item) => item.status === 'ACTIVE').map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
                          <option value="Custom">Custom</option>
                        </select>
                      </label>
                      <label className="grid gap-1 sm:block">
                        <span className="text-xs font-semibold text-slate-500 sm:hidden">Deskripsi</span>
                        <input className="w-full rounded-md border border-line px-3 py-2 text-sm" value={charge.description} onChange={(event) => updateChargeRow(selectedOrder.id, index, 'description', event.target.value)} />
                      </label>
                      <label className="grid gap-1 sm:block">
                        <span className="text-xs font-semibold text-slate-500 sm:hidden">Nominal</span>
                        <input className="w-full rounded-md border border-line px-3 py-2 text-sm" inputMode="numeric" value={charge.amount} onChange={(event) => updateChargeRow(selectedOrder.id, index, 'amount', event.target.value)} />
                      </label>
                      <button type="button" aria-label="Hapus baris biaya" onClick={() => removeChargeRow(selectedOrder, index)} className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => addChargeRow(selectedOrder)} className="rounded-md border border-line px-3 py-2 text-sm font-semibold">Tambah Baris</button>
                  <button type="button" onClick={() => saveCharges(selectedOrder)} className="rounded-md border border-line px-3 py-2 text-sm font-semibold">Simpan Biaya</button>
                </div>
              </div>
              {Number(selectedOrder.financing_requested) === 1 && (
                <div className="rounded-md border border-green-100 bg-green-50 p-4 text-sm leading-6 text-brand-green">
                  <p className="font-bold">Pengajuan cicilan: {selectedOrder.financing_status}</p>
                  <p>DP {formatCurrency(selectedOrder.down_payment)} | Pokok {formatCurrency(selectedOrder.financing_principal)} | Tenor {selectedOrder.financing_tenor_months} bulan</p>
                  {selectedOrder.financing_status === 'Diajukan' && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" onClick={() => updateFinancing(selectedOrder.id, 'Disetujui')} className="rounded-md border border-green-200 px-3 py-2 text-sm font-semibold">Setujui Cicilan</button>
                      <button type="button" onClick={() => updateFinancing(selectedOrder.id, 'Ditolak')} className="rounded-md border border-red-200 px-3 py-2 text-sm font-semibold text-red-600">Tolak Cicilan</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </CenteredModal>
      )}
    </div>
  )
}

function OrderTimeline({ logs = [] }) {
  if (!logs.length) {
    return null
  }

  return (
    <div className="mt-4 border-t border-line pt-4">
      <p className="text-sm font-bold text-ink">Timeline status</p>
      <div className="mt-3 grid gap-2">
        {logs.map((log, index) => (
          <div key={`${log.status}-${log.created_at}-${index}`} className="grid gap-1 rounded-md bg-slate-50 px-3 py-2 text-sm sm:grid-cols-[140px_1fr]">
            <span className="font-semibold">{log.status}</span>
            <span className="text-muted">{log.notes || '-'} | {formatDateTime(log.created_at)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function AdminProductReportsPage({ report }) {
  const [filters, setFilters] = useState({ status: '', from: '', to: '' })
  const [currentReport, setCurrentReport] = useState(report)
  const [message, setMessage] = useState('')
  const data = currentReport ?? report
  const summary = data?.summary ?? {}
  const metrics = [
    ['Kategori aktif', summary.categories ?? 0, Package],
    ['Produk', summary.products ?? 0, ShoppingBag],
    ['Produk tayang', summary.published_products ?? 0, Eye],
    ['Stok rendah', summary.low_stock ?? 0, ClipboardList],
    ['Pesanan', summary.orders ?? 0, FileText],
    ['Omzet non-batal', formatCurrency(summary.sales ?? 0), CircleDollarSign],
  ]

  function buildReportQuery(extra = {}) {
    const params = new URLSearchParams()
    const merged = { ...filters, ...extra }
    Object.entries(merged).forEach(([key, value]) => {
      if (value) {
        params.set(key, value)
      }
    })
    return params.toString()
  }

  async function applyFilters(event) {
    event.preventDefault()
    setMessage('Memuat laporan...')
    try {
      const query = buildReportQuery()
      const payload = await apiRequest(`/product-reports${query ? `?${query}` : ''}`)
      setCurrentReport(payload.data)
      setMessage('Laporan diperbarui.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function exportCsv() {
    setMessage('Menyiapkan export CSV...')
    try {
      const token = getAuthToken()
      const query = buildReportQuery({ format: 'csv' })
      const response = await fetch(`${API_BASE_URL}/product-reports?${query}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (!response.ok) {
        throw new Error('Export CSV gagal.')
      }
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'laporan-pesanan-fase-6.csv'
      link.click()
      URL.revokeObjectURL(url)
      setMessage('CSV berhasil dibuat.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Laporan Fase 6</p>
            <h2 className="mt-1 text-2xl font-bold">Filter laporan produk dan pesanan</h2>
          </div>
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-2 text-sm font-semibold">
            <FileText className="h-4 w-4" />
            Export CSV
          </button>
        </div>
        <form className="mt-5 grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end" onSubmit={applyFilters}>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Status pesanan</span>
            <select className="rounded-md border border-line px-4 py-3 text-sm" value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}>
              <option value="">Semua status</option>
              {['Diajukan', 'Diproses', 'Siap Diambil', 'Selesai', 'Batal'].map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Dari tanggal</span>
            <input type="date" className="rounded-md border border-line px-4 py-3 text-sm" value={filters.from} onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-blue-950">Sampai tanggal</span>
            <input type="date" className="rounded-md border border-line px-4 py-3 text-sm" value={filters.to} onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))} />
          </label>
          <button type="submit" className="rounded-md bg-brand-blue px-5 py-3 text-sm font-semibold text-white">Terapkan</button>
        </form>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>
      <section className="grid gap-4 md:grid-cols-3">
        {metrics.map(([label, value, Icon]) => (
          <div key={label} className="kt-card p-5">
            <Icon className="h-5 w-5 text-brand-blue" />
            <p className="mt-3 text-sm text-muted">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </section>
      <section className="grid gap-6 lg:grid-cols-2">
        <ReportList title="Stok rendah" rows={data?.low_stock ?? []} empty="Tidak ada stok rendah." render={(item) => `${item.name} - ${item.stock} ${item.unit} (minimum ${item.minimum_stock})`} />
        <ReportList title="Produk terlaris" rows={data?.top_products ?? []} empty="Belum ada penjualan." render={(item) => `${item.name} - ${item.quantity} terjual (${formatCurrency(item.revenue)})`} />
      </section>
      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Pesanan terbaru</p>
        <div className="mt-5 overflow-hidden rounded-md border border-line">
          {(data?.recent_orders ?? []).map((item) => (
            <div key={item.order_no} className="grid gap-2 border-b border-line p-4 text-sm last:border-b-0 md:grid-cols-[1fr_auto]">
              <span>{item.order_no} - {item.member_name}</span>
              <span>{item.status} | {formatCurrency(item.total_amount)}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

const dummyVaMilestone = {
  vaNo: '025402831292',
  vaSuffix: '2831292',
  bottlenecks: ['FMS_MUTASI_TABLE_UNAVAILABLE', 'TRX_STATERKIT_PAID_NOT_FOUND'],
  milestones: {
    trxVaCkb: [
      { NOVA: '025402831292', NO_TRANSAKSI: '290597', NAMA: 'SARI FAJAR', TOTAL: 1500000, PAIDUP: 0, LAST_UPDATE: '2026-05-28 10:20:00' },
    ],
    pembelianKit: [
      { id_transaksi: '290597', leader_id: '18247385', no_va: '025402831292', total: 1500000, tgl_transaksi: '2026-05-28 09:40:00' },
    ],
    mutasi: [
      { MutasiId: 'BCA202605282831292', MutasiTanggal: '2026-05-28 10:22:00', MutasiVANomor: '2831292', MutasiVAKet: 'SARI FAJAR', Status: 'Valid', MutasiUsedAmount: 0 },
    ],
    joinedFms: [
      { NO_ORDER: '290597', NO_VA: '025402831292', NILAI_TRANSFER: 1500000, TGL_TRANSFER: '2026-05-28 10:22:00', KODE_AGEN: 'AG-001', NAMA: 'SARI FAJAR' },
    ],
    trxStarterkit: [
      { NO_VA: '025402831292', NO_TRANSAKSI: '290597', STATUS: 0, SYNC: 0 },
    ],
    trxStarterkitPaid: [],
    tblStarterkit: [
      { ID_TRANSAKSI: '290597', ID_STATERKIT: '18247385', QTY: 1 },
    ],
    mstStarterkit: [
      { id_staterkit: '18247385', nama_staterkit: 'Starterkit CKB', status: 'ACTIVE' },
    ],
  },
}

const initialDummyMutasi = [
  { mutasiId: 'BCA202605282831292', mutasiTanggal: '2026-05-28', mutasiVaNomor: '2831292', mutasiVaKet: 'SARI FAJAR', status: 'Valid', mutasiUsedAmount: 0 },
  { mutasiId: 'BCA202605282831194', mutasiTanggal: '2026-05-28', mutasiVaNomor: '2831194', mutasiVaKet: 'AGUS SETIAWAN', status: 'Valid', mutasiUsedAmount: 0 },
  { mutasiId: 'BCA202604012765043', mutasiTanggal: '2026-04-01', mutasiVaNomor: '2765043', mutasiVaKet: 'NURHAYATI', status: 'Review', mutasiUsedAmount: 1500000 },
]

function AdminVaReconPage() {
  const [vaNo, setVaNo] = useState('025402831292')
  const [milestone, setMilestone] = useState(dummyVaMilestone)
  const [mutasiRows, setMutasiRows] = useState(initialDummyMutasi)
  const [mutasiFilter, setMutasiFilter] = useState({ dateFrom: '2026-05-01', dateTo: '2026-05-31', va: '', status: '' })
  const [mutasiFormOpen, setMutasiFormOpen] = useState(false)
  const [form, setForm] = useState({
    mutasiId: '',
    vaNo: '025402831292',
    mutasiTanggal: '2026-05-28',
    mutasiVaKet: '',
    amount: '',
    status: 'Valid',
    reason: '',
  })
  const [message, setMessage] = useState('')
  const milestoneItems = [
    ['TRX_VA_CKB', milestone.milestones.trxVaCkb],
    ['Pembelian Kit', milestone.milestones.pembelianKit],
    ['Mutasi FMS', milestone.milestones.mutasi],
    ['Join FMS + Member', milestone.milestones.joinedFms],
    ['TRX_STATERKIT', milestone.milestones.trxStarterkit],
    ['TRX_STATERKIT_PAID', milestone.milestones.trxStarterkitPaid],
    ['tbl_staterkit', milestone.milestones.tblStarterkit],
    ['mst_staterkit', milestone.milestones.mstStarterkit],
  ]
  const filteredMutasi = mutasiRows.filter((item) => {
    const vaMatch = !mutasiFilter.va || `${item.mutasiVaNomor} ${item.mutasiId}`.toLowerCase().includes(mutasiFilter.va.toLowerCase())
    const statusMatch = !mutasiFilter.status || item.status === mutasiFilter.status
    const fromMatch = !mutasiFilter.dateFrom || item.mutasiTanggal >= mutasiFilter.dateFrom
    const toMatch = !mutasiFilter.dateTo || item.mutasiTanggal <= mutasiFilter.dateTo
    return vaMatch && statusMatch && fromMatch && toMatch
  })

  function checkVa(event) {
    event.preventDefault()
    const suffix = vaNo.replace(/\D/g, '').slice(-7)
    setMilestone({
      ...dummyVaMilestone,
      vaNo,
      vaSuffix: suffix,
      milestones: {
        ...dummyVaMilestone.milestones,
        mutasi: mutasiRows.filter((item) => item.mutasiVaNomor === suffix),
      },
    })
    setMessage('Dummy milestone diperbarui dari data lokal.')
  }

  function addMutasi(event) {
    event.preventDefault()
    const suffix = form.vaNo.replace(/\D/g, '').slice(-7)
    const newRow = {
      mutasiId: form.mutasiId || `DUMMY${Date.now()}${suffix}`,
      mutasiTanggal: form.mutasiTanggal,
      mutasiVaNomor: suffix,
      mutasiVaKet: form.mutasiVaKet || 'MUTASI MANUAL DUMMY',
      status: form.status,
      mutasiUsedAmount: 0,
      amount: Number(form.amount || 0),
      reason: form.reason,
    }
    setMutasiRows((current) => [newRow, ...current])
    setForm((current) => ({ ...current, mutasiId: '', mutasiVaKet: '', amount: '', reason: '' }))
    setMutasiFormOpen(false)
    setMessage('Mutasi dummy ditambahkan ke layar. Belum tersimpan ke database.')
  }

  return (
    <div className="space-y-6">
      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Fase 8</p>
            <h1 className="mt-2 text-3xl font-bold">Rekonsiliasi Pembayaran VA</h1>
            <p className="mt-3 max-w-3xl leading-7 text-muted">
              Dummy UI untuk melihat milestone pembayaran berdasarkan nomor VA, posisi bottleneck data, tabel mutasi masuk, dan tambah mutasi manual.
            </p>
          </div>
          <span className="kt-badge bg-amber-50 text-amber-700">Dummy data</span>
        </div>
        <form className="mt-5 grid gap-3 md:grid-cols-[1fr_auto]" onSubmit={checkVa}>
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input className="w-full rounded-md border border-line py-3 pl-9 pr-3 text-sm" value={vaNo} onChange={(event) => setVaNo(event.target.value)} placeholder="Nomor VA penuh" />
          </label>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-blue px-5 py-3 text-sm font-semibold text-white">
            <Search className="h-4 w-4" />
            Cek Milestone
          </button>
        </form>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="kt-card p-5">
          <p className="text-sm text-muted">Nomor VA</p>
          <p className="mt-2 text-2xl font-bold">{milestone.vaNo}</p>
        </article>
        <article className="kt-card p-5">
          <p className="text-sm text-muted">Suffix FMS</p>
          <p className="mt-2 text-2xl font-bold">{milestone.vaSuffix}</p>
        </article>
        <article className="kt-card p-5">
          <p className="text-sm text-muted">Bottleneck</p>
          <p className="mt-2 text-2xl font-bold">{milestone.bottlenecks.length}</p>
        </article>
      </section>

      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Bottleneck data</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {milestone.bottlenecks.map((item) => (
            <span key={item} className="kt-badge bg-red-50 text-red-600">{item}</span>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {milestoneItems.map(([title, rows]) => {
          const hasData = rows.length > 0 && !rows.some((row) => row.__unavailable)
          return (
          <article key={title} className="kt-card p-5">
            <div className="flex items-center gap-3">
              <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${hasData ? 'bg-green-100 text-brand-green' : 'bg-red-100 text-red-600'}`}>
                {hasData ? <BadgeCheck className="h-6 w-6" /> : <X className="h-6 w-6" />}
              </span>
              <div>
                <h2 className="text-base font-bold">{title}</h2>
                <p className={`mt-1 text-sm font-semibold ${hasData ? 'text-brand-green' : 'text-red-600'}`}>
                  {hasData ? 'Data ada' : 'Belum ada'}
                </p>
              </div>
            </div>
            <div className="mt-4 overflow-hidden rounded-md border border-line">
              {rows.slice(0, 3).map((row, index) => (
                <div key={`${title}-${index}`} className="border-b border-line p-3 text-xs last:border-b-0">
                  {Object.entries(row).slice(0, 6).map(([key, value]) => (
                    <p key={key} className="grid grid-cols-[140px_1fr] gap-2">
                      <span className="font-semibold text-muted">{key}</span>
                      <span className="font-medium text-ink">{String(value ?? '-')}</span>
                    </p>
                  ))}
                </div>
              ))}
              {rows.length === 0 && <p className="p-4 text-sm text-muted">Belum ada data pada milestone ini.</p>}
            </div>
          </article>
        )})}
      </section>

      <section className="kt-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Mutasi masuk</p>
            <h2 className="mt-1 text-2xl font-bold">Tabel mutasi FMS dummy</h2>
          </div>
          <button type="button" onClick={() => setMutasiFormOpen(true)} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Tambah Mutasi</button>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-4">
          <input type="date" className="rounded-md border border-line px-4 py-3 text-sm" value={mutasiFilter.dateFrom} onChange={(event) => setMutasiFilter((current) => ({ ...current, dateFrom: event.target.value }))} />
          <input type="date" className="rounded-md border border-line px-4 py-3 text-sm" value={mutasiFilter.dateTo} onChange={(event) => setMutasiFilter((current) => ({ ...current, dateTo: event.target.value }))} />
          <input className="rounded-md border border-line px-4 py-3 text-sm" value={mutasiFilter.va} onChange={(event) => setMutasiFilter((current) => ({ ...current, va: event.target.value }))} placeholder="Cari suffix VA / MutasiId" />
          <select className="rounded-md border border-line px-4 py-3 text-sm" value={mutasiFilter.status} onChange={(event) => setMutasiFilter((current) => ({ ...current, status: event.target.value }))}>
            <option value="">Semua status</option>
            <option value="Valid">Valid</option>
            <option value="Review">Review</option>
          </select>
        </div>
        <div className="mt-5 -mx-6">
          <SortableDataGrid
            rows={filteredMutasi}
            rowKey={(item) => item.mutasiId}
            empty="Mutasi dummy tidak ditemukan."
            minWidth="940px"
            columns={[
              { key: 'mutasiId', label: 'Mutasi ID', render: (item) => <span className="font-mono font-semibold text-blue-950">{item.mutasiId}</span> },
              { key: 'mutasiTanggal', label: 'Tanggal', render: (item) => formatDate(item.mutasiTanggal) },
              { key: 'mutasiVaNomor', label: 'VA Suffix', render: (item) => <span className="font-semibold">{item.mutasiVaNomor}</span> },
              { key: 'mutasiVaKet', label: 'Keterangan', render: (item) => item.mutasiVaKet || '-' },
              { key: 'mutasiUsedAmount', label: 'Used Amount', align: 'right', render: (item) => formatCurrency(item.mutasiUsedAmount) },
              { key: 'status', label: 'Status', render: (item) => <span className={`rounded-md px-3 py-1 text-xs font-bold ${item.status === 'Valid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{item.status}</span> },
            ]}
          />
        </div>
      </section>

      {mutasiFormOpen && (
        <CenteredModal
          title="Tambah mutasi manual"
          subtitle="Form dummy add mutasi untuk simulasi rekon VA."
          onClose={() => setMutasiFormOpen(false)}
          footer={(
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setMutasiFormOpen(false)} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">Batal</button>
              <button type="submit" form="mutasi-form" className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Tambah Dummy</button>
            </div>
          )}
        >
        <form id="mutasi-form" className="grid gap-3 p-6" onSubmit={addMutasi}>
          <div className="grid gap-3 md:grid-cols-3">
            <input className="rounded-md border border-line px-4 py-3 text-sm" value={form.mutasiId} onChange={(event) => setForm((current) => ({ ...current, mutasiId: event.target.value }))} placeholder="MutasiId opsional" />
            <input className="rounded-md border border-line px-4 py-3 text-sm" value={form.vaNo} onChange={(event) => setForm((current) => ({ ...current, vaNo: event.target.value }))} placeholder="Nomor VA penuh" />
            <input type="date" className="rounded-md border border-line px-4 py-3 text-sm" value={form.mutasiTanggal} onChange={(event) => setForm((current) => ({ ...current, mutasiTanggal: event.target.value }))} />
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <input className="rounded-md border border-line px-4 py-3 text-sm" value={form.mutasiVaKet} onChange={(event) => setForm((current) => ({ ...current, mutasiVaKet: event.target.value }))} placeholder="Keterangan / nama pembayar" />
            <input className="rounded-md border border-line px-4 py-3 text-sm" inputMode="decimal" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} placeholder="Nominal" />
            <select className="rounded-md border border-line px-4 py-3 text-sm" value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}>
              <option value="Valid">Valid</option>
              <option value="Review">Review</option>
            </select>
          </div>
          <textarea className="min-h-20 rounded-md border border-line px-4 py-3 text-sm" value={form.reason} onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))} placeholder="Alasan tambah mutasi manual" />
        </form>
        </CenteredModal>
      )}
    </div>
  )
}

function ReportList({ title, rows, empty, render }) {
  return (
    <section className="kt-card p-6">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">{title}</p>
      <div className="mt-5 overflow-hidden rounded-md border border-line">
        {rows.map((item, index) => (
          <div key={item.id ?? item.product_id ?? index} className="border-b border-line p-4 text-sm last:border-b-0">{render(item)}</div>
        ))}
        {rows.length === 0 && <p className="p-4 text-sm text-muted">{empty}</p>}
      </div>
    </section>
  )
}

function MemberProductsPage({ products, categories, cart, setCart, paymentSettings, onRefresh }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('ALL')
  const [message, setMessage] = useState('')
  const [checkout, setCheckout] = useState({
    fulfillment_method: 'Ambil di Koperasi',
    payment_method: 'Bayar di Koperasi',
    contact_phone: '',
    notes: '',
  })
  const [financing, setFinancing] = useState({
    requested: false,
    down_payment: '',
    tenor_months: '12',
    margin_percent: '0',
  })
  const filteredProducts = products.filter((item) => {
    const categoryMatch = category === 'ALL' || String(item.category_id) === category
    return categoryMatch && `${item.name} ${item.category}`.toLowerCase().includes(query.toLowerCase())
  })
  const cartTotal = cart.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0)
  const grandTotal = cartTotal
  const downPayment = Number(financing.down_payment) || 0
  const tenorMonths = Number(financing.tenor_months) || 1
  const marginPercent = Number(financing.margin_percent) || 0
  const financingPrincipal = Math.max(0, grandTotal - downPayment)
  const monthlyInstallment = financing.requested ? (financingPrincipal * (1 + marginPercent / 100)) / tenorMonths : 0
  const transferActive = Number(paymentSettings.transfer_enabled ?? 0) === 1

  function addToCart(product) {
    setCart((current) => {
      const existing = current.find((item) => item.product_id === product.id)
      if (existing) {
        return current.map((item) => (item.product_id === product.id ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) } : item))
      }
      return [...current, { product_id: product.id, name: product.name, price: Number(product.price), unit: product.unit, quantity: 1, stock: product.stock }]
    })
  }

  function updateQuantity(productId, quantity) {
    setCart((current) => current.map((item) => (item.product_id === productId ? { ...item, quantity: Math.max(1, Math.min(Number(quantity) || 1, item.stock)) } : item)))
  }

  async function submitCheckout() {
    setMessage('Membuat pesanan...')
    try {
      await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          ...checkout,
          financing: {
            requested: financing.requested ? 1 : 0,
            down_payment: downPayment,
            tenor_months: tenorMonths,
            margin_percent: marginPercent,
          },
          items: cart.map((item) => ({ product_id: item.product_id, quantity: item.quantity })),
        }),
      })
      setCart([])
      setCheckout({ fulfillment_method: 'Ambil di Koperasi', payment_method: 'Bayar di Koperasi', contact_phone: '', notes: '' })
      setFinancing({ requested: false, down_payment: '', tenor_months: '12', margin_percent: '0' })
      await onRefresh()
      setMessage('Pesanan berhasil dibuat. Cek status di menu Pesanan Saya.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="space-y-5">
        <div className="kt-card p-6">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Katalog anggota</p>
          <h2 className="mt-1 text-2xl font-bold">Belanja produk koperasi</h2>
          <div className="mt-5 grid gap-3 md:grid-cols-[1fr_220px]">
            <label className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input className="w-full rounded-md border border-line py-3 pl-9 pr-3 text-sm" placeholder="Cari produk" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <select className="rounded-md border border-line px-4 py-3 text-sm" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="ALL">Semua kategori</option>
              {categories.filter((item) => item.status === 'ACTIVE').map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {filteredProducts.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-md border border-line bg-white shadow-sm">
              <img src={publicUrl(item.image)} alt={item.name} className="h-44 w-full object-cover" />
              <div className="p-5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-blue">{item.category}</p>
                <h3 className="mt-2 text-lg font-bold">{item.name}</h3>
                <p className="mt-2 text-sm text-muted">{item.description}</p>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold">{formatCurrency(item.price)}</p>
                    <p className="text-sm text-muted">Stok {item.stock} {item.unit}</p>
                  </div>
                  <button type="button" disabled={Number(item.stock) <= 0} onClick={() => addToCart(item)} className="inline-flex items-center gap-2 rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
                    <Plus className="h-4 w-4" />
                    Pilih
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <aside className="kt-card h-fit p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Keranjang</p>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
        <div className="mt-5 grid gap-3">
          {cart.map((item) => (
            <div key={item.product_id} className="rounded-md border border-line p-3">
              <div className="flex justify-between gap-3">
                <p className="font-semibold">{item.name}</p>
                <button type="button" aria-label="Hapus dari keranjang" onClick={() => setCart((current) => current.filter((row) => row.product_id !== item.product_id))}>
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <input className="w-20 rounded-md border border-line px-3 py-2" inputMode="numeric" value={item.quantity} onChange={(event) => updateQuantity(item.product_id, event.target.value)} />
                <p className="text-sm font-semibold">{formatCurrency(item.price * item.quantity)}</p>
              </div>
            </div>
          ))}
          {cart.length === 0 && <p className="text-sm text-muted">Belum ada produk dipilih.</p>}
        </div>
        <div className="mt-5 border-t border-line pt-4">
          <div className="grid gap-3">
            <select className="rounded-md border border-line px-3 py-2 text-sm" value={checkout.fulfillment_method} onChange={(event) => setCheckout((current) => ({ ...current, fulfillment_method: event.target.value }))}>
              <option>Ambil di Koperasi</option>
              <option>Kirim Internal</option>
            </select>
            <select className="rounded-md border border-line px-3 py-2 text-sm" value={checkout.payment_method} onChange={(event) => setCheckout((current) => ({ ...current, payment_method: event.target.value }))}>
              <option>Bayar di Koperasi</option>
              <option>Potong Gaji</option>
              {transferActive && <option>Transfer</option>}
            </select>
            {checkout.payment_method === 'Transfer' && (
              <div className="rounded-md border border-blue-100 bg-blue-50 p-3 text-sm leading-6 text-brand-blue">
                <p className="font-bold">Transfer ke {paymentSettings.bank_name}</p>
                <p>No. {paymentSettings.account_no} a.n. {paymentSettings.account_name}</p>
                <p>{paymentSettings.instructions}</p>
              </div>
            )}
            <input className="rounded-md border border-line px-3 py-2 text-sm" placeholder="No. HP konfirmasi" value={checkout.contact_phone} onChange={(event) => setCheckout((current) => ({ ...current, contact_phone: event.target.value }))} />
            <textarea className="min-h-20 rounded-md border border-line px-3 py-2 text-sm" placeholder="Catatan pesanan" value={checkout.notes} onChange={(event) => setCheckout((current) => ({ ...current, notes: event.target.value }))} />
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <label className="flex items-center gap-3 text-sm font-semibold">
              <input type="checkbox" checked={financing.requested} onChange={(event) => setFinancing((current) => ({ ...current, requested: event.target.checked }))} />
              Ajukan cicilan/pinjaman untuk pesanan ini
            </label>
            {financing.requested && (
              <div className="mt-3 grid gap-2">
                <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="numeric" placeholder="Uang muka" value={financing.down_payment} onChange={(event) => setFinancing((current) => ({ ...current, down_payment: event.target.value }))} />
                <select className="rounded-md border border-line px-3 py-2 text-sm" value={financing.tenor_months} onChange={(event) => setFinancing((current) => ({ ...current, tenor_months: event.target.value }))}>
                  {[6, 12, 18, 24, 36].map((month) => <option key={month} value={month}>{month} bulan</option>)}
                </select>
                <input className="rounded-md border border-line px-3 py-2 text-sm" inputMode="decimal" placeholder="Margin/bunga %" value={financing.margin_percent} onChange={(event) => setFinancing((current) => ({ ...current, margin_percent: event.target.value }))} />
                <div className="rounded-md bg-slate-50 p-3 text-sm text-muted">
                  Pokok pembiayaan {formatCurrency(financingPrincipal)} | estimasi angsuran {formatCurrency(monthlyInstallment)} / bulan
                </div>
              </div>
            )}
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <div className="flex justify-between text-sm text-muted">
              <span>Total barang</span>
              <span>{formatCurrency(cartTotal)}</span>
            </div>
            <div className="mt-2 flex justify-between font-bold">
              <span>Total sementara</span>
              <span>{formatCurrency(grandTotal)}</span>
            </div>
            <p className="mt-2 text-xs leading-5 text-muted">Biaya tambahan seperti ongkir atau pengurusan STNK akan ditentukan admin koperasi setelah pesanan masuk.</p>
            {financing.requested && (
              <div className="mt-2 flex justify-between text-sm font-semibold text-brand-blue">
                <span>Dibayar awal</span>
                <span>{formatCurrency(downPayment)}</span>
              </div>
            )}
            <button type="button" disabled={cart.length === 0} onClick={submitCheckout} className="mt-4 w-full rounded-md bg-brand-blue px-5 py-3 font-semibold text-white disabled:opacity-40">
              Checkout Pesanan
            </button>
          </div>
        </div>
      </aside>
    </div>
  )
}

function MemberOrdersPage({ orders, paymentSettings, onRefresh }) {
  const [message, setMessage] = useState('')
  const [proofFiles, setProofFiles] = useState({})

  async function cancelOrder(orderId) {
    setMessage('Membatalkan pesanan...')
    try {
      await apiRequest(`/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Batal', notes: 'Dibatalkan oleh anggota' }),
      })
      await onRefresh()
      setMessage('Pesanan berhasil dibatalkan.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function submitPaymentProof(order) {
    const file = proofFiles[order.id]
    if (!file) {
      setMessage('Pilih file bukti transfer dulu.')
      return
    }
    setMessage('Mengupload bukti transfer...')
    try {
      await uploadPaymentProof(order.id, file)
      setProofFiles((current) => ({ ...current, [order.id]: null }))
      await onRefresh()
      setMessage('Bukti transfer berhasil diupload.')
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="space-y-5">
      <section className="kt-card p-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">Pesanan saya</p>
        <h2 className="mt-1 text-2xl font-bold">Pantau status pesanan produk</h2>
        {message && <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm font-semibold text-brand-blue">{message}</p>}
      </section>
      {orders.map((order) => (
        <article key={order.id} className="kt-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold">{order.order_no}</h3>
                <OrderStatusBadge status={order.status} />
              </div>
              <p className="mt-1 text-sm text-muted">{formatCurrency(order.payable_amount || order.total_amount)} | {order.fulfillment_method} | {order.payment_method}</p>
            </div>
            {order.status === 'Diajukan' && (
              <button type="button" onClick={() => cancelOrder(order.id)} className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-red-600">
                Batalkan
              </button>
            )}
            <button type="button" onClick={() => window.print()} className="rounded-md border border-line px-4 py-2 text-sm font-semibold">
              Cetak Nota
            </button>
          </div>
          <div className="mt-4 grid gap-2">
            {order.items.map((item) => (
              <div key={`${order.id}-${item.product_id}`} className="flex justify-between gap-3 rounded-md bg-slate-50 px-3 py-2 text-sm">
                <span>{item.product_name} x {item.quantity} {item.unit}</span>
                <span className="font-semibold">{formatCurrency(item.subtotal)}</span>
              </div>
            ))}
          </div>
          {order.charges?.length > 0 && (
            <div className="mt-3 grid gap-2">
              {order.charges.map((charge, index) => (
                <div key={`${order.id}-member-charge-${index}`} className="flex justify-between gap-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  <span>{charge.description}</span>
                  <span className="font-semibold">{formatCurrency(charge.amount)}</span>
                </div>
              ))}
            </div>
          )}
          {Number(order.financing_requested) === 1 && (
            <div className="mt-4 rounded-md border border-green-100 bg-green-50 p-4 text-sm leading-6 text-brand-green">
              <p className="font-bold">Pengajuan cicilan: {order.financing_status}</p>
              <p>DP {formatCurrency(order.down_payment)} | Pokok {formatCurrency(order.financing_principal)} | Tenor {order.financing_tenor_months} bulan</p>
              <p>Estimasi angsuran {formatCurrency(order.monthly_installment)} / bulan</p>
            </div>
          )}
          {order.payment_method === 'Transfer' && (
            <div className="mt-4 rounded-md border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-brand-blue">
              <p className="font-bold">Nominal transfer: {formatCurrency(order.payable_amount || order.total_amount)}</p>
              <p>Transfer ke {paymentSettings.bank_name} {paymentSettings.account_no} a.n. {paymentSettings.account_name}</p>
              <p>Subtotal: {formatCurrency(order.base_amount || order.total_amount)} | Kode unik: {order.unique_code || '-'}</p>
              <p>Status bayar: {order.payment_status}</p>
              {order.payment_reference_no && <p>No referensi: {order.payment_reference_no} | Tanggal bayar: {formatDateTime(order.paid_at)}</p>}
              {order.payment_proof_url && (
                <div className="mt-3 rounded-md border border-blue-100 bg-white p-3">
                  <p className="font-bold text-ink">Bukti yang diupload</p>
                  <a href={order.payment_proof_url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-brand-blue">Lihat bukti transfer</a>
                  <p className="text-xs text-muted">Upload: {order.payment_proof_uploaded_at ? formatDateTime(order.payment_proof_uploaded_at) : '-'}</p>
                </div>
              )}
              {!['Selesai', 'Batal'].includes(order.status) && order.payment_status !== 'Terverifikasi' && (
                <div className="mt-3 grid gap-2 rounded-md border border-blue-100 bg-white p-3">
                  <label className="text-sm font-bold text-ink" htmlFor={`proof-${order.id}`}>Upload bukti transfer</label>
                  <input id={`proof-${order.id}`} aria-label="Upload bukti transfer" type="file" accept="image/*" className="rounded-md border border-line px-3 py-2 text-sm" onChange={(event) => setProofFiles((current) => ({ ...current, [order.id]: event.target.files?.[0] ?? null }))} />
                  <button type="button" onClick={() => submitPaymentProof(order)} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">
                    Kirim Bukti Transfer
                  </button>
                </div>
              )}
            </div>
          )}
          <OrderTimeline logs={order.logs} />
        </article>
      ))}
      {orders.length === 0 && <p className="kt-card p-6 text-sm text-muted">Belum ada pesanan.</p>}
    </div>
  )
}

function OrderStatusBadge({ status }) {
  const styles = {
    Diajukan: 'bg-blue-50 text-brand-blue',
    Diproses: 'bg-yellow-50 text-yellow-700',
    'Siap Diambil': 'bg-purple-50 text-purple-700',
    Selesai: 'bg-green-50 text-brand-green',
    Batal: 'bg-red-50 text-red-600',
  }
  return <span className={`rounded-md px-2 py-1 text-xs font-semibold ${styles[status] ?? 'bg-slate-100 text-muted'}`}>{status}</span>
}

function ContentPage({ eyebrow, title, text, icon: Icon }) {
  return (
    <PageShell>
      <div className="mx-auto max-w-4xl rounded-md border border-line bg-white p-7 shadow-soft sm:p-10">
        <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-md bg-blue-50 text-brand-blue">
          <Icon className="h-7 w-7" />
        </div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-blue">{eyebrow}</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight">{title}</h1>
        <p className="mt-5 text-lg leading-8 text-muted">{text}</p>
      </div>
    </PageShell>
  )
}

function PageShell({ children }) {
  return <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">{children}</section>
}

function Footer() {
  return (
    <footer className="bg-blue-950 text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.25fr_0.8fr_0.8fr_1fr] lg:px-8">
        <div>
          <Link to="/" className="flex items-center gap-3">
            <img
              src={publicUrl('/images/logo-koperasi-ckb.jpg')}
              alt="Logo Koperasi CKB"
              className="h-12 w-12 rounded-md object-cover ring-1 ring-white/20"
            />
            <div className="leading-tight">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-200">CKB 2026</p>
              <p className="text-lg font-bold">Koperasi Karyawan</p>
            </div>
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-7 text-blue-100">
            Portal koperasi karyawan untuk layanan simpan pinjam, katalog produk, informasi anggota, dan operasional pendukung yang tertata dalam satu akses.
          </p>
        </div>

        <div>
          <p className="font-bold">Informasi</p>
          <div className="mt-4 grid gap-3 text-sm text-blue-100">
            <Link to="/tentang" className="hover:text-white">Profil Badan Usaha</Link>
            <Link to="/struktur-organisasi" className="hover:text-white">Struktur Organisasi</Link>
            <Link to="/faq" className="hover:text-white">FAQ</Link>
          </div>
        </div>

        <div>
          <p className="font-bold">Layanan</p>
          <div className="mt-4 grid gap-3 text-sm text-blue-100">
            <Link to="/layanan" className="hover:text-white">Simpan Pinjam</Link>
            <Link to="/produk" className="hover:text-white">Produk Katalog</Link>
            <Link to="/jasa-outsource" className="hover:text-white">Jasa Outsource</Link>
          </div>
        </div>

        <div>
          <p className="font-bold">Kontak</p>
          <div className="mt-4 grid gap-3 text-sm text-blue-100">
            <p className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              Area operasional CKB dan koperasi karyawan.
            </p>
            <p className="flex items-center gap-3">
              <Phone className="h-4 w-4 shrink-0 text-emerald-300" />
              Internal koperasi CKB
            </p>
            <p className="flex items-center gap-3">
              <Mail className="h-4 w-4 shrink-0 text-emerald-300" />
              admin@koperasi-ckb.local
            </p>
          </div>
          <Link to="/kontak" className="mt-6 inline-flex items-center justify-center rounded-md bg-white px-4 py-2.5 text-sm font-semibold text-blue-950 transition hover:bg-blue-50">
            Hubungi Pengurus
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-xs text-blue-200 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <p>Copyright 2026 CKB Koperasi Karyawan. Semua hak dilindungi.</p>
          <p>Portal anggota, produk, dan layanan koperasi.</p>
        </div>
      </div>
    </footer>
  )
}

export default App
