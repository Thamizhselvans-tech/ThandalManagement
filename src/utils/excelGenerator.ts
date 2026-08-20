// Professional Excel & CSV Generator for THANDAL APP
// Supports multi-sheet .xlsx workbooks and .csv export across Android (APK), iOS, and Web.
import { Platform } from 'react-native';
import * as XLSX from 'xlsx';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Loan, User, Payment, Fine, DigitalSeat, PaymentSettings } from '../types';

export interface ExcelSheetData {
  sheetName: string;
  data: (string | number | boolean | null | undefined)[][];
}

export interface FinancialExportPayload {
  loans: Loan[];
  users: User[];
  payments: Payment[];
  fines?: Fine[];
  digitalSeats?: DigitalSeat[];
  paymentSettings?: PaymentSettings;
}

/**
 * Universal function to export an Excel Workbook (.xlsx) to device storage / browser download.
 */
export const downloadExcelWorkbook = async (
  filenamePrefix: string,
  sheets: ExcelSheetData[]
): Promise<{ success: boolean; message?: string }> => {
  try {
    const wb = XLSX.utils.book_new();

    sheets.forEach(({ sheetName, data }) => {
      const sanitizedName = sheetName.replace(/[:\\/?*\[\]]/g, '').substring(0, 31);
      const ws = XLSX.utils.aoa_to_sheet(data);

      // Auto-fit column widths
      const colWidths: { wch: number }[] = [];
      data.forEach((row) => {
        row.forEach((cell, colIdx) => {
          const valStr = cell !== null && cell !== undefined ? String(cell) : '';
          const currentWidth = colWidths[colIdx]?.wch || 10;
          colWidths[colIdx] = { wch: Math.max(currentWidth, Math.min(valStr.length + 3, 40)) };
        });
      });
      ws['!cols'] = colWidths;

      XLSX.utils.book_append_sheet(wb, ws, sanitizedName);
    });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeFilename = `${filenamePrefix}_${timestamp}.xlsx`;

    if (Platform.OS === 'web') {
      // Browser download
      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = safeFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return { success: true, message: 'Excel file downloaded successfully!' };
    } else {
      // Native Mobile (Android APK / iOS)
      const base64Data = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      const cacheDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
      const fileUri = `${cacheDir}${safeFilename}`;

      await FileSystem.writeAsStringAsync(fileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const isSharingAvailable = await Sharing.isAvailableAsync();
      if (isSharingAvailable) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          dialogTitle: `Download / Save ${safeFilename}`,
          UTI: 'com.microsoft.excel.xlsx',
        });
        return { success: true, message: 'Excel file generated and ready to save/share!' };
      } else {
        alert(`Excel file created at: ${fileUri}`);
        return { success: true, message: `Saved to ${fileUri}` };
      }
    }
  } catch (error: any) {
    console.error('Error generating Excel file:', error);
    // Fallback to CSV if XLSX encounters an error
    return fallbackCsvExport(filenamePrefix, sheets);
  }
};

/**
 * Universal CSV download helper for single sheets
 */
export const downloadCsvFile = async (
  filenamePrefix: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): Promise<{ success: boolean; message?: string }> => {
  try {
    const allData = [headers, ...rows];
    const csvContent =
      '\uFEFF' +
      allData
        .map((row) =>
          row
            .map((field) => {
              if (field === null || field === undefined) return '""';
              const stringVal = String(field).replace(/"/g, '""');
              return `"${stringVal}"`;
            })
            .join(',')
        )
        .join('\r\n');

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeFilename = `${filenamePrefix}_${timestamp}.csv`;

    if (Platform.OS === 'web') {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = safeFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return { success: true, message: 'CSV downloaded successfully!' };
    } else {
      const cacheDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
      const fileUri = `${cacheDir}${safeFilename}`;

      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const isSharingAvailable = await Sharing.isAvailableAsync();
      if (isSharingAvailable) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: `Download / Save ${safeFilename}`,
          UTI: 'public.comma-separated-values-text',
        });
        return { success: true, message: 'CSV ready to save/share!' };
      } else {
        alert(`CSV file created at: ${fileUri}`);
        return { success: true, message: `Saved to ${fileUri}` };
      }
    }
  } catch (error: any) {
    console.error('Error generating CSV file:', error);
    alert(`CSV Export error: ${error.message || 'Unknown error'}`);
    return { success: false, message: error.message };
  }
};

