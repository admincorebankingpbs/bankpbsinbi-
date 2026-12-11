// ============================================================================
// PT BANK PBS INBI SYARIAH (bankpbsinbi) - CORE BANKING SYARIAH
// Tata Kelola Core Banking Cabang (Maker-Checker-Signer-BO + Limit Wewenang)
// ============================================================================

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

// --- TATA KELOLA & PEMBATASAN WEWENANG CORE BANKING PER JABATAN ---
const ROLE_CONFIG = {
  // 1. FRONTLINER & LAYANAN NASABAH
  cs: {
    shortName: 'CS',
    label: 'Customer Service (Maker)',
    unit: 'Layanan Nasabah & Pembukaan Rekening',
    group: 'MAKER',
    approvalModules: ['PEMBUKAAN REKENING', 'LAYANAN CS'],
    views: ['dashboard', 'cif-accounts', 'card-sdb'],
    maxLimit: 0,
    jobDesc: 'Maker Non-Tunai: Registrasi CIF/KYC, pembukaan rekening Tabungan/Giro INBI, penerbitan kartu ATM, ganti buku tabungan, sewa SDB, dan registrasi tiket komplain. Tidak berwenang menyetujui (approve) inputan sendiri maupun mengakses kas tunai.'
  },
  csspv: {
    shortName: 'CS SPV',
    label: 'Customer Service Supervisor (Checker)',
    unit: 'Supervisi Layanan Nasabah',
    group: 'CHECKER',
    approvalModules: ['PEMBUKAAN REKENING', 'LAYANAN CS'],
    views: ['dashboard', 'approvals', 'cif-accounts', 'card-sdb'],
    maxLimit: 500000000,
    jobDesc: 'Checker Layanan Non-Tunai: Verifikasi dokumen KYC/CIF, persetujuan pembukaan rekening (APPROVE_LIVE / IHLD / REJECT), otorisasi kartu ATM/SDB, dan pengawasan SLA penyelesaian pengaduan nasabah.'
  },
  teller: {
    shortName: 'Teller',
    label: 'Teller Frontliner (Maker)',
    unit: 'Layanan Kas & Transfer',
    group: 'MAKER',
    approvalModules: ['TELLER'],
    views: ['dashboard', 'teller-transfer', 'payment-qris'],
    maxLimit: 0,
    jobDesc: 'Maker Transaksi Kas & Kliring: Melayani Setor Tunai, Tarik Tunai, Overbooking, BI-FAST, SKNBI, BI-RTGS, Kliring Warkat, serta pembayaran INBI QRIS, VA Pendidikan, dan PPOB. Semua transaksi wajib melalui otorisasi Teller Supervisor.'
  },
  tellerspv: {
    shortName: 'Teller SPV',
    label: 'Teller Supervisor (Checker)',
    unit: 'Supervisi Kas & Transfer',
    group: 'CHECKER',
    approvalModules: ['TELLER'],
    views: ['dashboard', 'approvals', 'teller-transfer', 'payment-qris'],
    maxLimit: 100000000,
    jobDesc: 'Checker Kas & Transfer: Validasi slip fisik vs inputan sistem Teller. Wewenang otorisasi kas & transfer hingga Rp 100.000.000 (di atas Rp 100 juta memerlukan persetujuan BOSM / Branch Manager).'
  },
  funding: {
    shortName: 'Funding',
    label: 'Funding & Wealth Officer (Maker)',
    unit: 'Penghimpunan Dana, Sukuk & ZISWAF INBI',
    group: 'MAKER',
    approvalModules: ['PEMBUKAAN REKENING'],
    views: ['dashboard', 'cif-accounts', 'wealth-ziswaf'],
    maxLimit: 0,
    jobDesc: 'Maker Dana & Wealth: Penempatan INBI Deposito Syariah, pengelolaan INBI Zakat Maal/Infaq, Wakaf Uang (CWLD INBI), pemesanan Sukuk Ritel Syariah, Reksa Dana Syariah, dan transaksi Valas (Akad Sharf).'
  },

  // 2. PEMBIAYAAN & BISNIS SYARIAH
  ao: {
    shortName: 'AO',
    label: 'Account Officer (Maker)',
    unit: 'Pembiayaan & Bisnis Syariah',
    group: 'MAKER',
    approvalModules: ['PEMBIAYAAN'],
    views: ['dashboard', 'cif-accounts', 'financing'],
    maxLimit: 0,
    jobDesc: 'Maker Pembiayaan: Menginput permohonan INBI Griya Hasanah, Mitraguna Berkah, KUR Syariah UMKM, Musyarakah, Mudharabah, dan Cicil Emas/Rahn beserta simulasi margin & angsuran.'
  },
  analyst: {
    shortName: 'Analyst',
    label: 'Financing Analyst (Checker)',
    unit: 'Komite & Analisis Kelayakan Pembiayaan',
    group: 'CHECKER',
    approvalModules: ['PEMBIAYAAN'],
    views: ['dashboard', 'approvals', 'financing'],
    maxLimit: 250000000,
    jobDesc: 'Checker Komite Pembiayaan: Analisis rasio angsuran (RPC), kelayakan usaha/agunan, serta keputusan persetujuan komite (APPROVE_LIVE / IHLD / REJECT) hingga plafon Rp 250.000.000.'
  },
  financing: {
    shortName: 'Fin. Support',
    label: 'Financing Support & Legal (Eksekutor)',
    unit: 'Administrasi Akad & Pencairan Pembiayaan',
    group: 'BACKOFFICE',
    approvalModules: ['PEMBIAYAAN'],
    views: ['dashboard', 'approvals', 'financing'],
    maxLimit: Infinity,
    jobDesc: 'Eksekutor Legal & Pencairan: Memeriksa kelengkapan dokumen akad syariah, mencetak SP3 (Surat Persetujuan Prinsip Pembiayaan), dan menyelesaikan settlement pencairan.'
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
    approvalModules: ['PEMBIAYAAN', 'PEMBUKAAN REKENING'],
    views: ['dashboard', 'approvals', 'cif-accounts', 'financing', 'wealth-ziswaf'],
    maxLimit: 500000000,
    jobDesc: 'Checker Bisnis Cabang: Mengawasi pencapaian target DPK & Pembiayaan, serta otorisasi komite pembiayaan hingga plafon Rp 500.000.000.'
  },

  // 3. OPERASIONAL BACK OFFICE & KEPATUHAN INTERNAL
  backoffice: {
    shortName: 'Back Office',
    label: 'Back Office Operations (Settlement)',
    unit: 'Operasional Kliring & Pembukuan',
    group: 'BACKOFFICE',
    approvalModules: ['ALL'],
    views: ['dashboard', 'approvals', 'accounting-reports'],
    maxLimit: Infinity,
    jobDesc: 'Settlement & Pembukuan: Menyelesaikan transaksi berstatus LIVE (COMPLETE_BO), kliring/RTGS akhir hari, dan memastikan keseimbangan jurnal Debit = Kredit.'
  },
  boh: {
    shortName: 'BOH',
    label: 'Back Office Head (BOH)',
    unit: 'Kepala Operasional Back Office',
    group: 'BACKOFFICE',
    approvalModules: ['ALL'],
    views: ['dashboard', 'approvals', 'accounting-reports', 'audit-trail'],
    maxLimit: Infinity,
    jobDesc: 'Supervisi Back Office: Validasi proses tutup buku harian (End of Day), otorisasi settlement lintas unit, dan pemeriksaan neraca saldo cabang.'
  },
  ico: {
    shortName: 'ICO (Audit)',
    label: 'Internal Control Officer (Audit)',
    unit: 'Kepatuhan & Pengendalian Internal',
    group: 'AUDITOR',
    approvalModules: [],
    views: ['dashboard', 'accounting-reports', 'audit-trail'],
    maxLimit: Infinity,
    jobDesc: 'Audit & Kontrol Independen: Mengaudit seluruh aktivitas petugas, memeriksa jurnal akuntansi, dan melakukan Reversal transaksi salah input. Tidak berwenang menginput atau meng-approve transaksi harian.'
  },

  // 4. PIMPINAN CABANG & PENGAWAS LAB
  bosm: {
    shortName: 'BOSM',
    label: 'Branch Operation & Service Manager (BOSM)',
    unit: 'Pimpinan Operasional Cabang INBI-001',
    group: 'SUPERVISOR_ALL',
    approvalModules: ['ALL'],
    views: ALL_VIEWS,
    maxLimit: 1000000000,
    jobDesc: 'Pimpinan Operasional Cabang: Mengawasi seluruh layanan Frontliner (CS/Teller) & Back Office, serta memberikan override otorisasi transaksi nominal besar di atas limit Supervisor.'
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
    jobDesc: 'Super-Control & Demonstrasi Lab: Memiliki wewenang penuh atas seluruh modul, otorisasi semua divisi, dan dapat beralih tampilan ke meja pegawai mana pun untuk peragaan sebelum praktikum.'
  }
};

// --- STATE APLIKASI ---
const STORAGE_KEY = 'bankpbsinbi_session_v6';

