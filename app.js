// ============================================================================
// PT BANK PBS INBI SYARIAH (bankpbsinbi) - CORE BANKING SYARIAH (FINAL v7)
// Standar Operasional BSI • Maker-Checker-Signer-BO • Terhubung ke print-doc.js
// ============================================================================

import { printBankDocument, formatRp, formatWaktuWIB } from './print-doc.js';

const SUPABASE_URL = 'https://dyauujhoxgkjyqlknezn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_QBwV8Oc-e13nElI4MpcJ_Q_L9doXUiC';
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const ALL_VIEWS = [
  'dashboard',
  'approvals',
  'cif-accounts',
  'teller-transfer',
  'payment-qris',
  'card-sdb',
  'financing',
  'wealth-ziswaf',
  'accounting-reports',
  'audit-trail'
];

// Standar Produk Simpanan BSI (Prefix Rekening 10 Digit & Setoran Awal Minimal)
const SAVINGS_PRODUCTS = [
  { label: 'INBI Tabungan Easy Wadiah (Wadiah Yad Dhamanah)', prefix: '700', currency: 'IDR', minDeposit: 100000, nisbah: 'Bonus Wadiah' },
  { label: 'INBI Tabungan Easy Mudharabah (Nisbah 30:70)', prefix: '701', currency: 'IDR', minDeposit: 100000, nisbah: '30% Nasabah : 70% Bank' },
  { label: 'INBI Tabungan Haji Mabrur (Wadiah - Siskohat)', prefix: '705', currency: 'IDR', minDeposit: 100000, nisbah: 'Porsi Haji Min Rp 25 Jt' },
  { label: 'INBI Tabungan Umrah Baitullah (Mudharabah 30:70)', prefix: '701', currency: 'IDR', minDeposit: 100000, nisbah: '30% Nasabah : 70% Bank' },
  { label: 'INBI Tabungan Junior / SimPel Pelajar (Wadiah)', prefix: '700', currency: 'IDR', minDeposit: 20000, nisbah: 'Bebas Biaya Admin' },
  { label: 'INBI Tabungan Pensiun Berkah (Mudharabah 35:65)', prefix: '701', currency: 'IDR', minDeposit: 50000, nisbah: '35% Nasabah : 65% Bank' },
  { label: 'INBI Tabungan Rencana Pendidikan (Mudharabah 40:60)', prefix: '701', currency: 'IDR', minDeposit: 100000, nisbah: '40% Nasabah : 60% Bank' },
  { label: 'INBI Tabungan Bisnis Syariah (Mudharabah 45:55)', prefix: '701', currency: 'IDR', minDeposit: 1000000, nisbah: '45% Nasabah : 55% Bank' },
  { label: 'INBI Giro Syariah Perorangan / Korporasi (Wadiah)', prefix: '700', currency: 'IDR', minDeposit: 2500000, nisbah: 'Giro Operasional' },
  { label: 'INBI Deposito Berjangka Syariah (Mudharabah 55:45)', prefix: '708', currency: 'IDR', minDeposit: 5000000, nisbah: '55% Nasabah : 45% Bank' },
  { label: 'INBI Tabungan Valas USD (Wadiah Yad Dhamanah)', prefix: '702', currency: 'USD', minDeposit: 50, nisbah: 'Valas USD' }
];

const ROLE_CONFIG = {
  cs: {
    shortName: 'CS',
    label: 'Customer Service (Maker)',
    unit: 'Layanan Nasabah & Pembukaan Rekening',
    group: 'MAKER',
    approvalModules: ['PEMBUKAAN REKENING', 'LAYANAN CS'],
    views: ['dashboard', 'cif-accounts', 'card-sdb'],
    maxLimit: 0,
    jobDesc: 'Maker Non-Tunai: Registrasi CIF/KYC + SLIK OJK, pembukaan/blokir/tutup rekening INBI, kartu ATM, buku tabungan, SDB, dan tiket komplain. Wajib approval CS Supervisor.'
  },
  csspv: {
    shortName: 'CS SPV',
    label: 'Customer Service Supervisor (Checker)',
    unit: 'Supervisi Layanan Nasabah',
    group: 'CHECKER',
    approvalModules: ['PEMBUKAAN REKENING', 'LAYANAN CS'],
    views: ['dashboard', 'approvals', 'cif-accounts', 'card-sdb'],
    maxLimit: 500000000,
    jobDesc: 'Checker Layanan Non-Tunai: Verifikasi dokumen KYC/CIF, persetujuan pembukaan rekening (APPROVE_LIVE / IHLD / REJECT), otorisasi kartu ATM/SDB, dan pengawasan SLA.'
  },
  teller: {
    shortName: 'Teller',
    label: 'Teller Frontliner (Maker)',
    unit: 'Layanan Kas Khazanah & Transfer',
    group: 'MAKER',
    approvalModules: ['TELLER'],
    views: ['dashboard', 'teller-transfer', 'payment-qris'],
    maxLimit: 0,
    jobDesc: 'Maker Transaksi Kas & Kliring: Melayani Setor/Tarik Tunai (saldo mengendap min Rp 50rb), Overbooking, BI-FAST (maks Rp 250jt), SKNBI, BI-RTGS (min Rp 100jt), INBI QRIS, VA, dan PPOB.'
  },
  tellerspv: {
    shortName: 'Teller SPV',
    label: 'Teller Supervisor (Checker)',
    unit: 'Supervisi Kas & Transfer',
    group: 'CHECKER',
    approvalModules: ['TELLER'],
    views: ['dashboard', 'approvals', 'teller-transfer', 'payment-qris'],
    maxLimit: 100000000,
    jobDesc: 'Checker Kas & Transfer: Validasi slip fisik vs inputan Teller. Wewenang otorisasi kas & transfer hingga Rp 100.000.000 (di atas Rp 100 juta wajib BOSM / Branch Manager).'
  },
  funding: {
    shortName: 'Funding',
    label: 'Funding & Wealth Officer (Maker)',
    unit: 'Penghimpunan Dana, Sukuk & ZISWAF INBI',
    group: 'MAKER',
    approvalModules: ['PEMBUKAAN REKENING'],
    views: ['dashboard', 'cif-accounts', 'wealth-ziswaf'],
    maxLimit: 0,
    jobDesc: 'Maker Dana & Wealth: Penempatan INBI Deposito Syariah, Zakat Maal/Infaq, Wakaf Uang (CWLD INBI), Sukuk Ritel Syariah, Reksa Dana Syariah, dan Sharf Valas.'
  },
  ao: {
    shortName: 'AO',
    label: 'Account Officer (Maker)',
    unit: 'Pembiayaan & Bisnis Syariah',
    group: 'MAKER',
    approvalModules: ['PEMBIAYAAN'],
    views: ['dashboard', 'cif-accounts', 'financing'],
    maxLimit: 0,
    jobDesc: 'Maker Pembiayaan: Menginput permohonan INBI Griya Hasanah, Mitraguna, KUR Syariah UMKM, Musyarakah, Mudharabah, dan Cicil Emas/Rahn beserta pengecekan SLIK OJK.'
  },
  analyst: {
    shortName: 'Analyst',
    label: 'Financing Analyst (Checker)',
    unit: 'Komite & Analisis Kelayakan Pembiayaan',
    group: 'CHECKER',
    approvalModules: ['PEMBIAYAAN'],
    views: ['dashboard', 'approvals', 'financing'],
    maxLimit: 250000000,
    jobDesc: 'Checker Komite Pembiayaan: Analisis SLIK OJK, rasio angsuran (RPC), kelayakan agunan, serta keputusan persetujuan komite hingga plafon Rp 250.000.000.'
  },
  financing: {
    shortName: 'Fin. Support',
    label: 'Financing Support & Legal (Eksekutor)',
    unit: 'Administrasi Akad & Pencairan Pembiayaan',
    group: 'BACKOFFICE',
    approvalModules: ['PEMBIAYAAN'],
    views: ['dashboard', 'approvals', 'financing'],
    maxLimit: Infinity,
    jobDesc: 'Eksekutor Legal & Pencairan: Memeriksa kelengkapan dokumen akad syariah, mencetak SP3, dan menyelesaikan settlement pencairan.'
  },
  collection: {
    shortName: 'Collection',
    label: 'Collection & Remedial',
    unit: 'Monitoring & Penagihan Angsuran',
    group: 'MAKER',
    approvalModules: [],
    views: ['dashboard', 'financing'],
    maxLimit: 0,
    jobDesc: 'Monitoring Kolektibilitas: Memantau jadwal jatuh tempo angsuran pembiayaan dan mengeksekusi pembayaran cicilan bulanan dari rekening nasabah hingga lunas.'
  },
  bmgr: {
    shortName: 'BMGR',
    label: 'Business Manager (Checker)',
    unit: 'Manajemen Bisnis & Pembiayaan',
    group: 'CHECKER',
    approvalModules: ['PEMBUKAAN REKENING', 'PEMBIAYAAN'],
    views: ['dashboard', 'approvals', 'cif-accounts', 'financing', 'wealth-ziswaf'],
    maxLimit: 500000000,
    jobDesc: 'Checker Bisnis Cabang: Mengawasi pencapaian target DPK & Pembiayaan, serta otorisasi komite pembiayaan hingga plafon Rp 500.000.000.'
  },
  backoffice: {
    shortName: 'Back Office',
    label: 'Back Office Operations (Settlement)',
    unit: 'Operasional Kliring & Pembukuan',
    group: 'BACKOFFICE',
    approvalModules: ['ALL'],
    views: ['dashboard', 'approvals', 'accounting-reports'],
    maxLimit: Infinity,
    jobDesc: 'Settlement & Pembukuan: Menyelesaikan transaksi berstatus LIVE (COMPLETE_BO), menjalankan distribusi bagi hasil Mudharabah (EOD), dan memeriksa Neraca PSAK 101.'
  },
  boh: {
    shortName: 'BOH',
    label: 'Back Office Head (BOH)',
    unit: 'Kepala Operasional Back Office',
    group: 'BACKOFFICE',
    approvalModules: ['ALL'],
    views: ['dashboard', 'approvals', 'accounting-reports', 'audit-trail'],
    maxLimit: Infinity,
    jobDesc: 'Supervisi Back Office: Validasi tutup buku harian (End of Day), distribusi bagi hasil bulanan, otorisasi settlement lintas unit, dan neraca cabang.'
  },
  ico: {
    shortName: 'ICO (Audit)',
    label: 'Internal Control Officer (Audit)',
    unit: 'Kepatuhan & Pengendalian Internal',
    group: 'AUDITOR',
    approvalModules: [],
    views: ['dashboard', 'accounting-reports', 'audit-trail'],
    maxLimit: Infinity,
    jobDesc: 'Audit & Kontrol Independen: Mengaudit seluruh aktivitas petugas, memeriksa jurnal akuntansi, dan melakukan Reversal transaksi salah input.'
  },
  bosm: {
    shortName: 'BOSM',
    label: 'Branch Operation & Service Manager (BOSM)',
    unit: 'Pimpinan Operasional Cabang INBI-001',
    group: 'SUPERVISOR_ALL',
    approvalModules: ['ALL'],
    views: ALL_VIEWS,
    maxLimit: 1000000000,
    jobDesc: 'Pimpinan Operasional Cabang: Mengawasi seluruh layanan Frontliner & Back Office, serta override otorisasi transaksi nominal besar di atas limit Supervisor.'
  },
  bm: {
    shortName: 'Branch Mgr',
    label: 'Branch Manager (Pimpinan Cabang)',
    unit: 'Kepala Cabang PT BANK PBS INBI SYARIAH',
    group: 'SUPERVISOR_ALL',
    approvalModules: ['ALL'],
    views: ALL_VIEWS,
    maxLimit: Infinity,
    jobDesc: 'Pimpinan Tertinggi Cabang: Memiliki akses penuh seluruh modul operasional, pembiayaan, neraca, audit, dan wewenang otorisasi tanpa batas limit.'
  },
  dosen: {
    shortName: 'Dosen (All)',
    label: 'Dosen / Supervisor Lab',
    unit: 'Pengawas & Evaluasi Praktikum Perbankan Syariah',
    group: 'SUPERVISOR_ALL',
    approvalModules: ['ALL'],
    views: ALL_VIEWS,
    maxLimit: Infinity,
    jobDesc: 'Super-Control & Demonstrasi Lab: Wewenang penuh atas seluruh modul, otorisasi semua divisi, dan berpindah tampilan meja pegawai dalam 1 klik.'
  }
};

const STORAGE_KEY = 'bankpbsinbi_session_v7';

let state = {
  emp: null,
  activeView: 'dashboard',
  inquiryQuery: '',
  realtimeChannel: null,
  pollingTimer: null,
  lastPendingCount: 0,
  cache: {
    customers: [],
    accounts: [],
    transactions: [],
    financing: [],
    approvals: [],
    payments: [],
    complaints: [],
    journals: [],
    audits: []
  }
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function getEffectiveRoleKey() {
  if (!state.emp) return 'cs';
  if (state.emp.role === 'dosen' && state.emp.simulated_role) return state.emp.simulated_role;
  return state.emp.role;
}

function getEffectiveMeta() {
  return ROLE_CONFIG[getEffectiveRoleKey()] || ROLE_CONFIG.cs;
}

function isDosenBase() {
  return state.emp && state.emp.role === 'dosen';
}

function isSimulatingOtherDesk() {
  return isDosenBase() && Boolean(state.emp.simulated_role) && state.emp.simulated_role !== 'dosen';
}

function formatIDR(val) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(Number(val) || 0);
}

function formatUSD(val) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(val) || 0);
}

function formatNumber(val) {
  return new Intl.NumberFormat('id-ID').format(Number(val) || 0);
}

function formatDateTimeWIB(isoStr) {
  const d = isoStr ? new Date(isoStr) : new Date();
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }) + ' WIB';
}

