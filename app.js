// ============================================================================
// PT BANK PBS INBI SYARIAH (bankpbsinbi) - CORE BANKING SYARIAH (ALL-IN-ONE)
// ============================================================================
const SUPABASE_URL = 'https://dyauujhoxgkjyqlknezn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_QBwV8Oc-e13nElI4MpcJ_Q_L9doXUiC';
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const ALL_VIEWS = ['dashboard', 'approvals', 'cif-accounts', 'teller-transfer', 'payment-qris', 'card-sdb', 'financing', 'wealth-ziswaf', 'accounting-reports', 'audit-trail'];

const SAVINGS_PRODUCTS = [
  { label: 'INBI Tabungan Easy Wadiah (Wadiah Yad Dhamanah)', prefix: '700', currency: 'IDR', minDeposit: 50000, nisbah: 'Bonus Wadiah' },
  { label: 'INBI Tabungan Easy Mudharabah (Nisbah 30:70)', prefix: '701', currency: 'IDR', minDeposit: 100000, nisbah: '30% Nasabah : 70% Bank' },
  { label: 'INBI Tabungan Haji Mabrur (Wadiah - Siskohat)', prefix: '705', currency: 'IDR', minDeposit: 500000, nisbah: 'Porsi Haji Min Rp 25 Jt' },
  { label: 'INBI Tabungan Bisnis Syariah (Mudharabah 45:55)', prefix: '701', currency: 'IDR', minDeposit: 1000000, nisbah: '45% Nasabah : 55% Bank' },
  { label: 'INBI Giro Syariah Korporasi (Wadiah)', prefix: '700', currency: 'IDR', minDeposit: 2500000, nisbah: 'Giro Operasional' },
  { label: 'INBI Deposito Berjangka Syariah (Mudharabah 55:45)', prefix: '708', currency: 'IDR', minDeposit: 5000000, nisbah: '55% Nasabah : 45% Bank' },
  { label: 'INBI Tabungan Valas USD (Wadiah)', prefix: '702', currency: 'USD', minDeposit: 50, nisbah: 'Valas USD' }
];

