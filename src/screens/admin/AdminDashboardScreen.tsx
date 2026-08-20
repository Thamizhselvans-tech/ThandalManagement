import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, TextInput as RNTextInput, useWindowDimensions } from 'react-native';
import { Text, Card, Button, Surface, Chip, Avatar, useTheme, Portal, Dialog, Paragraph } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { settleLoan } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { calculateLoanInterest } from '../../utils/interestCalculator';
import { InterestModel, Loan, CompoundingFrequency, InterestRateType } from '../../types';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function AdminDashboardScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const currentUser = useSelector((state: RootState) => state.auth.currentUser);
  const currentAdminUid = currentUser?.id || currentUser?.uid || 'admin_master';
  const adminName = currentUser?.username || 'Admin';
  const businessName = currentUser?.businessName || `${adminName} Microfinance`;

  const { loans, users, payments, paymentSettings } = useSelector((state: RootState) => state.thandal);

  // STRICT MULTI-ADMIN ISOLATION: Filter records strictly belonging to currentAdminUid
  const adminLoans = loans.filter((l) => l.adminId === currentAdminUid);
  const adminPayments = payments.filter((p) => p.adminId === currentAdminUid);

  // Registered borrowers who have loans with this admin
  const associatedBorrowerIds = new Set(adminLoans.map((l) => l.borrowerId || l.userId));
  const adminBorrowers = users.filter(
    (u) =>
      (u.role || 'borrower').toLowerCase() !== 'admin' &&
      u.role !== 'history_owner' &&
      associatedBorrowerIds.has(u.id)
  );

  // Also keep registered borrowers list for quick loan assignment
  const allRegisteredBorrowers = users.filter(
    (u) => (u.role || 'borrower').toLowerCase() !== 'admin' && u.role !== 'history_owner' && u.id !== 'user_1'
  );

  // Real-Time Metrics strictly for this Admin
  const totalPrincipal = adminLoans.reduce((sum, l) => sum + (l.amount || 0), 0);
  const totalInterestExpected = adminLoans.reduce(
    (sum, l) => sum + Math.max(0, (l.totalAmount || 0) - (l.amount || 0)),
    0
  );
  const totalCollection = adminLoans.reduce((sum, l) => sum + (l.paidAmount || 0), 0);
  const totalPending = adminLoans.reduce((sum, l) => sum + (l.remainingBalance || 0), 0);
  const totalUsersCount = adminBorrowers.length;

  // Selected Borrower State
  const [selectedBorrowerId, setSelectedBorrowerId] = useState<string>(
    adminBorrowers[0]?.id || allRegisteredBorrowers[0]?.id || ''
  );
  const selectedBorrower =
    users.find((b) => b.id === selectedBorrowerId) || adminBorrowers[0] || allRegisteredBorrowers[0] || null;

  // Selected Borrower's Loans with THIS Admin
  const borrowerLoans = selectedBorrower
    ? adminLoans.filter(
        (l) =>
          l.borrowerId === selectedBorrower.id ||
          l.userId === selectedBorrower.id ||
          (l.customerName &&
            selectedBorrower.username &&
            l.customerName.toLowerCase() === selectedBorrower.username.toLowerCase())
      )
    : [];
  const selectedBorrowerLoan = borrowerLoans.find((l) => l.status === 'active') || borrowerLoans[0] || null;

  // Fast Loan Calculator State
  const [principalStr, setPrincipalStr] = useState('10000');
  const [model, setModel] = useState<InterestModel>('30_per_1000');
  const [durationStr, setDurationStr] = useState('10');
  const [calcRateStr, setCalcRateStr] = useState('2');
  const [calcRateType, setCalcRateType] = useState<InterestRateType>('per_month');
  const [calcCompounding, setCalcCompounding] = useState<CompoundingFrequency>('monthly');

  // Settlement Confirmation Dialog
  const [settleModalVisible, setSettleModalVisible] = useState(false);
  const [loanToSettle, setLoanToSettle] = useState<Loan | null>(null);

  const calc = calculateLoanInterest(parseFloat(principalStr) || 0, parseInt(durationStr) || 1, model, {
    customRate: parseFloat(calcRateStr) || 2,
    rateType: calcRateType,
    compoundingFrequency: calcCompounding,
  });

  const handleSettleLoanConfirm = async () => {
    if (!loanToSettle) return;
    dispatch(settleLoan(loanToSettle.id));
    await FirebaseService.settleLoan(
      loanToSettle.id,
      currentAdminUid,
      paymentSettings.adminSignature || `${adminName} Official Signature`
    );
    setSettleModalVisible(false);
    setLoanToSettle(null);
    alert(`✅ Loan ${loanToSettle.id} marked as SETTLED! Settlement certificate generated.`);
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

      {/* Main Mobile-First Scrollable Content Container */}
      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Compact Mobile Header Bar */}
        <View style={styles.topHeaderBar}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn} activeOpacity={0.7}>
              <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
            </TouchableOpacity>
            <View style={{ marginLeft: 6 }}>
              <Text style={styles.dashboardTitle}>👑 {businessName}</Text>
              <Text style={styles.dashboardSubTitle}>Lender: {adminName} (ID: {currentAdminUid.slice(-6)})</Text>
            </View>
          </View>

          <View style={styles.headerRightControls}>
            <TouchableOpacity style={styles.topBellBox} onPress={() => navigation.navigate('ReportsTab')}>
              <Text style={{ fontSize: 16 }}>🔔</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Mobile-Stacked Real-Time Metric Cards Isolated to THIS Admin */}
        <View style={styles.metricsGrid}>
          <Card style={[styles.statCard, { borderLeftColor: '#4338ca', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.statContent}>
              <View>
                <Text style={styles.statLabel}>Total Principal Disbursed</Text>
                <Text style={styles.statValue}>₹{totalPrincipal.toLocaleString('en-IN')}</Text>
                <Text style={styles.statSub}>{adminLoans.length} Loans issued</Text>
              </View>
              <View style={[styles.statIconBox, { backgroundColor: '#ede9fe' }]}>
                <Text style={{ fontSize: 20 }}>💰</Text>
              </View>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { borderLeftColor: '#16a34a', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.statContent}>
              <View>
                <Text style={styles.statLabel}>Total Interest Expected</Text>
                <Text style={[styles.statValue, { color: '#16a34a' }]}>
                  +₹{totalInterestExpected.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.statSub}>Expected profit</Text>
              </View>
              <View style={[styles.statIconBox, { backgroundColor: '#dcfce7' }]}>
                <Text style={{ fontSize: 20 }}>📈</Text>
              </View>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { borderLeftColor: '#0284c7', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.statContent}>
              <View>
                <Text style={styles.statLabel}>Total Collection</Text>
                <Text style={[styles.statValue, { color: '#0284c7' }]}>₹{totalCollection.toLocaleString('en-IN')}</Text>
                <Text style={styles.statSub}>Total recovered funds</Text>
              </View>
              <View style={[styles.statIconBox, { backgroundColor: '#e0f2fe' }]}>
                <Text style={{ fontSize: 20 }}>💳</Text>
              </View>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { borderLeftColor: '#ea580c', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.statContent}>
              <View>
                <Text style={styles.statLabel}>Associated Borrowers</Text>
                <Text style={[styles.statValue, { color: '#ea580c' }]}>{totalUsersCount}</Text>
                <Text style={styles.statSub}>Borrowers with your loans</Text>
              </View>
              <View style={[styles.statIconBox, { backgroundColor: '#ffedd5' }]}>
                <Text style={{ fontSize: 20 }}>👥</Text>
              </View>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { borderLeftColor: '#dc2626', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.statContent}>
              <View>
                <Text style={styles.statLabel}>Outstanding Capital</Text>
                <Text style={[styles.statValue, { color: '#dc2626' }]}>₹{totalPending.toLocaleString('en-IN')}</Text>
                <Text style={styles.statSub}>Balance to collect</Text>
              </View>
              <View style={[styles.statIconBox, { backgroundColor: '#fee2e2' }]}>
                <Text style={{ fontSize: 20 }}>⏳</Text>
              </View>
            </Card.Content>
          </Card>
        </View>

        {/* Action Shortcuts */}
        <View style={styles.shortcutsRow}>
          <Button
            mode="contained"
            buttonColor="#312e81"
            icon="plus-circle"
            style={{ flex: 1, marginRight: 6, borderRadius: 10 }}
            contentStyle={{ height: 44 }}
            onPress={() => navigation.navigate('CreateLoanTab')}
          >
            Issue Loan
          </Button>

          <Button
            mode="outlined"
            textColor="#312e81"
            icon="account-multiple"
            style={{ flex: 1, borderRadius: 10, borderColor: '#312e81' }}
            contentStyle={{ height: 44 }}
            onPress={() => navigation.navigate('BorrowersTab')}
          >
            Borrowers
          </Button>
        </View>

        {/* Selected Borrower Live Contract Inspector */}
        <Card style={styles.card}>
          <Card.Title
            title="🔍 Active Loan Contracts"
            subtitle={`${adminLoans.length} Loans issued by ${adminName}`}
            titleStyle={styles.cardTitle}
            subtitleStyle={styles.cardSubtitle}
          />
          <Card.Content style={{ paddingHorizontal: 12 }}>
            {adminLoans.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 16 }}>
                <Text style={{ fontSize: 32, marginBottom: 6 }}>📋</Text>
                <Text style={{ color: '#64748b', fontSize: 13, textAlign: 'center' }}>
                  You have not issued any loans yet. Click "Issue Loan" to assign a loan to a registered borrower.
                </Text>
                <Button
                  mode="contained"
                  buttonColor="#312e81"
                  style={{ marginTop: 10, borderRadius: 8 }}
                  onPress={() => navigation.navigate('CreateLoanTab')}
                >
                  Create First Loan
                </Button>
              </View>
            ) : (
              adminLoans.slice(0, 5).map((l) => (
                <Surface key={l.id} style={styles.loanItemSurface} elevation={1}>
                  <View style={styles.loanItemHeader}>
                    <View>
                      <Text style={styles.loanItemTitle}>#{l.id}</Text>
                      <Text style={styles.loanItemSub}>{l.customerName || l.borrowerUsername}</Text>
                    </View>
                    <Chip
                      compact
                      style={{
                        backgroundColor:
                          l.status === 'completed' || l.loanStatus === 'settled' ? '#dcfce7' : '#e0e7ff',
                      }}
                    >
                      <Text style={{ color: '#312e81', fontSize: 10, fontWeight: 'bold' }}>
                        {(l.loanStatus || l.status || 'ACTIVE').toUpperCase()}
                      </Text>
                    </Chip>
                  </View>
                  <View style={styles.loanItemDetails}>
                    <Text style={styles.loanDetailText}>
                      Principal: <Text style={{ fontWeight: 'bold' }}>₹{l.amount.toLocaleString('en-IN')}</Text>
                    </Text>
                    <Text style={styles.loanDetailText}>
                      EMI: <Text style={{ fontWeight: 'bold' }}>₹{l.monthlyPayment.toLocaleString('en-IN')}/mo</Text>
                    </Text>
                    <Text style={styles.loanDetailText}>
                      Balance:{' '}
                      <Text style={{ fontWeight: 'bold', color: '#dc2626' }}>
                        ₹{l.remainingBalance.toLocaleString('en-IN')}
                      </Text>
                    </Text>
                  </View>

                  {l.status === 'active' && (
                    <Button
                      mode="outlined"
                      textColor="#16a34a"
                      style={{ marginTop: 6, borderColor: '#86efac', borderRadius: 8 }}
                      onPress={() => {
                        setLoanToSettle(l);
                        setSettleModalVisible(true);
                      }}
                    >
                      Settle Loan Contract
                    </Button>
                  )}
                </Surface>
              ))
            )}
          </Card.Content>
        </Card>

        {/* Fast Interest Calculator Widget */}
        <Card style={styles.card}>
          <Card.Title
            title="⚡ Fast Interest & EMI Calculator"
            titleStyle={styles.cardTitle}
            subtitle="Calculate Thandal schemes instantly"
            subtitleStyle={styles.cardSubtitle}
          />
          <Card.Content style={{ paddingHorizontal: 12 }}>
            <View style={styles.calcInputsRow}>
              <View style={{ flex: 1, marginRight: 6 }}>
                <Text style={styles.inputLabel}>Principal (₹)</Text>
                <RNTextInput
                  value={principalStr}
                  onChangeText={setPrincipalStr}
                  keyboardType="numeric"
                  style={styles.calcInput}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Months</Text>
                <RNTextInput
                  value={durationStr}
                  onChangeText={setDurationStr}
                  keyboardType="numeric"
                  style={styles.calcInput}
                />
              </View>
            </View>

            {/* Scheme Selector */}
            <Text style={[styles.inputLabel, { marginTop: 8 }]}>Scheme</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 4 }}>
              {[
                { key: '30_per_1000', label: '₹30/1k' },
                { key: '50_per_1000', label: '₹50/1k' },
                { key: 'simple', label: 'Simple' },
                { key: 'compound', label: 'Compound' },
              ].map((m) => (
                <TouchableOpacity
                  key={m.key}
                  style={[styles.schemeChip, model === m.key ? styles.activeSchemeChip : {}]}
                  onPress={() => setModel(m.key as any)}
                >
                  <Text style={[styles.schemeChipText, model === m.key ? styles.activeSchemeChipText : {}]}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Surface style={styles.calcResultBox} elevation={1}>
              <View style={styles.calcResRow}>
                <Text style={styles.calcResLbl}>Total Interest:</Text>
                <Text style={[styles.calcResVal, { color: '#16a34a' }]}>
                  +₹{calc.totalInterest.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.calcResRow}>
                <Text style={styles.calcResLbl}>Monthly EMI:</Text>
                <Text style={styles.calcResVal}>₹{calc.monthlyPayment.toLocaleString('en-IN')}</Text>
              </View>
              <View style={styles.calcResRow}>
                <Text style={styles.calcResLbl}>Total Repayable:</Text>
                <Text style={[styles.calcResVal, { color: '#312e81', fontWeight: 'bold' }]}>
                  ₹{calc.totalAmount.toLocaleString('en-IN')}
                </Text>
              </View>
            </Surface>
          </Card.Content>
        </Card>
      </ScrollView>

      {/* Settle Loan Confirmation Dialog */}
      <Portal>
        <Dialog visible={settleModalVisible} onDismiss={() => setSettleModalVisible(false)}>
          <Dialog.Title style={{ fontWeight: 'bold', color: '#0f172a' }}>
            Settle Loan #{loanToSettle?.id}?
          </Dialog.Title>
          <Dialog.Content>
            <Paragraph style={{ color: '#475569' }}>
              Are you sure you want to mark this loan for {loanToSettle?.customerName} as SETTLED? Remaining balance will become ₹0 and a Settlement Certificate will be issued.
            </Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setSettleModalVisible(false)} textColor="#64748b">
              Cancel
            </Button>
            <Button onPress={handleSettleLoanConfirm} textColor="#16a34a" labelStyle={{ fontWeight: 'bold' }}>
              Confirm Settlement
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
  metricsGrid: {
    gap: 8,
    marginBottom: 12,
  },
  statCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
  },
  statContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
  },
  statLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
    marginTop: 2,
  },
  statSub: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 1,
  },
  statIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shortcutsRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  cardSubtitle: {
    fontSize: 11,
    color: '#64748b',
  },
  loanItemSurface: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  loanItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  loanItemTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#312e81',
  },
  loanItemSub: {
    fontSize: 11,
    color: '#475569',
  },
  loanItemDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  loanDetailText: {
    fontSize: 10,
    color: '#475569',
  },
  calcInputsRow: {
    flexDirection: 'row',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#475569',
    marginBottom: 2,
  },
  calcInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    backgroundColor: '#ffffff',
  },
  schemeChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    marginRight: 6,
  },
  activeSchemeChip: {
    backgroundColor: '#312e81',
  },
  schemeChipText: {
    fontSize: 11,
    color: '#475569',
  },
  activeSchemeChipText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  calcResultBox: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    marginTop: 8,
  },
  calcResRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  calcResLbl: {
    fontSize: 11,
    color: '#64748b',
  },
  calcResVal: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#0f172a',
  },
});
