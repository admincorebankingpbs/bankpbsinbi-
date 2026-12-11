// PT BANK PBS INBI SYARIAH (bankpbsinbi) - CORE BANKING SYARIAH (FULL COMPLETE)
const SUPABASE_URL = 'https://dyauujhoxgkjyqlknezn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_QBwV8Oc-e13nElI4MpcJ_Q_L9doXUiC';
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const ALL_VIEWS = ['dashboard', 'approvals', 'cif-accounts', 'teller-transfer', 'payment-qris', 'card-sdb', 'financing', 'wealth-ziswaf', 'accounting-reports', 'audit-trail'];

const SAVINGS_PRODUCTS = [
  { label: 'INBI Tabungan Easy Wadiah (Wadiah Yad Dhamanah)', prefix: '700', currency: 'IDR', nisbah: 'Bonus Wadiah' },
  { label: 'INBI Tabungan Easy Mudharabah (Nisbah 30:70)', prefix: '701', currency: 'IDR', nisbah: '30% Nasabah : 70% Bank' },
  { label: 'INBI Tabungan Haji Mabrur (Wadiah - Siskohat)', prefix: '705', currency: 'IDR', nisbah: 'Porsi Haji Min Rp 25 Jt' },
  { label: 'INBI Tabungan Bisnis Syariah (Mudharabah 45:55)', prefix: '701', currency: 'IDR', nisbah: '45% Nasabah : 55% Bank' },
  { label: 'INBI Giro Syariah Korporasi (Wadiah)', prefix: '700', currency: 'IDR', nisbah: 'Giro Operasional' },
  { label: 'INBI Deposito Berjangka Syariah (Mudharabah 55:45)', prefix: '708', currency: 'IDR', nisbah: '55% Nasabah : 45% Bank' },
  { label: 'INBI Tabungan Valas USD (Wadiah)', prefix: '702', currency: 'USD', nisbah: 'Valas USD' }
];

const ROLE_CONFIG = {
  cs: { shortName: 'CS', label: 'Customer Service (Maker)', unit: 'Layanan Nasabah & Rekening', group: 'MAKER', approvalModules: ['PEMBUKAAN REKENING', 'LAYANAN CS'], views: ['dashboard', 'cif-accounts', 'card-sdb'], maxLimit: 0, jobDesc: 'Registrasi CIF/KYC (Nama Ibu Kandung, NIK, Pekerjaan, SLIK OJK), buka rekening, kartu ATM, & SDB.' },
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

const STORAGE_KEY = 'bankpbsinbi_session_v15';
let state = {
  emp: null, activeView: 'dashboard', realtimeChannel: null, pollingTimer: null, lastQueueIds: new Set(), estafetExpanded: false,
  cache: { customers: [], accounts: [], transactions: [], financing: [], approvals: [], payments: [], complaints: [], journals: [], audits: [] }
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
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
  let box = $('#toast-container');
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

async function safeInsert(table, fullPayload, returnRow = false) {
  let payload = { ...fullPayload };
  for (let i = 0; i < 30; i++) {
    let q = supabase.from(table).insert([payload]);
    if (returnRow) q = q.select().single();
    const res = await q;
    if (!res.error) return res;

    const msg = res.error.message || '';
    const missingCol = msg.match(/Could not find the '([^']+)' column/);
    if (missingCol && missingCol[1] && Object.prototype.hasOwnProperty.call(payload, missingCol[1])) {
      delete payload[missingCol[1]];
      continue;
    }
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
  const tblHTML = tableHeaders.length ? `<table style="width:100%;border-collapse:collapse;margin-top:14px;font-size:12px;"><thead><tr style="background:#0f766e;color:#fff;">${tableHeaders.map((h) => `<th style="padding:7px;text-align:left;">${escapeHTML(h)}</th>`).join('')}</tr></thead><tbody>${tableRows.map((tr) => `<tr style="border-bottom:1px solid #cbd5e1;">${tr.map((td) => `<td style="padding:6px;">${escapeHTML(td)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
  const logoSrc = new URL('./logo-inbi.png', window.location.href).href;

  win.document.write(`<!DOCTYPE html><html><head><title>${escapeHTML(title)}</title></head><body style="font-family:Arial,sans-serif;padding:24px;color:#0f172a;max-width:760px;margin:auto;">
    <div style="border-bottom:3px solid #0f766e;padding-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
      <div style="display:flex;align-items:center;gap:10px;">
        <img src="${escapeHTML(logoSrc)}" alt="Logo Bank PBS INBI" style="height:44px;width:auto;max-width:72px;object-fit:contain;flex-shrink:0;" onerror="this.style.display='none';">
        <div>
          <h2 style="margin:0;color:#0f766e;">PT BANK PBS INBI SYARIAH</h2>
          <div style="font-size:12px;color:#475569;">Laboratorium Perbankan Syariah — Institut Binamadani Indonesia (INBI-001)</div>
        </div>
      </div>
      <div style="text-align:right;"><span style="background:#0f766e;color:#fff;padding:4px 10px;border-radius:4px;font-size:12px;font-weight:700;">${escapeHTML(status)}</span><div style="font-size:11px;margin-top:4px;font-family:monospace;">${escapeHTML(docNo)}</div></div>
    </div>
    <h3 style="text-align:center;margin:16px 0;text-transform:uppercase;">${escapeHTML(title)}</h3>
    <table style="width:100%;font-size:13px;border-collapse:collapse;background:#f8fafc;border:1px solid #cbd5e1;">
      <tr><td style="padding:6px 8px;color:#475569;width:42%;">Waktu Cetak (WIB)</td><td style="padding:6px 8px;font-weight:700;">: ${formatWIB()}</td></tr>
      <tr><td style="padding:6px 8px;color:#475569;">Kelas / Petugas Meja</td><td style="padding:6px 8px;font-weight:700;">: Kelas ${escapeHTML(state.emp?.kelas || '-')} • ${escapeHTML(state.emp?.nama_petugas || '-')} (${escapeHTML(getEffectiveMeta().shortName)})</td></tr>
      <tr><td style="padding:6px 8px;color:#475569;">Nama Nasabah</td><td style="padding:6px 8px;font-weight:700;">: ${escapeHTML(customer)}</td></tr>
      <tr><td style="padding:6px 8px;color:#475569;">Rekening / Produk</td><td style="padding:6px 8px;font-weight:700;">: ${escapeHTML(account)} (${escapeHTML(product)})</td></tr>
      ${Number(amount) > 0 ? `<tr><td style="padding:6px 8px;color:#475569;">Nominal</td><td style="padding:6px 8px;font-weight:800;color:#0f766e;font-size:15px;">: ${formatRp(amount, currency)}</td></tr>` : ''}
      ${rowsHTML}
    </table>
    ${tblHTML}
    <div style="margin-top:36px;display:flex;justify-content:space-between;text-align:center;font-size:12px;">
      <div>Nasabah / Pemohon<br><br><br><strong>( ${escapeHTML(customer)} )</strong></div>
      <div>Validated by Core Banking INBI<br><br><br><strong>( ${escapeHTML(state.emp?.nama_petugas || 'Petugas')} )</strong></div>
    </div>
    <script>window.onload = () => setTimeout(() => window.print(), 250);</script>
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
  const errBox = $('#login-error');
  if (errBox) errBox.classList.add('hidden');

  const username = ($('#login-username')?.value || '').trim().toLowerCase();
  const password = ($('#login-password')?.value || '').trim();
  const kelas = ($('#login-kelas')?.value || '').trim().toUpperCase();
  const petugas = ($('#login-petugas')?.value || '').trim();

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
  $('#app-shell')?.classList.add('hidden');
  $('#login-screen')?.classList.remove('hidden');
}

function renderDeskSwitcherBar() {
  if (!state.emp) return;
  let bar = $('#dosen-switcher-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'dosen-switcher-bar';
    bar.style.cssText = 'background:#f1f5f9;border-bottom:2px solid #cbd5e1;padding:10px 14px;';
    bar.innerHTML = `<div id="dosen-active-demo-label" style="font-size:11.5px;font-weight:800;color:#0f766e;margin-bottom:6px;"></div><div id="dosen-role-buttons" style="display:flex;flex-wrap:wrap;gap:5px;"></div>`;
    const feedParent = $('#estafet-feed')?.parentElement;
    if (feedParent && feedParent.parentNode) feedParent.parentNode.insertBefore(bar, feedParent.nextSibling);
    else $('#view-container')?.parentNode?.insertBefore(bar, $('#view-container'));
  }

  bar.classList.remove('hidden');
  bar.style.display = 'block';
  const wrap = $('#dosen-role-buttons');
  if (!wrap) return;

  const cur = getEffectiveRoleKey();
  const meta = getEffectiveMeta();
  if ($('#dosen-active-demo-label')) $('#dosen-active-demo-label').textContent = `🔄 PINDAH MEJA ROLEPLAY (Aktif: ${meta.label} • ${getKelasLabel()}):`;

  const roles = ['cs', 'csspv', 'teller', 'tellerspv', 'funding', 'ao', 'analyst', 'financing', 'collection', 'bmgr', 'backoffice', 'boh', 'ico', 'bosm', 'bm', 'dosen'];
  wrap.innerHTML = roles.map((r) => `<button type="button" class="btn-d-sw" data-r="${r}" style="padding:5px 9px;border-radius:5px;font-size:11px;font-weight:700;cursor:pointer;background:${cur === r ? '#0f766e' : '#fff'};color:${cur === r ? '#fff' : '#1e293b'};border:1px solid ${cur === r ? '#0f766e' : '#cbd5e1'};">${ROLE_CONFIG[r].shortName}</button>`).join('');

  $$('.btn-d-sw', wrap).forEach((b) => b.addEventListener('click', async () => {
    state.emp.simulated_role = b.getAttribute('data-r');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.emp));
    state.lastQueueIds = new Set();
    applyWorkspaceUI();
    await refreshQueue(true);
    navigateTo(getEffectiveMeta().views.includes(state.activeView) ? state.activeView : 'dashboard');
    showToast(`Pindah ke meja: ${getEffectiveMeta().label}`, 'info');
  }));
}

function renderEstafetFeed(rows) {
  const feed = $('#estafet-feed');
  if (!feed) return;
  const list = rows || state.cache.approvals || [];
  const latest = list[0];
  const summaryText = latest
    ? `🔔 ${escapeHTML(latest.nama_petugas)} • ${escapeHTML(latest.description || latest.module_name)}`
    : 'Belum ada antrean berkas aktif.';

  const headerLine = `<div id="estafet-toggle-bar" role="button" tabindex="0" style="display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer;font-size:12px;font-weight:700;padding:2px 0;user-select:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
    <span style="overflow:hidden;text-overflow:ellipsis;">📡 ESTAFET (${list.length}): ${summaryText}</span>
    <span style="flex-shrink:0;">${state.estafetExpanded ? '▲ Tutup' : '▼ Semua'}</span>
  </div>`;

  if (!state.estafetExpanded) {
    feed.innerHTML = headerLine;
  } else {
    const itemsHTML = list.length
      ? list.map((r) => `<div style="padding:5px 0;border-top:1px solid rgba(148,163,184,0.25);font-size:12px;">🔔 <strong>${escapeHTML(r.nama_petugas)}</strong> • ${escapeHTML(r.description || r.module_name)} ${getStatusBadge(r.status)}</div>`).join('')
      : `<div style="padding:6px 0;border-top:1px solid rgba(148,163,184,0.25);font-size:12px;">Belum ada antrean berkas aktif.</div>`;
    feed.innerHTML = `${headerLine}<div style="margin-top:6px;max-height:170px;overflow-y:auto;">${itemsHTML}</div>`;
  }

  const toggleBtn = $('#estafet-toggle-bar', feed);
  if (toggleBtn) {
    const toggleFn = () => {
      state.estafetExpanded = !state.estafetExpanded;
      renderEstafetFeed(list);
    };
    toggleBtn.addEventListener('click', toggleFn);
    toggleBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleFn();
      }
    });
  }
}

