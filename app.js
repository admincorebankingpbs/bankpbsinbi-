const SUPABASE_URL = 'https://dyauujhoxgkjyqlknezn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_QBwV8Oc-e13nElI4MpcJ_Q_L9doXUiC';
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentEmployee = null;
let currentView = 'dashboard';
let knownTaskIds = new Set();
let isFirstLoad = true;

const money = (val, cur = 'IDR') =>
  cur === 'USD'
    ? 'USD ' + Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })
    : 'Rp ' + Number(val || 0).toLocaleString('id-ID');

const badge = (st) => {
  const s = String(st || '').toUpperCase();
  const cls = { INAU: 'badge-inau', IHLD: 'badge-ihld', LIVE: 'badge-live', COMPLETED: 'badge-completed', LUNAS: 'badge-completed', REJECTED: 'badge-rejected', REVERSED: 'badge-rejected' }[s] || 'badge-sim';
  return `<span class="badge ${cls}">${s}</span>`;
};

function toast(msg, isErr = false) {
  const el = document.createElement('div');
  el.className = 'toast' + (isErr ? ' error' : '');
  el.textContent = msg;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 6000);
}

function isMyApprovalTask(app, emp) {
  if (!emp || ['COMPLETED', 'REJECTED'].includes(app.status)) return false;
  if (app.maker_username.toLowerCase() === emp.username.toLowerCase()) return false;
  if (app.status === 'LIVE') return ['backoffice', 'boh', 'dosen'].includes(emp.role);
  return app.required_roles.includes(emp.role) || emp.role === 'dosen';
}

async function checkIncomingJobs() {
  if (!currentEmployee) return;
  const { data: apps } = await supabase.from('approvals').select('*').order('created_at', { ascending: false });
  if (!apps) return;

  const myTasks = apps.filter((a) => isMyApprovalTask(a, currentEmployee));
  const badgeEl = document.getElementById('badge-approvals');
  if (badgeEl) badgeEl.textContent = myTasks.length;

  let adaBaru = false;
  myTasks.forEach((t) => {
    if (!knownTaskIds.has(t.id)) {
      knownTaskIds.add(t.id);
      if (!isFirstLoad) {
        adaBaru = true;
        toast(`🔔 JOB BARU dari ${t.maker_username.toUpperCase()}: ${t.ringkasan}`);
      }
    }
  });
  isFirstLoad = false;
  if (adaBaru && ['dashboard', 'approvals'].includes(currentView)) {
    renderView(currentView);
  }
}

function printDoc(judul, noDok, htmlBody) {
  document.getElementById('print-area').innerHTML = `
    <div style="border-bottom:2px solid #134E4A;padding-bottom:8px;margin-bottom:12px;">
      <strong>BANKPBSINBI — LABORATORIUM PERBANKAN SYARIAH INBI</strong><br/>
      <small>No. Dokumen: ${noDok} | Dicetak: ${new Date().toLocaleString('id-ID')} | Oleh: ${currentEmployee?.full_name || '-'}</small>
    </div>
    <div style="border:1px solid #991B1B;color:#991B1B;padding:4px;text-align:center;font-size:10px;font-weight:bold;margin-bottom:10px;">
      DOKUMEN SIMULASI EDUKASI — BUKAN DOKUMEN RESMI BSI &amp; TIDAK BERNILAI UANG SUNGGUHAN
    </div>
    <h2 style="text-align:center;margin-bottom:12px;">${judul}</h2>
    ${htmlBody}`;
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
      contents: [{ parts: [{ text: `Anda adalah Senior Sharia Banking Analyst & Internal Auditor pada laboratorium praktikum bankpbsinbi. Berikan analisis ringkas, terstruktur, dan sesuai Fatwa DSN-MUI:\n\n${promptText}` }] }]
    })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || 'Gagal menghubungi Gemini API');
  return json.candidates?.[0]?.content?.parts?.[0]?.text || 'Tidak ada respons.';
}

async function login(username, password) {
  const uname = username.trim().toLowerCase();
  const { data: profiles, error: pErr } = await supabase.rpc('rpc_get_employee_profile', { p_username: uname });
  if (pErr) throw new Error(pErr.message);
  const profile = Array.isArray(profiles) ? profiles[0] : profiles;
  if (!profile) throw new Error('Profil pegawai tidak ditemukan.');

  const { error: aErr } = await supabase.auth.signInWithPassword({ email: profile.email, password });
  if (aErr) throw new Error('Login gagal: ' + aErr.message);

  currentEmployee = profile;
  localStorage.setItem('bankpbsinbi_emp', JSON.stringify(profile));
}

function enterApp(emp) {
  currentEmployee = emp;
  knownTaskIds.clear();
  isFirstLoad = true;
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  document.getElementById('sb-user-name').textContent = emp.full_name;
  document.getElementById('sb-user-role').textContent = emp.jabatan_label;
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
  document.querySelectorAll('.nav-item, .mob-item').forEach((el) => el.classList.toggle('active', el.dataset.view === view));
  renderView(view);
}

