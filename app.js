const SUPABASE_URL = 'https://dyauujhoxgkjyqlknezn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_QBwV8Oc-e13nElI4MpcJ_Q_L9doXUiC';
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentEmployee = null;
let currentView = 'dashboard';

const money = (val, cur = 'IDR') =>
  cur === 'USD'
    ? 'USD ' + Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })
    : 'Rp ' + Number(val || 0).toLocaleString('id-ID');

const badge = (st) => {
  const s = String(st || '').toUpperCase();
  const cls = { INAU: 'badge-inau', IHLD: 'badge-ihld', LIVE: 'badge-live', COMPLETED: 'badge-completed', REJECTED: 'badge-rejected' }[s] || 'badge-sim';
  return `<span class="badge ${cls}">${s}</span>`;
};

function toast(msg, isErr = false) {
  const el = document.createElement('div');
  el.className = 'toast' + (isErr ? ' error' : '');
  el.textContent = msg;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

// =========================================================================
// INTEGRASI GEMINI AI (ANALIS PEMBIAYAAN & AUDIT SYARIAH)
// =========================================================================
async function askGeminiSyariah(promptText) {
  const apiKey = localStorage.getItem('bankpbsinbi_gemini_key') || '';
  if (!apiKey) throw new Error('Masukkan Gemini API Key Anda terlebih dahulu pada kolom di atas.');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `Anda adalah Senior Sharia Banking Analyst & Internal Auditor pada laboratorium praktikum bankpbsinbi. Berikan analisis ringkas, terstruktur, dan sesuai prinsip Fatwa DSN-MUI:\n\n${promptText}` }] }]
    })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || 'Gagal menghubungi Gemini API');
  return json.candidates?.[0]?.content?.parts?.[0]?.text || 'Tidak ada respons dari Gemini.';
}

// =========================================================================
// AUTH & NAVIGASI
// =========================================================================
async function login(username, password) {
  const uname = username.trim().toLowerCase();
  const { data: profiles, error: pErr } = await supabase.rpc('rpc_get_employee_profile', { p_username: uname });
  if (pErr) throw new Error(pErr.message);
  const profile = Array.isArray(profiles) ? profiles[0] : profiles;
  if (!profile) throw new Error('Profil pegawai tidak ditemukan. Pastikan seed.sql sudah di-Run di Supabase.');

  const { error: aErr } = await supabase.auth.signInWithPassword({ email: profile.email, password });
  if (aErr) throw new Error('Login gagal: ' + aErr.message);

  currentEmployee = profile;
  localStorage.setItem('bankpbsinbi_emp', JSON.stringify(profile));
}

