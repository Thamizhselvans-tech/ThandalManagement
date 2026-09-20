// THANDAL APP — Complete API Service (MongoDB Atlas / Node.js Backend)
// Replaces firebaseService.ts entirely.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api';
import type {
  User, Loan, Payment, Fine, DigitalSeat, Agreement,
  NotificationItem, PaymentSettings, LoginHistoryItem,
} from '../types';

const TOKEN_KEY = '@thandal_jwt_token';

// =========================================================================
// TOKEN HELPERS
// =========================================================================
export const saveToken = async (token: string): Promise<void> => {
  await AsyncStorage.setItem(TOKEN_KEY, token);
};

export const getToken = async (): Promise<string | null> => {
  return AsyncStorage.getItem(TOKEN_KEY);
};

export const clearToken = async (): Promise<void> => {
  await AsyncStorage.removeItem(TOKEN_KEY);
};

// =========================================================================
// HTTP CLIENT
// =========================================================================
const request = async <T = any>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  endpoint: string,
  body?: object,
  isFormData?: boolean
): Promise<{ success: boolean; data?: T; message?: string; [key: string]: any }> => {
  const token = await getToken();
  const headers: Record<string, string> = { Authorization: `Bearer ${token || ''}` };
  if (!isFormData) headers['Content-Type'] = 'application/json';

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000); // 12-second timeout

  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers,
      body: body ? (isFormData ? (body as any) : JSON.stringify(body)) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    const json = await res.json();
    return json;
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      return { success: false, message: 'Request timed out. Please check your network connection.' };
    }
    return { success: false, message: err.message || 'Network error. Check server connection.' };
  }
};

// =========================================================================
// IN-MEMORY OTP ENGINE (client-side)
// =========================================================================
const otpStore: Record<string, { code: string; expires: number; purpose: string }> = {};

const OtpEngine = {
  generateOtp(recipient: string, purpose: 'login' | 'agreement' | 'reset' = 'agreement') {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    otpStore[recipient] = { code, expires: Date.now() + 10 * 60 * 1000, purpose };
    console.log(`[DEV OTP] ${recipient} → ${code} (${purpose})`);
    return { success: true, message: `OTP sent to ${recipient}. [DEV: ${code}]` };
  },
  verifyOtp(recipient: string, enteredCode: string) {
    const record = otpStore[recipient];
    if (!record) return { success: false, message: 'No OTP requested. Please request a new OTP.' };
    if (Date.now() > record.expires) { delete otpStore[recipient]; return { success: false, message: 'OTP expired. Please request a new one.' }; }
    if (record.code !== enteredCode.trim()) return { success: false, message: 'Incorrect OTP. Please try again.' };
    delete otpStore[recipient];
    return { success: true, message: 'OTP verified successfully!' };
  },
};