function applyWorkspaceUI() {
  const meta = getEffectiveMeta();
  if ($('#sb-user-name')) $('#sb-user-name').textContent = `${state.emp.nama_petugas} (${state.emp.kelas})`;
  if ($('#sb-user-role')) $('#sb-user-role').textContent = meta.label;
  if ($('#sb-user-unit')) $('#sb-user-unit').textContent = `${meta.unit} • ${getKelasLabel()}`;
  $$('[data-view]').forEach((el) => { el.style.display = meta.views.includes(el.getAttribute('data-view')) ? '' : 'none'; });
  renderDeskSwitcherBar();
  renderEstafetFeed(state.cache.approvals);
}

function enterAppShell() {
  $('#login-screen')?.classList.add('hidden');
  $('#app-shell')?.classList.remove('hidden');
  applyWorkspaceUI();
  if (state.realtimeChannel) supabase.removeChannel(state.realtimeChannel);
  state.realtimeChannel = supabase.channel('inbi-live').on('postgres_changes', { event: '*', schema: 'public', table: 'approvals' }, () => { refreshQueue(false); if (['dashboard', 'approvals'].includes(state.activeView)) renderCurrentView(); }).subscribe();
  if (state.pollingTimer) clearInterval(state.pollingTimer);
  state.pollingTimer = setInterval(() => refreshQueue(false), 6000);
  refreshQueue(true);
  navigateTo('dashboard');
}

function navigateTo(v) {
  const meta = getEffectiveMeta();
  state.activeView = meta.views.includes(v) ? v : 'dashboard';
  $$('[data-view]').forEach((el) => el.classList.toggle('active', el.getAttribute('data-view') === state.activeView));
  renderCurrentView();
}

function filterQueueForActiveDesk(rows) {
  const meta = getEffectiveMeta();
  return rows.filter((r) => {
    const st = (r.status || '').toUpperCase();
    const mod = (r.module_name || '').toUpperCase();
    const matchDiv = meta.approvalModules.includes('ALL') || meta.approvalModules.some((m) => mod.includes(m));
    if (!matchDiv) return false;
    if (meta.group === 'BACKOFFICE') return st === 'LIVE';
    if (meta.group === 'CHECKER') return ['INAU', 'IHLD'].includes(st);
    if (meta.group === 'SUPERVISOR_ALL') return ['INAU', 'IHLD', 'LIVE'].includes(st);
    return false;
  });
}