let state = {
  emp: null,
  activeView: 'dashboard',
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

// --- HELPER DOM & FORMATTING ---
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

// Mengambil role aktif (jika dosen sedang memperagakan meja pegawai, ambil role meja tersebut)
function getEffectiveRoleKey() {
  if (!state.emp) return 'cs';
  if (state.emp.role === 'dosen' && state.emp.simulated_role) {
    return state.emp.simulated_role;
  }
  return state.emp.role;
}

function getEffectiveMeta() {
  const key = getEffectiveRoleKey();
  return ROLE_CONFIG[key] || ROLE_CONFIG.cs;
}

function isDosenBase() {
  return state.emp && state.emp.role === 'dosen';
}

function isSimulatingOtherDesk() {
  return isDosenBase() && Boolean(state.emp.simulated_role) && state.emp.simulated_role !== 'dosen';
}

function formatIDR(val) {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(num);
}

function formatUSD(val) {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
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
  return d.toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateRefNo(prefix = 'INBI') {
  const now = new Date();
  const ymd = now.toISOString().slice(2, 10).replace(/-/g, '');
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${ymd}-${rand}`;
}

function generateAccountNumber(currency = 'IDR', akad = 'Wadiah') {
  const prefix = currency === 'USD' ? '702' : (akad.toLowerCase().includes('mudharabah') ? '701' : '700');
  const rand = Math.floor(1000000 + Math.random() * 9000000);
  return `${prefix}${rand}`;
}

function generateCIF() {
  const rand = Math.floor(10000000 + Math.random() * 89999999);
  return `CIF${rand}`;
}

function getStatusBadge(status) {
  const s = (status || 'INAU').toUpperCase();
  const map = {
    LIVE: 'background:#dcfce7;color:#166534;border:1px solid #86efac;',
    COMPLETED: 'background:#dbeafe;color:#1e40af;border:1px solid #93c5fd;',
    INAU: 'background:#fef3c7;color:#92400e;border:1px solid #fcd34d;',
    IHLD: 'background:#ffedd5;color:#9a3412;border:1px solid #fdba74;',
    REJECTED: 'background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;',
    REVERSED: 'background:#f3e8ff;color:#6b21a8;border:1px solid #d8b4fe;',
    OPEN: 'background:#fef3c7;color:#92400e;border:1px solid #fcd34d;',
    RESOLVED: 'background:#dcfce7;color:#166534;border:1px solid #86efac;'
  };
  const style = map[s] || 'background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;';
  return `<span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;${style}">${escapeHTML(s)}</span>`;
}

// --- PENENTU MEJA TUJUAN BERIKUTNYA (ESTAFET WORKFLOW & LIMIT BSI) ---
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
  if (effMeta.group === 'SUPERVISOR_ALL' || effMeta.group === 'BACKOFFICE') {
    return true;
  }
  const allowedMods = effMeta.approvalModules || [];
  if (allowedMods.includes('ALL')) return true;
  const mod = (app.module_name || '').toUpperCase();
  return allowedMods.some((prefix) => mod.includes(prefix));
}

// --- NOTIFIKASI TOAST ---
function showToast(message, type = 'info') {
  const container = $('#toast-container');
  if (!container) return;

  const colors = { success: '#065f46', error: '#991b1b', warning: '#92400e', info: '#1e3a8a' };
  const bgColors = { success: '#ecfdf5', error: '#fef2f2', warning: '#fffbeb', info: '#eff6ff' };
  const borderColors = { success: '#10b981', error: '#ef4444', warning: '#f59e0b', info: '#3b82f6' };

  const toast = document.createElement('div');
  toast.style.cssText = `
    background:${bgColors[type] || bgColors.info};
    color:${colors[type] || colors.info};
    border-left:4px solid ${borderColors[type] || borderColors.info};
    padding:12px 16px;
    border-radius:8px;
    box-shadow:0 4px 12px rgba(0,0,0,0.12);
    margin-bottom:10px;
    font-size:13px;
    font-weight:500;
    max-width:340px;
    transition:opacity 0.3s ease;
    z-index:9999;
  `;
  toast.innerHTML = escapeHTML(message);
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 4200);
}

// --- ISOLASI DATA MULTI-ANGKATAN / KELAS ---
function applyKelasFilter(queryBuilder) {
  if (!state.emp) return queryBuilder;
  const kelas = (state.emp.kelas || '').toUpperCase();
  if (kelas && kelas !== 'ALL') {
    return queryBuilder.eq('kelas', kelas);
  }
  return queryBuilder;
}

function getActiveKelasLabel() {
  if (!state.emp) return '-';
  return state.emp.kelas === 'ALL' ? 'SEMUA ANGKATAN/KELAS (DOSEN)' : `ANGKATAN/KELAS ${state.emp.kelas}`;
}

// --- AUDIT LOG HELPER ---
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

// --- JURNAL AKUNTANSI OTOMATIS (DOUBLE ENTRY) ---
async function postJournalEntry({ refNo, description, debitAccount, creditAccount, amount, currency = 'IDR' }) {
  if (!state.emp || !amount || Number(amount) <= 0) return;
  const numAmount = Number(amount);
  const now = new Date().toISOString();
  const rows = [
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
  ];

  const { error } = await supabase.from('journal_entries').insert(rows);
  if (error) {
    console.warn('Journal entry error:', error.message);
  }
}

// --- AUTENTIKASI & SESI ---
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
    showLoginError('Semua kolom wajib diisi (Role Meja, Kode Kelas/NIM, Nama Petugas, dan Kata Sandi).');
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

    const { data: rpcData, error: rpcError } = await supabase.rpc('rpc_get_employee_profile', {
      p_username: username,
      p_password: password
    });

    if (!rpcError && rpcData) {
      profile = Array.isArray(rpcData) ? rpcData[0] : rpcData;
    } else {
      const { data: empRow, error: empErr } = await supabase
        .from('employees')
        .select('*')
        .eq('username', username)
        .maybeSingle();

      if (!empErr && empRow) {
        if (empRow.password && empRow.password !== password) {
          throw new Error('Kata sandi tidak sesuai. Sandi bersama praktikum: inbi1234');
        }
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
  if (state.emp) {
    writeAuditLog('LOGOUT', 'AUTH', state.emp.username, 'Keluar dari sesi praktikum');
  }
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

// --- PANEL KHUSUS DOSEN: GANTI TAMPILAN MEJA SEKALI KLIK ---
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
    activeLbl.textContent = currentSim === 'dosen'
      ? 'Mode Aktif: DOSEN (Super-View Semua Divisi)'
      : `Mode Peragaan: ${currentMeta.label}`;
  }

  const orderedRoles = [
    'dosen', 'cs', 'csspv', 'teller', 'tellerspv', 'funding',
    'ao', 'analyst', 'financing', 'collection', 'bmgr',
    'backoffice', 'boh', 'ico', 'bosm', 'bm'
  ];

  btnWrap.innerHTML = orderedRoles.map((rKey) => {
    const meta = ROLE_CONFIG[rKey];
    const isActive = currentSim === rKey;
    const bg = isActive ? '#0f766e' : (rKey === 'dosen' ? '#854d0e' : '#ffffff');
    const color = isActive || rKey === 'dosen' ? '#ffffff' : '#1e293b';
    const border = isActive ? '2px solid #0f766e' : '1px solid #cbd5e1';

    return `
      <button type="button" class="btn-dosen-switch" data-role="${rKey}"
        style="padding:4px 9px;border-radius:5px;font-size:11.5px;font-weight:700;cursor:pointer;background:${bg};color:${color};border:${border};">
        ${rKey === 'dosen' ? '★ Mode Dosen (All)' : escapeHTML(meta.shortName)}
      </button>
    `;
  }).join('');

  $$('.btn-dosen-switch', btnWrap).forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetRole = btn.getAttribute('data-role');
      switchDosenSimulatedRole(targetRole);
    });
  });
}

function switchDosenSimulatedRole(targetRole) {
  if (!isDosenBase()) return;
  state.emp.simulated_role = targetRole;
  saveSession(state.emp);

  const meta = getEffectiveMeta();
  applyRoleWorkspaceUI();
  checkIncomingJobs(true);

  // Jika view aktif saat ini tidak ada di menu meja yang diperagakan, arahkan ke dashboard meja tsb
  const targetView = meta.views.includes(state.activeView) ? state.activeView : 'dashboard';
  navigateTo(targetView);

  showToast(
    targetRole === 'dosen'
      ? 'Kembali ke Mode Dosen (Super-View Penuh).'
      : `Tampilan berubah menjadi meja: ${meta.label}`,
    'info'
  );
}

// --- MENERAPKAN TAMPILAN & BATASAN MENU SESUAI JABATAN AKTIF ---
function applyRoleWorkspaceUI() {
  const emp = state.emp;
  if (!emp) return;
  const effMeta = getEffectiveMeta();

  if ($('#sb-user-name')) {
    $('#sb-user-name').textContent = `${emp.nama_petugas} (${emp.kelas})`;
  }
  if ($('#sb-user-role')) {
    $('#sb-user-role').textContent = isSimulatingOtherDesk()
      ? `[DEMO] ${effMeta.label}`
      : effMeta.label;
  }
  if ($('#sb-user-unit')) {
    $('#sb-user-unit').textContent = `${effMeta.unit} • ${getActiveKelasLabel()}`;
  }

  // Filter menu navigasi persis mengikuti job masing-masing meja
  $$('[data-view]').forEach((navEl) => {
    const viewName = navEl.getAttribute('data-view');
    if (effMeta.views.includes(viewName)) {
      navEl.style.display = '';
    } else {
      navEl.style.display = 'none';
    }
  });

  renderDosenSwitcherBar();
}

// --- INISIALISASI SHELL ---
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
    if (el.getAttribute('data-view') === viewName) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
    }
  });

  renderCurrentView();
}

