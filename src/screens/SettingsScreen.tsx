import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import {
  Text,
  Card,
  Switch,
  TextInput,
  Button,
  useTheme,
  Surface,
  Portal,
  Dialog,
  Paragraph,
  Divider,
  Chip,
} from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../redux/store';
import { updatePaymentSettings } from '../redux/slices/thandalSlice';
import { FirebaseService } from '../services/firebaseService';
import { useAppTheme } from '../context/ThemeContext';
import AnimatedSidebar from '../components/AnimatedSidebar';
import ImagePickerUploader from '../components/ImagePickerUploader';

export default function SettingsScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const { role, currentUser } = useSelector((state: RootState) => state.auth);
  const { paymentSettings, users } = useSelector((state: RootState) => state.thandal);
  const { isDarkMode, toggleTheme } = useAppTheme();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Admin Payment Settings State
  const [upiId, setUpiId] = useState(paymentSettings.adminUpiId || '8668109481@axl');
  const [upiName, setUpiName] = useState(paymentSettings.adminUpiName || 'Thamizhprabha');
  const [qrUrl, setQrUrl] = useState(
    paymentSettings.adminQrCodeUrl ||
      'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=8668109481@axl&pn=THANDAL%20APP&cu=INR'
  );
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);

  // User / Admin Change Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  // Admin Reset Borrower Password State
  const registeredBorrowers = users.filter(
    (u) => (u.role || 'borrower').toLowerCase() !== 'admin' && u.id !== 'user_1'
  );
  const [selectedBorrowerId, setSelectedBorrowerId] = useState<string>(registeredBorrowers[0]?.id || '');
  const [adminResetNewPass, setAdminResetNewPass] = useState('');
  const [showAdminResetPass, setShowAdminResetPass] = useState(false);
  const [isAdminResetting, setIsAdminResetting] = useState(false);
  const [adminResetError, setAdminResetError] = useState('');
  const [adminResetSuccess, setAdminResetSuccess] = useState('');

  const currentUserId = currentUser?.id || currentUser?.uid || (role === 'admin' ? 'admin_master' : '');

  // 1. Handle Self Change Password (for Borrower & Admin)
  const handleChangePassword = async () => {
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword.trim()) {
      setPasswordError('⚠️ Please enter your current password.');
      return;
    }

    if (!newPassword.trim() || newPassword.length < 4) {
      setPasswordError('⚠️ New password must be at least 4 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('⚠️ New password and confirmation do not match.');
      return;
    }

    if (!currentUserId) {
      setPasswordError('⚠️ User session ID not found. Please log in again.');
      return;
    }

    setIsChangingPass(true);
    try {
      const res = await FirebaseService.changeUserPassword(
        currentUserId,
        currentPassword.trim(),
        newPassword.trim()
      );

      if (res.success) {
        setPasswordSuccess(`✅ ${res.message}`);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPasswordError(`⚠️ ${res.message}`);
      }
    } catch (err: any) {
      setPasswordError('⚠️ An unexpected error occurred. Please try again.');
    } finally {
      setIsChangingPass(false);
    }
  };

  // 2. Handle Admin Resetting a Borrower's Password
  const handleAdminResetBorrowerPass = async () => {
    setAdminResetError('');
    setAdminResetSuccess('');

    if (!selectedBorrowerId) {
      setAdminResetError('⚠️ Please select a borrower first.');
      return;
    }

    if (!adminResetNewPass.trim() || adminResetNewPass.length < 4) {
      setAdminResetError('⚠️ Please enter a new password of at least 4 characters.');
      return;
    }

    const selectedBorrowerObj = registeredBorrowers.find((b) => b.id === selectedBorrowerId);
    const borrowerName = selectedBorrowerObj?.username || selectedBorrowerId;

    setIsAdminResetting(true);
    try {
      const res = await FirebaseService.adminResetBorrowerPassword(
        selectedBorrowerId,
        adminResetNewPass.trim()
      );

      if (res.success) {
        setAdminResetSuccess(`✅ Password for ${borrowerName} successfully reset to "${adminResetNewPass.trim()}"!`);
        setAdminResetNewPass('');
      } else {
        setAdminResetError(`⚠️ ${res.message}`);
      }
    } catch (err: any) {
      setAdminResetError('⚠️ Failed to reset borrower password.');
    } finally {
      setIsAdminResetting(false);
    }
  };

  const handleSavePaymentSettings = async () => {
    const activeQrUrl =
      qrUrl ||
      `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&cu=INR`;
    const updatedSettings = {
      adminUpiId: upiId.trim(),
      adminUpiName: upiName.trim(),
      adminQrCodeUrl: activeQrUrl,
      updatedAt: new Date().toISOString(),
    };

    dispatch(updatePaymentSettings(updatedSettings));
    await FirebaseService.savePaymentSettings(updatedSettings);
    setShowSuccessDialog(true);
  };

  return (
    <View style={styles.mainWrapper}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Settings"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Mobile Header Bar */}
        <View style={styles.topHeaderBar}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>⚙️ Settings</Text>
            <Text style={styles.headerSubtitle}>Password security, payment gateway & system preferences</Text>
          </View>
        </View>

        {/* ================= 1. CHANGE MY PASSWORD CARD (BORROWER & ADMIN) ================= */}
        <Card style={[styles.card, { borderColor: '#312e81', borderWidth: 1.5 }]}>
          <Card.Title
            title="🔐 Change Account Password (கடவுச்சொல் மாற்றம்)"
            subtitle={`Logged in as ${currentUser?.username || (role === 'admin' ? 'Admin' : 'Borrower')} (${role?.toUpperCase()})`}
            titleStyle={{ fontWeight: 'bold', color: '#312e81', fontSize: 14 }}
            subtitleStyle={{ fontSize: 11, color: '#64748b' }}
          />
          <Card.Content style={{ padding: 12 }}>
            <TextInput
              label="Current Password (தற்போதைய கடவுச்சொல்) *"
              value={currentPassword}
              onChangeText={(val) => {
                setCurrentPassword(val);
                setPasswordError('');
                setPasswordSuccess('');
              }}
              secureTextEntry={!showCurrentPass}
              mode="outlined"
              style={styles.input}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
              left={<TextInput.Icon icon="lock" />}
              right={
                <TextInput.Icon
                  icon={showCurrentPass ? 'eye-off' : 'eye'}
                  onPress={() => setShowCurrentPass(!showCurrentPass)}
                />
              }
            />

            <TextInput
              label="New Password (புதிய கடவுச்சொல்) *"
              value={newPassword}
              onChangeText={(val) => {
                setNewPassword(val);
                setPasswordError('');
                setPasswordSuccess('');
              }}
              secureTextEntry={!showNewPass}
              mode="outlined"
              style={styles.input}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
              left={<TextInput.Icon icon="lock-check" />}
              right={
                <TextInput.Icon
                  icon={showNewPass ? 'eye-off' : 'eye'}
                  onPress={() => setShowNewPass(!showNewPass)}
                />
              }
            />

            <TextInput
              label="Confirm New Password (உறுதிப்படுத்தல்) *"
              value={confirmPassword}
              onChangeText={(val) => {
                setConfirmPassword(val);
                setPasswordError('');
                setPasswordSuccess('');
              }}
              secureTextEntry={!showConfirmPass}
              mode="outlined"
              style={styles.input}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
              left={<TextInput.Icon icon="shield-check" />}
              right={
                <TextInput.Icon
                  icon={showConfirmPass ? 'eye-off' : 'eye'}
                  onPress={() => setShowConfirmPass(!showConfirmPass)}
                />
              }
            />

            {passwordError ? (
              <Surface style={styles.errorBox} elevation={1}>
                <Text style={{ color: '#dc2626', fontSize: 12, fontWeight: 'bold', textAlign: 'center' }}>
                  {passwordError}
                </Text>
              </Surface>
            ) : null}

            {passwordSuccess ? (
              <Surface style={styles.successBox} elevation={1}>
                <Text style={{ color: '#15803d', fontSize: 12, fontWeight: 'bold', textAlign: 'center' }}>
                  {passwordSuccess}
                </Text>
              </Surface>
            ) : null}

            <Button
              mode="contained"
              buttonColor="#312e81"
              icon="key-change"
              loading={isChangingPass}
              disabled={isChangingPass}
              style={{ marginTop: 6, borderRadius: 10, width: '100%' }}
              contentStyle={{ height: 42 }}
              onPress={handleChangePassword}
            >
              {isChangingPass ? 'Updating Password...' : 'Update My Password'}
            </Button>
          </Card.Content>
        </Card>

        {/* ================= 2. ADMIN BORROWER PASSWORD RESET CONSOLE ================= */}
        {role === 'admin' && (
          <Card style={[styles.card, { marginTop: 12, borderColor: '#d97706', borderWidth: 1.5 }]}>
            <Card.Title
              title="👑 Admin: Reset Borrower Password"
              subtitle="Directly assign a new password for any registered borrower"
              titleStyle={{ fontWeight: 'bold', color: '#b45309', fontSize: 14 }}
              subtitleStyle={{ fontSize: 11, color: '#64748b' }}
            />
            <Card.Content style={{ padding: 12 }}>
              <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#334155', marginBottom: 6 }}>
                Select Borrower to Reset:
              </Text>

              {registeredBorrowers.length === 0 ? (
                <Text style={{ color: '#64748b', fontSize: 11, marginBottom: 8 }}>
                  No active borrowers registered yet.
                </Text>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                  {registeredBorrowers.map((b) => {
                    const isSelected = selectedBorrowerId === b.id;
                    return (
                      <Button
                        key={b.id}
                        mode={isSelected ? 'contained' : 'outlined'}
                        style={{ marginRight: 6, borderRadius: 16 }}
                        contentStyle={{ height: 34 }}
                        buttonColor={isSelected ? '#b45309' : undefined}
                        textColor={isSelected ? '#ffffff' : '#b45309'}
                        onPress={() => {
                          setSelectedBorrowerId(b.id);
                          setAdminResetError('');
                          setAdminResetSuccess('');
                        }}
                      >
                        {b.username}
                      </Button>
                    );
                  })}
                </ScrollView>
              )}

              <TextInput
                label="New Password for Borrower *"
                value={adminResetNewPass}
                onChangeText={(val) => {
                  setAdminResetNewPass(val);
                  setAdminResetError('');
                  setAdminResetSuccess('');
                }}
                secureTextEntry={!showAdminResetPass}
                mode="outlined"
                style={styles.input}
                outlineColor="#cbd5e1"
                activeOutlineColor="#b45309"
                left={<TextInput.Icon icon="lock-reset" />}
                right={
                  <TextInput.Icon
                    icon={showAdminResetPass ? 'eye-off' : 'eye'}
                    onPress={() => setShowAdminResetPass(!showAdminResetPass)}
                  />
                }
              />

              {adminResetError ? (
                <Surface style={styles.errorBox} elevation={1}>
                  <Text style={{ color: '#dc2626', fontSize: 12, fontWeight: 'bold', textAlign: 'center' }}>
                    {adminResetError}
                  </Text>
                </Surface>
              ) : null}

              {adminResetSuccess ? (
                <Surface style={styles.successBox} elevation={1}>
                  <Text style={{ color: '#15803d', fontSize: 12, fontWeight: 'bold', textAlign: 'center' }}>
                    {adminResetSuccess}
                  </Text>
                </Surface>
              ) : null}

              <Button
                mode="contained"
                buttonColor="#b45309"
                icon="account-key"
                loading={isAdminResetting}
                disabled={isAdminResetting || !selectedBorrowerId}
                style={{ marginTop: 6, borderRadius: 10, width: '100%' }}
                contentStyle={{ height: 42 }}
                onPress={handleAdminResetBorrowerPass}
              >
                {isAdminResetting ? 'Resetting Password...' : 'Reset Borrower Password'}
              </Button>
            </Card.Content>
          </Card>
        )}

        {/* ================= 3. DEDICATED ADMIN UPI & QR CODE SETTINGS BOX ================= */}
        {role === 'admin' && (
          <Card style={[styles.card, { marginTop: 12, borderColor: '#4338ca', borderWidth: 1.5 }]}>
            <Card.Title
              title="💳 Payment Gateway & QR Code"
              titleStyle={{ fontWeight: 'bold', color: '#312e81', fontSize: 14 }}
            />
            <Card.Content style={{ padding: 12 }}>
              <TextInput
                label="Admin UPI ID *"
                value={upiId}
                onChangeText={(val) => {
                  setUpiId(val);
                }}
                mode="outlined"
                placeholder="8668109481@axl"
                left={<TextInput.Icon icon="qrcode-scan" />}
                style={{ marginBottom: 8, backgroundColor: '#ffffff' }}
                outlineColor="#cbd5e1"
                activeOutlineColor="#312e81"
              />

              <TextInput
                label="Merchant / Account Holder Name *"
                value={upiName}
                onChangeText={setUpiName}
                mode="outlined"
                placeholder="Thamizhprabha"
                left={<TextInput.Icon icon="account" />}
                style={{ marginBottom: 8, backgroundColor: '#ffffff' }}
                outlineColor="#cbd5e1"
                activeOutlineColor="#312e81"
              />

              <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#334155', marginTop: 4 }}>
                Admin Merchant QR Code Image (Gallery Upload)
              </Text>
              <ImagePickerUploader
                label="Select QR Code Image from Gallery"
                storagePath="paymentSettings/qrCode.jpg"
                currentImageUrl={qrUrl}
                onUploadSuccess={(url) => {
                  setQrUrl(url);
                  dispatch(updatePaymentSettings({ adminQrCodeUrl: url }));
                  FirebaseService.savePaymentSettings({ adminQrCodeUrl: url });
                }}
                onRemove={() => {
                  const fallbackUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&cu=INR`;
                  setQrUrl(fallbackUrl);
                  dispatch(updatePaymentSettings({ adminQrCodeUrl: fallbackUrl }));
                }}
                buttonColor="#312e81"
              />

              <Button
                mode="contained"
                buttonColor="#312e81"
                icon="content-save"
                style={{ marginTop: 8, borderRadius: 10, width: '100%' }}
                contentStyle={{ height: 42 }}
                onPress={handleSavePaymentSettings}
              >
                Save Payment Settings to Firebase
              </Button>
            </Card.Content>
          </Card>
        )}

        {/* ================= 4. THEME SETTINGS ================= */}
        <Card style={[styles.card, { marginTop: 12 }]}>
          <Card.Content style={{ padding: 12 }}>
            <View style={styles.settingRow}>
              <View>
                <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#0f172a' }}>Dark Theme Interface</Text>
                <Text style={{ color: '#64748b', fontSize: 11 }}>Toggle dark mode styling</Text>
              </View>
              <Switch value={isDarkMode} onValueChange={toggleTheme} />
            </View>
          </Card.Content>
        </Card>

        {/* ================= 5. APP INFO CARD ================= */}
        <Card style={[styles.card, { marginTop: 12 }]}>
          <Card.Title title="ℹ️ Application Info" titleStyle={{ fontWeight: 'bold', color: '#0f172a', fontSize: 14 }} />
          <Card.Content style={{ padding: 12 }}>
            <Text style={{ color: '#475569', fontSize: 12 }}>App: THANDAL FinTech System</Text>
            <Text style={{ color: '#475569', fontSize: 12, marginTop: 3 }}>Platform: React Native / TypeScript (Expo 57)</Text>
            <Text style={{ color: '#475569', fontSize: 12, marginTop: 3 }}>Backend: Firebase Realtime Database & Storage</Text>
            <Text style={{ color: '#475569', fontSize: 12, marginTop: 3 }}>Security: Encrypted Pin & Multi-Scheme Calculator</Text>
          </Card.Content>
        </Card>
      </ScrollView>

      {/* Success Dialog */}
      <Portal>
        <Dialog visible={showSuccessDialog} onDismiss={() => setShowSuccessDialog(false)}>
          <Dialog.Title style={{ color: '#16a34a', fontWeight: 'bold', fontSize: 16 }}>
            ✅ Saved to Firebase!
          </Dialog.Title>
          <Dialog.Content>
            <Paragraph style={{ fontSize: 13, color: '#1e293b' }}>
              Your Admin Payment Gateway settings have been updated securely in Firebase Realtime Database.
            </Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button buttonColor="#312e81" textColor="#ffffff" onPress={() => setShowSuccessDialog(false)}>
              OK, Got It!
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  mainWrapper: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  contentContainer: {
    padding: 12,
    maxWidth: 520,
    alignSelf: 'center',
    width: '100%',
    paddingBottom: 28,
  },
  topHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  hamburgerBtn: {
    padding: 6,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#64748b',
  },
  card: {
    borderRadius: 14,
    backgroundColor: '#ffffff',
    width: '100%',
  },
  input: {
    marginBottom: 8,
    backgroundColor: '#ffffff',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5',
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  successBox: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
});
