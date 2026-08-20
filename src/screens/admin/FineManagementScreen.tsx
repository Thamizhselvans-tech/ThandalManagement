import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, Alert } from 'react-native';
import { Text, Card, Button, TextInput, Chip, useTheme } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { addFine, waiveFine } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { Fine } from '../../types';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function FineManagementScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();

  const currentUser = useSelector((state: RootState) => state.auth.currentUser);
  const currentAdminUid = currentUser?.id || currentUser?.uid || 'admin_master';
  const adminName = currentUser?.username || 'Admin';

  const { loans, fines } = useSelector((state: RootState) => state.thandal);

  // STRICT MULTI-ADMIN ISOLATION
  const myAdminLoans = loans.filter((l) => l.adminId === currentAdminUid && l.status === 'active');
  const myAdminFines = fines.filter((f) => f.adminId === currentAdminUid);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedLoanId, setSelectedLoanId] = useState(myAdminLoans[0]?.id || '');
  const [fineAmountStr, setFineAmountStr] = useState('100');
  const [reason, setReason] = useState('Overdue EMI payment penalty');

  const selectedLoan = myAdminLoans.find((l) => l.id === selectedLoanId) || myAdminLoans[0] || null;

  const handleAddFine = async () => {
    if (!selectedLoan) {
      Alert.alert('Selection Error', 'Please select an active loan contract first!');
      return;
    }
    const fineAmount = parseFloat(fineAmountStr) || 100;
    const newFine: Fine = {
      id: `FINE-${Date.now()}`,
      fineId: `FINE-${Date.now()}`,
      adminId: currentAdminUid,
      loanId: selectedLoan.id,
      userId: selectedLoan.borrowerId || selectedLoan.userId || 'borrower',
      borrowerId: selectedLoan.borrowerId || selectedLoan.userId || 'borrower',
      customerName: selectedLoan.customerName,
      borrowerUsername: selectedLoan.customerName,
      amount: fineAmount,
      fineAmount,
      daysLate: 1,
      reason,
      status: 'active',
      createdAt: new Date().toISOString().split('T')[0],
    };

    dispatch(addFine(newFine));
    await FirebaseService.saveFine(newFine);
    Alert.alert('Fine Added', `✅ Late fine of ₹${fineAmount} added to ${selectedLoan.customerName}'s loan.`);
  };

  const handleWaiveFine = async (fineId: string) => {
    dispatch(waiveFine(fineId));
    await FirebaseService.waiveFine(fineId, currentAdminUid);
    Alert.alert('Fine Waived', '✅ Fine successfully waived off.');
  };

  return (
    <View style={styles.mainWrapper}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="FineManagement"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Mobile Header Bar */}
        <View style={styles.topHeaderBar}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>🛡️ Late Fine Management</Text>
            <Text style={styles.headerSubtitle}>Admin: {adminName} • Manage Penalties</Text>
          </View>
        </View>

        <Card style={styles.card}>
          <Card.Content style={{ padding: 14 }}>
            <Text style={{ fontWeight: 'bold', marginBottom: 6, color: '#0f172a', fontSize: 13 }}>
              1. Select Borrower Active Loan Contract
            </Text>
            {myAdminLoans.length === 0 ? (
              <Text style={{ color: '#64748b', fontSize: 12, marginBottom: 10 }}>
                No active loans found under your admin account.
              </Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {myAdminLoans.map((l) => (
                  <Button
                    key={l.id}
                    mode={selectedLoanId === l.id ? 'contained' : 'outlined'}
                    buttonColor={selectedLoanId === l.id ? '#312e81' : undefined}
                    textColor={selectedLoanId === l.id ? '#ffffff' : '#312e81'}
                    style={{ marginRight: 6, borderRadius: 16 }}
                    contentStyle={{ height: 36 }}
                    onPress={() => setSelectedLoanId(l.id)}
                  >
                    {l.customerName} (Fine: ₹{l.fineAmount || 0})
                  </Button>
                ))}
              </ScrollView>
            )}

            <TextInput
              label="Fine Amount (₹) *"
              value={fineAmountStr}
              onChangeText={setFineAmountStr}
              keyboardType="numeric"
              mode="outlined"
              style={styles.input}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
            />

            <TextInput
              label="Reason for Fine *"
              value={reason}
              onChangeText={setReason}
              mode="outlined"
              style={styles.input}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
            />

            <Button
              mode="contained"
              buttonColor="#dc2626"
              icon="plus"
              disabled={!selectedLoan}
              onPress={handleAddFine}
              style={{ marginTop: 4, borderRadius: 10, width: '100%' }}
              contentStyle={{ height: 42 }}
            >
              Add Late Fine to Loan
            </Button>
          </Card.Content>
        </Card>

        {/* Existing Fines History */}
        <Text style={styles.sectionTitle}>Issued Fines History ({myAdminFines.length})</Text>
        {myAdminFines.length === 0 ? (
          <Card style={styles.card}>
            <Card.Content style={{ alignItems: 'center', paddingVertical: 20 }}>
              <Text style={{ color: '#64748b', fontSize: 12 }}>No late fines issued yet.</Text>
            </Card.Content>
          </Card>
        ) : (
          myAdminFines.map((f) => (
            <Card key={f.id} style={styles.fineCard}>
              <Card.Content style={{ padding: 12 }}>
                <View style={styles.fineHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#0f172a' }}>
                      {f.customerName}
                    </Text>
                    <Text style={{ color: '#64748b', fontSize: 11 }}>
                      Reason: {f.reason} • {f.createdAt}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#dc2626' }}>
                      ₹{f.amount || f.fineAmount}
                    </Text>
                    <Chip
                      compact
                      style={{
                        backgroundColor: f.status === 'active' ? '#fee2e2' : '#f1f5f9',
                        marginTop: 2,
                      }}
                    >
                      <Text
                        style={{
                          color: f.status === 'active' ? '#dc2626' : '#475569',
                          fontSize: 9,
                          fontWeight: 'bold',
                        }}
                      >
                        {f.status.toUpperCase()}
                      </Text>
                    </Chip>
                  </View>
                </View>

                {f.status === 'active' && (
                  <Button
                    mode="outlined"
                    compact
                    textColor="#15803d"
                    style={{ marginTop: 8, alignSelf: 'flex-end', borderColor: '#15803d', borderRadius: 8 }}
                    onPress={() => handleWaiveFine(f.id)}
                  >
                    Waive Off Fine
                  </Button>
                )}
              </Card.Content>
            </Card>
          ))
        )}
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
  card: {
    borderRadius: 14,
    backgroundColor: '#ffffff',
    marginBottom: 12,
    width: '100%',
  },
  fineCard: {
    borderRadius: 12,
    backgroundColor: '#ffffff',
    marginBottom: 8,
    width: '100%',
  },
  input: {
    marginBottom: 10,
    backgroundColor: '#ffffff',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 8,
    marginTop: 4,
  },
  fineHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
