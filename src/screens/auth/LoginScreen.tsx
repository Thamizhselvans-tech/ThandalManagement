import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Text, TextInput, Button, Surface, useTheme, Divider } from 'react-native-paper';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../../redux/slices/authSlice';
import { syncUser } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { User } from '../../types';
import ImagePickerUploader from '../../components/ImagePickerUploader';

export default function LoginScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();

  // 3 Distinct Portals: 'borrower' | 'admin' | 'history'
  const [portalMode, setPortalMode] = useState<'borrower' | 'admin' | 'history'>('borrower');
  const [authAction, setAuthAction] = useState<'login' | 'register'>('login');

  // Form Fields
  const [username, setUsername] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profilePhoto, setProfilePhoto] = useState('');

  // OTP State
  const [isOtpRequired, setIsOtpRequired] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpSentMessage, setOtpSentMessage] = useState('');

  // UI States
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const switchPortal = (mode: 'borrower' | 'admin' | 'history') => {
    setPortalMode(mode);
    setAuthAction('login');
    setErrorMessage('');
    setSuccessMessage('');
    setIsOtpRequired(false);
    setOtpCode('');
  };

  const switchAuthAction = (action: 'login' | 'register') => {
    setAuthAction(action);
    setErrorMessage('');
    setSuccessMessage('');
    setIsOtpRequired(false);
    setOtpCode('');
  };

  // 1. ADMIN AUTHENTICATION (LOGIN & REGISTRATION)
  const handleAdminAuth = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    const cleanUsername = username.trim();

    if (authAction === 'register') {
      if (!cleanUsername) {
        setErrorMessage('Please enter Admin Full Name / Username!');
        return;
      }
      if (!email.trim() || !email.includes('@')) {
        setErrorMessage('Please enter a valid Admin Email Address!');
        return;
      }
      if (!password.trim() || password.length < 4) {
        setErrorMessage('Password must be at least 4 characters long!');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Password and Confirm Password do not match!');
        return;
      }

      setIsLoading(true);
      try {
        const newAdmin: User = {
          id: `admin_${Date.now()}`,
          uid: `admin_${Date.now()}`,
          username: cleanUsername,
          email: email.trim(),
          phone: phone.trim() || '+91 86681 09481',
          businessName: businessName.trim() || `${cleanUsername} Microfinance`,
          role: 'admin',
          profilePhoto: profilePhoto.trim(),
          status: 'active',
          accountStatus: 'active',
          hasAcceptedTerms: true,
          agreementStatus: 'accepted',
          termsVersion: 'v1.0',
          createdAt: new Date().toISOString().split('T')[0],
        };

        const res = await FirebaseService.registerAdminUser(newAdmin, password);
        if (res.success && res.user) {
          setSuccessMessage('Admin registered successfully! Logging in...');
          dispatch(syncUser(res.user));
          setTimeout(() => {
            dispatch(loginSuccess(res.user!));
          }, 300);
        } else {
          setErrorMessage(res.message || 'Registration failed.');
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Admin registration failed.');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Admin Login
      if (!cleanUsername) {
        setErrorMessage('Please enter Admin Username or Email!');
        return;
      }
      if (!password.trim()) {
        setErrorMessage('Please enter Admin Password!');
        return;
      }

      setIsLoading(true);
      try {
        const res = await FirebaseService.loginUser(cleanUsername, password, 'admin');
        if (res.success && res.user) {
          dispatch(syncUser(res.user));
          dispatch(loginSuccess(res.user));
        } else {
          setErrorMessage(res.message || 'Login failed.');
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Authentication failed. Please check your credentials.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  // 2. BORROWER AUTHENTICATION (LOGIN & REGISTRATION)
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
        setErrorMessage('Please enter a valid 10-digit mobile number!');
        return;
      }
      if (!password.trim() || password.length < 4) {
        setErrorMessage('Password must be at least 4 characters long!');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Password and Confirm Password do not match!');
        return;
      }

      // Check OTP verification if required
      if (isOtpRequired) {
        if (!otpCode.trim()) {
          setErrorMessage('Please enter the 6-digit verification OTP sent to your phone/email!');
          return;
        }
        const verifyRes = FirebaseService.verifyOtp(cleanPhone || cleanEmail, otpCode.trim());
        if (!verifyRes.success) {
          setErrorMessage(verifyRes.message);
          return;
        }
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
          setSuccessMessage('Borrower registered successfully! Proceeding to Terms Agreement...');
          dispatch(syncUser(res.user));
          setTimeout(() => {
            dispatch(loginSuccess(res.user!));
          }, 300);
        } else {
          setErrorMessage(res.message || 'Registration failed.');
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
          setErrorMessage(res.message || 'Login failed.');
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Login failed. Please check your credentials.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleRequestOtp = () => {
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();
    const recipient = cleanPhone || cleanEmail;
    if (!recipient) {
      setErrorMessage('Please enter your phone number or email to receive OTP.');
      return;
    }
    const res = FirebaseService.generateOtp(recipient, 'login');
    setIsOtpRequired(true);
    setOtpSentMessage(res.message);
  };

  // 3. HISTORY OWNER AUTHENTICATION (PART 31)
  const handleHistoryOwnerAuth = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (!username.trim()) {
      setErrorMessage('Please enter History Owner Username (Initial: Thamizhprabha_0911)!');
      return;
    }
    if (!password.trim()) {
      setErrorMessage('Please enter History Owner Password (Initial: tp@456)!');
      return;
    }

    setIsLoading(true);
    try {
      const res = await FirebaseService.loginHistoryOwner(username.trim(), password.trim());
      if (res.success && res.user) {
        dispatch(syncUser(res.user));
        dispatch(loginSuccess(res.user));
      } else {
        setErrorMessage(res.message || 'History Owner login failed.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'History Owner authentication failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Surface style={styles.cardContainer} elevation={4}>
        {/* Top Header */}
        <View style={styles.headerBox}>
          <View style={styles.logoBadge}>
            <Text style={{ fontSize: 32 }}>🪙</Text>
          </View>
          <Text style={styles.appTitle}>THANDAL APP</Text>
          <Text style={styles.appSubtitle}>Mobile-First Microfinance & Real-Time Loan Management</Text>
        </View>

        {/* 3 Portals Navigation Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabButton, portalMode === 'borrower' ? styles.activeTabUser : {}]}
            onPress={() => switchPortal('borrower')}
          >
            <Text style={[styles.tabText, portalMode === 'borrower' ? styles.activeTabText : {}]}>
              👤 Borrower
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, portalMode === 'admin' ? styles.activeTabAdmin : {}]}
            onPress={() => switchPortal('admin')}
          >
            <Text style={[styles.tabText, portalMode === 'admin' ? styles.activeTabText : {}]}>
              👑 Admin
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, portalMode === 'history' ? styles.activeTabHistory : {}]}
            onPress={() => switchPortal('history')}
          >
            <Text style={[styles.tabText, portalMode === 'history' ? styles.activeTabText : {}]}>
              🔒 History
            </Text>
          </TouchableOpacity>
        </View>

        {/* ================= 1. BORROWER PORTAL ================= */}
        {portalMode === 'borrower' && (
          <View style={styles.formContent}>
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

            <Text style={styles.inputFieldLabel}>
              {authAction === 'register' ? 'Username / Full Name *' : 'Username / Gmail / Phone *'}
            </Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              mode="outlined"
              placeholder={authAction === 'register' ? 'e.g. Santhosh Kumar' : 'Enter username, gmail, or phone'}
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
                  mode="outlined"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="e.g. santhosh@gmail.com"
                  left={<TextInput.Icon icon="email" />}
                  style={styles.cleanInput}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#4338ca"
                />

                <Text style={styles.inputFieldLabel}>Phone Number (10 Digits) *</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  mode="outlined"
                  keyboardType="phone-pad"
                  placeholder="e.g. 9876543210"
                  left={<TextInput.Icon icon="phone" />}
                  style={styles.cleanInput}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#4338ca"
                />

                <Text style={styles.inputFieldLabel}>Borrower Photo (Optional)</Text>
                <ImagePickerUploader
                  label="Select Profile Photo from Gallery"
                  storagePath={`profilePhotos/borrower_${Date.now()}.jpg`}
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
              mode="outlined"
              secureTextEntry={!showPassword}
              placeholder="Enter password"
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
                  mode="outlined"
                  secureTextEntry={!showConfirmPassword}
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

                {isOtpRequired && (
                  <View style={{ marginTop: 8 }}>
                    <Text style={styles.inputFieldLabel}>Enter 6-Digit OTP Code *</Text>
                    <TextInput
                      value={otpCode}
                      onChangeText={setOtpCode}
                      mode="outlined"
                      keyboardType="numeric"
                      maxLength={6}
                      placeholder="Enter 6-digit code"
                      left={<TextInput.Icon icon="cellphone-message" />}
                      style={styles.cleanInput}
                      outlineColor="#cbd5e1"
                      activeOutlineColor="#4338ca"
                    />
                    {otpSentMessage ? (
                      <Text style={{ fontSize: 11, color: '#16a34a', marginTop: 2 }}>✓ {otpSentMessage}</Text>
                    ) : null}
                  </View>
                )}

                {!isOtpRequired && (
                  <TouchableOpacity onPress={handleRequestOtp} style={{ marginVertical: 6 }}>
                    <Text style={{ fontSize: 12, color: '#4338ca', fontWeight: 'bold' }}>
                      📱 Optional: Request OTP Verification Code
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}

            {errorMessage ? (
              <Surface style={styles.errorBanner} elevation={1}>
                <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
              </Surface>
            ) : null}

            {successMessage ? (
              <Surface style={styles.successBanner} elevation={1}>
                <Text style={styles.successText}>✓ {successMessage}</Text>
              </Surface>
            ) : null}

            <Button
              mode="contained"
              buttonColor="#4338ca"
              loading={isLoading}
              disabled={isLoading}
              style={styles.submitBtn}
              contentStyle={{ height: 46 }}
              onPress={handleBorrowerAuth}
            >
              {authAction === 'register' ? 'Register Borrower & Agree' : 'Login as Borrower'}
            </Button>
          </View>
        )}

        {/* ================= 2. ADMIN PORTAL ================= */}
        {portalMode === 'admin' && (
          <View style={styles.formContent}>
            <View style={styles.subActionRow}>
              <TouchableOpacity
                style={[styles.subTab, authAction === 'login' ? styles.activeSubTabAdmin : {}]}
                onPress={() => switchAuthAction('login')}
              >
                <Text style={[styles.subTabText, authAction === 'login' ? styles.activeSubTabTextAdmin : {}]}>
                  Admin Login
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.subTab, authAction === 'register' ? styles.activeSubTabAdmin : {}]}
                onPress={() => switchAuthAction('register')}
              >
                <Text style={[styles.subTabText, authAction === 'register' ? styles.activeSubTabTextAdmin : {}]}>
                  New Admin Register
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.inputFieldLabel}>
              {authAction === 'register' ? 'Admin Full Name / Username *' : 'Admin Username / Email *'}
            </Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              mode="outlined"
              placeholder={authAction === 'register' ? 'e.g. Thamizhprabha' : 'Enter Admin Username / Email'}
              left={<TextInput.Icon icon="shield-account" />}
              style={styles.cleanInput}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
            />

            {authAction === 'register' && (
              <>
                <Text style={styles.inputFieldLabel}>Business / Enterprise Name *</Text>
                <TextInput
                  value={businessName}
                  onChangeText={setBusinessName}
                  mode="outlined"
                  placeholder="e.g. Sri Lakshmi Microfinance"
                  left={<TextInput.Icon icon="domain" />}
                  style={styles.cleanInput}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                />

                <Text style={styles.inputFieldLabel}>Admin Email Address *</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  mode="outlined"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="e.g. admin@thandal.com"
                  left={<TextInput.Icon icon="email" />}
                  style={styles.cleanInput}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                />

                <Text style={styles.inputFieldLabel}>Admin Phone Number</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  mode="outlined"
                  keyboardType="phone-pad"
                  placeholder="e.g. +91 86681 09481"
                  left={<TextInput.Icon icon="phone" />}
                  style={styles.cleanInput}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                />
              </>
            )}

            <Text style={styles.inputFieldLabel}>Admin Password *</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              mode="outlined"
              secureTextEntry={!showPassword}
              placeholder="Enter Admin Password"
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

            {authAction === 'register' && (
              <>
                <Text style={styles.inputFieldLabel}>Confirm Password *</Text>
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  mode="outlined"
                  secureTextEntry={!showConfirmPassword}
                  placeholder="Re-enter Admin Password"
                  left={<TextInput.Icon icon="lock-check" />}
                  right={
                    <TextInput.Icon
                      icon={showConfirmPassword ? 'eye-off' : 'eye'}
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    />
                  }
                  style={styles.cleanInput}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                />
              </>
            )}

            {errorMessage ? (
              <Surface style={styles.errorBanner} elevation={1}>
                <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
              </Surface>
            ) : null}

            {successMessage ? (
              <Surface style={styles.successBanner} elevation={1}>
                <Text style={styles.successText}>✓ {successMessage}</Text>
              </Surface>
            ) : null}

            <Button
              mode="contained"
              buttonColor="#312e81"
              loading={isLoading}
              disabled={isLoading}
              style={styles.submitBtn}
              contentStyle={{ height: 46 }}
              onPress={handleAdminAuth}
            >
              {authAction === 'register' ? 'Register Admin Account' : 'Login as Admin'}
            </Button>
          </View>
        )}

        {/* ================= 3. HISTORY OWNER PORTAL ================= */}
        {portalMode === 'history' && (
          <View style={styles.formContent}>
            <Surface style={styles.historyInfoBox} elevation={1}>
              <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#0f172a' }}>
                🔒 Private History Owner Access
              </Text>
              <Text style={{ fontSize: 11, color: '#475569', marginTop: 3 }}>
                Cross-admin audit and historical inspection portal. Initial Master account: Username{' '}
                <Text style={{ fontWeight: 'bold' }}>Thamizhprabha_0911</Text> / Password{' '}
                <Text style={{ fontWeight: 'bold' }}>tp@456</Text>.
              </Text>
            </Surface>

            <Text style={styles.inputFieldLabel}>History Owner Username *</Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              mode="outlined"
              placeholder="e.g. Thamizhprabha_0911"
              left={<TextInput.Icon icon="shield-crown" />}
              style={styles.cleanInput}
              outlineColor="#cbd5e1"
              activeOutlineColor="#0f172a"
            />

            <Text style={styles.inputFieldLabel}>History Owner Password *</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              mode="outlined"
              secureTextEntry={!showPassword}
              placeholder="Enter History Owner Password"
              left={<TextInput.Icon icon="key" />}
              right={
                <TextInput.Icon
                  icon={showPassword ? 'eye-off' : 'eye'}
                  onPress={() => setShowPassword(!showPassword)}
                />
              }
              style={styles.cleanInput}
              outlineColor="#cbd5e1"
              activeOutlineColor="#0f172a"
            />

            {errorMessage ? (
              <Surface style={styles.errorBanner} elevation={1}>
                <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
              </Surface>
            ) : null}

            {successMessage ? (
              <Surface style={styles.successBanner} elevation={1}>
                <Text style={styles.successText}>✓ {successMessage}</Text>
              </Surface>
            ) : null}

            <Button
              mode="contained"
              buttonColor="#0f172a"
              loading={isLoading}
              disabled={isLoading}
              style={styles.submitBtn}
              contentStyle={{ height: 46 }}
              onPress={handleHistoryOwnerAuth}
            >
              Login to History Audit Portal
            </Button>
          </View>
        )}
      </Surface>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  cardContainer: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  headerBox: {
    alignItems: 'center',
    marginBottom: 16,
  },
  logoBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#eef2ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  appTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0f172a',
    letterSpacing: 0.5,
  },
  appSubtitle: {
    fontSize: 11,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 2,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 10,
  },
  activeTabUser: {
    backgroundColor: '#4338ca',
  },
  activeTabAdmin: {
    backgroundColor: '#312e81',
  },
  activeTabHistory: {
    backgroundColor: '#0f172a',
  },
  tabText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#64748b',
  },
  activeTabText: {
    color: '#ffffff',
  },
  formContent: {
    marginTop: 4,
  },
  subActionRow: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 3,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  subTab: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeSubTabUser: {
    backgroundColor: '#e0e7ff',
  },
  activeSubTabAdmin: {
    backgroundColor: '#ede9fe',
  },
  subTabText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#64748b',
  },
  activeSubTabTextUser: {
    color: '#4338ca',
  },
  activeSubTabTextAdmin: {
    color: '#312e81',
  },
  inputFieldLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#334155',
    marginBottom: 3,
    marginTop: 6,
  },
  cleanInput: {
    backgroundColor: '#ffffff',
    marginBottom: 4,
    fontSize: 13,
  },
  submitBtn: {
    borderRadius: 10,
    marginTop: 12,
  },
  errorBanner: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    marginVertical: 6,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  successBanner: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#86efac',
    marginVertical: 6,
  },
  successText: {
    color: '#16a34a',
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  historyInfoBox: {
    padding: 10,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    marginBottom: 10,
  },
});
