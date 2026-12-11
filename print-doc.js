// ============================================================================
// PT BANK PBS INBI SYARIAH — MODUL CETAK DOKUMEN & RESI VALIDASI (print-doc.js)
// Standar Dokumen Core Banking BSI • Cabang Utama INBI-001
// ============================================================================

export function formatRp(val, currency = 'IDR') {
  const num = Number(val || 0);
  if (currency === 'USD') {
    return '$ ' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  return 'Rp ' + Math.round(num).toLocaleString('id-ID');
}

export function formatWaktuWIB(isoStr) {
  const d = isoStr ? new Date(isoStr) : new Date();
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }) + ' WIB';
}

export function printBankDocument({
  docType = 'RESI VALIDASI TRANSAKSI',
  docNo = '-',
  kelas = '-',
  petugas = '-',
  roleLabel = '-',
  status = 'LIVE',
  createdAt = null,
  customerName = '-',
  customerCif = '-',
  accountNo = '-',
  productName = '-',
  amount = 0,
  currency = 'IDR',
  summaryRows = [],
  tableHeaders = [],
  tableRows = [],
  notes = '',
  signerLeft = 'Nasabah / Pemeriksa',
  signerRight = 'Petugas Bank'
}) {
  const waktuCetak = formatWaktuWIB(createdAt);
  const isReceipt = ['RESI_TELLER', 'STRUK_PAYMENT', 'BUKTI_HAJI'].includes(docType);

  const summaryHtml = summaryRows
    .map(
      (r) => `
      <tr>
        <td style="padding:5px 8px;color:#334155;width:38%;border-bottom:1px dashed #cbd5e1;">${r.label}</td>
        <td style="padding:5px 8px;font-weight:700;color:#0f172a;border-bottom:1px dashed #cbd5e1;">: ${r.value}</td>
      </tr>`
    )
    .join('');

  const tableHtml =
    tableHeaders.length > 0
      ? `
      <table style="width:100%;border-collapse:collapse;margin-top:14px;font-size:11.5px;">
        <thead>
          <tr style="background:#0f766e;color:#ffffff;">
            ${tableHeaders.map((h) => `<th style="padding:7px 8px;text-align:left;border:1px solid #0f766e;">${h}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${
            tableRows.length > 0
              ? tableRows
                  .map(
                    (row, idx) => `
              <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                ${row.map((cell) => `<td style="padding:6px 8px;border:1px solid #cbd5e1;color:#0f172a;">${cell}</td>`).join('')}
              </tr>`
                  )
                  .join('')
              : `<tr><td colspan="${tableHeaders.length}" style="padding:10px;text-align:center;color:#64748b;border:1px solid #cbd5e1;">Tidak ada rincian baris transaksi.</td></tr>`
          }
        </tbody>
      </table>`
      : '';

  const nominalBoxHtml =
    Number(amount) > 0
      ? `
      <div style="margin:14px 0;padding:10px 14px;background:#f0fdf4;border:1.5px solid #0f766e;border-radius:8px;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:12px;font-weight:700;color:#0f766e;letter-spacing:0.5px;">TOTAL NOMINAL TRANSAKSI / AKAD</span>
        <span style="font-size:17px;font-weight:800;color:#064e3b;font-family:monospace;">${formatRp(amount, currency)}</span>
      </div>`
      : '';

  const printHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${docType} - ${docNo}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: ${isReceipt ? "'Courier New', Courier, monospace" : "'Segoe UI', Arial, sans-serif"};
      margin: 0;
      padding: 18px;
      background: #e2e8f0;
      color: #0f172a;
    }
    .sheet {
      max-width: 780px;
      margin: 0 auto;
      background: #ffffff;
      border: 2px solid #0f766e;
      border-radius: 10px;
      padding: 22px 26px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 3px double #0f766e;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .bank-title {
      font-size: 18px;
      font-weight: 800;
      color: #0f766e;
      margin: 0;
      letter-spacing: 0.4px;
    }
    .bank-sub {
      font-size: 11px;
      color: #475569;
      margin: 3px 0 0 0;
    }
    .badge-doc {
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #f59e0b;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 800;
      text-align: right;
    }
    .doc-banner {
      background: #0f766e;
      color: #ffffff;
      text-align: center;
      padding: 7px 12px;
      font-weight: 800;
      font-size: 13px;
      letter-spacing: 0.8px;
      border-radius: 6px;
      margin-bottom: 12px;
    }
    .meta-grid {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      background: #f8fafc;
      padding: 8px 12px;
      border-radius: 6px;
      border: 1px solid #e2e8f0;
      margin-bottom: 12px;
    }
    .sign-row {
      display: flex;
      justify-content: space-between;
      margin-top: 28px;
      text-align: center;
      font-size: 11.5px;
    }
    .sign-box { width: 42%; }
    .sign-space { height: 54px; }
    .sign-line {
      border-top: 1px solid #334155;
      padding-top: 5px;
      font-weight: 700;
    }
    .no-print {
      max-width: 780px;
      margin: 0 auto 14px auto;
      display: flex;
      gap: 10px;
      justify-content: flex-end;
    }
    .btn {
      padding: 9px 16px;
      border: none;
      border-radius: 7px;
      font-weight: 700;
      cursor: pointer;
      font-size: 13px;
    }
    .btn-print { background: #0f766e; color: #fff; }
    .btn-close { background: #334155; color: #fff; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .sheet { box-shadow: none; border: 1.5px solid #0f766e; max-width: 100%; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button class="btn btn-print" onclick="window.print()">🖨️ Cetak / Simpan PDF</button>
    <button class="btn btn-close" onclick="window.close()">✖ Tutup Pratinjau</button>
  </div>

  <div class="sheet">
    <div class="header">
      <div>
        <h1 class="bank-title">PT BANK PBS INBI SYARIAH</h1>
        <p class="bank-sub">LABORATORIUM CORE BANKING • CABANG UTAMA INBI-001</p>
        <p class="bank-sub">Program Studi S1 Perbankan Syariah — Institut Binamadani Indonesia</p>
      </div>
      <div class="badge-doc">
        DOKUMEN RESMI BANK<br/>
        <span style="font-size:10px;">No: ${docNo}</span>
      </div>
    </div>

    <div class="doc-banner">${docType}</div>

    <div class="meta-grid">
      <div>
        <div><strong>Waktu Validasi:</strong> ${waktuCetak}</div>
        <div><strong>Petugas Input:</strong> ${petugas} (${roleLabel})</div>
      </div>
      <div style="text-align:right;">
        <div><strong>Kode Kelas:</strong> ${kelas}</div>
        <div><strong>Status Sistem:</strong> <span style="color:#0f766e;font-weight:800;">${status}</span></div>
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;font-size:12px;">
      ${
        customerName !== '-'
          ? `<tr><td style="padding:5px 8px;color:#334155;width:38%;border-bottom:1px dashed #cbd5e1;">Nama Nasabah / Pemohon</td><td style="padding:5px 8px;font-weight:700;border-bottom:1px dashed #cbd5e1;">: ${customerName}</td></tr>`
          : ''
      }
      ${
        customerCif !== '-'
          ? `<tr><td style="padding:5px 8px;color:#334155;border-bottom:1px dashed #cbd5e1;">Nomor CIF</td><td style="padding:5px 8px;font-weight:700;border-bottom:1px dashed #cbd5e1;">: ${customerCif}</td></tr>`
          : ''
      }
      ${
        accountNo !== '-'
          ? `<tr><td style="padding:5px 8px;color:#334155;border-bottom:1px dashed #cbd5e1;">Nomor Rekening / Akad</td><td style="padding:5px 8px;font-weight:700;font-family:monospace;border-bottom:1px dashed #cbd5e1;">: ${accountNo}</td></tr>`
          : ''
      }
      ${
        productName !== '-'
          ? `<tr><td style="padding:5px 8px;color:#334155;border-bottom:1px dashed #cbd5e1;">Produk / Skema Syariah</td><td style="padding:5px 8px;font-weight:700;border-bottom:1px dashed #cbd5e1;">: ${productName}</td></tr>`
          : ''
      }
      ${summaryHtml}
    </table>

    ${nominalBoxHtml}
    ${tableHtml}

    ${
      notes
        ? `<div style="margin-top:12px;padding:8px 10px;background:#fffbeb;border-left:3px solid #f59e0b;font-size:11px;color:#78350f;"><strong>Catatan / Keterangan Akad:</strong> ${notes}</div>`
        : ''
    }

    <p style="margin-top:14px;font-size:10px;color:#64748b;line-height:1.45;">
      Dokumen ini dicetak secara elektronik melalui Core Banking PT BANK PBS INBI SYARIAH (Cabang Utama INBI-001) sesuai prinsip kehati-hatian & kepatuhan syariah.
    </p>

    <div class="sign-row">
      <div class="sign-box">
        <div>${signerLeft},</div>
        <div class="sign-space"></div>
        <div class="sign-line">( ${customerName !== '-' ? customerName : '..............................'} )</div>
      </div>
      <div class="sign-box">
        <div>${signerRight} (${roleLabel}),</div>
        <div class="sign-space"></div>
        <div class="sign-line">( ${petugas} )</div>
      </div>
    </div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank');
  if (win) {
    win.document.open();
    win.document.write(printHtml);
    win.document.close();
  } else {
    alert('Pop-up diblokir browser HP. Izinkan pop-up untuk mencetak resi/dokumen.');
  }
}
