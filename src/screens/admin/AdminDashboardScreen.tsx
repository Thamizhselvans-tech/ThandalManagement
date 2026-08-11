import React, { useState, useRef } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, TextInput as RNTextInput, Image, useWindowDimensions } from 'react-native';
import { Text, Card, Button, Surface, Chip, Avatar, useTheme, Portal, Dialog, Paragraph } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { setRole, logout } from '../../redux/slices/authSlice';
import { updatePaymentSettings, updateLoan, deleteLoan, settleLoan } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { calculateLoanInterest } from '../../utils/interestCalculator';
import { InterestModel, Loan } from '../../types';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function AdminDashboardScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const { loans, users, fines, payments, paymentSettings } = useSelector((state: RootState) => state.thandal);

  // STRICTLY only include real registered borrowers (exclude admin and demo accounts)
  const registeredBorrowers = users.filter(
    (u) => (u.role || 'borrower').toLowerCase() !== 'admin' && u.id !== 'user_1'
  );

  const totalPrincipal = loans.reduce((sum, l) => sum + (l.amount || 0), 0);
  const totalInterestExpected = loans.reduce((sum, l) => sum + Math.max(0, (l.totalAmount || 0) - (l.amount || 0)), 0);
  const totalCollection = loans.reduce((sum, l) => sum + (l.paidAmount || 0), 0);
  const totalUsersCount = registeredBorrowers.length;
  const totalPending = loans.reduce((sum, l) => sum + (l.remainingBalance || 0), 0);

  // Selected Borrower State
  const [selectedBorrowerId, setSelectedBorrowerId] = useState<string>(registeredBorrowers[0]?.id || '');
  const selectedBorrower = registeredBorrowers.find((b) => b.id === selectedBorrowerId) || registeredBorrowers[0] || null;

  // Selected Borrower's Loans
  const borrowerLoans = selectedBorrower
    ? loans.filter(
        (l) =>
          l.userId === selectedBorrower.id ||
          (l.customerName && selectedBorrower.username && l.customerName.toLowerCase() === selectedBorrower.username.toLowerCase())
      )
    : [];
  const selectedBorrowerLoan = borrowerLoans.find((l) => l.status === 'active') || borrowerLoans[0] || null;

  // Loan Calculator State
  const [principalStr, setPrincipalStr] = useState('10000');
  const [model, setModel] = useState<InterestModel>('30_per_1000');
  const [durationStr, setDurationStr] = useState('10');
  const [searchQuery, setSearchQuery] = useState('');

  // Settlement Confirmation Dialog
  const [settleModalVisible, setSettleModalVisible] = useState(false);
  const [loanToSettle, setLoanToSettle] = useState<Loan | null>(null);

  const calc = calculateLoanInterest(
    parseFloat(principalStr) || 0,
    parseInt(durationStr) || 1,
    model,
    30
  );

  const handleSettleLoanConfirm = async () => {
    if (!loanToSettle) return;
    dispatch(settleLoan(loanToSettle.id));
    await FirebaseService.settleLoan(loanToSettle.id, paymentSettings.adminSignature || 'Thamizhprabha Admin Signature');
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

      {/* Main 100% Full-Width Dashboard Content */}
      <ScrollView contentContainerStyle={styles.contentContainer}>
        {/* Top Header Bar */}
        <View style={styles.topHeaderBar}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
              <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
            </TouchableOpacity>
            <View>
              <Text style={styles.dashboardTitle}>👑 Admin Control Hub</Text>
              <Text style={styles.dashboardSubTitle}>Welcome back, Thamizhprabha (Lender Portfolio)</Text>
            </View>
          </View>

          <View style={styles.headerRightControls}>
            <Button
              mode="contained"
              buttonColor="#312e81"
              compact
              icon="plus"
              onPress={() => navigation.navigate('CreateLoanTab')}
            >
              Issue Loan
            </Button>
            <TouchableOpacity
              style={styles.topBellBox}
              onPress={() => navigation.navigate('ReportsTab')}
            >
              <Text style={{ fontSize: 18 }}>🔔</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 5 Real-Time Metric Cards (100% Responsive Grid) */}
        <View style={styles.metricsGrid}>
          <Card style={[styles.statCard, { borderLeftColor: '#4338ca', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.statContent}>
              <View>
                <Text style={styles.statLabel}>Total Principal Disbursed</Text>
                <Text style={styles.statValue}>₹{totalPrincipal.toLocaleString('en-IN')}</Text>
                <Text style={styles.statSub}>Total capital lent</Text>
              </View>
              <View style={[styles.statIconBox, { backgroundColor: '#ede9fe' }]}>
                <Text style={{ fontSize: 22 }}>💰</Text>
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
                <Text style={styles.statSub}>Expected vatti profit</Text>
              </View>
              <View style={[styles.statIconBox, { backgroundColor: '#dcfce7' }]}>
                <Text style={{ fontSize: 22 }}>📈</Text>
              </View>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { borderLeftColor: '#0284c7', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.statContent}>
              <View>
                <Text style={styles.statLabel}>Total Collection</Text>
                <Text style={[styles.statValue, { color: '#0284c7' }]}>
                  ₹{totalCollection.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.statSub}>Total recovered funds</Text>
              </View>
              <View style={[styles.statIconBox, { backgroundColor: '#e0f2fe' }]}>
                <Text style={{ fontSize: 22 }}>💳</Text>
              </View>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { borderLeftColor: '#ea580c', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.statContent}>
              <View>
                <Text style={styles.statLabel}>Registered Borrowers</Text>
                <Text style={[styles.statValue, { color: '#ea580c' }]}>{totalUsersCount}</Text>
                <Text style={styles.statSub}>Active client profiles</Text>
              </View>
              <View style={[styles.statIconBox, { backgroundColor: '#ffedd5' }]}>
                <Text style={{ fontSize: 22 }}>👥</Text>
              </View>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { borderLeftColor: '#dc2626', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.statContent}>
              <View>
                <Text style={styles.statLabel}>Total Pending Balance</Text>
                <Text style={[styles.statValue, { color: '#dc2626' }]}>
                  ₹{totalPending.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.statSub}>Pending collections</Text>
              </View>
              <View style={[styles.statIconBox, { backgroundColor: '#fee2e2' }]}>
                <Text style={{ fontSize: 22 }}>⏰</Text>
              </View>
            </Card.Content>
          </Card>
        </View>

        {/* ================= SECTION: BORROWER MANAGEMENT & SELECTION ================= */}
        <Card style={styles.sectionCard}>
          <Card.Title
            title="👤 Select Registered Borrower"
            subtitle="Choose a registered borrower to view full loan profile, payments, or issue new contract"
            titleStyle={{ fontWeight: 'bold', color: '#0f172a', fontSize: 16 }}
          />
          <Card.Content>
            {registeredBorrowers.length === 0 ? (
              <View style={styles.emptyNoticeBox}>
                <Text style={{ color: '#b45309', fontWeight: 'bold' }}>⚠️ No Registered Borrowers in Database</Text>
                <Text style={{ color: '#78350f', fontSize: 12, marginTop: 2 }}>
                  Only real borrowers who register via the Borrower Portal will appear here.
                </Text>
              </View>
            ) : (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                  {registeredBorrowers.map((b) => {
                    const isSelected = (selectedBorrower?.id || '') === b.id;
                    return (
                      <TouchableOpacity
                        key={b.id}
                        style={[styles.borrowerChipBtn, isSelected ? styles.borrowerChipBtnActive : {}]}
                        onPress={() => setSelectedBorrowerId(b.id)}
                      >
                        <Text style={[styles.borrowerChipText, isSelected ? { color: '#ffffff' } : {}]}>
                          {b.username} {b.phone ? `(${b.phone})` : ''}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {selectedBorrower && (
                  <Surface style={styles.selectedBorrowerBox} elevation={2}>
                    <View style={styles.borrowerHeaderRow}>
                      <Avatar.Text
                        size={48}
                        label={selectedBorrower.username.substring(0, 2).toUpperCase()}
                        style={{ backgroundColor: '#312e81' }}
                      />
                      <View style={{ marginLeft: 12, flex: 1 }}>
                        <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#0f172a' }}>
                          {selectedBorrower.username}
                        </Text>
                        <Text style={{ fontSize: 12, color: '#64748b' }}>
                          📞 {selectedBorrower.phone || 'N/A'} • ✉️ {selectedBorrower.email || 'N/A'} • Registered: {selectedBorrower.createdAt || 'Active'}
                        </Text>
                      </View>
                      <Chip compact style={{ backgroundColor: selectedBorrowerLoan ? '#dcfce7' : '#fef3c7' }}>
                        <Text style={{ fontSize: 10, color: selectedBorrowerLoan ? '#15803d' : '#b45309', fontWeight: 'bold' }}>
                          {selectedBorrowerLoan ? `STATUS: ${selectedBorrowerLoan.status.toUpperCase()}` : 'NO LOAN'}
                        </Text>
                      </Chip>
                    </View>

                    {selectedBorrowerLoan ? (
                      <View style={{ marginTop: 14 }}>
                        <View style={styles.loanMetricsRow}>
                          <View style={styles.lmBox}>
                            <Text style={styles.lmLabel}>Loan Amount</Text>
                            <Text style={styles.lmVal}>₹{selectedBorrowerLoan.amount.toLocaleString('en-IN')}</Text>
                          </View>
                          <View style={styles.lmBox}>
                            <Text style={styles.lmLabel}>Scheme</Text>
                            <Text style={styles.lmVal}>{selectedBorrowerLoan.interestModel.replace('_', ' ')}</Text>
                          </View>
                          <View style={styles.lmBox}>
                            <Text style={styles.lmLabel}>Monthly EMI</Text>
                            <Text style={[styles.lmVal, { color: '#312e81' }]}>
                              ₹{selectedBorrowerLoan.monthlyPayment.toLocaleString('en-IN')}
                            </Text>
                          </View>
                          <View style={styles.lmBox}>
                            <Text style={styles.lmLabel}>Paid</Text>
                            <Text style={[styles.lmVal, { color: '#16a34a' }]}>
                              ₹{selectedBorrowerLoan.paidAmount.toLocaleString('en-IN')}
                            </Text>
                          </View>
                          <View style={styles.lmBox}>
                            <Text style={styles.lmLabel}>Remaining</Text>
                            <Text style={[styles.lmVal, { color: '#dc2626' }]}>
                              ₹{selectedBorrowerLoan.remainingBalance.toLocaleString('en-IN')}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.borrowerActionButtons}>
                          <Button
                            mode="contained"
                            buttonColor="#312e81"
                            style={{ flex: 1, marginRight: 8 }}
                            onPress={() => navigation.navigate('AdminPaymentTab')}
                          >
                            Verify Payments
                          </Button>
                          <Button
                            mode="outlined"
                            textColor="#15803d"
                            style={{ flex: 1, marginRight: 8, borderColor: '#15803d' }}
                            onPress={() => {
                              setLoanToSettle(selectedBorrowerLoan);
                              setSettleModalVisible(true);
                            }}
                          >
                            Settle Loan
                          </Button>
                          <Button
                            mode="outlined"
                            textColor="#dc2626"
                            style={{ borderColor: '#dc2626' }}
                            onPress={() => navigation.navigate('FineTab')}
                          >
                            Manage Fines
                          </Button>
                        </View>
                      </View>
                    ) : (
                      <View style={{ marginTop: 12, alignItems: 'center', paddingVertical: 12 }}>
                        <Text style={{ color: '#64748b', fontSize: 13, marginBottom: 8 }}>
                          No active loan assigned to {selectedBorrower.username} yet.
                        </Text>
                        <Button
                          mode="contained"
                          buttonColor="#312e81"
                          icon="plus"
                          onPress={() => navigation.navigate('CreateLoanTab')}
                        >
                          ➕ Create Loan for {selectedBorrower.username}
                        </Button>
                      </View>
                    )}
                  </Surface>
                )}
              </>
            )}
          </Card.Content>
        </Card>

        {/* 2-Column Content Grid */}
        <View style={styles.grid2Col}>
          {/* Column 1: Quick Loan Calculator */}
          <Card style={[styles.sectionCard, { flex: 1, minWidth: 320 }]}>
            <Card.Title
              title="🧮 Fast Interest Calculator"
              titleStyle={{ fontWeight: 'bold', color: '#0f172a', fontSize: 16 }}
            />
            <Card.Content>
              <Text style={styles.inputLabel}>Principal Loan Amount (₹)</Text>
              <RNTextInput
                style={styles.rnInput}
                value={principalStr}
                onChangeText={setPrincipalStr}
                keyboardType="numeric"
              />

              <Text style={styles.inputLabel}>Interest Scheme</Text>
              <View style={styles.radioOptionsRow}>
                <TouchableOpacity
                  style={[styles.schemeBtn, model === '30_per_1000' ? styles.schemeBtnActive : {}]}
                  onPress={() => setModel('30_per_1000')}
                >
                  <Text style={[styles.schemeBtnText, model === '30_per_1000' ? { color: '#ffffff' } : {}]}>
                    ₹30 / ₹1,000
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.schemeBtn, model === '50_per_1000' ? styles.schemeBtnActive : {}]}
                  onPress={() => setModel('50_per_1000')}
                >
                  <Text style={[styles.schemeBtnText, model === '50_per_1000' ? { color: '#ffffff' } : {}]}>
                    ₹50 / ₹1,000
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.schemeBtn, model === 'simple' ? styles.schemeBtnActive : {}]}
                  onPress={() => setModel('simple')}
                >
                  <Text style={[styles.schemeBtnText, model === 'simple' ? { color: '#ffffff' } : {}]}>
                    Simple Interest
                  </Text>
                </TouchableOpacity>
              </View>

              <Surface style={styles.calcSummaryBox} elevation={1}>
                <View style={styles.sumRow}>
                  <Text style={styles.sumLbl}>Monthly Interest:</Text>
                  <Text style={[styles.sumV, { color: '#16a34a' }]}>₹{calc.totalInterest.toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.sumRow}>
                  <Text style={styles.sumLbl}>Monthly EMI:</Text>
                  <Text style={[styles.sumV, { color: '#312e81', fontWeight: 'bold' }]}>
                    ₹{calc.monthlyPayment.toLocaleString('en-IN')}
                  </Text>
                </View>
                <View style={styles.sumRow}>
                  <Text style={styles.sumLbl}>Total Receivable:</Text>
                  <Text style={[styles.sumV, { color: '#0f172a', fontWeight: 'bold' }]}>
                    ₹{calc.totalAmount.toLocaleString('en-IN')}
                  </Text>
                </View>
              </Surface>

              <Button
                mode="contained"
                buttonColor="#312e81"
                style={{ marginTop: 12 }}
                onPress={() => navigation.navigate('CreateLoanTab')}
              >
                Proceed to Issue Contract
              </Button>
            </Card.Content>
          </Card>

          {/* Column 2: Recent Verified Payments */}
          <Card style={[styles.sectionCard, { flex: 1, minWidth: 320 }]}>
            <Card.Title
              title="📋 Realtime Payment Verification Log"
              titleStyle={{ fontWeight: 'bold', color: '#0f172a', fontSize: 16 }}
              right={() => (
                <Button mode="text" textColor="#312e81" onPress={() => navigation.navigate('AdminPaymentTab')}>
                  View All
                </Button>
              )}
            />
            <Card.Content>
              {payments.length === 0 ? (
                <Text style={{ color: '#64748b', fontSize: 13, textAlign: 'center', paddingVertical: 20 }}>
                  No payment transactions recorded yet.
                </Text>
              ) : (
                payments.slice(0, 4).map((p, idx) => (
                  <Surface key={p.id || idx} style={styles.paymentMiniRow} elevation={1}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: 'bold', fontSize: 14, color: '#0f172a' }}>
                        {p.customerName || 'Borrower'}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#64748b' }}>
                        Mode: {p.paymentMode} • Due: {p.dueDate}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#16a34a' }}>
                        ₹{(p.amount || 0).toLocaleString('en-IN')}
                      </Text>
                      <Chip
                        compact
                        style={{
                          backgroundColor: p.status === 'paid' ? '#dcfce7' : '#fee2e2',
                          marginTop: 2,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 9,
                            color: p.status === 'paid' ? '#15803d' : '#dc2626',
                            fontWeight: 'bold',
                          }}
                        >
                          {p.status.toUpperCase()}
                        </Text>
                      </Chip>
                    </View>
                  </Surface>
                ))
              )}
            </Card.Content>
          </Card>
        </View>
      </ScrollView>

      {/* Settle Loan Confirmation Dialog */}
      <Portal>
        <Dialog visible={settleModalVisible} onDismiss={() => setSettleModalVisible(false)}>
          <Dialog.Title style={{ fontWeight: 'bold', color: '#15803d' }}>
            ✅ Confirm Loan Settlement
          </Dialog.Title>
          <Dialog.Content>
            <Paragraph style={{ fontSize: 14, color: '#1e293b' }}>
              Are you sure you want to mark Loan #{loanToSettle?.id} as officially SETTLED?
            </Paragraph>
            <Paragraph style={{ fontSize: 13, color: '#64748b', marginTop: 6 }}>
              Borrower: <Text style={{ fontWeight: 'bold' }}>{loanToSettle?.customerName}</Text>{'\n'}
              Remaining Balance will be set to ₹0 and a Settlement Certificate will be generated.
            </Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setSettleModalVisible(false)}>Cancel</Button>
            <Button buttonColor="#15803d" textColor="#ffffff" onPress={handleSettleLoanConfirm}>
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
  dashboardTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  dashboardSubTitle: {
    fontSize: 12,
    color: '#64748b',
  },
  headerRightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topBellBox: {
    padding: 8,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    minWidth: 200,
    borderRadius: 14,
    backgroundColor: '#ffffff',
  },
  statContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0f172a',
    marginVertical: 2,
  },
  statSub: {
    fontSize: 11,
    color: '#94a3b8',
  },
  statIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionCard: {
    borderRadius: 16,
    backgroundColor: '#ffffff',
    marginBottom: 16,
  },
  emptyNoticeBox: {
    backgroundColor: '#fef3c7',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  borrowerChipBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    marginRight: 8,
  },
  borrowerChipBtnActive: {
    backgroundColor: '#312e81',
  },
  borrowerChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  selectedBorrowerBox: {
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
  },
  borrowerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loanMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 12,
    marginVertical: 10,
  },
  lmBox: {
    alignItems: 'center',
  },
  lmLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  lmVal: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
    marginTop: 2,
  },
  borrowerActionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grid2Col: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 4,
    marginTop: 8,
  },
  rnInput: {
    backgroundColor: '#ffffff',
    borderColor: '#cbd5e1',
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    fontSize: 14,
  },
  radioOptionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 8,
  },
  schemeBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  schemeBtnActive: {
    backgroundColor: '#312e81',
  },
  schemeBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#475569',
  },
  calcSummaryBox: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    marginVertical: 10,
  },
  sumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 3,
  },
  sumLbl: {
    fontSize: 12,
    color: '#64748b',
  },
  sumV: {
    fontSize: 13,
  },
  paymentMiniRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    marginBottom: 8,
  },
});
