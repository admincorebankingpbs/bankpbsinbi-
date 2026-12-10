const SUPABASE_URL = 'https://dyauujhoxgkjyqlknezn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_QBwV8Oc-e13nElI4MpcJ_Q_L9doXUiC';
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentEmployee = null;
let currentView = 'dashboard';
let knownTaskIds = new Set();
let isFirstLoad = true;
let pollingTimer = null;
let realtimeChannel = null;

const money = (val, cur = 'IDR') =>
  cur === 'USD'
    ? 'USD ' + Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : 'Rp ' + Number(val || 0).toLocaleString('id-ID');

const badge = (st) => {
  const s = String(st || '').toUpperCase();
  const cls = {
    INAU: 'badge-inau',
    IHLD: 'badge-ihld',
    LIVE: 'badge-live',
    COMPLETED: 'badge-completed',
    LUNAS: 'badge-completed',
    REJECTED: 'badge-rejected',
    REVERSED: 'badge-rejected'
  }[s] || 'badge-sim';
  return `<span class="badge ${cls}">${s}</span>`;
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function normalizeKelas(rawKelas) {
  const cleaned = String(rawKelas || '').trim().toUpperCase();
  if (!cleaned || cleaned === 'ALL') return 'ALL';
  return cleaned.slice(0, 4);
}

function filterByKelas(rows) {
  if (!Array.isArray(rows)) return [];
  if (!currentEmployee || currentEmployee.kelas === 'ALL') return rows;
  return rows.filter((row) => String(row.kelas || '').trim().toUpperCase() === currentEmployee.kelas);
}

function toast(msg, isErr = false) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast' + (isErr ? ' error' : '');
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 6000);
}

function isMyApprovalTask(app, emp) {
  if (!emp || !app) return false;
  if (['COMPLETED', 'REJECTED'].includes(String(app.status || '').toUpperCase())) return false;
  if (emp.kelas !== 'ALL' && String(app.kelas || '').trim().toUpperCase() !== emp.kelas) return false;
  if (String(app.maker_username || '').toLowerCase() === String(emp.username || '').toLowerCase()) return false;
  const reqRoles = Array.isArray(app.required_roles) ? app.required_roles : [];
  if (app.status === 'LIVE') {
    return ['backoffice', 'boh', 'dosen'].includes(emp.role);
  }
  return reqRoles.includes(emp.role) || emp.role === 'dosen';
}

async function checkIncomingJobs() {
  if (!currentEmployee) return;
  const { data: apps, error } = await supabase
    .from('approvals')
    .select('*')
    .order('created_at', { ascending: false });

  if (error || !apps) return;

  const kelasApps = filterByKelas(apps);
  const myTasks = kelasApps.filter((a) => isMyApprovalTask(a, currentEmployee));
  const badgeEl = document.getElementById('badge-approvals');
  if (badgeEl) badgeEl.textContent = myTasks.length;

  let adaBaru = false;
  myTasks.forEach((t) => {
    if (!knownTaskIds.has(t.id)) {
      knownTaskIds.add(t.id);
      if (!isFirstLoad) {
        adaBaru = true;
        const pengirim = t.nama_petugas ? `${t.nama_petugas} (${String(t.maker_username || '').toUpperCase()})` : String(t.maker_username || '').toUpperCase();
        toast(`🔔 JOB BARU [${t.kelas || '-'}] dari ${pengirim}: ${t.ringkasan}`);
      }
    }
  });
  isFirstLoad = false;

  if (adaBaru && ['dashboard', 'approvals'].includes(currentView)) {
    renderView(currentView);
  }
}

function printDoc(judul, noDok, htmlBody) {
  const printArea = document.getElementById('print-area');
  if (!printArea) return;

  const kelasAktif = currentEmployee?.kelas || '-';
  const namaPetugas = currentEmployee?.nama_petugas || currentEmployee?.full_name || '-';
  const roleJabatan = `${currentEmployee?.jabatan_label || '-'} (${String(currentEmployee?.role || '-').toUpperCase()})`;
  const waktuWib = new Date().toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'full',
    timeStyle: 'medium'
  }) + ' WIB';

  printArea.innerHTML = `
    <div style="display:flex;align-items:center;gap:14px;border-bottom:3px double #134E4A;padding-bottom:10px;margin-bottom:12px;">
      <img src="logo-inbi.png" alt="Logo INBI" style="width:62px;height:62px;object-fit:contain;" />
      <div style="flex:1;">
        <div style="font-size:16px;font-weight:800;color:#134E4A;letter-spacing:0.4px;">PT BANK PBS INBI SYARIAH</div>
        <div style="font-size:12px;font-weight:700;color:#0F766E;">Laboratorium Core Banking Syariah — Cabang INBI-001</div>
        <div style="font-size:11px;color:#334155;margin-top:2px;">
          No. Dokumen: <strong>${escapeHtml(noDok)}</strong> | Kode Kelas: <strong>${escapeHtml(kelasAktif)}</strong>
        </div>
        <div style="font-size:11px;color:#334155;">
          Petugas: <strong>${escapeHtml(namaPetugas)}</strong> | Role/Jabatan: <strong>${escapeHtml(roleJabatan)}</strong> | Waktu Cetak: <strong>${escapeHtml(waktuWib)}</strong>
        </div>
      </div>
    </div>
    <div style="border:1px solid #991B1B;background:#FEF2F2;color:#991B1B;padding:5px;text-align:center;font-size:10px;font-weight:700;margin-bottom:12px;">
      DOKUMEN SIMULASI PRAKTIKUM PERBANKAN SYARIAH — BUKAN TRANSAKSI KEUANGAN RIIL
    </div>
    <h2 style="text-align:center;margin:0 0 14px 0;font-size:15px;text-transform:uppercase;color:#0F172A;">${escapeHtml(judul)}</h2>
    <div>${htmlBody}</div>
    <div style="margin-top:28px;display:flex;justify-content:space-between;font-size:11px;color:#1E293B;">
      <div style="text-align:center;width:42%;">
        <div>Mengetahui / Nasabah,</div>
        <div style="height:54px;"></div>
        <div style="border-top:1px solid #475569;padding-top:4px;">( ........................................ )</div>
      </div>
      <div style="text-align:center;width:45%;">
        <div>Cabang INBI-001, ${escapeHtml(waktuWib)}</div>
        <div>Petugas Pelaksana (${escapeHtml(kelasAktif)}),</div>
        <div style="height:40px;"></div>
        <div style="border-top:1px solid #475569;padding-top:4px;"><strong>${escapeHtml(namaPetugas)}</strong><br/><span>${escapeHtml(roleJabatan)}</span></div>
      </div>
    </div>
  `;
  setTimeout(() => window.print(), 150);
}

async function askGeminiSyariah(promptText) {
  const apiKey = localStorage.getItem('bankpbsinbi_gemini_key') || '';
  if (!apiKey) throw new Error('Masukkan Gemini API Key Anda terlebih dahulu pada kolom di atas.');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: `Anda adalah Senior Sharia Banking Analyst & Internal Auditor pada laboratorium praktikum PT BANK PBS INBI SYARIAH (bankpbsinbi) Kelas ${currentEmployee?.kelas || 'ALL'}. Berikan analisis yang tajam, sistematis, sesuai Fatwa DSN-MUI, PSAK Syariah, dan prinsip pengendalian internal maker-checker:

${promptText}`
        }]
      }]
    })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || 'Gagal menghubungi Gemini API');
  return json.candidates?.[0]?.content?.parts?.[0]?.text || 'Tidak ada respons dari Gemini.';
}

async function login(username, password, rawKelas, rawPetugas) {
  const uname = String(username || '').trim().toLowerCase();
  const kelas = normalizeKelas(rawKelas);
  const namaPetugas = String(rawPetugas || '').trim();

  if (!uname) throw new Error('Username wajib diisi.');
  if (!password) throw new Error('Password wajib diisi.');
  if (!namaPetugas) throw new Error('Nama Mahasiswa / Petugas wajib diisi.');

  const { data: profiles, error: pErr } = await supabase.rpc('rpc_get_employee_profile', { p_username: uname });
  if (pErr) throw new Error(pErr.message);
  const profile = Array.isArray(profiles) ? profiles[0] : profiles;
  if (!profile) throw new Error('Profil pegawai tidak ditemukan.');

  const { error: aErr } = await supabase.auth.signInWithPassword({ email: profile.email, password });
  if (aErr) throw new Error('Login gagal: ' + aErr.message);

  const sessionEmp = {
    ...profile,
    kelas,
    nama_petugas: namaPetugas
  };

  currentEmployee = sessionEmp;
  localStorage.setItem('bankpbsinbi_emp', JSON.stringify(sessionEmp));
  localStorage.setItem('bankpbsinbi_last_kelas', kelas);
  localStorage.setItem('bankpbsinbi_last_petugas', namaPetugas);
}