async function refreshQueue(isInitial = false) {
  if (!state.emp) return;
  const { data } = await applyKelas(supabase.from('approvals').select('*').order('created_at', { ascending: false }));
  const rows = data || [];
  state.cache.approvals = rows;

  renderEstafetFeed(rows);

  const myQueue = filterQueueForActiveDesk(rows);
  const qCount = myQueue.length;
  const badge = $('#badge-approvals');
  if (badge) {
    badge.textContent = qCount;
    badge.style.display = qCount > 0 ? 'inline-block' : 'none';
  }

  const currentIds = new Set(myQueue.map((item) => String(item.id)));
  if (!isInitial) {
    const newlyArrived = myQueue.filter((item) => !state.lastQueueIds.has(String(item.id)));
    if (newlyArrived.length > 0) {
      const top = newlyArrived[0];
      showToast(`🔔 TUGAS MASUK KE MEJA ${getEffectiveMeta().shortName.toUpperCase()}: ${top.module_name} (${top.ref_no})!`, 'warning');
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    }
  }
  state.lastQueueIds = currentIds;
}

async function fetchAllData() {
  const [c, a, t, f, ap, p, cm, j, au] = await Promise.all([
    applyKelas(supabase.from('customers').select('*').order('created_at', { ascending: false })),
    applyKelas(supabase.from('accounts').select('*').order('created_at', { ascending: false })),
    applyKelas(supabase.from('transactions').select('*').order('created_at', { ascending: false })),
    applyKelas(supabase.from('financing').select('*').order('created_at', { ascending: false })),
    applyKelas(supabase.from('approvals').select('*').order('created_at', { ascending: false })),
    applyKelas(supabase.from('payments').select('*').order('created_at', { ascending: false })),
    applyKelas(supabase.from('complaints').select('*').order('created_at', { ascending: false })),
    applyKelas(supabase.from('journal_entries').select('*').order('created_at', { ascending: false })),
    applyKelas(supabase.from('audit_log').select('*').order('created_at', { ascending: false }).limit(80))
  ]);
  state.cache = { customers: c.data || [], accounts: a.data || [], transactions: t.data || [], financing: f.data || [], approvals: ap.data || [], payments: p.data || [], complaints: cm.data || [], journals: j.data || [], audits: au.data || [] };
}

async function renderCurrentView() {
  const box = $('#view-container');
  if (!box) return;
  box.innerHTML = `<div style="padding:30px;text-align:center;color:#64748b;">Memuat layar kerja ${escapeHTML(getKelasLabel())}...</div>`;
  await fetchAllData();
  const map = { dashboard: renderDashboard, approvals: renderApprovals, 'cif-accounts': renderCifAccounts, 'teller-transfer': renderTellerTransfer, 'payment-qris': renderPaymentQris, 'card-sdb': renderCardSdb, financing: renderFinancing, 'wealth-ziswaf': renderWealthZiswaf, 'accounting-reports': renderAccounting, 'audit-trail': renderAuditTrail };
  (map[state.activeView] || renderDashboard)(box);
}