const ROLE_CONFIG = {
  cs: { shortName: 'CS', label: 'Customer Service (Maker)', unit: 'Layanan Nasabah & Rekening', group: 'MAKER', approvalModules: ['PEMBUKAAN REKENING', 'LAYANAN CS'], views: ['dashboard', 'cif-accounts', 'card-sdb'], maxLimit: 0, jobDesc: 'Registrasi CIF/KYC lengkap (Nama Ibu Kandung, NIK, Pekerjaan, SLIK OJK), buka rekening, kartu ATM, & SDB.' },
  csspv: { shortName: 'CS SPV', label: 'CS Supervisor (Checker)', unit: 'Supervisi Layanan Nasabah', group: 'CHECKER', approvalModules: ['PEMBUKAAN REKENING', 'LAYANAN CS'], views: ['dashboard', 'approvals', 'cif-accounts', 'card-sdb'], maxLimit: 500000000, jobDesc: 'Verifikasi dokumen KYC/CIF & otorisasi pembukaan rekening serta kartu ATM dari meja CS.' },
  teller: { shortName: 'Teller', label: 'Teller Frontliner (Maker)', unit: 'Layanan Kas Khazanah & Transfer', group: 'MAKER', approvalModules: ['TELLER'], views: ['dashboard', 'teller-transfer', 'payment-qris'], maxLimit: 0, jobDesc: 'Setor/Tarik Tunai (saldo mengendap min Rp 50rb), Overbooking, BI-FAST, RTGS, & INBI QRIS.' },
  tellerspv: { shortName: 'Teller SPV', label: 'Teller Supervisor (Checker)', unit: 'Supervisi Kas & Transfer', group: 'CHECKER', approvalModules: ['TELLER'], views: ['dashboard', 'approvals', 'teller-transfer', 'payment-qris'], maxLimit: 100000000, jobDesc: 'Validasi slip fisik & otorisasi transaksi kas/transfer dari meja Teller hingga Rp 100 Jt.' },
  funding: { shortName: 'Funding', label: 'Funding & Wealth Officer', unit: 'Penghimpunan Dana & ZISWAF', group: 'MAKER', approvalModules: ['PEMBUKAAN REKENING'], views: ['dashboard', 'cif-accounts', 'wealth-ziswaf'], maxLimit: 0, jobDesc: 'Penempatan INBI Deposito Syariah, Zakat Maal, Wakaf Uang (CWLD INBI), & Sukuk.' },
  ao: { shortName: 'AO', label: 'Account Officer (Maker)', unit: 'Pembiayaan & Bisnis Syariah', group: 'MAKER', approvalModules: ['PEMBIAYAAN'], views: ['dashboard', 'cif-accounts', 'financing'], maxLimit: 0, jobDesc: 'Input permohonan INBI Griya, KUR Syariah, Musyarakah, Mudharabah, & cek SLIK OJK.' },
  analyst: { shortName: 'Analyst', label: 'Financing Analyst (Checker)', unit: 'Komite Analisis Pembiayaan', group: 'CHECKER', approvalModules: ['PEMBIAYAAN'], views: ['dashboard', 'approvals', 'financing'], maxLimit: 250000000, jobDesc: 'Analisis kelayakan SLIK OJK & persetujuan komite pembiayaan dari meja AO hingga Rp 250 Jt.' },
  financing: { shortName: 'Fin. Support', label: 'Financing Support & Legal', unit: 'Administrasi Akad & Pencairan', group: 'BACKOFFICE', approvalModules: ['PEMBIAYAAN'], views: ['dashboard', 'approvals', 'financing'], maxLimit: Infinity, jobDesc: 'Cetak SP3/Akad syariah dan penyelesaian settlement pencairan pembiayaan.' },
  collection: { shortName: 'Collection', label: 'Collection & Remedial', unit: 'Monitoring & Penagihan Angsuran', group: 'MAKER', approvalModules: [], views: ['dashboard', 'financing'], maxLimit: 0, jobDesc: 'Monitoring kolektibilitas dan eksekusi pembayaran angsuran bulanan nasabah.' },
  bmgr: { shortName: 'BMGR', label: 'Business Manager (Checker)', unit: 'Manajemen Bisnis Cabang', group: 'CHECKER', approvalModules: ['PEMBUKAAN REKENING', 'PEMBIAYAAN'], views: ['dashboard', 'approvals', 'cif-accounts', 'financing', 'wealth-ziswaf'], maxLimit: 500000000, jobDesc: 'Otorisasi komite pembiayaan hingga plafon Rp 500.000.000 & pengawasan DPK.' },
  backoffice: { shortName: 'Back Office', label: 'Back Office Operations', unit: 'Kliring, EOD & Pembukuan', group: 'BACKOFFICE', approvalModules: ['ALL'], views: ['dashboard', 'approvals', 'accounting-reports'], maxLimit: Infinity, jobDesc: 'Settlement transaksi LIVE (COMPLETE BO) & pemeriksaan Neraca PSAK 101.' },
  boh: { shortName: 'BOH', label: 'Back Office Head (BOH)', unit: 'Kepala Operasional Back Office', group: 'BACKOFFICE', approvalModules: ['ALL'], views: ['dashboard', 'approvals', 'accounting-reports', 'audit-trail'], maxLimit: Infinity, jobDesc: 'Supervisi Back Office, settlement lintas unit, & neraca cabang.' },
  ico: { shortName: 'ICO (Audit)', label: 'Internal Control Officer', unit: 'Audit & Pengendalian Internal', group: 'AUDITOR', approvalModules: [], views: ['dashboard', 'accounting-reports', 'audit-trail'], maxLimit: Infinity, jobDesc: 'Audit seluruh aktivitas petugas & pemeriksaan jurnal akuntansi.' },
  bosm: { shortName: 'BOSM', label: 'Branch Operation & Service Mgr', unit: 'Pimpinan Operasional Cabang', group: 'SUPERVISOR_ALL', approvalModules: ['ALL'], views: ALL_VIEWS, maxLimit: 1000000000, jobDesc: 'Pimpinan Operasional Cabang: Otorisasi transaksi & pembukaan rekening nominal besar.' },
  bm: { shortName: 'Branch Mgr', label: 'Branch Manager (Pimpinan Cabang)', unit: 'Kepala Cabang INBI-001', group: 'SUPERVISOR_ALL', approvalModules: ['ALL'], views: ALL_VIEWS, maxLimit: Infinity, jobDesc: 'Pimpinan Tertinggi Cabang dengan wewenang penuh seluruh modul.' },
  dosen: { shortName: 'Dosen (All)', label: 'Dosen / Supervisor Lab', unit: 'Pengawas Praktikum Perbankan Syariah', group: 'SUPERVISOR_ALL', approvalModules: ['ALL'], views: ALL_VIEWS, maxLimit: Infinity, jobDesc: 'Super-Control Praktikum: Memantau seluruh kelas & semua divisi sekaligus.' }
};