// --- PITA ESTAFET REALTIME UNTUK SELURUH MEJA ---
function updateLiveEstafetBar(approvalsList) {
  const feedEl = $('#estafet-feed');
  const clockEl = $('#estafet-clock');
  if (!feedEl) return;

  if (clockEl) {
    clockEl.textContent = `Update: ${formatTimeOnlyWIB(new Date().toISOString())} WIB`;
  }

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
        <span>
          ${icon} <strong style="color:#5eead4;">[${formatTimeOnlyWIB(item.updated_at || item.created_at)}]</strong>
          <strong>${escapeHTML(maker)}</strong> &bull; ${escapeHTML(item.description || item.module_name)}
          ${getStatusBadge(st)}
        </span>
        <span style="color:#fde68a;font-size:11.5px;font-weight:600;">➔ ${escapeHTML(nextStep)}${escapeHTML(checkerInfo)}</span>
      </div>
    `;
  }).join('');
}

// --- REALTIME APPROVAL NOTIFICATIONS & POLLING ---
function setupRealtimeApprovals() {
  if (state.realtimeChannel) {
    supabase.removeChannel(state.realtimeChannel);
  }

  state.realtimeChannel = supabase
    .channel('bankpbsinbi-realtime-estafet')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'approvals' },
      (payload) => {
        const record = payload.new || payload.old;
        if (!record) return;
        if (state.emp.kelas !== 'ALL' && record.kelas !== state.emp.kelas) return;

        checkIncomingJobs(false);
        if (['approvals', 'dashboard'].includes(state.activeView)) {
          renderCurrentView();
        }
      }
    )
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

// --- SINKRONISASI DATA KELAS AKTIF ---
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

// --- ROUTER RENDER VIEW UTAMA ---
async function renderCurrentView() {
  const container = $('#view-container');
  if (!container) return;

  container.innerHTML = `
    <div style="padding:40px;text-align:center;color:#64748b;">
      <div style="font-weight:600;font-size:15px;">Memuat layar kerja PT BANK PBS INBI SYARIAH (${escapeHTML(getActiveKelasLabel())})...</div>
    </div>
  `;

  try {
    await fetchClassData();
  } catch (err) {
    showToast(`Gagal memuat data database: ${err.message}`, 'error');
  }

  switch (state.activeView) {
    case 'dashboard':
      renderDashboard(container);
      break;
    case 'approvals':
      renderApprovals(container);
      break;
    case 'cif-accounts':
      renderCifAccounts(container);
      break;
    case 'teller-transfer':
      renderTellerTransfer(container);
      break;
    case 'payment-qris':
      renderPaymentQris(container);
      break;
    case 'card-sdb':
      renderCardSdb(container);
      break;
    case 'financing':
      renderFinancing(container);
      break;
    case 'wealth-ziswaf':
      renderWealthZiswaf(container);
      break;
    case 'accounting-reports':
      renderAccountingReports(container);
      break;
    case 'audit-trail':
      renderAuditTrail(container);
      break;
    default:
      renderDashboard(container);
  }
}

// ============================================================================
// MODUL 1: DASHBOARD MEJA & RINGKASAN TATA KELOLA CORE BANKING
// ============================================================================
function renderDashboard(container) {
  const { accounts, financing, approvals, transactions } = state.cache;
  const effMeta = getEffectiveMeta();

  const liveAccounts = accounts.filter((a) => ['LIVE', 'COMPLETED'].includes((a.status || 'LIVE').toUpperCase()));
  const totalDPK_IDR = liveAccounts
    .filter((a) => (a.currency || 'IDR') === 'IDR')
    .reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
  const totalDPK_USD = liveAccounts
    .filter((a) => a.currency === 'USD')
    .reduce((sum, a) => sum + (Number(a.balance) || 0), 0);

  const liveFinancing = financing
    .filter((f) => ['LIVE', 'COMPLETED'].includes((f.status || '').toUpperCase()))
    .reduce((sum, f) => sum + (Number(f.principal_amount) || 0), 0);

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
            ${recentTrx.length === 0 ? `<tr><td colspan="8" style="padding:20px;text-align:center;color:#94a3b8;">Belum ada transaksi pada angkatan/kelas ini.</td></tr>` : recentTrx.map((t) => `
              <tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:10px;white-space:nowrap;">${formatDateTimeWIB(t.created_at)}</td>
                <td style="padding:10px;font-family:monospace;font-weight:600;">${escapeHTML(t.ref_no || t.id)}</td>
                <td style="padding:10px;">${escapeHTML(t.trx_type || '-')}</td>
                <td style="padding:10px;">${escapeHTML(t.account_number || '-')}</td>
                <td style="padding:10px;font-weight:600;">${t.currency === 'USD' ? formatUSD(t.amount) : formatIDR(t.amount)}</td>
                <td style="padding:10px;">${getStatusBadge(t.status)}</td>
                <td style="padding:10px;">${escapeHTML(t.nama_petugas || '-')} <span style="font-size:11px;color:#64748b;">(${escapeHTML(t.kelas || '-')})</span></td>
                <td style="padding:10px;">
                  <button class="btn-print-trx" data-id="${escapeHTML(t.id)}" style="padding:4px 10px;background:#0f766e;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;">Cetak Resi</button>
                </td>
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
// MODUL 2: OTORISASI BERJENJANG & LIMIT KEWENANGAN (TATA KELOLA BSI)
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

              // Aturan Tata Kelola: Tidak boleh approve input sendiri (kecuali dosen saat demo/pengawasan)
              const isSelfMaker = !isPureDosen && (app.maker_name || '').toLowerCase() === (state.emp.nama_petugas || '').toLowerCase();

              // Pengecekan limit kewenangan jabatan (Dual Control / Escalation ke BOSM/BM)
              const withinLimit = amt <= (effMeta.maxLimit ?? Infinity);

              const canCheck = relevant && !isSelfMaker && withinLimit && ['CHECKER', 'SUPERVISOR_ALL'].includes(effMeta.group) && ['INAU', 'IHLD'].includes(st);
              const canBO = relevant && ['BACKOFFICE', 'SUPERVISOR_ALL'].includes(effMeta.group) && st === 'LIVE';

              let statusReason = app.checker_name ? `Diproses: ${escapeHTML(app.checker_name)}` : 'Wewenang Divisi Lain';
              if (isSelfMaker && ['INAU', 'IHLD'].includes(st)) {
                statusReason = 'Dilarang approve input sendiri (Four-Eyes Principle)';
              } else if (relevant && !withinLimit && ['INAU', 'IHLD'].includes(st)) {
                statusReason = `Melebihi Limit (${formatIDR(effMeta.maxLimit)}) ➔ Eskalasi ke BOSM / BM`;
              }

              return `
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:10px;white-space:nowrap;">${formatDateTimeWIB(app.created_at)}</td>
                  <td style="padding:10px;">
                    <div style="font-family:monospace;font-weight:700;">${escapeHTML(app.ref_no || app.record_id)}</div>
                    <div style="font-size:11px;color:#0f766e;font-weight:600;">${escapeHTML(app.module_name || '-')}</div>
                  </td>
                  <td style="padding:10px;">${escapeHTML(app.description || '-')}</td>
                  <td style="padding:10px;font-weight:600;">${formatIDR(amt)}</td>
                  <td style="padding:10px;">${escapeHTML(app.maker_name || app.nama_petugas || '-')}</td>
                  <td style="padding:10px;">
                    ${getStatusBadge(st)}
                    <div style="font-size:11px;color:#64748b;margin-top:3px;">${escapeHTML(getNextStepGuidance(app.module_name, st, amt))}</div>
                  </td>
                  <td style="padding:10px;white-space:nowrap;">
                    ${canCheck ? `
                      <button class="btn-app-act" data-id="${escapeHTML(app.id)}" data-act="APPROVE_LIVE" style="padding:4px 8px;background:#16a34a;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;font-weight:600;margin-right:4px;">APPROVE LIVE</button>
                      <button class="btn-app-act" data-id="${escapeHTML(app.id)}" data-act="IHLD" style="padding:4px 8px;background:#d97706;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;font-weight:600;margin-right:4px;">HOLD</button>
                      <button class="btn-app-act" data-id="${escapeHTML(app.id)}" data-act="REJECT" style="padding:4px 8px;background:#dc2626;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;font-weight:600;">REJECT</button>
                    ` : ''}
                    ${canBO ? `
                      <button class="btn-app-act" data-id="${escapeHTML(app.id)}" data-act="COMPLETE_BO" style="padding:4px 10px;background:#1d4ed8;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;font-weight:600;">COMPLETE BACK OFFICE</button>
                    ` : ''}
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
      const approvalId = btn.getAttribute('data-id');
      const actionType = btn.getAttribute('data-act');
      await processApprovalAction(approvalId, actionType);
    });
  });
}

async function processApprovalAction(approvalId, actionType) {
  const approval = state.cache.approvals.find((a) => String(a.id) === String(approvalId));
  if (!approval) return;

  const newStatusMap = {
    APPROVE_LIVE: 'LIVE',
    IHLD: 'IHLD',
    REJECT: 'REJECTED',
    COMPLETE_BO: 'COMPLETED'
  };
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
        const updatePayload = {
          status: nextStatus,
          approved_by: state.emp.nama_petugas
        };
        if (targetTable === 'financing') {
          updatePayload.checker_username = effKey;
        }
        await supabase.from(targetTable).update(updatePayload).eq('id', targetId);
      }

      if (actionType === 'APPROVE_LIVE' && approval.target_table === 'transactions') {
        await applyApprovedTransactionBalance(approval);
      }
      if (actionType === 'APPROVE_LIVE' && approval.target_table === 'financing') {
        await applyApprovedFinancingDisbursement(approval);
      }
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
    await postJournalEntry({
      refNo: trx.ref_no,
      description: `Setor Tunai ke Rek ${srcAcc.account_number}`,
      debitAccount: '10101 - Kas Teller Rupiah/Valas INBI',
      creditAccount: `20101 - Simpanan ${srcAcc.akad} (${srcAcc.account_number})`,
      amount: amt,
      currency: trx.currency || 'IDR'
    });
  } else if (trx.trx_type === 'TARIK_TUNAI' && srcAcc) {
    const newBal = Math.max(0, (Number(srcAcc.balance) || 0) - amt);
    await supabase.from('accounts').update({ balance: newBal }).eq('id', srcAcc.id);
    await postJournalEntry({
      refNo: trx.ref_no,
      description: `Tarik Tunai dari Rek ${srcAcc.account_number}`,
      debitAccount: `20101 - Simpanan ${srcAcc.akad} (${srcAcc.account_number})`,
      creditAccount: '10101 - Kas Teller Rupiah/Valas INBI',
      amount: amt,
      currency: trx.currency || 'IDR'
    });
  } else if (srcAcc) {
    const newBal = Math.max(0, (Number(srcAcc.balance) || 0) - amt);
    await supabase.from('accounts').update({ balance: newBal }).eq('id', srcAcc.id);
    if (dstAcc) {
      await supabase.from('accounts').update({ balance: (Number(dstAcc.balance) || 0) + amt }).eq('id', dstAcc.id);
    }
    await postJournalEntry({
      refNo: trx.ref_no,
      description: `${trx.trx_type} dari ${srcAcc.account_number} ke ${trx.target_account || 'Bank Lain'}`,
      debitAccount: `20101 - Simpanan Nasabah (${srcAcc.account_number})`,
      creditAccount: dstAcc ? `20102 - Simpanan Tujuan (${dstAcc.account_number})` : '10201 - Rekening Perantara BI / Kliring',
      amount: amt,
      currency: trx.currency || 'IDR'
    });
  }
}

async function applyApprovedFinancingDisbursement(approval) {
  const fin = state.cache.financing.find((f) => String(f.id) === String(approval.record_id));
  if (!fin) return;
  const acc = state.cache.accounts.find((a) => a.account_number === fin.account_number);
  const amt = Number(fin.principal_amount) || 0;
  if (acc && amt > 0) {
    await supabase.from('accounts').update({ balance: (Number(acc.balance) || 0) + amt }).eq('id', acc.id);
  }
  await postJournalEntry({
    refNo: fin.contract_no || approval.ref_no,
    description: `Pencairan Pembiayaan ${fin.akad} a.n ${fin.customer_name}`,
    debitAccount: `10401 - Piutang/Pembiayaan ${fin.akad}`,
    creditAccount: `20101 - Rekening Nasabah (${fin.account_number})`,
    amount: amt,
    currency: 'IDR'
  });
}

// ============================================================================
// MODUL 3: CIF & PRODUK TABUNGAN / DEPOSITO / GIRO PT BANK PBS INBI SYARIAH
// ============================================================================
function renderCifAccounts(container) {
  const { customers, accounts } = state.cache;
  const effMeta = getEffectiveMeta();
  const canInput = ['MAKER', 'SUPERVISOR_ALL'].includes(effMeta.group);

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">CIF & Pembukaan Rekening PT BANK PBS INBI SYARIAH</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Layanan lengkap penghimpunan dana syariah INBI (Easy Wadiah, Easy Mudharabah, Tabungan Haji, Bisnis, Valas & Giro).</p>
    </div>

    ${canInput ? `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px;margin-bottom:24px;">
      <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
        <h3 style="margin:0 0 14px;font-size:16px;color:#0f766e;">1. Registrasi CIF Nasabah Baru (KYC / CDD)</h3>
        <form id="form-new-cif" style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <label style="font-size:12px;font-weight:600;">Nama Lengkap Nasabah (Sesuai KTP)</label>
            <input type="text" id="cif-name" required placeholder="Contoh: Ahmad Fauzi" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">NIK (16 Digit)</label>
            <input type="text" id="cif-nik" required maxlength="16" placeholder="3671010101990001" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">No. Handphone</label>
            <input type="text" id="cif-phone" required placeholder="081234567890" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">Alamat Domisili</label>
            <input type="text" id="cif-address" required placeholder="Jl. KH. Hasyim Ashari, Pinang, Tangerang" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
          </div>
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
              ${customers.map((c) => `<option value="${escapeHTML(c.cif_no)}">${escapeHTML(c.cif_no)} - ${escapeHTML(c.full_name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">Produk Simpanan & Akad Syariah INBI</label>
            <select id="acc-akad" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
              <option value="INBI Tabungan Easy Wadiah (Wadiah Yad Dhamanah)">INBI Tabungan Easy Wadiah (Akad Wadiah Yad Dhamanah)</option>
              <option value="INBI Tabungan Easy Mudharabah (Nisbah 30:70)">INBI Tabungan Easy Mudharabah (Akad Mudharabah Mutlaqah)</option>
              <option value="INBI Tabungan Haji Mabrur (Wadiah)">INBI Tabungan Haji Mabrur (Setoran Porsi Haji)</option>
              <option value="INBI Tabungan Bisnis Syariah (Mudharabah)">INBI Tabungan Bisnis & UMKM (Mudharabah)</option>
              <option value="INBI Tabungan Junior / Pelajar (Wadiah)">INBI Tabungan Junior & Mahasiswa (Wadiah)</option>
              <option value="INBI Tabungan Valas USD (Wadiah)">INBI Tabungan Valas USD (Wadiah Yad Dhamanah)</option>
              <option value="INBI Deposito Syariah (Mudharabah 45:55)">INBI Deposito Berjangka Syariah (Mudharabah)</option>
              <option value="INBI Giro Syariah (Wadiah Yad Dhamanah)">INBI Giro Korporasi & Institusi (Wadiah)</option>
            </select>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label style="font-size:12px;font-weight:600;">Mata Uang</label>
              <select id="acc-currency" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
                <option value="IDR">IDR (Rupiah)</option>
                <option value="USD">USD (US Dollar)</option>
              </select>
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;">Setoran Awal</label>
              <input type="number" id="acc-deposit" required min="0" value="500000" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            </div>
          </div>
          <button type="submit" style="margin-top:6px;padding:10px;background:#0369a1;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Buka Rekening (Kirim INAU ke CS Supervisor)</button>
        </form>
      </div>
    </div>
    ` : `
    <div style="background:#fffbeb;border:1px solid #fde68a;padding:12px 16px;border-radius:8px;margin-bottom:20px;font-size:13px;color:#92400e;">
      Mode View & Verifikasi: Anda masuk pada meja <strong>${escapeHTML(effMeta.label)}</strong>. Pembukaan CIF/rekening baru diinput oleh meja Customer Service (CS).
    </div>
    `}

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
              <th style="padding:10px;">Petugas</th>
              <th style="padding:10px;">Dokumen</th>
            </tr>
          </thead>
          <tbody>
            ${accounts.length === 0 ? `<tr><td colspan="8" style="padding:20px;text-align:center;color:#94a3b8;">Belum ada rekening terdaftar.</td></tr>` : accounts.map((acc) => `
              <tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:10px;font-family:monospace;font-weight:700;">${escapeHTML(acc.account_number)}</td>
                <td style="padding:10px;font-family:monospace;">${escapeHTML(acc.cif_no)}</td>
                <td style="padding:10px;font-weight:600;">${escapeHTML(acc.customer_name)}</td>
                <td style="padding:10px;">${escapeHTML(acc.akad)}</td>
                <td style="padding:10px;font-weight:700;color:#0f766e;">${acc.currency === 'USD' ? formatUSD(acc.balance) : formatIDR(acc.balance)}</td>
                <td style="padding:10px;">${getStatusBadge(acc.status)}</td>
                <td style="padding:10px;">${escapeHTML(acc.nama_petugas || '-')}</td>
                <td style="padding:10px;">
                  <button class="btn-print-stmt" data-acc="${escapeHTML(acc.account_number)}" style="padding:5px 10px;background:#1e293b;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;">Cetak Rekening Koran</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  $('#form-new-cif')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cifNo = generateCIF();
    const fullName = $('#cif-name').value.trim();
    const nik = $('#cif-nik').value.trim();
    const phone = $('#cif-phone').value.trim();
    const address = $('#cif-address').value.trim();

    const { error } = await supabase.from('customers').insert([{
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      cif_no: cifNo,
      full_name: fullName,
      nik,
      phone,
      address,
      status: 'LIVE',
      created_at: new Date().toISOString()
    }]);

    if (error) {
      showToast(`Gagal menyimpan CIF: ${error.message}`, 'error');
      return;
    }

    await writeAuditLog('CREATE_CIF', 'CIF_ACCOUNTS', cifNo, `Registrasi CIF baru a.n ${fullName}`);
    showToast(`CIF ${cifNo} a.n ${fullName} berhasil dibuat!`, 'success');
    renderCurrentView();
  });

  $('#form-new-account')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cifNo = $('#acc-cif').value;
    const customer = state.cache.customers.find((c) => c.cif_no === cifNo);
    if (!customer) {
      showToast('Pilih CIF nasabah terlebih dahulu.', 'warning');
      return;
    }

    const akad = $('#acc-akad').value;
    const currency = $('#acc-currency').value;
    const initialDeposit = Number($('#acc-deposit').value) || 0;
    const accNo = generateAccountNumber(currency, akad);

    const { data: accData, error } = await supabase.from('accounts').insert([{
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      cif_no: cifNo,
      customer_name: customer.full_name,
      account_number: accNo,
      akad,
      currency,
      balance: initialDeposit,
      status: 'INAU',
      created_at: new Date().toISOString()
    }]).select().single();

    if (error) {
      showToast(`Gagal membuka rekening: ${error.message}`, 'error');
      return;
    }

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
      await postJournalEntry({
        refNo: accNo,
        description: `Setoran Awal Pembukaan Rekening ${accNo} (${customer.full_name})`,
        debitAccount: '10101 - Kas Teller INBI',
        creditAccount: `20101 - Simpanan ${akad} (${accNo})`,
        amount: initialDeposit,
        currency
      });
    }

    await writeAuditLog('OPEN_ACCOUNT', 'CIF_ACCOUNTS', accNo, `Pembukaan rekening ${akad} a.n ${customer.full_name} (INAU)`);
    showToast(`Rekening ${accNo} berhasil diajukan (INAU) ➔ Estafet dikirim ke CS Supervisor!`, 'success');
    await checkIncomingJobs(true);
    renderCurrentView();
  });

  $$('.btn-print-stmt', container).forEach((btn) => {
    btn.addEventListener('click', () => {
      const accNo = btn.getAttribute('data-acc');
      const acc = state.cache.accounts.find((a) => a.account_number === accNo);
      if (acc) printAccountStatement(acc);
    });
  });
}

// ============================================================================
// MODUL 4: TELLER & TRANSFER (SETOR, TARIK, OVERBOOKING, BI-FAST, SKN, RTGS, KLIRING)
// ============================================================================
function renderTellerTransfer(container) {
  const { accounts, transactions } = state.cache;
  const effMeta = getEffectiveMeta();
  const canInput = ['MAKER', 'SUPERVISOR_ALL'].includes(effMeta.group);

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Layanan Kas Teller & Transfer Antarbank INBI Syariah</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Setor Tunai, Tarik Tunai, Overbooking Sesama INBI Syariah, BI-FAST, SKNBI, BI-RTGS, dan Kliring.</p>
    </div>

    ${canInput ? `
    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:24px;">
      <form id="form-teller-trx" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
        <div>
          <label style="font-size:12px;font-weight:600;">Jenis Transaksi Teller</label>
          <select id="trx-type" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="SETOR_TUNAI">Setor Tunai (Cash Deposit)</option>
            <option value="TARIK_TUNAI">Tarik Tunai (Cash Withdrawal)</option>
            <option value="OVERBOOKING">Overbooking / Pemindahbukuan Sesama INBI</option>
            <option value="BI_FAST">Transfer BI-FAST (Biaya Rp 2.500)</option>
            <option value="SKN">Transfer SKNBI (Biaya Rp 2.900)</option>
            <option value="RTGS">Transfer BI-RTGS (Min Rp 100 Juta)</option>
            <option value="KLIRING">Kliring Warkat / Cek / Bilyet Giro</option>
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Rekening Sumber / Nasabah</label>
          <select id="trx-source-acc" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="">-- Pilih Rekening --</option>
            ${accounts.map((a) => `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)} (${a.currency === 'USD' ? formatUSD(a.balance) : formatIDR(a.balance)})</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Rekening Tujuan (Jika Transfer/Overbooking)</label>
          <input type="text" id="trx-target-acc" placeholder="No. Rekening Tujuan / Bank Tujuan" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Nominal Transaksi</label>
          <input type="number" id="trx-amount" required min="1000" placeholder="1000000" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div style="grid-column:1/-1;">
          <label style="font-size:12px;font-weight:600;">Berita / Keterangan Transaksi</label>
          <input type="text" id="trx-note" required placeholder="Contoh: Setoran tunai tabungan / Pembayaran invoice" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div style="grid-column:1/-1;">
          <button type="submit" style="padding:10px 20px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Eksekusi Transaksi (Kirim INAU ke Teller Supervisor)</button>
        </div>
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
                <td style="padding:10px;">
                  <button class="btn-print-slip" data-id="${escapeHTML(t.id)}" style="padding:4px 10px;background:#0f766e;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;">Cetak Resi</button>
                </td>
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
    if (!sourceAccount) {
      showToast('Rekening sumber tidak valid.', 'error');
      return;
    }

    if (trxType !== 'SETOR_TUNAI' && amount > Number(sourceAccount.balance)) {
      showToast(`Saldo tidak mencukupi! Saldo tersedia: ${formatIDR(sourceAccount.balance)}`, 'error');
      return;
    }

    if (trxType === 'RTGS' && amount < 100000000) {
      showToast('Transaksi BI-RTGS mensyaratkan nominal minimal Rp 100.000.000.', 'warning');
      return;
    }

    const refNo = generateRefNo('TRX');

    const { data: rpcRes, error: rpcErr } = await supabase.rpc('rpc_create_transaction', {
      p_kelas: state.emp.kelas,
      p_nama_petugas: state.emp.nama_petugas,
      p_ref_no: refNo,
      p_trx_type: trxType,
      p_account_number: accNo,
      p_target_account: targetAcc || null,
      p_amount: amount,
      p_currency: sourceAccount.currency || 'IDR',
      p_note: note
    });

    let insertedId = rpcRes?.id || null;

    if (rpcErr) {
      const { data: trxRow, error: insErr } = await supabase.from('transactions').insert([{
        kelas: state.emp.kelas,
        nama_petugas: state.emp.nama_petugas,
        ref_no: refNo,
        trx_type: trxType,
        account_number: accNo,
        customer_name: sourceAccount.customer_name,
        target_account: targetAcc || null,
        amount,
        currency: sourceAccount.currency || 'IDR',
        note,
        status: 'INAU',
        created_at: new Date().toISOString()
      }]).select().single();

      if (insErr) {
        showToast(`Gagal menyimpan transaksi: ${insErr.message}`, 'error');
        return;
      }
      insertedId = trxRow.id;

      await supabase.from('approvals').insert([{
        kelas: state.emp.kelas,
        nama_petugas: state.emp.nama_petugas,
        maker_name: state.emp.nama_petugas,
        ref_no: refNo,
        module_name: `TELLER - ${trxType}`,
        target_table: 'transactions',
        record_id: insertedId,
        description: `${trxType} Rek ${accNo} (${sourceAccount.customer_name}) - ${note}`,
        amount,
        status: 'INAU',
        created_at: new Date().toISOString()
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
// MODUL 5: INBI QRIS, PPOB, VA PENDIDIKAN & AUTODEBET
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
            <option value="">-- Pilih Rekening --</option>
            ${accounts.map((a) => `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)} (${formatIDR(a.balance)})</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">ID Pelanggan / Nomor VA / NMID INBI QRIS</label>
          <input type="text" id="pay-biller-id" required placeholder="Contoh: 88901242504011" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Nominal Pembayaran (IDR)</label>
          <input type="number" id="pay-amount" required min="1000" placeholder="250000" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div style="grid-column:1/-1;">
          <button type="submit" style="padding:10px 20px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Proses Pembayaran Digital INBI</button>
        </div>
      </form>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f172a;">Riwayat Pembayaran INBI QRIS & E-Channel</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">Waktu</th>
              <th style="padding:10px;">Ref No</th>
              <th style="padding:10px;">Kanal</th>
              <th style="padding:10px;">Rekening</th>
              <th style="padding:10px;">ID Tujuan / VA</th>
              <th style="padding:10px;">Nominal</th>
              <th style="padding:10px;">Status</th>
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
                <td style="padding:10px;">${getStatusBadge(p.status)}</td>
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
    if (amount > Number(acc.balance)) {
      showToast('Saldo rekening tidak mencukupi untuk pembayaran ini.', 'error');
      return;
    }

    const refNo = generateRefNo('PAY');
    const newBalance = Number(acc.balance) - amount;

    await supabase.from('accounts').update({ balance: newBalance }).eq('id', acc.id);
    const { error } = await supabase.from('payments').insert([{
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      ref_no: refNo,
      channel,
      account_number: accNo,
      biller_id: billerId,
      amount,
      status: 'LIVE',
      created_at: new Date().toISOString()
    }]);

    if (error) {
      showToast(`Gagal memproses pembayaran: ${error.message}`, 'error');
      return;
    }

    await postJournalEntry({
      refNo,
      description: `Pembayaran ${channel} (${billerId}) dari Rek ${accNo}`,
      debitAccount: `20101 - Simpanan Nasabah (${accNo})`,
      creditAccount: '20301 - Titipan Settlement INBI QRIS / VA / PPOB',
      amount
    });

    await writeAuditLog('PAYMENT_ECHANNEL', 'PAYMENT_QRIS', refNo, `${channel} Rp ${formatNumber(amount)} ke ${billerId}`);
    showToast(`Pembayaran ${channel} berhasil (${refNo})!`, 'success');
    renderCurrentView();
  });
}

// ============================================================================
// MODUL 6: KARTU ATM INBI, BUKU TABUNGAN, SDB & PENGADUAN NASABAH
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
          <div>
            <label style="font-size:12px;font-weight:600;">Nomor Kartu / Nomor Box SDB</label>
            <input type="text" id="cs-serial" required placeholder="Contoh: 6032-8812-0041-9910 atau SDB-INBI-01" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
          </div>
          <button type="submit" style="margin-top:6px;padding:10px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Proses Layanan CS</button>
        </form>
      </div>

      <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
        <h3 style="margin:0 0 14px;font-size:16px;color:#b45309;">2. Registrasi Tiket Pengaduan Nasabah</h3>
        <form id="form-complaint" style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <label style="font-size:12px;font-weight:600;">Nama Pelapor / Nasabah</label>
            <input type="text" id="comp-name" required placeholder="Nama Nasabah" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">Kategori Keluhan</label>
            <select id="comp-category" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
              <option value="KARTU_ATM_INBI">Kartu ATM INBI Tertelan / Terblokir</option>
              <option value="GAGAL_INBI_QRIS">Transaksi INBI QRIS / BI-FAST Terdebet Gagal</option>
              <option value="INBI_MOBILE">Kendala Aktivasi Aplikasi INBI Mobile Syariah</option>
              <option value="LAINNYA">Keluhan Layanan Lainnya</option>
            </select>
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">Kronologi Pengaduan</label>
            <textarea id="comp-desc" required rows="2" placeholder="Tuliskan detail kronologi nasabah..." style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;"></textarea>
          </div>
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
              <th style="padding:10px;">No. Tiket</th>
              <th style="padding:10px;">Nasabah</th>
              <th style="padding:10px;">Kategori</th>
              <th style="padding:10px;">Keterangan</th>
              <th style="padding:10px;">Status</th>
              <th style="padding:10px;">Aksi</th>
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
                <td style="padding:10px;">
                  ${c.status !== 'RESOLVED' ? `<button class="btn-resolve-comp" data-id="${escapeHTML(c.id)}" style="padding:4px 10px;background:#16a34a;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;">Selesaikan (SLA)</button>` : '<span style="color:#16a34a;font-size:12px;font-weight:600;">Selesai</span>'}
                </td>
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

    const feeMap = {
      KARTU_ATM_INBI_SILVER: 15000,
      KARTU_ATM_INBI_GOLD: 25000,
      GANTI_BUKU_TABUNGAN: 0,
      SEWA_SDB_INBI_SMALL: 400000,
      SEWA_SDB_INBI_LARGE: 750000
    };
    const fee = feeMap[svcType] || 0;
    const refNo = generateRefNo('SVC');

    if (fee > 0) {
      const acc = state.cache.accounts.find((a) => a.account_number === accNo);
      if (acc && Number(acc.balance) >= fee) {
        await supabase.from('accounts').update({ balance: Number(acc.balance) - fee }).eq('id', acc.id);
        await postJournalEntry({
          refNo,
          description: `Biaya Administrasi ${svcType} (${serial}) Rek ${accNo}`,
          debitAccount: `20101 - Simpanan Nasabah (${accNo})`,
          creditAccount: '40201 - Pendapatan Jasa Layanan & Ujrah INBI',
          amount: fee
        });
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
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      ticket_no: ticketNo,
      customer_name: customerName,
      category,
      description,
      status: 'OPEN',
      created_at: new Date().toISOString()
    }]);

    if (error) {
      showToast(`Gagal membuat tiket: ${error.message}`, 'error');
      return;
    }

    await writeAuditLog('CREATE_COMPLAINT', 'CARD_SDB', ticketNo, `Tiket pengaduan ${category} a.n ${customerName}`);
    showToast(`Tiket Pengaduan ${ticketNo} berhasil diregistrasi.`, 'success');
    renderCurrentView();
  });

  $$('.btn-resolve-comp', container).forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      await supabase.from('complaints').update({ status: 'RESOLVED' }).eq('id', id);
      showToast('Tiket pengaduan telah diselesaikan.', 'success');
      renderCurrentView();
    });
  });
}