function formatTimeOnlyWIB(isoStr) {
  const d = isoStr ? new Date(isoStr) : new Date();
  if (isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function generateRefNo(prefix = 'INBI') {
  const ymd = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `${prefix}-${ymd}-${Math.floor(100000 + Math.random() * 900000)}`;
}

// Nomor Rekening 10 Digit Standar BSI (700/701/702/705/708)
function generateAccountNumberByProduct(productLabel) {
  const found = SAVINGS_PRODUCTS.find((p) => p.label === productLabel);
  const prefix = found ? found.prefix : '700';
  return `${prefix}${Math.floor(1000000 + Math.random() * 9000000)}`;
}

function generateCIF() {
  return `CIF${Math.floor(10000000 + Math.random() * 89999999)}`;
}

function getStatusBadge(status) {
  const s = (status || 'INAU').toUpperCase();
  const map = {
    LIVE: 'background:#dcfce7;color:#166534;border:1px solid #86efac;',
    COMPLETED: 'background:#dbeafe;color:#1e40af;border:1px solid #93c5fd;',
    INAU: 'background:#fef3c7;color:#92400e;border:1px solid #fcd34d;',
    IHLD: 'background:#ffedd5;color:#9a3412;border:1px solid #fdba74;',
    FROZEN: 'background:#e0e7ff;color:#3730a3;border:1px solid #a5b4fc;',
    CLOSED: 'background:#f1f5f9;color:#475569;border:1px solid #94a3b8;',
    REJECTED: 'background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;',
    REVERSED: 'background:#f3e8ff;color:#6b21a8;border:1px solid #d8b4fe;',
    OPEN: 'background:#fef3c7;color:#92400e;border:1px solid #fcd34d;',
    RESOLVED: 'background:#dcfce7;color:#166534;border:1px solid #86efac;'
  };
  const style = map[s] || 'background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;';
  return `<span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;${style}">${escapeHTML(s)}</span>`;
}

function getNextStepGuidance(moduleName, status, amount = 0) {
  const mod = (moduleName || '').toUpperCase();
  const st = (status || 'INAU').toUpperCase();
  const amt = Number(amount) || 0;

  if (st === 'REJECTED') return 'Ditolak oleh Supervisor (Proses Dihentikan)';
  if (st === 'COMPLETED') return 'Tuntas di Back Office (Sudah Masuk Neraca Cabang)';
  if (st === 'IHLD') return 'Ditahan (Hold) — Perlu Perbaikan Data oleh Maker';

  if (st === 'INAU') {
    if (mod.includes('REKENING') || mod.includes('CS')) return 'Menunggu Otorisasi CS Supervisor (csspv)';
    if (mod.includes('TELLER')) {
      return amt > 100000000
        ? 'Nominal > Rp 100 Jt: Wajib Otorisasi BOSM / Branch Manager'
        : 'Menunggu Otorisasi Teller Supervisor (tellerspv)';
    }
    if (mod.includes('PEMBIAYAAN')) {
      return amt > 250000000
        ? 'Plafon > Rp 250 Jt: Wajib Komite BMGR / Branch Manager'
        : 'Menunggu Persetujuan Financing Analyst (analyst)';
    }
    return 'Menunggu Otorisasi Supervisor Divisi';
  }

  if (st === 'LIVE') {
    if (mod.includes('PEMBIAYAAN')) return 'Komite Setuju! Lanjut Settlement Akad di Financing Support / BO';
    if (mod.includes('REKENING')) return 'Rekening Aktif! Nasabah Siap Setor Tunai di Meja Teller';
    return 'Sudah LIVE! Lanjut Settlement di Meja Back Office (COMPLETE_BO)';
  }

  return 'Proses Operasional';
}

function isApprovalRelevantToEffectiveRole(app) {
  if (!state.emp) return false;
  const effMeta = getEffectiveMeta();
  if (effMeta.group === 'SUPERVISOR_ALL' || effMeta.group === 'BACKOFFICE') return true;
  const allowedMods = effMeta.approvalModules || [];
  if (allowedMods.includes('ALL')) return true;
  const mod = (app.module_name || '').toUpperCase();
  return allowedMods.some((prefix) => mod.includes(prefix));
}

function showToast(message, type = 'info') {
  const container = $('#toast-container');
  if (!container) return;
  const colors = { success: '#065f46', error: '#991b1b', warning: '#92400e', info: '#1e3a8a' };
  const bgColors = { success: '#ecfdf5', error: '#fef2f2', warning: '#fffbeb', info: '#eff6ff' };
  const borderColors = { success: '#10b981', error: '#ef4444', warning: '#f59e0b', info: '#3b82f6' };

  const toast = document.createElement('div');
  toast.style.cssText = `background:${bgColors[type] || bgColors.info};color:${colors[type] || colors.info};border-left:4px solid ${borderColors[type] || borderColors.info};padding:12px 16px;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.12);margin-bottom:10px;font-size:13px;font-weight:500;max-width:340px;transition:opacity 0.3s ease;z-index:9999;`;
  toast.innerHTML = escapeHTML(message);
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 4200);
}

function applyKelasFilter(queryBuilder) {
  if (!state.emp) return queryBuilder;
  const kelas = (state.emp.kelas || '').toUpperCase();
  return (kelas && kelas !== 'ALL') ? queryBuilder.eq('kelas', kelas) : queryBuilder;
}

function getActiveKelasLabel() {
  if (!state.emp) return '-';
  return state.emp.kelas === 'ALL' ? 'SEMUA KELAS (DOSEN)' : `KELAS ${state.emp.kelas}`;
}

async function writeAuditLog(action, moduleName, refId, details) {
  if (!state.emp) return;
  const effKey = getEffectiveRoleKey();
  const roleTag = isSimulatingOtherDesk() ? `dosen [demo:${effKey}]` : state.emp.role;
  try {
    await supabase.from('audit_log').insert([{
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      username: state.emp.username,
      role: roleTag,
      action,
      module: moduleName,
      ref_id: refId || '-',
      details: typeof details === 'string' ? details : JSON.stringify(details),
      created_at: new Date().toISOString()
    }]);
  } catch (err) {
    console.warn('Audit log warning:', err.message);
  }
}

async function postJournalEntry({ refNo, description, debitAccount, creditAccount, amount, currency = 'IDR' }) {
  if (!state.emp || !amount || Number(amount) <= 0) return;
  const numAmount = Number(amount);
  const now = new Date().toISOString();
  await supabase.from('journal_entries').insert([
    {
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      ref_no: refNo,
      description,
      account_code: debitAccount.split(' - ')[0] || '10101',
      account_name: debitAccount,
      debit: numAmount,
      credit: 0,
      currency,
      created_at: now
    },
    {
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      ref_no: refNo,
      description,
      account_code: creditAccount.split(' - ')[0] || '20101',
      account_name: creditAccount,
      debit: 0,
      credit: numAmount,
      currency,
      created_at: now
    }
  ]);
}

function saveSession(empData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(empData));
}

function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
  state.emp = null;
  if (state.realtimeChannel) {
    supabase.removeChannel(state.realtimeChannel);
    state.realtimeChannel = null;
  }
  if (state.pollingTimer) {
    clearInterval(state.pollingTimer);
    state.pollingTimer = null;
  }
}

function showLoginError(msg) {
  const errorBox = $('#login-error');
  if (errorBox) {
    errorBox.textContent = msg;
    errorBox.classList.remove('hidden');
    errorBox.style.display = 'block';
  } else {
    showToast(msg, 'error');
  }
}

function hideLoginError() {
  const errorBox = $('#login-error');
  if (errorBox) {
    errorBox.textContent = '';
    errorBox.classList.add('hidden');
    errorBox.style.display = 'none';
  }
}

async function handleLogin(e) {
  e.preventDefault();
  hideLoginError();

  const username = ($('#login-username')?.value || '').trim().toLowerCase();
  const password = ($('#login-password')?.value || '').trim();
  const kelasRaw = ($('#login-kelas')?.value || '').trim().toUpperCase();
  const petugas = ($('#login-petugas')?.value || '').trim();

  if (!username || !password || !kelasRaw || !petugas) {
    showLoginError('Semua kolom wajib diisi (Role Meja, Kode Kelas, Nama Petugas, dan Kata Sandi).');
    return;
  }

  if (kelasRaw !== 'ALL' && kelasRaw.length !== 4) {
    showLoginError('Kode Kelas harus 4 digit awal NIM (contoh: 2425) atau ketik ALL untuk Dosen.');
    return;
  }

  const submitBtn = $('#btn-login') || $('#login-form button[type="submit"]');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Memverifikasi Akses...';
  }

  try {
    let profile = null;
    const { data: rpcData, error: rpcError } = await supabase.rpc('rpc_get_employee_profile', { p_username: username, p_password: password });

    if (!rpcError && rpcData) {
      profile = Array.isArray(rpcData) ? rpcData[0] : rpcData;
    } else {
      const { data: empRow, error: empErr } = await supabase.from('employees').select('*').eq('username', username).maybeSingle();
      if (!empErr && empRow) {
        if (empRow.password && empRow.password !== password) throw new Error('Kata sandi tidak sesuai. Sandi bersama praktikum: inbi1234');
        profile = empRow;
      } else if (password === 'inbi1234') {
        profile = { username, role: username };
      } else {
        throw new Error('Kata sandi salah atau role tidak ditemukan. Gunakan sandi: inbi1234');
      }
    }

    const roleKey = (profile?.role || username).toLowerCase();
    const roleMeta = ROLE_CONFIG[roleKey] || ROLE_CONFIG.cs;

    const sessionEmp = {
      id: profile?.id || username,
      username,
      role: roleKey,
      simulated_role: roleKey === 'dosen' ? 'dosen' : null,
      role_label: roleMeta.label,
      unit: profile?.unit || roleMeta.unit,
      kelas: kelasRaw,
      nama_petugas: petugas,
      login_at: new Date().toISOString()
    };

    state.emp = sessionEmp;
    saveSession(sessionEmp);
    await writeAuditLog('LOGIN', 'AUTH', username, `Login berhasil sebagai ${roleMeta.label} (${kelasRaw})`);
    enterAppShell();
    showToast(`Selamat bertugas, ${petugas} (${roleMeta.label})`, 'success');
  } catch (err) {
    showLoginError(err.message || 'Gagal melakukan autentikasi ke server.');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Masuk ke Meja Core Banking';
    }
  }
}

function handleLogout() {
  if (state.emp) writeAuditLog('LOGOUT', 'AUTH', state.emp.username, 'Keluar dari sesi praktikum');
  clearSession();
  const appShell = $('#app-shell');
  const loginScreen = $('#login-screen');
  if (appShell) {
    appShell.classList.add('hidden');
    appShell.style.display = 'none';
  }
  if (loginScreen) {
    loginScreen.classList.remove('hidden');
    loginScreen.style.display = '';
  }
  showToast('Anda telah keluar dari sistem Core Banking.', 'info');
}

function renderDosenSwitcherBar() {
  const bar = $('#dosen-switcher-bar');
  const btnWrap = $('#dosen-role-buttons');
  const activeLbl = $('#dosen-active-demo-label');
  if (!bar || !btnWrap) return;

  if (!isDosenBase()) {
    bar.classList.add('hidden');
    bar.style.display = 'none';
    return;
  }

  bar.classList.remove('hidden');
  bar.style.display = 'block';

  const currentSim = getEffectiveRoleKey();
  const currentMeta = getEffectiveMeta();
  if (activeLbl) {
    activeLbl.textContent = currentSim === 'dosen' ? 'Mode Aktif: DOSEN (Super-View Semua Divisi)' : `Mode Peragaan: ${currentMeta.label}`;
  }

  const orderedRoles = ['dosen', 'cs', 'csspv', 'teller', 'tellerspv', 'funding', 'ao', 'analyst', 'financing', 'collection', 'bmgr', 'backoffice', 'boh', 'ico', 'bosm', 'bm'];

  btnWrap.innerHTML = orderedRoles.map((rKey) => {
    const meta = ROLE_CONFIG[rKey];
    const isActive = currentSim === rKey;
    const bg = isActive ? '#0f766e' : (rKey === 'dosen' ? '#854d0e' : '#ffffff');
    const color = isActive || rKey === 'dosen' ? '#ffffff' : '#1e293b';
    const border = isActive ? '2px solid #0f766e' : '1px solid #cbd5e1';

    return `<button type="button" class="btn-dosen-switch" data-role="${rKey}" style="padding:4px 9px;border-radius:5px;font-size:11.5px;font-weight:700;cursor:pointer;background:${bg};color:${color};border:${border};">${rKey === 'dosen' ? '★ Mode Dosen (All)' : escapeHTML(meta.shortName)}</button>`;
  }).join('');

  $$('.btn-dosen-switch', btnWrap).forEach((btn) => {
    btn.addEventListener('click', () => switchDosenSimulatedRole(btn.getAttribute('data-role')));
  });
}

function switchDosenSimulatedRole(targetRole) {
  if (!isDosenBase()) return;
  state.emp.simulated_role = targetRole;
  saveSession(state.emp);

  const meta = getEffectiveMeta();
  applyRoleWorkspaceUI();
  checkIncomingJobs(true);
  navigateTo(meta.views.includes(state.activeView) ? state.activeView : 'dashboard');
  showToast(targetRole === 'dosen' ? 'Kembali ke Mode Dosen (Super-View Penuh).' : `Tampilan berubah menjadi meja: ${meta.label}`, 'info');
}

function applyRoleWorkspaceUI() {
  const emp = state.emp;
  if (!emp) return;
  const effMeta = getEffectiveMeta();

  if ($('#sb-user-name')) $('#sb-user-name').textContent = `${emp.nama_petugas} (${emp.kelas})`;
  if ($('#sb-user-role')) $('#sb-user-role').textContent = isSimulatingOtherDesk() ? `[DEMO] ${effMeta.label}` : effMeta.label;
  if ($('#sb-user-unit')) $('#sb-user-unit').textContent = `${effMeta.unit} • ${getActiveKelasLabel()}`;

  $$('[data-view]').forEach((navEl) => {
    navEl.style.display = effMeta.views.includes(navEl.getAttribute('data-view')) ? '' : 'none';
  });

  renderDosenSwitcherBar();
}

function enterAppShell() {
  const loginScreen = $('#login-screen');
  const appShell = $('#app-shell');
  if (loginScreen) {
    loginScreen.classList.add('hidden');
    loginScreen.style.display = 'none';
  }
  if (appShell) {
    appShell.classList.remove('hidden');
    appShell.style.display = '';
  }

  applyRoleWorkspaceUI();
  setupRealtimeApprovals();
  checkIncomingJobs(true);
  navigateTo(state.activeView || 'dashboard');
}

function navigateTo(viewName) {
  if (!state.emp) return;
  const effMeta = getEffectiveMeta();
  if (!effMeta.views.includes(viewName)) {
    showToast(`Akses Dibatasi: Modul ini di luar wewenang meja ${effMeta.label}.`, 'warning');
    viewName = 'dashboard';
  }
  state.activeView = viewName;
  $$('[data-view]').forEach((el) => {
    el.classList.toggle('active', el.getAttribute('data-view') === viewName);
  });
  renderCurrentView();
}

