import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Dimensions,
  TouchableWithoutFeedback,
} from 'react-native';
import { Surface, Avatar } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../redux/store';
import { setRole, logout } from '../redux/slices/authSlice';

interface AnimatedSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  navigation: any;
  activeNav?: string;
  onSelectNav?: (navKey: string) => void;
}

interface MenuItem {
  label: string;
  icon: string;
  key: string;
  screen: string;
  badge?: string;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SIDEBAR_WIDTH = Math.min(290, SCREEN_WIDTH * 0.85);

export default function AnimatedSidebar({
  isOpen,
  onClose,
  navigation,
  activeNav,
  onSelectNav,
}: AnimatedSidebarProps) {
  const dispatch = useDispatch();
  const { role, currentUser } = useSelector((state: RootState) => state.auth);
  const { notifications, payments } = useSelector((state: RootState) => state.thandal);

  const pendingPaymentsCount = payments.filter((p) => p.status === 'pending' || p.paymentStatus === 'pending').length;
  const unreadNotifsCount = notifications.filter((n) => !n.read).length;

  const animValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animValue, {
      toValue: isOpen ? 1 : 0,
      duration: 280,
      useNativeDriver: true,
    }).start();
  }, [isOpen]);

  const translateX = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [-SIDEBAR_WIDTH - 20, 0],
  });

  const backdropOpacity = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.6],
  });

  const handleNavClick = (screenName: string, sectionKey?: string) => {
    onClose();
    if (sectionKey && onSelectNav) {
      onSelectNav(sectionKey);
    }
    if (navigation && screenName) {
      navigation.navigate(screenName);
    }
  };

  const handleLogout = () => {
    onClose();
    dispatch(logout());
  };

  const handleRoleSwitch = () => {
    onClose();
    const newRole = role === 'admin' ? 'borrower' : 'admin';
    dispatch(setRole(newRole));
  };

  const adminMenuItems: MenuItem[] = [
    { label: 'Dashboard', icon: '📊', key: 'Dashboard', screen: 'AdminDashboardTab' },
    { label: 'Borrowers', icon: '👥', key: 'Borrowers', screen: 'BorrowersTab' },
    { label: 'Loan Management', icon: '📋', key: 'LoanManagement', screen: 'AdminDashboardTab' },
    { label: 'Create Loan', icon: '➕', key: 'CreateLoan', screen: 'CreateLoanTab' },
    { label: 'Payment Settings & QR', icon: '💳', key: 'PaymentSettings', screen: 'AdminPaymentTab' },
    { label: 'Payment Verification', icon: '✅', key: 'PaymentVerification', screen: 'AdminPaymentTab', badge: pendingPaymentsCount > 0 ? String(pendingPaymentsCount) : undefined },
    { label: 'Fine Management', icon: '🛡️', key: 'FineManagement', screen: 'FineTab' },
    { label: 'Reports & Analytics', icon: '📈', key: 'Reports', screen: 'ReportsTab' },
    { label: 'Admin Digital Signature', icon: '✍️', key: 'AdminSignature', screen: 'SignatureTab' },
    { label: 'Signed Agreements', icon: '📜', key: 'Agreements', screen: 'AgreementsTab' },
    { label: 'Calendar', icon: '📅', key: 'Calendar', screen: 'CalendarTab' },
    { label: 'Notifications', icon: '🔔', key: 'Notifications', screen: 'ReportsTab', badge: unreadNotifsCount > 0 ? String(unreadNotifsCount) : undefined },
    { label: 'Login History (Audit Log)', icon: '🔒', key: 'LoginHistory', screen: 'LoginHistoryTab' },
    { label: 'Profile', icon: '👤', key: 'Profile', screen: 'ProfileTab' },
    { label: 'Settings', icon: '⚙️', key: 'Settings', screen: 'SettingsTab' },
  ];

  const borrowerMenuItems: MenuItem[] = [
    { label: 'Dashboard', icon: '🏠', key: 'Dashboard', screen: 'UserDashboardTab' },
    { label: 'My Loan', icon: '📄', key: 'MyLoan', screen: 'UserDashboardTab' },
    { label: 'Payment Calendar', icon: '📅', key: 'Calendar', screen: 'CalendarTab' },
    { label: 'Pay EMI / UPI QR', icon: '💳', key: 'Payment', screen: 'QRPaymentTab' },
    { label: 'Digital Thandal Seat', icon: '🎫', key: 'DigitalSeat', screen: 'DigitalSeatTab' },
    { label: 'Payment History', icon: '📜', key: 'PaymentHistory', screen: 'DigitalSeatTab' },
    { label: 'Notifications', icon: '🔔', key: 'Notifications', screen: 'NotificationsTab' },
    { label: 'Profile', icon: '👤', key: 'Profile', screen: 'ProfileTab' },
    { label: 'Settings', icon: '⚙️', key: 'Settings', screen: 'SettingsTab' },
  ];

  const menuItems: MenuItem[] = role === 'admin' ? adminMenuItems : borrowerMenuItems;

  if (!isOpen) return null;

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 99999 }]}>
      {/* Semi-transparent dark overlay */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View
          style={[
            styles.backdrop,
            { opacity: backdropOpacity },
          ]}
        />
      </TouchableWithoutFeedback>

      {/* Sliding Drawer Container */}
      <Animated.View
        style={[
          styles.drawerContainer,
          { width: SIDEBAR_WIDTH, transform: [{ translateX }] },
        ]}
      >
        <Surface style={styles.drawerSurface} elevation={5}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <Text style={{ fontSize: 26 }}>🪙</Text>
              <View style={{ marginLeft: 10 }}>
                <Text style={styles.brandTitle}>THANDAL APP</Text>
                <Text style={styles.brandSub}>
                  {role === 'admin' ? '👑 Admin Portal' : '👤 Borrower Portal'}
                </Text>
              </View>
            </View>

            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Menu Items List */}
          <ScrollView style={styles.menuScroll} showsVerticalScrollIndicator={false}>
            {menuItems.map((item) => {
              const isActive = activeNav === item.key;
              return (
                <TouchableOpacity
                  key={item.label}
                  style={[styles.menuRow, isActive ? styles.activeMenuRow : {}]}
                  onPress={() => handleNavClick(item.screen, item.key)}
                >
                  <Text style={{ fontSize: 18 }}>{item.icon}</Text>
                  <Text style={[styles.menuText, isActive ? styles.activeMenuText : {}]}>
                    {item.label}
                  </Text>
                  {item.badge ? (
                    <View style={styles.badgeBox}>
                      <Text style={styles.badgeText}>{item.badge}</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })}

            <View style={styles.divider} />

            {/* Switch Role Option */}
            <TouchableOpacity style={styles.menuRow} onPress={handleRoleSwitch}>
              <Text style={{ fontSize: 18 }}>🔄</Text>
              <Text style={styles.menuText}>
                {role === 'admin' ? 'Switch to Borrower Portal' : 'Switch to Admin Portal'}
              </Text>
            </TouchableOpacity>

            {/* Logout Option */}
            <TouchableOpacity style={[styles.menuRow, { marginTop: 4 }]} onPress={handleLogout}>
              <Text style={{ fontSize: 18 }}>🚪</Text>
              <Text style={[styles.menuText, { color: '#ef4444', fontWeight: 'bold' }]}>Logout</Text>
            </TouchableOpacity>
          </ScrollView>

          {/* Profile Card at Bottom */}
          <TouchableOpacity
            style={styles.profileWidget}
            onPress={() => handleNavClick('ProfileTab', 'Profile')}
          >
            <Avatar.Text
              size={36}
              label={currentUser?.username?.substring(0, 2).toUpperCase() || (role === 'admin' ? 'TP' : 'BW')}
              style={{ backgroundColor: '#4338ca' }}
            />
            <View style={{ marginLeft: 10, flex: 1 }}>
              <Text style={styles.profileName} numberOfLines={1}>
                {currentUser?.username || (role === 'admin' ? 'thamizhprabha' : 'Borrower')}
              </Text>
              <Text style={styles.profileRole}>
                {role === 'admin' ? 'Administrator • Online 🟢' : 'Borrower • Active 🟢'}
              </Text>
            </View>
          </TouchableOpacity>
        </Surface>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000000',
  },
  drawerContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#0f0c29',
    zIndex: 100000,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 25,
  },
  drawerSurface: {
    flex: 1,
    backgroundColor: '#0f0c29',
    padding: 16,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#241b57',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  brandSub: {
    fontSize: 11,
    color: '#818cf8',
    fontWeight: 'bold',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1f164f',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#cbd5e1',
    fontSize: 14,
    fontWeight: 'bold',
  },
  menuScroll: {
    marginVertical: 12,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginVertical: 2,
  },
  activeMenuRow: {
    backgroundColor: '#4338ca',
  },
  menuText: {
    fontSize: 13,
    color: '#cbd5e1',
    marginLeft: 12,
    flex: 1,
    fontWeight: '500',
  },
  activeMenuText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  badgeBox: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    backgroundColor: '#241b57',
    marginVertical: 8,
  },
  profileWidget: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#1a1348',
    borderWidth: 1,
    borderColor: '#2e2663',
  },
  profileName: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  profileRole: {
    color: '#818cf8',
    fontSize: 10,
    marginTop: 2,
  },
});
