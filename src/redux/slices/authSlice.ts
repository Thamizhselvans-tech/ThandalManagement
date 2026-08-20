import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { User, UserRole } from '../../types';

interface AuthState {
  currentUser: User | null;
  role: UserRole;
  isAuthenticated: boolean;
}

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
    },
    loginSuccess: (state, action: PayloadAction<User>) => {
      state.currentUser = action.payload;
      const r = action.payload.role;
      state.role = r === 'admin' ? 'admin' : r === 'history_owner' ? 'history_owner' : 'borrower';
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
    completeHistoryOwnerPasswordChange: (state) => {
      if (state.currentUser && state.currentUser.role === 'history_owner') {
        state.currentUser.isInitialPassword = false;
      }
    },
    logout: (state) => {
      state.currentUser = null;
      state.role = 'borrower';
      state.isAuthenticated = false;
    },
  },
});

export const {
  setRole,
  loginSuccess,
  updateCurrentUserProfile,
  acceptTermsSuccess,
  completeHistoryOwnerPasswordChange,
  logout,
} = authSlice.actions;

export default authSlice.reducer;
