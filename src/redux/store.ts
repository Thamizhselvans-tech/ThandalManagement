import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import thandalReducer from './slices/thandalSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    thandal: thandalReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
