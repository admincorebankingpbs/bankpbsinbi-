const SUPABASE_URL = 'https://' + 'dyauujhoxgkjyqlknezn' + '.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_QBwV8Oc-e13nElI4MpcJ_Q_L9doXUiC';
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentEmployee = null;
let currentView = 'dashboard';
let knownTaskIds = new Set();
let isFirstLoad = true;
const T = '\x3c';

const el = (tag, attr = '', inner = '') => `${T}${tag}${attr ? ' ' + attr : ''}>${inner}${T}/${tag}>`;
const inp = (attr) => `${T}input ${attr} />`;
const sel = (name, opts, req = false) => el('select', `name="${name}"${req ? ' required' : ''}`, opts);
const opt = (val, lbl) => el('option', `value="${val}"`, lbl);
const th = (t, cls = '') => el('th', cls ? `class="${cls}"` : '', t);
const td = (t, cls = '') => el('td', cls ? `class="${cls}"` : '', t);
const tr = (cells) => el('tr', '', cells);

const normalizeKelas = (raw) => {
  const c = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!c || c === 'ALL') return 'ALL';
  const d = c.replace(/\D/g, '');
  return d.length >= 4 ? d.slice(0, 4) : c.slice(0, 4);
};

const filterByKelas = (list, emp) => {
  const k = emp?.kelas || 'UMUM';
  return k === 'ALL' ? (list || []) : (list || []).filter((i) => (i.kelas || 'UMUM') === k);
};

const money = (v, cur = 'IDR') => cur === 'USD'
  ? 'USD ' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })
  : 'Rp ' + Number(v || 0).toLocaleString('id-ID');

const badge = (st) => {
  const s = String(st || '').toUpperCase();
  const c = { INAU: 'badge-inau', IHLD: 'badge-ihld', LIVE: 'badge-live', COMPLETED: 'badge-completed', LUNAS: 'badge-completed', REJECTED: 'badge-rejected', REVERSED: 'badge-rejected' }[s] || 'badge-sim';
  return el('span', `class="badge ${c}"`, s);
};

function toast(msg, isErr = false) {
  const d = document.createElement('div');
  d.className = 'toast' + (isErr ? ' error' : '');
  d.textContent = msg;
  document.getElementById('toast-container').appendChild(d);
  setTimeout(() => d.remove(), 6000);
}

function isMyApprovalTask(app, emp) {
  if (!emp || ['COMPLETED', 'REJECTED'].includes(app.status)) return false;
  if ((emp.kelas || 'UMUM') !== 'ALL' && (app.kelas || 'UMUM') !== emp.kelas) return false;
  if (app.maker_username.toLowerCase() === emp.username.toLowerCase()) return false;
  if (app.status === 'LIVE') return ['backoffice', 'boh', 'dosen'].includes(emp.role);
  return app.required_roles.includes(emp.role) || emp.role === 'dosen';
}

async function checkIncomingJobs() {
  if (!currentEmployee) return;
  const { data: apps } = await supabase.from('approvals').select('*').order('created_at', { ascending: false });
  if (!apps) return;
  const myTasks = apps.filter((a) => isMyApprovalTask(a, currentEmployee));
  const b = document.getElementById('badge-approvals');
  if (b) b.textContent = myTasks.length;
  let baru = false;
  myTasks.forEach((t) => {
    if (!knownTaskIds.has(t.id)) {
      knownTaskIds.add(t.id);
      if (!isFirstLoad) {
        baru = true;
        toast(`🔔 JOB BARU [${t.kelas || 'UMUM'}] dari ${t.nama_petugas || t.maker_username.toUpperCase()}: ${t.ringkasan}`);
      }
    }
  });
  isFirstLoad = false;
  if (baru && ['dashboard', 'approvals'].includes(currentView)) renderView(currentView);
}

