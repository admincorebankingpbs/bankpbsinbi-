// ============================================================================
// PT BANK PBS INBI SYARIAH (bankpbsinbi) - CORE BANKING SYARIAH SIMULATION
// Sinkron 100% dengan index.html & Supabase JS v2
// ============================================================================

const SUPABASE_URL = 'https://dyauujhoxgkjyqlknezn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_QBwV8Oc-e13nElI4MpcJ_Q_L9doXUiC';
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- KONFIGURASI LENGKAP 16 ROLE SESUAI DROPDOWN INDEX.HTML ---
const ALL_VIEWS = [
  'dashboard',
  'approvals',
  'cif-accounts',
  'teller-transfer',
  'payment-qris',
  'card-sdb',
  'financing',
  'wealth-ziswaf',
  'gemini-ai',
  'accounting-reports',
  'audit-trail'
];

const ROLE_CONFIG = {
  teller: {
    label: 'Teller Frontliner (Maker)',
    unit: 'Frontliner & Layanan Kas',
    group: 'MAKER',
    views: ['dashboard', 'teller-transfer', 'payment-qris', 'wealth-ziswaf', 'gemini-ai']
  },
  tellerspv: {
    label: 'Teller Supervisor (Checker)',
    unit: 'Supervisi Kas & Transfer',
    group: 'CHECKER',
    views: ['dashboard', 'approvals', 'teller-transfer', 'payment-qris', 'audit-trail', 'gemini-ai']
  },
  cs: {
    label: 'Customer Service (Maker)',
    unit: 'Frontliner & Layanan Nasabah',
    group: 'MAKER',
    views: ['dashboard', 'cif-accounts', 'card-sdb', 'wealth-ziswaf', 'gemini-ai']
  },
  csspv: {
    label: 'Customer Service Supervisor (Checker)',
    unit: 'Supervisi Layanan Nasabah',
    group: 'CHECKER',
    views: ['dashboard', 'approvals', 'cif-accounts', 'card-sdb', 'audit-trail', 'gemini-ai']
  },
  funding: {
    label: 'Funding & Wealth Officer (Maker)',
    unit: 'Penghimpunan Dana & ZISWAF',
    group: 'MAKER',
    views: ['dashboard', 'cif-accounts', 'wealth-ziswaf', 'gemini-ai']
  },
  bosm: {
    label: 'Branch Operation & Service Manager',
    unit: 'Operasional & Kepatuhan Cabang',
    group: 'CHECKER',
    views: ALL_VIEWS
  },
  backoffice: {
    label: 'Back Office Operations',
    unit: 'Operasional & Kliring',
    group: 'BACKOFFICE',
    views: ['dashboard', 'approvals', 'teller-transfer', 'financing', 'accounting-reports', 'audit-trail', 'gemini-ai']
  },
  boh: {
    label: 'Back Office Head (BOH)',
    unit: 'Kepala Operasional Back Office',
    group: 'BACKOFFICE',
    views: ALL_VIEWS
  },
  ico: {
    label: 'Internal Control Officer (ICO)',
    unit: 'Kepatuhan & Audit Internal',
    group: 'CHECKER',
    views: ['dashboard', 'approvals', 'accounting-reports', 'audit-trail', 'gemini-ai']
  },
  ao: {
    label: 'Account Officer (Maker)',
    unit: 'Pembiayaan & Bisnis',
    group: 'MAKER',
    views: ['dashboard', 'cif-accounts', 'financing', 'gemini-ai']
  },
  analyst: {
    label: 'Financing Analyst',
    unit: 'Analisis Kelayakan Pembiayaan',
    group: 'CHECKER',
    views: ['dashboard', 'approvals', 'cif-accounts', 'financing', 'gemini-ai']
  },
  financing: {
    label: 'Financing Support & Legal',
    unit: 'Administrasi Akad & Legal',
    group: 'BACKOFFICE',
    views: ['dashboard', 'approvals', 'financing', 'accounting-reports', 'gemini-ai']
  },
  collection: {
    label: 'Collection & Remedial',
    unit: 'Penagihan & Restrukturisasi',
    group: 'MAKER',
    views: ['dashboard', 'financing', 'gemini-ai']
  },
  bmgr: {
    label: 'Business Manager (BMGR)',
    unit: 'Manajemen Bisnis & Pembiayaan',
    group: 'CHECKER',
    views: ALL_VIEWS
  },
  bm: {
    label: 'Branch Manager (BM)',
    unit: 'Pimpinan Cabang INBI-001',
    group: 'CHECKER',
    views: ALL_VIEWS
  },
  dosen: {
    label: 'Dosen / Supervisor Lab',
    unit: 'Evaluasi Praktikum Perbankan Syariah',
    group: 'CHECKER',
    views: ALL_VIEWS
  }
};

// --- STATE APLIKASI ---
const STORAGE_KEY = 'bankpbsinbi_session_v3';
const GEMINI_KEY_STORAGE = 'bankpbsinbi_gemini_api_key';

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