function enterApp(emp) {
  currentEmployee = {
    ...emp,
    kelas: normalizeKelas(emp.kelas),
    nama_petugas: emp.nama_petugas || emp.full_name || emp.username
  };
  knownTaskIds.clear();
  isFirstLoad = true;

  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');

  document.getElementById('sb-user-name').textContent = `${currentEmployee.nama_petugas} (${currentEmployee.full_name})`;
  document.getElementById('sb-user-role').textContent = `${currentEmployee.jabatan_label} — Kelas ${currentEmployee.kelas}`;
  document.getElementById('sb-user-unit').textContent = `${currentEmployee.unit_kerja} | ID: ${currentEmployee.username.toUpperCase()}`;

  switchView('dashboard');
  checkIncomingJobs();

  if (pollingTimer) clearInterval(pollingTimer);
  pollingTimer = setInterval(checkIncomingJobs, 4000);

  if (realtimeChannel) {
    supabase.removeChannel(realtimeChannel);
  }
  realtimeChannel = supabase
    .channel('bankpbsinbi-live-' + currentEmployee.kelas)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'approvals' }, () => checkIncomingJobs())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => renderView(currentView))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'accounts' }, () => renderView(currentView))
    .subscribe();
}

function switchView(view) {
  currentView = view;
  document.querySelectorAll('.nav-item, .mob-item').forEach((el) => {
    el.classList.toggle('active', el.dataset.view === view);
  });
  renderView(view);
}

