import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Loan, Payment, Fine, DigitalSeat, Agreement, NotificationItem, User, PaymentSettings } from '../../types';

interface ThandalState {
  users: User[];
  loans: Loan[];
  payments: Payment[];
  fines: Fine[];
  digitalSeats: DigitalSeat[];
  agreements: Agreement[];
  notifications: NotificationItem[];
  paymentSettings: PaymentSettings;
  paymentSettingsMap: Record<string, PaymentSettings>;
  selectedLoanId: string | null;
}

const initialState: ThandalState = {
  paymentSettings: {
    adminId: 'admin_master',
    upiId: '8668109481@axl',
    adminUpiId: '8668109481@axl',
    adminUpiName: 'Thamizhprabha',
    qrCodeUrl:
      'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=8668109481@axl&pn=Thamizhprabha&cu=INR',
    adminQrCodeUrl:
      'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=8668109481@axl&pn=Thamizhprabha&cu=INR',
    adminSignature: 'Thamizhprabha Official Signature',
    adminSignatureUrl: '',
  },
  paymentSettingsMap: {},
  selectedLoanId: null,
  users: [],
  loans: [],
  payments: [],
  fines: [],
  digitalSeats: [],
  agreements: [],
  notifications: [],
};

const thandalSlice = createSlice({
  name: 'thandal',
  initialState,
  reducers: {
    setUsers: (state, action: PayloadAction<User[]>) => {
      state.users = action.payload;
    },
    setLoans: (state, action: PayloadAction<Loan[]>) => {
      state.loans = action.payload;
    },
    setPayments: (state, action: PayloadAction<Payment[]>) => {
      state.payments = action.payload;
    },
    setFines: (state, action: PayloadAction<Fine[]>) => {
      state.fines = action.payload;
    },
    setAgreements: (state, action: PayloadAction<Agreement[]>) => {
      state.agreements = action.payload;
    },
    setDigitalSeats: (state, action: PayloadAction<DigitalSeat[]>) => {
      state.digitalSeats = action.payload;
    },
    setNotifications: (state, action: PayloadAction<NotificationItem[]>) => {
      state.notifications = action.payload;
    },
    setSelectedLoanId: (state, action: PayloadAction<string | null>) => {
      state.selectedLoanId = action.payload;
    },
    updatePaymentSettings: (state, action: PayloadAction<Partial<PaymentSettings>>) => {
      state.paymentSettings = {
        ...state.paymentSettings,
        ...action.payload,
      };
      if (action.payload.adminId) {
        state.paymentSettingsMap[action.payload.adminId] = {
          ...(state.paymentSettingsMap[action.payload.adminId] || state.paymentSettings),
          ...action.payload,
        };
      }
    },
    setAdminPaymentSettingsForAdmin: (
      state,
      action: PayloadAction<{ adminId: string; settings: PaymentSettings }>
    ) => {
      state.paymentSettingsMap[action.payload.adminId] = action.payload.settings;
    },
    setAdminSignature: (state, action: PayloadAction<string>) => {
      state.paymentSettings.adminSignature = action.payload;
      state.paymentSettings.adminSignatureUrl = action.payload;
    },
    syncUser: (state, action: PayloadAction<User>) => {
      const targetId = action.payload.id || action.payload.uid;
      const idx = state.users.findIndex((u) => u.id === targetId || u.uid === targetId);
      if (idx === -1) {
        state.users.push(action.payload);
      } else {
        state.users[idx] = { ...state.users[idx], ...action.payload };
      }
    },
    deactivateUser: (state, action: PayloadAction<string>) => {
      const targetId = action.payload;
      const user = state.users.find((u) => u.id === targetId || u.uid === targetId);
      if (user) {
        user.status = 'inactive';
        user.accountStatus = 'inactive';
        user.isActive = false;
        user.deactivatedAt = new Date().toISOString();
      }
    },
    reactivateUser: (state, action: PayloadAction<string>) => {
      const targetId = action.payload;
      const user = state.users.find((u) => u.id === targetId || u.uid === targetId);
      if (user) {
        user.status = 'active';
        user.accountStatus = 'active';
        user.isActive = true;
      }
    },
    addLoan: (state, action: PayloadAction<Loan>) => {
      state.loans.unshift(action.payload);
    },
    updateLoan: (state, action: PayloadAction<Partial<Loan> & { id: string }>) => {
      const index = state.loans.findIndex((l) => l.id === action.payload.id || l.loanId === action.payload.id);
      if (index !== -1) {
        state.loans[index] = {
          ...state.loans[index],
          ...action.payload,
        };
      }
    },
    deleteLoan: (state, action: PayloadAction<string>) => {
      state.loans = state.loans.filter((l) => l.id !== action.payload && l.loanId !== action.payload);
      state.payments = state.payments.filter((p) => p.loanId !== action.payload);
      state.fines = state.fines.filter((f) => f.loanId !== action.payload);
    },
    settleLoan: (state, action: PayloadAction<string>) => {
      const loan = state.loans.find((l) => l.id === action.payload || l.loanId === action.payload);
      if (loan) {
        loan.status = 'completed';
        loan.loanStatus = 'settled';
        loan.remainingBalance = 0;
      }
    },
    addPayment: (state, action: PayloadAction<Payment>) => {
      state.payments.unshift(action.payload);
    },
    verifyPayment: (state, action: PayloadAction<{ paymentId: string; adminSignature?: string }>) => {
      const payment = state.payments.find(
        (p) => p.id === action.payload.paymentId || p.paymentId === action.payload.paymentId
      );
      if (payment) {
        payment.status = 'paid';
        payment.paymentStatus = 'verified';
        payment.paymentDate = new Date().toISOString().split('T')[0];

        // Update Loan Balance
        const loan = state.loans.find((l) => l.id === payment.loanId || l.loanId === payment.loanId);
        if (loan) {
          loan.paidAmount = (loan.paidAmount || 0) + payment.amount;
          loan.remainingBalance = Math.max(0, (loan.remainingBalance || loan.totalAmount) - payment.amount);
          if (loan.remainingBalance === 0) {
            loan.status = 'completed';
            loan.loanStatus = 'settled';
          }
        }

        // Count existing seats for this admin to format serial number (001, 002...)
        const adminId = payment.adminId || loan?.adminId || 'admin_master';
        const adminSeatsCount = state.digitalSeats.filter((s) => s.adminId === adminId).length + 1;
        const formattedSerial = String(adminSeatsCount).padStart(3, '0');
        const seatNo = `SEAT-${formattedSerial}`;

        state.digitalSeats.unshift({
          id: `SEAT-${Date.now()}`,
          seatId: `SEAT-${Date.now()}`,
          adminId,
          borrowerId: payment.borrowerId || payment.userId || '',
          userId: payment.borrowerId || payment.userId || '',
          loanId: payment.loanId,
          paymentId: payment.id,
          serialNumber: formattedSerial,
          seatNumber: seatNo,
          receiptNumber: `RCP-${Date.now().toString().slice(-6)}`,
          borrowerName: payment.customerName || payment.borrowerUsername || 'Borrower',
          customerName: payment.customerName || payment.borrowerUsername || 'Borrower',
          borrowerUsername: payment.customerName || payment.borrowerUsername || 'Borrower',
          amount: payment.amount,
          date: payment.paymentDate,
          paymentMethod: payment.paymentMode || payment.paymentMethod || 'UPI',
          paymentMode: payment.paymentMode || payment.paymentMethod || 'UPI',
          transactionId: payment.transactionId || '',
          adminSignature:
            action.payload.adminSignature ||
            state.paymentSettings.adminSignature ||
            'Admin Official Signature',
          adminSignatureUrl: state.paymentSettings.adminSignatureUrl || '',
          status: 'verified',
          verificationStatus: 'verified',
        });
      }
    },
    rejectPayment: (state, action: PayloadAction<{ paymentId: string; reason: string }>) => {
      const payment = state.payments.find(
        (p) => p.id === action.payload.paymentId || p.paymentId === action.payload.paymentId
      );
      if (payment) {
        payment.status = 'late';
        payment.paymentStatus = 'rejected';
        payment.rejectionReason = action.payload.reason;
      }
    },
    addFine: (state, action: PayloadAction<Fine>) => {
      state.fines.unshift(action.payload);
      const loan = state.loans.find((l) => l.id === action.payload.loanId || l.loanId === action.payload.loanId);
      if (loan) {
        loan.fineAmount = (loan.fineAmount || 0) + action.payload.amount;
      }
    },
    waiveFine: (state, action: PayloadAction<string>) => {
      const fine = state.fines.find((f) => f.id === action.payload || f.fineId === action.payload);
      if (fine) {
        fine.status = 'waived';
        const loan = state.loans.find((l) => l.id === fine.loanId || l.loanId === fine.loanId);
        if (loan) {
          loan.fineAmount = Math.max(0, (loan.fineAmount || 0) - (fine.amount || fine.fineAmount || 0));
        }
      }
    },
    removeFine: (state, action: PayloadAction<string>) => {
      const idx = state.fines.findIndex((f) => f.id === action.payload || f.fineId === action.payload);
      if (idx !== -1) {
        const fine = state.fines[idx];
        if (fine.status === 'active') {
          const loan = state.loans.find((l) => l.id === fine.loanId || l.loanId === fine.loanId);
          if (loan) {
            loan.fineAmount = Math.max(0, (loan.fineAmount || 0) - (fine.amount || fine.fineAmount || 0));
          }
        }
        state.fines.splice(idx, 1);
      }
    },
    saveAgreement: (state, action: PayloadAction<Agreement>) => {
      state.agreements.unshift(action.payload);
    },
    addNotification: (state, action: PayloadAction<NotificationItem>) => {
      state.notifications.unshift(action.payload);
    },
  },
});

export const {
  setUsers,
  setLoans,
  setPayments,
  setFines,
  setAgreements,
  setDigitalSeats,
  setNotifications,
  setSelectedLoanId,
  updatePaymentSettings,
  setAdminPaymentSettingsForAdmin,
  setAdminSignature,
  syncUser,
  deactivateUser,
  reactivateUser,
  addLoan,
  updateLoan,
  deleteLoan,
  settleLoan,
  addPayment,
  verifyPayment,
  rejectPayment,
  addFine,
  waiveFine,
  removeFine,
  saveAgreement,
  addNotification,
} = thandalSlice.actions;

export default thandalSlice.reducer;
