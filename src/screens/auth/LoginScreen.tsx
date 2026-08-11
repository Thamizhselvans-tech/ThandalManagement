import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, TextInput, Button, Surface, useTheme } from 'react-native-paper';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../../redux/slices/authSlice';
import { syncUser } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { User } from '../../types';
import ImagePickerUploader from '../../components/ImagePickerUploader';

export default function LoginScreen() {
  const theme = useTheme();
  const dispatch = useDispatch();

  const [portalMode, setPortalMode] = useState<'borrower' | 'admin'>('borrower');
  const [authAction, setAuthAction] = useState<'login' | 'register'>('login');

  // Form Fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profilePhoto, setProfilePhoto] = useState('');

  // UI States
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const switchAuthAction = (action: 'login' | 'register') => {
    setAuthAction(action);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleAdminAuth = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (!username.trim()) {
      setErrorMessage('Please enter Admin Username!');
      return;
    }
    if (!password.trim()) {
      setErrorMessage('Please enter Admin Password!');
      return;
    }

    setIsLoading(true);

    try {
      const res = await FirebaseService.loginUser(username.trim(), password, 'admin');
      if (res.success && res.user) {
        dispatch(syncUser(res.user));
        dispatch(loginSuccess(res.user));
      } else {
        setErrorMessage(res.message);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBorrowerAuth = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    const cleanUsername = username.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();

    if (authAction === 'register') {
      if (!cleanUsername) {
        setErrorMessage('Please enter Borrower Full Name / Username!');
        return;
      }
      if (!cleanEmail || !cleanEmail.includes('@')) {
        setErrorMessage('Please enter a valid Gmail / Email Address!');
        return;
      }
      if (!cleanPhone) {
        setErrorMessage('Please enter a 10-digit Phone Number!');
        return;
      }
      const digitsOnly = cleanPhone.replace(/\D/g, '');
      if (digitsOnly.length < 10) {
        setErrorMessage('Please enter a valid 10-digit mobile number (e.g. 9876543210)!');
        return;
      }
      if (!password.trim()) {
        setErrorMessage('Please enter a password!');
        return;
      }
      if (password.length < 4) {
        setErrorMessage('Password must be at least 4 characters long!');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Password and Confirm Password do not match!');
        return;
      }

      setIsLoading(true);

      try {
        const newUser: User = {
          id: `borrower_${Date.now()}`,
          uid: `borrower_${Date.now()}`,
          username: cleanUsername,
          email: cleanEmail,
          phone: cleanPhone,
          role: 'borrower',
          profilePhoto: profilePhoto.trim(),
          status: 'active',
          accountStatus: 'active',
          hasAcceptedTerms: false,
          agreementStatus: 'pending',
          agreementVersion: 'v1.0',
          termsVersion: 'v1.0',
          language: 'English',
          createdAt: new Date().toISOString().split('T')[0],
        };

        const res = await FirebaseService.registerUser(newUser, password);
        if (res.success && res.user) {
          setSuccessMessage('Borrower registered successfully! Proceeding to Terms & Conditions Agreement...');
          dispatch(syncUser(res.user));
          setTimeout(() => {
            dispatch(loginSuccess(res.user!));
          }, 300);
        } else {
          setErrorMessage(res.message);
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Registration failed. Please try again.');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Borrower Login
      const identifier = cleanUsername || cleanPhone || cleanEmail;
      if (!identifier) {
        setErrorMessage('Please enter your Username, Gmail, or Phone Number!');
        return;
      }
      if (!password.trim()) {
        setErrorMessage('Please enter your password!');
        return;
      }

      setIsLoading(true);

      try {
        const res = await FirebaseService.loginUser(identifier, password, 'borrower');
        if (res.success && res.user) {
          dispatch(syncUser(res.user));
          dispatch(loginSuccess(res.user));
        } else {
          setErrorMessage(res.message);
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Login failed. Please check your credentials.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Surface style={styles.cardContainer} elevation={5}>
        {/* Top Header */}
        <View style={styles.headerBox}>
          <View style={styles.logoBadge}>
            <Text style={{ fontSize: 32 }}>🪙</Text>
          </View>
          <Text style={styles.appTitle}>THANDAL APP</Text>
          <Text style={styles.appSubtitle}>Real-Time Microfinance & Digital Interest Management System</Text>
        </View>

        {/* Role Selection Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabButton, portalMode === 'borrower' ? styles.activeTabUser : {}]}
            onPress={() => {
              setPortalMode('borrower');
              setAuthAction('login');
              setErrorMessage('');
              setSuccessMessage('');
            }}
          >
            <Text style={[styles.tabText, portalMode === 'borrower' ? styles.activeTabText : {}]}>
              👤 Borrower Portal
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, portalMode === 'admin' ? styles.activeTabAdmin : {}]}
            onPress={() => {
              setPortalMode('admin');
              setAuthAction('login');
              setErrorMessage('');
              setSuccessMessage('');
            }}
          >
            <Text style={[styles.tabText, portalMode === 'admin' ? styles.activeTabText : {}]}>
              👑 Admin Portal
            </Text>
          </TouchableOpacity>
        </View>

        {/* ================= ADMIN PORTAL ================= */}
        {portalMode === 'admin' && (
          <View style={styles.formContent}>
            <Surface style={styles.adminBadgeNotice} elevation={1}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: '#312e81', fontWeight: 'bold', fontSize: 13 }}>
                  👑 Master Admin Credentials
                </Text>
                <TouchableOpacity
                  style={styles.fastLoginBtn}
                  onPress={() => {
                    setUsername('thamizhprabha');
                    setPassword('admin123');
                    const defaultAdmin: User = {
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
                    dispatch(syncUser(defaultAdmin));
                    dispatch(loginSuccess(defaultAdmin));
                  }}
                >
                  <Text style={styles.fastLoginBtnText}>⚡ 1-Tap Fast Login</Text>
                </TouchableOpacity>
              </View>
              <Text style={{ color: '#64748b', fontSize: 11, marginTop: 4 }}>
                Username: <Text style={{ fontWeight: 'bold', color: '#1e1b4b' }}>thamizhprabha</Text> | Password: <Text style={{ fontWeight: 'bold', color: '#1e1b4b' }}>admin123</Text>
              </Text>
            </Surface>

            <Text style={styles.inputFieldLabel}>Admin Username / Email *</Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              mode="outlined"
              placeholder="e.g. thamizhprabha"
              left={<TextInput.Icon icon="shield-account" />}
              style={styles.cleanInput}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
            />

            <Text style={styles.inputFieldLabel}>Admin Password *</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              mode="outlined"
              placeholder="Enter admin password"
              left={<TextInput.Icon icon="lock" />}
              right={
                <TextInput.Icon
                  icon={showPassword ? 'eye-off' : 'eye'}
                  onPress={() => setShowPassword(!showPassword)}
                />
              }
              style={styles.cleanInput}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
            />

            {errorMessage ? (
              <Surface style={styles.errorBox} elevation={1}>
                <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
              </Surface>
            ) : null}

            {successMessage ? (
              <Surface style={styles.successBox} elevation={1}>
                <Text style={styles.successText}>✓ {successMessage}</Text>
              </Surface>
            ) : null}

            <Button
              mode="contained"
              buttonColor="#312e81"
              icon="shield-key"
              style={styles.actionButton}
              contentStyle={{ paddingVertical: 6 }}
              onPress={handleAdminAuth}
              loading={isLoading}
              disabled={isLoading}
            >
              Login to Admin Dashboard
            </Button>
          </View>
        )}

        {/* ================= BORROWER PORTAL ================= */}
        {portalMode === 'borrower' && (
          <View style={styles.formContent}>
            {/* Toggle between Borrower Login and Register */}
            <View style={styles.subActionRow}>
              <TouchableOpacity
                style={[styles.subTab, authAction === 'login' ? styles.activeSubTabUser : {}]}
                onPress={() => switchAuthAction('login')}
              >
                <Text style={[styles.subTabText, authAction === 'login' ? styles.activeSubTabTextUser : {}]}>
                  Borrower Login
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.subTab, authAction === 'register' ? styles.activeSubTabUser : {}]}
                onPress={() => switchAuthAction('register')}
              >
                <Text style={[styles.subTabText, authAction === 'register' ? styles.activeSubTabTextUser : {}]}>
                  New Borrower Register
                </Text>
              </TouchableOpacity>
            </View>

            {/* Borrower Fields */}
            <Text style={styles.inputFieldLabel}>
              {authAction === 'register' ? 'Username / Full Name *' : 'Username / Gmail / Phone *'}
            </Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              mode="outlined"
              placeholder={authAction === 'register' ? 'e.g. Murugan K' : 'Enter username, gmail, or phone'}
              left={<TextInput.Icon icon="account" />}
              style={styles.cleanInput}
              outlineColor="#cbd5e1"
              activeOutlineColor="#4338ca"
            />

            {authAction === 'register' && (
              <>
                <Text style={styles.inputFieldLabel}>Gmail / Email Address *</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  mode="outlined"
                  placeholder="e.g. murugan@gmail.com"
                  left={<TextInput.Icon icon="gmail" />}
                  style={styles.cleanInput}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#4338ca"
                />

                <Text style={styles.inputFieldLabel}>10-Digit Phone Number *</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  maxLength={10}
                  mode="outlined"
                  placeholder="e.g. 9876543210"
                  left={<TextInput.Icon icon="phone" />}
                  style={styles.cleanInput}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#4338ca"
                />

                {/* Real Device Photo Picker for Registration Profile Photo */}
                <Text style={styles.inputFieldLabel}>Profile Photo (Optional)</Text>
                <ImagePickerUploader
                  label="Select Profile Photo from Gallery"
                  storagePath={`profilePhotos/reg_${Date.now()}/profile.jpg`}
                  currentImageUrl={profilePhoto}
                  onUploadSuccess={(url) => setProfilePhoto(url)}
                  onRemove={() => setProfilePhoto('')}
                  buttonColor="#4338ca"
                />
              </>
            )}

            <Text style={styles.inputFieldLabel}>Password *</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              mode="outlined"
              placeholder="Enter your password"
              left={<TextInput.Icon icon="lock" />}
              right={
                <TextInput.Icon
                  icon={showPassword ? 'eye-off' : 'eye'}
                  onPress={() => setShowPassword(!showPassword)}
                />
              }
              style={styles.cleanInput}
              outlineColor="#cbd5e1"
              activeOutlineColor="#4338ca"
            />

            {authAction === 'register' && (
              <>
                <Text style={styles.inputFieldLabel}>Confirm Password *</Text>
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  mode="outlined"
                  placeholder="Re-enter password"
                  left={<TextInput.Icon icon="lock-check" />}
                  right={
                    <TextInput.Icon
                      icon={showConfirmPassword ? 'eye-off' : 'eye'}
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    />
                  }
                  style={styles.cleanInput}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#4338ca"
                />
              </>
            )}

            {errorMessage ? (
              <Surface style={styles.errorBox} elevation={1}>
                <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
                {errorMessage.includes('not found') && (
                  <TouchableOpacity
                    style={styles.quickActionButton}
                    onPress={() => switchAuthAction('register')}
                  >
                    <Text style={styles.quickActionText}>👉 Click here to Register as a New Borrower</Text>
                  </TouchableOpacity>
                )}
              </Surface>
            ) : null}

            {successMessage ? (
              <Surface style={styles.successBox} elevation={1}>
                <Text style={styles.successText}>✓ {successMessage}</Text>
              </Surface>
            ) : null}

            <Button
              mode="contained"
              buttonColor="#4338ca"
              icon={authAction === 'register' ? 'account-plus' : 'login'}
              style={styles.actionButton}
              contentStyle={{ paddingVertical: 6 }}
              onPress={handleBorrowerAuth}
              loading={isLoading}
              disabled={isLoading}
            >
              {authAction === 'register' ? 'Register & Verify Agreement' : 'Login to Borrower Dashboard'}
            </Button>

            {authAction === 'register' && (
              <Surface style={styles.noticeFlowBox} elevation={1}>
                <Text style={{ fontSize: 11, color: '#4338ca', fontWeight: 'bold' }}>
                  📜 New Borrower Onboarding:
                </Text>
                <Text style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                  First-time registration requires reviewing the 21-clause Loan Agreement (English/Tamil) and completing Digital Signature verification before dashboard access.
                </Text>
              </Surface>
            )}
          </View>
        )}
      </Surface>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0f0c29',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  cardContainer: {
    width: '100%',
    maxWidth: 480,
    borderRadius: 24,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  headerBox: {
    backgroundColor: '#312e81',
    padding: 24,
    alignItems: 'center',
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  appTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    letterSpacing: 1,
  },
  appSubtitle: {
    fontSize: 12,
    color: '#c7d2fe',
    marginTop: 4,
    textAlign: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    padding: 4,
    margin: 16,
    borderRadius: 14,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  activeTabUser: {
    backgroundColor: '#4338ca',
  },
  activeTabAdmin: {
    backgroundColor: '#312e81',
  },
  tabText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#64748b',
  },
  activeTabText: {
    color: '#ffffff',
  },
  formContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  adminBadgeNotice: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#e0e7ff',
    marginBottom: 16,
  },
  subActionRow: {
    flexDirection: 'row',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  subTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  activeSubTabUser: {
    borderBottomWidth: 3,
    borderBottomColor: '#4338ca',
  },
  subTabText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  activeSubTabTextUser: {
    color: '#4338ca',
    fontWeight: 'bold',
  },
  inputFieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 4,
    marginTop: 6,
  },
  cleanInput: {
    marginBottom: 10,
    backgroundColor: '#ffffff',
    fontSize: 14,
  },
  fastLoginBtn: {
    backgroundColor: '#312e81',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  fastLoginBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  errorBox: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    marginBottom: 12,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 12,
    fontWeight: '600',
  },
  quickActionButton: {
    marginTop: 6,
  },
  quickActionText: {
    color: '#4338ca',
    fontSize: 12,
    fontWeight: 'bold',
  },
  successBox: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
    borderWidth: 1,
    marginBottom: 12,
  },
  successText: {
    color: '#16a34a',
    fontSize: 12,
    fontWeight: 'bold',
  },
  actionButton: {
    borderRadius: 10,
    marginTop: 8,
  },
  noticeFlowBox: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    marginTop: 14,
  },
});