function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateRefNo(prefix = 'TRX') {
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
  try {
    await supabase.from('audit_log').insert([{
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      username: state.emp.username,
      role: state.emp.role,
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
    showLoginError('Kode Kelas harus 4 digit awal NIM (contoh: 2425 atau 2526) atau ketik ALL untuk Dosen.');
    return;
  }

  const submitBtn = $('#btn-login') || $('#login-form button[type="submit"]');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Memverifikasi Akses...';
  }

  try {
    let profile = null;

    // 1. Coba panggil RPC rpc_get_employee_profile
    const { data: rpcData, error: rpcError } = await supabase.rpc('rpc_get_employee_profile', {
      p_username: username,
      p_password: password
    });

    if (!rpcError && rpcData) {
      profile = Array.isArray(rpcData) ? rpcData[0] : rpcData;
    } else {
      // 2. Fallback query langsung ke tabel employees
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
        // 3. Fallback sandi praktikum bersama jika role baru belum ada di tabel employees
        profile = { username, role: username };
      } else {
        throw new Error('Kata sandi salah atau role tidak ditemukan. Gunakan sandi: inbi1234');
      }
    }

    const roleKey = (profile?.role || username).toLowerCase();
    const roleMeta = ROLE_CONFIG[roleKey] || {
      label: profile?.role_name || roleKey.toUpperCase(),
      unit: profile?.unit || 'Cabang INBI-001',
      group: 'MAKER',
      views: ALL_VIEWS
    };

    const sessionEmp = {
      id: profile?.id || username,
      username,
      role: roleKey,
      role_label: roleMeta.label,
      unit: profile?.unit || roleMeta.unit,
      group: roleMeta.group,
      allowed_views: roleMeta.views,
      kelas: kelasRaw,
      nama_petugas: petugas,
      login_at: new Date().toISOString()
    };

    state.emp = sessionEmp;
    saveSession(sessionEmp);

    await writeAuditLog('LOGIN', 'AUTH', username, `Login berhasil sebagai ${roleMeta.label} (${kelasRaw})`);
    enterAppShell();
    showToast(`Selamat bertugas, ${petugas} (${roleMeta.label}) - ${getActiveKelasLabel()}`, 'success');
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

// --- INISIALISASI SHELL & NAVIGASI ---
function enterAppShell() {
  const loginScreen = $('#login-screen');
  const appShell = $('#app-shell');

  // Penting: Hapus class .hidden dari style.css agar app-shell tampil!
  if (loginScreen) {
    loginScreen.classList.add('hidden');
    loginScreen.style.display = 'none';
  }
  if (appShell) {
    appShell.classList.remove('hidden');
    appShell.style.display = '';
  }

  const emp = state.emp;
  if (!emp) return;

  if ($('#sb-user-name')) {
    $('#sb-user-name').textContent = `${emp.nama_petugas} (${emp.kelas})`;
  }
  if ($('#sb-user-role')) {
    $('#sb-user-role').textContent = emp.role_label;
  }
  if ($('#sb-user-unit')) {
    $('#sb-user-unit').textContent = `${emp.unit} • ${getActiveKelasLabel()}`;
  }

  $$('[data-view]').forEach((navEl) => {
    const viewName = navEl.getAttribute('data-view');
    if (emp.kelas === 'ALL' || emp.role === 'dosen' || emp.allowed_views.includes(viewName)) {
      navEl.style.display = '';
    } else {
      navEl.style.display = 'none';
    }
  });

  setupRealtimeApprovals();
  checkIncomingJobs(true);
  navigateTo(state.activeView || 'dashboard');
}

function navigateTo(viewName) {
  if (!state.emp) return;
  if (state.emp.kelas !== 'ALL' && state.emp.role !== 'dosen' && !state.emp.allowed_views.includes(viewName)) {
    showToast('Jabatan Anda tidak memiliki akses ke modul ini.', 'warning');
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

// --- REALTIME APPROVAL NOTIFICATIONS & POLLING ---
function setupRealtimeApprovals() {
  if (state.realtimeChannel) {
    supabase.removeChannel(state.realtimeChannel);
  }

  state.realtimeChannel = supabase
    .channel('bankpbsinbi-realtime-jobs')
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
  state.pollingTimer = setInterval(() => checkIncomingJobs(false), 15000);
}

async function checkIncomingJobs(isInitial = false) {
  if (!state.emp) return;
  try {
    let query = supabase.from('approvals').select('*').order('created_at', { ascending: false });
    query = applyKelasFilter(query);

    const { data, error } = await query;
    if (error) return;

    const rows = data || [];
    state.cache.approvals = rows;

    let actionable = [];
    if (state.emp.group === 'CHECKER' || state.emp.kelas === 'ALL') {
      actionable = rows.filter((r) => ['INAU', 'IHLD'].includes((r.status || '').toUpperCase()));
    } else if (state.emp.group === 'BACKOFFICE') {
      actionable = rows.filter((r) => (r.status || '').toUpperCase() === 'LIVE');
    } else {
      actionable = rows.filter((r) => ['INAU', 'IHLD'].includes((r.status || '').toUpperCase()));
    }

    const badge = $('#badge-approvals');
    if (badge) {
      badge.textContent = actionable.length;
      badge.style.display = actionable.length > 0 ? 'inline-block' : 'none';
    }

    if (!isInitial && actionable.length > state.lastPendingCount && state.emp.group !== 'MAKER') {
      showToast(`Notifikasi Antrean Baru: ${actionable.length} tugas menunggu tindakan Anda.`, 'warning');
    }
    state.lastPendingCount = actionable.length;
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
}

// --- ROUTER RENDER VIEW UTAMA ---
async function renderCurrentView() {
  const container = $('#view-container');
  if (!container) return;

  container.innerHTML = `
    <div style="padding:40px;text-align:center;color:#64748b;">
      <div style="font-weight:600;font-size:15px;">Memuat data Core Banking (${escapeHTML(getActiveKelasLabel())})...</div>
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
    case 'gemini-ai':
      renderGeminiAI(container);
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
// MODUL 1: DASHBOARD EKSEKUTIF & OPERASIONAL
// ============================================================================
function renderDashboard(container) {
  const { accounts, financing, approvals, transactions } = state.cache;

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

  container.innerHTML = `
    <div class="module-header" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px;">
      <div>
        <h2 style="margin:0;color:#0f172a;font-size:20px;">Dashboard Core Banking Syariah</h2>
        <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Lingkup Data: <strong>${escapeHTML(getActiveKelasLabel())}</strong> • Petugas: <strong>${escapeHTML(state.emp.nama_petugas)}</strong></p>
      </div>
      <button id="btn-refresh-dash" class="btn btn-secondary" style="padding:8px 14px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:600;">Segarkan Data</button>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-bottom:24px;">
      <div class="kpi-card" style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid #0d9488;">
        <div style="font-size:12px;color:#64748b;font-weight:600;">TOTAL DPK RUPIAH (IDR)</div>
        <div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:6px;">${formatIDR(totalDPK_IDR)}</div>
        <div style="font-size:11px;color:#0d9488;margin-top:4px;">${liveAccounts.filter((a) => (a.currency || 'IDR') === 'IDR').length} Rekening Aktif</div>
      </div>
      <div class="kpi-card" style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid #0284c7;">
        <div style="font-size:12px;color:#64748b;font-weight:600;">TOTAL DPK VALAS (USD)</div>
        <div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:6px;">${formatUSD(totalDPK_USD)}</div>
        <div style="font-size:11px;color:#0284c7;margin-top:4px;">${liveAccounts.filter((a) => a.currency === 'USD').length} Rekening Valas</div>
      </div>
      <div class="kpi-card" style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid #d97706;">
        <div style="font-size:12px;color:#64748b;font-weight:600;">PEMBIAYAAN LIVE</div>
        <div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:6px;">${formatIDR(liveFinancing)}</div>
        <div style="font-size:11px;color:#d97706;margin-top:4px;">Portofolio Cair (${getActiveKelasLabel()})</div>
      </div>
      <div class="kpi-card" style="background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;border-left:4px solid #dc2626;">
        <div style="font-size:12px;color:#64748b;font-weight:600;">ANTREAN JOB & OTORISASI</div>
        <div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:6px;">${pendingJobs} Tugas</div>
        <div style="font-size:11px;color:#dc2626;margin-top:4px;">Status INAU / IHLD / LIVE</div>
      </div>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f172a;">20 Transaksi Terakhir (${escapeHTML(getActiveKelasLabel())})</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">Waktu</th>
              <th style="padding:10px;">No. Referensi</th>
              <th style="padding:10px;">Jenis</th>
              <th style="padding:10px;">Rekening</th>
              <th style="padding:10px;">Nominal</th>
              <th style="padding:10px;">Status</th>
              <th style="padding:10px;">Petugas</th>
              <th style="padding:10px;">Aksi</th>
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
// MODUL 2: ANTREAN OTORISASI MAKER - CHECKER - BACK OFFICE
// ============================================================================
function renderApprovals(container) {
  const { approvals } = state.cache;

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Otorisasi Transaksi & Antrean Back Office</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Alur Kerja: <strong>Maker (INAU) &rarr; Checker/Supervisor (APPROVE_LIVE / IHLD / REJECT) &rarr; Back Office (COMPLETE_BO)</strong></p>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">Waktu Input</th>
              <th style="padding:10px;">Ref / Modul</th>
              <th style="padding:10px;">Keterangan</th>
              <th style="padding:10px;">Nominal</th>
              <th style="padding:10px;">Maker (Angkatan)</th>
              <th style="padding:10px;">Status</th>
              <th style="padding:10px;">Tindakan Otorisasi</th>
            </tr>
          </thead>
          <tbody>
            ${approvals.length === 0 ? `<tr><td colspan="7" style="padding:20px;text-align:center;color:#94a3b8;">Antrean otorisasi kosong.</td></tr>` : approvals.map((app) => {
              const st = (app.status || 'INAU').toUpperCase();
              const canCheck = (state.emp.group === 'CHECKER' || state.emp.kelas === 'ALL') && ['INAU', 'IHLD'].includes(st);
              const canBO = (state.emp.group === 'BACKOFFICE' || state.emp.kelas === 'ALL') && st === 'LIVE';

              return `
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:10px;white-space:nowrap;">${formatDateTimeWIB(app.created_at)}</td>
                  <td style="padding:10px;">
                    <div style="font-family:monospace;font-weight:700;">${escapeHTML(app.ref_no || app.record_id)}</div>
                    <div style="font-size:11px;color:#64748b;">${escapeHTML(app.module_name || app.trx_type || '-')}</div>
                  </td>
                  <td style="padding:10px;">${escapeHTML(app.description || '-')}</td>
                  <td style="padding:10px;font-weight:600;">${formatIDR(app.amount)}</td>
                  <td style="padding:10px;">${escapeHTML(app.maker_name || app.nama_petugas || '-')} <span style="font-size:11px;color:#64748b;">(${escapeHTML(app.kelas || '-')})</span></td>
                  <td style="padding:10px;">${getStatusBadge(st)}</td>
                  <td style="padding:10px;white-space:nowrap;">
                    ${canCheck ? `
                      <button class="btn-app-act" data-id="${escapeHTML(app.id)}" data-act="APPROVE_LIVE" style="padding:4px 8px;background:#16a34a;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;font-weight:600;margin-right:4px;">APPROVE LIVE</button>
                      <button class="btn-app-act" data-id="${escapeHTML(app.id)}" data-act="IHLD" style="padding:4px 8px;background:#d97706;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;font-weight:600;margin-right:4px;">HOLD (IHLD)</button>
                      <button class="btn-app-act" data-id="${escapeHTML(app.id)}" data-act="REJECT" style="padding:4px 8px;background:#dc2626;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;font-weight:600;">REJECT</button>
                    ` : ''}
                    ${canBO ? `
                      <button class="btn-app-act" data-id="${escapeHTML(app.id)}" data-act="COMPLETE_BO" style="padding:4px 10px;background:#1d4ed8;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px;font-weight:600;">COMPLETE BACK OFFICE</button>
                    ` : ''}
                    ${!canCheck && !canBO ? `<span style="font-size:11px;color:#64748b;">${escapeHTML(app.checker_name ? `Diproses: ${app.checker_name}` : 'Menunggu Wewenang Sesuai')}</span>` : ''}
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

  try {
    const { error: rpcError } = await supabase.rpc('rpc_process_approval', {
      p_approval_id: approval.id,
      p_action: actionType,
      p_checker_username: state.emp.username,
      p_checker_name: state.emp.nama_petugas
    });

    if (rpcError) {
      await supabase.from('approvals').update({
        status: nextStatus,
        checker_username: state.emp.username,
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
          updatePayload.checker_username = state.emp.username;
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
      debitAccount: '10101 - Kas Teller Rupiah/Valas',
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
      creditAccount: '10101 - Kas Teller Rupiah/Valas',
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
// MODUL 3: CIF & REKENING NASABAH (WADIAH / MUDHARABAH) + REKENING KORAN
// ============================================================================
function renderCifAccounts(container) {
  const { customers, accounts } = state.cache;

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Customer Information File (CIF) & Pembukaan Rekening</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Registrasi CIF baru, pembukaan rekening Akad Wadiah / Mudharabah, dan cetak Rekening Koran.</p>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px;margin-bottom:24px;">
      <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
        <h3 style="margin:0 0 14px;font-size:16px;color:#0f766e;">1. Registrasi CIF Nasabah Baru</h3>
        <form id="form-new-cif" style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <label style="font-size:12px;font-weight:600;">Nama Lengkap Nasabah (Sesuai KTP)</label>
            <input type="text" id="cif-name" required placeholder="Contoh: Ahmad Fauzi" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">NIK (16 Digit)</label>
            <input type="text" id="cif-nik" required maxlength="16" placeholder="3276010101990001" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">No. Handphone</label>
            <input type="text" id="cif-phone" required placeholder="081234567890" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">Alamat Domisili</label>
            <input type="text" id="cif-address" required placeholder="Jl. Margonda Raya No. 10, Depok" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
          </div>
          <button type="submit" style="margin-top:6px;padding:10px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Simpan CIF Nasabah</button>
        </form>
      </div>

      <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
        <h3 style="margin:0 0 14px;font-size:16px;color:#0369a1;">2. Pembukaan Rekening Syariah</h3>
        <form id="form-new-account" style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <label style="font-size:12px;font-weight:600;">Pilih CIF Nasabah</label>
            <select id="acc-cif" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
              <option value="">-- Pilih CIF Nasabah --</option>
              ${customers.map((c) => `<option value="${escapeHTML(c.cif_no)}">${escapeHTML(c.cif_no)} - ${escapeHTML(c.full_name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">Produk & Akad Syariah</label>
            <select id="acc-akad" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
              <option value="Wadiah Yad Dhamanah">Tabungan Easy Wadiah (Wadiah Yad Dhamanah)</option>
              <option value="Mudharabah Mutlaqah">Tabungan Mudharabah (Mudharabah Mutlaqah - Nisbah 30:70)</option>
              <option value="Deposito Mudharabah">Deposito Syariah (Mudharabah - Nisbah 45:55)</option>
              <option value="Giro Wadiah">Giro Syariah (Wadiah Yad Dhamanah)</option>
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
          <button type="submit" style="margin-top:6px;padding:10px;background:#0369a1;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Buka Rekening (Kirim INAU)</button>
        </form>
      </div>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f172a;">Daftar Rekening Nasabah (${escapeHTML(getActiveKelasLabel())})</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">No. Rekening</th>
              <th style="padding:10px;">CIF</th>
              <th style="padding:10px;">Nama Nasabah</th>
              <th style="padding:10px;">Akad</th>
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
      description: `Buka Rekening ${akad} (${currency}) a.n ${customer.full_name}`,
      amount: initialDeposit,
      status: 'INAU',
      created_at: new Date().toISOString()
    }]);

    if (initialDeposit > 0) {
      await postJournalEntry({
        refNo: accNo,
        description: `Setoran Awal Pembukaan Rekening ${accNo} (${customer.full_name})`,
        debitAccount: '10101 - Kas Teller',
        creditAccount: `20101 - Simpanan ${akad} (${accNo})`,
        amount: initialDeposit,
        currency
      });
    }

    await writeAuditLog('OPEN_ACCOUNT', 'CIF_ACCOUNTS', accNo, `Pembukaan rekening ${akad} a.n ${customer.full_name} (INAU)`);
    showToast(`Rekening ${accNo} berhasil diajukan (Status: INAU - Menunggu Otorisasi Supervisor).`, 'success');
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

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Layanan Teller & Transfer Antarbank</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Setor Tunai, Tarik Tunai, Overbooking Internal, BI-FAST, SKNBI, RTGS, dan Kliring.</p>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:24px;">
      <form id="form-teller-trx" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
        <div>
          <label style="font-size:12px;font-weight:600;">Jenis Transaksi</label>
          <select id="trx-type" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="SETOR_TUNAI">Setor Tunai (Cash Deposit)</option>
            <option value="TARIK_TUNAI">Tarik Tunai (Cash Withdrawal)</option>
            <option value="OVERBOOKING">Overbooking / Pemindahbukuan Internal</option>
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
          <button type="submit" style="padding:10px 20px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Eksekusi Transaksi (Kirim ke Checker INAU)</button>
        </div>
      </form>
    </div>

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
    showToast(`Transaksi ${refNo} berhasil diinput (Status: INAU - Menunggu Otorisasi Supervisor).`, 'success');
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
// MODUL 5: PEMBAYARAN QRIS, PPOB, VA PENDIDIKAN & AUTODEBET
// ============================================================================
function renderPaymentQris(container) {
  const { accounts, payments } = state.cache;

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">E-Channel: QRIS, PPOB, Virtual Account & Autodebet</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Simulasi pembayaran digital syariah, tagihan pendidikan INBI, zakat/infaq QRIS, dan autodebet rutin.</p>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:24px;">
      <form id="form-payment-qris" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
        <div>
          <label style="font-size:12px;font-weight:600;">Kanal Pembayaran</label>
          <select id="pay-channel" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="QRIS_MERCHANT">QRIS Merchant Syariah</option>
            <option value="VA_PENDIDIKAN">Virtual Account UKT / SPP Institut Binamadani Indonesia</option>
            <option value="PPOB_PLN_PDAM">PPOB (PLN / PDAM / Telkom)</option>
            <option value="AUTODEBET">Instruksi Autodebet Rutin</option>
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
          <label style="font-size:12px;font-weight:600;">ID Pelanggan / Nomor VA / NMID QRIS</label>
          <input type="text" id="pay-biller-id" required placeholder="Contoh: 88901242504011" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Nominal Pembayaran (IDR)</label>
          <input type="number" id="pay-amount" required min="1000" placeholder="250000" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div style="grid-column:1/-1;">
          <button type="submit" style="padding:10px 20px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Proses Pembayaran Digital</button>
        </div>
      </form>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f172a;">Riwayat Pembayaran QRIS & E-Channel</h3>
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
      creditAccount: '20301 - Titipan Settlement QRIS / VA / PPOB',
      amount
    });

    await writeAuditLog('PAYMENT_ECHANNEL', 'PAYMENT_QRIS', refNo, `${channel} Rp ${formatNumber(amount)} ke ${billerId}`);
    showToast(`Pembayaran ${channel} berhasil (${refNo})!`, 'success');
    renderCurrentView();
  });
}

// ============================================================================
// MODUL 6: MANAJEMEN KARTU ATM, GANTI BUKU, SDB & PENGADUAN NASABAH
// ============================================================================
function renderCardSdb(container) {
  const { accounts, complaints } = state.cache;

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Layanan Kartu ATM, Buku Tabungan, Safe Deposit Box (SDB) & Pengaduan</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Penerbitan kartu debit GPN/Visa Syariah, penggantian buku tabungan, sewa SDB, dan penanganan tiket komplain.</p>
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
            <label style="font-size:12px;font-weight:600;">Jenis Layanan</label>
            <select id="cs-service-type" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
              <option value="PENERBITAN_KARTU_ATM">Penerbitan / Penggantian Kartu ATM Debit Syariah (Biaya Rp 15.000)</option>
              <option value="GANTI_BUKU_TABUNGAN">Penggantian Buku Tabungan Penuh / Rusak (Gratis)</option>
              <option value="SEWA_SDB_SMALL">Sewa Safe Deposit Box (SDB) Tipe Small - Rp 400.000/thn</option>
              <option value="SEWA_SDB_LARGE">Sewa Safe Deposit Box (SDB) Tipe Large - Rp 750.000/thn</option>
            </select>
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;">Nomor Kartu / Nomor Box SDB</label>
            <input type="text" id="cs-serial" required placeholder="Contoh: 6032-8812-0041-9910 atau SDB-A12" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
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
              <option value="KARTU_TERTELAN">Kartu ATM Tertelan / Terblokir</option>
              <option value="GAGAL_QRIS_TRANSFER">Transaksi QRIS / BI-FAST Terdebet Gagal</option>
              <option value="MOBILE_BANKING">Kendala Aktivasi Mobile Banking Syariah</option>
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
      PENERBITAN_KARTU_ATM: 15000,
      GANTI_BUKU_TABUNGAN: 0,
      SEWA_SDB_SMALL: 400000,
      SEWA_SDB_LARGE: 750000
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
          creditAccount: '40201 - Pendapatan Administrasi & Jasa Layanan (Ujrah)',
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
// MODUL 7: PEMBIAYAAN SYARIAH (MURABAHAH, MUDHARABAH, MUSYARAKAH, IJARAH, RAHN)
// ============================================================================
function renderFinancing(container) {
  const { accounts, financing } = state.cache;

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Pembiayaan Syariah & Pencairan Akad</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Simulasi pengajuan pembiayaan syariah (Margin/Ekspektasi Imbal Hasil 8% p.a.), cetak SP3/Akad, dan pembayaran angsuran.</p>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:24px;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f766e;">Pengajuan Fasilitas Pembiayaan Baru</h3>
      <form id="form-new-financing" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
        <div>
          <label style="font-size:12px;font-weight:600;">Rekening Pencairan Nasabah</label>
          <select id="fin-acc" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="">-- Pilih Rekening Nasabah --</option>
            ${accounts.map((a) => `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Skema Akad Syariah</label>
          <select id="fin-akad" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="Murabahah">Murabahah (Jual Beli - Margin 8%/thn)</option>
            <option value="Mudharabah">Mudharabah (Bagi Hasil 100% Modal Bank)</option>
            <option value="Musyarakah">Musyarakah (Kemitraan Modal Bersama)</option>
            <option value="Ijarah">Ijarah / IMBT (Sewa Jasa & Manfaat)</option>
            <option value="Rahn">Rahn / Gadai Emas Syariah</option>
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
          <input type="text" id="fin-purpose" required placeholder="Contoh: Pembelian Mesin Produksi UMKM / Kepemilikan Rumah Syariah" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div style="grid-column:1/-1;">
          <button type="submit" style="padding:10px 20px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Ajukan Pembiayaan (Status INAU)</button>
        </div>
      </form>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <h3 style="margin:0 0 14px;font-size:16px;color:#0f172a;">Portofolio Pembiayaan Syariah (${escapeHTML(getActiveKelasLabel())})</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">No. Akad</th>
              <th style="padding:10px;">Nasabah</th>
              <th style="padding:10px;">Akad</th>
              <th style="padding:10px;">Pokok</th>
              <th style="padding:10px;">Total Kewajiban (+8%/th)</th>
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
    showToast(`Pengajuan pembiayaan ${contractNo} berhasil dikirim (Status: INAU - Menunggu Komite/Supervisor).`, 'success');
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
// MODUL 8: WEALTH MANAGEMENT, ZISWAF / CWLD, SUKUK & TREASURY
// ============================================================================
function renderWealthZiswaf(container) {
  const { accounts } = state.cache;

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Wealth Management, ZISWAF / CWLD, Sukuk & Treasury Syariah</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Penghimpunan Zakat, Infaq, Sedekah, Cash Waqf Linked Deposit (CWLD), Sukuk Ritel, dan layanan Prioritas.</p>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;">
      <form id="form-wealth-ziswaf" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
        <div>
          <label style="font-size:12px;font-weight:600;">Produk / Instrumen Syariah</label>
          <select id="wz-product" required style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
            <option value="ZAKAT_MAAL">Zakat Maal / Penghasilan (Laznas Mitra)</option>
            <option value="INFAQ_SEDEKAH">Infaq & Sedekah Produktif</option>
            <option value="CWLD_WAKAF">Cash Waqf Linked Deposit (CWLD / Wakaf Uang)</option>
            <option value="SUKUK_RITEL">Pemesanan Sukuk Negara Ritel (SR / ST)</option>
            <option value="REKSADANA_SYARIAH">Reksa Dana Pasar Uang Syariah</option>
            <option value="TREASURY_FX">Treasury / Transaksi Spot Valas Syariah (Sharf)</option>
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
          <label style="font-size:12px;font-weight:600;">Nominal Penempatan / Donasi (IDR)</label>
          <input type="number" id="wz-amount" required min="10000" value="1000000" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;">Ikrar / Keterangan Nazhir / Seri Sukuk</label>
          <input type="text" id="wz-note" required placeholder="Contoh: Wakaf Uang Abadi / SR-021" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-top:4px;">
        </div>
        <div style="grid-column:1/-1;">
          <button type="submit" style="padding:10px 20px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Eksekusi Transaksi Wealth / ZISWAF</button>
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
      creditAccount: product.includes('ZAKAT') || product.includes('INFAQ') || product.includes('CWLD')
        ? '20401 - Dana Kebajikan & ZISWAF / Wakaf'
        : '20501 - Titipan Investasi Sukuk / Reksa Dana Syariah',
      amount
    });

    await writeAuditLog('WEALTH_ZISWAF', 'WEALTH_ZISWAF', refNo, `${product} Rp ${formatNumber(amount)} (${note})`);
    showToast(`Transaksi ${product} berhasil diproses (${refNo})!`, 'success');
    renderCurrentView();
  });
}

// ============================================================================
// MODUL 9: ASISTEN ANALIS & AUDITOR SYARIAH
// ============================================================================
function renderGeminiAI(container) {
  const savedKey = localStorage.getItem(GEMINI_KEY_STORAGE) || '';

  container.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin:0;color:#0f172a;font-size:20px;">Asisten Analis & Dewan Pengawas Syariah</h2>
      <p style="margin:4px 0 0;color:#64748b;font-size:13px;">Analisis kepatuhan prinsip syariah (DSN-MUI), audit 10 transaksi terakhir angkatan/kelas aktif, dan diskusi studi kasus praktikum.</p>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:20px;">
      <label style="font-size:12px;font-weight:700;color:#0f172a;">API Key Asisten (Disimpan lokal di perangkat Anda)</label>
      <div style="display:flex;gap:10px;margin-top:6px;flex-wrap:wrap;">
        <input type="password" id="gemini-api-key" value="${escapeHTML(savedKey)}" placeholder="Masukkan AIzaSy..." style="flex:1;min-width:240px;padding:9px;border:1px solid #cbd5e1;border-radius:6px;">
        <button id="btn-save-gemini-key" style="padding:9px 16px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Simpan Key</button>
      </div>
    </div>

    <div style="background:#fff;padding:20px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:20px;">
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <button id="btn-ai-audit-trx" style="padding:9px 16px;background:#1d4ed8;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Audit 10 Transaksi Terakhir (${escapeHTML(getActiveKelasLabel())})</button>
      </div>
      <label style="font-size:12px;font-weight:700;color:#0f172a;">Tanyakan Studi Kasus Perbankan Syariah / Fatwa DSN-MUI:</label>
      <textarea id="gemini-prompt" rows="3" placeholder="Contoh: Jelaskan perbedaan perlakuan akuntansi dan risiko antara akad Murabahah dan Musyarakah..." style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:6px;margin-top:6px;"></textarea>
      <button id="btn-ask-gemini" style="margin-top:10px;padding:10px 18px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Kirim Pertanyaan</button>
    </div>

    <div id="gemini-output" style="background:#f8fafc;padding:20px;border-radius:10px;border:1px solid #cbd5e1;min-height:120px;font-size:14px;line-height:1.6;white-space:pre-wrap;color:#1e293b;">Hasil analisis akan tampil di sini...</div>
  `;

  $('#btn-save-gemini-key')?.addEventListener('click', () => {
    const key = ($('#gemini-api-key')?.value || '').trim();
    localStorage.setItem(GEMINI_KEY_STORAGE, key);
    showToast('API Key berhasil disimpan di perangkat Anda.', 'success');
  });

  $('#btn-ask-gemini')?.addEventListener('click', async () => {
    const prompt = ($('#gemini-prompt')?.value || '').trim();
    if (!prompt) {
      showToast('Tuliskan pertanyaan terlebih dahulu.', 'warning');
      return;
    }
    await callGeminiFlash(prompt);
  });

  $('#btn-ai-audit-trx')?.addEventListener('click', async () => {
    const last10 = state.cache.transactions.slice(0, 10).map((t) => ({
      ref: t.ref_no,
      jenis: t.trx_type,
      rekening: t.account_number,
      nominal: t.amount,
      status: t.status,
      petugas: t.nama_petugas,
      keterangan: t.note
    }));

    const auditPrompt = `Anda adalah Auditor Internal & Dewan Pengawas Syariah (DPS) di PT BANK PBS INBI SYARIAH.
Lakukan evaluasi singkat terhadap 10 transaksi terakhir dari ${getActiveKelasLabel()} berikut ini:
${JSON.stringify(last10, null, 2)}

Berikan poin penilaian mengenai kelengkapan otorisasi Maker-Checker, kesesuaian akad syariah, dan rekomendasi perbaikan bagi mahasiswa praktikan.`;

    await callGeminiFlash(auditPrompt);
  });
}

async function callGeminiFlash(promptText) {
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || $('#gemini-api-key')?.value || '').trim();
  const outputBox = $('#gemini-output');
  if (!apiKey) {
    showToast('Masukkan API Key terlebih dahulu.', 'warning');
    return;
  }

  if (outputBox) outputBox.textContent = 'Sedang menganalisis...';

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }]
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'Gagal menghubungi layanan analisis');
    }

    const answer = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Tidak ada respons teks.';
    if (outputBox) outputBox.textContent = answer;
  } catch (err) {
    if (outputBox) outputBox.textContent = `Terjadi kesalahan: ${err.message}`;
    showToast(`Error: ${err.message}`, 'error');
  }
}

// ============================================================================
// MODUL 10: LAPORAN AKUNTANSI & JURNAL UMUM (NERACA SEIMBANG / SELISIH)
// ============================================================================
function renderAccountingReports(container) {
  const { journals } = state.cache;

  const totalDebit = journals.reduce((sum, j) => sum + (Number(j.debit) || 0), 0);
  const totalCredit = journals.reduce((sum, j) => sum + (Number(j.credit) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 1;

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px;">
      <div>
        <h2 style="margin:0;color:#0f172a;font-size:20px;">Laporan Jurnal Umum & Neraca Saldo</h2>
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
// MODUL 11: REVERSAL TRANSAKSI & AUDIT TRAIL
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
// MODEL DOKUMEN CETAK / RESI VALIDASI ALA BSI DENGAN LOGO KAMPUS INBI (printDoc)
// ============================================================================
function printDoc({ docTitle, docNumber, bodyHTML }) {
  const printArea = $('#print-area');
  if (!printArea) {
    showToast('Elemen #print-area tidak ditemukan di halaman.', 'error');
    return;
  }

  const emp = state.emp || { kelas: '-', nama_petugas: '-', role_label: '-', role: '-' };
  const printedAt = formatDateTimeWIB(new Date().toISOString());

  printArea.innerHTML = `
    <div style="font-family:'Courier New',Courier,monospace;color:#0f172a;padding:20px 24px;max-width:740px;margin:0 auto;background:#fff;border:1.5px solid #0f766e;">
      <!-- HEADER RESI ALA BSI DENGAN LOGO KAMPUS INBI -->
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f766e;padding-bottom:12px;margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <img src="logo-inbi.png" alt="Logo INBI" style="width:58px;height:58px;object-fit:contain;" onerror="this.style.display='none'">
          <div>
            <div style="font-family:Arial,sans-serif;font-size:17px;font-weight:800;color:#00a39d;letter-spacing:0.3px;">PT BANK PBS INBI SYARIAH</div>
            <div style="font-family:Arial,sans-serif;font-size:11px;font-weight:700;color:#f59e0b;">LABORATORIUM CORE BANKING SYARIAH • CABANG INBI-001</div>
            <div style="font-family:Arial,sans-serif;font-size:10px;color:#475569;">Program Studi S1 Perbankan Syariah — Institut Binamadani Indonesia</div>
          </div>
        </div>
        <div style="text-align:right;font-family:Arial,sans-serif;">
          <span style="display:inline-block;background:#00a39d;color:#fff;font-size:10px;font-weight:700;padding:3px 8px;border-radius:4px;">BUKTI VALIDASI SISTEM</span>
          <div style="font-family:'Courier New',monospace;font-size:11px;font-weight:700;margin-top:4px;">${escapeHTML(docNumber)}</div>
        </div>
      </div>

      <!-- JUDUL JENIS RESI -->
      <div style="text-align:center;font-family:Arial,sans-serif;font-size:13px;font-weight:800;letter-spacing:0.5px;padding:6px;background:#f0fdfa;border-top:1px dashed #0f766e;border-bottom:1px dashed #0f766e;margin-bottom:12px;">
        ${escapeHTML(docTitle)}
      </div>

      <!-- STRIP VALIDASI PETUGAS & ANGKATAN (PERSIS VALIDASI TELLER BSI) -->
      <div style="font-size:11px;line-height:1.55;margin-bottom:14px;padding:8px 10px;background:#f8fafc;border:1px dashed #94a3b8;">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
          <span><strong>TGL/JAM VALIDASI:</strong> ${escapeHTML(printedAt)}</span>
          <span><strong>ANGKATAN/KELAS:</strong> ${escapeHTML(emp.kelas)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
          <span><strong>PETUGAS INPUT:</strong> ${escapeHTML(emp.nama_petugas.toUpperCase())}</span>
          <span><strong>JABATAN:</strong> ${escapeHTML(emp.role_label)}</span>
        </div>
      </div>

      <!-- RINCIAN ISI TRANSAKSI / DOKUMEN -->
      <div style="font-size:12px;line-height:1.6;margin-bottom:18px;">
        ${bodyHTML}
      </div>

      <!-- CATATAN SYARIAH & PENGESAHAN -->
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
          <div>Petugas Bank (${escapeHTML((emp.role || '').toUpperCase())}),</div>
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
    docTitle: 'RESI BUKTI TRANSAKSI TELLER & TRANSFER SYARIAH',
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
    docTitle: 'REKENING KORAN NASABAH (ACCOUNT STATEMENT)',
    docNumber: acc.account_number,
    bodyHTML
  });
}

function printFinancingContract(fin) {
  const bodyHTML = `
    <p style="font-family:Arial,sans-serif;">Berdasarkan hasil analisis kelayakan pembiayaan syariah pada <strong>PT BANK PBS INBI SYARIAH</strong>, dengan ini menerbitkan Surat Persetujuan Prinsip Pembiayaan (SP3) / Ikhtisar Akad dengan rincian sebagai berikut:</p>
    <table style="width:100%;border-collapse:collapse;border:1px solid #94a3b8;margin:12px 0;font-family:Arial,sans-serif;">
      <tr><td style="padding:7px;border:1px solid #94a3b8;width:38%;font-weight:700;">Nomor Akad / Kontrak</td><td style="padding:7px;border:1px solid #94a3b8;font-family:'Courier New',monospace;font-weight:700;">${escapeHTML(fin.contract_no)}</td></tr>
      <tr><td style="padding:7px;border:1px solid #94a3b8;font-weight:700;">Nama Nasabah / Debitur</td><td style="padding:7px;border:1px solid #94a3b8;">${escapeHTML(fin.customer_name)}</td></tr>
      <tr><td style="padding:7px;border:1px solid #94a3b8;font-weight:700;">Rekening Pencairan</td><td style="padding:7px;border:1px solid #94a3b8;">${escapeHTML(fin.account_number)}</td></tr>
      <tr><td style="padding:7px;border:1px solid #94a3b8;font-weight:700;">Skema Akad Syariah</td><td style="padding:7px;border:1px solid #94a3b8;font-weight:700;">${escapeHTML(fin.akad)}</td></tr>
      <tr><td style="padding:7px;border:1px solid #94a3b8;font-weight:700;">Tujuan / Objek Akad</td><td style="padding:7px;border:1px solid #94a3b8;">${escapeHTML(fin.purpose || '-')}</td></tr>
      <tr><td style="padding:7px;border:1px solid #94a3b8;font-weight:700;">Plafon Pokok Pembiayaan</td><td style="padding:7px;border:1px solid #94a3b8;">${formatIDR(fin.principal_amount)}</td></tr>
      <tr><td style="padding:7px;border:1px solid #94a3b8;font-weight:700;">Margin / Ekspektasi Imbal Hasil (8% p.a.)</td><td style="padding:7px;border:1px solid #94a3b8;">${formatIDR(fin.margin_amount)}</td></tr>
      <tr><td style="padding:7px;border:1px solid #94a3b8;font-weight:700;">Total Kewajiban Pengembalian</td><td style="padding:7px;border:1px solid #94a3b8;font-weight:700;">${formatIDR(fin.total_repayment)}</td></tr>
      <tr><td style="padding:7px;border:1px solid #94a3b8;font-weight:700;">Jangka Waktu & Angsuran / Bulan</td><td style="padding:7px;border:1px solid #94a3b8;">${escapeHTML(fin.tenor_months)} Bulan — <strong>${formatIDR(fin.monthly_installment)} / bulan</strong></td></tr>
      <tr><td style="padding:7px;border:1px solid #94a3b8;font-weight:700;">Status Akad</td><td style="padding:7px;border:1px solid #94a3b8;font-weight:700;">${escapeHTML(fin.status)}</td></tr>
    </table>
    <p style="font-family:Arial,sans-serif;font-size:11px;">Nasabah menyatakan tunduk dan patuh pada ketentuan Fatwa Dewan Syariah Nasional Majelis Ulama Indonesia (DSN-MUI) yang berlaku untuk akad <strong>${escapeHTML(fin.akad)}</strong>.</p>
  `;

  printDoc({
    docTitle: 'SURAT PERSETUJUAN PRINSIP PEMBIAYAAN (SP3) & AKAD SYARIAH',
    docNumber: fin.contract_no,
    bodyHTML
  });
}

function printAccountingReport(journals, totalDebit, totalCredit, isBalanced) {
  const bodyHTML = `
    <div style="margin-bottom:10px;font-family:Arial,sans-serif;">
      <strong>Lingkup Laporan:</strong> ${escapeHTML(getActiveKelasLabel())} |
      <strong>Status Neraca:</strong> ${isBalanced ? 'SEIMBANG (BALANCE)' : 'SELISIH'}
    </div>
    <table style="width:100%;border-collapse:collapse;border:1px solid #94a3b8;font-size:11px;font-family:Arial,sans-serif;">
      <thead>
        <tr style="background:#f0fdfa;">
          <th style="padding:6px;border:1px solid #94a3b8;text-align:left;">Ref No</th>
          <th style="padding:6px;border:1px solid #94a3b8;text-align:left;">Akun Perkiraan (COA)</th>
          <th style="padding:6px;border:1px solid #94a3b8;text-align:left;">Keterangan</th>
          <th style="padding:6px;border:1px solid #94a3b8;text-align:right;">Debit</th>
          <th style="padding:6px;border:1px solid #94a3b8;text-align:right;">Kredit</th>
        </tr>
      </thead>
      <tbody>
        ${journals.map((j) => `
          <tr>
            <td style="padding:5px;border:1px solid #94a3b8;font-family:'Courier New',monospace;">${escapeHTML(j.ref_no)}</td>
            <td style="padding:5px;border:1px solid #94a3b8;padding-left:${Number(j.credit) > 0 ? '20px' : '5px'};">${escapeHTML(j.account_name)}</td>
            <td style="padding:5px;border:1px solid #94a3b8;">${escapeHTML(j.description)}</td>
            <td style="padding:5px;border:1px solid #94a3b8;text-align:right;">${Number(j.debit) > 0 ? formatIDR(j.debit) : '-'}</td>
            <td style="padding:5px;border:1px solid #94a3b8;text-align:right;">${Number(j.credit) > 0 ? formatIDR(j.credit) : '-'}</td>
          </tr>
        `).join('')}
        <tr style="background:#f8fafc;font-weight:700;">
          <td colspan="3" style="padding:7px;border:1px solid #94a3b8;text-align:right;">TOTAL JURNAL UMUM</td>
          <td style="padding:7px;border:1px solid #94a3b8;text-align:right;">${formatIDR(totalDebit)}</td>
          <td style="padding:7px;border:1px solid #94a3b8;text-align:right;">${formatIDR(totalCredit)}</td>
        </tr>
      </tbody>
    </table>
  `;

  printDoc({
    docTitle: 'LAPORAN JURNAL UMUM & NERACA SALDO AKUNTANSI SYARIAH',
    docNumber: generateRefNo('JRN'),
    bodyHTML
  });
}

// ============================================================================
// BOOTSTRAP & EVENT LISTENER GLOBAL
// ============================================================================
function initApp() {
  $('#login-form')?.addEventListener('submit', handleLogin);
  $('#btn-logout')?.addEventListener('click', handleLogout);
  $('#btn-mobile-logout')?.addEventListener('click', handleLogout);

  $$('[data-view]').forEach((navItem) => {
    navItem.addEventListener('click', (e) => {
      e.preventDefault();
      const targetView = navItem.getAttribute('data-view');
      if (targetView) navigateTo(targetView);
    });
  });

  const existingSession = loadSession();
  if (existingSession && existingSession.username && existingSession.kelas) {
    state.emp = existingSession;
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
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