function renderDashboard(box) {
  const { customers, accounts, financing, approvals, transactions } = state.cache;
  const meta = getEffectiveMeta();
  const liveAcc = accounts.filter((a) => ['LIVE', 'COMPLETED'].includes((a.status || '').toUpperCase()));
  const dpkIDR = liveAcc.filter((a) => (a.currency || 'IDR') === 'IDR').reduce((s, a) => s + Number(a.balance || 0), 0);
  const finLive = financing.filter((f) => ['LIVE', 'COMPLETED'].includes((f.status || '').toUpperCase())).reduce((s, f) => s + Number(f.principal_amount || 0), 0);
  const myPending = filterQueueForActiveDesk(approvals).length;

  box.innerHTML = `
    <div style="background:#f0fdfa;border-left:4px solid #0d9488;padding:12px 14px;border-radius:8px;margin-bottom:16px;font-size:13px;">
      <strong style="color:#0f766e;">MEJA AKTIF: ${escapeHTML(meta.label)}</strong> — ${escapeHTML(meta.jobDesc)}
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:20px;">
      <div style="background:#fff;padding:14px;border-radius:8px;border:1px solid #e2e8f0;border-left:4px solid #0284c7;"><div style="font-size:11px;color:#64748b;">TOTAL NASABAH (CIF)</div><div style="font-size:18px;font-weight:800;">${customers.length} Nasabah</div></div>
      <div style="background:#fff;padding:14px;border-radius:8px;border:1px solid #e2e8f0;border-left:4px solid #0d9488;"><div style="font-size:11px;color:#64748b;">TOTAL DPK AKTIF (IDR)</div><div style="font-size:18px;font-weight:800;">${formatIDR(dpkIDR)}</div></div>
      <div style="background:#fff;padding:14px;border-radius:8px;border:1px solid #e2e8f0;border-left:4px solid #d97706;"><div style="font-size:11px;color:#64748b;">PEMBIAYAAN LIVE</div><div style="font-size:18px;font-weight:800;">${formatIDR(finLive)}</div></div>
      <div style="background:#fff;padding:14px;border-radius:8px;border:1px solid #e2e8f0;border-left:4px solid #dc2626;"><div style="font-size:11px;color:#64748b;">TUGAS DI MEJA INI</div><div style="font-size:18px;font-weight:800;color:#dc2626;">${myPending} Berkas</div></div>
    </div>
    <div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;overflow-x:auto;">
      <h3 style="margin:0 0 10px;font-size:15px;">Mutasi Transaksi Terakhir (${escapeHTML(getKelasLabel())})</h3>
      <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
        <thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;"><th style="padding:8px;">Ref</th><th style="padding:8px;">Layanan</th><th style="padding:8px;">Rekening</th><th style="padding:8px;">Nominal</th><th style="padding:8px;">Status</th><th style="padding:8px;">Cetak</th></tr></thead>
        <tbody>${transactions.slice(0, 15).map((t) => `<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;font-family:monospace;">${escapeHTML(t.ref_no)}</td><td style="padding:8px;">${escapeHTML(t.trx_type)}</td><td style="padding:8px;">${escapeHTML(t.account_number)}</td><td style="padding:8px;font-weight:700;">${formatRp(t.amount, t.currency)}</td><td style="padding:8px;">${getStatusBadge(t.status)}</td><td style="padding:8px;"><button class="btn-pr-t" data-id="${t.id}" style="padding:3px 8px;background:#0f766e;color:#fff;border:none;border-radius:4px;cursor:pointer;">Resi</button></td></tr>`).join('') || '<tr><td colspan="6" style="padding:14px;text-align:center;color:#94a3b8;">Belum ada transaksi.</td></tr>'}</tbody>
      </table>
    </div>`;
  $$('.btn-pr-t', box).forEach((b) => b.addEventListener('click', () => {
    const t = state.cache.transactions.find((x) => String(x.id) === b.getAttribute('data-id'));
    if (t) printDocumentWindow({ title: 'RESI TRANSAKSI TELLER & TRANSFER', docNo: t.ref_no, status: t.status, customer: t.customer_name || '-', account: t.account_number, product: t.trx_type, amount: t.amount, currency: t.currency, rows: [{ label: 'Tujuan', value: t.target_account || '-' }, { label: 'Keterangan', value: t.note || '-' }] });
  }));
}

function renderApprovals(box) {
  const { approvals } = state.cache;
  const meta = getEffectiveMeta();
  box.innerHTML = `<div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;overflow-x:auto;">
    <h3 style="margin:0 0 12px;font-size:16px;">Antrean Otorisasi & Settlement (${escapeHTML(meta.label)})</h3>
    <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
      <thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;"><th style="padding:8px;">Ref / Divisi</th><th style="padding:8px;">Uraian</th><th style="padding:8px;">Nominal</th><th style="padding:8px;">Maker</th><th style="padding:8px;">Status</th><th style="padding:8px;">Aksi Otorisasi</th></tr></thead>
      <tbody>${approvals.map((app) => {
        const st = (app.status || 'INAU').toUpperCase();
        const mod = (app.module_name || '').toUpperCase();
        const amt = Number(app.amount) || 0;
        const matchDiv = meta.approvalModules.includes('ALL') || meta.approvalModules.some((m) => mod.includes(m));
        const canCheck = matchDiv && amt <= meta.maxLimit && ['CHECKER', 'SUPERVISOR_ALL'].includes(meta.group) && ['INAU', 'IHLD'].includes(st);
        const canBO = matchDiv && ['BACKOFFICE', 'SUPERVISOR_ALL'].includes(meta.group) && st === 'LIVE';
        return `<tr style="border-bottom:1px solid #f1f5f9;${matchDiv && ['INAU', 'IHLD', 'LIVE'].includes(st) ? 'background:#fffbeb;' : ''}"><td style="padding:8px;"><strong>${escapeHTML(app.ref_no)}</strong><br><span style="font-size:11px;color:#0f766e;">${escapeHTML(app.module_name)}</span></td><td style="padding:8px;">${escapeHTML(app.description)}</td><td style="padding:8px;font-weight:700;">${formatIDR(amt)}</td><td style="padding:8px;">${escapeHTML(app.nama_petugas)}</td><td style="padding:8px;">${getStatusBadge(st)}</td><td style="padding:8px;">
          ${canCheck ? `<button class="btn-ap" data-id="${app.id}" data-act="APPROVE_LIVE" style="padding:4px 7px;background:#16a34a;color:#fff;border:none;border-radius:4px;cursor:pointer;margin-right:3px;">APPROVE</button><button class="btn-ap" data-id="${app.id}" data-act="REJECT" style="padding:4px 7px;background:#dc2626;color:#fff;border:none;border-radius:4px;cursor:pointer;">REJECT</button>` : ''}
          ${canBO ? `<button class="btn-ap" data-id="${app.id}" data-act="COMPLETE_BO" style="padding:4px 8px;background:#1d4ed8;color:#fff;border:none;border-radius:4px;cursor:pointer;">COMPLETE BO</button>` : ''}
          ${!canCheck && !canBO ? `<span style="font-size:11px;color:#64748b;">${app.checker_name ? 'Oleh: ' + escapeHTML(app.checker_name) : 'Menunggu Meja Terkait'}</span>` : ''}
        </td></tr>`;
      }).join('') || '<tr><td colspan="6" style="padding:14px;text-align:center;color:#94a3b8;">Antrean kosong.</td></tr>'}</tbody>
    </table></div>`;

  $$('.btn-ap', box).forEach((b) => b.addEventListener('click', async () => {
    const app = state.cache.approvals.find((x) => String(x.id) === b.getAttribute('data-id'));
    const act = b.getAttribute('data-act');
    if (!app) return;
    const nextSt = { APPROVE_LIVE: 'LIVE', REJECT: 'REJECTED', COMPLETE_BO: 'COMPLETED' }[act] || 'LIVE';
    const checkerTag = `${state.emp.nama_petugas} [${getEffectiveMeta().shortName}]`;

    const { error: errUp } = await safeUpdate('approvals', app.id, { status: nextSt, checker_username: getEffectiveRoleKey(), checker_name: checkerTag });
    if (errUp) { showToast(`Gagal otorisasi: ${errUp.message}`, 'error'); return; }

    if (app.target_table && app.record_id) {
      await safeUpdate(app.target_table, app.record_id, { status: nextSt, approved_by: checkerTag, checker_username: getEffectiveRoleKey() });
    }

    if (act === 'APPROVE_LIVE' && app.target_table === 'transactions') {
      const trx = state.cache.transactions.find((t) => String(t.id) === String(app.record_id));
      const src = trx ? state.cache.accounts.find((a) => a.account_number === trx.account_number) : null;
      const dst = trx?.target_account ? state.cache.accounts.find((a) => a.account_number === trx.target_account) : null;
      const amt = Number(trx?.amount || 0);
      if (trx && src) {
        if (trx.trx_type === 'SETOR_TUNAI') {
          await safeUpdate('accounts', src.id, { balance: Number(src.balance) + amt });
          await postJournal({ refNo: trx.ref_no, description: `Setor Tunai ${src.account_number}`, debitAccount: '10101 - Kas Teller INBI', creditAccount: `20101 - Simpanan (${src.account_number})`, amount: amt, currency: trx.currency });
        } else {
          await safeUpdate('accounts', src.id, { balance: Math.max(0, Number(src.balance) - amt) });
          if (dst) await safeUpdate('accounts', dst.id, { balance: Number(dst.balance) + amt });
          await postJournal({ refNo: trx.ref_no, description: `${trx.trx_type} ${src.account_number}`, debitAccount: `20101 - Simpanan (${src.account_number})`, creditAccount: dst ? `20102 - Simpanan (${dst.account_number})` : '10101 - Kas / Kliring BI', amount: amt, currency: trx.currency });
        }
      }
    }

    if (act === 'APPROVE_LIVE' && app.target_table === 'financing') {
      const fin = state.cache.financing.find((f) => String(f.id) === String(app.record_id));
      const acc = fin ? state.cache.accounts.find((a) => a.account_number === fin.account_number) : null;
      if (fin && acc) {
        await safeUpdate('accounts', acc.id, { balance: Number(acc.balance) + Number(fin.principal_amount) });
        await postJournal({ refNo: fin.contract_no, description: `Pencairan ${fin.akad} a.n ${fin.customer_name}`, debitAccount: `10401 - Pembiayaan ${fin.akad}`, creditAccount: `20101 - Rekening (${fin.account_number})`, amount: fin.principal_amount });
      }
    }

    await writeAudit(act, 'APPROVALS', app.ref_no, `Otorisasi oleh ${checkerTag} -> ${nextSt}`);
    showToast(`Otorisasi berhasil: ${app.ref_no} (${nextSt})`, 'success');
    await refreshQueue(true);
    renderCurrentView();
  }));
}

function renderCifAccounts(box) {
  const { customers, accounts } = state.cache;
  box.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-bottom:20px;">
      <div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;">
        <h3 style="margin:0 0 10px;font-size:15px;color:#0f766e;">1. Registrasi CIF & Data KYC Nasabah</h3>
        <form id="f-cif" style="display:flex;flex-direction:column;gap:8px;">
          <input id="c-name" required placeholder="Nama Lengkap Sesuai e-KTP" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
          <input id="c-mother" required placeholder="Nama Gadis Ibu Kandung (Wajib KYC)" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;background:#f0fdfa;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <input id="c-nik" required maxlength="16" placeholder="NIK / NPWP (16 Digit)" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
            <input id="c-dob" required placeholder="Tempat, Tgl Lahir (cth: Depok, 12-05-2004)" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <input id="c-phone" required placeholder="No. HP / WA (08...)" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
            <select id="c-marital" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;"><option>Belum Kawin</option><option>Kawin</option><option>Cerai Hidup/Mati</option></select>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <input id="c-job" required placeholder="Pekerjaan (cth: Mahasiswa / Karyawan)" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
            <select id="c-source" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;"><option>Sumber Dana: Gaji / Usaha</option><option>Sumber Dana: Orang Tua / Beasiswa</option><option>Sumber Dana: Hasil Investasi</option></select>
          </div>
          <select id="c-slik" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;"><option>SLIK OJK: Kol 1 - Lancar</option><option>SLIK OJK: Kol 2 - Dalam Perhatian Khusus</option><option>SLIK OJK: Kol 5 - Macet</option></select>
          <input id="c-addr" required placeholder="Alamat Lengkap Domisili" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
          <button type="submit" style="padding:10px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Simpan CIF Nasabah</button>
        </form>
      </div>
      <div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;">
        <h3 style="margin:0 0 10px;font-size:15px;color:#0369a1;">2. Pembukaan Rekening Tabungan / Deposito</h3>
        <form id="f-acc" style="display:flex;flex-direction:column;gap:8px;">
          <label style="font-size:12px;font-weight:700;color:#475569;">Pilih CIF Nasabah Terdaftar (${customers.length} CIF):</label>
          <select id="a-cif" required style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
            <option value="">-- Pilih CIF Nasabah --</option>
            ${customers.map((c) => `<option value="${escapeHTML(getCifVal(c))}">${escapeHTML(getCifVal(c))} - ${escapeHTML(getCustName(c))} (NIK: ${escapeHTML(getCustNik(c))})</option>`).join('')}
          </select>
          <label style="font-size:12px;font-weight:700;color:#475569;">Pilih Produk Simpanan Syariah:</label>
          <select id="a-prod" required style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">${SAVINGS_PRODUCTS.map((p) => `<option value="${escapeHTML(p.label)}">${escapeHTML(p.label)}</option>`).join('')}</select>
          <label style="font-size:12px;font-weight:700;color:#475569;">Setoran Awal (IDR / USD):</label>
          <input type="number" id="a-dep" required value="100000" min="20000" placeholder="Setoran Awal" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
          <button type="submit" style="padding:10px;background:#0369a1;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Buka Rekening (Kirim INAU ke CS SPV)</button>
        </form>
        <div style="margin-top:16px;border-top:1px solid #e2e8f0;padding-top:10px;">
          <div style="font-size:12px;font-weight:700;color:#0f766e;margin-bottom:6px;">Data Master CIF Nasabah (${customers.length}):</div>
          <div style="max-height:170px;overflow-y:auto;font-size:12px;">
            ${customers.map((c) => `<div style="padding:6px;border-bottom:1px solid #f1f5f9;"><strong>${escapeHTML(getCifVal(c))}</strong> • ${escapeHTML(getCustName(c))}<br><span style="color:#64748b;">NIK: ${escapeHTML(getCustNik(c))} | HP: ${escapeHTML(c.phone || '-')}</span></div>`).join('') || '<div style="color:#94a3b8;">Belum ada CIF. Isi form di sebelah kiri dulu.</div>'}
          </div>
        </div>
      </div>
    </div>
    <div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;overflow-x:auto;">
      <h3 style="margin:0 0 10px;font-size:15px;">Daftar Rekening Nasabah INBI (${accounts.length} Rekening)</h3>
      <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
        <thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;"><th style="padding:8px;">No. Rek</th><th style="padding:8px;">Nasabah / CIF</th><th style="padding:8px;">Produk</th><th style="padding:8px;">Saldo</th><th style="padding:8px;">Status</th><th style="padding:8px;">Aksi</th></tr></thead>
        <tbody>${accounts.map((a) => `<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;font-family:monospace;font-weight:700;">${escapeHTML(a.account_number)}</td><td style="padding:8px;"><strong>${escapeHTML(a.customer_name)}</strong><br><span style="font-size:11px;color:#64748b;">${escapeHTML(getAccCif(a))}</span></td><td style="padding:8px;">${escapeHTML(a.akad)}</td><td style="padding:8px;font-weight:700;color:#0f766e;">${formatRp(a.balance, a.currency)}</td><td style="padding:8px;">${getStatusBadge(a.status)}</td><td style="padding:8px;"><button class="btn-rk" data-acc="${escapeHTML(a.account_number)}" style="padding:3px 8px;background:#1e293b;color:#fff;border:none;border-radius:4px;cursor:pointer;">Cetak</button></td></tr>`).join('') || '<tr><td colspan="6" style="padding:14px;text-align:center;color:#94a3b8;">Belum ada rekening.</td></tr>'}</tbody>
      </table>
    </div>`;

  $('#f-cif')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cifVal = generateCIF();
    const nikVal = $('#c-nik').value.trim();
    const full_name = $('#c-name').value.trim();
    const mother_name = $('#c-mother').value.trim();
    const dob = $('#c-dob').value.trim();
    const marital = $('#c-marital').value;
    const job = $('#c-job').value.trim();
    const source = $('#c-source').value;
    const addr = $('#c-addr').value.trim();
    const fullSummary = `${addr} | Ibu Kandung: ${mother_name} | TTL: ${dob} | Status: ${marital} | Pekerjaan: ${job} | ${source}`;

    const cifPayload = {
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      cif: cifVal,
      cif_no: cifVal,
      full_name,
      name: full_name,
      mother_name,
      ibu_kandung: mother_name,
      nik_simulasi: nikVal,
      nik: nikVal,
      phone: $('#c-phone').value.trim(),
      birth_info: dob,
      marital_status: marital,
      occupation: job,
      fund_source: source,
      address: fullSummary,
      alamat: fullSummary,
      slik_status: $('#c-slik').value,
      status: 'LIVE',
      created_at: new Date().toISOString()
    };

    const { error } = await safeInsert('customers', cifPayload, false);
    if (error) {
      showToast(`Gagal simpan CIF: ${error.message}`, 'error');
      return;
    }
    await writeAudit('CREATE_CIF', 'CIF', cifVal, `CIF baru a.n ${full_name} (Ibu: ${mother_name})`);
    showToast(`CIF ${cifVal} (${full_name}) berhasil disimpan! Silakan pilih di menu Pembukaan Rekening.`, 'success');
    renderCurrentView();
  });

  $('#f-acc')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const selectedCif = $('#a-cif').value;
    const cust = state.cache.customers.find((c) => getCifVal(c) === selectedCif);
    if (!cust) { showToast('Pilih CIF nasabah terlebih dahulu!', 'warning'); return; }
    const custName = getCustName(cust);
    const akad = $('#a-prod').value;
    const spec = SAVINGS_PRODUCTS.find((p) => p.label === akad) || SAVINGS_PRODUCTS[0];
    const dep = Number($('#a-dep').value) || 0;
    const accNo = generateAccNo(akad);

    const accPayload = {
      kelas: state.emp.kelas,
      nama_petugas: state.emp.nama_petugas,
      cif: selectedCif,
      cif_no: selectedCif,
      customer_name: custName,
      account_number: accNo,
      akad,
      nisbah_info: spec.nisbah,
      currency: spec.currency,
      balance: dep,
      status: 'INAU',
      created_at: new Date().toISOString()
    };
    const { data: row, error: errAcc } = await safeInsert('accounts', accPayload, true);
    if (errAcc) {
      showToast(`Gagal buka rekening: ${errAcc.message}`, 'error');
      return;
    }

    const appPayload = {
      kelas: state.emp.kelas,
      nama_petugas: `${state.emp.nama_petugas} [${getEffectiveMeta().shortName}]`,
      ref_no: accNo,
      module_name: 'PEMBUKAAN REKENING',
      target_table: 'accounts',
      record_id: String(row?.id || accNo),
      description: `Buka Rek ${akad} a.n ${custName}`,
      amount: dep,
      status: 'INAU',
      created_at: new Date().toISOString()
    };
    const { error: errApp } = await safeInsert('approvals', appPayload, false);
    if (errApp) {
      showToast(`Rekening dibuat, tapi gagal masuk antrean otorisasi: ${errApp.message}`, 'error');
      return;
    }

    if (dep > 0) await postJournal({ refNo: accNo, description: `Setoran Awal ${accNo}`, debitAccount: '10101 - Kas Teller INBI', creditAccount: `20101 - Simpanan (${accNo})`, amount: dep, currency: spec.currency });
    showToast(`Rekening ${accNo} terbit (INAU) & masuk ke meja CS SPV!`, 'success');
    await refreshQueue(true);
    renderCurrentView();
  });

  $$('.btn-rk', box).forEach((b) => b.addEventListener('click', () => {
    const a = state.cache.accounts.find((x) => x.account_number === b.getAttribute('data-acc'));
    const c = a ? state.cache.customers.find((x) => getCifVal(x) === getAccCif(a)) : null;
    if (a) printDocumentWindow({ title: 'BUKTI KEPEMILIKAN REKENING / REKENING KORAN', docNo: a.account_number, status: a.status, customer: a.customer_name, account: a.account_number, product: a.akad, amount: a.balance, currency: a.currency, rows: [{ label: 'Nomor CIF', value: getAccCif(a) }, { label: 'NIK / KYC', value: `${getCustNik(c)} | ${c?.mother_name || c?.ibu_kandung || c?.address || c?.alamat || '-'}` }, { label: 'Ketentuan Nisbah', value: a.nisbah_info || '-' }] });
  }));
}

function renderTellerTransfer(box) {
  const { accounts, transactions } = state.cache;
  box.innerHTML = `
    <div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;margin-bottom:20px;">
      <h3 style="margin:0 0 12px;font-size:16px;color:#0f766e;">Transaksi Kas Teller & Transfer Antarbank</h3>
      <form id="f-trx" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
        <select id="t-type" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;"><option value="SETOR_TUNAI">Setor Tunai</option><option value="TARIK_TUNAI">Tarik Tunai (Min Sisa Rp 50rb)</option><option value="OVERBOOKING">Overbooking Sesama INBI</option><option value="BI_FAST">Transfer BI-FAST (Maks Rp 250 Jt)</option><option value="RTGS">Transfer BI-RTGS (Min Rp 100 Jt)</option></select>
        <select id="t-src" required style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;"><option value="">-- Pilih Rekening Aktif (LIVE) --</option>${accounts.filter((a) => ['LIVE', 'COMPLETED'].includes((a.status || '').toUpperCase())).map((a) => `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)} (${formatRp(a.balance, a.currency)})</option>`).join('')}</select>
        <input id="t-dst" placeholder="Rekening Tujuan (jika transfer)" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
        <input type="number" id="t-amt" required min="10000" placeholder="Nominal" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
        <input id="t-note" required placeholder="Berita / Keterangan" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
        <button type="submit" style="padding:9px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Eksekusi (Kirim INAU ke Teller SPV)</button>
      </form>
    </div>
    <div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;overflow-x:auto;">
      <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
        <thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;"><th style="padding:8px;">Ref</th><th style="padding:8px;">Jenis</th><th style="padding:8px;">Rekening</th><th style="padding:8px;">Nominal</th><th style="padding:8px;">Status</th></tr></thead>
        <tbody>${transactions.map((t) => `<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;font-family:monospace;">${escapeHTML(t.ref_no)}</td><td style="padding:8px;">${escapeHTML(t.trx_type)}</td><td style="padding:8px;">${escapeHTML(t.account_number)}</td><td style="padding:8px;font-weight:700;">${formatRp(t.amount, t.currency)}</td><td style="padding:8px;">${getStatusBadge(t.status)}</td></tr>`).join('')}</tbody>
      </table>
    </div>`;

  $('#f-trx')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const trxType = $('#t-type').value;
    const accNo = $('#t-src').value;
    const amt = Number($('#t-amt').value) || 0;
    const src = state.cache.accounts.find((a) => a.account_number === accNo);
    if (!src) return;
    if (trxType === 'TARIK_TUNAI' && (Number(src.balance) - amt) < 50000) { showToast('Saldo mengendap minimal Rp 50.000!', 'error'); return; }
    if (trxType !== 'SETOR_TUNAI' && amt > Number(src.balance)) { showToast('Saldo tidak mencukupi!', 'error'); return; }
    const refNo = generateRefNo('TRX');

    const trxPayload = { kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, ref_no: refNo, trx_type: trxType, account_number: accNo, customer_name: src.customer_name, target_account: $('#t-dst').value.trim() || null, amount: amt, currency: src.currency || 'IDR', note: $('#t-note').value.trim(), status: 'INAU', created_at: new Date().toISOString() };
    const { data: row, error } = await safeInsert('transactions', trxPayload, true);
    if (error) { showToast(`Gagal simpan transaksi: ${error.message}`, 'error'); return; }

    const appPayload = { kelas: state.emp.kelas, nama_petugas: `${state.emp.nama_petugas} [${getEffectiveMeta().shortName}]`, ref_no: refNo, module_name: `TELLER - ${trxType}`, target_table: 'transactions', record_id: String(row.id), description: `${trxType} Rek ${accNo} (${src.customer_name})`, amount: amt, status: 'INAU', created_at: new Date().toISOString() };
    await safeInsert('approvals', appPayload, false);
    showToast(`Transaksi ${refNo} dikirim ke meja Teller SPV!`, 'success');
    await refreshQueue(true);
    renderCurrentView();
  });
}

function renderPaymentQris(box) {
  const { accounts, payments } = state.cache;
  box.innerHTML = `<div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;margin-bottom:16px;">
    <h3 style="margin:0 0 12px;font-size:16px;">INBI QRIS, Virtual Account UKT & PPOB</h3>
    <form id="f-pay" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
      <select id="p-ch" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;"><option value="INBI_QRIS">INBI QRIS Merchant</option><option value="VA_UKT_INBI">Virtual Account UKT INBI</option><option value="PPOB_PLN_PDAM">PPOB PLN / PDAM / BPJS</option></select>
      <select id="p-acc" required style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;"><option value="">-- Pilih Rekening Aktif --</option>${accounts.filter((a) => ['LIVE', 'COMPLETED'].includes((a.status || '').toUpperCase())).map((a) => `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)}</option>`).join('')}</select>
      <input id="p-id" required placeholder="Nomor VA / ID Pelanggan" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
      <input type="number" id="p-amt" required min="1000" placeholder="Nominal" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
      <button type="submit" style="padding:9px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Bayar Sekarang</button>
    </form></div>
    <div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;">${payments.map((p) => `<div style="padding:6px 0;border-bottom:1px solid #f1f5f9;font-size:13px;"><strong>${escapeHTML(p.ref_no)}</strong> • ${escapeHTML(p.channel)} (${escapeHTML(p.biller_id)}) • <strong>${formatIDR(p.amount)}</strong></div>`).join('') || 'Belum ada pembayaran digital.'}</div>`;
  $('#f-pay')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const acc = state.cache.accounts.find((a) => a.account_number === $('#p-acc').value);
    const amt = Number($('#p-amt').value) || 0;
    if (!acc || amt > Number(acc.balance)) { showToast('Saldo tidak cukup!', 'error'); return; }
    const refNo = generateRefNo('PAY');
    await safeUpdate('accounts', acc.id, { balance: Number(acc.balance) - amt });
    await safeInsert('payments', { kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, ref_no: refNo, channel: $('#p-ch').value, account_number: acc.account_number, biller_id: $('#p-id').value.trim(), amount: amt, status: 'LIVE', created_at: new Date().toISOString() }, false);
    await postJournal({ refNo, description: `Pembayaran ${$('#p-ch').value}`, debitAccount: `20101 - Simpanan (${acc.account_number})`, creditAccount: '20301 - Titipan QRIS/VA INBI', amount: amt });
    showToast(`Pembayaran ${refNo} berhasil!`, 'success');
    renderCurrentView();
  });
}