async function renderView(view) {
  const box = document.getElementById('view-container');
  const { data: apps } = await supabase.from('approvals').select('*').order('created_at', { ascending: false });
  const myTasks = (apps || []).filter((a) => isMyApprovalTask(a, currentEmployee));
  document.getElementById('badge-approvals').textContent = myTasks.length;

  // 1. DASHBOARD
  if (view === 'dashboard') {
    const [{ data: accs }, { data: txs }, { data: fins }] = await Promise.all([
      supabase.from('accounts').select('*'),
      supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(20),
      supabase.from('financing').select('*')
    ]);
    const dpkIdr = (accs || []).filter((a) => a.status === 'LIVE' && a.mata_uang === 'IDR').reduce((s, a) => s + Number(a.saldo), 0);
    const dpkUsd = (accs || []).filter((a) => a.status === 'LIVE' && a.mata_uang === 'USD').reduce((s, a) => s + Number(a.saldo), 0);
    const osFin = (fins || []).filter((f) => f.status === 'LIVE').reduce((s, f) => s + Number(f.sisa_pokok), 0);
    box.innerHTML = `
      ${myTasks.length > 0 ? `<div class="info-box" style="border-left-color:#D97706;background:#FEF3C7;color:#92400E;">🔔 <strong>Ada ${myTasks.length} tugas otorisasi masuk ke meja Anda (${currentEmployee.username.toUpperCase()})!</strong> Ketuk menu <strong>Otorisasi</strong> untuk menyetujui.</div>` : ''}
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">DPK Rupiah (LIVE)</div><div class="kpi-value">${money(dpkIdr)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Simpanan Valas (USD)</div><div class="kpi-value">${money(dpkUsd, 'USD')}</div></div>
        <div class="kpi-card gold"><div class="kpi-label">Pembiayaan LIVE</div><div class="kpi-value">${money(osFin)}</div></div>
        <div class="kpi-card gold"><div class="kpi-label">Job Meja ${currentEmployee.username.toUpperCase()}</div><div class="kpi-value">${myTasks.length} Antrean</div></div>
      </div>
      <div class="card">
        <div class="card-header"><h3>📡 Arus Transaksi Realtime Antar Meja</h3></div>
        <div class="table-wrap"><table><thead><tr><th>Ref</th><th>Layanan</th><th>Asal → Tujuan</th><th class="text-right">Nominal</th><th>Status</th><th>Slip</th></tr></thead>
        <tbody>${(txs || []).map((t) => `<tr><td class="mono">${t.ref_no}</td><td><strong>${t.sub_layanan}</strong><br/><small>${t.status_eksternal}</small></td><td class="mono">${t.rekening_asal || 'TUNAI'} → ${t.rekening_tujuan || t.bank_tujuan}</td><td class="text-right"><strong>${money(t.nominal, t.mata_uang)}</strong></td><td>${badge(t.status)}</td><td><button class="btn btn-sm btn-outline" data-slip="${t.ref_no}">🖨️</button></td></tr>`).join('')}</tbody></table></div>
      </div>`;
    box.querySelectorAll('[data-slip]').forEach((b) => b.onclick = () => {
      const tx = txs.find((x) => x.ref_no === b.dataset.slip);
      printDoc('SLIP BUKTI TRANSAKSI', tx.ref_no, `<table class="print-table"><tr><th>Ref</th><td>${tx.ref_no}</td></tr><tr><th>Layanan</th><td>${tx.sub_layanan}</td></tr><tr><th>Asal</th><td>${tx.rekening_asal || 'TUNAI'}</td></tr><tr><th>Tujuan</th><td>${tx.rekening_tujuan || tx.bank_tujuan}</td></tr><tr><th>Nominal</th><td>${money(tx.nominal, tx.mata_uang)}</td></tr><tr><th>Status</th><td>${tx.status}</td></tr></table>`);
    });
  }

  // 2. OTORISASI MAKER-CHECKER & BACK OFFICE
  else if (view === 'approvals') {
    box.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>✅ Antrean Otorisasi Meja ${currentEmployee.username.toUpperCase()} (${myTasks.length} Tugas Anda)</h3></div>
        <div class="table-wrap"><table><thead><tr><th>Modul &amp; Ref</th><th>Ringkasan</th><th class="text-right">Nominal</th><th>Dari → Tujuan Meja</th><th>Status</th><th>Tindakan</th></tr></thead>
        <tbody>${(apps || []).map((a) => {
          const self = a.maker_username.toLowerCase() === currentEmployee.username.toLowerCase();
          const done = ['COMPLETED', 'REJECTED'].includes(a.status);
          const ok = !done && !self && (a.required_roles.includes(currentEmployee.role) || currentEmployee.role === 'dosen');
          const isBo = a.status === 'LIVE' && ['backoffice', 'boh', 'dosen'].includes(currentEmployee.role);
          const targetLabel = a.status === 'LIVE' ? 'BACKOFFICE / BOH' : a.required_roles.map((r) => r.toUpperCase()).join(' / ');
          return `<tr><td><strong>${a.modul}</strong><br/><span class="mono">${a.target_ref}</span></td><td>${a.ringkasan}</td><td class="text-right">${money(a.nominal)}</td><td><strong>${a.maker_username}</strong> → <span class="badge badge-sim">${targetLabel}</span></td><td>${badge(a.status)}</td>
          <td>${done ? `Selesai (${a.checker_username || '-'})` : self ? `<span class="badge badge-rejected">Terkirim ke ${targetLabel}</span>` : isBo ? `<button class="btn btn-sm btn-primary" data-id="${a.id}" data-act="COMPLETE_BO">✔️ Selesai BO</button>` : ok ? `<button class="btn btn-sm btn-primary" data-id="${a.id}" data-act="APPROVE_LIVE">Setujui</button> <button class="btn btn-sm btn-warning" data-id="${a.id}" data-act="IHLD">Hold</button> <button class="btn btn-sm btn-danger" data-id="${a.id}" data-act="REJECT">Tolak</button>` : `<small>Khusus meja: <strong>${targetLabel}</strong></small>`}</td></tr>`;
        }).join('')}</tbody></table></div>
      </div>`;
    box.querySelectorAll('[data-id]').forEach((b) => b.onclick = async () => {
      const { error } = await supabase.rpc('rpc_process_approval', { p_approval_id: b.dataset.id, p_action: b.dataset.act, p_checker_username: currentEmployee.username, p_checker_role: currentEmployee.role, p_catatan: 'Otorisasi praktikum' });
      if (error) return toast(error.message, true);
      toast('Status diperbarui: ' + b.dataset.act);
      renderView('approvals');
    });
  }

  // 3. CIF, REKENING & REKENING KORAN
  else if (view === 'cif-accounts') {
    const [{ data: custs }, { data: accs }, { data: prods }, { data: txs }] = await Promise.all([
      supabase.from('customers').select('*').order('created_at', { ascending: false }),
      supabase.from('accounts').select('*').order('created_at', { ascending: false }),
      supabase.from('products').select('*'),
      supabase.from('transactions').select('*').order('created_at', { ascending: false })
    ]);
    box.innerHTML = `
      <div class="grid-2">
        <div class="card"><div class="card-header"><h3>👤 Buat CIF Nasabah Baru</h3></div>
          <form id="f-cif" class="form-stack">
            <input name="nama_lengkap" placeholder="Nama Lengkap (Fiktif)" required />
            <input name="nik_simulasi" placeholder="NIK / NPWP Simulasi" required />
            <select name="segmen"><option value="REGULER">REGULER</option><option value="UMKM">UMKM</option><option value="KORPORASI">KORPORASI</option><option value="BSI_PRIVATE">BSI PRIVATE</option></select>
            <input name="nama_ibu_kandung" placeholder="Nama Ibu Kandung" required />
            <input name="alamat" placeholder="Alamat Domisili" required />
            <button class="btn btn-primary">Simpan CIF (Kirim ke CSSPV / BOSM)</button>
          </form>
        </div>
        <div class="card"><div class="card-header"><h3>💳 Buka Rekening (Tabungan/Giro/Deposito/Valas)</h3></div>
          <form id="f-acc" class="form-stack">
            <select name="cif" required>${(custs || []).filter((c) => c.status === 'LIVE').map((c) => `<option value="${c.cif}">${c.cif} — ${c.nama_lengkap}</option>`).join('')}</select>
            <select name="product_code" required>${(prods || []).filter((p) => ['TABUNGAN', 'GIRO', 'DEPOSITO', 'BSI_PRIVATE', 'LAYANAN_KHUSUS'].includes(p.kategori)).map((p) => `<option value="${p.kode_produk}">${p.nama_produk} (${p.akad} - ${p.mata_uang})</option>`).join('')}</select>
            <input name="nama_rekening" placeholder="Nama Tercetak di Buku/Rekening" required />
            <input type="number" name="jangka_waktu_bulan" value="0" placeholder="Tenor Deposito (Bulan, 0 jika tabungan)" />
            <button class="btn btn-primary">Buka Rekening (Kirim ke CSSPV / BOSM)</button>
          </form>
        </div>
      </div>
      <div class="card"><div class="card-header"><h3>Daftar Rekening &amp; Cetak Rekening Koran</h3></div>
        <div class="table-wrap"><table><thead><tr><th>No. Rekening</th><th>CIF</th><th>Nama Rekening</th><th>Produk</th><th class="text-right">Saldo</th><th>Status</th><th>Cetak</th></tr></thead>
        <tbody>${(accs || []).map((a) => `<tr><td class="mono"><strong>${a.no_rekening}</strong></td><td class="mono">${a.cif}</td><td>${a.nama_rekening}</td><td>${a.product_code}</td><td class="text-right"><strong>${money(a.saldo, a.mata_uang)}</strong></td><td>${badge(a.status)}</td><td><button class="btn btn-sm btn-outline" data-rc="${a.no_rekening}">🖨️ Rek. Koran</button></td></tr>`).join('')}</tbody></table></div>
      </div>`;
    document.getElementById('f-cif').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const cif = 'CIF-' + new Date().getFullYear() + Math.floor(1000 + Math.random() * 9000);
      const { error } = await supabase.from('customers').insert({ ...fd, cif, status: 'INAU', created_by: currentEmployee.username });
      if (error) return toast(error.message, true);
      await supabase.from('approvals').insert({ modul: 'CIF_NASABAH', target_table: 'customers', target_ref: cif, ringkasan: `CIF Baru: ${fd.nama_lengkap}`, nominal: 0, required_roles: ['csspv', 'bosm', 'bm'], maker_username: currentEmployee.username, status: 'INAU' });
      toast(`✅ CIF ${cif} terkirim ke meja: CSSPV / BOSM / BM`);
      renderView('cif-accounts');
    };
    document.getElementById('f-acc').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const prod = prods.find((p) => p.kode_produk === fd.product_code);
      const noRek = '700' + Math.floor(1000000 + Math.random() * 9000000);
      const { error } = await supabase.from('accounts').insert({ ...fd, no_rekening: noRek, mata_uang: prod?.mata_uang || 'IDR', saldo: 0, jangka_waktu_bulan: Number(fd.jangka_waktu_bulan || 0), status: 'INAU', created_by: currentEmployee.username });
      if (error) return toast(error.message, true);
      await supabase.from('approvals').insert({ modul: 'PEMBUKAAN_REKENING', target_table: 'accounts', target_ref: noRek, ringkasan: `Buka Rek ${fd.product_code} a.n. ${fd.nama_rekening}`, nominal: 0, required_roles: ['csspv', 'bosm', 'bm'], maker_username: currentEmployee.username, status: 'INAU' });
      toast(`✅ Rekening ${noRek} terkirim ke meja: CSSPV / BOSM / BM`);
      renderView('cif-accounts');
    };
    box.querySelectorAll('[data-rc]').forEach((b) => b.onclick = () => {
      const acc = accs.find((x) => x.no_rekening === b.dataset.rc);
      const mut = (txs || []).filter((t) => t.rekening_asal === acc.no_rekening || t.rekening_tujuan === acc.no_rekening);
      const rows = mut.map((m) => `<tr><td>${m.ref_no}</td><td>${m.sub_layanan}</td><td class="text-right">${money(m.nominal, acc.mata_uang)}</td><td>${m.status}</td></tr>`).join('');
      printDoc('REKENING KORAN NASABAH', `RC-${acc.no_rekening}`, `<p><strong>No. Rek:</strong> ${acc.no_rekening} | <strong>Nama:</strong> ${acc.nama_rekening} | <strong>Saldo:</strong> ${money(acc.saldo, acc.mata_uang)}</p><table class="print-table"><thead><tr><th>Ref</th><th>Keterangan</th><th>Nominal</th><th>Status</th></tr></thead><tbody>${rows || '<tr><td colspan="4">Belum ada mutasi.</td></tr>'}</tbody></table>`);
    });
  }

  // 4. KAS TELLER, TRANSFER & KLIRING
  else if (view === 'teller-transfer') {
    const { data: accs } = await supabase.from('accounts').select('*').eq('status', 'LIVE');
    const opts = (accs || []).map((a) => `<option value="${a.no_rekening}">${a.no_rekening} — ${a.nama_rekening} (${money(a.saldo, a.mata_uang)})</option>`).join('');
    box.innerHTML = `
      <div class="grid-2">
        <div class="card"><div class="card-header"><h3>💵 Setor / Tarik Tunai Teller</h3></div>
          <form id="f-kas" class="form-stack">
            <select name="jenis"><option value="SETOR">Setoran Tunai</option><option value="TARIK">Penarikan Tunai</option></select>
            <select name="rek" required>${opts}</select>
            <input type="number" name="nominal" min="1000" placeholder="Nominal" required />
            <input name="berita" placeholder="Berita transaksi" value="Transaksi Kas Cabang" />
            <button class="btn btn-primary">Kirim ke Otorisasi (TELLERSPV / BOSM)</button>
          </form>
        </div>
        <div class="card"><div class="card-header"><h3>🔁 Overbooking, BI-FAST, SKN, RTGS &amp; Kliring</h3></div>
          <form id="f-trf" class="form-stack">
            <select name="layanan"><option value="OVERBOOKING">Pemindahbukuan Internal</option><option value="TRANSFER_ANTARBANK">Transfer BI-FAST / SKN / RTGS</option><option value="KLIRING_INKASO">Kliring Warkat / Inkaso</option></select>
            <select name="asal" required>${opts}</select>
            <input name="tujuan" placeholder="No. Rekening Tujuan / Nomor Warkat" required />
            <input name="bank" placeholder="Bank Tujuan" value="BSI / Bank Lain (Simulasi)" />
            <input type="number" name="nominal" min="1000" placeholder="Nominal" required />
            <button class="btn btn-gold">Proses Transfer / Kliring (INAU)</button>
          </form>
        </div>
      </div>`;
    document.getElementById('f-kas').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const isSetor = fd.jenis === 'SETOR';
      const { data, error } = await supabase.rpc('rpc_create_transaction', {
        p_jenis_layanan: 'TELLER_KAS', p_sub_layanan: isSetor ? 'Setoran Tunai' : 'Penarikan Tunai', p_channel: 'TELLER',
        p_rekening_asal: isSetor ? '' : fd.rek, p_rekening_tujuan: isSetor ? fd.rek : '', p_bank_tujuan: 'KAS VAULT CABANG',
        p_nama_penerima: fd.rek, p_mata_uang: 'IDR', p_nominal: Number(fd.nominal), p_biaya_admin: 0, p_kurs: 1,
        p_berita: fd.berita, p_status_eksternal: 'INTERNAL', p_maker_username: currentEmployee.username, p_maker_role: currentEmployee.role, p_required_roles: ['tellerspv', 'bosm', 'bm']
      });
      if (error) return toast(error.message, true);
      toast(`✅ Tiket Kas ${data.ref_no} terkirim ke meja: TELLERSPV / BOSM / BM`);
    };
    document.getElementById('f-trf').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const { data, error } = await supabase.rpc('rpc_create_transaction', {
        p_jenis_layanan: fd.layanan, p_sub_layanan: fd.layanan, p_channel: 'CABANG',
        p_rekening_asal: fd.asal, p_rekening_tujuan: fd.tujuan, p_bank_tujuan: fd.bank,
        p_nama_penerima: fd.tujuan, p_mata_uang: 'IDR', p_nominal: Number(fd.nominal), p_biaya_admin: fd.layanan === 'TRANSFER_ANTARBANK' ? 2500 : 0, p_kurs: 1,
        p_berita: fd.layanan, p_status_eksternal: 'SIMULASI_BI_FAST_KLIRING', p_maker_username: currentEmployee.username, p_maker_role: currentEmployee.role, p_required_roles: ['tellerspv', 'bosm', 'bm']
      });
      if (error) return toast(error.message, true);
      toast(`✅ Transaksi ${data.ref_no} terkirim ke meja: TELLERSPV / BOSM / BM`);
    };
  }

  // 5. PAYMENT POINT, QRIS & AUTODEBET
  else if (view === 'payment-qris') {
    const [{ data: accs }, { data: pays }] = await Promise.all([
      supabase.from('accounts').select('*').eq('status', 'LIVE'),
      supabase.from('payments').select('*').order('created_at', { ascending: false }).limit(20)
    ]);
    const opts = (accs || []).map((a) => `<option value="${a.no_rekening}">${a.no_rekening} — ${a.nama_rekening} (${money(a.saldo, a.mata_uang)})</option>`).join('');
    box.innerHTML = `
      <div class="card"><div class="card-header"><h3>🧾 Payment Point (PPOB), QRIS Merchant &amp; Autodebet</h3></div>
        <form id="f-pay" class="form-grid">
          <select name="kategori"><option value="QRIS">QRIS Merchant / Kampus INBI</option><option value="PPOB">Tagihan PLN / PDAM / Telkom / BPJS</option><option value="VA_PENDIDIKAN">Virtual Account SPP / Pendidikan</option><option value="AUTODEBET">Instruksi Autodebet Rutin</option></select>
          <select name="rekening_sumber" required>${opts}</select>
          <input name="biller_nama" placeholder="Nama Biller / Merchant QRIS" required />
          <input name="id_pelanggan_tagihan" placeholder="ID Pelanggan / Nomor VA" required />
          <input type="number" name="nominal" min="1000" placeholder="Nominal Pembayaran" required />
          <button class="btn btn-primary">Proses Pembayaran (Kirim ke TELLERSPV)</button>
        </form>
      </div>
      <div class="card"><div class="card-header"><h3>Riwayat Pembayaran &amp; QRIS</h3></div>
        <div class="table-wrap"><table><thead><tr><th>Payment Ref</th><th>Kategori</th><th>Merchant / Biller</th><th>ID Pelanggan</th><th class="text-right">Nominal</th><th>Status</th></tr></thead>
        <tbody>${(pays || []).map((p) => `<tr><td class="mono">${p.payment_ref}</td><td>${p.kategori}</td><td>${p.biller_nama}</td><td class="mono">${p.id_pelanggan_tagihan}</td><td class="text-right">${money(p.nominal)}</td><td>${badge(p.status)}</td></tr>`).join('')}</tbody></table></div>
      </div>`;
    document.getElementById('f-pay').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const { data: txRes, error } = await supabase.rpc('rpc_create_transaction', {
        p_jenis_layanan: 'PAYMENT_QRIS', p_sub_layanan: `${fd.kategori}: ${fd.biller_nama}`, p_channel: 'QRIS_PPOB',
        p_rekening_asal: fd.rekening_sumber, p_rekening_tujuan: '', p_bank_tujuan: fd.biller_nama,
        p_nama_penerima: fd.id_pelanggan_tagihan, p_mata_uang: 'IDR', p_nominal: Number(fd.nominal), p_biaya_admin: 2500, p_kurs: 1,
        p_berita: `ID: ${fd.id_pelanggan_tagihan}`, p_status_eksternal: 'SIMULASI_BILLER_TERHUBUNG', p_maker_username: currentEmployee.username, p_maker_role: currentEmployee.role, p_required_roles: ['tellerspv', 'bosm', 'bm']
      });
      if (error) return toast(error.message, true);
      await supabase.from('payments').insert({ payment_ref: 'PAY-' + Date.now(), tx_ref_no: txRes.ref_no, kategori: fd.kategori, biller_nama: fd.biller_nama, id_pelanggan_tagihan: fd.id_pelanggan_tagihan, rekening_sumber: fd.rekening_sumber, nominal: Number(fd.nominal), biaya_admin: 2500, status: 'INAU', created_by: currentEmployee.username });
      toast(`✅ Pembayaran ${txRes.ref_no} terkirim ke meja: TELLERSPV / BOSM / BM`);
      renderView('payment-qris');
    };
  }

  // 6. KARTU, BUKU, PIN, SDB & PENGADUAN
  else if (view === 'card-sdb') {
    const [{ data: accs }, { data: cmps }] = await Promise.all([
      supabase.from('accounts').select('*').eq('status', 'LIVE'),
      supabase.from('complaints').select('*').order('created_at', { ascending: false })
    ]);
    const opts = (accs || []).map((a) => `<option value="${a.no_rekening}">${a.no_rekening} — ${a.nama_rekening} (Kartu: ${a.status_kartu})</option>`).join('');
    box.innerHTML = `
      <div class="grid-2">
        <div class="card"><div class="card-header"><h3>💳 Manajemen Kartu ATM, Buku, PIN &amp; SDB</h3></div>
          <form id="f-card" class="form-stack">
            <select name="no_rekening" required>${opts}</select>
            <select name="aksi"><option value="BLOKIR_KARTU">Blokir Kartu ATM (Hilang/Tertelan)</option><option value="AKTIF_KARTU">Aktifkan / Ganti Kartu Baru</option><option value="RESET_PIN">Reset PIN Kartu (Simulasi)</option><option value="GANTI_BUKU">Ganti Buku Tabungan Penuh/Rusak</option><option value="SEWA_SDB">Aktivasi Safe Deposit Box (SDB)</option></select>
            <input name="nomor_sdb" placeholder="Nomor Kotak SDB (misal: SDB-A05, opsional)" />
            <button class="btn btn-primary">Proses Layanan</button>
          </form>
        </div>
        <div class="card"><div class="card-header"><h3>🎧 Tiket Pengaduan &amp; Layanan Nasabah</h3></div>
          <form id="f-cmp" class="form-stack">
            <select name="no_rekening">${opts}</select>
            <select name="kategori_layanan"><option value="KLAIM_TRANSAKSI">Klaim Transaksi / ATM Gagal</option><option value="PERUBAHAN_DATA">Perubahan Data CIF / Alamat</option><option value="TUTUP_REKENING">Permohonan Penutupan Rekening</option></select>
            <input name="subjek" placeholder="Subjek Pengaduan / Layanan" required />
            <textarea name="deskripsi" rows="2" placeholder="Kronologi lengkap..." required></textarea>
            <button class="btn btn-gold">Buat Tiket (Kirim ke CSSPV / BOSM)</button>
          </form>
        </div>
      </div>
      <div class="card"><div class="card-header"><h3>Daftar Tiket Layanan &amp; Pengaduan</h3></div>
        <div class="table-wrap"><table><thead><tr><th>No. Tiket</th><th>Rekening</th><th>Kategori</th><th>Subjek</th><th>Status</th></tr></thead>
        <tbody>${(cmps || []).map((c) => `<tr><td class="mono">${c.tiket_no}</td><td class="mono">${c.no_rekening || '-'}</td><td>${c.kategori_layanan}</td><td>${c.subjek}</td><td>${badge(c.status)}</td></tr>`).join('')}</tbody></table></div>
      </div>`;
    document.getElementById('f-card').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const upd = {};
      if (fd.aksi === 'BLOKIR_KARTU') upd.status_kartu = 'DIBLOKIR';
      if (fd.aksi === 'AKTIF_KARTU') { upd.status_kartu = 'AKTIF'; upd.no_kartu_simulasi = '5221-' + Math.floor(1000 + Math.random() * 9000) + '-9900-0001'; }
      if (fd.aksi === 'RESET_PIN') upd.status_pin = 'RESET_OK_' + new Date().toISOString().slice(0, 10);
      if (fd.aksi === 'GANTI_BUKU') upd.no_buku_simulasi = 'BK-' + Math.floor(100000 + Math.random() * 900000);
      if (fd.aksi === 'SEWA_SDB') upd.nomor_sdb = fd.nomor_sdb || 'SDB-001';
      const { error } = await supabase.from('accounts').update(upd).eq('no_rekening', fd.no_rekening);
      if (error) return toast(error.message, true);
      toast('Layanan kartu/buku/SDB berhasil diperbarui!');
      renderView('card-sdb');
    };
    document.getElementById('f-cmp').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const tiket = 'TKT-' + Date.now();
      const { error } = await supabase.from('complaints').insert({ ...fd, tiket_no: tiket, status: 'INAU', maker_username: currentEmployee.username });
      if (error) return toast(error.message, true);
      await supabase.from('approvals').insert({ modul: 'PENGADUAN_NASABAH', target_table: 'complaints', target_ref: tiket, ringkasan: `${fd.kategori_layanan}: ${fd.subjek}`, nominal: 0, required_roles: ['csspv', 'bosm', 'boh'], maker_username: currentEmployee.username, status: 'INAU' });
      toast(`✅ Tiket ${tiket} terkirim ke meja: CSSPV / BOSM / BOH`);
      renderView('card-sdb');
    };
  }

  // 7. PEMBIAYAAN SYARIAH, ANALISA, ANGSURAN & CETAK SP3/AKAD
  else if (view === 'financing') {
    const [{ data: custs }, { data: accs }, { data: fins }] = await Promise.all([
      supabase.from('customers').select('*').eq('status', 'LIVE'),
      supabase.from('accounts').select('*').eq('status', 'LIVE'),
      supabase.from('financing').select('*').order('created_at', { ascending: false })
    ]);
    box.innerHTML = `
      <div class="card"><div class="card-header"><h3>🏦 Pengajuan Pembiayaan Syariah (AO)</h3></div>
        <form id="f-fin" class="form-grid">
          <select name="cif" required>${(custs || []).map((c) => `<option value="${c.cif}">${c.cif} — ${c.nama_lengkap}</option>`).join('')}</select>
          <select name="rekening_pencairan" required>${(accs || []).map((a) => `<option value="${a.no_rekening}">${a.no_rekening} — ${a.nama_rekening}</option>`).join('')}</select>
          <select name="akad"><option value="Murabahah">Murabahah (Jual Beli)</option><option value="Mudharabah">Mudharabah (Bagi Hasil)</option><option value="Musyarakah">Musyarakah (Kemitraan)</option><option value="Ijarah">Ijarah (Sewa)</option><option value="Rahn">Rahn (Gadai Emas)</option></select>
          <input type="number" name="plafon" placeholder="Plafon Pembiayaan (Rp)" required />
          <input type="number" name="tenor_bulan" value="12" placeholder="Tenor (Bulan)" required />
          <input name="tujuan_penggunaan" placeholder="Tujuan & Agunan (misal: SHM / BPKB / Emas)" required />
          <button class="btn btn-primary">Ajukan Pembiayaan (Kirim ke BMGR / BM)</button>
        </form>
      </div>
      <div class="card"><div class="card-header"><h3>Portofolio Pembiayaan, Bayar Angsuran &amp; Cetak Akad/SP3</h3></div>
        <div class="table-wrap"><table><thead><tr><th>No. Akad / SP3</th><th>CIF &amp; Akad</th><th class="text-right">Plafon</th><th class="text-right">Sisa Pokok</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>${(fins || []).map((f) => `<tr><td class="mono">${f.no_akad}<br/><small>${f.no_sp3}</small></td><td>${f.cif} (${f.akad})</td><td class="text-right">${money(f.plafon)}</td><td class="text-right">${money(f.sisa_pokok)}</td><td>${badge(f.status)}</td>
        <td><button class="btn btn-sm btn-outline" data-sp3="${f.no_akad}">🖨️ SP3/Akad</button> ${f.status === 'LIVE' ? `<button class="btn btn-sm btn-gold" data-angs="${f.no_akad}">💰 Bayar Angsuran</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
      </div>`;
    document.getElementById('f-fin').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const noAkad = 'AKD-' + Date.now();
      const plafon = Number(fd.plafon);
      const tenor = Number(fd.tenor_bulan);
      const margin = Math.round(plafon * 0.08 * (tenor / 12));
      const total = plafon + margin;
      const angs = Math.round(total / tenor);
      const { error } = await supabase.from('financing').insert({
        no_akad: noAkad, no_sp3: 'SP3-' + Date.now(), cif: fd.cif, rekening_pencairan: fd.rekening_pencairan,
        product_code: 'FIN-KONSUMER', jenis_pembiayaan: 'Pembiayaan Syariah', akad: fd.akad,
        tujuan_penggunaan: fd.tujuan_penggunaan, plafon, margin_total: margin, total_kewajiban: total,
        tenor_bulan: tenor, angsuran_bulanan: angs, sisa_pokok: plafon, sisa_margin: margin,
        status: 'INAU', maker_username: currentEmployee.username
      });
      if (error) return toast(error.message, true);
      await supabase.from('approvals').insert({ modul: 'PEMBIAYAAN_SYARIAH', target_table: 'financing', target_ref: noAkad, ringkasan: `Pembiayaan ${fd.akad} CIF ${fd.cif}`, nominal: plafon, required_roles: ['bmgr', 'bm', 'bosm'], maker_username: currentEmployee.username, status: 'INAU' });
      toast(`✅ Akad ${noAkad} terkirim ke meja: BMGR / BM / BOSM`);
      renderView('financing');
    };
    box.querySelectorAll('[data-sp3]').forEach((b) => b.onclick = () => {
      const f = fins.find((x) => x.no_akad === b.dataset.sp3);
      printDoc(`SP3 & AKAD PEMBIAYAAN (${f.akad.toUpperCase()})`, f.no_akad, `<table class="print-table"><tr><th>No. Akad / SP3</th><td>${f.no_akad} / ${f.no_sp3}</td></tr><tr><th>CIF Nasabah</th><td>${f.cif}</td></tr><tr><th>Plafon &amp; Margin</th><td>Plafon: ${money(f.plafon)} | Margin: ${money(f.margin_total)}</td></tr><tr><th>Tenor &amp; Angsuran</th><td>${f.tenor_bulan} Bulan @ ${money(f.angsuran_bulanan)}/bln</td></tr><tr><th>Tujuan &amp; Agunan</th><td>${f.tujuan_penggunaan}</td></tr></table>`);
    });
    box.querySelectorAll('[data-angs]').forEach((b) => b.onclick = async () => {
      const f = fins.find((x) => x.no_akad === b.dataset.angs);
      const { data: txRes, error } = await supabase.rpc('rpc_create_transaction', {
        p_jenis_layanan: 'ANGSURAN_PEMBIAYAAN', p_sub_layanan: `Angsuran ${f.no_akad}`, p_channel: 'TELLER',
        p_rekening_asal: f.rekening_pencairan, p_rekening_tujuan: '', p_bank_tujuan: 'PEMBIAYAAN BANKPBSINBI',
        p_nama_penerima: f.no_akad, p_mata_uang: 'IDR', p_nominal: Number(f.angsuran_bulanan), p_biaya_admin: 0, p_kurs: 1,
        p_berita: `Angsuran Akad ${f.no_akad}`, p_status_eksternal: 'INTERNAL', p_maker_username: currentEmployee.username, p_maker_role: currentEmployee.role, p_required_roles: ['tellerspv', 'bosm', 'bmgr', 'bm']
      });
      if (error) return toast(error.message, true);
      const sisaBaru = Math.max(0, Number(f.sisa_pokok) - Math.round(Number(f.plafon) / Number(f.tenor_bulan)));
      await supabase.from('financing').update({ sisa_pokok: sisaBaru, status: sisaBaru === 0 ? 'LUNAS' : 'LIVE' }).eq('no_akad', f.no_akad);
      toast(`✅ Angsuran ${txRes.ref_no} terkirim ke meja: TELLERSPV / BOSM / BMGR`);
      renderView('financing');
    });
  }

  // 8. INVESTASI SUKUK, ZISWAF/CWLD, BSI PRIVATE & TREASURY
  else if (view === 'wealth-ziswaf') {
    const { data: accs } = await supabase.from('accounts').select('*').eq('status', 'LIVE');
    const opts = (accs || []).map((a) => `<option value="${a.no_rekening}">${a.no_rekening} — ${a.nama_rekening} (${money(a.saldo, a.mata_uang)})</option>`).join('');
    box.innerHTML = `
      <div class="card"><div class="card-header"><h3>🌐 Layanan Khusus: Investasi Sukuk, ZISWAF/CWLD, Private &amp; Treasury</h3></div>
        <form id="f-spesial" class="form-grid">
          <select name="jenis"><option value="ZISWAF_CWLD">Zakat, Infak, Sedekah &amp; Wakaf Uang (CWLD)</option><option value="INVESTASI_SYARIAH">Pembelian Sukuk Ritel / Reksa Dana Syariah</option><option value="BSI_PRIVATE">Layanan Nasabah Prioritas / Private Wealth</option><option value="TRADE_TREASURY">Trade Finance (LC/SKBDN) &amp; Treasury Valas</option></select>
          <select name="asal" required>${opts}</select>
          <input name="detail" placeholder="Nama Program / Seri Sukuk / Jenis LC / Pasangan Valas" required />
          <input type="number" name="nominal" min="10000" placeholder="Nominal (Rp)" required />
          <button class="btn btn-primary">Ajukan Transaksi Khusus (Kirim ke BOSM / BM)</button>
        </form>
      </div>`;
    document.getElementById('f-spesial').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const { data, error } = await supabase.rpc('rpc_create_transaction', {
        p_jenis_layanan: fd.jenis, p_sub_layanan: `${fd.jenis}: ${fd.detail}`, p_channel: 'CABANG_KHUSUS',
        p_rekening_asal: fd.asal, p_rekening_tujuan: '', p_bank_tujuan: 'MITRA SYARIAH SIMULASI',
        p_nama_penerima: fd.detail, p_mata_uang: 'IDR', p_nominal: Number(fd.nominal), p_biaya_admin: 0, p_kurs: 1,
        p_berita: fd.detail, p_status_eksternal: 'SIMULASI_EKSTERNAL', p_maker_username: currentEmployee.username, p_maker_role: currentEmployee.role, p_required_roles: ['bosm', 'bm', 'boh']
      });
      if (error) return toast(error.message, true);
      toast(`✅ Transaksi ${data.ref_no} terkirim ke meja: BOSM / BM / BOH`);
    };
  }

  // 9. GEMINI AI
  else if (view === 'gemini-ai') {
    const savedKey = localStorage.getItem('bankpbsinbi_gemini_key') || '';
    box.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>✨ Asisten Analis Pembiayaan &amp; Audit Syariah (Gemini AI)</h3></div>
        <div class="form-stack">
          <div class="form-group">
            <label>Gemini API Key (Disimpan lokal di browser HP Anda, aman &amp; tidak masuk ke GitHub)</label>
            <input type="password" id="gemini-key" value="${savedKey}" placeholder="AIzaSy..." />
          </div>
          <div class="form-group">
            <label>Skenario / Kasus Praktikum yang Ingin Dianalisis</label>
            <textarea id="gemini-prompt" rows="4" placeholder="Contoh: Analisis kelayakan pembiayaan Murabahah Rp 50.000.000 tenor 24 bulan untuk UMKM kuliner beserta kepatuhan Fatwa DSN-MUI..."></textarea>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="btn-run-gemini" class="btn btn-primary">✨ Analisis dengan Gemini</button>
            <button id="btn-audit-gemini" class="btn btn-gold">🛡️ Audit Transaksi Terbaru</button>
          </div>
          <div id="gemini-result" class="ai-output hidden"></div>
        </div>
      </div>`;
    document.getElementById('btn-run-gemini').onclick = async () => {
      localStorage.setItem('bankpbsinbi_gemini_key', document.getElementById('gemini-key').value.trim());
      const out = document.getElementById('gemini-result');
      out.classList.remove('hidden');
      out.textContent = 'Sedang menganalisis dengan Gemini...';
      try { out.textContent = await askGeminiSyariah(document.getElementById('gemini-prompt').value); }
      catch (e) { out.textContent = 'Error: ' + e.message; }
    };
    document.getElementById('btn-audit-gemini').onclick = async () => {
      localStorage.setItem('bankpbsinbi_gemini_key', document.getElementById('gemini-key').value.trim());
      const { data: txs } = await supabase.from('transactions').select('ref_no,sub_layanan,nominal,status,maker_username,checker_username').limit(10);
      const out = document.getElementById('gemini-result');
      out.classList.remove('hidden');
      out.textContent = 'Mengaudit transaksi terakhir dengan Gemini...';
      try { out.textContent = await askGeminiSyariah('Audit kepatuhan operasional & maker-checker atas 10 transaksi terakhir:\n' + JSON.stringify(txs)); }
      catch (e) { out.textContent = 'Error: ' + e.message; }
    };
  }

  // 10. JURNAL DOUBLE-ENTRY & NERACA SALDO
  else if (view === 'accounting-reports') {
    const { data: jrns } = await supabase.from('journal_entries').select('*').order('created_at', { ascending: false }).limit(100);
    let totD = 0, totK = 0;
    (jrns || []).forEach((j) => { if (j.posisi === 'DEBIT') totD += Number(j.nominal); else totK += Number(j.nominal); });
    box.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Total Debit</div><div class="kpi-value">${money(totD)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Total Kredit</div><div class="kpi-value">${money(totK)}</div></div>
        <div class="kpi-card gold"><div class="kpi-label">Status Neraca</div><div class="kpi-value">${totD === totK ? 'SEIMBANG (BALANCED)' : 'SELISIH'}</div></div>
      </div>
      <div class="card">
        <div class="card-header"><h3>📑 Jurnal Otomatis Double-Entry</h3><button class="btn btn-sm btn-primary" onclick="window.print()">🖨️ Cetak Jurnal / PDF</button></div>
        <div class="table-wrap"><table><thead><tr><th>Ref Transaksi</th><th>COA</th><th>Nama Akun</th><th class="text-right">Debit</th><th class="text-right">Kredit</th></tr></thead>
        <tbody>${(jrns || []).map((j) => `<tr><td class="mono">${j.tx_ref_no}</td><td class="mono">${j.kode_coa}</td><td>${j.nama_coa}</td><td class="text-right">${j.posisi === 'DEBIT' ? money(j.nominal) : '-'}</td><td class="text-right">${j.posisi === 'KREDIT' ? money(j.nominal) : '-'}</td></tr>`).join('')}</tbody></table></div>
      </div>`;
  }

  // 11. AUDIT TRAIL & REVERSAL
  else if (view === 'audit-trail') {
    const [{ data: logs }, { data: txs }] = await Promise.all([
      supabase.from('audit_log').select('*').order('waktu', { ascending: false }).limit(50),
      supabase.from('transactions').select('*').in('status', ['LIVE', 'COMPLETED']).eq('is_reversal', false).order('created_at', { ascending: false }).limit(20)
    ]);
    box.innerHTML = `
      <div class="card"><div class="card-header"><h3>↩️ Reversal Transaksi (Supervisor / BOSM / BOH / ICO)</h3></div>
        <form id="f-rev" class="form-grid">
          <select name="ref_no" required>${(txs || []).map((t) => `<option value="${t.ref_no}">${t.ref_no} — ${t.sub_layanan} (${money(t.nominal)})</option>`).join('')}</select>
          <input name="alasan" placeholder="Alasan koreksi / reversal transaksi" required />
          <button class="btn btn-danger">Jalankan Reversal</button>
        </form>
      </div>
      <div class="card"><div class="card-header"><h3>🛡️ Audit Trail (Append-Only)</h3></div>
        <div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Pegawai</th><th>Role</th><th>Aksi</th><th>Referensi</th></tr></thead>
        <tbody>${(logs || []).map((l) => `<tr><td>${new Date(l.waktu).toLocaleString('id-ID')}</td><td><strong>${l.actor_username}</strong></td><td>${l.actor_role}</td><td>${l.aksi}</td><td class="mono">${l.referensi}</td></tr>`).join('')}</tbody></table></div>
      </div>`;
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
    await login(document.getElementById('login-username').value, document.getElementById('login-password').value);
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
  await supabase.auth.signOut();
  localStorage.removeItem('bankpbsinbi_emp');
  location.reload();
};
document.getElementById('btn-logout').onclick = doLogout;
document.getElementById('btn-mobile-logout').onclick = doLogout;

(async () => {
  const { data: { session } } = await supabase.auth.getSession();
  const saved = localStorage.getItem('bankpbsinbi_emp');
  if (session && saved) enterApp(JSON.parse(saved));
})();
