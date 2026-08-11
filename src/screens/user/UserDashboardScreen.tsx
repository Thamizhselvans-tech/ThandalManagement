import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Image, useWindowDimensions } from 'react-native';
import { Text, Card, Button, Surface, Chip, Avatar, useTheme } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { logout } from '../../redux/slices/authSlice';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function UserDashboardScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const currentUser = useSelector((state: RootState) => state.auth.currentUser);
  const { loans, payments, fines, paymentSettings, digitalSeats } = useSelector((state: RootState) => state.thandal);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Filter STRICTLY for logged in borrower
  const myLoans = loans.filter(
    (l) =>
      l.userId === currentUser?.id ||
      l.borrowerId === currentUser?.id ||
      (currentUser && l.customerName && l.customerName.toLowerCase() === currentUser.username.toLowerCase())
  );

  const activeLoan = myLoans.find((l) => l.status === 'active') || myLoans[0] || null;

  const myPayments = payments.filter(
    (p) =>
      p.userId === currentUser?.id ||
      p.borrowerId === currentUser?.id ||
      (currentUser && p.customerName && p.customerName.toLowerCase() === currentUser.username.toLowerCase()) ||
      (myLoans.some((l) => l.id === p.loanId))
  );

  const myPaidPayments = myPayments.filter((p) => p.status === 'paid' || p.paymentStatus === 'verified');
  const myPendingPayments = myPayments.filter((p) => p.status === 'pending' || p.paymentStatus === 'pending');

  const myFines = fines.filter(
    (f) =>
      (currentUser && f.customerName && f.customerName.toLowerCase() === currentUser.username.toLowerCase()) ||
      (myLoans.some((l) => l.id === f.loanId))
  );

  const activeFinesTotal = myFines
    .filter((f) => f.status === 'active')
    .reduce((sum, f) => sum + (f.fineAmount || 0), 0);

  const totalPaidAmount = myLoans.reduce((sum, l) => sum + (l.paidAmount || 0), 0);
  const totalLoanAmount = myLoans.reduce((sum, l) => sum + (l.amount || 0), 0);
  const totalPayableAmount = myLoans.reduce((sum, l) => sum + (l.totalAmount || 0), 0);
  const totalRemainingBalance = myLoans.reduce((sum, l) => sum + (l.remainingBalance || 0), 0);

  const paidMonthsCount = myPaidPayments.length;
  const totalDurationMonths = activeLoan ? activeLoan.durationMonths : 0;
  const pendingMonthsCount = Math.max(0, totalDurationMonths - paidMonthsCount);
  const monthlyEmi = activeLoan ? activeLoan.monthlyPayment : 0;
  const totalDueAmount = monthlyEmi + activeFinesTotal;

  const handlePayNow = () => {
    navigation.navigate('QRPaymentTab');
  };

  const handleLogout = () => {
    dispatch(logout());
  };

  return (
    <View style={styles.mainWrapper}>
      {/* Animated Overlay Sidebar */}
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Dashboard"
      />

      {/* Main 100% Full-Width Content Area */}
      <ScrollView contentContainerStyle={styles.contentContainer}>
        {/* Top Header Bar */}
        <View style={styles.topHeaderBar}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
              <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
            </TouchableOpacity>
            <View>
              <Text style={styles.headerAppTitle}>🪙 THANDAL APP</Text>
              <Text style={styles.headerSubTitle}>Borrower Financial Portal</Text>
            </View>
          </View>

          <View style={styles.headerUserRight}>
            <TouchableOpacity
              style={styles.topBellBox}
              onPress={() => navigation.navigate('NotificationsTab')}
            >
              <Text style={{ fontSize: 16 }}>🔔</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center' }}
              onPress={() => navigation.navigate('ProfileTab')}
            >
              <Avatar.Text
                size={38}
                label={(currentUser?.username || 'BW').substring(0, 2).toUpperCase()}
                style={{ backgroundColor: '#4338ca' }}
              />
              <View style={{ marginLeft: 8 }}>
                <Text style={styles.greetingTitle}>Hello, {currentUser?.username || 'Borrower'} 👋</Text>
                <Text style={styles.greetingSub}>{currentUser?.phone || 'Verified Account'}</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Purple Hero Card */}
        <Surface style={styles.heroPurpleCard} elevation={4}>
          <View style={styles.heroCardRow}>
            <View style={{ flex: 1 }}>
              <View style={styles.coinIconBox}>
                <Text style={{ fontSize: 20 }}>💰</Text>
              </View>
              <Text style={styles.heroLabel}>Total Loan Amount</Text>
              <Text style={styles.heroAmountVal}>
                ₹{totalLoanAmount.toLocaleString('en-IN')}
              </Text>
              <Text style={styles.heroRateText}>
                {activeLoan
                  ? `Interest Scheme: ${activeLoan.interestModel === '30_per_1000' ? '₹30 per ₹1000' : activeLoan.interestModel === '50_per_1000' ? '₹50 per ₹1000' : 'Standard Rate'}`
                  : 'No Active Loan Assigned'}
              </Text>
            </View>

            <View style={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <Text style={styles.heroLabel}>Monthly EMI</Text>
              <Text style={styles.heroInterestVal}>
                ₹{monthlyEmi.toLocaleString('en-IN')}
              </Text>

              <Surface style={styles.duePillBox} elevation={1}>
                <Text style={{ color: '#c7d2fe', fontSize: 11 }}>
                  {activeLoan ? 'Current Due' : 'Status'}
                </Text>
                <Text style={{ color: '#ffffff', fontWeight: 'bold', fontSize: 14 }}>
                  {activeLoan ? `₹${totalDueAmount.toLocaleString('en-IN')}` : 'Active'}
                </Text>
              </Surface>
            </View>
          </View>
        </Surface>

        {/* 4 Financial Metric Cards */}
        <View style={styles.metricsGrid}>
          <Card style={[styles.mCard, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', borderWidth: 1 }]}>
            <Card.Content style={styles.mCardContent}>
              <View>
                <Text style={[styles.mLabel, { color: '#166534' }]}>Paid Amount</Text>
                <Text style={[styles.mVal, { color: '#15803d' }]}>
                  ₹{totalPaidAmount.toLocaleString('en-IN')}
                </Text>
                <Text style={{ fontSize: 11, color: '#16a34a' }}>
                  ({paidMonthsCount} EMIs Completed)
                </Text>
              </View>
              <Text style={{ fontSize: 24 }}>✅</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.mCard, { backgroundColor: '#fff7ed', borderColor: '#fed7aa', borderWidth: 1 }]}>
            <Card.Content style={styles.mCardContent}>
              <View>
                <Text style={[styles.mLabel, { color: '#9a3412' }]}>Remaining Balance</Text>
                <Text style={[styles.mVal, { color: '#c2410c' }]}>
                  ₹{totalRemainingBalance.toLocaleString('en-IN')}
                </Text>
                <Text style={{ fontSize: 11, color: '#ea580c' }}>
                  ({pendingMonthsCount} EMIs Pending)
                </Text>
              </View>
              <Text style={{ fontSize: 24 }}>⏳</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.mCard, { backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1 }]}>
            <Card.Content style={styles.mCardContent}>
              <View>
                <Text style={[styles.mLabel, { color: '#991b1b' }]}>Late Fine</Text>
                <Text style={[styles.mVal, { color: '#dc2626' }]}>
                  ₹{activeFinesTotal.toLocaleString('en-IN')}
                </Text>
                <Text style={{ fontSize: 11, color: '#ef4444' }}>
                  {activeFinesTotal > 0 ? 'Fine Applied' : 'No Fines'}
                </Text>
              </View>
              <Text style={{ fontSize: 24 }}>🛡️</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.mCard, { backgroundColor: '#eff6ff', borderColor: '#bfdbfe', borderWidth: 1 }]}>
            <Card.Content style={styles.mCardContent}>
              <View>
                <Text style={[styles.mLabel, { color: '#1e40af' }]}>Total Due Amount</Text>
                <Text style={[styles.mVal, { color: '#1d4ed8' }]}>
                  ₹{totalDueAmount.toLocaleString('en-IN')}
                </Text>
                <Text style={{ fontSize: 11, color: '#2563eb' }}>
                  {activeLoan ? `Due: ${activeLoan.endDate || 'This Month'}` : 'No Dues'}
                </Text>
              </View>
              <Text style={{ fontSize: 24 }}>💳</Text>
            </Card.Content>
          </Card>
        </View>

        {/* If No Loans Assigned Banner */}
        {!activeLoan && (
          <Card style={styles.noLoanCard}>
            <Card.Content style={{ alignItems: 'center', paddingVertical: 28 }}>
              <Text style={{ fontSize: 40, marginBottom: 10 }}>🤝</Text>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#1e293b', textAlign: 'center' }}>
                Welcome to THANDAL APP, {currentUser?.username}!
              </Text>
              <Text style={{ color: '#64748b', textAlign: 'center', fontSize: 13, marginTop: 6, maxWidth: 500 }}>
                You are registered and verified under agreement version {currentUser?.agreementVersion || 'v1.0'}. When Admin issues a loan contract to your account, your payment schedule and verified Thandal Seats will update in real time.
              </Text>
            </Card.Content>
          </Card>
        )}

        {/* 2-Column Dashboard Sections */}
        <View style={styles.grid2Col}>
          {/* Column 1: Thandal Seat History */}
          <Card style={[styles.cardSection, { flex: 1, minWidth: 320 }]}>
            <Card.Title
              title="🎫 My Digital Thandal Seats"
              subtitle="Verified payment receipts stamped by Admin"
              titleStyle={{ fontWeight: 'bold', color: '#0f172a' }}
              right={() => (
                <Button mode="text" textColor="#4338ca" onPress={() => navigation.navigate('DigitalSeatTab')}>
                  View All
                </Button>
              )}
            />
            <Card.Content>
              {myPaidPayments.length === 0 ? (
                <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                  <Text style={{ color: '#64748b', fontSize: 13 }}>No payment receipts recorded yet.</Text>
                </View>
              ) : (
                <>
                  <View style={styles.tableHeader}>
                    <Text style={[styles.th, { width: 35 }]}>S.No</Text>
                    <Text style={[styles.th, { flex: 1 }]}>Date</Text>
                    <Text style={[styles.th, { width: 80 }]}>Amount (₹)</Text>
                    <Text style={[styles.th, { width: 70 }]}>Status</Text>
                  </View>

                  {myPaidPayments.slice(0, 4).map((row, idx) => (
                    <View key={row.id || idx} style={styles.tableRow}>
                      <Text style={[styles.td, { width: 35 }]}>{idx + 1}</Text>
                      <Text style={[styles.td, { flex: 1 }]}>{row.paymentDate || row.dueDate}</Text>
                      <Text style={[styles.td, { width: 80, fontWeight: 'bold', color: '#16a34a' }]}>
                        ₹{row.amount.toLocaleString('en-IN')}
                      </Text>
                      <Chip compact style={{ backgroundColor: '#dcfce7' }}>
                        <Text style={{ fontSize: 9, color: '#15803d', fontWeight: 'bold' }}>VERIFIED ✓</Text>
                      </Chip>
                    </View>
                  ))}

                  <Button
                    mode="outlined"
                    icon="file-pdf-box"
                    style={{ marginTop: 12, borderRadius: 10 }}
                    onPress={() => navigation.navigate('DigitalSeatTab')}
                  >
                    Download Official PDF Seats
                  </Button>
                </>
              )}
            </Card.Content>
          </Card>

          {/* Column 2: Quick Pay QR */}
          <Card style={[styles.cardSection, { flex: 1, minWidth: 320 }]}>
            <Card.Title
              title="📱 Quick UPI & QR Pay"
              subtitle="Instant EMI Payment to Admin"
              titleStyle={{ fontWeight: 'bold', color: '#0f172a' }}
            />
            <Card.Content style={{ alignItems: 'center' }}>
              <Surface style={styles.qrCardBox} elevation={2}>
                <Image
                  source={{ uri: paymentSettings.adminQrCodeUrl }}
                  style={{ width: 140, height: 140, marginVertical: 6 }}
                  resizeMode="contain"
                />
                <Text style={{ fontWeight: 'bold', fontSize: 12, color: '#1e293b' }}>
                  Pay Due EMI: ₹{totalDueAmount > 0 ? totalDueAmount.toLocaleString('en-IN') : '0'}
                </Text>
              </Surface>

              <View style={styles.upiCopyRow}>
                <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#1e293b' }}>
                  UPI: {paymentSettings.adminUpiId}
                </Text>
                <TouchableOpacity onPress={() => alert(`Copied UPI ID: ${paymentSettings.adminUpiId}`)}>
                  <Text style={{ fontSize: 16 }}>📋</Text>
                </TouchableOpacity>
              </View>

              <Button
                mode="contained"
                buttonColor="#4338ca"
                icon="qrcode-scan"
                style={{ width: '100%', marginTop: 12, borderRadius: 10 }}
                onPress={handlePayNow}
              >
                Open Payment Page
              </Button>
            </Card.Content>
          </Card>
        </View>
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
    padding: 16,
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%',
  },
  topHeaderBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  hamburgerBtn: {
    marginRight: 12,
    padding: 4,
  },
  headerAppTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#312e81',
  },
  headerSubTitle: {
    fontSize: 12,
    color: '#64748b',
  },
  headerUserRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  topBellBox: {
    padding: 8,
    backgroundColor: '#e0e7ff',
    borderRadius: 20,
    marginRight: 10,
  },
  greetingTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  greetingSub: {
    fontSize: 11,
    color: '#64748b',
  },
  heroPurpleCard: {
    backgroundColor: '#312e81',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  heroCardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  coinIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  heroLabel: {
    color: '#c7d2fe',
    fontSize: 12,
  },
  heroAmountVal: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: 'bold',
    marginVertical: 4,
  },
  heroRateText: {
    color: '#a5b4fc',
    fontSize: 12,
  },
  heroInterestVal: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 4,
  },
  duePillBox: {
    backgroundColor: '#4338ca',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginTop: 8,
    alignItems: 'center',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  mCard: {
    flex: 1,
    minWidth: 150,
    borderRadius: 14,
  },
  mCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  mLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  mVal: {
    fontSize: 20,
    fontWeight: 'bold',
    marginVertical: 2,
  },
  noLoanCard: {
    borderRadius: 16,
    marginBottom: 16,
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
  },
  grid2Col: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  cardSection: {
    borderRadius: 16,
    backgroundColor: '#ffffff',
    marginBottom: 16,
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    paddingBottom: 8,
    marginBottom: 8,
  },
  th: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#64748b',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    alignItems: 'center',
  },
  td: {
    fontSize: 12,
    color: '#334155',
  },
  qrCardBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    width: '100%',
  },
  upiCopyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    padding: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    marginTop: 10,
  },
});
