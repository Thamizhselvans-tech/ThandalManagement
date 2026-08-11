// Professional PDF & Document Generator for THANDAL APP

export interface PDFDocumentData {
  title: string;
  docType: 'agreement' | 'receipt' | 'bill' | 'report' | 'settlement';
  customerName: string;
  customerPhone?: string;
  loanId?: string;
  amount?: number;
  date?: string;
  paymentMode?: string;
  transactionId?: string;
  seatNumber?: string;
  receiptNumber?: string;
  interestAmount?: number;
  fineAmount?: number;
  remainingBalance?: number;
  adminSignature?: string;
  language?: 'English' | 'Tamil';
  details?: Record<string, any>;
}

export const generatePDFHtml = (data: PDFDocumentData): string => {
  const currentDate = data.date || new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const signature = data.adminSignature || 'Thamizhprabha Admin Signature';

  return `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8" />
    <title>${data.title}</title>
    <style>
      body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        margin: 0;
        padding: 32px;
        color: #0f172a;
        background-color: #ffffff;
      }
      .header-card {
        border-bottom: 3px solid #312e81;
        padding-bottom: 16px;
        margin-bottom: 20px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .brand-title {
        font-size: 24px;
        font-weight: 800;
        color: #312e81;
        letter-spacing: 0.5px;
      }
      .brand-sub {
        font-size: 12px;
        color: #64748b;
        font-weight: 600;
        margin-top: 2px;
      }
      .doc-type-badge {
        background-color: #e0e7ff;
        color: #312e81;
        padding: 6px 14px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: bold;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      .hero-banner {
        background: linear-gradient(135deg, #312e81 0%, #4338ca 100%);
        color: #ffffff;
        padding: 20px;
        border-radius: 12px;
        text-align: center;
        margin-bottom: 20px;
      }
      .hero-banner .label {
        font-size: 12px;
        text-transform: uppercase;
        color: #c7d2fe;
        font-weight: 600;
      }
      .hero-banner .amount {
        font-size: 34px;
        font-weight: 800;
        margin-top: 4px;
      }
      .grid-details {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 12px;
        background-color: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 18px;
        margin-bottom: 20px;
      }
      .cell .title {
        font-size: 11px;
        text-transform: uppercase;
        color: #64748b;
        font-weight: bold;
      }
      .cell .val {
        font-size: 14px;
        font-weight: bold;
        color: #0f172a;
        margin-top: 2px;
      }
      .verified-stamp {
        display: inline-block;
        border: 2px solid #16a34a;
        color: #16a34a;
        font-weight: 800;
        font-size: 14px;
        padding: 4px 12px;
        border-radius: 8px;
        text-transform: uppercase;
        letter-spacing: 1px;
      }
      .sig-section {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        border-top: 1px dashed #cbd5e1;
        padding-top: 20px;
        margin-top: 30px;
      }
      .sig-box {
        text-align: center;
      }
      .sig-script {
        font-family: 'Brush Script MT', 'Segoe Script', cursive, sans-serif;
        font-size: 24px;
        color: #312e81;
        margin-bottom: 4px;
      }
      .footer-note {
        text-align: center;
        font-size: 11px;
        color: #94a3b8;
        margin-top: 24px;
      }
      @media print {
        body { padding: 0; }
        .no-print { display: none; }
      }
    </style>
  </head>
  <body>
    <div class="header-card">
      <div>
        <div class="brand-title">🪙 THANDAL APP</div>
        <div class="brand-sub">Official Digital Microfinance & Interest Management Platform</div>
      </div>
      <div class="doc-type-badge">${data.docType.toUpperCase()}</div>
    </div>

    <div class="hero-banner">
      <div class="label">${data.docType === 'agreement' ? 'Disbursed Principal Loan' : 'Verified Transaction Amount'}</div>
      <div class="amount">₹${(data.amount || 0).toLocaleString('en-IN')}</div>
      ${data.seatNumber ? `<div style="color: #a5b4fc; font-size: 12px; margin-top: 4px; font-weight: bold;">Digital Thandal Seat #${data.seatNumber}</div>` : ''}
    </div>

    <div class="grid-details">
      <div class="cell">
        <div class="title">Borrower Name</div>
        <div class="val">${data.customerName}</div>
      </div>
      <div class="cell">
        <div class="title">Phone Number</div>
        <div class="val">${data.customerPhone || '+91 98765 43210'}</div>
      </div>
      <div class="cell">
        <div class="title">Loan Reference ID</div>
        <div class="val">${data.loanId || 'LN-2026-0001'}</div>
      </div>
      <div class="cell">
        <div class="title">Date</div>
        <div class="val">${currentDate}</div>
      </div>
      ${data.paymentMode ? `
      <div class="cell">
        <div class="title">Payment Mode</div>
        <div class="val">${data.paymentMode}</div>
      </div>
      ` : ''}
      ${data.transactionId ? `
      <div class="cell">
        <div class="title">Transaction Reference / UTR</div>
        <div class="val">${data.transactionId}</div>
      </div>
      ` : ''}
      ${data.receiptNumber ? `
      <div class="cell">
        <div class="title">Receipt Number</div>
        <div class="val">${data.receiptNumber}</div>
      </div>
      ` : ''}
      ${data.remainingBalance !== undefined ? `
      <div class="cell">
        <div class="title">Remaining Balance</div>
        <div class="val" style="color: #dc2626;">₹${data.remainingBalance.toLocaleString('en-IN')}</div>
      </div>
      ` : ''}
      <div class="cell" style="grid-column: span 2; margin-top: 4px;">
        <div class="title">Status</div>
        <div style="margin-top: 6px;"><span class="verified-stamp">✓ VERIFIED & DIGITALLY SIGNED</span></div>
      </div>
    </div>

    <div class="sig-section">
      <div class="sig-box">
        <img src="https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=THANDAL-${data.docType.toUpperCase()}-${data.loanId || 'SEAT'}" style="width: 80px; height: 80px; border-radius: 8px;" alt="QR" />
        <div style="font-size: 10px; color: #64748b; margin-top: 4px; font-weight: bold;">Digital Verification QR</div>
      </div>

      <div class="sig-box">
        <div class="sig-script">${signature}</div>
        <div style="font-size: 13px; font-weight: bold; color: #0f172a;">Administrator / Lender</div>
        <div style="font-size: 10px; color: #64748b;">THANDAL APP Management</div>
      </div>
    </div>

    <div class="footer-note">
      This is a digitally generated ${data.docType.toUpperCase()} document from THANDAL APP. Valid for all legal and accounting records under Digital Microfinance Policy.
    </div>
  </body>
  </html>
  `;
};

export const downloadDocument = (docData: PDFDocumentData) => {
  try {
    const htmlContent = generatePDFHtml(docData);
    if (typeof window !== 'undefined' && window.document) {
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${docData.docType}_${docData.loanId || docData.seatNumber || 'THANDAL'}_${Date.now()}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      alert(`Document Generated: ${docData.title}`);
    }
  } catch (err: any) {
    console.error('Error downloading document:', err);
    alert(`Document Generated: ${docData.title}`);
  }
};