const STORAGE_KEY = 'bankpbsinbi_session_v14';
let state = {
  emp: null, activeView: 'dashboard', realtimeChannel: null, pollingTimer: null, lastQueueIds: new Set(),
  cache: { customers: [], accounts: [], transactions: [], financing: [], approvals: [], payments: [], complaints: [], journals: [], audits: [] }
};

const $ = (sel, root = document) => root.querySelector(sel); const $\$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const getEffectiveRoleKey = () => (!state.emp ? 'cs' : (state.emp.simulated_role || state.emp.role));
const getEffectiveMeta = () => ROLE_CONFIG[getEffectiveRoleKey()] || ROLE_CONFIG.cs;
const isSimulatingOtherDesk = () => Boolean(state.emp && state.emp.simulated_role && state.emp.simulated_role !== state.emp.role);
const formatIDR = (val) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(Number(val) || 0);
const formatUSD = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(val) || 0);
const formatRp = (val, cur = 'IDR') => (cur === 'USD' ? formatUSD(val) : formatIDR(val));
const escapeHTML = (str) => (str === null || str === undefined ? '' : String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
const generateRefNo = (p = 'INBI') => `${p}-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${Math.floor(100000 + Math.random() * 900000)}`;
const generateCIF = () => `CIF${Math.floor(10000000 + Math.random() * 89999999)}`;
const generateAccNo = (prodLabel) => `${(SAVINGS_PRODUCTS.find((p) => p.label === prodLabel)?.prefix || '700')}${Math.floor(1000000 + Math.random() * 9000000)}`;
const formatWIB = (iso) => {
  const d = iso ? new Date(iso) : new Date();
  return isNaN(d.getTime()) ? '-' : d.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' WIB';
};

// Pembaca field fleksibel lintas variasi skema kolom Supabase
const getCifVal = (c) => c?.cif || c?.cif_no || '-';
const getCustName = (c) => c?.full_name || c?.name || c?.nama_nasabah || '-';
const getCustNik = (c) => c?.nik_simulasi || c?.nik || '-';
const getAccCif = (a) => a?.cif || a?.cif_no || '-';

function getStatusBadge(status) {
  const s = (status || 'INAU').toUpperCase();
  const map = { LIVE: '#dcfce7;color:#166534', COMPLETED: '#dbeafe;color:#1e40af', INAU: '#fef3c7;color:#92400e', IHLD: '#ffedd5;color:#9a3412', REJECTED: '#fee2e2;color:#991b1b', OPEN: '#fef3c7;color:#92400e', RESOLVED: '#dcfce7;color:#166534' };
  return `<span style="padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:${map[s] || '#f1f5f9;color:#334155'}">${escapeHTML(s)}</span>`;
}

function showToast(msg, type = 'info') {
  let box = \$('#toast-container');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toast-container';
    box.style.cssText = 'position:fixed;top:14px;right:14px;z-index:99999;';
    document.body.appendChild(box);
  }
  const bg = { success: '#ecfdf5', error: '#fef2f2', warning: '#fffbeb', info: '#eff6ff' }[type] || '#eff6ff';
  const col = { success: '#065f46', error: '#991b1b', warning: '#92400e', info: '#1e3a8a' }[type] || '#1e3a8a';
  const el = document.createElement('div');
  el.style.cssText = `background:${bg};color:${col};border-left:4px solid ${col};padding:11px 14px;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.18);margin-bottom:8px;font-size:13px;font-weight:600;max-width:340px;`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 5000);
}