function renderCardSdb(box) {
  const { customers, complaints } = state.cache;
  box.innerHTML = `<div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;margin-bottom:16px;">
    <h3 style="margin:0 0 12px;font-size:16px;">Layanan Kartu ATM INBI, SDB & Tiket Pengaduan</h3>
    <form id="f-cmp" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
      <select id="cm-name" required style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
        <option value="">-- Pilih Nasabah (CIF) --</option>
        ${customers.map((c) => `<option value="${escapeHTML(getCustName(c))}">${escapeHTML(getCifVal(c))} - ${escapeHTML(getCustName(c))}</option>`).join('')}
      </select>
      <select id="cm-cat" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;"><option value="KARTU_ATM_INBI">Penerbitan / Blokir Kartu ATM INBI</option><option value="SEWA_SDB">Sewa Safe Deposit Box (SDB)</option><option value="KOMPLAIN_TRANSAKSI">Komplain Transaksi / QRIS</option></select>
      <input id="cm-desc" required placeholder="Detail Permohonan / Nomor Kartu" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
      <button type="submit" style="padding:9px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Simpan Layanan / Tiket</button>
    </form></div>
    <div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;">${complaints.map((c) => `<div style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px;"><strong>${escapeHTML(c.ticket_no)}</strong> • ${escapeHTML(c.customer_name)} (${escapeHTML(c.category)}) — ${escapeHTML(c.description)} ${getStatusBadge(c.status)}</div>`).join('') || 'Belum ada tiket.'}</div>`;
  $('#f-cmp')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tkt = generateRefNo('TKT');
    await safeInsert('complaints', { kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, ticket_no: tkt, customer_name: $('#cm-name').value.trim(), category: $('#cm-cat').value, description: $('#cm-desc').value.trim(), status: 'OPEN', created_at: new Date().toISOString() }, false);
    showToast(`Tiket ${tkt} berhasil dibuat!`, 'success');
    renderCurrentView();
  });
}