function printDoc(judul, noDok, body) {
  const p = currentEmployee?.nama_petugas || currentEmployee?.full_name || '-';
  const j = currentEmployee?.jabatan_label || '-';
  const k = currentEmployee?.kelas || 'UMUM';
  document.getElementById('print-area').innerHTML = el('div', 'style="border:1.5px solid #0F766E;padding:14px;border-radius:6px;font-family:sans-serif;"',
    el('div', 'style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0F766E;padding-bottom:10px;margin-bottom:10px;"',
      el('div', 'style="display:flex;align-items:center;gap:10px;"',
        `${T}img src="logo-inbi.png" style="width:46px;height:46px;object-fit:contain;" onerror="this.style.display='none'"/>` +
        el('div', '', el('div', 'style="font-size:14px;font-weight:bold;color:#0F766E;"', 'PT BANK PBS INBI SYARIAH') + el('div', 'style="font-size:11px;color:#334155;"', 'Lab Core Banking Syariah — Cabang INBI-001') + el('div', 'style="font-size:10px;color:#64748B;"', 'Kelas: ' + el('strong', '', k)))
      ) +
      el('div', 'style="text-align:right;"', el('div', 'style="background:#0F766E;color:#fff;padding:3px 8px;font-size:10px;font-weight:bold;border-radius:3px;"', 'RESI VALIDASI') + el('div', 'style="font-size:11px;font-weight:bold;margin-top:4px;"', 'No: ' + noDok) + el('div', 'style="font-size:10px;color:#475569;"', new Date().toLocaleString('id-ID') + ' WIB'))
    ) +
    el('div', 'style="background:#F8FAFC;border:1px solid #E2E8F0;padding:6px 10px;margin-bottom:10px;font-size:11px;display:flex;justify-content:space-between;"', el('span', '', el('strong', '', 'Petugas: ') + p) + el('span', '', el('strong', '', 'Role: ') + j)) +
    el('h2', 'style="text-align:center;font-size:14px;margin:8px 0 12px 0;text-transform:uppercase;"', judul) + body +
    el('div', 'style="margin-top:16px;padding-top:8px;border-top:1px dashed #94A3B8;display:flex;justify-content:space-between;font-size:10px;color:#475569;"',
      el('div', '', el('strong', '', 'VALIDASI ELEKTRONIK: ') + 'TERVERIFIKASI SISTEM' + `${T}br/>` + el('em', '', 'Dokumen Simulasi Praktikum')) +
      el('div', 'style="text-align:center;min-width:130px;"', `Petugas,${T}br/>${T}br/>${T}br/>` + el('strong', '', `( ${p} )`))
    )
  );
  setTimeout(() => window.print(), 150);
}

async function askGeminiSyariah(promptText) {
  const key = localStorage.getItem('bankpbsinbi_gemini_key') || '';
  if (!key) throw new Error('Masukkan Gemini API Key Anda terlebih dahulu.');
  const u = 'https://generativelanguage' + 'about:sanitized' + encodeURIComponent(key);
  const res = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: `Senior Sharia Banking Analyst lab bankpbsinbi (sesuai Fatwa DSN-MUI):\n\n${promptText}` }] }] }) });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || 'Gagal menghubungi Gemini API');
  return json.candidates?.[0]?.content?.parts?.[0]?.text || 'Tidak ada respons.';
}

async function login(username, password, rawKelas, rawPetugas) {
  const uname = username.trim().toLowerCase();
  const kelas = normalizeKelas(rawKelas);
  const namaPetugas = String(rawPetugas || '').trim();
  const { data: profiles, error: pErr } = await supabase.rpc('rpc_get_employee_profile', { p_username: uname });
  if (pErr) throw new Error(pErr.message);
  const profile = Array.isArray(profiles) ? profiles[0] : profiles;
  if (!profile) throw new Error('Profil pegawai tidak ditemukan.');
  const { error: aErr } = await supabase.auth.signInWithPassword({ email: profile.email, password });
  if (aErr) throw new Error('Login gagal: ' + aErr.message);
  profile.kelas = kelas;
  profile.nama_petugas = namaPetugas || profile.full_name;
  currentEmployee = profile;
  localStorage.setItem('bankpbsinbi_emp', JSON.stringify(profile));
  localStorage.setItem('bankpbsinbi_last_kelas', kelas === 'ALL' ? '' : kelas);
  localStorage.setItem('bankpbsinbi_last_petugas', namaPetugas);
}