// ============================================================================
// MODUL 7: PEMBIAYAAN PT BANK PBS INBI SYARIAH (GRIYA, MITRAGUNA, KUR, RAHN)
// ============================================================================
function renderFinancing(container) {
  const { accounts, financing } = state.cache;
  const effKey = getEffectiveRoleKey();
  const canCreate = ['ao', 'bmgr', 'bm', 'bosm', 'dosen'].includes(effKey);

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Pembiayaan PT BANK PBS INBI SYARIAH & Pencairan Akad</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Produk pembiayaan INBI Syariah (Margin/Ekspektasi Imbal Hasil 8% p.a.), cetak SP3/Akad, dan pembayaran angsuran.</p>
    </div>

    ${canCreate ? `
    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:24px;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f766e;">Pengajuan Fasilitas Pembiayaan Baru (Meja AO)</h3>
      <form id="form-new-financing" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
        <div>
          <label style="font-size:12px;font-weight:600;">Rekening Pencairan Nasabah</label>
          <select id="fin-acc" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="">-- Pilih Rekening Nasabah --</option>
            ${accounts.map((a) => `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)}</option>`).join('')}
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
        <div>
          <label style="font-size:12px;font-weight:600;">Plafon Pokok Pembiayaan (IDR)</label>
          <input type="number" id="fin-principal" required min="1000000" value="50000000" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Jangka Waktu / Tenor (Bulan)</label>
          <input type="number" id="fin-tenor" required min="1" max="120" value="12" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div style="grid-column:1/-1;">
          <label style="font-size:12px;font-weight:600;">Tujuan Penggunaan / Objek Akad & Agunan</label>
          <input type="text" id="fin-purpose" required placeholder="Contoh: Pembelian Rumah Tinggal / Modal Usaha Toko Sembako" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div style="grid-column:1/-1;">
          <button type="submit" style="padding:10px 20px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Ajukan Pembiayaan (Kirim INAU ke Komite Pembiayaan)</button>
        </div>
      </form>
    </div>
    ` : ''}

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f172a;">Portofolio Pembiayaan INBI Syariah (${escapeHTML(getActiveKelasLabel())})</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">No. Akad</th>
              <th style="padding:10px;">Nasabah</th>
              <th style="padding:10px;">Produk & Akad</th>
              <th style="padding:10px;">Pokok</th>
              <th style="padding:10px;">Total Kewajiban</th>
              <th style="padding:10px;">Angsuran/Bln</th>
              <th style="padding:10px;">Status</th>
              <th style="padding:10px;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${financing.length === 0 ? `<tr><td colspan="8" style="padding:20px;text-align:center;color:#94a3b8;">Belum ada fasilitas pembiayaan.</td></tr>` : financing.map((f) => `
              <tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:10px;font-family:monospace;font-weight:700;">${escapeHTML(f.contract_no)}</td>
                <td style="padding:10px;">${escapeHTML(f.customer_name)}</td>
                <td style="padding:10px;">${escapeHTML(f.akad)} (${escapeHTML(f.tenor_months)} bln)</td>
                <td style="padding:10px;">${formatIDR(f.principal_amount)}</td>
                <td style="padding:10px;font-weight:600;">${formatIDR(f.total_repayment)}</td>
                <td style="padding:10px;color:#0f766e;font-weight:600;">${formatIDR(f.monthly_installment)}</td>
                <td style="padding:10px;">${getStatusBadge(f.status)}</td>
                <td style="padding:10px;white-space:nowrap;">
                  <button class="btn-print-sp3" data-id="${escapeHTML(f.id)}" style="padding:4px 8px;background:#1e293b;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;margin-right:4px;">Cetak SP3/Akad</button>
                  ${['LIVE', 'COMPLETED'].includes((f.status || '').toUpperCase()) ? `
                    <button class="btn-pay-inst" data-id="${escapeHTML(f.id)}" style="padding:4px 8px;background:#0d9488;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;">Bayar Angsuran</button>
                  ` : ''}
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

    const akad = $('#fin-akad').value;
    const principal = Number($('#fin-principal').value) || 0;
    const tenor = Number($('#fin-tenor').value) || 12;
    const purpose = $('#fin-purpose').value.trim();

    const marginAmount = Math.round(principal * 0.08 * (tenor / 12));
    const totalRepayment = principal + marginAmount;
    const monthlyInstallment = Math.round(totalRepayment / tenor);
    const contractNo = generateRefNo('FIN');

    const { data: finRow, error } = await supabase.from('financing').insert([{
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      contract_no: contractNo,
      account_number: accNo,
      customer_name: acc.customer_name,
      akad,
      principal_amount: principal,
      margin_amount: marginAmount,
      total_repayment: totalRepayment,
      monthly_installment: monthlyInstallment,
      tenor_months: tenor,
      remaining_balance: totalRepayment,
      purpose,
      status: 'INAU',
      created_at: new Date().toISOString()
    }]).select().single();

    if (error) {
      showToast(`Gagal mengajukan pembiayaan: ${error.message}`, 'error');
      return;
    }

    await supabase.from('approvals').insert([{
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      maker_name: state.emp.nama_petugas,
      ref_no: contractNo,
      module_name: `PEMBIAYAAN - ${akad.toUpperCase()}`,
      target_table: 'financing',
      record_id: finRow?.id || contractNo,
      description: `Pengajuan ${akad} a.n ${acc.customer_name} (${tenor} bln) - ${purpose}`,
      amount: principal,
      status: 'INAU',
      created_at: new Date().toISOString()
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

      if (rem <= 0) {
        showToast('Pembiayaan ini sudah lunas!', 'info');
        return;
      }

      const payAmt = Math.min(instAmt, rem);
      const newRem = Math.max(0, rem - payAmt);
      const refNo = generateRefNo('ANG');

      await supabase.from('financing').update({
        remaining_balance: newRem,
        status: newRem === 0 ? 'COMPLETED' : fin.status
      }).eq('id', fin.id);

      const acc = state.cache.accounts.find((a) => a.account_number === fin.account_number);
      if (acc && Number(acc.balance) >= payAmt) {
        await supabase.from('accounts').update({ balance: Number(acc.balance) - payAmt }).eq('id', acc.id);
      }

      await postJournalEntry({
        refNo,
        description: `Pembayaran Angsuran ${fin.akad} (${fin.contract_no}) a.n ${fin.customer_name}`,
        debitAccount: `10101 / 20101 - Kas / Rekening Nasabah (${fin.account_number})`,
        creditAccount: `10401 - Piutang/Pembiayaan ${fin.akad}`,
        amount: payAmt
      });

      await writeAuditLog('PAY_INSTALLMENT', 'FINANCING', refNo, `Angsuran ${fin.contract_no} Rp ${formatNumber(payAmt)}`);
      showToast(`Angsuran ${formatIDR(payAmt)} berhasil dibayarkan. Sisa kewajiban: ${formatIDR(newRem)}`, 'success');
      renderCurrentView();
    });
  });
}

