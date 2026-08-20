export type UserRole = 'admin' | 'user' | 'borrower' | 'history_owner';

export interface User {
  id: string; // Firebase UID
  uid?: string; // Firebase UID alias
  username: string; // borrowerUsername / admin username
  email?: string; // borrowerEmail / admin email
  phone?: string; // borrowerPhone / admin phone
  role: UserRole;
  profilePhoto?: string;
  businessName?: string;
  status: 'active' | 'inactive';
  accountStatus?: 'active' | 'inactive';
  isActive?: boolean;
  hasAcceptedTerms: boolean;
  termsVersion?: string;
  agreementStatus?: 'pending' | 'accepted';
  agreementVersion?: string;
  acceptedTermsDate?: string;
  language?: 'English' | 'Tamil';
  createdAt?: string;
  updatedAt?: string;
  deactivatedAt?: string;
  isInitialPassword?: boolean; // For history owner first-login detection
}

export type InterestModel =
  | '30_per_1000'
  | '50_per_1000'
  | 'simple'
  | 'compound'
  | 'custom';

export type CompoundingFrequency = 'monthly' | 'quarterly' | 'half_yearly' | 'annually';
export type InterestRateType = 'per_annum' | 'per_month';
export type InterestDeductionType = 'monthly_emi' | 'upfront_deduction';

export interface Loan {
  id: string; // loanId
  loanId?: string;
  adminId: string; // Firebase Authentication UID of the Admin who owns/created the loan
  borrowerId: string; // Firebase Authentication UID of the Borrower
  userId?: string; // borrowerId alias for compatibility
  customerName?: string; // borrowerUsername
  borrowerUsername?: string;
  borrowerEmail?: string;
  customerPhone?: string; // borrowerPhone
  borrowerPhone?: string;
  amount: number; // loanAmount
  loanAmount?: number;
  durationMonths: number; // loanDuration
  loanDuration?: number;
  interestModel: InterestModel; // interestType
  interestType?: InterestModel;
  customInterestRate?: number;
  interestRate?: number;
  rateType?: InterestRateType;
  compoundingFrequency?: CompoundingFrequency;
  interestDeductionType?: InterestDeductionType;
  netDisbursedAmount?: number;
  formulaBreakdown?: string;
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
  adminId: string; // Firebase Authentication UID of the Admin from the loan
  borrowerId: string; // Firebase Authentication UID of the Borrower
  userId?: string; // borrowerId alias for compatibility
  loanId: string;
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
  screenshotUrl?: string;
  receiptUrl?: string;
  receiptImage?: string;
  rejectionReason?: string;
  verifiedByAdminId?: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DigitalSeat {
  id: string; // seatId
  seatId?: string;
  adminId: string; // Firebase Authentication UID of the Admin
  borrowerId: string; // Firebase Authentication UID of the Borrower
  userId?: string; // borrowerId alias for compatibility
  loanId: string;
  paymentId: string;
  serialNumber: string; // Serial number separated by admin: 001, 002, 003...
  seatNumber?: string;
  receiptNumber?: string;
  date: string;
  borrowerName: string;
  customerName?: string;
  borrowerUsername?: string;
  amount: number;
  paymentMethod: string;
  paymentMode?: string;
  transactionId?: string;
  verificationStatus: 'verified';
  status?: 'verified';
  adminSignatureUrl?: string;
  adminSignature?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Fine {
  id: string; // fineId
  fineId?: string;
  adminId: string; // Firebase Authentication UID of the Admin
  borrowerId: string; // Firebase Authentication UID of the Borrower
  userId?: string; // borrowerId alias for compatibility
  loanId: string;
  amount: number; // fineAmount
  fineAmount?: number;
  reason: string;
  customerName?: string; // borrowerUsername
  borrowerUsername?: string;
  daysLate?: number;
  status: 'active' | 'waived' | 'paid';
  createdAt: string;
  updatedAt?: string;
}

export type VerificationMethod = 'Digital Signature' | 'SMS OTP';

export interface Agreement {
  id: string; // agreementId
  agreementId?: string;
  adminId?: string;
  borrowerId: string; // Firebase UID
  userId?: string; // borrowerId alias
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
  adminId?: string;
  borrowerId?: string;
  userId?: string;
  title: string;
  message: string;
  type:
    | 'due_reminder'
    | 'fine_reminder'
    | 'announcement'
    | 'loan_completion'
    | 'payment_approved'
    | 'payment_rejected'
    | 'payment_submitted'
    | 'loan_assigned';
  date: string;
  read: boolean;
  createdAt?: string;
}

export interface LoginHistoryItem {
  id: string;
  userId: string;
  username: string;
  email?: string;
  phone?: string;
  role: UserRole;
  timestamp: string;
  date: string;
  time: string;
  status: 'success' | 'failed';
  deviceInfo: string;
  platform: string;
  ipAddress?: string;
  failureReason?: string;
}

export interface PaymentSettings {
  adminId?: string;
  upiId: string;
  adminUpiId?: string;
  adminUpiName?: string;
  qrCodeUrl: string;
  adminQrCodeUrl?: string;
  adminSignature?: string;
  adminSignatureUrl?: string;
  updatedAt?: string;
  updatedBy?: string;
}
