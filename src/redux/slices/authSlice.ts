import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { User, UserRole } from '../../types';

interface AuthState {
  currentUser: User | null;
  role: UserRole;
  isAuthenticated: boolean;
}

const initialAdminUser: User = {
  id: 'admin_master',
  uid: 'admin_master',
  username: 'thamizhprabha',
  email: 'admin@thandal.com',
  phone: '+91 99999 88888',
  role: 'admin',
  status: 'active',
  accountStatus: 'active',
  hasAcceptedTerms: true,
  agreementStatus: 'accepted',
  termsVersion: 'v1.0',
  createdAt: '2026-01-01',
};

const initialState: AuthState = {
  currentUser: null,
  role: 'borrower',
  isAuthenticated: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setRole: (state, action: PayloadAction<UserRole>) => {
      state.role = action.payload;
      if (action.payload === 'admin') {
        state.currentUser = initialAdminUser;
      }
      state.isAuthenticated = true;
    },
    loginSuccess: (state, action: PayloadAction<User>) => {
      state.currentUser = action.payload;
      state.role = action.payload.role === 'admin' ? 'admin' : 'borrower';
      state.isAuthenticated = true;
    },
    updateCurrentUserProfile: (state, action: PayloadAction<Partial<User>>) => {
      if (state.currentUser) {
        state.currentUser = {
          ...state.currentUser,
          ...action.payload,
        };
      }
    },
    acceptTermsSuccess: (state, action: PayloadAction<{ version: string }>) => {
      if (state.currentUser) {
        state.currentUser.hasAcceptedTerms = true;
        state.currentUser.agreementStatus = 'accepted';
        state.currentUser.termsVersion = action.payload.version;
        state.currentUser.agreementVersion = action.payload.version;
        state.currentUser.acceptedTermsDate = new Date().toISOString();
      }
    },
    logout: (state) => {
      state.currentUser = null;
      state.role = 'borrower';
      state.isAuthenticated = false;
    },
  },
});

export const { setRole, loginSuccess, updateCurrentUserProfile, acceptTermsSuccess, logout } = authSlice.actions;
export default authSlice.reducer;