// ============================================================================
// MODUL 8: WEALTH MANAGEMENT, ZAKAT & WAKAF INBI (CWLD), SUKUK & TREASURY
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
            <option value="">-- Pilih Rekening --</option>
            ${accounts.map((a) => `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)} (${formatIDR(a.balance)})</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Nominal Penempatan / Zakat / Wakaf (IDR)</label>
          <input type="number" id="wz-amount" required min="10000" value="1000000" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Ikrar Wakaf / Peruntukan Zakat / Seri Sukuk</label>
          <input type="text" id="wz-note" required placeholder="Contoh: Wakaf Produktif Kampus INBI / Zakat Fitrah & Maal" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div style="grid-column:1/-1;">
          <button type="submit" style="padding:10px 20px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Eksekusi Transaksi Wealth / Zakat / Wakaf INBI</button>
        </div>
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
    if (amount > Number(acc.balance)) {
      showToast('Saldo rekening tidak mencukupi.', 'error');
      return;
    }

    const refNo = generateRefNo('WLT');
    await supabase.from('accounts').update({ balance: Number(acc.balance) - amount }).eq('id', acc.id);

    await supabase.from('transactions').insert([{
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      ref_no: refNo,
      trx_type: product,
      account_number: accNo,
      customer_name: acc.customer_name,
      target_account: note,
      amount,
      currency: 'IDR',
      note,
      status: 'LIVE',
      created_at: new Date().toISOString()
    }]);

    await postJournalEntry({
      refNo,
      description: `Transaksi ${product} (${note}) dari Rek ${accNo}`,
      debitAccount: `20101 - Simpanan Nasabah (${accNo})`,
      creditAccount: product.includes('ZAKAT') || product.includes('INFAQ') || product.includes('WAKAF')
        ? '20401 - Dana Kebajikan, Zakat & Wakaf INBI Syariah'
        : '20501 - Titipan Investasi Sukuk & Reksa Dana INBI',
      amount
    });

    await writeAuditLog('WEALTH_ZISWAF', 'WEALTH_ZISWAF', refNo, `${product} Rp ${formatNumber(amount)} (${note})`);
    showToast(`Transaksi ${product} berhasil diproses (${refNo})!`, 'success');
    renderCurrentView();
  });
}

// ============================================================================
// MODUL 9: LAPORAN AKUNTANSI & JURNAL UMUM (NERACA SEIMBANG / SELISIH)
// ============================================================================
function renderAccountingReports(container) {
  const { journals } = state.cache;

  const totalDebit = journals.reduce((sum, j) => sum + (Number(j.debit) || 0), 0);
  const totalCredit = journals.reduce((sum, j) => sum + (Number(j.credit) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 1;

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px;">
      <div>
        <h2 style="margin:0;color:#0f172a;font-size:20px;">Laporan Jurnal Umum & Neraca Saldo INBI Syariah</h2>
        <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Pencatatan akuntansi berpasangan (Double-Entry) otomatis seluruh transaksi angkatan/kelas.</p>
      </div>
      <button id="btn-print-accounting" style="padding:9px 16px;background:#1e293b;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Cetak Laporan Jurnal (PDF A4)</button>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-bottom:24px;">
      <div style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid #0284c7;">
        <div style="font-size:12px;color:#64748b;font-weight:600;">TOTAL DEBIT</div>
        <div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:6px;">${formatIDR(totalDebit)}</div>
      </div>
      <div style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid #0d9488;">
        <div style="font-size:12px;color:#64748b;font-weight:600;">TOTAL KREDIT</div>
        <div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:6px;">${formatIDR(totalCredit)}</div>
      </div>
      <div style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid ${isBalanced ? '#16a34a' : '#dc2626'};">
        <div style="font-size:12px;color:#64748b;font-weight:600;">STATUS NERACA</div>
        <div style="font-size:20px;font-weight:700;color:${isBalanced ? '#16a34a' : '#dc2626'};margin-top:6px;">${isBalanced ? 'SEIMBANG (BALANCE)' : `SELISIH ${formatIDR(Math.abs(totalDebit - totalCredit))}`}</div>
      </div>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">Waktu</th>
              <th style="padding:10px;">Ref No</th>
              <th style="padding:10px;">Akun Perkiraan (COA)</th>
              <th style="padding:10px;">Keterangan</th>
              <th style="padding:10px;text-align:right;">Debit</th>
              <th style="padding:10px;text-align:right;">Kredit</th>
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

  $('#btn-print-accounting')?.addEventListener('click', () => {
    printAccountingReport(journals, totalDebit, totalCredit, isBalanced);
  });
}

// ============================================================================
// MODUL 10: REVERSAL TRANSAKSI & AUDIT TRAIL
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
              <th style="padding:10px;">Ref No</th>
              <th style="padding:10px;">Jenis</th>
              <th style="padding:10px;">Rekening</th>
              <th style="padding:10px;">Nominal</th>
              <th style="padding:10px;">Status</th>
              <th style="padding:10px;">Tindakan</th>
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
                <td style="padding:10px;">
                  <button class="btn-reverse-trx" data-id="${escapeHTML(t.id)}" style="padding:4px 10px;background:#dc2626;color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:12px;font-weight:600;">Reverse Transaksi</button>
                </td>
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
              <th style="padding:8px;">Waktu</th>
              <th style="padding:8px;">Petugas (Angkatan)</th>
              <th style="padding:8px;">Jabatan</th>
              <th style="padding:8px;">Aksi</th>
              <th style="padding:8px;">Modul</th>
              <th style="padding:8px;">Detail</th>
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
      const trxId = btn.getAttribute('data-id');
      const trx = state.cache.transactions.find((t) => String(t.id) === String(trxId));
      if (!trx) return;

      const { error: rpcErr } = await supabase.rpc('rpc_reverse_transaction', {
        p_transaction_id: trx.id,
        p_petugas: state.emp.nama_petugas
      });

      if (rpcErr) {
        await supabase.from('transactions').update({ status: 'REVERSED' }).eq('id', trx.id);
        const acc = state.cache.accounts.find((a) => a.account_number === trx.account_number);
        const amt = Number(trx.amount) || 0;
        if (acc) {
          const restoredBal = trx.trx_type === 'SETOR_TUNAI'
            ? Math.max(0, Number(acc.balance) - amt)
            : Number(acc.balance) + amt;
          await supabase.from('accounts').update({ balance: restoredBal }).eq('id', acc.id);
        }
        await postJournalEntry({
          refNo: `REV-${trx.ref_no}`,
          description: `Jurnal Balik Reversal Transaksi ${trx.ref_no}`,
          debitAccount: '20101 - Rekening Nasabah / Perantara',
          creditAccount: '10101 - Kas / Rekening Koreksi Reversal',
          amount: amt
        });
      }

      await writeAuditLog('REVERSE_TRX', 'AUDIT_TRAIL', trx.ref_no, `Reversal transaksi ${trx.ref_no} oleh ${state.emp.nama_petugas}`);
      showToast(`Transaksi ${trx.ref_no} berhasil di-REVERSAL.`, 'warning');
      renderCurrentView();
    });
  });
}

// ============================================================================
// MODEL DOKUMEN CETAK / RESI VALIDASI PT BANK PBS INBI SYARIAH (printDoc)
// ============================================================================
function printDoc({ docTitle, docNumber, bodyHTML }) {
  const printArea = $('#print-area');
  if (!printArea) {
    showToast('Elemen #print-area tidak ditemukan di halaman.', 'error');
    return;
  }

  const emp = state.emp || { kelas: '-', nama_petugas: '-', role: '-' };
  const effMeta = getEffectiveMeta();
  const printedAt = formatDateTimeWIB(new Date().toISOString());

  printArea.innerHTML = `
    <div style="font-family:'Courier New',Courier,monospace;color:#0f172a;padding:20px 24px;max-width:740px;margin:0 auto;background:#fff;border:1.5px solid #0f766e;">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f766e;padding-bottom:12px;margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <img src="logo-inbi.png" alt="Logo INBI" style="width:58px;height:58px;object-fit:contain;" onerror="this.style.display='none'">
          <div>
            <div style="font-family:Arial,sans-serif;font-size:17px;font-weight:800;color:#00a39d;letter-spacing:0.3px;">PT BANK PBS INBI SYARIAH</div>
            <div style="font-family:Arial,sans-serif;font-size:11px;font-weight:700;color:#f59e0b;">LABORATORIUM CORE BANKING SYARIAH • CABANG UTAMA INBI-001</div>
            <div style="font-family:Arial,sans-serif;font-size:10px;color:#475569;">Program Studi S1 Perbankan Syariah — Institut Binamadani Indonesia</div>
          </div>
        </div>
        <div style="text-align:right;font-family:Arial,sans-serif;">
          <span style="display:inline-block;background:#00a39d;color:#fff;font-size:10px;font-weight:700;padding:3px 8px;border-radius:4px;">BUKTI VALIDASI SISTEM</span>
          <div style="font-family:'Courier New',monospace;font-size:11px;font-weight:700;margin-top:4px;">${escapeHTML(docNumber)}</div>
        </div>
      </div>

      <div style="text-align:center;font-family:Arial,sans-serif;font-size:13px;font-weight:800;letter-spacing:0.5px;padding:6px;background:#f0fdfa;border-top:1px dashed #0f766e;border-bottom:1px dashed #0f766e;margin-bottom:12px;">
        ${escapeHTML(docTitle)}
      </div>

      <div style="font-size:11px;line-height:1.55;margin-bottom:14px;padding:8px 10px;background:#f8fafc;border:1px dashed #94a3b8;">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
          <span><strong>TGL/JAM VALIDASI:</strong> ${escapeHTML(printedAt)}</span>
          <span><strong>ANGKATAN/KELAS:</strong> ${escapeHTML(emp.kelas)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
          <span><strong>PETUGAS INPUT:</strong> ${escapeHTML(emp.nama_petugas.toUpperCase())}</span>
          <span><strong>JABATAN:</strong> ${escapeHTML(effMeta.label)}</span>
        </div>
      </div>

      <div style="font-size:12px;line-height:1.6;margin-bottom:18px;">
        ${bodyHTML}
      </div>

      <div style="border-top:1px dashed #0f766e;padding-top:10px;font-family:Arial,sans-serif;font-size:10.5px;color:#475569;text-align:center;margin-bottom:18px;">
        Resi ini dicetak secara elektronik dari sistem Core Banking PT BANK PBS INBI SYARIAH dan merupakan bukti sah pelaksanaan praktikum.
      </div>

      <div style="display:flex;justify-content:space-between;font-family:Arial,sans-serif;font-size:11.5px;padding:0 16px;">
        <div style="text-align:center;width:200px;">
          <div>Nasabah / Pemeriksa,</div>
          <div style="height:54px;"></div>
          <div style="border-top:1px solid #0f172a;padding-top:4px;font-weight:700;">( .................................... )</div>
        </div>
        <div style="text-align:center;width:200px;">
          <div>Petugas Bank (${escapeHTML(getEffectiveRoleKey().toUpperCase())}),</div>
          <div style="height:54px;"></div>
          <div style="border-top:1px solid #0f172a;padding-top:4px;font-weight:700;">${escapeHTML(emp.nama_petugas)}</div>
        </div>
      </div>
    </div>
  `;

  window.print();
}

function printTransactionSlip(trx) {
  const nominalText = trx.currency === 'USD' ? formatUSD(trx.amount) : formatIDR(trx.amount);
  const bodyHTML = `
    <table style="width:100%;border-collapse:collapse;font-size:12px;">
      <tr>
        <td style="padding:4px 0;width:36%;">NO. REFERENSI</td>
        <td style="padding:4px 0;font-weight:700;">: ${escapeHTML(trx.ref_no)}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;">WAKTU TRANSAKSI</td>
        <td style="padding:4px 0;">: ${formatDateTimeWIB(trx.created_at)}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;">JENIS TRANSAKSI</td>
        <td style="padding:4px 0;font-weight:700;">: ${escapeHTML(trx.trx_type)}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;">REKENING NASABAH</td>
        <td style="padding:4px 0;">: ${escapeHTML(trx.account_number)} ${trx.customer_name ? `a.n ${escapeHTML(trx.customer_name.toUpperCase())}` : ''}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;">REKENING / TUJUAN</td>
        <td style="padding:4px 0;">: ${escapeHTML(trx.target_account || '-')}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;">KETERANGAN / BERITA</td>
        <td style="padding:4px 0;">: ${escapeHTML(trx.note || '-')}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;">STATUS OTORISASI</td>
        <td style="padding:4px 0;font-weight:700;">: ${escapeHTML(trx.status)}</td>
      </tr>
      <tr>
        <td colspan="2" style="padding:10px 0 4px;border-top:1px dashed #94a3b8;"></td>
      </tr>
      <tr style="background:#f0fdfa;">
        <td style="padding:8px 6px;font-family:Arial,sans-serif;font-weight:800;font-size:13px;">TOTAL NOMINAL</td>
        <td style="padding:8px 6px;font-family:Arial,sans-serif;font-weight:800;font-size:15px;color:#0f766e;">: ${nominalText}</td>
      </tr>
    </table>
  `;
  printDoc({
    docTitle: 'RESI BUKTI TRANSAKSI PT BANK PBS INBI SYARIAH',
    docNumber: trx.ref_no,
    bodyHTML
  });
}

function printAccountStatement(acc) {
  const relatedTrx = state.cache.transactions.filter(
    (t) => t.account_number === acc.account_number || t.target_account === acc.account_number
  );

  const bodyHTML = `
    <table style="width:100%;border-collapse:collapse;border:1px solid #94a3b8;margin-bottom:14px;font-family:Arial,sans-serif;">
      <tr>
        <td style="padding:6px 10px;border:1px solid #94a3b8;font-weight:700;width:25%;">Nomor Rekening</td>
        <td style="padding:6px 10px;border:1px solid #94a3b8;font-family:'Courier New',monospace;font-weight:700;">${escapeHTML(acc.account_number)}</td>
        <td style="padding:6px 10px;border:1px solid #94a3b8;font-weight:700;width:25%;">Nomor CIF</td>
        <td style="padding:6px 10px;border:1px solid #94a3b8;font-family:'Courier New',monospace;">${escapeHTML(acc.cif_no)}</td>
      </tr>
      <tr>
        <td style="padding:6px 10px;border:1px solid #94a3b8;font-weight:700;">Nama Pemilik</td>
        <td style="padding:6px 10px;border:1px solid #94a3b8;">${escapeHTML(acc.customer_name)}</td>
        <td style="padding:6px 10px;border:1px solid #94a3b8;font-weight:700;">Produk / Akad</td>
        <td style="padding:6px 10px;border:1px solid #94a3b8;">${escapeHTML(acc.akad)} (${escapeHTML(acc.currency || 'IDR')})</td>
      </tr>
      <tr>
        <td style="padding:6px 10px;border:1px solid #94a3b8;font-weight:700;">Saldo Akhir</td>
        <td colspan="3" style="padding:6px 10px;border:1px solid #94a3b8;font-weight:700;font-size:14px;color:#0f766e;">${acc.currency === 'USD' ? formatUSD(acc.balance) : formatIDR(acc.balance)}</td>
      </tr>
    </table>

    <div style="font-family:Arial,sans-serif;font-weight:700;margin-bottom:6px;">Rincian Mutasi Transaksi Rekening:</div>
    <table style="width:100%;border-collapse:collapse;border:1px solid #94a3b8;font-size:11px;font-family:Arial,sans-serif;">
      <thead>
        <tr style="background:#f0fdfa;">
          <th style="padding:6px;border:1px solid #94a3b8;text-align:left;">Tanggal</th>
          <th style="padding:6px;border:1px solid #94a3b8;text-align:left;">No. Ref</th>
          <th style="padding:6px;border:1px solid #94a3b8;text-align:left;">Keterangan</th>
          <th style="padding:6px;border:1px solid #94a3b8;text-align:right;">Mutasi</th>
          <th style="padding:6px;border:1px solid #94a3b8;text-align:center;">Status</th>
        </tr>
      </thead>
      <tbody>
        ${relatedTrx.length === 0 ? `<tr><td colspan="5" style="padding:10px;border:1px solid #94a3b8;text-align:center;">Tidak ada mutasi transaksi tercatat.</td></tr>` : relatedTrx.map((t) => {
          const isCredit = t.trx_type === 'SETOR_TUNAI' || t.target_account === acc.account_number;
          return `
            <tr>
              <td style="padding:6px;border:1px solid #94a3b8;">${formatDateTimeWIB(t.created_at)}</td>
              <td style="padding:6px;border:1px solid #94a3b8;font-family:'Courier New',monospace;">${escapeHTML(t.ref_no)}</td>
              <td style="padding:6px;border:1px solid #94a3b8;">${escapeHTML(t.trx_type)} - ${escapeHTML(t.note || '')}</td>
              <td style="padding:6px;border:1px solid #94a3b8;text-align:right;font-weight:700;">${isCredit ? '+' : '-'} ${acc.currency === 'USD' ? formatUSD(t.amount) : formatIDR(t.amount)}</td>
              <td style="padding:6px;border:1px solid #94a3b8;text-align:center;">${escapeHTML(t.status)}</td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;

  printDoc({
    docTitle: 'REKENING KORAN NASABAH PT BANK PBS INBI SYARIAH',
    docNumber: acc.account_number,
    bodyHTML
  });
}

function printFinancingContract(fin) {
  const bodyHTML = `
    <p style="font-family:Arial,sans-serif;">Berdasarkan hasil analisis kelayakan pembiayaan syariah pada <strong>PT BANK PBS INBI SYARIAH</strong>, dengan ini menerbitkan Surat Persetujuan Prinsip Pembiayaan (SP3) / Ikhtisar Akad dengan rincian sebagai berikut:</p>
    <table style="width:100%;border-collapse:collapse;border:1px solid #94a3b8;margin:12px 0;font-family:Arial,sans-serif;">
      <tr><td style="padding:7px;border:1px solid #94a3b8;width:38%;font-weight:700;">Nomor Akad / Kontrak</td><td style="padding:7px;border:1px solid #94a3b8;font