// Helper insert SUPER-ADAPTIF:
// 1) Otomatis menghapus kolom yang tidak ada di Supabase
// 2) Otomatis mengisi kolom NOT NULL yang diminta Supabase!
async function safeInsert(table, fullPayload, returnRow = false) {
  let payload = { ...fullPayload };
  for (let i = 0; i < 30; i++) {
    let q = supabase.from(table).insert([payload]);
    if (returnRow) q = q.select().single();
    const res = await q;
    if (!res.error) return res;

    const msg = res.error.message || '';
    // Kasus A: Kolom tidak ditemukan di schema cache -> hapus dari payload
    const missingCol = msg.match(/Could not find the '([^']+)' column/);
    if (missingCol && missingCol[1] && Object.prototype.hasOwnProperty.call(payload, missingCol[1])) {
      delete payload[missingCol[1]];
      continue;
    }
    // Kasus B: Kolom wajib (NOT NULL) belum terisi -> isi otomatis dengan nilai relevan!
    const nullCol = msg.match(/null value in column "([^"]+)"/);
    if (nullCol && nullCol[1] && !payload[nullCol[1]]) {
      const col = nullCol[1];
      if (/amount|nominal|balance|saldo|debit|credit|principal|margin|total|installment|tenor/i.test(col)) {
        payload[col] = Number(payload.amount || payload.balance || payload.principal_amount || 0);
      } else if (/status/i.test(col)) {
        payload[col] = payload.status || 'LIVE';
      } else if (/currency|mata_uang/i.test(col)) {
        payload[col] = payload.currency || 'IDR';
      } else if (/created|updated|date|waktu/i.test(col)) {
        payload[col] = new Date().toISOString();
      } else {
        payload[col] = payload.nik_simulasi || payload.nik || payload.cif || payload.ref_no || payload.account_number || payload.full_name || payload.customer_name || payload.description || '-';
      }
      continue;
    }
    return res;
  }
  return { error: { message: 'Gagal menyesuaikan skema kolom tabel.' } };
}

// Helper update adaptif
async function safeUpdate(table, idVal, fullPayload) {
  let payload = { ...fullPayload };
  for (let i = 0; i < 15; i++) {
    const res = await supabase.from(table).update(payload).eq('id', idVal);
    if (!res.error) return res;
    const match = res.error.message.match(/Could not find the '([^']+)' column/);
    if (match && match[1] && Object.prototype.hasOwnProperty.call(payload, match[1])) {
      delete payload[match[1]];
      continue;
    }
    return res;
  }
  return { error: { message: 'Gagal update data tabel.' } };
}

