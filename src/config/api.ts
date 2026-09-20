// THANDAL APP — API Configuration
// Change API_BASE_URL to your deployed server URL when hosting online

// For local development (same WiFi as phone — use your computer's local IP):
// const API_BASE_URL = 'http://192.168.1.100:5000';

// For deployed server (e.g., Render / Railway):
// const API_BASE_URL = 'https://your-render-url.onrender.com';

export const API_BASE_URL = 'http://10.65.166.173:5000';

export const API_ENDPOINTS = {
  // Auth
  REGISTER_ADMIN: '/api/auth/register/admin',
  REGISTER_BORROWER: '/api/auth/register/borrower',
  LOGIN_ADMIN: '/api/auth/login/admin',
  LOGIN_BORROWER: '/api/auth/login/borrower',
  CHANGE_PASSWORD: '/api/auth/change-password',

  // History Owner
  HISTORY_OWNER_LOGIN: '/api/history-owner/login',
  HISTORY_OWNER_CHANGE_PASSWORD: '/api/history-owner/change-password',
  HISTORY_OWNER_AUDIT: '/api/history-owner/audit',

  // Resources
  USERS: '/api/users',
  USERS_ALL: '/api/users/all',
  LOANS: '/api/loans',
  PAYMENTS: '/api/payments',
  FINES: '/api/fines',
  SEATS: '/api/seats',
  AGREEMENTS: '/api/agreements',
  PAYMENT_SETTINGS: '/api/payment-settings',
  NOTIFICATIONS: '/api/notifications',
  REPORTS_ADMIN: '/api/reports/admin',
  UPLOADS_IMAGE: '/api/uploads/image',
};
