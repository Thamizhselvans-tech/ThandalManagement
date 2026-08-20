import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Text, Card, Avatar, Button, Surface, Chip, TextInput, useTheme } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../redux/store';
import { logout, updateCurrentUserProfile } from '../redux/slices/authSlice';
import { FirebaseService } from '../services/firebaseService';
import AnimatedSidebar from '../components/AnimatedSidebar';
import ImagePickerUploader from '../components/ImagePickerUploader';

export default function ProfileScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const { currentUser, role } = useSelector((state: RootState) => state.auth);
  const { loans, agreements } = useSelector((state: RootState) => state.thandal);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [phoneInput, setPhoneInput] = useState(currentUser?.phone || '');
  const [emailInput, setEmailInput] = useState(currentUser?.email || '');
  const [photoUrlInput, setPhotoUrlInput] = useState(currentUser?.profilePhoto || '');

  const myLoans = loans.filter(
    (l) =>
      l.userId === currentUser?.id ||
      (currentUser?.username && l.customerName && l.customerName.toLowerCase() === currentUser.username.toLowerCase())
  );
  const activeLoan = myLoans.find((l) => l.status === 'active') || myLoans[0] || null;

  const myAgreement = agreements.find(
    (a) =>
      a.userId === currentUser?.id ||
      (currentUser?.username && a.username && a.username.toLowerCase() === currentUser.username.toLowerCase())
  );

  const handleSaveProfile = async () => {
    if (!currentUser) return;
    const updates = {
      phone: phoneInput.trim(),
      email: emailInput.trim(),
      profilePhoto: photoUrlInput.trim(),
    };
    dispatch(updateCurrentUserProfile(updates));
    await FirebaseService.updateUserProfile(currentUser.id, updates);
    setIsEditing(false);
    alert('✅ Profile updated successfully in Firebase!');
  };

  const handleLogout = () => {
    dispatch(logout());
  };

  const userUid = currentUser?.id || currentUser?.uid || 'user';

  return (
    <View style={styles.mainWrapper}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Profile"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Mobile Header Bar */}
        <View style={styles.topHeaderBar}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>
              {role === 'admin' ? '👑 Admin Profile' : '👤 Borrower Profile'}
            </Text>
            <Text style={styles.headerSubtitle}>Personal details and security settings</Text>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutIconBtn}>
            <Text style={{ fontSize: 18 }}>🚪</Text>
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <Surface style={styles.profileHeaderCard} elevation={2}>
          <View style={styles.avatarRow}>
            {currentUser?.profilePhoto || photoUrlInput ? (
              <Avatar.Image size={64} source={{ uri: currentUser?.profilePhoto || photoUrlInput }} />
            ) : (
              <Avatar.Text
                size={64}
                label={currentUser?.username?.substring(0, 2).toUpperCase() || (role === 'admin' ? 'AD' : 'BW')}
                style={{ backgroundColor: role === 'admin' ? '#312e81' : '#4338ca' }}
              />
            )}
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.userName}>{currentUser?.username || 'User'}</Text>
              <Text style={styles.userRole}>
                {role === 'admin' ? 'Chief Administrator / Lender' : 'Registered Borrower'}
              </Text>
              <Chip
                compact
                style={{
                  backgroundColor: '#dcfce7',
                  alignSelf: 'flex-start',
                  marginTop: 4,
                }}
              >
                <Text style={{ color: '#15803d', fontSize: 9, fontWeight: 'bold' }}>
                  ✓ ACTIVE & VERIFIED
                </Text>
              </Chip>
            </View>
          </View>
        </Surface>

        {/* User Information Details */}
        <Card style={styles.card}>
          <Card.Title
            title="📋 Account Information"
            titleStyle={{ fontWeight: 'bold', color: '#0f172a', fontSize: 15 }}
            right={(props) => (
              <Button
                mode="text"
                textColor="#4338ca"
                onPress={() => setIsEditing(!isEditing)}
              >
                {isEditing ? 'Cancel' : 'Edit Profile'}
              </Button>
            )}
          />
          <Card.Content style={{ padding: 12 }}>
            {isEditing ? (
              <View>
                <TextInput
                  label="Phone Number"
                  value={phoneInput}
                  onChangeText={setPhoneInput}
                  mode="outlined"
                  keyboardType="phone-pad"
                  style={styles.editInput}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                />
                <TextInput
                  label="Email Address"
                  value={emailInput}
                  onChangeText={setEmailInput}
                  mode="outlined"
                  keyboardType="email-address"
                  style={styles.editInput}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                />

                {/* Real Device Photo Picker for Profile */}
                <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#334155', marginTop: 4 }}>
                  Profile Photo (Gallery / Device Upload)
                </Text>
                <ImagePickerUploader
                  label="Select Profile Photo from Gallery"
                  storagePath={`profilePhotos/${userUid}/profile.jpg`}
                  currentImageUrl={photoUrlInput}
                  onUploadSuccess={(url) => {
                    setPhotoUrlInput(url);
                    if (currentUser) {
                      dispatch(updateCurrentUserProfile({ profilePhoto: url }));
                      FirebaseService.updateUserProfile(currentUser.id, { profilePhoto: url });
                    }
                  }}
                  onRemove={() => {
                    setPhotoUrlInput('');
                    if (currentUser) {
                      dispatch(updateCurrentUserProfile({ profilePhoto: '' }));
                      FirebaseService.updateUserProfile(currentUser.id, { profilePhoto: '' });
                    }
                  }}
                  buttonColor={role === 'admin' ? '#312e81' : '#4338ca'}
                />

                <Button
                  mode="contained"
                  buttonColor={role === 'admin' ? '#312e81' : '#4338ca'}
                  style={{ marginTop: 10, width: '100%', borderRadius: 8 }}
                  contentStyle={{ height: 42 }}
                  onPress={handleSaveProfile}
                >
                  Save Profile Changes to Firebase
                </Button>
              </View>
            ) : (
              <View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>User ID / UID</Text>
                  <Text style={styles.infoVal}>{currentUser?.id || '-'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Phone Number</Text>
                  <Text style={styles.infoVal}>{currentUser?.phone || '-'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Email Address</Text>
                  <Text style={styles.infoVal}>{currentUser?.email || '-'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Account Role</Text>
                  <Text style={[styles.infoVal, { textTransform: 'uppercase', color: '#4338ca' }]}>
                    {currentUser?.role || role}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Terms & Conditions</Text>
                  <Text style={[styles.infoVal, { color: '#16a34a', fontWeight: 'bold' }]}>
                    {currentUser?.hasAcceptedTerms || myAgreement ? 'Accepted (v1.0) ✓' : 'Pending'}
                  </Text>
                </View>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Borrower Specific Loan & Agreement Card */}
        {role !== 'admin' && (
          <Card style={[styles.card, { marginTop: 12 }]}>
            <Card.Title
              title="📄 Active Loan & Agreement"
              titleStyle={{ fontWeight: 'bold', color: '#0f172a', fontSize: 15 }}
            />
            <Card.Content style={{ padding: 12 }}>
              {activeLoan ? (
                <View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Loan Reference ID</Text>
                    <Text style={[styles.infoVal, { color: '#312e81' }]}>{activeLoan.id}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Principal Amount</Text>
                    <Text style={styles.infoVal}>₹{activeLoan.amount.toLocaleString('en-IN')}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Total Payable</Text>
                    <Text style={styles.infoVal}>₹{activeLoan.totalAmount.toLocaleString('en-IN')}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Monthly EMI</Text>
                    <Text style={[styles.infoVal, { color: '#16a34a' }]}>₹{activeLoan.monthlyPayment.toLocaleString('en-IN')}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Remaining Balance</Text>
                    <Text style={[styles.infoVal, { color: '#dc2626' }]}>₹{activeLoan.remainingBalance.toLocaleString('en-IN')}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Loan Status</Text>
                    <Chip compact style={{ backgroundColor: '#dcfce7', alignSelf: 'flex-end' }}>
                      <Text style={{ color: '#15803d', fontSize: 9, fontWeight: 'bold' }}>
                        {activeLoan.status.toUpperCase()}
                      </Text>
                    </Chip>
                  </View>
                </View>
              ) : (
                <Text style={{ color: '#64748b', fontSize: 12, textAlign: 'center', paddingVertical: 10 }}>
                  No active loan contracts assigned yet.
                </Text>
              )}
            </Card.Content>
          </Card>
        )}

        <Button
          mode="contained"
          buttonColor="#312e81"
          icon="key-change"
          style={{ marginTop: 12, borderRadius: 10, width: '100%' }}
          contentStyle={{ height: 42 }}
          onPress={() => navigation.navigate(role === 'admin' ? 'AdminSettingsTab' : 'UserSettingsTab')}
        >
          🔐 Change Password in Settings
        </Button>

        <Button
          mode="outlined"
          textColor="#ef4444"
          icon="logout"
          style={styles.logoutBtn}
          contentStyle={{ height: 42 }}
          onPress={handleLogout}
        >
          Logout from Account
        </Button>
      </ScrollView>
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
    maxWidth: 480,
    alignSelf: 'center',
    width: '100%',
    paddingBottom: 24,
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
  logoutIconBtn: {
    padding: 6,
  },
  profileHeaderCard: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    marginBottom: 12,
    width: '100%',
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  userRole: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  card: {
    borderRadius: 14,
    backgroundColor: '#ffffff',
    width: '100%',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  infoLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  infoVal: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  editInput: {
    marginBottom: 8,
    backgroundColor: '#ffffff',
  },
  logoutBtn: {
    borderColor: '#fca5a5',
    borderRadius: 10,
    marginTop: 12,
    width: '100%',
  },
});