/**
 * Fallback to CSV if XLSX writing fails
 */
const fallbackCsvExport = async (
  filenamePrefix: string,
  sheets: ExcelSheetData[]
): Promise<{ success: boolean; message?: string }> => {
  try {
    if (sheets.length === 0) return { success: false, message: 'No data to export' };
    const firstSheet = sheets[0];
    const headers = (firstSheet.data[0] || []).map((h) => String(h));
    const rows = firstSheet.data.slice(1);
    return downloadCsvFile(filenamePrefix, headers, rows);
  } catch (err: any) {
    alert(`Export notice: ${err.message || 'Unable to download file.'}`);
    return { success: false, message: err.message };
  }
};

/**
 * Master Comprehensive Financial Excel Report with 5 detailed sheets:
 * 1. Executive KPIs Summary
 * 2. Loans Portfolio
 * 3. Registered Borrowers Directory
 * 4. Payment Transactions Log
 * 5. Fines & Penalties Audit
 */
export const downloadComprehensiveFinancialReport = async (
  payload: FinancialExportPayload
): Promise<{ success: boolean; message?: string }> => {
  const { loans, users, payments, fines = [], paymentSettings } = payload;

  const registeredBorrowers = users.filter(
    (u) => (u.role || 'borrower').toLowerCase() !== 'admin' && u.id !== 'user_1'
  );

  const totalCapital = loans.reduce((acc, l) => acc + (l.amount || 0), 0);
  const totalReceivables = loans.reduce((acc, l) => acc + (l.totalAmount || 0), 0);
  const totalProfitExpected = totalReceivables - totalCapital;
  const totalCollected = loans.reduce((acc, l) => acc + (l.paidAmount || 0), 0);
  const outstandingAmount = loans.reduce((acc, l) => acc + (l.remainingBalance || 0), 0);
  const totalFinesCollected = fines
    .filter((f) => f.status === 'paid')
    .reduce((acc, f) => acc + (f.amount || f.fineAmount || 0), 0);

  const activeLoansCount = loans.filter((l) => l.status === 'active').length;
  const settledLoansCount = loans.filter(
    (l) => l.status === 'completed' || l.loanStatus === 'settled'
  ).length;
  const verifiedReceiptsCount = payments.filter(
    (p) => p.status === 'paid' || p.paymentStatus === 'verified'
  ).length;

  const exportDateStr = new Date().toLocaleString('en-IN');
  const adminSignature =
    paymentSettings?.adminSignature || 'Thamizhprabha Admin Signature';

  // 1. Executive Summary Sheet
  const summarySheetData: (string | number)[][] = [
    ['🪙 THANDAL APP - FINANCIAL & PORTFOLIO AUDIT REPORT', ''],
    ['Export Timestamp', exportDateStr],
    ['Authorized Administrator', adminSignature],
    ['Admin UPI ID', paymentSettings?.adminUpiId || '8668109481@axl'],
    ['Platform Status', 'Active & Verified'],
    ['', ''],
    ['📊 FINANCIAL KPI METRICS', 'AMOUNT (₹)'],
    ['Total Disbursed Capital', totalCapital],
    ['Total Expected Portfolio Receivables', totalReceivables],
    ['Total Expected Profit / Interest Yield', totalProfitExpected],
    ['Total Collected / Recovered Funds', totalCollected],
    ['Outstanding Portfolio Balance (To Collect)', outstandingAmount],
    ['Total Overdue Fines Recovered', totalFinesCollected],
    ['', ''],
    ['📋 OPERATIONAL COUNTS', 'COUNT'],
    ['Total Loans Created', loans.length],
    ['Active Running Loans', activeLoansCount],
    ['Settled / Completed Loans', settledLoansCount],
    ['Registered Active Borrowers', registeredBorrowers.length],
    ['Verified Payment Receipts / Seats', verifiedReceiptsCount],
    ['', ''],
    ['Official Seal', 'Digitally Certified by THANDAL APP Financial System'],
  ];

  // 2. Loans Portfolio Sheet
  const loansSheetData: (string | number)[][] = [
    [
      'Loan ID',
      'Borrower Name',
      'Phone Number',
      'Principal Amount (₹)',
      'Interest Model',
      'Duration (Months)',
      'Monthly EMI (₹)',
      'Total Payable (₹)',
      'Total Paid (₹)',
      'Remaining Balance (₹)',
      'Late Fine (₹)',
      'Start Date',
      'Due / End Date',
      'Status',
    ],
    ...loans.map((l) => [
      l.id,
      l.customerName || l.borrowerUsername || 'N/A',
      l.customerPhone || l.borrowerPhone || 'N/A',
      l.amount || 0,
      l.interestModel === '30_per_1000'
        ? '₹30/1k (Thandal)'
        : l.interestModel === '50_per_1000'
        ? '₹50/1k (Thandal)'
        : l.interestModel === 'simple'
        ? `Simple (${l.customInterestRate || l.interestRate || 12}% ${l.rateType === 'per_month' ? 'p.m.' : 'p.a.'})`
        : l.interestModel === 'compound'
        ? `Compound (${l.customInterestRate || l.interestRate || 14}% ${l.compoundingFrequency || 'monthly'})`
        : `Custom Scheme (${l.customInterestRate || 0}%)`,
      l.durationMonths || 1,
      l.monthlyPayment || 0,
      l.totalAmount || 0,
      l.paidAmount || 0,
      l.remainingBalance || 0,
      l.fineAmount || 0,
      l.startDate || 'N/A',
      l.dueDate || l.endDate || 'N/A',
      (l.loanStatus || l.status || 'active').toUpperCase(),
    ]),
  ];

  // 3. Borrowers Directory Sheet
  const borrowersSheetData: (string | number)[][] = [
    [
      'Borrower UID',
      'Full Name',
      'Phone Number',
      'Email Address',
      'Account Status',
      'Agreement Status',
      'Language Preference',
      'Registration Date',
    ],
    ...registeredBorrowers.map((u) => [
      u.id,
      u.username || 'N/A',
      u.phone || 'N/A',
      u.email || 'N/A',
      u.accountStatus === 'inactive' || u.status === 'inactive' || u.isActive === false
        ? 'DEACTIVATED'
        : 'ACTIVE',
      u.agreementStatus === 'accepted' ? 'SIGNED ✓' : 'PENDING',
      u.language || 'Tamil',
      u.createdAt || 'N/A',
    ]),
  ];

  // 4. Payment Transactions Sheet
  const paymentsSheetData: (string | number)[][] = [
    [
      'Payment Ref ID',
      'Loan ID',
      'Borrower Name',
      'Amount (₹)',
      'Payment Mode',
      'Transaction Ref / UTR',
      'Payment Date',
      'Verification Status',
    ],
    ...payments.map((p) => [
      p.id,
      p.loanId || 'N/A',
      p.customerName || p.borrowerUsername || 'N/A',
      p.amount || 0,
      p.paymentMode || p.paymentMethod || 'UPI',
      p.transactionId || 'N/A',
      p.paymentDate || p.dueDate || p.createdAt || 'N/A',
      (p.paymentStatus || p.status || 'paid').toUpperCase(),
    ]),
  ];

  // 5. Fines & Penalties Sheet
  const finesSheetData: (string | number)[][] = [
    [
      'Fine ID',
      'Loan ID',
      'Borrower Name',
      'Overdue Days',
      'Fine Amount (₹)',
      'Reason',
      'Fine Status',
      'Date Issued',
    ],
    ...fines.map((f) => [
      f.id,
      f.loanId,
      f.customerName || f.borrowerUsername || 'N/A',
      f.daysLate || 0,
      f.fineAmount || 0,
      f.reason || 'Late payment penalty',
      f.status.toUpperCase(),
      f.createdAt || 'N/A',
    ]),
  ];

  const sheets: ExcelSheetData[] = [
    { sheetName: 'Executive Summary', data: summarySheetData },
    { sheetName: 'Loans Portfolio', data: loansSheetData },
    { sheetName: 'Borrowers Directory', data: borrowersSheetData },
    { sheetName: 'Payment Transactions', data: paymentsSheetData },
    { sheetName: 'Fines & Penalties', data: finesSheetData },
  ];

  return downloadExcelWorkbook('Thandal_Full_Financial_Report', sheets);
};