function renderFinancing(box) {
  const { accounts, financing } = state.cache;
  box.innerHTML = `<div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;margin-bottom:16px;">
    <h3 style="margin:0 0 12px;font-size:16px;color:#0f766e;">Pengajuan Pembiayaan Syariah INBI</h3>
    <form id="f-fin" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
      <select id="fn-acc" required style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;"><option value="">-- Rekening Pencairan (LIVE) --</option>${accounts.filter((a) => ['LIVE', 'COMPLETED'].includes((a.status || '').toUpperCase())).map((a) => `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)}</option>`).join('')}</select>
      <select id="fn-akad" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;"><option>INBI Griya Hasanah (Murabahah)</option><option>INBI KUR Syariah UMKM</option><option>INBI Modal Kerja (Musyarakah)</option><option>INBI Investasi (Mudharabah)</option></select>
      <input type="number" id="fn-amt" required min="1000000" value="25000000" placeholder="Plafon Pokok" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
      <input type="number" id="fn-ten" required min="1" max="120" value="12" placeholder="Tenor (Bulan)" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
      <input id="fn-pur" required placeholder="Tujuan & Agunan Pembiayaan" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
      <button type="submit" style="padding:9px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Ajukan Pembiayaan (Kirim INAU ke Analyst)</button>
    </form></div>
    <div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;overflow-x:auto;">
      <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
        <thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;"><th style="padding:8px;">No. Akad</th><th style="padding:8px;">Nasabah</th><th style="padding:8px;">Skema</th><th style="padding:8px;">Plafon</th><th style="padding:8px;">Sisa</th><th style="padding:8px;">Status</th><th style="padding:8px;">Aksi</th></tr></thead>
        <tbody>${financing.map((f) => `<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;font-family:monospace;">${escapeHTML(f.contract_no)}</td><td style="padding:8px;">${escapeHTML(f.customer_name)}</td><td style="padding:8px;">${escapeHTML(f.akad)}</td><td style="padding:8px;">${formatIDR(f.principal_amount)}</td><td style="padding:8px;font-weight:700;">${formatIDR(f.remaining_balance ?? f.total_repayment)}</td><td style="padding:8px;">${getStatusBadge(f.status)}</td><td style="padding:8px;"><button class="btn-sp3" data-id="${f.id}" style="padding:3px 7px;background:#1e293b;color:#fff;border:none;border-radius:4px;cursor:pointer;margin-right:4px;">SP3</button><button class="btn-ang" data-id="${f.id}" style="padding:3px 7px;background:#0d9488;color:#fff;border:none;border-radius:4px;cursor:pointer;">Angsuran</button></td></tr>`).join('') || '<tr><td colspan="7" style="padding:14px;text-align:center;color:#94a3b8;">Belum ada pembiayaan.</td></tr>'}</tbody>
      </table>
    </div>`;

  $('#f-fin')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const acc = state.cache.accounts.find((a) => a.account_number === $('#fn-acc').value);
    if (!acc) return;
    const p = Number($('#fn-amt').value) || 0;
    const t = Number($('#fn-ten').value) || 12;
    const margin = Math.round(p * 0.08 * (t / 12));
    const tot = p + margin;
    const inst = Math.round(tot / t);
    const cNo = generateRefNo('FIN');

    const finPayload = { kelas: state.emp.kelas, nama_petugas: state.emp.nama_petugas, contract_no: cNo, account_number: acc.account_number, customer_name: acc.customer_name, akad: $('#fn-akad').value, principal_amount: p, margin_amount: margin, total_repayment: tot, monthly_installment: inst, tenor_months: t, remaining_balance: tot, purpose: $('#fn-pur').value.trim(), status: 'INAU', created_at: new Date().toISOString() };
    const { data: row, error } = await safeInsert('financing', finPayload, true);
    if (error) { showToast(`Gagal ajukan pembiayaan: ${error.message}`, 'error'); return; }

    const appPayload = { kelas: state.emp.kelas, nama_petugas: `${state.emp.nama_petugas} [${getEffectiveMeta().shortName}]`, ref_no: cNo, module_name: 'PEMBIAYAAN SYARIAH', target_table: 'financing', record_id: String(row?.id || cNo), description: `Pembiayaan ${$('#fn-akad').value} a.n ${acc.customer_name}`, amount: p, status: 'INAU', created_at: new Date().toISOString() };
    await safeInsert('approvals', appPayload, false);
    showToast(`Pengajuan ${cNo} dikirim ke meja Financing Analyst!`, 'success');
    await refreshQueue(true);
    renderCurrentView();
  });

  $$('.btn-sp3', box).forEach((b) => b.addEventListener('click', () => {
    const f = state.cache.financing.find((x) => String(x.id) === b.getAttribute('data-id'));
    if (f) printDocumentWindow({ title: 'SURAT PERSETUJUAN PRINSIP PEMBIAYAAN (SP3)', docNo: f.contract_no, status: f.status, customer: f.customer_name, account: f.account_number, product: f.akad, amount: f.principal_amount, rows: [{ label: 'Margin Syariah', value: formatIDR(f.margin_amount) }, { label: 'Total Kewajiban', value: formatIDR(f.total_repayment) }, { label: 'Angsuran / Bulan', value: `${formatIDR(f.monthly_installment)} (${f.tenor_months} bln)` }] });
  }));

  $$('.btn-ang', box).forEach((b) => b.addEventListener('click', async () => {
    const f = state.cache.financing.find((x) => String(x.id) === b.getAttribute('data-id'));
    if (!f) return;
    const rem = Number(f.remaining_balance ?? f.total_repayment);
    if (rem <= 0) { showToast('Pembiayaan sudah lunas!', 'info'); return; }
    const pay = Math.min(Number(f.monthly_installment), rem);
    const nextRem = Math.max(0, rem - pay);
    await safeUpdate('financing', f.id, { remaining_balance: nextRem, status: nextRem === 0 ? 'COMPLETED' : f.status });
    await postJournal({ refNo: generateRefNo('ANG'), description: `Angsuran ${f.contract_no}`, debitAccount: '10101 - Kas / Rekening Nasabah', creditAccount: `10401 - Piutang ${f.akad}`, amount: pay });
    showToast(`Angsuran ${formatIDR(pay)} terbayar. Sisa: ${formatIDR(nextRem)}`, 'success');
    renderCurrentView();
  }));
}

function renderWealthZiswaf(box) {
  const { accounts } = state.cache;
  box.innerHTML = `<div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;">
    <h3 style="margin:0 0 12px;font-size:16px;color:#0f766e;">Zakat, Wakaf Uang (CWLD INBI), Sukuk & Treasury Sharf</h3>
    <form id="f-wz" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
      <select id="w-prod" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;"><option value="INBI_ZAKAT_MAAL">INBI Zakat Maal / Penghasilan</option><option value="INBI_WAKAF_CWLD">INBI Wakaf Uang (CWLD)</option><option value="INBI_SUKUK_RITEL">Pemesanan Sukuk Ritel Syariah</option></select>
      <select id="w-acc" required style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;"><option value="">-- Pilih Rekening Aktif --</option>${accounts.filter((a) => ['LIVE', 'COMPLETED'].includes((a.status || '').toUpperCase())).map((a) => `<option value="${escapeHTML(a.account_number)}">${escapeHTML(a.account_number)} - ${escapeHTML(a.customer_name)}</option>`).join('')}</select>
      <input type="number" id="w-amt" required min="10000" value="500000" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
      <input id="w-note" required placeholder="Peruntukan Zakat / Wakaf / Seri Sukuk" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">
      <button type="submit" style="padding:9px;background:#0f766e;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Eksekusi Transaksi</button>
    </form></div>`;
  $('#f-wz')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const acc = state.cache.accounts.find((a) => a.account_number === $('#w-acc').value);
    const amt = Number($('#w-amt').value) || 0;
    if (!acc || amt > Number(acc.balance)) { showToast('Saldo tidak cukup!', 'error'); return; }
    const refNo = generateRefNo('WLT');
    await safeUpdate('accounts', acc.id, { balance: Number(acc.balance) - amt });
    await postJournal({ refNo, description: `${$('#w-prod').value} (${$('#w-note').value})`, debitAccount: `20101 - Simpanan (${acc.account_number})`, creditAccount: '20401 - Dana ZISWAF & Sukuk INBI', amount: amt });
    showToast(`Transaksi ${refNo} berhasil!`, 'success');
    renderCurrentView();
  });
}

function renderAccounting(box) {
  const { journals } = state.cache;
  const deb = journals.reduce((s, j) => s + Number(j.debit || 0), 0);
  const cre = journals.reduce((s, j) => s + Number(j.credit || 0), 0);
  box.innerHTML = `<div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;overflow-x:auto;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <div><strong>Total Debit:</strong> ${formatIDR(deb)} &nbsp;|&nbsp; <strong>Total Kredit:</strong> ${formatIDR(cre)} &nbsp;|&nbsp; <strong>Status:</strong> ${Math.abs(deb - cre) < 1 ? '✅ BALANCE' : '⚠️ SELISIH'}</div>
      <button id="btn-pr-jrn" style="padding:7px 12px;background:#1e293b;color:#fff;border:none;border-radius:6px;cursor:pointer;">Cetak Jurnal</button>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
      <thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;"><th style="padding:8px;">Ref</th><th style="padding:8px;">Akun COA</th><th style="padding:8px;">Uraian</th><th style="padding:8px;">Debit</th><th style="padding:8px;">Kredit</th></tr></thead>
      <tbody>${journals.map((j) => `<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;font-family:monospace;">${escapeHTML(j.ref_no)}</td><td style="padding:8px;">${escapeHTML(j.account_name)}</td><td style="padding:8px;">${escapeHTML(j.description)}</td><td style="padding:8px;">${Number(j.debit) > 0 ? formatIDR(j.debit) : '-'}</td><td style="padding:8px;">${Number(j.credit) > 0 ? formatIDR(j.credit) : '-'}</td></tr>`).join('') || '<tr><td colspan="5" style="padding:14px;text-align:center;color:#94a3b8;">Belum ada jurnal.</td></tr>'}</tbody>
    </table></div>`;
  $('#btn-pr-jrn')?.addEventListener('click', () => printDocumentWindow({ title: 'LAPORAN JURNAL UMUM & NERACA SALDO PSAK 101', docNo: `JRN-${state.emp.kelas}`, status: Math.abs(deb - cre) < 1 ? 'BALANCE' : 'SELISIH', tableHeaders: ['Ref', 'Akun COA', 'Uraian', 'Debit', 'Kredit'], tableRows: journals.map((j) => [j.ref_no, j.account_name, j.description, Number(j.debit) > 0 ? formatIDR(j.debit) : '-', Number(j.credit) > 0 ? formatIDR(j.credit) : '-']) }));
}

function renderAuditTrail(box) {
  const { audits } = state.cache;
  box.innerHTML = `<div style="background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;overflow-x:auto;">
    <h3 style="margin:0 0 12px;font-size:16px;">Log Aktivitas & Jejak Audit (${escapeHTML(getKelasLabel())})</h3>
    <table style="width:100%;border-collapse:collapse;font-size:12px;">
      <thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;"><th style="padding:8px;">Waktu</th><th style="padding:8px;">Petugas</th><th style="padding:8px;">Role</th><th style="padding:8px;">Aksi</th><th style="padding:8px;">Detail</th></tr></thead>
      <tbody>${audits.map((a) => `<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:8px;">${formatWIB(a.created_at)}</td><td style="padding:8px;">${escapeHTML(a.nama_petugas)} (${escapeHTML(a.kelas)})</td><td style="padding:8px;">${escapeHTML(a.role)}</td><td style="padding:8px;font-weight:700;">${escapeHTML(a.action)}</td><td style="padding:8px;">${escapeHTML(a.details)}</td></tr>`).join('')}</tbody>
    </table></div>`;
}

document.addEventListener('DOMContentLoaded', () => {
  $('#login-form')?.addEventListener('submit', handleLogin);
  $('#btn-logout')?.addEventListener('click', handleLogout);
  $('#btn-mobile-logout')?.addEventListener('click', handleLogout);
  $$('[data-view]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); navigateTo(el.getAttribute('data-view')); }));
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && saved.username) { state.emp = saved; enterAppShell(); }
  } catch {}
});