async function renderView(view) {
  const box = document.getElementById('view-container');
  if (!box || !currentEmployee) return;

  const { data: rawApps } = await supabase
    .from('approvals')
    .select('*')
    .order('created_at', { ascending: false });

  const apps = filterByKelas(rawApps || []);
  const myTasks = apps.filter((a) => isMyApprovalTask(a, currentEmployee));
  const badgeEl = document.getElementById('badge-approvals');
  if (badgeEl) badgeEl.textContent = myTasks.length;

  const activeKelasLabel = currentEmployee.kelas === 'ALL'
    ? 'SEMUA KELAS (MODE DOSEN)'
    : `KELAS ${currentEmployee.kelas}`;

  // 1. DASHBOARD
  if (view === 'dashboard') {
    const [{ data: rawAccs }, { data: rawTxs }, { data: rawFins }] = await Promise.all([
      supabase.from('accounts').select('*'),
      supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(60),
      supabase.from('financing').select('*')
    ]);

    const accs = filterByKelas(rawAccs || []);
    const txs = filterByKelas(rawTxs || []).slice(0, 20);
    const fins = filterByKelas(rawFins || []);

    const dpkIdr = accs
      .filter((a) => a.status === 'LIVE' && a.mata_uang === 'IDR')
      .reduce((s, a) => s + Number(a.saldo || 0), 0);
    const dpkUsd = accs
      .filter((a) => a.status === 'LIVE' && a.mata_uang === 'USD')
      .reduce((s, a) => s + Number(a.saldo || 0), 0);
    const osFin = fins
      .filter((f) => f.status === 'LIVE')
      .reduce((s, f) => s + Number(f.sisa_pokok || 0), 0);

    box.innerHTML = `
      <div class="info-box" style="margin-bottom:12px;">
        🏫 <strong>Ruang Praktikum Aktif:</strong> ${escapeHtml(activeKelasLabel)} | <strong>Petugas:</strong> ${escapeHtml(currentEmployee.nama_petugas)} (${escapeHtml(currentEmployee.jabatan_label)})
      </div>
      ${myTasks.length > 0 ? `<div class="info-box" style="border-left-color:#D97706;background:#FEF3C7;color:#92400E;">🔔 <strong>Ada ${myTasks.length} tugas otorisasi masuk ke meja Anda (${escapeHtml(currentEmployee.username.toUpperCase())})!</strong> Ketuk menu <strong>Otorisasi</strong> untuk memproses.</div>` : ''}
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">DPK Rupiah (LIVE)</div><div class="kpi-value">${money(dpkIdr)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Simpanan Valas (USD)</div><div class="kpi-value">${money(dpkUsd, 'USD')}</div></div>
        <div class="kpi-card gold"><div class="kpi-label">Pembiayaan LIVE</div><div class="kpi-value">${money(osFin)}</div></div>
        <div class="kpi-card gold"><div class="kpi-label">Antrean Job Anda</div><div class="kpi-value">${myTasks.length} Antrean</div></div>
      </div>
      <div class="card">
        <div class="card-header"><h3>📡 20 Transaksi Terakhir (${escapeHtml(activeKelasLabel)})</h3></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ref</th>
                <th>Kelas / Petugas</th>
                <th>Layanan</th>
                <th>Asal → Tujuan</th>
                <th class="text-right">Nominal</th>
                <th>Status</th>
                <th>Slip</th>
              </tr>
            </thead>
            <tbody>
              ${txs.length === 0 ? `<tr><td colspan="7" style="text-align:center;">Belum ada transaksi pada ${escapeHtml(activeKelasLabel)}.</td></tr>` : txs.map((t) => `
                <tr>
                  <td class="mono">${escapeHtml(t.ref_no)}</td>
                  <td><span class="badge badge-sim">${escapeHtml(t.kelas || '-')}</span><br/><small>${escapeHtml(t.nama_petugas || t.maker_username || '-')}</small></td>
                  <td><strong>${escapeHtml(t.sub_layanan)}</strong><br/><small>${escapeHtml(t.status_eksternal || '')}</small></td>
                  <td class="mono">${escapeHtml(t.rekening_asal || 'TUNAI')} → ${escapeHtml(t.rekening_tujuan || t.bank_tujuan || '-')}</td>
                  <td class="text-right"><strong>${money(t.nominal, t.mata_uang)}</strong></td>
                  <td>${badge(t.status)}</td>
                  <td><button class="btn btn-sm btn-outline" data-slip="${escapeHtml(t.ref_no)}">🖨️</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    box.querySelectorAll('[data-slip]').forEach((b) => {
      b.onclick = () => {
        const tx = txs.find((x) => x.ref_no === b.dataset.slip);
        if (!tx) return;
        printDoc('SLIP BUKTI TRANSAKSI', tx.ref_no, `
          <table class="print-table">
            <tr><th>No. Referensi</th><td>${escapeHtml(tx.ref_no)}</td></tr>
            <tr><th>Kode Kelas</th><td>${escapeHtml(tx.kelas || '-')}</td></tr>
            <tr><th>Petugas Input (Maker)</th><td>${escapeHtml(tx.nama_petugas || tx.maker_username || '-')}</td></tr>
            <tr><th>Jenis / Sub Layanan</th><td>${escapeHtml(tx.jenis_layanan)} — ${escapeHtml(tx.sub_layanan)}</td></tr>
            <tr><th>Rekening Asal</th><td>${escapeHtml(tx.rekening_asal || 'TUNAI')}</td></tr>
            <tr><th>Rekening / Bank Tujuan</th><td>${escapeHtml(tx.rekening_tujuan || '-')} (${escapeHtml(tx.bank_tujuan || '-')})</td></tr>
            <tr><th>Nominal</th><td><strong>${money(tx.nominal, tx.mata_uang)}</strong></td></tr>
            <tr><th>Biaya Admin</th><td>${money(tx.biaya_admin || 0, tx.mata_uang)}</td></tr>
            <tr><th>Berita</th><td>${escapeHtml(tx.berita || '-')}</td></tr>
            <tr><th>Status Otorisasi</th><td>${escapeHtml(tx.status)} (Checker: ${escapeHtml(tx.checker_username || '-')})</td></tr>
          </table>
        `);
      };
    });
  }

  // 2. APPROVALS (OTORISASI MAKER-CHECKER & BACK OFFICE)
  else if (view === 'approvals') {
    box.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>✅ Antrean Otorisasi Maker-Checker &amp; Back Office (${escapeHtml(activeKelasLabel)})</h3></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Modul &amp; Ref</th>
                <th>Kelas / Maker</th>
                <th>Ringkasan</th>
                <th class="text-right">Nominal</th>
                <th>Target Meja</th>
                <th>Status</th>
                <th>Tindakan</th>
              </tr>
            </thead>
            <tbody>
              ${apps.length === 0 ? `<tr><td colspan="7" style="text-align:center;">Tidak ada antrean otorisasi pada ${escapeHtml(activeKelasLabel)}.</td></tr>` : apps.map((a) => {
                const self = String(a.maker_username || '').toLowerCase() === String(currentEmployee.username || '').toLowerCase();
                const done = ['COMPLETED', 'REJECTED'].includes(String(a.status || '').toUpperCase());
                const reqRoles = Array.isArray(a.required_roles) ? a.required_roles : [];
                const ok = !done && !self && (reqRoles.includes(currentEmployee.role) || currentEmployee.role === 'dosen');
                const isBo = a.status === 'LIVE' && ['backoffice', 'boh', 'dosen'].includes(currentEmployee.role);
                const targetLabel = a.status === 'LIVE'
                  ? 'BACKOFFICE / BOH'
                  : reqRoles.map((r) => String(r).toUpperCase()).join(' / ');

                let aksiHtml = `<small>Khusus meja: <strong>${escapeHtml(targetLabel)}</strong></small>`;
                if (done) {
                  aksiHtml = `<small>Selesai oleh <strong>${escapeHtml(a.checker_username || '-')}</strong></small>`;
                } else if (self && currentEmployee.role !== 'dosen') {
                  aksiHtml = `<span class="badge badge-sim">Menunggu ${escapeHtml(targetLabel)}</span>`;
                } else if (isBo) {
                  aksiHtml = `<button class="btn btn-sm btn-primary" data-id="${escapeHtml(a.id)}" data-act="COMPLETE_BO">✔️ Selesai BO</button>`;
                } else if (ok) {
                  aksiHtml = `
                    <button class="btn btn-sm btn-primary" data-id="${escapeHtml(a.id)}" data-act="APPROVE_LIVE">Setujui</button>
                    <button class="btn btn-sm btn-warning" data-id="${escapeHtml(a.id)}" data-act="IHLD">Hold</button>
                    <button class="btn btn-sm btn-danger" data-id="${escapeHtml(a.id)}" data-act="REJECT">Tolak</button>
                  `;
                }

                return `
                  <tr>
                    <td><strong>${escapeHtml(a.modul)}</strong><br/><span class="mono">${escapeHtml(a.target_ref)}</span></td>
                    <td><span class="badge badge-sim">${escapeHtml(a.kelas || '-')}</span><br/><small>${escapeHtml(a.nama_petugas || a.maker_username || '-')}</small></td>
                    <td>${escapeHtml(a.ringkasan)}</td>
                    <td class="text-right">${money(a.nominal)}</td>
                    <td><span class="badge badge-sim">${escapeHtml(targetLabel)}</span></td>
                    <td>${badge(a.status)}</td>
                    <td>${aksiHtml}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    box.querySelectorAll('[data-id]').forEach((b) => {
      b.onclick = async () => {
        const { error } = await supabase.rpc('rpc_process_approval', {
          p_approval_id: b.dataset.id,
          p_action: b.dataset.act,
          p_checker_username: currentEmployee.username,
          p_checker_role: currentEmployee.role,
          p_catatan: `Otorisasi oleh ${currentEmployee.nama_petugas} (${currentEmployee.kelas})`
        });
        if (error) return toast(error.message, true);
        toast('Status otorisasi diperbarui: ' + b.dataset.act);
        renderView('approvals');
      };
    });
  }

  // 3. CIF & REKENING
  else if (view === 'cif-accounts') {
    const [{ data: rawCusts }, { data: rawAccs }, { data: prods }, { data: rawTxs }] = await Promise.all([
      supabase.from('customers').select('*').order('created_at', { ascending: false }),
      supabase.from('accounts').select('*').order('created_at', { ascending: false }),
      supabase.from('products').select('*'),
      supabase.from('transactions').select('*').order('created_at', { ascending: false })
    ]);

    const custs = filterByKelas(rawCusts || []);
    const accs = filterByKelas(rawAccs || []);
    const txs = filterByKelas(rawTxs || []);
    const liveCusts = custs.filter((c) => c.status === 'LIVE');

    box.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3>👤 Buat CIF Nasabah Baru (${escapeHtml(currentEmployee.kelas)})</h3></div>
          <form id="f-cif" class="form-stack">
            <input name="nama_lengkap" placeholder="Nama Lengkap Nasabah (Fiktif)" required />
            <input name="nik_simulasi" placeholder="NIK / NPWP Simulasi (16 Digit)" required />
            <select name="segmen">
              <option value="REGULER">REGULER</option>
              <option value="UMKM">UMKM</option>
              <option value="KORPORASI">KORPORASI</option>
              <option value="BSI_PRIVATE">BSI PRIVATE</option>
            </select>
            <input name="nama_ibu_kandung" placeholder="Nama Ibu Kandung" required />
            <input name="alamat" placeholder="Alamat Domisili" required />
            <button class="btn btn-primary">Simpan CIF (Kirim ke CSSPV / BOSM / BM)</button>
          </form>
        </div>
        <div class="card">
          <div class="card-header"><h3>💳 Buka Rekening Baru (${escapeHtml(currentEmployee.kelas)})</h3></div>
          <form id="f-acc" class="form-stack">
            <select name="cif" required>
              ${liveCusts.length === 0 ? '<option value="">-- Belum ada CIF LIVE di kelas ini --</option>' : liveCusts.map((c) => `<option value="${escapeHtml(c.cif)}">${escapeHtml(c.cif)} — ${escapeHtml(c.nama_lengkap)}</option>`).join('')}
            </select>
            <select name="product_code" required>
              ${(prods || []).filter((p) => ['TABUNGAN', 'GIRO', 'DEPOSITO', 'BSI_PRIVATE', 'LAYANAN_KHUSUS'].includes(p.kategori)).map((p) => `<option value="${escapeHtml(p.kode_produk)}">${escapeHtml(p.nama_produk)} (${escapeHtml(p.akad)} - ${escapeHtml(p.mata_uang)})</option>`).join('')}
            </select>
            <input name="nama_rekening" placeholder="Nama Tercetak di Rekening / Buku" required />
            <input type="number" name="jangka_waktu_bulan" value="0" min="0" placeholder="Tenor Deposito (Bulan, 0 jika non-deposito)" />
            <button class="btn btn-primary">Buka Rekening (Kirim ke CSSPV / BOSM / BM)</button>
          </form>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h3>📋 Daftar Rekening &amp; Cetak Rekening Koran (${escapeHtml(activeKelasLabel)})</h3></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>No. Rekening</th>
                <th>Kelas</th>
                <th>CIF</th>
                <th>Nama Rekening</th>
                <th>Produk</th>
                <th class="text-right">Saldo</th>
                <th>Status</th>
                <th>Cetak</th>
              </tr>
            </thead>
            <tbody>
              ${accs.length === 0 ? `<tr><td colspan="8" style="text-align:center;">Belum ada rekening pada ${escapeHtml(activeKelasLabel)}.</td></tr>` : accs.map((a) => `
                <tr>
                  <td class="mono"><strong>${escapeHtml(a.no_rekening)}</strong></td>
                  <td><span class="badge badge-sim">${escapeHtml(a.kelas || '-')}</span></td>
                  <td class="mono">${escapeHtml(a.cif)}</td>
                  <td>${escapeHtml(a.nama_rekening)}</td>
                  <td>${escapeHtml(a.product_code)}</td>
                  <td class="text-right"><strong>${money(a.saldo, a.mata_uang)}</strong></td>
                  <td>${badge(a.status)}</td>
                  <td><button class="btn btn-sm btn-outline" data-rc="${escapeHtml(a.no_rekening)}">🖨️ Rek. Koran</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('f-cif').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const cif = 'CIF-' + new Date().getFullYear() + Math.floor(1000 + Math.random() * 9000);
      const { error } = await supabase.from('customers').insert({
        ...fd,
        cif,
        status: 'INAU',
        created_by: currentEmployee.username,
        kelas: currentEmployee.kelas,
        nama_petugas: currentEmployee.nama_petugas
      });
      if (error) return toast(error.message, true);

      await supabase.from('approvals').insert({
        modul: 'CIF_NASABAH',
        target_table: 'customers',
        target_ref: cif,
        ringkasan: `CIF Baru: ${fd.nama_lengkap} (${fd.segmen})`,
        nominal: 0,
        required_roles: ['csspv', 'bosm', 'bm'],
        maker_username: currentEmployee.username,
        status: 'INAU',
        kelas: currentEmployee.kelas,
        nama_petugas: currentEmployee.nama_petugas
      });
      toast(`✅ CIF ${cif} terkirim ke meja: CSSPV / BOSM / BM`);
      renderView('cif-accounts');
    };

    document.getElementById('f-acc').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      if (!fd.cif) return toast('Pilih CIF nasabah yang sudah berstatus LIVE terlebih dahulu.', true);
      const prod = (prods || []).find((p) => p.kode_produk === fd.product_code);
      const noRek = '700' + Math.floor(1000000 + Math.random() * 9000000);
      const { error } = await supabase.from('accounts').insert({
        ...fd,
        no_rekening: noRek,
        mata_uang: prod?.mata_uang || 'IDR',
        saldo: 0,
        jangka_waktu_bulan: Number(fd.jangka_waktu_bulan || 0),
        status: 'INAU',
        created_by: currentEmployee.username,
        kelas: currentEmployee.kelas,
        nama_petugas: currentEmployee.nama_petugas
      });
      if (error) return toast(error.message, true);

      await supabase.from('approvals').insert({
        modul: 'PEMBUKAAN_REKENING',
        target_table: 'accounts',
        target_ref: noRek,
        ringkasan: `Buka Rek ${fd.product_code} a.n. ${fd.nama_rekening}`,
        nominal: 0,
        required_roles: ['csspv', 'bosm', 'bm'],
        maker_username: currentEmployee.username,
        status: 'INAU',
        kelas: currentEmployee.kelas,
        nama_petugas: currentEmployee.nama_petugas
      });
      toast(`✅ Rekening ${noRek} terkirim ke meja: CSSPV / BOSM / BM`);
      renderView('cif-accounts');
    };

    box.querySelectorAll('[data-rc]').forEach((b) => {
      b.onclick = () => {
        const acc = accs.find((x) => x.no_rekening === b.dataset.rc);
        if (!acc) return;
        const mut = txs.filter((t) => t.rekening_asal === acc.no_rekening || t.rekening_tujuan === acc.no_rekening);
        const rows = mut.map((m) => `
          <tr>
            <td>${escapeHtml(m.ref_no)}</td>
            <td>${escapeHtml(m.sub_layanan)}</td>
            <td>${m.rekening_tujuan === acc.no_rekening ? 'KREDIT (+)' : 'DEBIT (-)'}</td>
            <td style="text-align:right;">${money(m.nominal, acc.mata_uang)}</td>
            <td>${escapeHtml(m.status)}</td>
          </tr>
        `).join('');
        printDoc('REKENING KORAN NASABAH', `RC-${acc.no_rekening}`, `
          <p><strong>No. Rekening:</strong> ${escapeHtml(acc.no_rekening)} | <strong>CIF:</strong> ${escapeHtml(acc.cif)} | <strong>Nama:</strong> ${escapeHtml(acc.nama_rekening)} | <strong>Saldo Akhir:</strong> ${money(acc.saldo, acc.mata_uang)}</p>
          <table class="print-table">
            <thead><tr><th>Ref Transaksi</th><th>Keterangan</th><th>Mutasi</th><th>Nominal</th><th>Status</th></tr></thead>
            <tbody>${rows || '<tr><td colspan="5">Belum ada mutasi transaksi pada rekening ini.</td></tr>'}</tbody>
          </table>
        `);
      };
    });
  }

  // 4. TELLER & TRANSFER
  else if (view === 'teller-transfer') {
    const { data: rawAccs } = await supabase.from('accounts').select('*').eq('status', 'LIVE');
    const accs = filterByKelas(rawAccs || []);
    const opts = accs.length === 0
      ? '<option value="">-- Belum ada rekening LIVE di kelas ini --</option>'
      : accs.map((a) => `<option value="${escapeHtml(a.no_rekening)}">${escapeHtml(a.no_rekening)} — ${escapeHtml(a.nama_rekening)} (${money(a.saldo, a.mata_uang)})</option>`).join('');

    box.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3>💵 Setor / Tarik Tunai Teller (${escapeHtml(currentEmployee.kelas)})</h3></div>
          <form id="f-kas" class="form-stack">
            <select name="jenis">
              <option value="SETOR">Setoran Tunai</option>
              <option value="TARIK">Penarikan Tunai</option>
            </select>
            <select name="rek" required>${opts}</select>
            <input type="number" name="nominal" min="1000" placeholder="Nominal (Rp)" required />
            <input name="berita" placeholder="Berita transaksi" value="Transaksi Kas Cabang" required />
            <button class="btn btn-primary">Kirim ke Otorisasi (TELLERSPV / BOSM / BM)</button>
          </form>
        </div>
        <div class="card">
          <div class="card-header"><h3>🔁 Overbooking, BI-FAST, SKN, RTGS &amp; Kliring (${escapeHtml(currentEmployee.kelas)})</h3></div>
          <form id="f-trf" class="form-stack">
            <select name="layanan">
              <option value="OVERBOOKING">Overbooking (Pemindahbukuan Internal)</option>
              <option value="BI_FAST">Transfer BI-FAST</option>
              <option value="SKN">Transfer SKN (Sistem Kliring Nasional)</option>
              <option value="RTGS">Transfer RTGS (Real Time Gross Settlement)</option>
              <option value="KLIRING">Kliring Warkat / Inkaso</option>
            </select>
            <select name="asal" required>${opts}</select>
            <input name="tujuan" placeholder="No. Rekening Tujuan / Nomor Warkat" required />
            <input name="bank" placeholder="Bank Tujuan" value="Bank Syariah Indonesia / Bank Tujuan" required />
            <input type="number" name="nominal" min="1000" placeholder="Nominal (Rp)" required />
            <button class="btn btn-gold">Proses Transfer / Kliring (INAU)</button>
          </form>
        </div>
      </div>
    `;

    document.getElementById('f-kas').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      if (!fd.rek) return toast('Pilih rekening nasabah terlebih dahulu.', true);
      const isSetor = fd.jenis === 'SETOR';
      const { data, error } = await supabase.rpc('rpc_create_transaction', {
        p_jenis_layanan: 'TELLER_KAS',
        p_sub_layanan: isSetor ? 'Setoran Tunai' : 'Penarikan Tunai',
        p_channel: 'TELLER',
        p_rekening_asal: isSetor ? '' : fd.rek,
        p_rekening_tujuan: isSetor ? fd.rek : '',
        p_bank_tujuan: 'KAS VAULT CABANG',
        p_nama_penerima: fd.rek,
        p_mata_uang: 'IDR',
        p_nominal: Number(fd.nominal),
        p_biaya_admin: 0,
        p_kurs: 1,
        p_berita: fd.berita,
        p_status_eksternal: 'INTERNAL',
        p_maker_username: currentEmployee.username,
        p_maker_role: currentEmployee.role,
        p_required_roles: ['tellerspv', 'bosm', 'bm']
      });
      if (error) return toast(error.message, true);

      if (data?.ref_no) {
        await Promise.all([
          supabase.from('transactions').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('ref_no', data.ref_no),
          supabase.from('approvals').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('target_ref', data.ref_no),
          supabase.from('journal_entries').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('tx_ref_no', data.ref_no)
        ]);
      }
      toast(`✅ Tiket Kas ${data?.ref_no || ''} terkirim ke meja: TELLERSPV / BOSM / BM`);
    };

    document.getElementById('f-trf').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      if (!fd.asal) return toast('Pilih rekening asal terlebih dahulu.', true);
      const feeMap = { OVERBOOKING: 0, BI_FAST: 2500, SKN: 2900, RTGS: 30000, KLIRING: 5000 };
      const biayaAdmin = feeMap[fd.layanan] ?? 0;

      const { data, error } = await supabase.rpc('rpc_create_transaction', {
        p_jenis_layanan: fd.layanan,
        p_sub_layanan: `Transfer ${fd.layanan}`,
        p_channel: 'CABANG',
        p_rekening_asal: fd.asal,
        p_rekening_tujuan: fd.tujuan,
        p_bank_tujuan: fd.bank,
        p_nama_penerima: fd.tujuan,
        p_mata_uang: 'IDR',
        p_nominal: Number(fd.nominal),
        p_biaya_admin: biayaAdmin,
        p_kurs: 1,
        p_berita: `${fd.layanan} ke ${fd.tujuan}`,
        p_status_eksternal: `SIMULASI_${fd.layanan}`,
        p_maker_username: currentEmployee.username,
        p_maker_role: currentEmployee.role,
        p_required_roles: ['tellerspv', 'bosm', 'bm']
      });
      if (error) return toast(error.message, true);

      if (data?.ref_no) {
        await Promise.all([
          supabase.from('transactions').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('ref_no', data.ref_no),
          supabase.from('approvals').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('target_ref', data.ref_no),
          supabase.from('journal_entries').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('tx_ref_no', data.ref_no)
        ]);
      }
      toast(`✅ Transaksi ${data?.ref_no || ''} (${fd.layanan}) terkirim ke meja: TELLERSPV / BOSM / BM`);
    };
  }

  // 5. PAYMENT POINT, QRIS & AUTODEBET
  else if (view === 'payment-qris') {
    const [{ data: rawAccs }, { data: rawPays }] = await Promise.all([
      supabase.from('accounts').select('*').eq('status', 'LIVE'),
      supabase.from('payments').select('*').order('created_at', { ascending: false }).limit(50)
    ]);
    const accs = filterByKelas(rawAccs || []);
    const pays = filterByKelas(rawPays || []).slice(0, 20);
    const opts = accs.length === 0
      ? '<option value="">-- Belum ada rekening LIVE di kelas ini --</option>'
      : accs.map((a) => `<option value="${escapeHtml(a.no_rekening)}">${escapeHtml(a.no_rekening)} — ${escapeHtml(a.nama_rekening)} (${money(a.saldo, a.mata_uang)})</option>`).join('');

    box.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>🧾 Payment Point (PPOB), QRIS, VA Pendidikan &amp; Autodebet (${escapeHtml(currentEmployee.kelas)})</h3></div>
        <form id="f-pay" class="form-grid">
          <select name="kategori">
            <option value="QRIS">QRIS Merchant / Kampus INBI</option>
            <option value="PPOB">PPOB (PLN / PDAM / Telkom / BPJS)</option>
            <option value="VA_PENDIDIKAN">Virtual Account SPP / Pendidikan</option>
            <option value="AUTODEBET">Instruksi Autodebet Rutin</option>
          </select>
          <select name="rekening_sumber" required>${opts}</select>
          <input name="biller_nama" placeholder="Nama Biller / Merchant QRIS" required />
          <input name="id_pelanggan_tagihan" placeholder="ID Pelanggan / Nomor VA" required />
          <input type="number" name="nominal" min="1000" placeholder="Nominal Pembayaran (Rp)" required />
          <button class="btn btn-primary">Proses Pembayaran (Kirim ke TELLERSPV / BOSM / BM)</button>
        </form>
      </div>
      <div class="card">
        <div class="card-header"><h3>📋 Riwayat Pembayaran &amp; QRIS (${escapeHtml(activeKelasLabel)})</h3></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Payment Ref</th>
                <th>Kelas</th>
                <th>Kategori</th>
                <th>Merchant / Biller</th>
                <th>ID Pelanggan</th>
                <th class="text-right">Nominal</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${pays.length === 0 ? `<tr><td colspan="7" style="text-align:center;">Belum ada transaksi pembayaran pada ${escapeHtml(activeKelasLabel)}.</td></tr>` : pays.map((p) => `
                <tr>
                  <td class="mono">${escapeHtml(p.payment_ref)}</td>
                  <td><span class="badge badge-sim">${escapeHtml(p.kelas || '-')}</span></td>
                  <td>${escapeHtml(p.kategori)}</td>
                  <td>${escapeHtml(p.biller_nama)}</td>
                  <td class="mono">${escapeHtml(p.id_pelanggan_tagihan)}</td>
                  <td class="text-right">${money(p.nominal)}</td>
                  <td>${badge(p.status)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('f-pay').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      if (!fd.rekening_sumber) return toast('Pilih rekening sumber terlebih dahulu.', true);

      const { data: txRes, error } = await supabase.rpc('rpc_create_transaction', {
        p_jenis_layanan: 'PAYMENT_QRIS',
        p_sub_layanan: `${fd.kategori}: ${fd.biller_nama}`,
        p_channel: 'QRIS_PPOB',
        p_rekening_asal: fd.rekening_sumber,
        p_rekening_tujuan: '',
        p_bank_tujuan: fd.biller_nama,
        p_nama_penerima: fd.id_pelanggan_tagihan,
        p_mata_uang: 'IDR',
        p_nominal: Number(fd.nominal),
        p_biaya_admin: 2500,
        p_kurs: 1,
        p_berita: `ID Tagihan: ${fd.id_pelanggan_tagihan}`,
        p_status_eksternal: 'SIMULASI_BILLER_TERHUBUNG',
        p_maker_username: currentEmployee.username,
        p_maker_role: currentEmployee.role,
        p_required_roles: ['tellerspv', 'bosm', 'bm']
      });
      if (error) return toast(error.message, true);

      if (txRes?.ref_no) {
        await Promise.all([
          supabase.from('transactions').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('ref_no', txRes.ref_no),
          supabase.from('approvals').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('target_ref', txRes.ref_no),
          supabase.from('journal_entries').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('tx_ref_no', txRes.ref_no)
        ]);
      }

      await supabase.from('payments').insert({
        payment_ref: 'PAY-' + Date.now(),
        tx_ref_no: txRes.ref_no,
        kategori: fd.kategori,
        biller_nama: fd.biller_nama,
        id_pelanggan_tagihan: fd.id_pelanggan_tagihan,
        rekening_sumber: fd.rekening_sumber,
        nominal: Number(fd.nominal),
        biaya_admin: 2500,
        status: 'INAU',
        created_by: currentEmployee.username,
        kelas: currentEmployee.kelas,
        nama_petugas: currentEmployee.nama_petugas
      });
      toast(`✅ Pembayaran ${txRes.ref_no} terkirim ke meja: TELLERSPV / BOSM / BM`);
      renderView('payment-qris');
    };
  }

  // 6. KARTU ATM, BUKU, SDB & PENGADUAN NASABAH
  else if (view === 'card-sdb') {
    const [{ data: rawAccs }, { data: rawCmps }] = await Promise.all([
      supabase.from('accounts').select('*').eq('status', 'LIVE'),
      supabase.from('complaints').select('*').order('created_at', { ascending: false })
    ]);
    const accs = filterByKelas(rawAccs || []);
    const cmps = filterByKelas(rawCmps || []);
    const opts = accs.length === 0
      ? '<option value="">-- Belum ada rekening LIVE di kelas ini --</option>'
      : accs.map((a) => `<option value="${escapeHtml(a.no_rekening)}">${escapeHtml(a.no_rekening)} — ${escapeHtml(a.nama_rekening)} (Kartu: ${escapeHtml(a.status_kartu || 'AKTIF')})</option>`).join('');

    box.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3>💳 Manajemen Kartu ATM, Buku &amp; SDB (${escapeHtml(currentEmployee.kelas)})</h3></div>
          <form id="f-card" class="form-stack">
            <select name="no_rekening" required>${opts}</select>
            <select name="aksi">
              <option value="BLOKIR_KARTU">Blokir Kartu ATM (Hilang / Tertelan)</option>
              <option value="AKTIF_KARTU">Aktifkan / Penerbitan Kartu Baru</option>
              <option value="RESET_PIN">Reset PIN Kartu ATM (Simulasi)</option>
              <option value="GANTI_BUKU">Ganti Buku Tabungan Penuh / Rusak</option>
              <option value="SEWA_SDB">Aktivasi / Sewa Safe Deposit Box (SDB)</option>
            </select>
            <input name="nomor_sdb" placeholder="Nomor Kotak SDB (contoh: SDB-A05, opsional)" />
            <button class="btn btn-primary">Simpan Perubahan Layanan</button>
          </form>
        </div>
        <div class="card">
          <div class="card-header"><h3>🎧 Tiket Pengaduan &amp; Layanan Nasabah (${escapeHtml(currentEmployee.kelas)})</h3></div>
          <form id="f-cmp" class="form-stack">
            <select name="no_rekening">${opts}</select>
            <select name="kategori_layanan">
              <option value="KLAIM_TRANSAKSI">Klaim Transaksi / ATM Gagal</option>
              <option value="PERUBAHAN_DATA">Perubahan Data CIF / Alamat</option>
              <option value="TUTUP_REKENING">Permohonan Penutupan Rekening</option>
            </select>
            <input name="subjek" placeholder="Subjek Pengaduan / Layanan" required />
            <textarea name="deskripsi" rows="2" placeholder="Kronologi lengkap pengaduan..." required></textarea>
            <button class="btn btn-gold">Buat Tiket (Kirim ke CSSPV / BOSM / BOH)</button>
          </form>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h3>📋 Daftar Tiket Layanan &amp; Pengaduan (${escapeHtml(activeKelasLabel)})</h3></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>No. Tiket</th>
                <th>Kelas</th>
                <th>Rekening</th>
                <th>Kategori</th>
                <th>Subjek</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${cmps.length === 0 ? `<tr><td colspan="6" style="text-align:center;">Belum ada tiket pengaduan pada ${escapeHtml(activeKelasLabel)}.</td></tr>` : cmps.map((c) => `
                <tr>
                  <td class="mono">${escapeHtml(c.tiket_no)}</td>
                  <td><span class="badge badge-sim">${escapeHtml(c.kelas || '-')}</span></td>
                  <td class="mono">${escapeHtml(c.no_rekening || '-')}</td>
                  <td>${escapeHtml(c.kategori_layanan)}</td>
                  <td>${escapeHtml(c.subjek)}</td>
                  <td>${badge(c.status)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('f-card').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      if (!fd.no_rekening) return toast('Pilih rekening nasabah terlebih dahulu.', true);
      const upd = {};
      if (fd.aksi === 'BLOKIR_KARTU') upd.status_kartu = 'DIBLOKIR';
      if (fd.aksi === 'AKTIF_KARTU') {
        upd.status_kartu = 'AKTIF';
        upd.no_kartu_simulasi = '5221-' + Math.floor(1000 + Math.random() * 9000) + '-9900-0001';
      }
      if (fd.aksi === 'RESET_PIN') upd.status_pin = 'RESET_OK_' + new Date().toISOString().slice(0, 10);
      if (fd.aksi === 'GANTI_BUKU') upd.no_buku_simulasi = 'BK-' + Math.floor(100000 + Math.random() * 900000);
      if (fd.aksi === 'SEWA_SDB') upd.nomor_sdb = fd.nomor_sdb || 'SDB-001';

      const { error } = await supabase.from('accounts').update(upd).eq('no_rekening', fd.no_rekening);
      if (error) return toast(error.message, true);
      toast('✅ Layanan kartu/buku/SDB berhasil diperbarui!');
      renderView('card-sdb');
    };

    document.getElementById('f-cmp').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const tiket = 'TKT-' + Date.now();
      const { error } = await supabase.from('complaints').insert({
        ...fd,
        tiket_no: tiket,
        status: 'INAU',
        maker_username: currentEmployee.username,
        kelas: currentEmployee.kelas,
        nama_petugas: currentEmployee.nama_petugas
      });
      if (error) return toast(error.message, true);

      await supabase.from('approvals').insert({
        modul: 'PENGADUAN_NASABAH',
        target_table: 'complaints',
        target_ref: tiket,
        ringkasan: `${fd.kategori_layanan}: ${fd.subjek}`,
        nominal: 0,
        required_roles: ['csspv', 'bosm', 'boh'],
        maker_username: currentEmployee.username,
        status: 'INAU',
        kelas: currentEmployee.kelas,
        nama_petugas: currentEmployee.nama_petugas
      });
      toast(`✅ Tiket ${tiket} terkirim ke meja: CSSPV / BOSM / BOH`);
      renderView('card-sdb');
    };
  }

  // 7. PEMBIAYAAN SYARIAH
  else if (view === 'financing') {
    const [{ data: rawCusts }, { data: rawAccs }, { data: rawFins }] = await Promise.all([
      supabase.from('customers').select('*').eq('status', 'LIVE'),
      supabase.from('accounts').select('*').eq('status', 'LIVE'),
      supabase.from('financing').select('*').order('created_at', { ascending: false })
    ]);

    const custs = filterByKelas(rawCusts || []);
    const accs = filterByKelas(rawAccs || []);
    const fins = filterByKelas(rawFins || []);

    box.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>🏦 Pengajuan Pembiayaan Syariah — Margin 8%/Tahun (${escapeHtml(currentEmployee.kelas)})</h3></div>
        <form id="f-fin" class="form-grid">
          <select name="cif" required>
            ${custs.length === 0 ? '<option value="">-- Belum ada CIF LIVE di kelas ini --</option>' : custs.map((c) => `<option value="${escapeHtml(c.cif)}">${escapeHtml(c.cif)} — ${escapeHtml(c.nama_lengkap)}</option>`).join('')}
          </select>
          <select name="rekening_pencairan" required>
            ${accs.length === 0 ? '<option value="">-- Belum ada rekening LIVE di kelas ini --</option>' : accs.map((a) => `<option value="${escapeHtml(a.no_rekening)}">${escapeHtml(a.no_rekening)} — ${escapeHtml(a.nama_rekening)}</option>`).join('')}
          </select>
          <select name="akad">
            <option value="Murabahah">Murabahah (Jual Beli)</option>
            <option value="Mudharabah">Mudharabah (Bagi Hasil)</option>
            <option value="Musyarakah">Musyarakah (Kemitraan)</option>
            <option value="Ijarah">Ijarah (Sewa Manfaat)</option>
            <option value="Rahn">Rahn (Gadai Emas Syariah)</option>
          </select>
          <input type="number" name="plafon" min="100000" placeholder="Plafon Pembiayaan (Rp)" required />
          <input type="number" name="tenor_bulan" value="12" min="1" max="240" placeholder="Tenor (Bulan)" required />
          <input name="tujuan_penggunaan" placeholder="Tujuan & Agunan (misal: Modal Usaha / SHM / Emas)" required />
          <button class="btn btn-primary">Ajukan Pembiayaan (Kirim ke BMGR / BM / BOSM)</button>
        </form>
      </div>
      <div class="card">
        <div class="card-header"><h3>📑 Portofolio Pembiayaan, Cetak SP3/Akad &amp; Angsuran (${escapeHtml(activeKelasLabel)})</h3></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>No. Akad / SP3</th>
                <th>Kelas</th>
                <th>CIF &amp; Akad</th>
                <th class="text-right">Plafon</th>
                <th class="text-right">Sisa Pokok</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${fins.length === 0 ? `<tr><td colspan="7" style="text-align:center;">Belum ada portofolio pembiayaan pada ${escapeHtml(activeKelasLabel)}.</td></tr>` : fins.map((f) => `
                <tr>
                  <td class="mono">${escapeHtml(f.no_akad)}<br/><small>${escapeHtml(f.no_sp3)}</small></td>
                  <td><span class="badge badge-sim">${escapeHtml(f.kelas || '-')}</span></td>
                  <td>${escapeHtml(f.cif)} (<strong>${escapeHtml(f.akad)}</strong>)</td>
                  <td class="text-right">${money(f.plafon)}</td>
                  <td class="text-right">${money(f.sisa_pokok)}</td>
                  <td>${badge(f.status)}</td>
                  <td>
                    <button class="btn btn-sm btn-outline" data-sp3="${escapeHtml(f.no_akad)}">🖨️ SP3/Akad</button>
                    ${f.status === 'LIVE' ? `<button class="btn btn-sm btn-gold" data-angs="${escapeHtml(f.no_akad)}">💰 Bayar Angsuran</button>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('f-fin').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      if (!fd.cif || !fd.rekening_pencairan) return toast('Pastikan CIF dan Rekening Pencairan sudah LIVE.', true);

      const noAkad = 'AKD-' + Date.now();
      const noSp3 = 'SP3-' + Date.now();
      const plafon = Number(fd.plafon);
      const tenor = Number(fd.tenor_bulan);
      const margin = Math.round(plafon * 0.08 * (tenor / 12));
      const total = plafon + margin;
      const angs = Math.round(total / tenor);

      const { error } = await supabase.from('financing').insert({
        no_akad: noAkad,
        no_sp3: noSp3,
        cif: fd.cif,
        rekening_pencairan: fd.rekening_pencairan,
        product_code: 'FIN-SYARIAH',
        jenis_pembiayaan: 'Pembiayaan Syariah',
        akad: fd.akad,
        tujuan_penggunaan: fd.tujuan_penggunaan,
        plafon,
        margin_total: margin,
        total_kewajiban: total,
        tenor_bulan: tenor,
        angsuran_bulanan: angs,
        sisa_pokok: plafon,
        sisa_margin: margin,
        status: 'INAU',
        maker_username: currentEmployee.username,
        kelas: currentEmployee.kelas,
        nama_petugas: currentEmployee.nama_petugas
      });
      if (error) return toast(error.message, true);

      await supabase.from('approvals').insert({
        modul: 'PEMBIAYAAN_SYARIAH',
        target_table: 'financing',
        target_ref: noAkad,
        ringkasan: `Pembiayaan ${fd.akad} CIF ${fd.cif} (${tenor} bln)`,
        nominal: plafon,
        required_roles: ['bmgr', 'bm', 'bosm'],
        maker_username: currentEmployee.username,
        status: 'INAU',
        kelas: currentEmployee.kelas,
        nama_petugas: currentEmployee.nama_petugas
      });
      toast(`✅ Akad ${noAkad} terkirim ke meja: BMGR / BM / BOSM`);
      renderView('financing');
    };

    box.querySelectorAll('[data-sp3]').forEach((b) => {
      b.onclick = () => {
        const f = fins.find((x) => x.no_akad === b.dataset.sp3);
        if (!f) return;
        printDoc(`SP3 & AKAD PEMBIAYAAN SYARIAH (${f.akad.toUpperCase()})`, f.no_akad, `
          <table class="print-table">
            <tr><th>Nomor Akad / SP3</th><td>${escapeHtml(f.no_akad)} / ${escapeHtml(f.no_sp3)}</td></tr>
            <tr><th>Kode Kelas</th><td>${escapeHtml(f.kelas || '-')}</td></tr>
            <tr><th>CIF Nasabah</th><td>${escapeHtml(f.cif)}</td></tr>
            <tr><th>Rekening Pencairan</th><td>${escapeHtml(f.rekening_pencairan)}</td></tr>
            <tr><th>Skema Akad Syariah</th><td><strong>${escapeHtml(f.akad)}</strong> (Estimasi Margin 8% p.a.)</td></tr>
            <tr><th>Plafon Pembiayaan</th><td>${money(f.plafon)}</td></tr>
            <tr><th>Total Margin / Ujiroh</th><td>${money(f.margin_total)}</td></tr>
            <tr><th>Total Kewajiban</th><td><strong>${money(f.total_kewajiban)}</strong></td></tr>
            <tr><th>Jangka Waktu &amp; Angsuran</th><td>${f.tenor_bulan} Bulan — Angsuran: <strong>${money(f.angsuran_bulanan)} / bulan</strong></td></tr>
            <tr><th>Sisa Pokok Berjalan</th><td>${money(f.sisa_pokok)}</td></tr>
            <tr><th>Tujuan &amp; Agunan</th><td>${escapeHtml(f.tujuan_penggunaan)}</td></tr>
            <tr><th>Status Akad</th><td>${escapeHtml(f.status)}</td></tr>
          </table>
        `);
      };
    });

    box.querySelectorAll('[data-angs]').forEach((b) => {
      b.onclick = async () => {
        const f = fins.find((x) => x.no_akad === b.dataset.angs);
        if (!f) return;

        const { data: txRes, error } = await supabase.rpc('rpc_create_transaction', {
          p_jenis_layanan: 'ANGSURAN_PEMBIAYAAN',
          p_sub_layanan: `Angsuran ${f.no_akad} (${f.akad})`,
          p_channel: 'TELLER',
          p_rekening_asal: f.rekening_pencairan,
          p_rekening_tujuan: '',
          p_bank_tujuan: 'PEMBIAYAAN BANKPBSINBI',
          p_nama_penerima: f.no_akad,
          p_mata_uang: 'IDR',
          p_nominal: Number(f.angsuran_bulanan),
          p_biaya_admin: 0,
          p_kurs: 1,
          p_berita: `Pembayaran Angsuran Akad ${f.no_akad}`,
          p_status_eksternal: 'INTERNAL',
          p_maker_username: currentEmployee.username,
          p_maker_role: currentEmployee.role,
          p_required_roles: ['tellerspv', 'bosm', 'bmgr', 'bm']
        });
        if (error) return toast(error.message, true);

        if (txRes?.ref_no) {
          await Promise.all([
            supabase.from('transactions').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('ref_no', txRes.ref_no),
            supabase.from('approvals').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('target_ref', txRes.ref_no),
            supabase.from('journal_entries').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('tx_ref_no', txRes.ref_no)
          ]);
        }

        const porsiPokok = Math.round(Number(f.plafon) / Number(f.tenor_bulan || 1));
        const sisaBaru = Math.max(0, Number(f.sisa_pokok) - porsiPokok);
        await supabase
          .from('financing')
          .update({ sisa_pokok: sisaBaru, status: sisaBaru === 0 ? 'LUNAS' : 'LIVE' })
          .eq('no_akad', f.no_akad);

        toast(`✅ Angsuran ${txRes?.ref_no || ''} terkirim ke meja: TELLERSPV / BOSM / BMGR / BM`);
        renderView('financing');
      };
    });
  }

  // 8. WEALTH, SUKUK, ZISWAF/CWLD & TREASURY
  else if (view === 'wealth-ziswaf') {
    const { data: rawAccs } = await supabase.from('accounts').select('*').eq('status', 'LIVE');
    const accs = filterByKelas(rawAccs || []);
    const opts = accs.length === 0
      ? '<option value="">-- Belum ada rekening LIVE di kelas ini --</option>'
      : accs.map((a) => `<option value="${escapeHtml(a.no_rekening)}">${escapeHtml(a.no_rekening)} — ${escapeHtml(a.nama_rekening)} (${money(a.saldo, a.mata_uang)})</option>`).join('');

    box.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>🌐 Wealth Management: ZISWAF/CWLD, Sukuk, BSI Private &amp; Treasury (${escapeHtml(currentEmployee.kelas)})</h3></div>
        <form id="f-spesial" class="form-grid">
          <select name="jenis">
            <option value="ZISWAF_CWLD">Zakat, Infak, Sedekah &amp; Wakaf Uang (CWLD)</option>
            <option value="SUKUK_REKSADANA">Pembelian Sukuk Ritel / Reksa Dana Syariah</option>
            <option value="BSI_PRIVATE">Layanan Nasabah Prioritas / BSI Private</option>
            <option value="TRADE_TREASURY">Trade Finance (LC / SKBDN) &amp; Treasury Valas</option>
          </select>
          <select name="asal" required>${opts}</select>
          <input name="detail" placeholder="Nama Program ZISWAF / Seri Sukuk / Jenis LC / Pasangan Valas" required />
          <input type="number" name="nominal" min="10000" placeholder="Nominal (Rp)" required />
          <button class="btn btn-primary">Ajukan Transaksi Khusus (Kirim ke BOSM / BM / BOH)</button>
        </form>
      </div>
    `;

    document.getElementById('f-spesial').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      if (!fd.asal) return toast('Pilih rekening sumber terlebih dahulu.', true);

      const { data, error } = await supabase.rpc('rpc_create_transaction', {
        p_jenis_layanan: fd.jenis,
        p_sub_layanan: `${fd.jenis}: ${fd.detail}`,
        p_channel: 'CABANG_KHUSUS',
        p_rekening_asal: fd.asal,
        p_rekening_tujuan: '',
        p_bank_tujuan: 'MITRA SYARIAH SIMULASI',
        p_nama_penerima: fd.detail,
        p_mata_uang: 'IDR',
        p_nominal: Number(fd.nominal),
        p_biaya_admin: 0,
        p_kurs: 1,
        p_berita: fd.detail,
        p_status_eksternal: 'SIMULASI_EKSTERNAL',
        p_maker_username: currentEmployee.username,
        p_maker_role: currentEmployee.role,
        p_required_roles: ['bosm', 'bm', 'boh']
      });
      if (error) return toast(error.message, true);

      if (data?.ref_no) {
        await Promise.all([
          supabase.from('transactions').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('ref_no', data.ref_no),
          supabase.from('approvals').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('target_ref', data.ref_no),
          supabase.from('journal_entries').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('tx_ref_no', data.ref_no)
        ]);
      }
      toast(`✅ Transaksi ${data?.ref_no || ''} terkirim ke meja: BOSM / BM / BOH`);
    };
  }

  // 9. GEMINI AI
  else if (view === 'gemini-ai') {
    const savedKey = localStorage.getItem('bankpbsinbi_gemini_key') || '';
    box.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>✨ Asisten Analis Pembiayaan &amp; Audit Syariah — Gemini AI (${escapeHtml(activeKelasLabel)})</h3></div>
        <div class="form-stack">
          <div class="form-group">
            <label>Gemini API Key (Disimpan lokal pada browser di HP/perangkat Anda)</label>
            <input type="password" id="gemini-key" value="${escapeHtml(savedKey)}" placeholder="AIzaSy..." />
          </div>
          <div class="form-group">
            <label>Skenario / Kasus Praktikum yang Ingin Dianalisis</label>
            <textarea id="gemini-prompt" rows="4" placeholder="Contoh: Analisis kelayakan pembiayaan Murabahah Rp 50.000.000 tenor 24 bulan untuk UMKM kuliner beserta kepatuhan Fatwa DSN-MUI..."></textarea>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="btn-run-gemini" class="btn btn-primary">✨ Analisis Kasus Praktikum</button>
            <button id="btn-audit-gemini" class="btn btn-gold">🛡️ Audit 10 Transaksi Terakhir Kelas ${escapeHtml(currentEmployee.kelas)}</button>
          </div>
          <div id="gemini-result" class="ai-output hidden"></div>
        </div>
      </div>
    `;

    document.getElementById('btn-run-gemini').onclick = async () => {
      localStorage.setItem('bankpbsinbi_gemini_key', document.getElementById('gemini-key').value.trim());
      const promptVal = document.getElementById('gemini-prompt').value.trim();
      const out = document.getElementById('gemini-result');
      if (!promptVal) return toast('Tuliskan skenario atau kasus praktikum terlebih dahulu.', true);
      out.classList.remove('hidden');
      out.textContent = 'Sedang menganalisis dengan Gemini 2.5 Flash...';
      try {
        out.textContent = await askGeminiSyariah(promptVal);
      } catch (e) {
        out.textContent = 'Error: ' + e.message;
      }
    };

    document.getElementById('btn-audit-gemini').onclick = async () => {
      localStorage.setItem('bankpbsinbi_gemini_key', document.getElementById('gemini-key').value.trim());
      const { data: rawTxs } = await supabase
        .from('transactions')
        .select('ref_no,kelas,nama_petugas,sub_layanan,nominal,status,maker_username,checker_username')
        .order('created_at', { ascending: false })
        .limit(40);
      const txs = filterByKelas(rawTxs || []).slice(0, 10);
      const out = document.getElementById('gemini-result');
      out.classList.remove('hidden');
      out.textContent = `Mengaudit 10 transaksi terakhir pada ${activeKelasLabel}...`;
      try {
        out.textContent = await askGeminiSyariah(
          `Audit kepatuhan operasional syariah & prinsip pengendalian internal maker-checker atas 10 transaksi terakhir pada ${activeKelasLabel}:
` +
          JSON.stringify(txs, null, 2)
        );
      } catch (e) {
        out.textContent = 'Error: ' + e.message;
      }
    };
  }

  // 10. ACCOUNTING REPORTS (JURNAL DOUBLE-ENTRY & NERACA SALDO)
  else if (view === 'accounting-reports') {
    const { data: rawJrns } = await supabase
      .from('journal_entries')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);

    const jrns = filterByKelas(rawJrns || []).slice(0, 100);
    let totD = 0;
    let totK = 0;
    jrns.forEach((j) => {
      if (String(j.posisi || '').toUpperCase() === 'DEBIT') totD += Number(j.nominal || 0);
      else totK += Number(j.nominal || 0);
    });
    const statusNeraca = totD === totK ? 'SEIMBANG (BALANCED)' : `SELISIH (${money(Math.abs(totD - totK))})`;

    box.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Total Debit</div><div class="kpi-value">${money(totD)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Total Kredit</div><div class="kpi-value">${money(totK)}</div></div>
        <div class="kpi-card gold"><div class="kpi-label">Status Neraca</div><div class="kpi-value">${statusNeraca}</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <h3>📑 Jurnal Otomatis Double-Entry (${escapeHtml(activeKelasLabel)})</h3>
          <button id="btn-print-jurnal" class="btn btn-sm btn-primary">🖨️ Cetak Jurnal / PDF</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ref Transaksi</th>
                <th>Kelas</th>
                <th>COA</th>
                <th>Nama Akun</th>
                <th class="text-right">Debit</th>
                <th class="text-right">Kredit</th>
              </tr>
            </thead>
            <tbody>
              ${jrns.length === 0 ? `<tr><td colspan="6" style="text-align:center;">Belum ada entri jurnal pada ${escapeHtml(activeKelasLabel)}.</td></tr>` : jrns.map((j) => `
                <tr>
                  <td class="mono">${escapeHtml(j.tx_ref_no)}</td>
                  <td><span class="badge badge-sim">${escapeHtml(j.kelas || '-')}</span></td>
                  <td class="mono">${escapeHtml(j.kode_coa)}</td>
                  <td>${escapeHtml(j.nama_coa)}</td>
                  <td class="text-right">${String(j.posisi).toUpperCase() === 'DEBIT' ? money(j.nominal) : '-'}</td>
                  <td class="text-right">${String(j.posisi).toUpperCase() === 'KREDIT' ? money(j.nominal) : '-'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('btn-print-jurnal').onclick = () => {
      const rowsHtml = jrns.map((j) => `
        <tr>
          <td>${escapeHtml(j.tx_ref_no)}</td>
          <td>${escapeHtml(j.kode_coa)}</td>
          <td>${escapeHtml(j.nama_coa)}</td>
          <td style="text-align:right;">${String(j.posisi).toUpperCase() === 'DEBIT' ? money(j.nominal) : '-'}</td>
          <td style="text-align:right;">${String(j.posisi).toUpperCase() === 'KREDIT' ? money(j.nominal) : '-'}</td>
        </tr>
      `).join('');

      printDoc(`LAPORAN JURNAL DOUBLE-ENTRY & NERACA SALDO (${activeKelasLabel})`, `JRN-${currentEmployee.kelas}-${Date.now()}`, `
        <p><strong>Total Debit:</strong> ${money(totD)} | <strong>Total Kredit:</strong> ${money(totK)} | <strong>Status Neraca:</strong> ${statusNeraca}</p>
        <table class="print-table">
          <thead>
            <tr><th>Ref Transaksi</th><th>Kode COA</th><th>Nama Akun</th><th>Debit</th><th>Kredit</th></tr>
          </thead>
          <tbody>${rowsHtml || '<tr><td colspan="5">Tidak ada data jurnal.</td></tr>'}</tbody>
        </table>
      `);
    };
  }

  // 11. AUDIT TRAIL & REVERSAL
  else if (view === 'audit-trail') {
    const [{ data: rawLogs }, { data: rawTxs }] = await Promise.all([
      supabase.from('audit_log').select('*').order('waktu', { ascending: false }).limit(100),
      supabase.from('transactions').select('*').in('status', ['LIVE', 'COMPLETED']).eq('is_reversal', false).order('created_at', { ascending: false }).limit(50)
    ]);

    const logs = filterByKelas(rawLogs || []).slice(0, 50);
    const txs = filterByKelas(rawTxs || []).slice(0, 20);

    box.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>↩️ Reversal Transaksi (${escapeHtml(currentEmployee.kelas)})</h3></div>
        <form id="f-rev" class="form-grid">
          <select name="ref_no" required>
            ${txs.length === 0 ? '<option value="">-- Tidak ada transaksi LIVE/COMPLETED untuk direversal --</option>' : txs.map((t) => `<option value="${escapeHtml(t.ref_no)}">${escapeHtml(t.ref_no)} — ${escapeHtml(t.sub_layanan)} (${money(t.nominal, t.mata_uang)})</option>`).join('')}
          </select>
          <input name="alasan" placeholder="Alasan koreksi / reversal transaksi" required />
          <button class="btn btn-danger">Jalankan Reversal</button>
        </form>
      </div>
      <div class="card">
        <div class="card-header"><h3>🛡️ Audit Trail Append-Only (${escapeHtml(activeKelasLabel)})</h3></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Kelas</th>
                <th>Pegawai</th>
                <th>Role</th>
                <th>Aksi</th>
                <th>Referensi</th>
              </tr>
            </thead>
            <tbody>
              ${logs.length === 0 ? `<tr><td colspan="6" style="text-align:center;">Belum ada catatan audit pada ${escapeHtml(activeKelasLabel)}.</td></tr>` : logs.map((l) => `
                <tr>
                  <td>${new Date(l.waktu).toLocaleString('id-ID')}</td>
                  <td><span class="badge badge-sim">${escapeHtml(l.kelas || '-')}</span></td>
                  <td><strong>${escapeHtml(l.actor_username)}</strong></td>
                  <td>${escapeHtml(l.actor_role)}</td>
                  <td>${escapeHtml(l.aksi)}</td>
                  <td class="mono">${escapeHtml(l.referensi)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('f-rev').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      if (!fd.ref_no) return toast('Pilih referensi transaksi yang akan direversal.', true);

      const { data, error } = await supabase.rpc('rpc_reverse_transaction', {
        p_ref_no: fd.ref_no,
        p_alasan: `[${currentEmployee.kelas} - ${currentEmployee.nama_petugas}] ${fd.alasan}`,
        p_actor_username: currentEmployee.username,
        p_actor_role: currentEmployee.role
      });
      if (error) return toast(error.message, true);

      if (data?.reversal_ref) {
        await Promise.all([
          supabase.from('transactions').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('ref_no', data.reversal_ref),
          supabase.from('journal_entries').update({ kelas: currentEmployee.kelas, nama_petugas: currentEmployee.nama_petugas }).eq('tx_ref_no', data.reversal_ref)
        ]);
      }
      toast('✅ Reversal berhasil: ' + (data?.reversal_ref || ''));
      renderView('audit-trail');
    };
  }
}

document.getElementById('login-form').onsubmit = async (e) => {
  e.preventDefault();
  const errBox = document.getElementById('login-error');
  errBox.classList.add('hidden');
  try {
    await login(
      document.getElementById('login-username').value,
      document.getElementById('login-password').value,
      document.getElementById('login-kelas').value,
      document.getElementById('login-petugas').value
    );
    enterApp(currentEmployee);
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hidden');
  }
};

document.querySelectorAll('.nav-item, .mob-item').forEach((btn) => {
  btn.onclick = () => switchView(btn.dataset.view);
});

const doLogout = async () => {
  if (pollingTimer) clearInterval(pollingTimer);
  if (realtimeChannel) supabase.removeChannel(realtimeChannel);
  await supabase.auth.signOut();
  localStorage.removeItem('bankpbsinbi_emp');
  location.reload();
};
document.getElementById('btn-logout').onclick = doLogout;
document.getElementById('btn-mobile-logout').onclick = doLogout;

(async () => {
  const lastKelas = localStorage.getItem('bankpbsinbi_last_kelas');
  const lastPetugas = localStorage.getItem('bankpbsinbi_last_petugas');
  const kelasInput = document.getElementById('login-kelas');
  const petugasInput = document.getElementById('login-petugas');
  if (kelasInput && lastKelas) kelasInput.value = lastKelas;
  if (petugasInput && lastPetugas) petugasInput.value = lastPetugas;

  const { data: { session } } = await supabase.auth.getSession();
  const saved = localStorage.getItem('bankpbsinbi_emp');
  if (session && saved) {
    try {
      const parsed = JSON.parse(saved);
      enterApp(parsed);
    } catch (_) {
      localStorage.removeItem('bankpbsinbi_emp');
    }
  }
})();