function updateLiveEstafetBar(approvalsList) {
  const feedEl = $('#estafet-feed');
  const clockEl = $('#estafet-clock');
  if (!feedEl) return;

  if (clockEl) clockEl.textContent = `Update: ${formatTimeOnlyWIB(new Date().toISOString())} WIB`;

  const latest = (approvalsList || []).slice(0, 4);
  if (latest.length === 0) {
    feedEl.innerHTML = `<div style="color:#94a3b8;">Belum ada pergerakan berkas di ${escapeHTML(getActiveKelasLabel())}. Input pertama dari CS/Teller/AO akan langsung tampil di sini.</div>`;
    return;
  }

  feedEl.innerHTML = latest.map((item) => {
    const st = (item.status || 'INAU').toUpperCase();
    const nextStep = getNextStepGuidance(item.module_name, st, item.amount);
    const maker = item.maker_name || item.nama_petugas || 'Petugas';
    const checkerInfo = item.checker_name ? ` (Oleh: ${item.checker_name})` : '';
    const icon = st === 'COMPLETED' ? '🏁' : (st === 'LIVE' ? '✅' : (st === 'REJECTED' ? '❌' : '🔔'));

    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(255,255,255,0.06);padding:4px 8px;border-radius:4px;flex-wrap:wrap;">
        <span>${icon} <strong style="color:#5eead4;">[${formatTimeOnlyWIB(item.updated_at || item.created_at)}]</strong> <strong>${escapeHTML(maker)}</strong> &bull; ${escapeHTML(item.description || item.module_name)} ${getStatusBadge(st)}</span>
        <span style="color:#fde68a;font-size:11.5px;font-weight:600;">➔ ${escapeHTML(nextStep)}${escapeHTML(checkerInfo)}</span>
      </div>
    `;
  }).join('');
}

function setupRealtimeApprovals() {
  if (state.realtimeChannel) supabase.removeChannel(state.realtimeChannel);
  state.realtimeChannel = supabase
    .channel('bankpbsinbi-realtime-estafet')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'approvals' }, (payload) => {
      const record = payload.new || payload.old;
      if (!record) return;
      if (state.emp.kelas !== 'ALL' && record.kelas !== state.emp.kelas) return;
      checkIncomingJobs(false);
      if (['approvals', 'dashboard'].includes(state.activeView)) renderCurrentView();
    })
    .subscribe();

  if (state.pollingTimer) clearInterval(state.pollingTimer);
  state.pollingTimer = setInterval(() => checkIncomingJobs(false), 10000);
}

async function checkIncomingJobs(isInitial = false) {
  if (!state.emp) return;
  const effMeta = getEffectiveMeta();
  try {
    let query = supabase.from('approvals').select('*').order('created_at', { ascending: false });
    query = applyKelasFilter(query);
    const { data, error } = await query;
    if (error) return;

    const rows = data || [];
    state.cache.approvals = rows;
    updateLiveEstafetBar(rows);

    const myQueue = rows.filter((r) => {
      const st = (r.status || '').toUpperCase();
      if (!isApprovalRelevantToEffectiveRole(r)) return false;
      if (effMeta.group === 'BACKOFFICE') return st === 'LIVE';
      if (effMeta.group === 'CHECKER') return ['INAU', 'IHLD'].includes(st);
      if (effMeta.group === 'SUPERVISOR_ALL') return ['INAU', 'IHLD', 'LIVE'].includes(st);
      return false;
    });

    const badge = $('#badge-approvals');
    if (badge) {
      badge.textContent = myQueue.length;
      badge.style.display = myQueue.length > 0 ? 'inline-block' : 'none';
    }

    if (!isInitial && myQueue.length > state.lastPendingCount && myQueue.length > 0) {
      showToast(`Estafet Masuk ke Meja Anda: ${myQueue.length} berkas menunggu otorisasi!`, 'warning');
    }
    state.lastPendingCount = myQueue.length;
  } catch (err) {
    console.warn('checkIncomingJobs error:', err.message);
  }
}

async function fetchClassData() {
  const [custRes, accRes, trxRes, finRes, appRes, payRes, compRes, jrnRes, audRes] = await Promise.all([
    applyKelasFilter(supabase.from('customers').select('*').order('created_at', { ascending: false })),
    applyKelasFilter(supabase.from('accounts').select('*').order('created_at', { ascending: false })),
    applyKelasFilter(supabase.from('transactions').select('*').order('created_at', { ascending: false })),
    applyKelasFilter(supabase.from('financing').select('*').order('created_at', { ascending: false })),
    applyKelasFilter(supabase.from('approvals').select('*').order('created_at', { ascending: false })),
    applyKelasFilter(supabase.from('payments').select('*').order('created_at', { ascending: false })),
    applyKelasFilter(supabase.from('complaints').select('*').order('created_at', { ascending: false })),
    applyKelasFilter(supabase.from('journal_entries').select('*').order('created_at', { ascending: false })),
    applyKelasFilter(supabase.from('audit_log').select('*').order('created_at', { ascending: false }).limit(100))
  ]);

  state.cache.customers = custRes.data || [];
  state.cache.accounts = accRes.data || [];
  state.cache.transactions = trxRes.data || [];
  state.cache.financing = finRes.data || [];
  state.cache.approvals = appRes.data || [];
  state.cache.payments = payRes.data || [];
  state.cache.complaints = compRes.data || [];
  state.cache.journals = jrnRes.data || [];
  state.cache.audits = audRes.data || [];
  updateLiveEstafetBar(state.cache.approvals);
}

async function renderCurrentView() {
  const container = $('#view-container');
  if (!container) return;
  container.innerHTML = `<div style="padding:40px;text-align:center;color:#64748b;"><div style="font-weight:600;font-size:15px;">Memuat layar kerja PT BANK PBS INBI SYARIAH (${escapeHTML(getActiveKelasLabel())})...</div></div>`;

  try {
    await fetchClassData();
  } catch (err) {
    showToast(`Gagal memuat data database: ${err.message}`, 'error');
  }

  switch (state.activeView) {
    case 'dashboard': renderDashboard(container); break;
    case 'approvals': renderApprovals(container); break;
    case 'cif-accounts': renderCifAccounts(container); break;
    case 'teller-transfer': renderTellerTransfer(container); break;
    case 'payment-qris': renderPaymentQris(container); break;
    case 'card-sdb': renderCardSdb(container); break;
    case 'financing': renderFinancing(container); break;
    case 'wealth-ziswaf': renderWealthZiswaf(container); break;
    case 'accounting-reports': renderAccountingReports(container); break;
    case 'audit-trail': renderAuditTrail(container); break;
    default: renderDashboard(container);
  }
}

// ============================================================================
// 1. DASHBOARD MEJA
// ============================================================================
function renderDashboard(container) {
  const { accounts, financing, approvals, transactions } = state.cache;
  const effMeta = getEffectiveMeta();
  const liveAccounts = accounts.filter((a) => ['LIVE', 'COMPLETED'].includes((a.status || 'LIVE').toUpperCase()));
  const totalDPK_IDR = liveAccounts.filter((a) => (a.currency || 'IDR') === 'IDR').reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
  const totalDPK_USD = liveAccounts.filter((a) => a.currency === 'USD').reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
  const liveFinancing = financing.filter((f) => ['LIVE', 'COMPLETED'].includes((f.status || '').toUpperCase())).reduce((sum, f) => sum + (Number(f.principal_amount) || 0), 0);
  const pendingJobs = approvals.filter((a) => ['INAU', 'IHLD', 'LIVE'].includes((a.status || '').toUpperCase())).length;
  const recentTrx = transactions.slice(0, 20);
  const limitLabel = effMeta.maxLimit === Infinity
    ? 'Tanpa Batas Limit (Full Authority)'
    : (effMeta.maxLimit > 0 ? `Limit Otorisasi: s.d. ${formatIDR(effMeta.maxLimit)}` : 'Wewenang Input (Maker Only — Wajib Approval Supervisor)');

  container.innerHTML = `
    <div style="background:#f0fdfa;border:1px solid #99f6e4;border-left:4px solid #0d9488;padding:14px 16px;border-radius:8px;margin-bottom:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <span style="font-size:12px;font-weight:800;color:#0f766e;">TATA KELOLA MEJA: ${escapeHTML(effMeta.label.toUpperCase())}</span>
        <span style="font-size:11.5px;font-weight:700;background:#0f766e;color:#fff;padding:2px 8px;border-radius:4px;">${escapeHTML(limitLabel)}</span>
      </div>
      <div style="font-size:13px;color:#1e293b;margin-top:6px;">${escapeHTML(effMeta.jobDesc)}</div>
    </div>

    <div class="module-header" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px;">
      <div>
        <h2 style="margin:0;color:#0f172a;font-size:20px;">Dashboard Core Banking — PT BANK PBS INBI SYARIAH</h2>
        <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Lingkup Data: <strong>${escapeHTML(getActiveKelasLabel())}</strong> • Petugas: <strong>${escapeHTML(state.emp.nama_petugas)}</strong></p>
      </div>
      <button id="btn-refresh-dash" class="btn btn-secondary" style="padding:8px 14px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:600;">Segarkan Data</button>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-bottom:24px;">
      <div class="kpi-card" style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid #0d9488;">
        <div style="font-size:12px;color:#64748b;font-weight:600;">TOTAL DPK RUPIAH (IDR)</div>
        <div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:6px;">${formatIDR(totalDPK_IDR)}</div>
        <div style="font-size:11px;color:#0d9488;margin-top:4px;">${liveAccounts.filter((a) => (a.currency || 'IDR') === 'IDR').length} Rekening Aktif INBI</div>
      </div>
      <div class="kpi-card" style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid #0284c7;">
        <div style="font-size:12px;color:#64748b;font-weight:600;">TOTAL DPK VALAS (USD)</div>
        <div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:6px;">${formatUSD(totalDPK_USD)}</div>
        <div style="font-size:11px;color:#0284c7;margin-top:4px;">${liveAccounts.filter((a) => a.currency === 'USD').length} Rekening Valas INBI</div>
      </div>
      <div class="kpi-card" style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid #d97706;">
        <div style="font-size:12px;color:#64748b;font-weight:600;">PEMBIAYAAN INBI LIVE</div>
        <div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:6px;">${formatIDR(liveFinancing)}</div>
        <div style="font-size:11px;color:#d97706;margin-top:4px;">Portofolio Akad Syariah</div>
      </div>
      <div class="kpi-card" style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid #dc2626;">
        <div style="font-size:12px;color:#64748b;font-weight:600;">ESTAFET BERKAS AKTIF</div>
        <div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:6px;">${pendingJobs} Berkas</div>
        <div style="font-size:11px;color:#dc2626;margin-top:4px;">Dalam Proses Otorisasi / BO</div>
      </div>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f172a;">20 Transaksi Terakhir Cabang (${escapeHTML(getActiveKelasLabel())})</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">Waktu</th>
              <th style="padding:10px;">No. Referensi</th>
              <th style="padding:10px;">Jenis Layanan</th>
              <th style="padding:10px;">Rekening</th>
              <th style="padding:10px;">Nominal</th>
              <th style="padding:10px;">Status</th>
              <th style="padding:10px;">Petugas</th>
              <th style="padding:10px;">Resi</th>
            </tr>
          </thead>
          <tbody>
            ${recentTrx.length === 0 ? `<tr><td colspan="8" style="padding:20px;text-align:center;color:#94a3b8;">Belum ada transaksi pada kelas ini.</td></tr>` : recentTrx.map((t) => `
              <tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:10px;white-space:nowrap;">${formatDateTimeWIB(t.created_at)}</td>
                <td style="padding:10px;font-family:monospace;font-weight:600;">${escapeHTML(t.ref_no || t.id)}</td>
                <td style="padding:10px;">${escapeHTML(t.trx_type || '-')}</td>
                <td style="padding:10px;">${escapeHTML(t.account_number || '-')}</td>
                <td style="padding:10px;font-weight:600;">${t.currency === 'USD' ? formatUSD(t.amount) : formatIDR(t.amount)}</td>
                <td style="padding:10px;">${getStatusBadge(t.status)}</td>
                <td style="padding:10px;">${escapeHTML(t.nama_petugas || '-')} <span style="font-size:11px;color:#64748b;">(${escapeHTML(t.kelas || '-')})</span></td>
                <td style="padding:10px;"><button class="btn-print-trx" data-id="${escapeHTML(t.id)}" style="padding:4px 10px;background:#0f766e;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;">Cetak Resi</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  $('#btn-refresh-dash')?.addEventListener('click', () => renderCurrentView());
  $$('.btn-print-trx', container).forEach((btn) => {
    btn.addEventListener('click', () => {
      const trx = state.cache.transactions.find((item) => String(item.id) === btn.getAttribute('data-id'));
      if (trx) printTransactionSlip(trx);
    });
  });
}

// ============================================================================
// 2. OTORISASI & ANTREAN (FOUR-EYES PRINCIPLE)
// ============================================================================
function renderApprovals(container) {
  const { approvals } = state.cache;
  const effMeta = getEffectiveMeta();
  const isPureDosen = isDosenBase() && !isSimulatingOtherDesk();

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Otorisasi Berkas & Settlement Back Office</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Tata Kelola Four-Eyes Principle: <strong>Maker (INAU) &rarr; Checker Sesuai Limit Wewenang (APPROVE_LIVE / IHLD / REJECT) &rarr; Back Office (COMPLETE_BO)</strong></p>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">Waktu</th>
              <th style="padding:10px;">Ref / Divisi</th>
              <th style="padding:10px;">Uraian Transaksi</th>
              <th style="padding:10px;">Nominal</th>
              <th style="padding:10px;">Maker</th>
              <th style="padding:10px;">Status & Jalur Estafet</th>
              <th style="padding:10px;">Tindakan Wewenang Anda</th>
            </tr>
          </thead>
          <tbody>
            ${approvals.length === 0 ? `<tr><td colspan="7" style="padding:20px;text-align:center;color:#94a3b8;">Antrean otorisasi kosong.</td></tr>` : approvals.map((app) => {
              const st = (app.status || 'INAU').toUpperCase();
              const amt = Number(app.amount) || 0;
              const relevant = isApprovalRelevantToEffectiveRole(app);
              const isSelfMaker = !isPureDosen && (app.maker_name || '').toLowerCase() === (state.emp.nama_petugas || '').toLowerCase();
              const withinLimit = amt <= (effMeta.maxLimit ?? Infinity);
              const canCheck = relevant && !isSelfMaker && withinLimit && ['CHECKER', 'SUPERVISOR_ALL'].includes(effMeta.group) && ['INAU', 'IHLD'].includes(st);
              const canBO = relevant && ['BACKOFFICE', 'SUPERVISOR_ALL'].includes(effMeta.group) && st === 'LIVE';

              let statusReason = app.checker_name ? `Diproses: ${escapeHTML(app.checker_name)}` : 'Wewenang Divisi Lain';
              if (isSelfMaker && ['INAU', 'IHLD'].includes(st)) statusReason = 'Dilarang approve input sendiri (Four-Eyes Principle)';
              else if (relevant && !withinLimit && ['INAU', 'IHLD'].includes(st)) statusReason = `Melebihi Limit (${formatIDR(effMeta.maxLimit)}) ➔ Eskalasi ke BOSM / BM`;

              return `
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:10px;white-space:nowrap;">${formatDateTimeWIB(app.created_at)}</td>
                  <td style="padding:10px;"><div style="font-family:monospace;font-weight:700;">${escapeHTML(app.ref_no || app.record_id)}</div><div style="font-size:11px;color:#0f766e;font-weight:600;">${escapeHTML(app.module_name || '-')}</div></td>
                  <td style="padding:10px;">${escapeHTML(app.description || '-')}</td>
                  <td style="padding:10px;font-weight:600;">${formatIDR(amt)}</td>
                  <td style="padding:10px;">${escapeHTML(app.maker_name || app.nama_petugas || '-')}</td>
                  <td style="padding:10px;">${getStatusBadge(st)}<div style="font-size:11px;color:#64748b;margin-top:3px;">${escapeHTML(getNextStepGuidance(app.module_name, st, amt))}</div></td>
                  <td style="padding:10px;white-space:nowrap;">
                    ${canCheck ? `
                      <button class="btn-app-act" data-id="${escapeHTML(app.id)}" data-act="APPROVE_LIVE" style="padding:4px 8px;background:#16a34a;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;font-weight:600;margin-right:4px;">APPROVE LIVE</button>
                      <button class="btn-app-act" data-id="${escapeHTML(app.id)}" data-act="IHLD" style="padding:4px 8px;background:#d97706;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;font-weight:600;margin-right:4px;">HOLD</button>
                      <button class="btn-app-act" data-id="${escapeHTML(app.id)}" data-act="REJECT" style="padding:4px 8px;background:#dc2626;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;font-weight:600;">REJECT</button>
                    ` : ''}
                    ${canBO ? `<button class="btn-app-act" data-id="${escapeHTML(app.id)}" data-act="COMPLETE_BO" style="padding:4px 10px;background:#1d4ed8;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;font-weight:600;">COMPLETE BACK OFFICE</button>` : ''}
                    ${!canCheck && !canBO ? `<span style="font-size:11px;color:#64748b;">${statusReason}</span>` : ''}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  $$('.btn-app-act', container).forEach((btn) => {
    btn.addEventListener('click', async () => {
      await processApprovalAction(btn.getAttribute('data-id'), btn.getAttribute('data-act'));
    });
  });
}

async function processApprovalAction(approvalId, actionType) {
  const approval = state.cache.approvals.find((a) => String(a.id) === String(approvalId));
  if (!approval) return;

  const newStatusMap = { APPROVE_LIVE: 'LIVE', IHLD: 'IHLD', REJECT: 'REJECTED', COMPLETE_BO: 'COMPLETED' };
  const nextStatus = newStatusMap[actionType] || 'LIVE';
  const effKey = getEffectiveRoleKey();

  try {
    const { error: rpcError } = await supabase.rpc('rpc_process_approval', {
      p_approval_id: approval.id,
      p_action: actionType,
      p_checker_username: effKey,
      p_checker_name: state.emp.nama_petugas
    });

    if (rpcError) {
      await supabase.from('approvals').update({
        status: nextStatus,
        checker_username: effKey,
        checker_name: state.emp.nama_petugas,
        updated_at: new Date().toISOString()
      }).eq('id', approval.id);

      const targetTable = approval.target_table;
      const targetId = approval.record_id;
      if (targetTable && targetId) {
        const updatePayload = { status: nextStatus, approved_by: state.emp.nama_petugas };
        if (targetTable === 'financing') updatePayload.checker_username = effKey;
        await supabase.from(targetTable).update(updatePayload).eq('id', targetId);
      }

      if (actionType === 'APPROVE_LIVE' && approval.target_table === 'transactions') await applyApprovedTransactionBalance(approval);
      if (actionType === 'APPROVE_LIVE' && approval.target_table === 'financing') await applyApprovedFinancingDisbursement(approval);
    }

    await writeAuditLog(actionType, 'APPROVALS', approval.ref_no || approval.id, `Status diubah menjadi ${nextStatus} oleh ${state.emp.nama_petugas}`);
    showToast(`Otorisasi berhasil: ${approval.ref_no || approval.id} -> ${nextStatus}`, 'success');
    await checkIncomingJobs(true);
    renderCurrentView();
  } catch (err) {
    showToast(`Gagal memproses otorisasi: ${err.message}`, 'error');
  }
}

async function applyApprovedTransactionBalance(approval) {
  const trx = state.cache.transactions.find((t) => String(t.id) === String(approval.record_id));
  if (!trx) return;
  const amt = Number(trx.amount) || 0;
  const srcAcc = state.cache.accounts.find((a) => a.account_number === trx.account_number);
  const dstAcc = trx.target_account ? state.cache.accounts.find((a) => a.account_number === trx.target_account) : null;

  if (trx.trx_type === 'SETOR_TUNAI' && srcAcc) {
    await supabase.from('accounts').update({ balance: (Number(srcAcc.balance) || 0) + amt }).eq('id', srcAcc.id);
    await postJournalEntry({ refNo: trx.ref_no, description: `Setor Tunai ke Rek ${srcAcc.account_number}`, debitAccount: '10101 - Kas Teller Rupiah/Valas INBI', creditAccount: `20101 - Simpanan ${srcAcc.akad} (${srcAcc.account_number})`, amount: amt, currency: trx.currency || 'IDR' });
  } else if (trx.trx_type === 'TARIK_TUNAI' && srcAcc) {
    await supabase.from('accounts').update({ balance: Math.max(0, (Number(srcAcc.balance) || 0) - amt) }).eq('id', srcAcc.id);
    await postJournalEntry({ refNo: trx.ref_no, description: `Tarik Tunai dari Rek ${srcAcc.account_number}`, debitAccount: `20101 - Simpanan ${srcAcc.akad} (${srcAcc.account_number})`, creditAccount: '10101 - Kas Teller Rupiah/Valas INBI', amount: amt, currency: trx.currency || 'IDR' });
  } else if (srcAcc) {
    await supabase.from('accounts').update({ balance: Math.max(0, (Number(srcAcc.balance) || 0) - amt) }).eq('id', srcAcc.id);
    if (dstAcc) await supabase.from('accounts').update({ balance: (Number(dstAcc.balance) || 0) + amt }).eq('id', dstAcc.id);
    await postJournalEntry({ refNo: trx.ref_no, description: `${trx.trx_type} dari ${srcAcc.account_number} ke ${trx.target_account || 'Bank Lain'}`, debitAccount: `20101 - Simpanan Nasabah (${srcAcc.account_number})`, creditAccount: dstAcc ? `20102 - Simpanan Tujuan (${dstAcc.account_number})` : '10201 - Rekening Perantara BI / Kliring', amount: amt, currency: trx.currency || 'IDR' });
  }
}

async function applyApprovedFinancingDisbursement(approval) {
  const fin = state.cache.financing.find((f) => String(f.id) === String(approval.record_id));
  if (!fin) return;
  const acc = state.cache.accounts.find((a) => a.account_number === fin.account_number);
  const amt = Number(fin.principal_amount) || 0;
  if (acc && amt > 0) await supabase.from('accounts').update({ balance: (Number(acc.balance) || 0) + amt }).eq('id', acc.id);
  await postJournalEntry({ refNo: fin.contract_no || approval.ref_no, description: `Pencairan Pembiayaan ${fin.akad} a.n ${fin.customer_name}`, debitAccount: `10401 - Piutang/Pembiayaan ${fin.akad}`, creditAccount: `20101 - Rekening Nasabah (${fin.account_number})`, amount: amt, currency: 'IDR' });
}

// ============================================================================
// 3. CIF, CUSTOMER 360° INQUIRY, PEMBUKAAN, BLOKIR & TUTUP REKENING
// ============================================================================
function renderCifAccounts(container) {
  const { customers, accounts, financing, transactions } = state.cache;
  const effMeta = getEffectiveMeta();
  const canInput = ['MAKER', 'SUPERVISOR_ALL'].includes(effMeta.group);
  const canManageAcc = ['cs', 'csspv', 'bosm', 'bm', 'dosen'].includes(getEffectiveRoleKey());

  // Logika Customer 360° Inquiry
  const q = (state.inquiryQuery || '').trim().toLowerCase();
  let inquiryHTML = '';
  if (q.length >= 2) {
    const matchedAcc = accounts.find((a) => (a.account_number || '').toLowerCase() === q);
    const matchedCust = matchedAcc
      ? customers.find((c) => c.cif_no === matchedAcc.cif_no)
      : customers.find((c) =>
          (c.full_name || '').toLowerCase().includes(q) ||
          (c.cif_no || '').toLowerCase().includes(q) ||
          (c.nik || '').toLowerCase().includes(q)
        );

    if (matchedCust) {
      const custAccs = accounts.filter((a) => a.cif_no === matchedCust.cif_no);
      const custFins = financing.filter((f) => custAccs.some((a) => a.account_number === f.account_number));
      const custTrxs = transactions.filter((t) => custAccs.some((a) => a.account_number === t.account_number || a.account_number === t.target_account)).slice(0, 5);

      inquiryHTML = `
        <div style="margin-top:14px;padding:16px;background:#f8fafc;border:1.5px solid #0f766e;border-radius:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;border-bottom:1px solid #cbd5e1;padding-bottom:10px;margin-bottom:12px;">
            <div>
              <span style="font-size:11px;font-weight:800;color:#0f766e;background:#ccfbf1;padding:2px 8px;border-radius:4px;">CUSTOMER 360° VIEW DITEMUKAN</span>
              <h4 style="margin:6px 0 2px;font-size:16px;color:#0f172a;">${escapeHTML(matchedCust.full_name)} (${escapeHTML(matchedCust.cif_no)})</h4>
              <div style="font-size:12px;color:#475569;">NIK: <strong>${escapeHTML(matchedCust.nik)}</strong> • HP: ${escapeHTML(matchedCust.phone)} • Alamat: ${escapeHTML(matchedCust.address)}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px;color:#64748b;">Status SLIK OJK</div>
              <div style="font-weight:800;color:${(matchedCust.slik_status || '').includes('Kol 1') ? '#166534' : '#991b1b'};font-size:13px;">${escapeHTML(matchedCust.slik_status || 'Kol 1 - Lancar')}</div>
            </div>
          </div>

          <div style="font-size:12.5px;font-weight:700;color:#0f172a;margin-bottom:6px;">Portofolio Rekening Simpanan (${custAccs.length} Rekening):</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-bottom:12px;">
            ${custAccs.length === 0 ? '<div style="font-size:12px;color:#64748b;">Belum memiliki rekening.</div>' : custAccs.map((a) => {
              const isHaji = (a.akad || '').toLowerCase().includes('haji');
              const hajiPct = isHaji ? Math.min(100, Math.round((Number(a.balance || 0) / 25000000) * 100)) : 0;
              return `
                <div style="background:#fff;padding:10px 12px;border-radius:6px;border:1px solid #cbd5e1;">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <strong style="font-family:monospace;font-size:13px;color:#0f766e;">${escapeHTML(a.account_number)}</strong>
                    ${getStatusBadge(a.status)}
                  </div>
                  <div style="font-size:11.5px;color:#334155;margin-top:3px;">${escapeHTML(a.akad)}</div>
                  <div style="font-size:15px;font-weight:800;color:#0f172a;margin-top:4px;">${a.currency === 'USD' ? formatUSD(a.balance) : formatIDR(a.balance)}</div>
                  ${isHaji ? `
                    <div style="margin-top:6px;font-size:11px;color:#0f766e;font-weight:700;">Progres Porsi Haji (Rp 25 Jt): ${hajiPct}% ${hajiPct >= 100 ? '✅ SIAP SISKOHAT' : ''}</div>
                    <div style="background:#e2e8f0;height:6px;border-radius:4px;overflow:hidden;margin-top:3px;"><div style="background:#0f766e;height:100%;width:${hajiPct}%;"></div></div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>

          <div style="font-size:12px;color:#475569;">
            <strong>Pembiayaan Aktif:</strong> ${custFins.length} Fasilitas &nbsp;|&nbsp; <strong>Mutasi Terakhir:</strong> ${custTrxs.length} Transaksi
          </div>
        </div>
      `;
    } else {
      inquiryHTML = `<div style="margin-top:10px;padding:10px 14px;background:#fef2f2;color:#991b1b;border-radius:6px;font-size:12.5px;">Nasabah / Rekening dengan kata kunci "<strong>${escapeHTML(state.inquiryQuery)}</strong>" tidak ditemukan di ${escapeHTML(getActiveKelasLabel())}.</div>`;
    }
  }

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">CIF, Inquiry 360° & Rekening PT BANK PBS INBI SYARIAH</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Standar BSI: Nomor rekening 10 digit otomatis (700/701/702/705/708), validasi setoran minimal produk, SLIK OJK, blokir, & tutup rekening.</p>
    </div>

    <!-- BILAH PENCARIAN CEPAT CUSTOMER 360° INQUIRY -->
    <div style="background:#fff;padding:16px 20px;border-radius:10px;border:1px solid #cbd5e1;margin-bottom:20px;">
      <div style="font-size:13px;font-weight:800;color:#0f766e;margin-bottom:8px;">🔍 CUSTOMER & ACCOUNT INQUIRY (PENCARIAN CEPAT STANDAR BSI)</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <input type="text" id="input-inquiry-360" value="${escapeHTML(state.inquiryQuery)}" placeholder="Ketik Nama Nasabah, No. Rekening 10 Digit, CIF, atau NIK 16 Digit..." style="flex:1;min-width:220px;padding:9px 12px;border:1.5px solid #0f766e;border-radius:6px;font-size:13px;" />
        <button type="button" id="btn-search-360" style="padding:9px 16px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Cari Data</button>
        ${state.inquiryQuery ? `<button type="button" id="btn-clear-360" style="padding:9px 12px;background:#e2e8f0;color:#334155;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Reset</button>` : ''}
      </div>
      ${inquiryHTML}
    </div>

    ${canInput ? `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px;margin-bottom:24px;">
      <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
        <h3 style="margin:0 0 14px;font-size:16px;color:#0f766e;">1. Registrasi CIF Nasabah / Badan Usaha (KYC & SLIK)</h3>
        <form id="form-new-cif" style="display:flex;flex-direction:column;gap:10px;">
          <div><label style="font-size:12px;font-weight:600;">Nama Lengkap Nasabah / Perusahaan (CV/PT)</label><input type="text" id="cif-name" required placeholder="Cth: H. Ahmad Fauzi / CV Berkah Mandiri" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div><label style="font-size:12px;font-weight:600;">NIK / NPWP (Wajib 16 Digit)</label><input type="text" id="cif-nik" required maxlength="16" pattern="[0-9]{16}" placeholder="3671010101990001" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
            <div><label style="font-size:12px;font-weight:600;">No. Handphone</label><input type="text" id="cif-phone" required placeholder="081234567890" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">Hasil Pengecekan SLIK OJK (BI Checking)</label>
            <select id="cif-slik" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
              <option value="Kol 1 - Lancar">Kol 1 - Lancar (Bersih / Layak Pembiayaan)</option>
              <option value="Kol 2 - Dalam Perhatian Khusus">Kol 2 - Dalam Perhatian Khusus (DPK)</option>
              <option value="Kol 3 - Kurang Lancar">Kol 3 - Kurang Lancar</option>
              <option value="Kol 4 - Diragukan">Kol 4 - Diragukan</option>
              <option value="Kol 5 - Macet">Kol 5 - Macet (Blacklist Pembiayaan)</option>
            </select>
          </div>
          <div><label style="font-size:12px;font-weight:600;">Alamat Domisili / Kantor</label><input type="text" id="cif-address" required placeholder="Jl. KH. Hasyim Ashari, Pinang, Tangerang" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
          <button type="submit" style="margin-top:6px;padding:10px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Simpan CIF Nasabah</button>
        </form>
      </div>

      <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
        <h3 style="margin:0 0 14px;font-size:16px;color:#0369a1;">2. Pembukaan Rekening Produk INBI Syariah</h3>
        <form id="form-new-account" style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <label style="font-size:12px;font-weight:600;">Pilih CIF Nasabah</label>
            <select id="acc-cif" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
              <option value="">-- Pilih CIF Nasabah --</option>
              ${customers.map((c) => `<option value="${escapeHTML(c.cif_no)}">${escapeHTML(c.cif_no)} - ${escapeHTML(c.full_name)} [${escapeHTML(c.slik_status || 'Kol 1')}]</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">Produk Simpanan & Akad Syariah INBI</label>
            <select id="acc-akad" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
              ${SAVINGS_PRODUCTS.map((p) => `<option value="${escapeHTML(p.label)}">${escapeHTML(p.label)} (Min. ${p.currency === 'USD' ? '$' + p.minDeposit : formatIDR(p.minDeposit)})</option>`).join('')}
            </select>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1.3fr;gap:10px;">
            <div>
              <label style="font-size:12px;font-weight:600;">Mata Uang</label>
              <input type="text" id="acc-currency" value="IDR" readonly style="width:100%;padding:8px;border:1px solid #cbd5e1;background:#f1f5f9;border-radius:6px;margin-top:4px;font-weight:700;">
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;">Setoran Awal (<span id="lbl-min-deposit">Min Rp 100.000</span>)</label>
              <input type="number" id="acc-deposit" required min="20000" value="100000" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;font-weight:700;">
            </div>
          </div>
          <button type="submit" style="margin-top:6px;padding:10px;background:#0369a1;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Buka Rekening (Terbit No. Rek 10 Digit ➔ INAU)</button>
        </form>
      </div>
    </div>
    ` : `<div style="background:#fffbeb;border:1px solid #fde68a;padding:12px 16px;border-radius:8px;margin-bottom:20px;font-size:13px;color:#92400e;">Mode View & Verifikasi: Anda masuk pada meja <strong>${escapeHTML(effMeta.label)}</strong>. Pembukaan CIF/rekening baru diinput oleh meja Customer Service (CS).</div>`}

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f172a;">Daftar Rekening Nasabah INBI Syariah (${escapeHTML(getActiveKelasLabel())})</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">No. Rekening</th>
              <th style="padding:10px;">CIF</th>
              <th style="padding:10px;">Nama Nasabah</th>
              <th style="padding:10px;">Produk & Akad</th>
              <th style="padding:10px;">Saldo</th>
              <th style="padding:10px;">Status</th>
              <th style="padding:10px;">Dokumen & Kontrol Rekening</th>
            </tr>
          </thead>
          <tbody>
            ${accounts.length === 0 ? `<tr><td colspan="7" style="padding:20px;text-align:center;color:#94a3b8;">Belum ada rekening terdaftar.</td></tr>` : accounts.map((acc) => {
              const st = (acc.status || 'INAU').toUpperCase();
              const isDeposito = (acc.akad || '').toLowerCase().includes('deposito') || (acc.account_number || '').startsWith('708');
              const isHaji = (acc.akad || '').toLowerCase().includes('haji') || (acc.account_number || '').startsWith('705');
              return `
              <tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:10px;font-family:monospace;font-weight:700;">${escapeHTML(acc.account_number)}</td>
                <td style="padding:10px;font-family:monospace;">${escapeHTML(acc.cif_no)}</td>
                <td style="padding:10px;font-weight:600;">${escapeHTML(acc.customer_name)}</td>
                <td style="padding:10px;">${escapeHTML(acc.akad)}</td>
                <td style="padding:10px;font-weight:700;color:#0f766e;">${acc.currency === 'USD' ? formatUSD(acc.balance) : formatIDR(acc.balance)}</td>
                <td style="padding:10px;">${getStatusBadge(st)}</td>
                <td style="padding:10px;white-space:nowrap;">
                  <button class="btn-print-stmt" data-acc="${escapeHTML(acc.account_number)}" style="padding:4px 8px;background:#1e293b;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;margin-right:4px;">${isDeposito ? 'Bilyet Deposito' : 'Rek. Koran'}</button>
                  ${isHaji && Number(acc.balance) >= 25000000 ? `<button class="btn-print-haji" data-acc="${escapeHTML(acc.account_number)}" style="padding:4px 8px;background:#0f766e;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;margin-right:4px;">Porsi Haji</button>` : ''}
                  ${canManageAcc && st === 'LIVE' ? `<button class="btn-freeze-acc" data-id="${escapeHTML(acc.id)}" style="padding:4px 8px;background:#4f46e5;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;margin-right:4px;">Blokir</button>` : ''}
                  ${canManageAcc && st === 'FROZEN' ? `<button class="btn-unfreeze-acc" data-id="${escapeHTML(acc.id)}" style="padding:4px 8px;background:#16a34a;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;margin-right:4px;">Buka Blokir</button>` : ''}
                  ${canManageAcc && ['LIVE', 'FROZEN'].includes(st) ? `<button class="btn-close-acc" data-id="${escapeHTML(acc.id)}" style="padding:4px 8px;background:#dc2626;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;">Tutup Rek</button>` : ''}
                </td>
              </tr>
            `;}).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Event Inquiry 360
  $('#btn-search-360')?.addEventListener('click', () => {
    state.inquiryQuery = $('#input-inquiry-360')?.value || '';
    renderCurrentView();
  });
  $('#input-inquiry-360')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      state.inquiryQuery = e.target.value || '';
      renderCurrentView();
    }
  });
  $('#btn-clear-360')?.addEventListener('click', () => {
    state.inquiryQuery = '';
    renderCurrentView();
  });

  // Auto-update minimal setoran saat memilih produk tabungan
  $('#acc-akad')?.addEventListener('change', (e) => {
    const prod = SAVINGS_PRODUCTS.find((p) => p.label === e.target.value);
    if (prod) {
      $('#acc-currency').value = prod.currency;
      $('#acc-deposit').min = prod.minDeposit;
      $('#acc-deposit').value = prod.minDeposit;
      $('#lbl-min-deposit').textContent = `Min ${prod.currency === 'USD' ? '$' + prod.minDeposit : formatIDR(prod.minDeposit)}`;
    }
  });

  $('#form-new-cif')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nik = $('#cif-nik').value.trim();
    if (!/^\d{16}$/.test(nik)) {
      showToast('Standar KYC BSI: NIK wajib tepat 16 digit angka!', 'error');
      return;
    }
    if (state.cache.customers.some((c) => c.nik === nik)) {
      showToast('NIK tersebut sudah terdaftar pada CIF nasabah lain di kelas ini!', 'warning');
      return;
    }

    const cifNo = generateCIF();
    const fullName = $('#cif-name').value.trim();
    const slikStatus = $('#cif-slik').value;
    const { error } = await supabase.from('customers').insert([{
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      cif_no: cifNo,
      full_name: fullName,
      nik,
      phone: $('#cif-phone').value.trim(),
      address: $('#cif-address').value.trim(),
      slik_status: slikStatus,
      status: 'LIVE',
      created_at: new Date().toISOString()
    }]);
    if (error) { showToast(`Gagal menyimpan CIF: ${error.message}`, 'error'); return; }
    await writeAuditLog('CREATE_CIF', 'CIF_ACCOUNTS', cifNo, `Registrasi CIF baru a.n ${fullName} (${slikStatus})`);
    showToast(`CIF ${cifNo} a.n ${fullName} berhasil dibuat!`, 'success');
    renderCurrentView();
  });

  $('#form-new-account')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cifNo = $('#acc-cif').value;
    const customer = state.cache.customers.find((c) => c.cif_no === cifNo);
    if (!customer) { showToast('Pilih CIF nasabah terlebih dahulu.', 'warning'); return; }

    const akad = $('#acc-akad').value;
    const prodSpec = SAVINGS_PRODUCTS.find((p) => p.label === akad) || SAVINGS_PRODUCTS[0];
    const currency = prodSpec.currency;
    const initialDeposit = Number($('#acc-deposit').value) || 0;

    if (initialDeposit < prodSpec.minDeposit) {
      showToast(`Standar Produk BSI: Setoran awal minimal ${akad} adalah ${currency === 'USD' ? '$' + prodSpec.minDeposit : formatIDR(prodSpec.minDeposit)}!`, 'error');
      return;
    }

    const accNo = generateAccountNumberByProduct(akad);

    const { data: accData, error } = await supabase.from('accounts').insert([{
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      cif_no: cifNo,
      customer_name: customer.full_name,
      account_number: accNo,
      akad,
      nisbah_info: prodSpec.nisbah,
      currency,
      balance: initialDeposit,
      status: 'INAU',
      created_at: new Date().toISOString()
    }]).select().single();

    if (error) { showToast(`Gagal membuka rekening: ${error.message}`, 'error'); return; }

    await supabase.from('approvals').insert([{
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      maker_name: state.emp.nama_petugas,
      ref_no: accNo,
      module_name: 'PEMBUKAAN REKENING',
      target_table: 'accounts',
      record_id: accData?.id || accNo,
      description: `Buka Rek. ${akad} (${currency}) a.n ${customer.full_name}`,
      amount: initialDeposit,
      status: 'INAU',
      created_at: new Date().toISOString()
    }]);

    if (initialDeposit > 0) {
      await postJournalEntry({ refNo: accNo, description: `Setoran Awal Pembukaan Rekening ${accNo} (${customer.full_name})`, debitAccount: '10101 - Kas Teller INBI', creditAccount: `20101 - Simpanan ${akad} (${accNo})`, amount: initialDeposit, currency });
    }

    await writeAuditLog('OPEN_ACCOUNT', 'CIF_ACCOUNTS', accNo, `Pembukaan rekening ${akad} a.n ${customer.full_name} (INAU)`);
    showToast(`Rekening ${accNo} berhasil terbit (INAU) ➔ Estafet dikirim ke CS Supervisor!`, 'success');
    await checkIncomingJobs(true);
    renderCurrentView();
  });

  // Blokir / Buka Blokir / Tutup Rekening
  $$('.btn-freeze-acc', container).forEach((btn) => {
    btn.addEventListener('click', async () => {
      const acc = state.cache.accounts.find((a) => String(a.id) === btn.getAttribute('data-id'));
      if (!acc) return;
      await supabase.from('accounts').update({ status: 'FROZEN', close_reason: 'Blokir Sementara atas Permintaan Nasabah / Keamanan' }).eq('id', acc.id);
      await writeAuditLog('FREEZE_ACCOUNT', 'CIF_ACCOUNTS', acc.account_number, `Pemblokiran sementara rek ${acc.account_number} a.n ${acc.customer_name}`);
      showToast(`Rekening ${acc.account_number} berhasil diblokir sementara (FROZEN).`, 'warning');
      renderCurrentView();
    });
  });

  $$('.btn-unfreeze-acc', container).forEach((btn) => {
    btn.addEventListener('click', async () => {
      const acc = state.cache.accounts.find((a) => String(a.id) === btn.getAttribute('data-id'));
      if (!acc) return;
      await supabase.from('accounts').update({ status: 'LIVE', close_reason: null }).eq('id', acc.id);
      await writeAuditLog('UNFREEZE_ACCOUNT', 'CIF_ACCOUNTS', acc.account_number, `Pembukaan blokir rek ${acc.account_number} a.n ${acc.customer_name}`);
      showToast(`Rekening ${acc.account_number} aktif kembali (LIVE).`, 'success');
      renderCurrentView();
    });
  });

  $$('.btn-close-acc', container).forEach((btn) => {
    btn.addEventListener('click', async () => {
      const acc = state.cache.accounts.find((a) => String(a.id) === btn.getAttribute('data-id'));
      if (!acc) return;
      const closeFee = acc.currency === 'USD' ? 2 : 25000;
      const bal = Number(acc.balance) || 0;
      const refund = Math.max(0, bal - closeFee);
      const refNo = generateRefNo('CLS');

      await supabase.from('accounts').update({ status: 'CLOSED', balance: 0, close_reason: `Tutup Rekening (Biaya Admin ${formatRp(closeFee, acc.currency)}, Sisa Cair ${formatRp(refund, acc.currency)})` }).eq('id', acc.id);
      if (bal > 0) {
        await postJournalEntry({ refNo, description: `Penutupan Rekening ${acc.account_number} a.n ${acc.customer_name}`, debitAccount: `20101 - Simpanan ${acc.akad} (${acc.account_number})`, creditAccount: '10101 - Kas Teller / Pendapatan Admin Tutup Rek', amount: bal, currency: acc.currency || 'IDR' });
      }
      await writeAuditLog('CLOSE_ACCOUNT', 'CIF_ACCOUNTS', acc.account_number, `Penutupan rekening ${acc.account_number} (CLOSED)`);
      printBankDocument({
        docType: 'BUKTI PENUTUPAN REKENING NASABAH',
        docNo: refNo,
        kelas: state.emp.kelas,
        petugas: state.emp.nama_petugas,
        roleLabel: getEffectiveMeta().label,
        status: 'CLOSED',
        customerName: acc.customer_name,
        customerCif: acc.cif_no,
        accountNo: acc.account_number,
        productName: acc.akad,
        amount: refund,
        currency: acc.currency || 'IDR',
        summaryRows: [
          { label: 'Saldo Sebelum Penutupan', value: formatRp(bal, acc.currency || 'IDR') },
          { label: 'Biaya Administrasi Tutup Rek', value: formatRp(closeFee, acc.currency || 'IDR') },
          { label: 'Dana Tunai Dikembalikan', value: formatRp(refund, acc.currency || 'IDR') }
        ],
        notes: 'Rekening telah ditutup permanen dan kartu ATM/buku tabungan ditarik oleh Customer Service.'
      });
      showToast(`Rekening ${acc.account_number} berhasil ditutup permanen (CLOSED).`, 'info');
      renderCurrentView();
    });
  });

  $$('.btn-print-stmt', container).forEach((btn) => {
    btn.addEventListener('click', () => {
      const acc = state.cache.accounts.find((a) => a.account_number === btn.getAttribute('data-acc'));
      if (acc) printAccountStatement(acc);
    });
  });

  $$('.btn-print-haji', container).forEach((btn) => {
    btn.addEventListener('click', () => {
      const acc = state.cache.accounts.find((a) => a.account_number === btn.getAttribute('data-acc'));
      if (acc) {
        printBankDocument({
          docType: 'BUKTI_HAJI',
          docNo: 'HAJI-' + acc.account_number,
          kelas: state.emp.kelas,
          petugas: state.emp.nama_petugas,
          roleLabel: getEffectiveMeta().label,
          status: 'TERDAFTAR SISKOHAT',
          customerName: acc.customer_name,
          customerCif: acc.cif_no,
          accountNo: acc.account_number,
          productName: acc.akad,
          amount: 25000000,
          summaryRows: [
            { label: 'Nomor Validasi Siskohat', value: 'VAL-' + acc.account_number.slice(-6) },
            { label: 'Saldo Tabungan Haji', value: formatIDR(acc.balance) },
            { label: 'Setoran Awal BPIH', value: 'Rp 25.000.000 (Memenuhi Syarat)' }
          ],
          notes: 'Bukti validasi pendaftaran porsi Haji Reguler Kementerian Agama RI melalui PT BANK PBS INBI SYARIAH.'
        });
      }
    });
  });
}

// ============================================================================
// 4. KAS TELLER, KHAZANAH VAULT & TRANSFER ANTARBANK
// ============================================================================
function renderTellerTransfer(container) {
  const { accounts, transactions } = state.cache;
  const effMeta = getEffectiveMeta();
  const canInput = ['MAKER', 'SUPERVISOR_ALL'].includes(effMeta.group);

  // Perhitungan Kas Khazanah / Laci Teller Hari Ini
  const modalAwalKas = 250000000; // Rp 250 Juta modal pagi dari khazanah
  const liveKasTrx = transactions.filter((t) => ['LIVE', 'COMPLETED'].includes((t.status || '').toUpperCase()) && (t.currency || 'IDR') === 'IDR');
  const totalKasMasuk = liveKasTrx.filter((t) => t.trx_type === 'SETOR_TUNAI').reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalKasKeluar = liveKasTrx.filter((t) => t.trx_type === 'TARIK_TUNAI').reduce((s, t) => s + Number(t.amount || 0), 0);
  const posisiKasLaci = modalAwalKas + totalKasMasuk - totalKasKeluar;

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Layanan Kas Teller & Transfer Antarbank INBI Syariah</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Standar BSI: Setor/Tarik Tunai (saldo mengendap min Rp 50.000), Overbooking, BI-FAST (maks Rp 250 Jt), SKNBI, dan BI-RTGS (min Rp 100 Jt).</p>
    </div>

    <!-- MONITOR KAS KHAZANAH / LACI TELLER -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:20px;">
      <div style="background:#f8fafc;padding:12px 14px;border-radius:8px;border:1px solid #cbd5e1;">
        <div style="font-size:11px;color:#64748b;font-weight:700;">MODAL AWAL KHAZANAH</div>
        <div style="font-size:16px;font-weight:800;color:#0f172a;margin-top:4px;">${formatIDR(modalAwalKas)}</div>
      </div>
      <div style="background:#f0fdf4;padding:12px 14px;border-radius:8px;border:1px solid #86efac;">
        <div style="font-size:11px;color:#166534;font-weight:700;">KAS MASUK (SETOR TUNAI)</div>
        <div style="font-size:16px;font-weight:800;color:#166534;margin-top:4px;">+ ${formatIDR(totalKasMasuk)}</div>
      </div>
      <div style="background:#fef2f2;padding:12px 14px;border-radius:8px;border:1px solid #fca5a5;">
        <div style="font-size:11px;color:#991b1b;font-weight:700;">KAS KELUAR (TARIK TUNAI)</div>
        <div style="font-size:16px;font-weight:800;color:#991b1b;margin-top:4px;">- ${formatIDR(totalKasKeluar)}</div>
      </div>
      <div style="background:#0f766e;padding:12px 14px;border-radius:8px;color:#fff;">
        <div style="font-size:11px;color:#ccfbf1;font-weight:700;">POSISI FISIK KAS BOX TELLER</div>
        <div style="font-size:16px;font-weight:800;margin-top:4px;">${formatIDR(posisiKasLaci)}</div>
      </div>
    </div>

    ${canInput ? `
    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:24px;">
      <form id="form-teller-trx" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
        <div>
          <label style="font-size:12px;font-weight:600;">Jenis Transaksi Teller</label>
          <select id="trx-type" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="SETOR_TUNAI">Setor Tunai (Min Rp 10.000)</option>
            <option value="TARIK_TUNAI">Tarik Tunai (Sisa Saldo Min Rp 50.000)</option>
            <option value="OVERBOOKING">Overbooking / Pemindahbukuan Sesama INBI</option>
            <option value="BI_FAST">Transfer BI-FAST (Rp 10rb s.d. Rp 250 Juta)</option>
            <option value="SKN">Transfer SKNBI (s.d. Rp 1 Miliar)</option>
            <option value="RTGS">Transfer BI-RTGS (Wajib Min Rp 100 Juta)</option>
            <option value="KLIRING">Kliring Warkat / Cek / Bilyet Giro</option>
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Rekening Sumber / Nasabah</label>
          <select id="trx-source-acc" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="">-- Pilih Rekening Aktif --</option>
            ${accounts.filter((a) => (a.status || 'LIVE').toUpperCase() === 'LIVE').map((a) => `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)} (${a.currency === 'USD' ? formatUSD(a.balance) : formatIDR(a.balance)})</option>`).join('')}
          </select>
        </div>
        <div><label style="font-size:12px;font-weight:600;">Rekening Tujuan (Jika Transfer/Overbooking)</label><input type="text" id="trx-target-acc" placeholder="No. Rekening Tujuan / Bank Tujuan" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
        <div><label style="font-size:12px;font-weight:600;">Nominal Transaksi</label><input type="number" id="trx-amount" required min="10000" placeholder="1000000" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
        <div style="grid-column:1/-1;"><label style="font-size:12px;font-weight:600;">Berita / Keterangan Transaksi</label><input type="text" id="trx-note" required placeholder="Contoh: Setoran tunai tabungan / Pembayaran invoice" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
        <div style="grid-column:1/-1;"><button type="submit" style="padding:10px 20px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Eksekusi Transaksi (Kirim INAU ke Teller Supervisor)</button></div>
      </form>
    </div>
    ` : ''}

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f172a;">Riwayat Transaksi Teller & Transfer</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">Ref No</th>
              <th style="padding:10px;">Jenis</th>
              <th style="padding:10px;">Rekening</th>
              <th style="padding:10px;">Tujuan</th>
              <th style="padding:10px;">Nominal</th>
              <th style="padding:10px;">Status</th>
              <th style="padding:10px;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${transactions.length === 0 ? `<tr><td colspan="7" style="padding:20px;text-align:center;color:#94a3b8;">Belum ada transaksi.</td></tr>` : transactions.map((t) => `
              <tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:10px;font-family:monospace;font-weight:600;">${escapeHTML(t.ref_no)}</td>
                <td style="padding:10px;">${escapeHTML(t.trx_type)}</td>
                <td style="padding:10px;">${escapeHTML(t.account_number)}</td>
                <td style="padding:10px;">${escapeHTML(t.target_account || '-')}</td>
                <td style="padding:10px;font-weight:600;">${t.currency === 'USD' ? formatUSD(t.amount) : formatIDR(t.amount)}</td>
                <td style="padding:10px;">${getStatusBadge(t.status)}</td>
                <td style="padding:10px;"><button class="btn-print-slip" data-id="${escapeHTML(t.id)}" style="padding:4px 10px;background:#0f766e;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;">Cetak Resi</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  $('#form-teller-trx')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const trxType = $('#trx-type').value;
    const accNo = $('#trx-source-acc').value;
    const targetAcc = $('#trx-target-acc').value.trim();
    const amount = Number($('#trx-amount').value) || 0;
    const note = $('#trx-note').value.trim();

    const sourceAccount = state.cache.accounts.find((a) => a.account_number === accNo);
    if (!sourceAccount) { showToast('Rekening sumber tidak valid.', 'error'); return; }
    if ((sourceAccount.status || '').toUpperCase() !== 'LIVE') {
      showToast(`Rekening berstatus ${sourceAccount.status} — tidak dapat bertransaksi!`, 'error');
      return;
    }

    const bal = Number(sourceAccount.balance) || 0;
    const minHold = (sourceAccount.currency || 'IDR') === 'IDR' ? 50000 : 10;

    if (amount < 10000 && (sourceAccount.currency || 'IDR') === 'IDR') {
      showToast('Standar Teller BSI: Nominal transaksi minimal Rp 10.000.', 'warning');
      return;
    }
    if (trxType === 'TARIK_TUNAI' && (bal - amount) < minHold) {
      showToast(`Standar Tabungan BSI: Tarik tunai wajib menyisakan saldo mengendap minimal ${formatRp(minHold, sourceAccount.currency || 'IDR')}!`, 'error');
      return;
    }
    if (trxType !== 'SETOR_TUNAI' && amount > bal) {
      showToast(`Saldo tidak mencukupi! Saldo tersedia: ${formatRp(bal, sourceAccount.currency || 'IDR')}`, 'error');
      return;
    }
    if (trxType === 'BI_FAST' && amount > 250000000) {
      showToast('Aturan Bank Indonesia: Maksimal transfer BI-FAST adalah Rp 250.000.000 per transaksi. Gunakan SKNBI atau BI-RTGS.', 'warning');
      return;
    }
    if (trxType === 'RTGS' && amount < 100000000) {
      showToast('Aturan Bank Indonesia: Transaksi BI-RTGS wajib minimal Rp 100.000.000.', 'warning');
      return;
    }

    const refNo = generateRefNo('TRX');
    const { error: rpcErr } = await supabase.rpc('rpc_create_transaction', {
      p_kelas: state.emp.kelas, p_nama_petugas: state.emp.nama_petugas, p_ref_no: refNo, p_trx_type: trxType, p_account_number: accNo, p_target_account: targetAcc || null, p_amount: amount, p_currency: sourceAccount.currency || 'IDR', p_note: note
    });

    if (rpcErr) {
      const { data: trxRow, error: insErr } = await supabase.from('transactions').insert([{
        kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, ref_no: refNo, trx_type: trxType, account_number: accNo, customer_name: sourceAccount.customer_name, target_account: targetAcc || null, amount, currency: sourceAccount.currency || 'IDR', note, status: 'INAU', created_at: new Date().toISOString()
      }]).select().single();

      if (insErr) { showToast(`Gagal menyimpan transaksi: ${insErr.message}`, 'error'); return; }

      await supabase.from('approvals').insert([{
        kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, maker_name: state.emp.nama_petugas, ref_no: refNo, module_name: `TELLER - ${trxType}`, target_table: 'transactions', record_id: trxRow.id, description: `${trxType} Rek ${accNo} (${sourceAccount.customer_name}) - ${note}`, amount, status: 'INAU', created_at: new Date().toISOString()
      }]);
    }

    await writeAuditLog('CREATE_TRX', 'TELLER_TRANSFER', refNo, `${trxType} sebesar ${formatIDR(amount)} pada rek ${accNo}`);
    const nextDest = amount > 100000000 ? 'BOSM / Branch Manager (Limit > Rp 100 Jt)' : 'Teller Supervisor';
    showToast(`Transaksi ${refNo} berhasil diinput (INAU) ➔ Estafet dikirim ke ${nextDest}!`, 'success');
    await checkIncomingJobs(true);
    renderCurrentView();
  });

  $$('.btn-print-slip', container).forEach((btn) => {
    btn.addEventListener('click', () => {
      const trx = state.cache.transactions.find((t) => String(t.id) === btn.getAttribute('data-id'));
      if (trx) printTransactionSlip(trx);
    });
  });
}

// ============================================================================
// 5. E-CHANNEL: INBI QRIS, VIRTUAL ACCOUNT & PPOB
// ============================================================================
function renderPaymentQris(container) {
  const { accounts, payments } = state.cache;
  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">E-Channel: INBI QRIS, PPOB, Virtual Account & Autodebet</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Layanan pembayaran digital PT BANK PBS INBI SYARIAH, tagihan UKT/SPP Institut Binamadani Indonesia, dan autodebet.</p>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:24px;">
      <form id="form-payment-qris" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
        <div>
          <label style="font-size:12px;font-weight:600;">Kanal Pembayaran INBI</label>
          <select id="pay-channel" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="INBI_QRIS_MERCHANT">INBI QRIS Merchant Syariah</option>
            <option value="INBI_VA_PENDIDIKAN">Virtual Account UKT / SPP Institut Binamadani Indonesia</option>
            <option value="INBI_PPOB_UTILITAS">INBI PPOB (PLN / PDAM / Telkom / BPJS)</option>
            <option value="INBI_AUTODEBET">Instruksi Autodebet Rutin INBI</option>
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Rekening Sumber Pendebetan</label>
          <select id="pay-account" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="">-- Pilih Rekening Aktif --</option>
            ${accounts.filter((a) => (a.status || 'LIVE').toUpperCase() === 'LIVE').map((a) => `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)} (${formatIDR(a.balance)})</option>`).join('')}
          </select>
        </div>
        <div><label style="font-size:12px;font-weight:600;">ID Pelanggan / Nomor VA / NMID INBI QRIS</label><input type="text" id="pay-biller-id" required placeholder="Contoh: 88901242504011" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
        <div><label style="font-size:12px;font-weight:600;">Nominal Pembayaran (IDR)</label><input type="number" id="pay-amount" required min="1000" placeholder="250000" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
        <div style="grid-column:1/-1;"><button type="submit" style="padding:10px 20px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Proses Pembayaran Digital INBI</button></div>
      </form>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f172a;">Riwayat Pembayaran INBI QRIS & E-Channel</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">Waktu</th><th style="padding:10px;">Ref No</th><th style="padding:10px;">Kanal</th><th style="padding:10px;">Rekening</th><th style="padding:10px;">ID Tujuan / VA</th><th style="padding:10px;">Nominal</th><th style="padding:10px;">Struk</th>
            </tr>
          </thead>
          <tbody>
            ${payments.length === 0 ? `<tr><td colspan="7" style="padding:20px;text-align:center;color:#94a3b8;">Belum ada transaksi pembayaran digital.</td></tr>` : payments.map((p) => `
              <tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:10px;">${formatDateTimeWIB(p.created_at)}</td>
                <td style="padding:10px;font-family:monospace;font-weight:600;">${escapeHTML(p.ref_no)}</td>
                <td style="padding:10px;">${escapeHTML(p.channel)}</td>
                <td style="padding:10px;">${escapeHTML(p.account_number)}</td>
                <td style="padding:10px;">${escapeHTML(p.biller_id)}</td>
                <td style="padding:10px;font-weight:600;">${formatIDR(p.amount)}</td>
                <td style="padding:10px;"><button class="btn-print-pay" data-id="${escapeHTML(p.id)}" style="padding:4px 8px;background:#0f766e;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;">Cetak Struk</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  $('#form-payment-qris')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const channel = $('#pay-channel').value;
    const accNo = $('#pay-account').value;
    const billerId = $('#pay-biller-id').value.trim();
    const amount = Number($('#pay-amount').value) || 0;

    const acc = state.cache.accounts.find((a) => a.account_number === accNo);
    if (!acc) return;
    if (amount > Number(acc.balance)) { showToast('Saldo rekening tidak mencukupi untuk pembayaran ini.', 'error'); return; }

    const refNo = generateRefNo('PAY');
    await supabase.from('accounts').update({ balance: Number(acc.balance) - amount }).eq('id', acc.id);
    const { error } = await supabase.from('payments').insert([{
      kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, ref_no: refNo, channel, account_number: accNo, biller_id: billerId, amount, status: 'LIVE', created_at: new Date().toISOString()
    }]);
    if (error) { showToast(`Gagal memproses pembayaran: ${error.message}`, 'error'); return; }

    await postJournalEntry({ refNo, description: `Pembayaran ${channel} (${billerId}) dari Rek ${accNo}`, debitAccount: `20101 - Simpanan Nasabah (${accNo})`, creditAccount: '20301 - Titipan Settlement INBI QRIS / VA / PPOB', amount });
    await writeAuditLog('PAYMENT_ECHANNEL', 'PAYMENT_QRIS', refNo, `${channel} Rp ${formatNumber(amount)} ke ${billerId}`);
    showToast(`Pembayaran ${channel} berhasil (${refNo})!`, 'success');
    renderCurrentView();
  });

  $$('.btn-print-pay', container).forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = state.cache.payments.find((item) => String(item.id) === btn.getAttribute('data-id'));
      if (p) {
        printBankDocument({
          docType: 'STRUK_PAYMENT',
          docNo: p.ref_no,
          kelas: state.emp.kelas,
          petugas: state.emp.nama_petugas,
          roleLabel: getEffectiveMeta().label,
          status: p.status,
          createdAt: p.created_at,
          accountNo: p.account_number,
          productName: p.channel,
          amount: p.amount,
          summaryRows: [
            { label: 'ID Pelanggan / Nomor VA', value: p.biller_id },
            { label: 'Kanal Pembayaran', value: p.channel }
          ]
        });
      }
    });
  });
}

// ============================================================================
// 6. KARTU ATM, BUKU TABUNGAN, SDB & KOMPLAIN
// ============================================================================
function renderCardSdb(container) {
  const { accounts, complaints } = state.cache;
  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Layanan Kartu ATM INBI, Buku Tabungan, SDB & Pengaduan</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Penerbitan kartu debit GPN/Visa INBI Syariah, ganti buku tabungan, sewa Safe Deposit Box (SDB), dan tiket komplain.</p>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px;margin-bottom:24px;">
      <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
        <h3 style="margin:0 0 14px;font-size:16px;color:#0f766e;">1. Layanan Non-Tunai CS (Kartu / Buku / SDB)</h3>
        <form id="form-cs-service" style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <label style="font-size:12px;font-weight:600;">Pilih Rekening Nasabah</label>
            <select id="cs-acc" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
              <option value="">-- Pilih Rekening --</option>
              ${accounts.map((a) => `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">Jenis Layanan CS</label>
            <select id="cs-service-type" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
              <option value="KARTU_ATM_INBI_SILVER">Penerbitan Kartu Debit INBI GPN Silver (Biaya Rp 15.000)</option>
              <option value="KARTU_ATM_INBI_GOLD">Penerbitan Kartu Debit INBI Visa Gold (Biaya Rp 25.000)</option>
              <option value="GANTI_BUKU_TABUNGAN">Penggantian Buku Tabungan Penuh / Rusak (Gratis)</option>
              <option value="SEWA_SDB_INBI_SMALL">Sewa Safe Deposit Box (SDB) INBI Small - Rp 400.000/thn</option>
              <option value="SEWA_SDB_INBI_LARGE">Sewa Safe Deposit Box (SDB) INBI Large - Rp 750.000/thn</option>
            </select>
          </div>
          <div><label style="font-size:12px;font-weight:600;">Nomor Kartu / Nomor Box SDB</label><input type="text" id="cs-serial" required placeholder="Contoh: 6032-8812-0041-9910 atau SDB-INBI-01" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
          <button type="submit" style="margin-top:6px;padding:10px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Proses Layanan CS</button>
        </form>
      </div>

      <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
        <h3 style="margin:0 0 14px;font-size:16px;color:#b45309;">2. Registrasi Tiket Pengaduan Nasabah</h3>
        <form id="form-complaint" style="display:flex;flex-direction:column;gap:10px;">
          <div><label style="font-size:12px;font-weight:600;">Nama Pelapor / Nasabah</label><input type="text" id="comp-name" required placeholder="Nama Nasabah" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
          <div>
            <label style="font-size:12px;font-weight:600;">Kategori Keluhan</label>
            <select id="comp-category" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
              <option value="KARTU_ATM_INBI">Kartu ATM INBI Tertelan / Terblokir</option>
              <option value="GAGAL_INBI_QRIS">Transaksi INBI QRIS / BI-FAST Terdebet Gagal</option>
              <option value="INBI_MOBILE">Kendala Aktivasi Aplikasi INBI Mobile Syariah</option>
              <option value="LAINNYA">Keluhan Layanan Lainnya</option>
            </select>
          </div>
          <div><label style="font-size:12px;font-weight:600;">Kronologi Pengaduan</label><textarea id="comp-desc" required rows="2" placeholder="Tuliskan detail kronologi nasabah..." style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></textarea></div>
          <button type="submit" style="margin-top:6px;padding:10px;background:#b45309;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Buat Tiket Pengaduan</button>
        </form>
      </div>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f172a;">Daftar Tiket Pengaduan & Layanan Nasabah</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">No. Tiket</th><th style="padding:10px;">Nasabah</th><th style="padding:10px;">Kategori</th><th style="padding:10px;">Keterangan</th><th style="padding:10px;">Status</th><th style="padding:10px;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${complaints.length === 0 ? `<tr><td colspan="6" style="padding:20px;text-align:center;color:#94a3b8;">Belum ada tiket pengaduan.</td></tr>` : complaints.map((c) => `
              <tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:10px;font-family:monospace;font-weight:600;">${escapeHTML(c.ticket_no)}</td>
                <td style="padding:10px;">${escapeHTML(c.customer_name)}</td>
                <td style="padding:10px;">${escapeHTML(c.category)}</td>
                <td style="padding:10px;">${escapeHTML(c.description)}</td>
                <td style="padding:10px;">${getStatusBadge(c.status)}</td>
                <td style="padding:10px;">${c.status !== 'RESOLVED' ? `<button class="btn-resolve-comp" data-id="${escapeHTML(c.id)}" style="padding:4px 10px;background:#16a34a;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;">Selesaikan (SLA)</button>` : '<span style="color:#16a34a;font-size:12px;font-weight:600;">Selesai</span>'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  $('#form-cs-service')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const accNo = $('#cs-acc').value;
    const svcType = $('#cs-service-type').value;
    const serial = $('#cs-serial').value.trim();
    const feeMap = { KARTU_ATM_INBI_SILVER: 15000, KARTU_ATM_INBI_GOLD: 25000, GANTI_BUKU_TABUNGAN: 0, SEWA_SDB_INBI_SMALL: 400000, SEWA_SDB_INBI_LARGE: 750000 };
    const fee = feeMap[svcType] || 0;
    const refNo = generateRefNo('SVC');

    if (fee > 0) {
      const acc = state.cache.accounts.find((a) => a.account_number === accNo);
      if (acc && Number(acc.balance) >= fee) {
        await supabase.from('accounts').update({ balance: Number(acc.balance) - fee }).eq('id', acc.id);
        await postJournalEntry({ refNo, description: `Biaya Administrasi ${svcType} (${serial}) Rek ${accNo}`, debitAccount: `20101 - Simpanan Nasabah (${accNo})`, creditAccount: '40201 - Pendapatan Jasa Layanan & Ujrah INBI', amount: fee });
      }
    }
    await writeAuditLog('CS_SERVICE', 'CARD_SDB', refNo, `${svcType} - ${serial} untuk rek ${accNo}`);
    showToast(`Layanan ${svcType} (${serial}) berhasil diproses!`, 'success');
    renderCurrentView();
  });

  $('#form-complaint')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ticketNo = generateRefNo('TKT');
    const customerName = $('#comp-name').value.trim();
    const category = $('#comp-category').value;
    const description = $('#comp-desc').value.trim();
    const { error } = await supabase.from('complaints').insert([{
      kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, ticket_no: ticketNo, customer_name: customerName, category, description, status: 'OPEN', created_at: new Date().toISOString()
    }]);
    if (error) { showToast(`Gagal membuat tiket: ${error.message}`, 'error'); return; }
    await writeAuditLog('CREATE_COMPLAINT', 'CARD_SDB', ticketNo, `Tiket pengaduan ${category} a.n ${customerName}`);
    showToast(`Tiket Pengaduan ${ticketNo} berhasil diregistrasi.`, 'success');
    renderCurrentView();
  });

  $$('.btn-resolve-comp', container).forEach((btn) => {
    btn.addEventListener('click', async () => {
      await supabase.from('complaints').update({ status: 'RESOLVED' }).eq('id', btn.getAttribute('data-id'));
      showToast('Tiket pengaduan telah diselesaikan.', 'success');
      renderCurrentView();
    });
  });
}

// ============================================================================
// 7. PEMBIAYAAN SYARIAH, SLIK OJK & ANGSURAN
// ============================================================================
function renderFinancing(container) {
  const { accounts, customers, financing } = state.cache;
  const effKey = getEffectiveRoleKey();
  const canCreate = ['ao', 'bmgr', 'bm', 'bosm', 'dosen'].includes(effKey);

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Pembiayaan PT BANK PBS INBI SYARIAH & Pencairan Akad</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Produk pembiayaan INBI Syariah (Margin/Ekspektasi Imbal Hasil 8% p.a.), pengecekan SLIK OJK, cetak SP3/Akad, dan pembayaran angsuran.</p>
    </div>

    ${canCreate ? `
    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:24px;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f766e;">Pengajuan Fasilitas Pembiayaan Baru (Meja AO)</h3>
      <form id="form-new-financing" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
        <div>
          <label style="font-size:12px;font-weight:600;">Rekening Pencairan Nasabah</label>
          <select id="fin-acc" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="">-- Pilih Rekening Nasabah --</option>
            ${accounts.filter((a) => (a.status || 'LIVE').toUpperCase() === 'LIVE').map((a) => {
              const cust = customers.find((c) => c.cif_no === a.cif_no);
              const slik = cust?.slik_status || 'Kol 1 - Lancar';
              return `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)} [SLIK: ${escapeHTML(slik)}]</option>`;
            }).join('')}
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Produk & Skema Akad Syariah INBI</label>
          <select id="fin-akad" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="INBI Griya Hasanah (Murabahah)">INBI Griya Hasanah — KPR Syariah (Murabahah)</option>
            <option value="INBI Mitraguna Berkah (Murabahah / Multijasa)">INBI Mitraguna Berkah — Pembiayaan Pegawai (Murabahah)</option>
            <option value="INBI KUR Syariah UMKM (Murabahah / Ijarah)">INBI KUR Syariah — Modal Usaha UMKM</option>
            <option value="INBI Modal Kerja Kemitraan (Musyarakah)">INBI Pembiayaan Modal Kerja (Musyarakah)</option>
            <option value="INBI Investasi Produktif (Mudharabah)">INBI Pembiayaan Investasi (Mudharabah)</option>
            <option value="INBI Cicil Emas & Gadai Rahn">INBI Cicil Emas & Gadai Syariah (Rahn)</option>
          </select>
        </div>
        <div><label style="font-size:12px;font-weight:600;">Plafon Pokok Pembiayaan (Min Rp 1 Jt)</label><input type="number" id="fin-principal" required min="1000000" value="50000000" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
        <div><label style="font-size:12px;font-weight:600;">Jangka Waktu / Tenor (Bulan)</label><input type="number" id="fin-tenor" required min="1" max="180" value="12" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
        <div style="grid-column:1/-1;"><label style="font-size:12px;font-weight:600;">Tujuan Penggunaan / Objek Akad & Nilai Agunan</label><input type="text" id="fin-purpose" required placeholder="Contoh: Modal Usaha Toko Sembako (Agunan SHM Senilai Rp 90 Jt)" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
        <div style="grid-column:1/-1;"><button type="submit" style="padding:10px 20px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Ajukan Pembiayaan (Kirim INAU ke Komite Pembiayaan)</button></div>
      </form>
    </div>
    ` : ''}

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f172a;">Portofolio Pembiayaan INBI Syariah (${escapeHTML(getActiveKelasLabel())})</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">No. Akad</th><th style="padding:10px;">Nasabah</th><th style="padding:10px;">Produk & Akad</th><th style="padding:10px;">Pokok</th><th style="padding:10px;">Sisa Kewajiban</th><th style="padding:10px;">Angsuran/Bln</th><th style="padding:10px;">Status</th><th style="padding:10px;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${financing.length === 0 ? `<tr><td colspan="8" style="padding:20px;text-align:center;color:#94a3b8;">Belum ada fasilitas pembiayaan.</td></tr>` : financing.map((f) => `
              <tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:10px;font-family:monospace;font-weight:700;">${escapeHTML(f.contract_no)}</td>
                <td style="padding:10px;">${escapeHTML(f.customer_name)}</td>
                <td style="padding:10px;">${escapeHTML(f.akad)} (${escapeHTML(f.tenor_months)} bln)</td>
                <td style="padding:10px;">${formatIDR(f.principal_amount)}</td>
                <td style="padding:10px;font-weight:600;">${formatIDR(f.remaining_balance ?? f.total_repayment)}</td>
                <td style="padding:10px;color:#0f766e;font-weight:600;">${formatIDR(f.monthly_installment)}</td>
                <td style="padding:10px;">${getStatusBadge(f.status)}</td>
                <td style="padding:10px;white-space:nowrap;">
                  <button class="btn-print-sp3" data-id="${escapeHTML(f.id)}" style="padding:4px 8px;background:#1e293b;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;margin-right:4px;">Cetak SP3/Akad</button>
                  ${['LIVE', 'COMPLETED'].includes((f.status || '').toUpperCase()) && Number(f.remaining_balance ?? f.total_repayment) > 0 ? `<button class="btn-pay-inst" data-id="${escapeHTML(f.id)}" style="padding:4px 8px;background:#0d9488;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;">Bayar Angsuran</button>` : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  $('#form-new-financing')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const accNo = $('#fin-acc').value;
    const acc = state.cache.accounts.find((a) => a.account_number === accNo);
    if (!acc) return;

    const cust = state.cache.customers.find((c) => c.cif_no === acc.cif_no);
    const slikStatus = cust?.slik_status || 'Kol 1 - Lancar';
    if (slikStatus.includes('Kol 5') || slikStatus.includes('Kol 4')) {
      showToast(`Peringatan SLIK OJK: Nasabah berstatus ${slikStatus}. Pengajuan pembiayaan ditolak otomatis sesuai prinsip kehati-hatian BSI!`, 'error');
      return;
    }

    const akad = $('#fin-akad').value;
    const principal = Number($('#fin-principal').value) || 0;
    const tenor = Number($('#fin-tenor').value) || 12;
    const purpose = $('#fin-purpose').value.trim();
    const marginAmount = Math.round(principal * 0.08 * (tenor / 12));
    const totalRepayment = principal + marginAmount;
    const monthlyInstallment = Math.round(totalRepayment / tenor);
    const contractNo = generateRefNo('FIN');

    const { data: finRow, error } = await supabase.from('financing').insert([{
      kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, contract_no: contractNo, account_number: accNo, customer_name: acc.customer_name, akad, principal_amount: principal, margin_amount: marginAmount, total_repayment: totalRepayment, monthly_installment: monthlyInstallment, tenor_months: tenor, remaining_balance: totalRepayment, purpose: `${purpose} [SLIK: ${slikStatus}]`, status: 'INAU', created_at: new Date().toISOString()
    }]).select().single();

    if (error) { showToast(`Gagal mengajukan pembiayaan: ${error.message}`, 'error'); return; }

    await supabase.from('approvals').insert([{
      kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, maker_name: state.emp.nama_petugas, ref_no: contractNo, module_name: `PEMBIAYAAN - ${akad.toUpperCase()}`, target_table: 'financing', record_id: finRow?.id || contractNo, description: `Pengajuan ${akad} a.n ${acc.customer_name} [${slikStatus}] (${tenor} bln) - ${purpose}`, amount: principal, status: 'INAU', created_at: new Date().toISOString()
    }]);

    await writeAuditLog('CREATE_FINANCING', 'FINANCING', contractNo, `Pengajuan ${akad} Rp ${formatNumber(principal)} a.n ${acc.customer_name}`);
    const nextCommittee = principal > 250000000 ? 'BMGR / Branch Manager' : 'Financing Analyst';
    showToast(`Pengajuan ${contractNo} berhasil dikirim (INAU) ➔ Estafet masuk ke ${nextCommittee}!`, 'success');
    await checkIncomingJobs(true);
    renderCurrentView();
  });

  $$('.btn-print-sp3', container).forEach((btn) => {
    btn.addEventListener('click', () => {
      const fin = state.cache.financing.find((f) => String(f.id) === btn.getAttribute('data-id'));
      if (fin) printFinancingContract(fin);
    });
  });

  $$('.btn-pay-inst', container).forEach((btn) => {
    btn.addEventListener('click', async () => {
      const fin = state.cache.financing.find((f) => String(f.id) === btn.getAttribute('data-id'));
      if (!fin) return;
      const instAmt = Number(fin.monthly_installment) || 0;
      const rem = Number(fin.remaining_balance ?? fin.total_repayment);
      if (rem <= 0) { showToast('Pembiayaan ini sudah lunas!', 'info'); return; }

      const payAmt = Math.min(instAmt, rem);
      const newRem = Math.max(0, rem - payAmt);
      const refNo = generateRefNo('ANG');

      await supabase.from('financing').update({ remaining_balance: newRem, status: newRem === 0 ? 'COMPLETED' : fin.status }).eq('id', fin.id);
      const acc = state.cache.accounts.find((a) => a.account_number === fin.account_number);
      if (acc && Number(acc.balance) >= payAmt) await supabase.from('accounts').update({ balance: Number(acc.balance) - payAmt }).eq('id', acc.id);

      await postJournalEntry({ refNo, description: `Pembayaran Angsuran ${fin.akad} (${fin.contract_no}) a.n ${fin.customer_name}`, debitAccount: `10101 / 20101 - Kas / Rekening Nasabah (${fin.account_number})`, creditAccount: `10401 - Piutang/Pembiayaan ${fin.akad}`, amount: payAmt });
      await writeAuditLog('PAY_INSTALLMENT', 'FINANCING', refNo, `Angsuran ${fin.contract_no} Rp ${formatNumber(payAmt)}`);
      showToast(`Angsuran ${formatIDR(payAmt)} berhasil dibayarkan. Sisa kewajiban: ${formatIDR(newRem)}`, 'success');
      renderCurrentView();
    });
  });
}

