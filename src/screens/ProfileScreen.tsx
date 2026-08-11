import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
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
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Profile"
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {role === 'admin' ? '👑 Admin Profile' : '👤 Borrower Profile'}
          </Text>
          <TouchableOpacity onPress={handleLogout}>
            <Text style={{ fontSize: 20 }}>🚪</Text>
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <Surface style={styles.profileHeaderCard} elevation={4}>
          <View style={styles.avatarRow}>
            {currentUser?.profilePhoto || photoUrlInput ? (
              <Avatar.Image size={72} source={{ uri: currentUser?.profilePhoto || photoUrlInput }} />
            ) : (
              <Avatar.Text
                size={72}
                label={currentUser?.username?.substring(0, 2).toUpperCase() || (role === 'admin' ? 'AD' : 'BW')}
                style={{ backgroundColor: role === 'admin' ? '#312e81' : '#4338ca' }}
              />
            )}
            <View style={{ marginLeft: 16, flex: 1 }}>
              <Text style={styles.userName}>{currentUser?.username || 'User'}</Text>
              <Text style={styles.userRole}>
                {role === 'admin' ? 'Chief Administrator / Lender' : 'Registered Borrower'}
              </Text>
              <Chip
                compact
                style={{
                  backgroundColor: '#dcfce7',
                  alignSelf: 'flex-start',
                  marginTop: 6,
                }}
              >
                <Text style={{ color: '#15803d', fontSize: 10, fontWeight: 'bold' }}>
                  ✓ Status: ACTIVE & VERIFIED
                </Text>
              </Chip>
            </View>
          </View>
        </Surface>

        {/* User Information Details */}
        <Card style={styles.card}>
          <Card.Title
            title="📋 Account Information"
            titleStyle={{ fontWeight: 'bold', color: '#0f172a' }}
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
          <Card.Content>
            {isEditing ? (
              <View>
                <TextInput
                  label="Phone Number"
                  value={phoneInput}
                  onChangeText={setPhoneInput}
                  mode="outlined"
                  keyboardType="phone-pad"
                  style={styles.editInput}
                />
                <TextInput
                  label="Email Address"
                  value={emailInput}
                  onChangeText={setEmailInput}
                  mode="outlined"
                  keyboardType="email-address"
                  style={styles.editInput}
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
                  style={{ marginTop: 12 }}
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
                  <Text style={styles.infoLabel}>Registration Date</Text>
                  <Text style={styles.infoVal}>{currentUser?.createdAt || 'Active'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Terms & Conditions</Text>
                  <Text style={[styles.infoVal, { color: '#16a34a', fontWeight: 'bold' }]}>
                    {currentUser?.hasAcceptedTerms || myAgreement ? 'Accepted (v1.0)' : 'Pending'}
                  </Text>
                </View>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Borrower Specific Loan & Agreement Card */}
        {role !== 'admin' && (
          <Card style={styles.card}>
            <Card.Title
              title="📄 Active Loan & Agreement"
              titleStyle={{ fontWeight: 'bold', color: '#0f172a' }}
            />
            <Card.Content>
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
                      <Text style={{ color: '#15803d', fontSize: 10, fontWeight: 'bold' }}>
                        {activeLoan.status.toUpperCase()}
                      </Text>
                    </Chip>
                  </View>
                </View>
              ) : (
                <Text style={{ color: '#64748b', fontSize: 13, textAlign: 'center', paddingVertical: 12 }}>
                  No active loan contracts assigned yet.
                </Text>
              )}
            </Card.Content>
          </Card>
        )}

        {/* Admin Business Details Card */}
        {role === 'admin' && (
          <Card style={styles.card}>
            <Card.Title
              title="🏛️ Business & Lender Information"
              titleStyle={{ fontWeight: 'bold', color: '#0f172a' }}
            />
            <Card.Content>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Business Name</Text>
                <Text style={styles.infoVal}>THANDAL Microfinance & Collections</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Total Active Loans</Text>
                <Text style={[styles.infoVal, { color: '#312e81' }]}>{loans.length}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Platform</Text>
                <Text style={styles.infoVal}>Realtime Firebase Microfinance Network</Text>
              </View>
            </Card.Content>
          </Card>
        )}

        <Button
          mode="outlined"
          textColor="#ef4444"
          icon="logout"
          style={styles.logoutBtn}
          onPress={handleLogout}
        >
          Logout from Account
        </Button>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    maxWidth: 700,
    alignSelf: 'center',
    width: '100%',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  profileHeaderCard: {
    padding: 20,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    marginBottom: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  userRole: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  card: {
    borderRadius: 16,
    backgroundColor: '#ffffff',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  infoLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  infoVal: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  editInput: {
    marginBottom: 10,
    backgroundColor: '#ffffff',
  },
  logoutBtn: {
    borderColor: '#fca5a5',
    borderRadius: 12,
    marginTop: 8,
    marginBottom: 24,
  },
});