function enterApp(emp) {
  currentEmployee = emp;
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  document.getElementById('sb-user-name').textContent = emp.full_name;
  document.getElementById('sb-user-role').textContent = emp.jabatan_label;
  document.getElementById('sb-user-unit').textContent = emp.unit_kerja;
  switchView('dashboard');

  supabase.channel('bankpbsinbi-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => renderView(currentView))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'approvals' }, () => renderView(currentView))
    .subscribe();
}

function switchView(view) {
  currentView = view;
  document.querySelectorAll('.nav-item, .mob-item').forEach((el) => el.classList.toggle('active', el.dataset.view === view));
  renderView(view);
}

// =========================================================================
// RENDER HALAMAN
// =========================================================================
async function renderView(view) {
  const box = document.getElementById('view-container');
  const { data: apps } = await supabase.from('approvals').select('*').order('created_at', { ascending: false });
  const pendingCount = (apps || []).filter((a) => ['INAU', 'IHLD', 'LIVE'].includes(a.status)).length;
  document.getElementById('badge-approvals').textContent = pendingCount;

  if (view === 'dashboard') {
    const [{ data: accs }, { data: txs }, { data: fins }] = await Promise.all([
      supabase.from('accounts').select('*'),
      supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(15),
      supabase.from('financing').select('*')
    ]);
    const dpk = (accs || []).filter((a) => a.status === 'LIVE' && a.mata_uang === 'IDR').reduce((s, a) => s + Number(a.saldo), 0);
    const osFin = (fins || []).filter((f) => f.status === 'LIVE').reduce((s, f) => s + Number(f.sisa_pokok), 0);
    box.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Total DPK (IDR)</div><div class="kpi-value">${money(dpk)}</div></div>
        <div class="kpi-card gold"><div class="kpi-label">Pembiayaan LIVE</div><div class="kpi-value">${money(osFin)}</div></div>
        <div class="kpi-card gold"><div class="kpi-label">Antrean Otorisasi</div><div class="kpi-value">${pendingCount} Item</div></div>
      </div>
      <div class="card">
        <div class="card-header"><h3>📡 Transaksi Terbaru (Realtime)</h3></div>
        <div class="table-wrap"><table><thead><tr><th>Ref</th><th>Layanan</th><th>Asal → Tujuan</th><th class="text-right">Nominal</th><th>Status</th><th>Cetak</th></tr></thead>
        <tbody>${(txs || []).map((t) => `<tr><td class="mono">${t.ref_no}</td><td>${t.sub_layanan}</td><td class="mono">${t.rekening_asal || 'TUNAI'} → ${t.rekening_tujuan || t.bank_tujuan}</td><td class="text-right"><strong>${money(t.nominal, t.mata_uang)}</strong></td><td>${badge(t.status)}</td><td><button class="btn btn-sm btn-outline" data-slip="${t.ref_no}">🖨️</button></td></tr>`).join('')}</tbody></table></div>
      </div>`;
    box.querySelectorAll('[data-slip]').forEach((b) => b.onclick = () => {
      const tx = txs.find((x) => x.ref_no === b.dataset.slip);
      document.getElementById('print-area').innerHTML = `<h2>SLIP TRANSAKSI SIMULASI BANKPBSINBI</h2><table class="print-table"><tr><th>Ref</th><td>${tx.ref_no}</td></tr><tr><th>Layanan</th><td>${tx.sub_layanan}</td></tr><tr><th>Nominal</th><td>${money(tx.nominal, tx.mata_uang)}</td></tr><tr><th>Status</th><td>${tx.status}</td></tr></table>`;
      window.print();
    });
  }

  else if (view === 'approvals') {
    box.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>✅ Antrean Otorisasi Maker-Checker (${currentEmployee.username.toUpperCase()})</h3></div>
        <div class="table-wrap"><table><thead><tr><th>Modul &amp; Ref</th><th>Ringkasan</th><th class="text-right">Nominal</th><th>Maker</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>${(apps || []).map((a) => {
          const self = a.maker_username.toLowerCase() === currentEmployee.username.toLowerCase();
          const done = ['COMPLETED', 'REJECTED'].includes(a.status);
          const ok = !done && !self && (a.required_roles.includes(currentEmployee.role) || currentEmployee.role === 'dosen');
          return `<tr><td><strong>${a.modul}</strong><br/><span class="mono">${a.target_ref}</span></td><td>${a.ringkasan}</td><td class="text-right">${money(a.nominal)}</td><td>${a.maker_username}</td><td>${badge(a.status)}</td>
          <td>${done ? 'Selesai' : self ? '<span class="badge badge-rejected">No Self-Approval</span>' : ok ? `<button class="btn btn-sm btn-primary" data-id="${a.id}" data-act="APPROVE_LIVE">Setujui</button> <button class="btn btn-sm btn-danger" data-id="${a.id}" data-act="REJECT">Tolak</button>` : `Role: ${a.required_roles.join('/')}`}</td></tr>`;
        }).join('')}</tbody></table></div>
      </div>`;
    box.querySelectorAll('[data-id]').forEach((b) => b.onclick = async () => {
      const { error } = await supabase.rpc('rpc_process_approval', { p_approval_id: b.dataset.id, p_action: b.dataset.act, p_checker_username: currentEmployee.username, p_checker_role: currentEmployee.role, p_catatan: 'Otorisasi praktikum' });
      if (error) return toast(error.message, true);
      toast('Status diperbarui: ' + b.dataset.act);
      renderView('approvals');
    });
  }

  else if (view === 'cif-accounts') {
    const [{ data: custs }, { data: accs }, { data: prods }] = await Promise.all([
      supabase.from('customers').select('*').order('created_at', { ascending: false }),
      supabase.from('accounts').select('*').order('created_at', { ascending: false }),
      supabase.from('products').select('*')
    ]);
    box.innerHTML = `
      <div class="grid-2">
        <div class="card"><div class="card-header"><h3>👤 Buat CIF Nasabah Baru</h3></div>
          <form id="f-cif" class="form-stack">
            <input name="nama_lengkap" placeholder="Nama Lengkap (Fiktif)" required />
            <input name="nik_simulasi" placeholder="NIK Simulasi (16 digit)" required />
            <select name="segmen"><option value="REGULER">REGULER</option><option value="UMKM">UMKM</option><option value="KORPORASI">KORPORASI</option><option value="BSI_PRIVATE">BSI PRIVATE</option></select>
            <input name="nama_ibu_kandung" placeholder="Nama Ibu Kandung" required />
            <input name="alamat" placeholder="Alamat Domisili" required />
            <button class="btn btn-primary">Simpan CIF (INAU)</button>
          </form>
        </div>
        <div class="card"><div class="card-header"><h3>💳 Buka Rekening Baru</h3></div>
          <form id="f-acc" class="form-stack">
            <select name="cif" required>${(custs || []).filter((c) => c.status === 'LIVE').map((c) => `<option value="${c.cif}">${c.cif} — ${c.nama_lengkap}</option>`).join('')}</select>
            <select name="product_code" required>${(prods || []).filter((p) => ['TABUNGAN', 'GIRO', 'DEPOSITO', 'BSI_PRIVATE'].includes(p.kategori)).map((p) => `<option value="${p.kode_produk}">${p.nama_produk} (${p.akad})</option>`).join('')}</select>
            <input name="nama_rekening" placeholder="Nama Tercetak di Buku/Rekening" required />
            <button class="btn btn-primary">Buka Rekening (INAU)</button>
          </form>
        </div>
      </div>
      <div class="card"><div class="card-header"><h3>Daftar Rekening Nasabah</h3></div>
        <div class="table-wrap"><table><thead><tr><th>No. Rekening</th><th>CIF</th><th>Nama Rekening</th><th>Produk</th><th class="text-right">Saldo</th><th>Status</th></tr></thead>
        <tbody>${(accs || []).map((a) => `<tr><td class="mono"><strong>${a.no_rekening}</strong></td><td class="mono">${a.cif}</td><td>${a.nama_rekening}</td><td>${a.product_code}</td><td class="text-right"><strong>${money(a.saldo, a.mata_uang)}</strong></td><td>${badge(a.status)}</td></tr>`).join('')}</tbody></table></div>
      </div>`;
    document.getElementById('f-cif').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const cif = 'CIF-' + new Date().getFullYear() + Math.floor(1000 + Math.random() * 9000);
      const { error } = await supabase.from('customers').insert({ ...fd, cif, status: 'INAU', created_by: currentEmployee.username });
      if (error) return toast(error.message, true);
      await supabase.from('approvals').insert({ modul: 'CIF_NASABAH', target_table: 'customers', target_ref: cif, ringkasan: `CIF Baru: ${fd.nama_lengkap}`, nominal: 0, required_roles: ['csspv', 'bosm', 'bm'], maker_username: currentEmployee.username, status: 'INAU' });
      toast('CIF dibuat (INAU): ' + cif);
      renderView('cif-accounts');
    };
    document.getElementById('f-acc').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const noRek = '700' + Math.floor(1000000 + Math.random() * 9000000);
      const { error } = await supabase.from('accounts').insert({ ...fd, no_rekening: noRek, saldo: 0, status: 'INAU', created_by: currentEmployee.username });
      if (error) return toast(error.message, true);
      await supabase.from('approvals').insert({ modul: 'PEMBUKAAN_REKENING', target_table: 'accounts', target_ref: noRek, ringkasan: `Buka Rek ${fd.product_code} a.n. ${fd.nama_rekening}`, nominal: 0, required_roles: ['csspv', 'bosm', 'bm'], maker_username: currentEmployee.username, status: 'INAU' });
      toast('Rekening dibuat (INAU): ' + noRek);
      renderView('cif-accounts');
    };
  }

  else if (view === 'teller-transfer') {
    const { data: accs } = await supabase.from('accounts').select('*').eq('status', 'LIVE');
    const opts = (accs || []).map((a) => `<option value="${a.no_rekening}">${a.no_rekening} — ${a.nama_rekening} (${money(a.saldo, a.mata_uang)})</option>`).join('');
    box.innerHTML = `
      <div class="grid-2">
        <div class="card"><div class="card-header"><h3>💵 Setor / Tarik Tunai Teller</h3></div>
          <form id="f-kas" class="form-stack">
            <select name="jenis"><option value="SETOR">Setoran Tunai</option><option value="TARIK">Penarikan Tunai</option></select>
            <select name="rek" required>${opts}</select>
            <input type="number" name="nominal" min="1000" placeholder="Nominal (Rp)" required />
            <input name="berita" placeholder="Berita transaksi" value="Transaksi Teller Cabang" />
            <button class="btn btn-primary">Kirim ke Otorisasi (INAU)</button>
          </form>
        </div>
        <div class="card"><div class="card-header"><h3>🔁 Overbooking / Transfer / QRIS / ZISWAF</h3></div>
          <form id="f-trf" class="form-stack">
            <select name="layanan"><option value="OVERBOOKING">Pemindahbukuan Internal</option><option value="TRANSFER_ANTARBANK">Transfer BI-FAST / SKN / RTGS</option><option value="PAYMENT_QRIS">Pembayaran QRIS / Tagihan</option><option value="ZISWAF_CWLD">Zakat / Infak / Wakaf (CWLD)</option></select>
            <select name="asal" required>${opts}</select>
            <input name="tujuan" placeholder="No. Rekening Tujuan / ID Biller / Kode QRIS" required />
            <input name="bank" placeholder="Bank / Biller Tujuan" value="BANKPBSINBI" />
            <input type="number" name="nominal" min="1000" placeholder="Nominal (Rp)" required />
            <button class="btn btn-gold">Proses Transaksi (INAU)</button>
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
      toast('Tiket Kas Teller dibuat: ' + data.ref_no);
    };
    document.getElementById('f-trf').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const { data, error } = await supabase.rpc('rpc_create_transaction', {
        p_jenis_layanan: fd.layanan, p_sub_layanan: fd.layanan, p_channel: 'CABANG',
        p_rekening_asal: fd.asal, p_rekening_tujuan: fd.tujuan, p_bank_tujuan: fd.bank,
        p_nama_penerima: fd.tujuan, p_mata_uang: 'IDR', p_nominal: Number(fd.nominal), p_biaya_admin: fd.layanan === 'TRANSFER_ANTARBANK' ? 2500 : 0, p_kurs: 1,
        p_berita: fd.layanan, p_status_eksternal: 'SIMULASI_GATEWAY', p_maker_username: currentEmployee.username, p_maker_role: currentEmployee.role, p_required_roles: ['tellerspv', 'bosm', 'bm']
      });
      if (error) return toast(error.message, true);
      toast('Transaksi dikirim ke otorisasi: ' + data.ref_no);
    };
  }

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
          <input name="tujuan_penggunaan" placeholder="Tujuan Pembiayaan & Agunan" required />
          <button class="btn btn-primary">Ajukan Pembiayaan (INAU)</button>
        </form>
      </div>
      <div class="card"><div class="card-header"><h3>Portofolio Akad Pembiayaan</h3></div>
        <div class="table-wrap"><table><thead><tr><th>No. Akad</th><th>CIF</th><th>Akad</th><th class="text-right">Plafon</th><th class="text-right">Angsuran/Bln</th><th>Status</th></tr></thead>
        <tbody>${(fins || []).map((f) => `<tr><td class="mono">${f.no_akad}</td><td class="mono">${f.cif}</td><td>${f.akad}</td><td class="text-right">${money(f.plafon)}</td><td class="text-right">${money(f.angsuran_bulanan)}</td><td>${badge(f.status)}</td></tr>`).join('')}</tbody></table></div>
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
      toast('Pengajuan Akad dikirim: ' + noAkad);
      renderView('financing');
    };
  }

  else if (view === 'gemini-ai') {
    const savedKey = localStorage.getItem('bankpbsinbi_gemini_key') || '';
    box.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>✨ Asisten Analis Pembiayaan & Audit Syariah (Gemini AI)</h3></div>
        <div class="form-stack">
          <div class="form-group">
            <label>Gemini API Key (Disimpan lokal di browser HP Anda, tidak masuk ke GitHub)</label>
            <input type="password" id="gemini-key" value="${savedKey}" placeholder="AIzaSy..." />
          </div>
          <div class="form-group">
            <label>Skenario / Kasus Praktikum yang Ingin Dianalisis</label>
            <textarea id="gemini-prompt" rows="4" placeholder="Contoh: Analisis kelayakan pembiayaan Murabahah Rp 50.000.000 tenor 24 bulan untuk UMKM kuliner beromzet Rp 25 juta/bulan, beserta cek kepatuhan Fatwa DSN-MUI..."></textarea>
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
      out.textContent = 'Mengaudit log transaksi dengan Gemini...';
      try { out.textContent = await askGeminiSyariah('Lakukan audit kepatuhan operasional & maker-checker atas 10 transaksi terakhir ini:\n' + JSON.stringify(txs)); }
      catch (e) { out.textContent = 'Error: ' + e.message; }
    };
  }

  else if (view === 'accounting-reports') {
    const { data: jrns } = await supabase.from('journal_entries').select('*').order('created_at', { ascending: false }).limit(50);
    box.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>📑 Jurnal Otomatis Double-Entry</h3><button class="btn btn-sm btn-primary" onclick="window.print()">🖨️ Cetak Laporan</button></div>
        <div class="table-wrap"><table><thead><tr><th>Ref Transaksi</th><th>COA</th><th>Nama Akun</th><th class="text-right">Debit</th><th class="text-right">Kredit</th></tr></thead>
        <tbody>${(jrns || []).map((j) => `<tr><td class="mono">${j.tx_ref_no}</td><td class="mono">${j.kode_coa}</td><td>${j.nama_coa}</td><td class="text-right">${j.posisi === 'DEBIT' ? money(j.nominal) : '-'}</td><td class="text-right">${j.posisi === 'KREDIT' ? money(j.nominal) : '-'}</td></tr>`).join('')}</tbody></table></div>
      </div>`;
  }

  else if (view === 'audit-trail') {
    const { data: logs } = await supabase.from('audit_log').select('*').order('waktu', { ascending: false }).limit(40);
    box.innerHTML = `
      <div class="card"><div class="card-header"><h3>🛡️ Audit Trail (Append-Only)</h3></div>
        <div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Pegawai</th><th>Role</th><th>Aksi</th><th>Referensi</th></tr></thead>
        <tbody>${(logs || []).map((l) => `<tr><td>${new Date(l.waktu).toLocaleString('id-ID')}</td><td><strong>${l.actor_username}</strong></td><td>${l.actor_role}</td><td>${l.aksi}</td><td class="mono">${l.referensi}</td></tr>`).join('')}</tbody></table></div>
      </div>`;
  }
}

// =========================================================================
// INISIALISASI HALAMAN
// =========================================================================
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
