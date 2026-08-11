export type UserRole = 'admin' | 'user' | 'borrower';

export interface User {
  id: string; // Firebase UID
  uid?: string; // Firebase UID alias
  username: string; // borrowerUsername
  email?: string; // borrowerEmail
  phone?: string; // borrowerPhone
  role: UserRole;
  profilePhoto?: string;
  status: 'active' | 'inactive';
  accountStatus?: 'active' | 'inactive';
  hasAcceptedTerms: boolean;
  termsVersion?: string;
  agreementStatus?: 'pending' | 'accepted';
  agreementVersion?: string;
  acceptedTermsDate?: string;
  language?: 'English' | 'Tamil';
  createdAt?: string;
  updatedAt?: string;
}

export type InterestModel =
  | '30_per_1000'
  | '50_per_1000'
  | 'simple'
  | 'compound'
  | 'custom';

export interface Loan {
  id: string; // loanId
  loanId?: string;
  userId: string; // borrowerId (Firebase UID)
  borrowerId?: string; // Firebase UID alias
  customerName: string; // borrowerUsername
  borrowerUsername?: string;
  borrowerEmail?: string;
  customerPhone: string; // borrowerPhone
  borrowerPhone?: string;
  amount: number; // loanAmount
  loanAmount?: number;
  durationMonths: number; // loanDuration
  loanDuration?: number;
  interestModel: InterestModel; // interestType
  interestType?: InterestModel;
  customInterestRate?: number;
  interestAmount?: number;
  monthlyPayment: number; // monthlyAmount
  monthlyAmount?: number;
  totalAmount: number;
  paidAmount: number;
  remainingBalance: number;
  fineAmount?: number;
  startDate: string;
  endDate: string;
  dueDate: string;
  status: 'active' | 'completed' | 'defaulted';
  loanStatus?: 'active' | 'settled' | 'overdue' | 'completed' | 'defaulted';
  settledAt?: string;
  settlementCertificateUrl?: string;
  createdByAdminId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string; // paymentId
  paymentId?: string;
  loanId: string;
  userId?: string; // borrowerId (Firebase UID)
  borrowerId?: string;
  customerName?: string;
  borrowerUsername?: string;
  amount: number;
  dueDate?: string;
  paymentDate?: string;
  paymentMode: 'UPI' | 'Cash' | 'Bank Transfer' | 'Pending';
  paymentMethod?: 'UPI' | 'Cash' | 'Bank Transfer' | 'Pending';
  status: 'paid' | 'pending' | 'late';
  paymentStatus?: 'pending' | 'verified' | 'rejected' | 'paid';
  transactionId?: string;
  receiptImage?: string;
  rejectionReason?: string;
  verifiedByAdminId?: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface DigitalSeat {
  id: string; // seatId
  seatId?: string;
  seatNumber: string;
  receiptNumber?: string;
  paymentId: string;
  loanId: string;
  userId: string; // borrowerId (Firebase UID)
  borrowerId?: string;
  customerName: string;
  borrowerUsername?: string;
  amount: number;
  date: string;
  paymentMode: string;
  adminSignature: string;
  status: 'verified';
  createdAt?: string;
}

export interface Fine {
  id: string; // fineId
  fineId?: string;
  loanId: string;
  userId: string; // borrowerId (Firebase UID)
  borrowerId?: string;
  customerName: string; // borrowerUsername
  borrowerUsername?: string;
  daysLate: number;
  fineAmount: number;
  reason: string;
  status: 'active' | 'waived' | 'paid';
  createdAt: string;
}

export type VerificationMethod = 'Digital Signature' | 'SMS OTP';

export interface Agreement {
  id: string; // agreementId
  agreementId?: string;
  userId: string; // borrowerId (Firebase UID)
  borrowerId?: string;
  username: string;
  borrowerUsername?: string;
  email: string;
  phone: string;
  agreementVersion: string;
  language: 'English' | 'Tamil';
  acceptanceStatus?: 'Accepted' | 'Pending';
  verificationMethod: VerificationMethod;
  signatureData?: string;
  signature?: string;
  otpCode?: string;
  acceptanceDate: string;
  acceptedAt?: string;
  pdfUrl?: string;
  status?: string;
  agreementStatus?: string;
  totalClausesCount?: number;
}

export interface NotificationItem {
  id: string;
  userId?: string;
  borrowerId?: string;
  title: string;
  message: string;
  type: 'due_reminder' | 'fine_reminder' | 'announcement' | 'loan_completion' | 'payment_approved' | 'payment_rejected' | 'payment_submitted' | 'loan_assigned';
  date: string;
  read: boolean;
  createdAt?: string;
}

export interface PaymentSettings {
  adminUpiId: string;
  adminUpiName: string;
  adminQrCodeUrl: string;
  adminSignature?: string;
  adminSignatureUrl?: string;
  updatedAt?: string;
  updatedBy?: string;
}