function printDocumentWindow({ title, docNo, status, customer = '-', account = '-', product = '-', amount = 0, currency = 'IDR', rows = [], tableHeaders = [], tableRows = [] }) {
  const win = window.open('', '_blank', 'width=820,height=700');
  if (!win) { showToast('Izinkan pop-up browser untuk mencetak dokumen!', 'warning'); return; }
  const rowsHTML = rows.map((r) => `<tr><td style="padding:6px 8px;color:#475569;width:42%;">${escapeHTML(r.label)}</td><td style="padding:6px 8px;font-weight:700;">: ${escapeHTML(r.value)}</td></tr>`).join('');
  const tblHTML = tableHeaders.length ? `<table style="width:100%;border-collapse:collapse;margin-top:14px;font-size:12px;"><thead><tr style="background:#0f766e;color:#fff;">${tableHeaders.map((h) => `<th style="padding:7px;text-align:left;">\${escapeHTML(h)}</th>`).join('')}</tr></thead><tbody>${tableRows.map((tr) => `<tr style="border-bottom:1px solid #cbd5e1;">\${tr.map((td) => `<td style="padding:6px;">${escapeHTML(td)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';

  win.document.write(`<!DOCTYPE html><html><head><title>${escapeHTML(title)}</title></head><body style="font-family:Arial,sans-serif;padding:24px;color:#0f172a;max-width:760px;margin:auto;">
    <div style="border-bottom:3px solid #0f766e;padding-bottom:12px;display:flex;justify-content:space-between;align-items:center;">
      <div><h2 style="margin:0;color:#0f766e;">PT BANK PBS INBI SYARIAH</h2><div style="font-size:12px;color:#475569;">Laboratorium Perbankan Syariah — Institut Binamadani Indonesia (INBI-001)</div></div>
      <div style="text-align:right;"><span style="background:#0f766e;color:#fff;padding:4px 10px;border-radius:4px;font-size:12px;font-weight:700;">${escapeHTML(status)}</span><div style="font-size:11px;margin-top:4px;font-family:monospace;">${escapeHTML(docNo)}</div></div>
    </div>
    <h3 style="text-align:center;margin:16px 0;text-transform:uppercase;">${escapeHTML(title)}</h3>
    <table style="width:100%;font-size:13px;border-collapse:collapse;background:#f8fafc;border:1px solid #cbd5e1;">
      <tr><td style="padding:6px 8px;color:#475569;width:42%;">Waktu Cetak (WIB)</td><td style="padding:6px 8px;font-weight:700;">: ${formatWIB()}</td></tr>
      <tr><td style="padding:6px 8px;color:#475569;">Kelas / Petugas Meja</td><td style="padding:6px 8px;font-weight:700;">: Kelas ${escapeHTML(state.emp?.kelas || '-')} • ${escapeHTML(state.emp?.nama_petugas || '-')} (${escapeHTML(getEffectiveMeta().shortName)})</td></tr>
      <tr><td style="padding:6px 8px;color:#475569;">Nama Nasabah</td><td style="padding:6px 8px;font-weight:700;">: ${escapeHTML(customer)}</td></tr>
      <tr><td style="padding:6px 8px;color:#475569;">Rekening / Produk</td><td style="padding:6px 8px;font-weight:700;">: ${escapeHTML(account)} (${escapeHTML(product)})</td></tr>
      ${Number(amount) > 0 ? `<tr><td style="padding:6px 8px;color:#475569;">Nominal</td><td style="padding:6px 8px;font-weight:800;color:#0f766e;font-size:15px;">: \${formatRp(amount, currency)}</td></tr>` : ''}
      ${rowsHTML}
    </table>
    ${tblHTML}
    <div style="margin-top:36px;display:flex;justify-content:space-between;text-align:center;font-size:12px;">
      <div>Nasabah / Pemohon<br><br><br><strong>( ${escapeHTML(customer)} )</strong></div>
      <div>Validated by Core Banking INBI<br><br><br><strong>( ${escapeHTML(state.emp?.nama_petugas || 'Petugas')} )</strong></div>
    </div>
    <script>window.onload = () => window.print();</script>
  </body></html>`);
  win.document.close();
}

const applyKelas = (q) => (state.emp && state.emp.kelas !== 'ALL' ? q.eq('kelas', state.emp.kelas) : q);
const getKelasLabel = () => (!state.emp ? '-' : (state.emp.kelas === 'ALL' ? 'SEMUA KELAS (DOSEN)' : `KELAS ${state.emp.kelas}`));

async function writeAudit(action, mod, refId, details) {
  if (!state.emp) return;
  try {
    await safeInsert('audit_log', { kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, username: state.emp.username, role: isSimulatingOtherDesk() ? `${state.emp.role}[meja:${getEffectiveRoleKey()}]` : state.emp.role, action, module: mod, ref_id: refId || '-', details, created_at: new Date().toISOString() }, false);
  } catch {}
}

async function postJournal({ refNo, description, debitAccount, creditAccount, amount, currency = 'IDR' }) {
  const amt = Number(amount) || 0;
  if (!state.emp || amt <= 0) return;
  const now = new Date().toISOString();
  await safeInsert('journal_entries', { kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, ref_no: refNo, description, account_code: debitAccount.split(' - ')[0], account_name: debitAccount, debit: amt, credit: 0, currency, created_at: now }, false);
  await safeInsert('journal_entries', { kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, ref_no: refNo, description, account_code: creditAccount.split(' - ')[0], account_name: creditAccount, debit: 0, credit: amt, currency, created_at: now }, false);
}

async function handleLogin(e) {
  e.preventDefault();
  const errBox = \$('#login-error');
  if (errBox) errBox.classList.add('hidden');

  const username = (\$('#login-username')?.value || '').trim().toLowerCase();
  const password = (\$('#login-password')?.value || '').trim();
  const kelas = (\$('#login-kelas')?.value || '').trim().toUpperCase();
  const petugas = (\$('#login-petugas')?.value || '').trim();

  if (!username || !password || !kelas || !petugas) {
    if (errBox) { errBox.textContent = 'Semua kolom wajib diisi!'; errBox.classList.remove('hidden'); }
    return;
  }
  if (kelas !== 'ALL' && kelas.length !== 4) {
    if (errBox) { errBox.textContent = 'Kode Kelas wajib 4 digit awal NIM (cth: 2425) atau ALL.'; errBox.classList.remove('hidden'); }
    return;
  }
  if (password !== 'inbi1234') {
    if (errBox) { errBox.textContent = 'Kata sandi salah! Gunakan sandi praktikum: inbi1234'; errBox.classList.remove('hidden'); }
    return;
  }

  const meta = ROLE_CONFIG[username] || ROLE_CONFIG.cs;
  state.emp = { username, role: username, simulated_role: username, role_label: meta.label, unit: meta.unit, kelas, nama_petugas: petugas };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.emp));
  await writeAudit('LOGIN', 'AUTH', username, `Login awal sebagai ${meta.label} (${kelas})`);
  enterAppShell();
  showToast(`Selamat bertugas, ${petugas}! Pilih tombol meja di atas untuk roleplay semua divisi.`, 'success');
}

function handleLogout() {
  localStorage.removeItem(STORAGE_KEY);
  state.emp = null;
  if (state.realtimeChannel) supabase.removeChannel(state.realtimeChannel);
  if (state.pollingTimer) clearInterval(state.pollingTimer);
  \$('#app-shell')?.classList.add('hidden');
  \$('#login-screen')?.classList.remove('hidden');
}

function renderDeskSwitcherBar() {
  if (!state.emp) return;
  let bar = \$('#dosen-switcher-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'dosen-switcher-bar';
    bar.style.cssText = 'background:#f1f5f9;border-bottom:2px solid #cbd5e1;padding:10px 14px;';
    bar.innerHTML = `
      <div id="dosen-active-demo-label" style="font-size:11.5px;font-weight:800;color:#0f766e;margin-bottom:6px;"></div>
      <div id="dosen-role-buttons" style="display:flex;flex-wrap:wrap;gap:5px;"></div>
    `;
    const feedParent = \$('#estafet-feed')?.parentElement;
    if (feedParent && feedParent.parentNode) {
      feedParent.parentNode.insertBefore(bar, feedParent.nextSibling);
    } else {
      $('#view-container')?.parentNode?.insertBefore(bar, $('#view-container'));
    }
  }

  bar.classList.remove('hidden');
  bar.style.display = 'block';
  const wrap = \$('#dosen-role-buttons');
  if (!wrap) return;

  const cur = getEffectiveRoleKey();
  const meta = getEffectiveMeta();
  if (\$('#dosen-active-demo-label')) {
    $('#dosen-active-demo-label').textContent = `🔄 PINDAH MEJA ROLEPLAY (Aktif: ${meta.label} • ${getKelasLabel()}):`; }    const roles = ['cs', 'csspv', 'teller', 'tellerspv', 'funding', 'ao', 'analyst', 'financing', 'collection', 'bmgr', 'backoffice', 'boh', 'ico', 'bosm', 'bm', 'dosen']; wrap.innerHTML = roles.map((r) => `<button type="button" class="btn-d-sw" data-r="${r}" style="padding:5px 9px;border-radius:5px;font-size:11px;font-weight:700;cursor:pointer;background:${cur === r ? '#0f766e' : '#fff'};color:${cur === r ? '#fff' : '#1e293b'};border:1px solid ${cur === r ? '#0f766e' : '#cbd5e1'};">${ROLE_CONFIG[r].shortName}</button>`).join('');    $\$('.btn-d-sw', wrap).forEach((b) => b.addEventListener('click', async () => {
    state.emp.simulated_role = b.getAttribute('data-r');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.emp));
    state.lastQueueIds = new Set();
    applyWorkspaceUI();
    await refreshQueue(true);
    navigateTo(getEffectiveMeta().views.includes(state.activeView) ? state.activeView : 'dashboard');
    showToast(`Pindah ke meja: ${getEffectiveMeta().label}`, 'info');
  }));
}

function applyWorkspaceUI() {
  const meta = getEffectiveMeta();
  if ($('#sb-user-name')) $('#sb-user-name').textContent = `${state.emp.nama_petugas} (${state.emp.kelas})`;
  if ($('#sb-user-role')) $('#sb-user-role').textContent
