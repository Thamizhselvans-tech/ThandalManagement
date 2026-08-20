import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, Alert } from 'react-native';
import {
  Text,
  Card,
  Button,
  TextInput,
  Surface,
  Chip,
  Avatar,
  useTheme,
  Dialog,
  Portal,
  Paragraph,
  SegmentedButtons,
  Divider,
} from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { deactivateUser, reactivateUser } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { downloadDocument } from '../../utils/pdfGenerator';
import { downloadBorrowersExcelReport } from '../../utils/excelGenerator';
import { User, Loan, Payment, DigitalSeat } from '../../types';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function BorrowersListScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();

  const currentUser = useSelector((state: RootState) => state.auth.currentUser);
  const currentAdminUid = currentUser?.id || currentUser?.uid || 'admin_master';
  const adminName = currentUser?.username || 'Admin';

  const { users, loans, payments, fines, digitalSeats, paymentSettings } = useSelector(
    (state: RootState) => state.thandal
  );

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [borrowerCategory, setBorrowerCategory] = useState<'my_borrowers' | 'all_registered' | 'inactive'>('my_borrowers');
  const [selectedBorrowerId, setSelectedBorrowerId] = useState<string | null>(null);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  // Deactivate confirmation dialog state
  const [deactivateDialogVisible, setDeactivateDialogVisible] = useState(false);
  const [borrowerToDeactivate, setBorrowerToDeactivate] = useState<User | null>(null);

  // 1. Admin's Loans
  const myAdminLoans = loans.filter((l) => l.adminId === currentAdminUid);

  // 2. Associated Borrowers (Borrowers who have active or past loans with THIS Admin)
  const myBorrowerIds = new Set(myAdminLoans.map((l) => l.borrowerId || l.userId));

  // Registered borrowers in system (excluding admins and history owner)
  const registeredBorrowers = users.filter(
    (u) => (u.role || 'borrower').toLowerCase() !== 'admin' && u.role !== 'history_owner' && u.id !== 'user_1'
  );

  const myAssociatedBorrowers = registeredBorrowers.filter(
    (b) => myBorrowerIds.has(b.id) && b.accountStatus !== 'inactive' && b.status !== 'inactive' && b.isActive !== false
  );

  const inactiveBorrowers = registeredBorrowers.filter(
    (b) => b.accountStatus === 'inactive' || b.status === 'inactive' || b.isActive === false
  );

  const displayedBorrowersList =
    borrowerCategory === 'my_borrowers'
      ? myAssociatedBorrowers
      : borrowerCategory === 'inactive'
      ? inactiveBorrowers
      : registeredBorrowers;

  const filteredBorrowers = displayedBorrowersList.filter((b) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (b.username && b.username.toLowerCase().includes(q)) ||
      (b.phone && b.phone.includes(q)) ||
      (b.email && b.email.toLowerCase().includes(q))
    );
  });

  const selectedBorrower = registeredBorrowers.find((b) => b.id === selectedBorrowerId) || null;

  // Selected Borrower's financial records for THIS admin
  const borrowerLoans = selectedBorrower
    ? myAdminLoans.filter((l) => l.borrowerId === selectedBorrower.id || l.userId === selectedBorrower.id)
    : [];
  const activeLoan = borrowerLoans.find((l) => l.status === 'active') || borrowerLoans[0] || null;

  const borrowerPayments = selectedBorrower
    ? payments.filter(
        (p) =>
          p.adminId === currentAdminUid &&
          (p.borrowerId === selectedBorrower.id || p.userId === selectedBorrower.id)
      )
    : [];

  const borrowerSeats = selectedBorrower
    ? digitalSeats.filter(
        (s) =>
          s.adminId === currentAdminUid &&
          (s.borrowerId === selectedBorrower.id || s.userId === selectedBorrower.id)
      )
    : [];

  const borrowerFines = selectedBorrower
    ? fines.filter(
        (f) =>
          f.adminId === currentAdminUid &&
          (f.borrowerId === selectedBorrower.id || f.userId === selectedBorrower.id)
      )
    : [];

  const handleDeactivateConfirm = async () => {
    if (!borrowerToDeactivate) return;
    const bId = borrowerToDeactivate.id;
    dispatch(deactivateUser(bId));
    await FirebaseService.deactivateBorrower(bId);
    setDeactivateDialogVisible(false);
    setBorrowerToDeactivate(null);
    Alert.alert(
      'Borrower Deactivated',
      `⚠️ Borrower "${borrowerToDeactivate.username}" has been deactivated.\nTheir login access is disabled, and historical financial records remain preserved.`
    );
  };

  const handleReactivateBorrower = async (b: User) => {
    dispatch(reactivateUser(b.id));
    await FirebaseService.reactivateBorrower(b.id);
    Alert.alert('Borrower Reactivated', `✅ Borrower "${b.username}" has been reactivated.`);
  };

  const handleDownloadSeatPdf = (seat: DigitalSeat) => {
    downloadDocument({
      title: `Thandal Seat #${seat.serialNumber} - ${seat.borrowerName}`,
      docType: 'receipt',
      customerName: seat.borrowerName || selectedBorrower?.username || 'Borrower',
      customerPhone: selectedBorrower?.phone,
      amount: seat.amount,
      date: seat.date || new Date().toISOString().split('T')[0],
      loanId: seat.loanId || activeLoan?.id || 'LN-2026',
      receiptNumber: seat.receiptNumber || `RCP-${seat.id?.slice(-6) || '2026'}`,
      seatNumber: seat.serialNumber || seat.seatNumber,
      adminSignature: seat.adminSignatureUrl || seat.adminSignature || `${adminName} Official Signature`,
    });
  };

  const handleExportBorrowers = async () => {
    try {
      setIsExportingExcel(true);
      await downloadBorrowersExcelReport(myAssociatedBorrowers, myAdminLoans);
    } catch (e: any) {
      Alert.alert('Export Notice', e?.message || 'Excel generated.');
    } finally {
      setIsExportingExcel(false);
    }
  };

  return (
    <View style={styles.mainWrapper}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Borrowers"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Top Header Bar */}
        <View style={styles.topHeaderBar}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>👥 Borrower Management</Text>
            <Text style={styles.headerSubtitle}>
              Lender: {adminName} • {myAssociatedBorrowers.length} Associated Borrowers
            </Text>
          </View>
        </View>

        {/* Category Switcher Tabs */}
        <SegmentedButtons
          value={borrowerCategory}
          onValueChange={(val) => {
            setBorrowerCategory(val as any);
            setSelectedBorrowerId(null);
          }}
          buttons={[
            { value: 'my_borrowers', label: `My Borrowers (${myAssociatedBorrowers.length})` },
            { value: 'all_registered', label: `Registered (${registeredBorrowers.length})` },
            { value: 'inactive', label: `Inactive (${inactiveBorrowers.length})` },
          ]}
          style={{ marginBottom: 10 }}
        />

        {/* Search & Export Strip */}
        <View style={styles.searchRow}>
          <TextInput
            placeholder="Search borrower name, phone, email..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            mode="outlined"
            style={styles.searchInput}
            outlineColor="#cbd5e1"
            activeOutlineColor="#312e81"
            dense
          />
          <Button
            mode="contained"
            buttonColor="#16a34a"
            icon="file-excel"
            compact
            loading={isExportingExcel}
            style={{ marginLeft: 6, borderRadius: 8, height: 40, justifyContent: 'center' }}
            onPress={handleExportBorrowers}
          >
            Export
          </Button>
        </View>

        {/* Borrowers List */}
        {filteredBorrowers.length === 0 ? (
          <Card style={styles.card}>
            <Card.Content style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Text style={{ fontSize: 36, marginBottom: 6 }}>👥</Text>
              <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#0f172a', textAlign: 'center' }}>
                {borrowerCategory === 'my_borrowers'
                  ? 'No Borrowers Associated Yet'
                  : 'No Borrowers Found'}
              </Text>
              <Text style={{ fontSize: 11, color: '#64748b', textAlign: 'center', marginTop: 4, paddingHorizontal: 12 }}>
                {borrowerCategory === 'my_borrowers'
                  ? 'When you issue or assign a loan to a registered borrower, they will appear here under your business.'
                  : 'No borrower matches your search filter.'}
              </Text>
              <Button
                mode="contained"
                buttonColor="#312e81"
                icon="plus"
                style={{ marginTop: 12, borderRadius: 8 }}
                onPress={() => navigation.navigate('CreateLoanTab')}
              >
                + Assign Loan to Borrower
              </Button>
            </Card.Content>
          </Card>
        ) : (
          filteredBorrowers.map((borrower) => {
            const isSelected = selectedBorrowerId === borrower.id;
            const bLoans = myAdminLoans.filter((l) => l.borrowerId === borrower.id || l.userId === borrower.id);
            const bActiveLoan = bLoans.find((l) => l.status === 'active') || bLoans[0];

            return (
              <Card
                key={borrower.id}
                style={[
                  styles.borrowerCard,
                  isSelected ? { borderColor: '#312e81', borderWidth: 2 } : {},
                ]}
              >
                <Card.Content style={{ padding: 12 }}>
                  <View style={styles.borrowerHeaderRow}>
                    <Avatar.Text
                      size={40}
                      label={borrower.username.substring(0, 2).toUpperCase()}
                      style={{ backgroundColor: '#312e81' }}
                    />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.borrowerName}>{borrower.username}</Text>
                      <Text style={styles.borrowerContact}>
                        📞 {borrower.phone || 'No phone'} • ✉️ {borrower.email}
                      </Text>
                    </View>
                    <Chip
                      compact
                      style={{
                        backgroundColor:
                          borrower.accountStatus === 'inactive' ? '#fee2e2' : '#dcfce7',
                      }}
                    >
                      <Text
                        style={{
                          color: borrower.accountStatus === 'inactive' ? '#dc2626' : '#15803d',
                          fontWeight: 'bold',
                          fontSize: 9,
                        }}
                      >
                        {borrower.accountStatus === 'inactive' ? 'INACTIVE' : 'ACTIVE'}
                      </Text>
                    </Chip>
                  </View>

                  {/* Summary Bar */}
                  <View style={styles.loanSummaryStrip}>
                    <Text style={styles.summaryText}>
                      Your Loans: <Text style={{ fontWeight: 'bold' }}>{bLoans.length}</Text>
                    </Text>
                    {bActiveLoan && (
                      <Text style={styles.summaryText}>
                        Balance:{' '}
                        <Text style={{ fontWeight: 'bold', color: '#dc2626' }}>
                          ₹{bActiveLoan.remainingBalance.toLocaleString('en-IN')}
                        </Text>
                      </Text>
                    )}
                  </View>

                  {/* Action Buttons */}
                  <View style={styles.actionRow}>
                    <Button
                      mode={isSelected ? 'contained' : 'outlined'}
                      buttonColor={isSelected ? '#312e81' : undefined}
                      textColor={isSelected ? '#ffffff' : '#312e81'}
                      compact
                      style={styles.actionBtn}
                      onPress={() => setSelectedBorrowerId(isSelected ? null : borrower.id)}
                    >
                      {isSelected ? 'Hide Details' : 'View Details'}
                    </Button>

                    <Button
                      mode="contained"
                      buttonColor="#4338ca"
                      compact
                      icon="plus"
                      style={styles.actionBtn}
                      onPress={() =>
                        navigation.navigate('CreateLoanTab', { selectedBorrowerId: borrower.id })
                      }
                    >
                      Issue Loan
                    </Button>

                    {borrower.accountStatus === 'inactive' ? (
                      <Button
                        mode="outlined"
                        textColor="#16a34a"
                        compact
                        style={[styles.actionBtn, { borderColor: '#86efac' }]}
                        onPress={() => handleReactivateBorrower(borrower)}
                      >
                        Reactivate
                      </Button>
                    ) : (
                      <Button
                        mode="outlined"
                        textColor="#dc2626"
                        compact
                        style={[styles.actionBtn, { borderColor: '#fca5a5' }]}
                        onPress={() => {
                          setBorrowerToDeactivate(borrower);
                          setDeactivateDialogVisible(true);
                        }}
                      >
                        Deactivate
                      </Button>
                    )}
                  </View>

                  {/* Expanded Detail Inspector */}
                  {isSelected && (
                    <Surface style={styles.expandedSurface} elevation={1}>
                      <Divider style={{ marginVertical: 8 }} />
                      <Text style={styles.inspectorTitle}>
                        📋 {borrower.username}'s Account with {adminName}
                      </Text>

                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Borrower UID:</Text>
                        <Text style={styles.dVal}>{borrower.id}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Terms Agreement:</Text>
                        <Text style={styles.dVal}>
                          {borrower.hasAcceptedTerms
                            ? `Accepted (${borrower.agreementVersion || 'v1.0'})`
                            : 'Pending'}
                        </Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Registered Date:</Text>
                        <Text style={styles.dVal}>{borrower.createdAt || 'N/A'}</Text>
                      </View>

                      {/* Issued Loans with this Admin */}
                      <Text style={[styles.inspectorSubTitle, { marginTop: 10 }]}>
                        Loans with {adminName} ({borrowerLoans.length})
                      </Text>
                      {borrowerLoans.length === 0 ? (
                        <Text style={{ fontSize: 11, color: '#64748b', fontStyle: 'italic' }}>
                          No active loan with this admin yet. Click "Issue Loan" above.
                        </Text>
                      ) : (
                        borrowerLoans.map((l) => (
                          <View key={l.id} style={styles.subItemBox}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                              <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#0f172a' }}>
                                #{l.id} • Principal: ₹{l.amount.toLocaleString('en-IN')}
                              </Text>
                              <Text style={{ fontSize: 10, color: '#312e81', fontWeight: 'bold' }}>
                                {(l.loanStatus || l.status || 'ACTIVE').toUpperCase()}
                              </Text>
                            </View>
                            <Text style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>
                              EMI: ₹{l.monthlyPayment.toLocaleString('en-IN')}/mo • Remaining: ₹
                              {l.remainingBalance.toLocaleString('en-IN')}
                            </Text>
                          </View>
                        ))
                      )}

                      {/* Digital Seats */}
                      <Text style={[styles.inspectorSubTitle, { marginTop: 10 }]}>
                        Verified Thandal Seats ({borrowerSeats.length})
                      </Text>
                      {borrowerSeats.length === 0 ? (
                        <Text style={{ fontSize: 11, color: '#64748b', fontStyle: 'italic' }}>
                          No verified seats yet.
                        </Text>
                      ) : (
                        borrowerSeats.map((s) => (
                          <View key={s.id} style={styles.subItemBox}>
                            <View
                              style={{
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                              }}
                            >
                              <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#16a34a' }}>
                                Seat #{s.serialNumber} • ₹{s.amount.toLocaleString('en-IN')}
                              </Text>
                              <Button
                                mode="text"
                                textColor="#312e81"
                                compact
                                onPress={() => handleDownloadSeatPdf(s)}
                              >
                                PDF
                              </Button>
                            </View>
                          </View>
                        ))
                      )}
                    </Surface>
                  )}
                </Card.Content>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Deactivate Confirmation Dialog */}
      <Portal>
        <Dialog
          visible={deactivateDialogVisible}
          onDismiss={() => setDeactivateDialogVisible(false)}
        >
          <Dialog.Title style={{ fontWeight: 'bold', color: '#dc2626' }}>
            Deactivate Borrower?
          </Dialog.Title>
          <Dialog.Content>
            <Paragraph style={{ color: '#475569' }}>
              Are you sure you want to deactivate "{borrowerToDeactivate?.username}"? Their login
              access will be disabled, but all historical loan and payment records will be preserved
              in the system.
            </Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeactivateDialogVisible(false)} textColor="#64748b">
              Cancel
            </Button>
            <Button onPress={handleDeactivateConfirm} textColor="#dc2626" labelStyle={{ fontWeight: 'bold' }}>
              Confirm Deactivate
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
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
  },
  borrowerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  borrowerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  borrowerName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  borrowerContact: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  loanSummaryStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    padding: 8,
    borderRadius: 8,
    marginVertical: 8,
  },
  summaryText: {
    fontSize: 11,
    color: '#475569',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 8,
  },
  expandedSurface: {
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  inspectorTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 6,
  },
  inspectorSubTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#334155',
    marginBottom: 4,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  dLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  dVal: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0f172a',
  },
  subItemBox: {
    padding: 6,
    borderRadius: 6,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginVertical: 3,
  },
});