// ============================================================================
// 8. WEALTH MANAGEMENT, ZISWAF & CWLD INBI
// ============================================================================
function renderWealthZiswaf(container) {
  const { accounts } = state.cache;
  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Wealth Management, Zakat & Wakaf INBI (CWLD), Sukuk & Treasury</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Layanan sosial & investasi syariah milik PT BANK PBS INBI SYARIAH (INBI Zakat, INBI Wakaf Uang/CWLD, INBI Sukuk Ritel, dan Sharf Valas).</p>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <form id="form-wealth-ziswaf" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
        <div>
          <label style="font-size:12px;font-weight:600;">Produk Sosial / Investasi INBI Syariah</label>
          <select id="wz-product" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="INBI_ZAKAT_MAAL">INBI Zakat Maal & Zakat Penghasilan (Baitul Maal INBI)</option>
            <option value="INBI_INFAQ_SEDEKAH">INBI Infaq & Sedekah Pendidikan / Dakwah</option>
            <option value="INBI_WAKAF_CWLD">INBI Wakaf Uang & Cash Waqf Linked Deposit (CWLD INBI)</option>
            <option value="INBI_SUKUK_RITEL">Pemesanan Sukuk Ritel Syariah via INBI</option>
            <option value="INBI_REKSADANA_SYARIAH">INBI Reksa Dana Pasar Uang Syariah</option>
            <option value="INBI_TREASURY_SHARF">INBI Treasury / Transaksi Valas Syariah (Akad Sharf)</option>
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Rekening Nasabah / Muzakki / Wakif</label>
          <select id="wz-account" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="">-- Pilih Rekening Aktif --</option>
            ${accounts.filter((a) => (a.status || 'LIVE').toUpperCase() === 'LIVE').map((a) => `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)} (${formatIDR(a.balance)})</option>`).join('')}
          </select>
        </div>
        <div><label style="font-size:12px;font-weight:600;">Nominal Penempatan / Zakat / Wakaf (IDR)</label><input type="number" id="wz-amount" required min="10000" value="1000000" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
        <div><label style="font-size:12px;font-weight:600;">Ikrar Wakaf / Peruntukan Zakat / Seri Sukuk</label><input type="text" id="wz-note" required placeholder="Contoh: Wakaf Produktif Kampus INBI / Zakat Fitrah & Maal" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></div>
        <div style="grid-column:1/-1;"><button type="submit" style="padding:10px 20px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Eksekusi Transaksi Wealth / Zakat / Wakaf INBI</button></div>
      </form>
    </div>
  `;

  $('#form-wealth-ziswaf')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const product = $('#wz-product').value;
    const accNo = $('#wz-account').value;
    const amount = Number($('#wz-amount').value) || 0;
    const note = $('#wz-note').value.trim();

    const acc = state.cache.accounts.find((a) => a.account_number === accNo);
    if (!acc) return;
    if (amount > Number(acc.balance)) { showToast('Saldo rekening tidak mencukupi.', 'error'); return; }

    const refNo = generateRefNo('WLT');
    await supabase.from('accounts').update({ balance: Number(acc.balance) - amount }).eq('id', acc.id);
    await supabase.from('transactions').insert([{
      kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, ref_no: refNo, trx_type: product, account_number: accNo, customer_name: acc.customer_name, target_account: note, amount, currency: 'IDR', note, status: 'LIVE', created_at: new Date().toISOString()
    }]);

    await postJournalEntry({
      refNo,
      description: `Transaksi ${product} (${note}) dari Rek ${accNo}`,
      debitAccount: `20101 - Simpanan Nasabah (${accNo})`,
      creditAccount: product.includes('ZAKAT') || product.includes('INFAQ') || product.includes('WAKAF') ? '20401 - Dana Kebajikan, Zakat & Wakaf INBI Syariah' : '20501 - Titipan Investasi Sukuk & Reksa Dana INBI',
      amount
    });
    await writeAuditLog('WEALTH_ZISWAF', 'WEALTH_ZISWAF', refNo, `${product} Rp ${formatNumber(amount)} (${note})`);
    showToast(`Transaksi ${product} berhasil diproses (${refNo})!`, 'success');
    renderCurrentView();
  });
}

// ============================================================================
// 9. AKUNTANSI, DISTRIBUSI BAGI HASIL (EOD) & NERACA SYARIAH PSAK 101
// ============================================================================
function renderAccountingReports(container) {
  const { journals, accounts, financing } = state.cache;
  const effMeta = getEffectiveMeta();
  const canRunEOD = ['BACKOFFICE', 'SUPERVISOR_ALL'].includes(effMeta.group);

  const totalDebit = journals.reduce((sum, j) => sum + (Number(j.debit) || 0), 0);
  const totalCredit = journals.reduce((sum, j) => sum + (Number(j.credit) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 1;

  // Hitung Posisi Neraca Syariah PSAK 101
  const liveIDR = accounts.filter((a) => ['LIVE', 'COMPLETED'].includes((a.status || '').toUpperCase()) && (a.currency || 'IDR') === 'IDR');
  const dpkWadiah = liveIDR.filter((a) => !(a.akad || '').toLowerCase().includes('mudharabah') && !(a.akad || '').toLowerCase().includes('deposito')).reduce((s, a) => s + Number(a.balance || 0), 0);
  const dpkMudharabah = liveIDR.filter((a) => (a.akad || '').toLowerCase().includes('mudharabah') || (a.akad || '').toLowerCase().includes('deposito')).reduce((s, a) => s + Number(a.balance || 0), 0);
  const piutangPembiayaan = financing.filter((f) => ['LIVE', 'COMPLETED'].includes((f.status || '').toUpperCase())).reduce((s, f) => s + Number(f.remaining_balance ?? f.principal_amount ?? 0), 0);
  const kasCabang = Math.max(0, (dpkWadiah + dpkMudharabah) - financing.filter((f) => ['LIVE', 'COMPLETED'].includes((f.status || '').toUpperCase())).reduce((s, f) => s + Number(f.principal_amount || 0), 0));

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px;">
      <div>
        <h2 style="margin:0;color:#0f172a;font-size:20px;">Akuntansi Syariah, Bagi Hasil EOD & Neraca PSAK 101</h2>
        <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Pencatatan berpasangan (Double-Entry), distribusi bagi hasil Mudharabah otomatis, dan Neraca Syariah Cabang.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${canRunEOD ? `<button id="btn-run-eod" style="padding:9px 14px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">🌙 Distribusi Bagi Hasil & Tutup Buku (EOD)</button>` : ''}
        <button id="btn-print-accounting" style="padding:9px 16px;background:#1e293b;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">🖨️ Cetak Neraca & Jurnal</button>
      </div>
    </div>

    <!-- IKHTISAR NERACA SYARIAH PSAK 101 -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-bottom:20px;">
      <div style="background:#fff;padding:16px;border-radius:10px;border:1px solid #cbd5e1;">
        <div style="font-size:12px;font-weight:800;color:#0f766e;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:8px;">AKTIVA (ASET) SYARIAH</div>
        <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px;"><span>10101 • Kas & Penempatan BI</span><strong>${formatIDR(kasCabang)}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px;"><span>10401 • Piutang & Pembiayaan Syariah</span><strong>${formatIDR(piutangPembiayaan)}</strong></div>
      </div>
      <div style="background:#fff;padding:16px;border-radius:10px;border:1px solid #cbd5e1;">
        <div style="font-size:12px;font-weight:800;color:#0369a1;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:8px;">KEWAJIBAN & DANA SYIRKAH TEMPORER</div>
        <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px;"><span>20101 • Kewajiban (Tabungan/Giro Wadiah)</span><strong>${formatIDR(dpkWadiah)}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px;"><span>30101 • Dana Syirkah Temporer (Mudharabah)</span><strong>${formatIDR(dpkMudharabah)}</strong></div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-bottom:24px;">
      <div style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid #0284c7;"><div style="font-size:12px;color:#64748b;font-weight:600;">TOTAL MUTASI DEBIT</div><div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:6px;">${formatIDR(totalDebit)}</div></div>
      <div style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid #0d9488;"><div style="font-size:12px;color:#64748b;font-weight:600;">TOTAL MUTASI KREDIT</div><div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:6px;">${formatIDR(totalCredit)}</div></div>
      <div style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid ${isBalanced ? '#16a34a' : '#dc2626'};"><div style="font-size:12px;color:#64748b;font-weight:600;">STATUS NERACA SALDO</div><div style="font-size:20px;font-weight:700;color:${isBalanced ? '#16a34a' : '#dc2626'};margin-top:6px;">${isBalanced ? 'SEIMBANG (BALANCE)' : `SELISIH ${formatIDR(Math.abs(totalDebit - totalCredit))}`}</div></div>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">Waktu</th><th style="padding:10px;">Ref No</th><th style="padding:10px;">Akun Perkiraan (COA)</th><th style="padding:10px;">Keterangan</th><th style="padding:10px;text-align:right;">Debit</th><th style="padding:10px;text-align:right;">Kredit</th>
            </tr>
          </thead>
          <tbody>
            ${journals.length === 0 ? `<tr><td colspan="6" style="padding:20px;text-align:center;color:#94a3b8;">Belum ada jurnal akuntansi tercatat.</td></tr>` : journals.map((j) => `
              <tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:10px;white-space:nowrap;">${formatDateTimeWIB(j.created_at)}</td>
                <td style="padding:10px;font-family:monospace;font-weight:600;">${escapeHTML(j.ref_no)}</td>
                <td style="padding:10px;padding-left:${Number(j.credit) > 0 ? '28px' : '10px'};font-weight:${Number(j.debit) > 0 ? '600' : '400'};">${escapeHTML(j.account_name)}</td>
                <td style="padding:10px;">${escapeHTML(j.description)}</td>
                <td style="padding:10px;text-align:right;font-family:monospace;">${Number(j.debit) > 0 ? formatIDR(j.debit) : '-'}</td>
                <td style="padding:10px;text-align:right;font-family:monospace;">${Number(j.credit) > 0 ? formatIDR(j.credit) : '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Proses End-of-Day & Distribusi Bagi Hasil Mudharabah (Nisbah & Pajak PPh 20%)
  $('#btn-run-eod')?.addEventListener('click', async () => {
    const mudharabahAccs = state.cache.accounts.filter((a) =>
      ['LIVE', 'COMPLETED'].includes((a.status || '').toUpperCase()) &&
      (a.currency || 'IDR') === 'IDR' &&
      Number(a.balance || 0) > 0 &&
      ((a.akad || '').toLowerCase().includes('mudharabah') || (a.akad || '').toLowerCase().includes('deposito'))
    );

    if (mudharabahAccs.length === 0) {
      showToast('Tidak ada rekening Mudharabah / Deposito aktif yang memenuhi syarat bagi hasil EOD.', 'warning');
      return;
    }

    let totalDistributed = 0;
    const eodRef = generateRefNo('EOD');

    for (const acc of mudharabahAccs) {
      const grossProfit = Math.round(Number(acc.balance) * 0.0035); // Ekuivalen ~4.2% p.a. bulanan
      const netProfit = Math.round(grossProfit * 0.8); // Setelah PPh 20%
      if (netProfit > 0) {
        await supabase.from('accounts').update({ balance: Number(acc.balance) + netProfit }).eq('id', acc.id);
        await postJournalEntry({
          refNo: eodRef,
          description: `Distribusi Bagi Hasil Mudharabah (Net PPh 20%) Rek ${acc.account_number}`,
          debitAccount: '50101 - Hak Pihak Ketiga atas Bagi Hasil (PSAK 105)',
          creditAccount: `30101 - Dana Syirkah Temporer (${acc.account_number})`,
          amount: netProfit
        });
        totalDistributed += netProfit;
      }
    }

    await writeAuditLog('RUN_EOD_PROFIT_DIST', 'ACCOUNTING', eodRef, `Distribusi bagi hasil Mudharabah ke ${mudharabahAccs.length} rekening total ${formatIDR(totalDistributed)}`);
    showToast(`Proses EOD Selesai! Total bagi hasil netto ${formatIDR(totalDistributed)} dikreditkan ke ${mudharabahAccs.length} rekening Mudharabah.`, 'success');
    renderCurrentView();
  });

  $('#btn-print-accounting')?.addEventListener('click', () => printAccountingReport(journals, totalDebit, totalCredit, isBalanced));
}

// ============================================================================
// 10. AUDIT TRAIL & REVERSAL
// ============================================================================
function renderAuditTrail(container) {
  const { transactions, audits } = state.cache;
  const reversibleTrx = transactions.filter((t) => ['LIVE', 'COMPLETED'].includes((t.status || '').toUpperCase()));

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Reversal Transaksi & Jejak Audit (Audit Trail)</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Pembatalan transaksi salah input (Reversal) dengan jurnal balik otomatis serta log aktivitas seluruh petugas.</p>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:24px;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#991b1b;">Reversal Transaksi Aktif (LIVE)</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">Ref No</th><th style="padding:10px;">Jenis</th><th style="padding:10px;">Rekening</th><th style="padding:10px;">Nominal</th><th style="padding:10px;">Status</th><th style="padding:10px;">Tindakan</th>
            </tr>
          </thead>
          <tbody>
            ${reversibleTrx.length === 0 ? `<tr><td colspan="6" style="padding:16px;text-align:center;color:#94a3b8;">Tidak ada transaksi LIVE yang dapat di-reversal.</td></tr>` : reversibleTrx.map((t) => `
              <tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:10px;font-family:monospace;font-weight:600;">${escapeHTML(t.ref_no)}</td>
                <td style="padding:10px;">${escapeHTML(t.trx_type)}</td>
                <td style="padding:10px;">${escapeHTML(t.account_number)}</td>
                <td style="padding:10px;font-weight:600;">${formatIDR(t.amount)}</td>
                <td style="padding:10px;">${getStatusBadge(t.status)}</td>
                <td style="padding:10px;"><button class="btn-reverse-trx" data-id="${escapeHTML(t.id)}" style="padding:4px 10px;background:#dc2626;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;font-weight:600;">Reverse Transaksi</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f172a;">Log Aktivitas Sistem (${escapeHTML(getActiveKelasLabel())})</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:8px;">Waktu</th><th style="padding:8px;">Petugas (Kelas)</th><th style="padding:8px;">Jabatan</th><th style="padding:8px;">Aksi</th><th style="padding:8px;">Modul</th><th style="padding:8px;">Detail</th>
            </tr>
          </thead>
          <tbody>
            ${audits.length === 0 ? `<tr><td colspan="6" style="padding:16px;text-align:center;color:#94a3b8;">Belum ada log audit.</td></tr>` : audits.map((a) => `
              <tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:8px;white-space:nowrap;">${formatDateTimeWIB(a.created_at)}</td>
                <td style="padding:8px;font-weight:600;">${escapeHTML(a.nama_petugas)} (${escapeHTML(a.kelas)})</td>
                <td style="padding:8px;">${escapeHTML(a.role)}</td>
                <td style="padding:8px;font-family:monospace;font-weight:700;">${escapeHTML(a.action)}</td>
                <td style="padding:8px;">${escapeHTML(a.module)}</td>
                <td style="padding:8px;">${escapeHTML(a.details)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  $$('.btn-reverse-trx', container).forEach((btn) => {
    btn.addEventListener('click', async () => {
      const trx = state.cache.transactions.find((t) => String(t.id) === String(btn.getAttribute('data-id')));
      if (!trx) return;

      const { error: rpcErr } = await supabase.rpc('rpc_reverse_transaction', { p_transaction_id: trx.id, p_petugas: state.emp.nama_petugas });
      if (rpcErr) {
        await supabase.from('transactions').update({ status: 'REVERSED' }).eq('id', trx.id);
        const acc = state.cache.accounts.find((a) => a.account_number === trx.account_number);
        const amt = Number(trx.amount) || 0;
        if (acc) {
          const restoredBal = trx.trx_type === 'SETOR_TUNAI' ? Math.max(0, Number(acc.balance) - amt) : Number(acc.balance) + amt;
          await supabase.from('accounts').update({ balance: restoredBal }).eq('id', acc.id);
        }
        await postJournalEntry({ refNo: `REV-${trx.ref_no}`, description: `Jurnal Balik Reversal Transaksi ${trx.ref_no}`, debitAccount: '20101 - Rekening Nasabah / Perantara', creditAccount: '10101 - Kas / Rekening Koreksi Reversal', amount: amt });
      }
      await writeAuditLog('REVERSE_TRX', 'AUDIT_TRAIL', trx.ref_no, `Reversal transaksi ${trx.ref_no} oleh ${state.emp.nama_petugas}`);
      showToast(`Transaksi ${trx.ref_no} berhasil di-REVERSAL.`, 'warning');
      renderCurrentView();
    });
  });
}

// ============================================================================
// FUNGSI CETAK TERHUBUNG KE print-doc.js
// ============================================================================
function printTransactionSlip(trx) {
  printBankDocument({
    docType: 'RESI_TELLER',
    docNo: trx.ref_no,
    kelas: state.emp?.kelas || trx.kelas || '-',
    petugas: state.emp?.nama_petugas || trx.nama_petugas || '-',
    roleLabel: getEffectiveMeta().label,
    status: trx.status || 'LIVE',
    createdAt: trx.created_at,
    customerName: trx.customer_name || '-',
    accountNo: trx.account_number || '-',
    productName: trx.trx_type || '-',
    amount: trx.amount || 0,
    currency: trx.currency || 'IDR',
    summaryRows: [
      { label: 'Rekening / Bank Tujuan', value: trx.target_account || '-' },
      { label: 'Keterangan / Berita', value: trx.note || '-' }
    ]
  });
}

function printAccountStatement(acc) {
  const isDeposito = (acc.akad || '').toLowerCase().includes('deposito') || (acc.account_number || '').startsWith('708');
  if (isDeposito) {
    printBankDocument({
      docType: 'BILYET DEPOSITO BERJANGKA SYARIAH',
      docNo: 'BLY-' + acc.account_number,
      kelas: state.emp?.kelas || acc.kelas || '-',
      petugas: state.emp?.nama_petugas || acc.nama_petugas || '-',
      roleLabel: getEffectiveMeta().label,
      status: acc.status || 'LIVE',
      createdAt: acc.created_at,
      customerName: acc.customer_name,
      customerCif: acc.cif_no,
      accountNo: acc.account_number,
      productName: acc.akad,
      amount: acc.balance,
      currency: acc.currency || 'IDR',
      summaryRows: [
        { label: 'Nisbah Bagi Hasil', value: acc.nisbah_info || '55% Nasabah : 45% Bank' },
        { label: 'Status Pencairan', value: 'Automatic Roll Over (ARO)' }
      ],
      notes: 'Bilyet Deposito Mudharabah Mutlaqah ini sah dan tidak dapat dipindahtangankan tanpa persetujuan Bank.'
    });
    return;
  }

  const relatedTrx = state.cache.transactions.filter((t) => t.account_number === acc.account_number || t.target_account === acc.account_number);
  const tableRows = relatedTrx.map((t) => {
    const isCredit = t.trx_type === 'SETOR_TUNAI' || t.target_account === acc.account_number;
    return [
      formatWaktuWIB(t.created_at),
      t.ref_no,
      `${t.trx_type} - ${t.note || ''}`,
      `${isCredit ? '+' : '-'} ${formatRp(t.amount, acc.currency || 'IDR')}`,
      t.status
    ];
  });

  printBankDocument({
    docType: 'REKENING KORAN NASABAH (ACCOUNT STATEMENT)',
    docNo: acc.account_number,
    kelas: state.emp?.kelas || acc.kelas || '-',
    petugas: state.emp?.nama_petugas || acc.nama_petugas || '-',
    roleLabel: getEffectiveMeta().label,
    status: acc.status || 'LIVE',
    customerName: acc.customer_name,
    customerCif: acc.cif_no,
    accountNo: acc.account_number,
    productName: acc.akad,
    amount: acc.balance,
    currency: acc.currency || 'IDR',
    summaryRows: [
      { label: 'Nisbah / Ketentuan Produk', value: acc.nisbah_info || '-' },
      { label: 'Saldo Efektif Akhir', value: formatRp(acc.balance, acc.currency || 'IDR') }
    ],
    tableHeaders: ['Waktu', 'No. Referensi', 'Uraian Mutasi', 'Nominal Mutasi', 'Status'],
    tableRows
  });
}

function printFinancingContract(fin) {
  printBankDocument({
    docType: 'SURAT PERSETUJUAN PRINSIP PEMBIAYAAN (SP3) & IKHTISAR AKAD',
    docNo: fin.contract_no,
    kelas: state.emp?.kelas || fin.kelas || '-',
    petugas: state.emp?.nama_petugas || fin.nama_petugas || '-',
    roleLabel: getEffectiveMeta().label,
    status: fin.status || 'INAU',
    createdAt: fin.created_at,
    customerName: fin.customer_name,
    accountNo: fin.account_number,
    productName: fin.akad,
    amount: fin.principal_amount,
    summaryRows: [
      { label: 'Plafon Pokok Pembiayaan', value: formatIDR(fin.principal_amount) },
      { label: 'Margin / Ekspektasi Imbal Hasil', value: formatIDR(fin.margin_amount) },
      { label: 'Total Kewajiban Pelunasan', value: formatIDR(fin.total_repayment) },
      { label: 'Jangka Waktu (Tenor)', value: `${fin.tenor_months} Bulan` },
      { label: 'Angsuran per Bulan', value: `${formatIDR(fin.monthly_installment)} / bulan` },
      { label: 'Sisa Kewajiban Saat Ini', value: formatIDR(fin.remaining_balance ?? fin.total_repayment) }
    ],
    notes: fin.purpose || 'Fasilitas pembiayaan syariah berdasarkan prinsip kehati-hatian.'
  });
}

function printAccountingReport(journals, totalDebit, totalCredit, isBalanced) {
  const tableRows = journals.map((j) => [
    j.ref_no,
    j.account_name,
    j.description,
    Number(j.debit) > 0 ? formatIDR(j.debit) : '-',
    Number(j.credit) > 0 ? formatIDR(j.credit) : '-'
  ]);

  printBankDocument({
    docType: 'LAPORAN JURNAL UMUM & NERACA SALDO PSAK 101',
    docNo: `JRN-${state.emp?.kelas || 'INBI'}`,
    kelas: state.emp?.kelas || '-',
    petugas: state.emp?.nama_petugas || '-',
    roleLabel: getEffectiveMeta().label,
    status: isBalanced ? 'SEIMBANG (BALANCE)' : 'TIDAK SEIMBANG',
    summaryRows: [
      { label: 'Total Mutasi Debit', value: formatIDR(totalDebit) },
      { label: 'Total Mutasi Kredit', value: formatIDR(totalCredit) },
      { label: 'Status Keseimbangan Neraca', value: isBalanced ? 'BALANCE (DEBIT = KREDIT)' : 'SELISIH' }
    ],
    tableHeaders: ['No. Ref', 'Akun Perkiraan (COA)', 'Uraian Transaksi', 'Debit', 'Kredit'],
    tableRows
  });
}

// ============================================================================
// BOOTSTRAP APLIKASI SAAT HALAMAN DIMUAT
// ============================================================================
document.addEventListener('DOMContentLoaded', () => {
  const loginForm = $('#login-form');
  if (loginForm) loginForm.addEventListener('submit', handleLogin);

  $('#btn-logout')?.addEventListener('click', handleLogout);
  $('#btn-mobile-logout')?.addEventListener('click', handleLogout);

  $$('[data-view]').forEach((navEl) => {
    navEl.addEventListener('click', (e) => {
      e.preventDefault();
      const targetView = navEl.getAttribute('data-view');
      if (targetView) navigateTo(targetView);
    });
  });

  const savedEmp = loadSession();
  if (savedEmp && savedEmp.username) {
    state.emp = savedEmp;
    enterAppShell();
  } else {
    const loginScreen = $('#login-screen');
    const appShell = $('#app-shell');
    if (loginScreen) {
      loginScreen.classList.remove('hidden');
      loginScreen.style.display = '';
    }
    if (appShell) {
      appShell.classList.add('hidden');
      appShell.style.display = 'none';
    }
  }
});
