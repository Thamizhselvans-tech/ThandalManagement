import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Card, Button, TextInput, Chip, useTheme } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { addFine, waiveFine, removeFine } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { Fine } from '../../types';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function FineManagementScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { loans, fines } = useSelector((state: RootState) => state.thandal);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedLoanId, setSelectedLoanId] = useState(loans[0]?.id || '');
  const [fineAmountStr, setFineAmountStr] = useState('100');
  const [reason, setReason] = useState('Overdue EMI payment');

  const selectedLoan = loans.find((l) => l.id === selectedLoanId) || loans[0] || null;

  const handleAddFine = async () => {
    if (!selectedLoan) {
      alert('Please select an active loan first!');
      return;
    }
    const fineAmount = parseFloat(fineAmountStr) || 100;
    const newFine: Fine = {
      id: `FINE-${Date.now()}`,
      fineId: `FINE-${Date.now()}`,
      loanId: selectedLoan.id,
      userId: selectedLoan.userId || selectedLoan.borrowerId || 'borrower',
      borrowerId: selectedLoan.userId || selectedLoan.borrowerId || 'borrower',
      customerName: selectedLoan.customerName,
      borrowerUsername: selectedLoan.customerName,
      daysLate: 1,
      fineAmount,
      reason,
      status: 'active',
      createdAt: new Date().toISOString().split('T')[0],
    };

    dispatch(addFine(newFine));
    await FirebaseService.saveFine(newFine);
    alert(`✅ Fine of ₹${fineAmount} added to ${selectedLoan.customerName}'s account!`);
  };

  const handleWaiveFine = async (fineId: string) => {
    dispatch(waiveFine(fineId));
    await FirebaseService.waiveFine(fineId);
    alert('Fine successfully waived!');
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="FineManagement"
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>🛡️ Late Fine Management</Text>
            <Text style={styles.headerSubtitle}>Issue, manage, and waive late fees for borrower contracts</Text>
          </View>
          <View style={{ width: 24 }} />
        </View>

        <Card style={styles.card}>
          <Card.Content>
            <Text style={{ fontWeight: 'bold', marginBottom: 8, color: '#0f172a' }}>
              1. Select Borrower Loan Contract
            </Text>
            {loans.length === 0 ? (
              <Text style={{ color: '#64748b', fontSize: 13, marginBottom: 12 }}>
                No active loans found. Issue a loan first.
              </Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                {loans.map((l) => (
                  <Button
                    key={l.id}
                    mode={selectedLoanId === l.id ? 'contained' : 'outlined'}
                    buttonColor={selectedLoanId === l.id ? '#312e81' : undefined}
                    textColor={selectedLoanId === l.id ? '#ffffff' : '#312e81'}
                    style={{ marginRight: 8, borderRadius: 20 }}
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
              style={{ marginTop: 6, borderRadius: 10 }}
            >
              Add Fine to Borrower
            </Button>
          </Card.Content>
        </Card>

        {/* Existing Fines History */}
        <Text style={styles.sectionTitle}>Issued Fines History ({fines.length})</Text>
        {fines.length === 0 ? (
          <Card style={styles.card}>
            <Card.Content style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Text style={{ color: '#64748b' }}>No late fines issued yet.</Text>
            </Card.Content>
          </Card>
        ) : (
          fines.map((f) => (
            <Card key={f.id} style={styles.fineCard}>
              <Card.Content>
                <View style={styles.fineHeaderRow}>
                  <View>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#0f172a' }}>
                      {f.customerName}
                    </Text>
                    <Text style={{ color: '#64748b', fontSize: 12 }}>
                      Reason: {f.reason} • Date: {f.createdAt}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#dc2626' }}>
                      ₹{f.fineAmount}
                    </Text>
                    <Chip
                      compact
                      style={{
                        backgroundColor: f.status === 'active' ? '#fee2e2' : '#f1f5f9',
                        marginTop: 4,
                      }}
                    >
                      <Text style={{ color: f.status === 'active' ? '#dc2626' : '#475569', fontSize: 10, fontWeight: 'bold' }}>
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
                    style={{ marginTop: 10, alignSelf: 'flex-end', borderColor: '#15803d' }}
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
  container: {
    padding: 16,
    maxWidth: 700,
    alignSelf: 'center',
    width: '100%',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748b',
  },
  card: {
    borderRadius: 16,
    backgroundColor: '#ffffff',
    marginBottom: 16,
  },
  fineCard: {
    borderRadius: 14,
    backgroundColor: '#ffffff',
    marginBottom: 10,
  },
  input: {
    marginBottom: 12,
    backgroundColor: '#ffffff',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 12,
  },
  fineHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
