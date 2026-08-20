import React, { useEffect } from 'react';
import { View, StyleSheet, useWindowDimensions, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider as ReduxProvider, useDispatch } from 'react-redux';
import { Provider as PaperProvider } from 'react-native-paper';
import { NavigationContainer } from '@react-navigation/native';
import { store } from './src/redux/store';
import { ThemeProvider, useAppTheme } from './src/context/ThemeContext';
import AppNavigator from './src/navigation/AppNavigator';
import { FirebaseService } from './src/services/firebaseService';
import {
  setUsers,
  setLoans,
  setPayments,
  setFines,
  setAgreements,
  setDigitalSeats,
  setNotifications,
  updatePaymentSettings,
} from './src/redux/slices/thandalSlice';

// Core wrapper that connects context theme to PaperProvider and syncs with Firebase
const AppContent = () => {
  const { paperTheme, isDarkMode } = useAppTheme();
  const dispatch = useDispatch();
  const { width, height } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width > 600;

  useEffect(() => {
    // 1. Subscribe to registered users
    const unsubUsers = FirebaseService.subscribeToUsers((users) => {
      const realUsers = users.filter((u) => u.id !== 'user_1');
      dispatch(setUsers(realUsers));
    });

    // 2. Subscribe to loans
    const unsubLoans = FirebaseService.subscribeToLoans((loans) => {
      const realLoans = loans.filter((l) => l.userId !== 'user_1');
      dispatch(setLoans(realLoans));
    });

    // 3. Subscribe to payments
    const unsubPayments = FirebaseService.subscribeToPayments((payments) => {
      const realPayments = payments.filter((p) => p.userId !== 'user_1');
      dispatch(setPayments(realPayments));
    });

    // 4. Subscribe to fines
    const unsubFines = FirebaseService.subscribeToFines((fines) => {
      dispatch(setFines(fines));
    });

    // 5. Subscribe to agreements
    const unsubAgreements = FirebaseService.subscribeToAgreements((agreements) => {
      dispatch(setAgreements(agreements));
    });

    // 6. Subscribe to digital seats
    const unsubSeats = FirebaseService.subscribeToDigitalSeats((seats) => {
      dispatch(setDigitalSeats(seats));
    });

    // 7. Subscribe to notifications
    const unsubNotifs = FirebaseService.subscribeToNotifications((notifs) => {
      dispatch(setNotifications(notifs));
    });

    // 8. Subscribe to payment settings
    const unsubSettings = FirebaseService.subscribeToPaymentSettings((settings) => {
      if (settings) {
        dispatch(updatePaymentSettings(settings));
      }
    });

    return () => {
      if (typeof unsubUsers === 'function') unsubUsers();
      if (typeof unsubLoans === 'function') unsubLoans();
      if (typeof unsubPayments === 'function') unsubPayments();
      if (typeof unsubFines === 'function') unsubFines();
      if (typeof unsubAgreements === 'function') unsubAgreements();
      if (typeof unsubSeats === 'function') unsubSeats();
      if (typeof unsubNotifs === 'function') unsubNotifs();
      if (typeof unsubSettings === 'function') unsubSettings();
    };
  }, [dispatch]);

  return (
    <PaperProvider theme={paperTheme}>
      <SafeAreaProvider>
        <View style={[styles.rootContainer, isDesktopWeb ? styles.desktopBackdrop : {}]}>
          <View
            style={[
              styles.appFrame,
              isDesktopWeb ? styles.desktopMobileFrame : styles.mobileFullFrame,
            ]}
          >
            <NavigationContainer>
              <AppNavigator />
            </NavigationContainer>
            <StatusBar style={isDarkMode ? 'light' : 'dark'} />
          </View>
        </View>
      </SafeAreaProvider>
    </PaperProvider>
  );
};

export default function App() {
  return (
    <ReduxProvider store={store}>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </ReduxProvider>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#f8fafc',
  },
  desktopBackdrop: {
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  appFrame: {
    backgroundColor: '#f8fafc',
    overflow: 'hidden',
  },
  mobileFullFrame: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  desktopMobileFrame: {
    width: '100%',
    maxWidth: 480,
    height: '96%',
    maxHeight: 900,
    borderRadius: 24,
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
    borderWidth: 8,
    borderColor: '#1e293b',
  },
});