function enterApp(emp) {
  currentEmployee = emp;
  knownTaskIds.clear();
  isFirstLoad = true;
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  document.getElementById('sb-user-name').textContent = emp.nama_petugas || emp.full_name;
  document.getElementById('sb-user-role').textContent = `${emp.jabatan_label} • Kelas ${emp.kelas || 'UMUM'}`;
  document.getElementById('sb-user-unit').textContent = emp.unit_kerja;
  switchView('dashboard');
  checkIncomingJobs();
  setInterval(checkIncomingJobs, 4000);
  supabase.channel('bankpbsinbi-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'approvals' }, () => checkIncomingJobs())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => renderView(currentView))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'accounts' }, () => renderView(currentView))
    .subscribe();
}

function switchView(view) {
  currentView = view;
  document.querySelectorAll('.nav-item, .mob-item').forEach((e) => e.classList.toggle('active', e.dataset.view === view));
  renderView(view);
}

async function stampKelas(refNo, kls, petugas) {
  await Promise.all([
    supabase.from('transactions').update({ kelas: kls, nama_petugas: petugas }).eq('ref_no', refNo),
    supabase.from('approvals').update({ kelas: kls, nama_petugas: petugas }).eq('target_ref', refNo),
    supabase.from('journal_entries').update({ kelas: kls }).eq('tx_ref_no', refNo)
  ]);
}

const tbl = (heads, rows) => el('div', 'class="table-wrap"', el('table', '', el('thead', '', tr(heads)) + el('tbody', '', rows)));
const card = (title, body, extraBtn = '') => el('div', 'class="card"', el('div', 'class="card-header"', el('h3', '', title) + extraBtn) + body);
async function renderView(view) {
  const box = document.getElementById('view-container');
  const kls = currentEmployee?.kelas || 'UMUM';
  const petugas = currentEmployee?.nama_petugas || currentEmployee?.full_name || '-';
  const { data: rawApps } = await supabase.from('approvals').select('*').order('created_at', { ascending: false });
  const apps = filterByKelas(rawApps, currentEmployee);
  const myTasks = apps.filter((a) => isMyApprovalTask(a, currentEmployee));
  document.getElementById('badge-approvals').textContent = myTasks.length;

  if (view === 'dashboard') {
    const [{ data: rA }, { data: rT }, { data: rF }] = await Promise.all([
      supabase.from('accounts').select('*'),
      supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('financing').select('*')
    ]);
    const accs = filterByKelas(rA, currentEmployee);
    const txs = filterByKelas(rT, currentEmployee).slice(0, 20);
    const fins = filterByKelas(rF, currentEmployee);
    const dpkIdr = accs.filter((a) => a.status === 'LIVE' && a.mata_uang === 'IDR').reduce((s, a) => s + Number(a.saldo), 0);
    const dpkUsd = accs.filter((a) => a.status === 'LIVE' && a.mata_uang === 'USD').reduce((s, a) => s + Number(a.saldo), 0);
    const osFin = fins.filter((f) => f.status === 'LIVE').reduce((s, f) => s + Number(f.sisa_pokok), 0);
    const banner = myTasks.length > 0 ? el('div', 'class="info-box" style="border-left-color:#D97706;background:#FEF3C7;color:#92400E;"', `🔔 ${el('strong', '', `Ada ${myTasks.length} tugas otorisasi masuk ke meja Anda (${currentEmployee.username.toUpperCase()} - Kelas ${kls})!`)} Ketuk menu Otorisasi.`) : '';
    const kpi = el('div', 'class="kpi-grid"',
      el('div', 'class="kpi-card"', el('div', 'class="kpi-label"', `DPK Rupiah (${kls})`) + el('div', 'class="kpi-value"', money(dpkIdr))) +
      el('div', 'class="kpi-card"', el('div', 'class="kpi-label"', 'Valas (USD)') + el('div', 'class="kpi-value"', money(dpkUsd, 'USD'))) +
      el('div', 'class="kpi-card gold"', el('div', 'class="kpi-label"', 'Pembiayaan LIVE') + el('div', 'class="kpi-value"', money(osFin))) +
      el('div', 'class="kpi-card gold"', el('div', 'class="kpi-label"', `Job ${currentEmployee.username.toUpperCase()}`) + el('div', 'class="kpi-value"', `${myTasks.length} Antrean`))
    );
    const rows = txs.map((t) => tr(td(t.ref_no, 'mono') + td(el('strong', '', t.sub_layanan) + `${T}br/>` + el('small', '', t.status_eksternal)) + td(`${t.rekening_asal || 'TUNAI'} → ${t.rekening_tujuan || t.bank_tujuan}`, 'mono') + td(el('strong', '', money(t.nominal, t.mata_uang)), 'text-right') + td(el('small', '', t.nama_petugas || t.maker_username)) + td(badge(t.status)) + td(el('button', `class="btn btn-sm btn-outline" data-slip="${t.ref_no}"`, '🖨️')))).join('');
    box.innerHTML = banner + kpi + card(`📡 Arus Transaksi Realtime (${kls})`, tbl(th('Ref') + th('Layanan') + th('Asal → Tujuan') + th('Nominal', 'text-right') + th('Petugas') + th('Status') + th('Slip'), rows));
    box.querySelectorAll('[data-slip]').forEach((b) => b.onclick = () => {
      const tx = txs.find((x) => x.ref_no === b.dataset.slip);
      printDoc('SLIP BUKTI TRANSAKSI', tx.ref_no, el('table', 'class="print-table"', tr(th('Ref') + td(tx.ref_no)) + tr(th('Layanan') + td(tx.sub_layanan)) + tr(th('Asal → Tujuan') + td(`${tx.rekening_asal || 'TUNAI'} → ${tx.rekening_tujuan || tx.bank_tujuan}`)) + tr(th('Nominal') + td(el('strong', '', money(tx.nominal, tx.mata_uang)))) + tr(th('Status') + td(tx.status))));
    });
  }

  else if (view === 'approvals') {
    const rows = apps.map((a) => {
      const self = a.maker_username.toLowerCase() === currentEmployee.username.toLowerCase();
      const done = ['COMPLETED', 'REJECTED'].includes(a.status);
      const ok = !done && !self && (a.required_roles.includes(currentEmployee.role) || currentEmployee.role === 'dosen');
      const isBo = a.status === 'LIVE' && ['backoffice', 'boh', 'dosen'].includes(currentEmployee.role);
      const lbl = a.status === 'LIVE' ? 'BACKOFFICE / BOH' : a.required_roles.map((r) => r.toUpperCase()).join(' / ');
      const act = done ? `Selesai (${a.checker_username || '-'})` : self ? el('span', 'class="badge badge-rejected"', `Terkirim ke ${lbl}`) : isBo ? el('button', `class="btn btn-sm btn-primary" data-id="${a.id}" data-act="COMPLETE_BO"`, '✔️ Selesai BO') : ok ? el('button', `class="btn btn-sm btn-primary" data-id="${a.id}" data-act="APPROVE_LIVE"`, 'Setujui') + ' ' + el('button', `class="btn btn-sm btn-warning" data-id="${a.id}" data-act="IHLD"`, 'Hold') + ' ' + el('button', `class="btn btn-sm btn-danger" data-id="${a.id}" data-act="REJECT"`, 'Tolak') : el('small', '', `Meja: ${el('strong', '', lbl)}`);
      return tr(td(el('strong', '', a.modul) + `${T}br/>` + el('span', 'class="mono"', a.target_ref)) + td(a.ringkasan) + td(money(a.nominal), 'text-right') + td(el('strong', '', a.nama_petugas || a.maker_username) + ' → ' + el('span', 'class="badge badge-sim"', lbl)) + td(badge(a.status)) + td(act));
    }).join('');
    box.innerHTML = card(`✅ Antrean Otorisasi ${kls} (${myTasks.length} Tugas Anda)`, tbl(th('Modul & Ref') + th('Ringkasan') + th('Nominal', 'text-right') + th('Dari → Tujuan') + th('Status') + th('Tindakan'), rows));
    box.querySelectorAll('[data-id]').forEach((b) => b.onclick = async () => {
      const { error } = await supabase.rpc('rpc_process_approval', { p_approval_id: b.dataset.id, p_action: b.dataset.act, p_checker_username: currentEmployee.username, p_checker_role: currentEmployee.role, p_catatan: `Otorisasi ${petugas} (${kls})` });
      if (error) return toast(error.message, true);
      toast('Status diperbarui: ' + b.dataset.act);
      renderView('approvals');
    });
  }

  else if (view === 'cif-accounts') {
    const [{ data: rC }, { data: rA }, { data: prods }, { data: rT }] = await Promise.all([
      supabase.from('customers').select('*').order('created_at', { ascending: false }),
      supabase.from('accounts').select('*').order('created_at', { ascending: false }),
      supabase.from('products').select('*'),
      supabase.from('transactions').select('*').order('created_at', { ascending: false })
    ]);
    const custs = filterByKelas(rC, currentEmployee);
    const accs = filterByKelas(rA, currentEmployee);
    const txs = filterByKelas(rT, currentEmployee);
    const cOpts = custs.filter((c) => c.status === 'LIVE').map((c) => opt(c.cif, `${c.cif} — ${c.nama_lengkap}`)).join('');
    const pOpts = (prods || []).filter((p) => ['TABUNGAN', 'GIRO', 'DEPOSITO', 'BSI_PRIVATE', 'LAYANAN_KHUSUS'].includes(p.kategori)).map((p) => opt(p.kode_produk, `${p.nama_produk} (${p.akad} - ${p.mata_uang})`)).join('');
    const aRows = accs.map((a) => tr(td(el('strong', '', a.no_rekening), 'mono') + td(a.cif, 'mono') + td(a.nama_rekening) + td(a.product_code) + td(el('strong', '', money(a.saldo, a.mata_uang)), 'text-right') + td(badge(a.status)) + td(el('button', `class="btn btn-sm btn-outline" data-rc="${a.no_rekening}"`, '🖨️ Rek. Koran')))).join('');
    box.innerHTML = el('div', 'class="grid-2"',
      card(`👤 Buat CIF Baru (${kls})`, el('form', 'id="f-cif" class="form-stack"', inp('name="nama_lengkap" placeholder="Nama Lengkap (Fiktif)" required') + inp('name="nik_simulasi" placeholder="NIK / NPWP Simulasi" required') + sel('segmen', opt('REGULER', 'REGULER') + opt('UMKM', 'UMKM') + opt('KORPORASI', 'KORPORASI') + opt('BSI_PRIVATE', 'BSI PRIVATE')) + inp('name="nama_ibu_kandung" placeholder="Nama Ibu Kandung" required') + inp('name="alamat" placeholder="Alamat Domisili" required') + el('button', 'class="btn btn-primary"', 'Simpan CIF (Kirim ke CSSPV)'))) +
      card('💳 Buka Rekening', el('form', 'id="f-acc" class="form-stack"', sel('cif', cOpts, true) + sel('product_code', pOpts, true) + inp('name="nama_rekening" placeholder="Nama Tercetak di Buku" required') + inp('type="number" name="jangka_waktu_bulan" value="0" placeholder="Tenor Deposito (Bulan)"') + el('button', 'class="btn btn-primary"', 'Buka Rekening (Kirim ke CSSPV)')))
    ) + card(`Daftar Rekening (${kls})`, tbl(th('No. Rek') + th('CIF') + th('Nama') + th('Produk') + th('Saldo', 'text-right') + th('Status') + th('Cetak'), aRows));
    document.getElementById('f-cif').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const cif = 'CIF-' + new Date().getFullYear() + Math.floor(1000 + Math.random() * 9000);
      const { error } = await supabase.from('customers').insert({ ...fd, cif, kelas: kls, status: 'INAU', created_by: currentEmployee.username });
      if (error) return toast(error.message, true);
      await supabase.from('approvals').insert({ modul: 'CIF_NASABAH', target_table: 'customers', target_ref: cif, ringkasan: `CIF Baru: ${fd.nama_lengkap}`, nominal: 0, required_roles: ['csspv', 'bosm', 'bm'], maker_username: currentEmployee.username, nama_petugas: petugas, kelas: kls, status: 'INAU' });
      toast(`✅ CIF ${cif} terkirim ke CSSPV / BOSM / BM`);
      renderView('cif-accounts');
    };
    document.getElementById('f-acc').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const prod = prods.find((p) => p.kode_produk === fd.product_code);
      const noRek = '700' + Math.floor(1000000 + Math.random() * 9000000);
      const { error } = await supabase.from('accounts').insert({ ...fd, no_rekening: noRek, kelas: kls, mata_uang: prod?.mata_uang || 'IDR', saldo: 0, jangka_waktu_bulan: Number(fd.jangka_waktu_bulan || 0), status: 'INAU', created_by: currentEmployee.username });
      if (error) return toast(error.message, true);
money(j.nominal) : '-', 'text-right'))).join('');
box.innerHTML = el('div', 'class="kpi-grid"',
el('div', 'class="kpi-card"', el('div', 'class="kpi-label"', Total Debit (${kls})) + el('div', 'class="kpi-value"', money(totD))) +
el('div', 'class="kpi-card"', el('div', 'class="kpi-label"', Total Kredit (${kls})) + el('div', 'class="kpi-value"', money(totK))) +
el('div', 'class="kpi-card gold"', el('div', 'class="kpi-label"', 'Neraca') + el('div', 'class="kpi-value"', totD === totK ? 'SEIMBANG' : 'SELISIH'))
) + card(📑 Jurnal Double-Entry (${kls}), tbl(th('Ref') + th('COA') + th('Nama Akun') + th('Debit', 'text-right') + th('Kredit', 'text-right'), rows), el('button', 'class="btn btn-sm btn-primary" id="btn-print-jurnal"', '🖨️ Cetak PDF'));
document.getElementById('btn-print-jurnal').onclick = () => printDoc(JURNAL & NERACA (${kls}), JRN-${kls}-${Date.now()}, el('p', '', ${el('strong', '', 'Debit:')} ${money(totD)} | ${el('strong', '', 'Kredit:')} ${money(totK)}) + el('table', 'class="print-table"', el('thead', '', tr(th('Ref') + th('COA') + th('Akun') + th('Debit') + th('Kredit'))) + el('tbody', '', rows || tr(${T}td colspan="5">Kosong.${T}/td>))));
}
else if (view === 'audit-trail') {
const [{ data: rL }, { data: rT }] = await Promise.all([supabase.from('audit_log').select('').order('waktu', { ascending: false }).limit(100), supabase.from('transactions').select('').in('status', ['LIVE', 'COMPLETED']).eq('is_reversal', false).order('created_at', { ascending: false }).limit(50)]);
const logs = filterByKelas(rL, currentEmployee).slice(0, 50);
const tOpts = filterByKelas(rT, currentEmployee).slice(0, 20).map((t) => opt(t.ref_no, ${t.ref_no} — ${t.sub_layanan} (${money(t.nominal)}))).join('');
const lRows = logs.map((l) => tr(td(new Date(l.waktu).toLocaleString('id-ID')) + td(el('strong', '', l.nama_petugas || l.actor_username)) + td(l.actor_role) + td(l.aksi) + td(l.referensi, 'mono'))).join('');
box.innerHTML = card(↩️ Reversal Transaksi (${kls}), el('form', 'id="f-rev" class="form-grid"', sel('ref_no', tOpts, true) + inp('name="alasan" placeholder="Alasan reversal" required') + el('button', 'class="btn btn-danger"', 'Jalankan Reversal'))) +
card(🛡️ Audit Trail (${kls}), tbl(th('Waktu') + th('Petugas') + th('Role') + th('Aksi') + th('Ref'), lRows));
document.getElementById('f-rev').onsubmit = async (e) => {
e.preventDefault();
const fd = Object.fromEntries(new FormData(e.target));
const { data, error } = await supabase.rpc('rpc_reverse_transaction', { p_ref_no: fd.ref_no, p_alasan: fd.alasan, p_actor_username: currentEmployee.username, p_actor_role: currentEmployee.role });
if (error) return toast(error.message, true);
toast('Reversal berhasil: ' + data.reversal_ref);
renderView('audit-trail');
};
}
}
document.getElementById('login-form').onsubmit = async (e) => {
e.preventDefault();
const errBox = document.getElementById('login-error');
errBox.classList.add('hidden');
try {
await login(document.getElementById('login-username').value, document.getElementById('login-password').value, document.getElementById('login-kelas')?.value, document.getElementById('login-petugas')?.value);
enterApp(currentEmployee);
} catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); }
};
document.querySelectorAll('.nav-item, .mob-item').forEach((btn) => { btn.onclick = () => switchView(btn.dataset.view); });
const doLogout = async () => { await supabase.auth.signOut(); localStorage.removeItem('bankpbsinbi_emp'); location.reload(); };
document.getElementById('btn-logout').onclick = doLogout;
document.getElementById('btn-mobile-logout').onclick = doLogout;
(async () => {
const lk = localStorage.getItem('bankpbsinbi_last_kelas') || '';
const lp = localStorage.getItem('bankpbsinbi_last_petugas') || '';
if (document.getElementById('login-kelas') && lk) document.getElementById('login-kelas').value = lk;
if (document.getElementById('login-petugas') && lp) document.getElementById('login-petugas').value = lp;
const { data: { session } } = await supabase.auth.getSession();
const saved = localStorage.getItem('bankpbsinbi_emp');
if (session && saved) enterApp(JSON.parse(saved));
})();
