import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSelector } from 'react-redux';
import { RootState } from '../redux/store';

// Auth & Terms Screens
import LoginScreen from '../screens/auth/LoginScreen';
import TermsAgreementScreen from '../screens/auth/TermsAgreementScreen';

// History Owner Portal
import HistoryOwnerScreen from '../screens/admin/HistoryOwnerScreen';

// User Portal Screens
import UserDashboardScreen from '../screens/user/UserDashboardScreen';
import QRPaymentScreen from '../screens/user/QRPaymentScreen';
import DigitalSeatScreen from '../screens/user/DigitalSeatScreen';
import UserNotificationsScreen from '../screens/user/UserNotificationsScreen';

// Admin Portal Screens
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import BorrowersListScreen from '../screens/admin/BorrowersListScreen';
import CreateLoanScreen from '../screens/admin/CreateLoanScreen';
import AdminPaymentScreen from '../screens/admin/AdminPaymentScreen';
import AdminSignatureScreen from '../screens/admin/AdminSignatureScreen';
import FineManagementScreen from '../screens/admin/FineManagementScreen';
import AgreementsScreen from '../screens/admin/AgreementsScreen';
import LoginHistoryScreen from '../screens/admin/LoginHistoryScreen';

// Shared Screens
import ReportsScreen from '../screens/ReportsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SettingsScreen from '../screens/SettingsScreen';
import CalendarScreen from '../screens/CalendarScreen';

const Tab = createBottomTabNavigator();

export default function AppNavigator() {
  const { currentUser, role, isAuthenticated } = useSelector((state: RootState) => state.auth);

  if (!isAuthenticated || !currentUser) {
    return <LoginScreen />;
  }

  // 1. History Owner Portal (Private / Cross-Admin Audit)
  if (role === 'history_owner') {
    return <HistoryOwnerScreen />;
  }

  // 2. Borrower Portal (Terms Check First)
  const isBorrowerRole = role === 'borrower' || role === 'user';
  const hasAcceptedAgreement = currentUser.hasAcceptedTerms || currentUser.agreementStatus === 'accepted';

  if (isBorrowerRole && !hasAcceptedAgreement) {
    return <TermsAgreementScreen />;
  }

  // 3. Admin Portal Tabs
  if (role === 'admin') {
    return (
      <Tab.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#0f172a' },
          headerTintColor: '#ffffff',
          headerTitleStyle: { fontWeight: 'bold' },
          tabBarActiveTintColor: '#312e81',
          tabBarInactiveTintColor: '#64748b',
          tabBarStyle: { paddingBottom: 8, paddingTop: 4, height: 60 },
        }}
      >
        <Tab.Screen
          name="AdminDashboardTab"
          component={AdminDashboardScreen}
          options={{
            title: 'Overview',
            headerTitle: 'Thandal Admin Control',
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>📊</Text>,
          }}
        />
        <Tab.Screen
          name="BorrowersTab"
          component={BorrowersListScreen}
          options={{
            title: 'Borrowers',
            headerTitle: 'Registered Borrowers',
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>👥</Text>,
          }}
        />
        <Tab.Screen
          name="CreateLoanTab"
          component={CreateLoanScreen}
          options={{
            title: 'New Loan',
            headerTitle: 'Issue Loan Contract',
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>➕</Text>,
          }}
        />
        <Tab.Screen
          name="AdminPaymentTab"
          component={AdminPaymentScreen}
          options={{
            title: 'UPI & QR',
            headerTitle: 'Payment & Verification',
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>💳</Text>,
          }}
        />
        <Tab.Screen
          name="SignatureTab"
          component={AdminSignatureScreen}
          options={{
            title: 'Signature',
            headerTitle: 'Admin Digital Signature',
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>✍️</Text>,
          }}
        />
        <Tab.Screen
          name="CalendarTab"
          component={CalendarScreen}
          options={{
            title: 'Calendar',
            headerTitle: 'Collection Calendar',
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>📅</Text>,
          }}
        />
        <Tab.Screen
          name="FineTab"
          component={FineManagementScreen}
          options={{
            title: 'Fines',
            headerTitle: 'Fine Management',
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>🛡️</Text>,
          }}
        />
        <Tab.Screen
          name="AgreementsTab"
          component={AgreementsScreen}
          options={{
            title: 'Agreements',
            headerTitle: 'Signed Contracts',
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>📜</Text>,
          }}
        />
        <Tab.Screen
          name="ReportsTab"
          component={ReportsScreen}
          options={{
            title: 'Analytics',
            headerTitle: 'Financial Analytics',
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>📈</Text>,
          }}
        />
        <Tab.Screen
          name="ProfileTab"
          component={ProfileScreen}
          options={{
            title: 'Profile',
            headerTitle: 'Admin Profile',
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>👤</Text>,
          }}
        />
        <Tab.Screen
          name="LoginHistoryTab"
          component={LoginHistoryScreen}
          options={{
            title: 'Audit Log',
            headerTitle: 'Login History & Security Log',
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>🔒</Text>,
          }}
        />
        <Tab.Screen
          name="SettingsTab"
          component={SettingsScreen}
          options={{
            title: 'Settings',
            headerTitle: 'App Settings',
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>⚙️</Text>,
          }}
        />
      </Tab.Navigator>
    );
  }

  // 4. Borrower Portal Tabs
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#1e1b4b' },
        headerTintColor: '#ffffff',
        headerTitleStyle: { fontWeight: 'bold' },
        tabBarActiveTintColor: '#4338ca',
        tabBarInactiveTintColor: '#64748b',
        tabBarStyle: { paddingBottom: 8, paddingTop: 4, height: 60 },
      }}
    >
      <Tab.Screen
        name="UserDashboardTab"
        component={UserDashboardScreen}
        options={{
          title: 'Dashboard',
          headerTitle: 'Borrower Dashboard',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>🏠</Text>,
        }}
      />
      <Tab.Screen
        name="QRPaymentTab"
        component={QRPaymentScreen}
        options={{
          title: 'Pay UPI',
          headerTitle: 'UPI QR Payment',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>📱</Text>,
        }}
      />
      <Tab.Screen
        name="DigitalSeatTab"
        component={DigitalSeatScreen}
        options={{
          title: 'Seats',
          headerTitle: 'Digital Thandal Seats',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>🎫</Text>,
        }}
      />
      <Tab.Screen
        name="CalendarTab"
        component={CalendarScreen}
        options={{
          title: 'Calendar',
          headerTitle: 'Payment Schedule',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>📅</Text>,
        }}
      />
      <Tab.Screen
        name="NotificationsTab"
        component={UserNotificationsScreen}
        options={{
          title: 'Alerts',
          headerTitle: 'Notifications',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>🔔</Text>,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          title: 'Profile',
          headerTitle: 'Borrower Profile',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>👤</Text>,
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          title: 'Settings',
          headerTitle: 'App Settings',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>⚙️</Text>,
        }}
      />
    </Tab.Navigator>
  );
}