// =========================================================================
// MAIN API SERVICE
// =========================================================================
export const ApiService = {
  // --- OTP (client-side, no backend) ---
  generateOtp: OtpEngine.generateOtp.bind(OtpEngine),
  verifyOtp: OtpEngine.verifyOtp.bind(OtpEngine),

  // =========================================================================
  // AUTH
  // =========================================================================
  registerAdmin: async (user: Partial<User>, password?: string) => {
    const payload = { ...user, password: password || (user as any).password };
    const res = await request('POST', API_ENDPOINTS.REGISTER_ADMIN, payload);
    if (res.success && res.token) await saveToken(res.token);
    return res;
  },

  registerAdminUser: async (user: Partial<User>, password?: string) => {
    return ApiService.registerAdmin(user, password);
  },

  registerBorrower: async (user: Partial<User>, password?: string) => {
    const payload = { ...user, password: password || (user as any).password };
    const res = await request('POST', API_ENDPOINTS.REGISTER_BORROWER, payload);
    if (res.success && res.token) await saveToken(res.token);
    return res;
  },

  registerUser: async (user: Partial<User>, password?: string) => {
    return ApiService.registerBorrower(user, password);
  },

  loginAdmin: async (identifier: string, password: string) => {
    const res = await request('POST', API_ENDPOINTS.LOGIN_ADMIN, { identifier, password });
    if (res.success && res.token) await saveToken(res.token);
    return res;
  },

  loginBorrower: async (identifier: string, password: string) => {
    const res = await request('POST', API_ENDPOINTS.LOGIN_BORROWER, { identifier, password });
    if (res.success && res.token) await saveToken(res.token);
    return res;
  },

  loginUser: async (identifier: string, password: string, role?: string) => {
    if (role === 'admin') {
      return ApiService.loginAdmin(identifier, password);
    }
    return ApiService.loginBorrower(identifier, password);
  },

  loginHistoryOwner: async (username: string, password: string) => {
    const res = await request('POST', API_ENDPOINTS.HISTORY_OWNER_LOGIN, { username, password });
    if (res.success && res.token) await saveToken(res.token);
    return res;
  },

  changePassword: async (newPassword: string) => {
    return request('PUT', API_ENDPOINTS.CHANGE_PASSWORD, { newPassword });
  },

  changeUserPassword: async (_userId: string, _currentPassword: string, newPassword: string) => {
    return ApiService.changePassword(newPassword);
  },

  adminResetBorrowerPassword: async (borrowerId: string, newPassword: string) => {
    return request('PUT', `${API_ENDPOINTS.USERS}/${borrowerId}`, { password: newPassword });
  },

  updateHistoryOwnerPassword: async (newPassword: string) => {
    return request('PUT', API_ENDPOINTS.HISTORY_OWNER_CHANGE_PASSWORD, { newPassword });
  },

  logout: async () => {
    await clearToken();
    return { success: true };
  },

  // =========================================================================
  // USERS / BORROWERS
  // =========================================================================
  getUsers: async (): Promise<User[]> => {
    const res = await request('GET', API_ENDPOINTS.USERS);
    return res.success ? (res.data as User[]) : [];
  },

  getAllBorrowers: async (): Promise<User[]> => {
    const res = await request('GET', API_ENDPOINTS.USERS_ALL);
    return res.success ? (res.data as User[]) : [];
  },

  updateUser: async (userId: string, updates: Partial<User>) => {
    return request('PUT', `${API_ENDPOINTS.USERS}/${userId}`, updates);
  },

  updateUserProfile: async (userId: string, updates: Partial<User>) => {
    return ApiService.updateUser(userId, updates);
  },

  deactivateBorrower: async (userId: string) => {
    return request('PATCH', `${API_ENDPOINTS.USERS}/${userId}/deactivate`, {});
  },

  reactivateBorrower: async (userId: string) => {
    return request('PATCH', `${API_ENDPOINTS.USERS}/${userId}/activate`, {});
  },

  activateBorrower: async (userId: string) => {
    return ApiService.reactivateBorrower(userId);
  },

  // =========================================================================
  // LOANS
  // =========================================================================
  getLoans: async (): Promise<Loan[]> => {
    const res = await request('GET', API_ENDPOINTS.LOANS);
    return res.success ? (res.data as Loan[]) : [];
  },

  saveLoan: async (loan: Partial<Loan>) => {
    if (loan.id) return request('PUT', `${API_ENDPOINTS.LOANS}/${loan.id}`, loan);
    return request('POST', API_ENDPOINTS.LOANS, loan);
  },

  updateLoan: async (loanId: string, updates: Partial<Loan>) => {
    return request('PUT', `${API_ENDPOINTS.LOANS}/${loanId}`, updates);
  },

  deleteLoan: async (loanId: string) => {
    return request('DELETE', `${API_ENDPOINTS.LOANS}/${loanId}`);
  },

  settleLoan: async (loanId: string, _adminUid?: string, _signature?: string) => {
    return request('POST', `${API_ENDPOINTS.LOANS}/${loanId}/settle`, { adminUid: _adminUid, signature: _signature });
  },

  // =========================================================================
  // PAYMENTS
  // =========================================================================
  getPayments: async (): Promise<Payment[]> => {
    const res = await request('GET', API_ENDPOINTS.PAYMENTS);
    return res.success ? (res.data as Payment[]) : [];
  },

  submitPayment: async (payment: Partial<Payment>) => {
    return request('POST', API_ENDPOINTS.PAYMENTS, payment);
  },

  savePayment: async (payment: Partial<Payment>) => {
    return ApiService.submitPayment(payment);
  },

  verifyPayment: async (paymentId: string, _adminUid?: string, _signature?: string) => {
    return request('POST', `${API_ENDPOINTS.PAYMENTS}/${paymentId}/verify`, { adminUid: _adminUid, signature: _signature });
  },

  rejectPayment: async (paymentId: string, _adminUidOrReason?: string, _reason?: string) => {
    const reason = _reason !== undefined ? _reason : _adminUidOrReason;
    return request('POST', `${API_ENDPOINTS.PAYMENTS}/${paymentId}/reject`, { reason });
  },

  // =========================================================================
  // FINES
  // =========================================================================
  getFines: async (): Promise<Fine[]> => {
    const res = await request('GET', API_ENDPOINTS.FINES);
    return res.success ? (res.data as Fine[]) : [];
  },

  saveFine: async (fine: Partial<Fine>) => {
    return request('POST', API_ENDPOINTS.FINES, fine);
  },

  waiveFine: async (fineId: string, _adminUid?: string) => {
    return request('POST', `${API_ENDPOINTS.FINES}/${fineId}/waive`, { adminUid: _adminUid });
  },

  deleteFine: async (fineId: string) => {
    return request('DELETE', `${API_ENDPOINTS.FINES}/${fineId}`);
  },

  // =========================================================================
  // DIGITAL SEATS
  // =========================================================================
  getDigitalSeats: async (): Promise<DigitalSeat[]> => {
    const res = await request('GET', API_ENDPOINTS.SEATS);
    return res.success ? (res.data as DigitalSeat[]) : [];
  },

  // =========================================================================
  // AGREEMENTS
  // =========================================================================
  getAgreements: async (): Promise<Agreement[]> => {
    const res = await request('GET', API_ENDPOINTS.AGREEMENTS);
    return res.success ? (res.data as Agreement[]) : [];
  },

  saveAgreement: async (agreement: Partial<Agreement>) => {
    return request('POST', API_ENDPOINTS.AGREEMENTS, agreement);
  },

  // =========================================================================
  // PAYMENT SETTINGS (per-admin UPI / QR / Signature)
  // =========================================================================
  getPaymentSettings: async (adminId: string): Promise<PaymentSettings | null> => {
    const res = await request('GET', `${API_ENDPOINTS.PAYMENT_SETTINGS}/${adminId}`);
    return res.success ? (res.data as PaymentSettings) : null;
  },

  savePaymentSettings: async (settingsOrAdminId: any, maybeSettings?: Partial<PaymentSettings>) => {
    const payload = maybeSettings !== undefined ? maybeSettings : settingsOrAdminId;
    return request('PUT', API_ENDPOINTS.PAYMENT_SETTINGS, payload);
  },

  saveAdminSignature: async (_adminId: string, signatureData: string) => {
    return ApiService.savePaymentSettings({ adminSignature: signatureData, adminSignatureUrl: signatureData });
  },

  // =========================================================================
  // NOTIFICATIONS
  // =========================================================================
  getNotifications: async (): Promise<NotificationItem[]> => {
    const res = await request('GET', API_ENDPOINTS.NOTIFICATIONS);
    return res.success ? (res.data as NotificationItem[]) : [];
  },

  markNotificationRead: async (notificationId: string) => {
    return request('PUT', `${API_ENDPOINTS.NOTIFICATIONS}/${notificationId}/read`);
  },

  markAllNotificationsRead: async () => {
    return request('PUT', `${API_ENDPOINTS.NOTIFICATIONS}/read-all`);
  },

  sendNotification: async (_notif: Partial<NotificationItem>) => {
    return { success: true };
  },

  // =========================================================================
  // REPORTS
  // =========================================================================
  getAdminReport: async () => {
    return request('GET', API_ENDPOINTS.REPORTS_ADMIN);
  },

  // =========================================================================
  // HISTORY OWNER AUDIT
  // =========================================================================
  getHistoryOwnerAudit: async () => {
    return request('GET', API_ENDPOINTS.HISTORY_OWNER_AUDIT);
  },

  // =========================================================================
  // FILE UPLOADS
  // =========================================================================
  uploadImage: async (fileUri: string, fileName: string, mimeType: string): Promise<{ success: boolean; url?: string }> => {
    try {
      const token = await getToken();
      const formData = new FormData();
      formData.append('file', { uri: fileUri, name: fileName, type: mimeType } as any);

      const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.UPLOADS_IMAGE}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token || ''}`, 'Content-Type': 'multipart/form-data' },
        body: formData,
      });
      const json = await res.json();
      return json;
    } catch (err: any) {
      return { success: false };
    }
  },

  // =========================================================================
  // SUBSCRIBE STUBS (real-time replaced by polling / pull-to-refresh)
  // =========================================================================
  subscribeToUsers: (_cb: (users: User[]) => void) => () => {},
  subscribeToLoans: (_cb: (loans: Loan[]) => void) => () => {},
  subscribeToPayments: (_cb: (payments: Payment[]) => void) => () => {},
  subscribeToFines: (_cb: (fines: Fine[]) => void) => () => {},
  subscribeToDigitalSeats: (_cb: (seats: DigitalSeat[]) => void) => () => {},
  subscribeToAgreements: (_cb: (agreements: Agreement[]) => void) => () => {},
  subscribeToNotifications: (_cb: (notifs: NotificationItem[]) => void) => () => {},
  subscribeToPaymentSettings: (_adminIdOrCb: any, maybeCb?: (settings: PaymentSettings | null) => void) => {
    const cb = typeof _adminIdOrCb === 'function' ? _adminIdOrCb : maybeCb;
    if (typeof _adminIdOrCb === 'string' && cb) {
      ApiService.getPaymentSettings(_adminIdOrCb).then(cb).catch(() => {});
    }
    return () => {};
  },
  subscribeToLoginHistory: (cb: (logs: LoginHistoryItem[]) => void) => {
    ApiService.getHistoryOwnerAudit().then((res) => {
      if (res.success && res.data?.loginLogs) {
        cb(res.data.loginLogs);
      }
    }).catch(() => {});
    return () => {};
  },

  // Legacy aliases
  recordLoginEvent: async (_data: any) => {},
  clearLoginHistory: async () => {},
  getLoginHistory: async () => [],
};

export default ApiService;
export { ApiService as FirebaseService };
