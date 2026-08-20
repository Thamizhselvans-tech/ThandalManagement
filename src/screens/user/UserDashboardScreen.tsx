import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Text, Card, Button, Surface, Chip, Avatar, useTheme } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { setSelectedLoanId } from '../../redux/slices/thandalSlice';
import { downloadDocument } from '../../utils/pdfGenerator';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function UserDashboardScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const currentUser = useSelector((state: RootState) => state.auth.currentUser);
  const { loans, digitalSeats, paymentSettings, selectedLoanId } = useSelector(
    (state: RootState) => state.thandal
  );

  const currentUserId = currentUser?.id || currentUser?.uid || '';
  const currentUsername = (currentUser?.username || '').trim().toLowerCase();

  // STRICTLY only fetch the logged-in borrower's loans
  const userLoans = loans.filter(
    (l) =>
      (l.borrowerId && (l.borrowerId === currentUserId || l.userId === currentUserId)) ||
      (l.userId && (l.userId === currentUserId || l.borrowerId === currentUserId)) ||
      (!l.userId &&
        !l.borrowerId &&
        l.customerName &&
        currentUsername &&
        l.customerName.toLowerCase() === currentUsername)
  );

  // Active Loan selection
  const activeLoan =
    userLoans.find((l) => l.id === selectedLoanId) ||
    userLoans.find((l) => l.status === 'active') ||
    userLoans[0] ||
    null;

  // STRICTLY only fetch the logged-in borrower's digital seats
  const userSeats = digitalSeats.filter(
    (s) =>
      (s.borrowerId && (s.borrowerId === currentUserId || s.userId === currentUserId)) ||
      (s.userId && (s.userId === currentUserId || s.borrowerId === currentUserId)) ||
      (activeLoan && s.loanId === activeLoan.id)
  );

  const handleSelectLoan = (loanId: string) => {
    dispatch(setSelectedLoanId(loanId));
  };

  const handleGoToPayment = () => {
    if (activeLoan) {
      dispatch(setSelectedLoanId(activeLoan.id));
    }
    navigation.navigate('QRPaymentTab');
  };

  const handleDownloadFullStatementPdf = () => {
    if (!activeLoan) {
      alert('No active loan found to generate statement.');
      return;
    }

    downloadDocument({
      title: `Official Thandal Statement - ${currentUser?.username}`,
      docType: 'report',
      customerName: currentUser?.username || 'Valued Borrower',
      customerPhone: currentUser?.phone || '',
      amount: activeLoan.amount,
      date: new Date().toLocaleDateString('en-IN'),
      loanId: activeLoan.id,
      adminSignature:
        paymentSettings.adminSignatureUrl ||
        paymentSettings.adminSignature ||
        'Official Admin Signature',
    });
  };

  const handleDownloadSeatPdf = (seat: any) => {
    downloadDocument({
      title: `Thandal Seat Receipt #${seat.serialNumber || seat.seatNumber}`,
      docType: 'receipt',
      customerName: currentUser?.username || 'Borrower',
      amount: seat.amount,
      date: seat.date || new Date().toISOString().split('T')[0],
      loanId: activeLoan?.id || 'LN-2026',
      receiptNumber: seat.receiptNumber || `RCP-${seat.id?.slice(-6) || '2026'}`,
      seatNumber: seat.serialNumber || seat.seatNumber,
      adminSignature:
        seat.adminSignatureUrl ||
        seat.adminSignature ||
        paymentSettings.adminSignatureUrl ||
        'Official Admin Signature',
    });
  };

  return (
    <View style={styles.mainWrapper}>
      {/* Animated Overlay Sidebar Drawer */}
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Dashboard"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Compact Mobile Header Bar */}
        <View style={styles.topHeaderBar}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn} activeOpacity={0.7}>
              <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
            </TouchableOpacity>
            <View style={{ marginLeft: 6 }}>
              <Text style={styles.dashboardTitle}>🪙 THANDAL APP</Text>
              <Text style={styles.dashboardSubTitle}>
                Welcome, {currentUser?.username || 'Borrower'}
              </Text>
            </View>
          </View>

          <View style={styles.headerRightControls}>
            <TouchableOpacity
              style={styles.topBellBox}
              onPress={() => navigation.navigate('NotificationsTab')}
            >
              <Text style={{ fontSize: 16 }}>🔔</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Loan Switcher if multiple loans */}
        {userLoans.length > 1 && (
          <View style={{ marginBottom: 10 }}>
            <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#64748b', marginBottom: 4 }}>
              Select Active Loan Account ({userLoans.length} Loans):
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {userLoans.map((l) => (
                <TouchableOpacity
                  key={l.id}
                  style={[styles.loanChip, activeLoan?.id === l.id ? styles.activeLoanChip : {}]}
                  onPress={() => handleSelectLoan(l.id)}
                >
                  <Text
                    style={[
                      styles.loanChipText,
                      activeLoan?.id === l.id ? styles.activeLoanChipText : {},
                    ]}
                  >
                    #{l.id} (₹{l.amount.toLocaleString('en-IN')})
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Mobile Active Loan Hero Card */}
        {activeLoan ? (
          <Card style={styles.heroCard}>
            <Card.Content style={{ padding: 14 }}>
              <View style={styles.heroTopRow}>
                <View>
                  <Text style={styles.heroSub}>Active Loan Contract</Text>
                  <Text style={styles.heroAmount}>
                    ₹{activeLoan.amount.toLocaleString('en-IN')}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#4338ca', fontWeight: 'bold', marginTop: 2 }}>
                    📊{' '}
                    {activeLoan.interestModel === '30_per_1000'
                      ? '₹30/1k Thandal Scheme'
                      : activeLoan.interestModel === '50_per_1000'
                      ? '₹50/1k Thandal Scheme'
                      : activeLoan.interestModel === 'simple'
                      ? `Simple Interest (${activeLoan.customInterestRate || activeLoan.interestRate || 12}%)`
                      : activeLoan.interestModel === 'compound'
                      ? `Compound Interest (${activeLoan.customInterestRate || activeLoan.interestRate || 14}%)`
                      : `Custom Scheme (${activeLoan.customInterestRate || 0}%)`}
                  </Text>
                  <Text style={{ fontSize: 10, color: '#64748b', marginTop: 1 }}>
                    Lender Admin ID: {activeLoan.adminId}
                  </Text>
                </View>
                <Chip style={styles.activeChip} compact>
                  <Text style={{ color: '#15803d', fontWeight: 'bold', fontSize: 10 }}>
                    {(activeLoan.loanStatus || activeLoan.status || 'ACTIVE').toUpperCase()}
                  </Text>
                </Chip>
              </View>

              {/* Mobile 2x2 Metric Grid */}
              <View style={styles.heroMetricsGrid}>
                <View style={styles.hmBox}>
                  <Text style={styles.hmLbl}>Monthly EMI</Text>
                  <Text style={styles.hmVal}>₹{activeLoan.monthlyPayment.toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.hmBox}>
                  <Text style={styles.hmLbl}>Total Paid</Text>
                  <Text style={[styles.hmVal, { color: '#16a34a' }]}>
                    ₹{activeLoan.paidAmount.toLocaleString('en-IN')}
                  </Text>
                </View>
                <View style={styles.hmBox}>
                  <Text style={styles.hmLbl}>Remaining Balance</Text>
                  <Text style={[styles.hmVal, { color: '#dc2626' }]}>
                    ₹{activeLoan.remainingBalance.toLocaleString('en-IN')}
                  </Text>
                </View>
                <View style={styles.hmBox}>
                  <Text style={styles.hmLbl}>Next Due Date</Text>
                  <Text style={[styles.hmVal, { color: '#ea580c' }]}>
                    {activeLoan.dueDate || activeLoan.endDate}
                  </Text>
                </View>
              </View>

              {/* Primary Action Button */}
              <Button
                mode="contained"
                buttonColor="#4338ca"
                icon="qrcode-scan"
                style={styles.payBtn}
                contentStyle={{ height: 46 }}
                onPress={handleGoToPayment}
              >
                Pay Monthly EMI (₹{activeLoan.monthlyPayment.toLocaleString('en-IN')})
              </Button>
            </Card.Content>
          </Card>
        ) : (
          <Card style={styles.heroCard}>
            <Card.Content style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Text style={{ fontSize: 36, marginBottom: 6 }}>📋</Text>
              <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#0f172a' }}>
                No Active Loan Assigned
              </Text>
              <Text style={{ fontSize: 11, color: '#64748b', textAlign: 'center', marginTop: 4 }}>
                Your Lender Admin has not assigned a loan contract to your account yet.
              </Text>
            </Card.Content>
          </Card>
        )}

        {/* Quick Statement Download Shortcut */}
        {activeLoan && (
          <View style={{ marginVertical: 8 }}>
            <Button
              mode="outlined"
              textColor="#4338ca"
              icon="file-pdf-box"
              style={{ borderRadius: 10, borderColor: '#4338ca' }}
              contentStyle={{ height: 42 }}
              onPress={handleDownloadFullStatementPdf}
            >
              Download Full Loan Statement PDF
            </Button>
          </View>
        )}

        {/* Verified Digital Thandal Seats Stamped by Admin */}
        <Card style={styles.seatsCard}>
          <Card.Title
            title="🎫 Verified Digital Thandal Seats"
            subtitle={`${userSeats.length} Stamped Official Receipts`}
            titleStyle={styles.cardTitle}
            subtitleStyle={styles.cardSub}
          />
          <Card.Content style={{ paddingHorizontal: 12 }}>
            {userSeats.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 16 }}>
                <Text style={{ fontSize: 24, marginBottom: 4 }}>🎫</Text>
                <Text style={{ color: '#64748b', fontSize: 12 }}>
                  No verified Thandal seats issued yet. Once your payment is approved by your Admin,
                  a stamped seat will appear here.
                </Text>
              </View>
            ) : (
              userSeats.map((seat) => (
                <Surface key={seat.id} style={styles.seatItem} elevation={1}>
                  <View style={styles.seatTopRow}>
                    <View>
                      <Text style={styles.seatNumberText}>
                        Seat #{seat.serialNumber || seat.seatNumber}
                      </Text>
                      <Text style={styles.seatDateText}>{seat.date || 'Verified'}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.seatAmountText}>
                        ₹{seat.amount.toLocaleString('en-IN')}
                      </Text>
                      <Chip compact style={{ backgroundColor: '#dcfce7', marginTop: 2 }}>
                        <Text style={{ color: '#15803d', fontSize: 9, fontWeight: 'bold' }}>
                          VERIFIED ✓
                        </Text>
                      </Chip>
                    </View>
                  </View>

                  <View style={styles.seatBottomRow}>
                    <Text style={styles.seatSignatureText}>
                      ✍️ Stamp: {seat.adminSignature || 'Verified Admin Signature'}
                    </Text>
                    <Button
                      mode="text"
                      textColor="#4338ca"
                      compact
                      onPress={() => handleDownloadSeatPdf(seat)}
                    >
                      Receipt PDF
                    </Button>
                  </View>
                </Surface>
              ))
            )}
          </Card.Content>
        </Card>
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
    paddingBottom: 32,
  },
  topHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  hamburgerBtn: {
    padding: 6,
  },
  dashboardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  dashboardSubTitle: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  headerRightControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  topBellBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#e0e7ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loanChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#e2e8f0',
    marginRight: 6,
  },
  activeLoanChip: {
    backgroundColor: '#4338ca',
  },
  loanChipText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  activeLoanChipText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  heroCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#4338ca',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  heroSub: {
    fontSize: 11,
    color: '#64748b',
  },
  heroAmount: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  activeChip: {
    backgroundColor: '#dcfce7',
  },
  heroMetricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 8,
    marginBottom: 12,
  },
  hmBox: {
    width: '50%',
    padding: 4,
  },
  hmLbl: {
    fontSize: 10,
    color: '#64748b',
  },
  hmVal: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0f172a',
    marginTop: 1,
  },
  payBtn: {
    borderRadius: 10,
  },
  seatsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginTop: 8,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  cardSub: {
    fontSize: 11,
    color: '#64748b',
  },
  seatItem: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  seatTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seatNumberText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#4338ca',
  },
  seatDateText: {
    fontSize: 10,
    color: '#64748b',
  },
  seatAmountText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#16a34a',
  },
  seatBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 4,
  },
  seatSignatureText: {
    fontSize: 10,
    color: '#334155',
    fontStyle: 'italic',
  },
});