/**
 * Quick single-click export for Borrowers list only
 */
export const downloadBorrowersExcelReport = async (
  users: User[],
  loans: Loan[]
): Promise<{ success: boolean; message?: string }> => {
  const registeredBorrowers = users.filter(
    (u) => (u.role || 'borrower').toLowerCase() !== 'admin' && u.id !== 'user_1'
  );

  const headers = [
    'Borrower UID',
    'Full Name',
    'Phone',
    'Email',
    'Account Status',
    'Total Active Loans',
    'Total Principal (₹)',
    'Total Outstanding (₹)',
    'Agreement Signed',
    'Registered Date',
  ];

  const rows = registeredBorrowers.map((b) => {
    const bLoans = loans.filter(
      (l) =>
        l.userId === b.id ||
        l.borrowerId === b.id ||
        (l.customerName && b.username && l.customerName.toLowerCase() === b.username.toLowerCase())
    );
    const activeCount = bLoans.filter((l) => l.status === 'active').length;
    const totalPrincipal = bLoans.reduce((sum, l) => sum + (l.amount || 0), 0);
    const totalRemaining = bLoans.reduce((sum, l) => sum + (l.remainingBalance || 0), 0);

    return [
      b.id,
      b.username,
      b.phone || 'N/A',
      b.email || 'N/A',
      b.accountStatus === 'inactive' || b.status === 'inactive' || b.isActive === false
        ? 'DEACTIVATED'
        : 'ACTIVE',
      activeCount,
      totalPrincipal,
      totalRemaining,
      b.agreementStatus === 'accepted' ? 'YES' : 'NO',
      b.createdAt || 'N/A',
    ];
  });

  return downloadExcelWorkbook('Thandal_Borrowers_Directory', [
    { sheetName: 'Borrowers Directory', data: [headers, ...rows] },
  ]);
};

/**
 * Quick single-click export for Payment collections only
 */
export const downloadPaymentsExcelReport = async (
  payments: Payment[]
): Promise<{ success: boolean; message?: string }> => {
  const headers = [
    'Receipt ID',
    'Loan Reference ID',
    'Borrower Name',
    'Amount Collected (₹)',
    'Payment Channel',
    'Bank Reference / UTR',
    'Payment Date',
    'Status',
  ];

  const rows = payments.map((p) => [
    p.id,
    p.loanId,
    p.customerName || p.borrowerUsername || 'N/A',
    p.amount,
    p.paymentMode || p.paymentMethod || 'UPI',
    p.transactionId || 'N/A',
    p.paymentDate || p.dueDate || p.createdAt || 'N/A',
    (p.paymentStatus || p.status || 'paid').toUpperCase(),
  ]);

  return downloadExcelWorkbook('Thandal_Payment_Transactions', [
    { sheetName: 'Transactions Log', data: [headers, ...rows] },
  ]);
};
