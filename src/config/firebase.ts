import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDjVhziwJEehpQKPuQ5-9QV-8sbVdvWOeA",
  authDomain: "thandal-990fc.firebaseapp.com",
  databaseURL: "https://thandal-990fc-default-rtdb.firebaseio.com",
  projectId: "thandal-990fc",
  storageBucket: "thandal-990fc.firebasestorage.app",
  messagingSenderId: "137491991447",
  appId: "1:137491991447:web:1284cb257d8b472991d2d2",
  measurementId: "G-7SBE3ED3NE"
};

// Initialize Firebase app singleton
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const database = getDatabase(app);
export const storage = getStorage(app);

export default app;
