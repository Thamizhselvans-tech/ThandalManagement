import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Card, Button, TextInput, SegmentedButtons, useTheme } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { addLoan, addPayment } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { calculateLoanInterest } from '../../utils/interestCalculator';
import { InterestModel, Loan, Payment, User } from '../../types';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function CreateLoanScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const allUsers = useSelector((state: RootState) => state.thandal.users);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // STRICTLY only include registered borrowers (exclude admin accounts and any demo users)
  const registeredBorrowers = allUsers.filter(
    (u) => (u.role || 'borrower').toLowerCase() !== 'admin' && u.id !== 'user_1'
  );

  const [selectedUser, setSelectedUser] = useState<User | null>(registeredBorrowers[0] || null);
  const [amountStr, setAmountStr] = useState('50000');
  const [durationStr, setDurationStr] = useState('10');
  const [interestModel, setInterestModel] = useState<InterestModel>('30_per_1000');
  const [customRateStr, setCustomRateStr] = useState('12');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (registeredBorrowers.length > 0) {
      if (!selectedUser || !registeredBorrowers.some((u) => u.id === selectedUser.id)) {
        setSelectedUser(registeredBorrowers[0]);
      }
    } else {
      setSelectedUser(null);
    }
  }, [registeredBorrowers]);

  const calc = calculateLoanInterest(
    parseFloat(amountStr) || 0,
    parseInt(durationStr) || 1,
    interestModel,
    parseFloat(customRateStr) || 12
  );

  const handleIssueLoan = async () => {
    if (!selectedUser) {
      alert('⚠️ Please select a registered borrower first!');
      return;
    }

    const principal = parseFloat(amountStr) || 10000;
    const duration = parseInt(durationStr) || 6;
    const borrowerUid = selectedUser.id || selectedUser.uid;

    if (!borrowerUid) {
      alert('⚠️ Invalid borrower ID! Please select a valid registered borrower.');
      return;
    }

    setIsSubmitting(true);

    const loanId = `LN-${Date.now()}`;
    const startDate = new Date().toISOString().split('T')[0];
    const endDate = new Date(Date.now() + duration * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const newLoan: Loan = {
      id: loanId,
      loanId,
      userId: borrowerUid,
      borrowerId: borrowerUid,
      customerName: selectedUser.username,
      borrowerUsername: selectedUser.username,
      borrowerEmail: selectedUser.email || '',
      customerPhone: selectedUser.phone || '',
      borrowerPhone: selectedUser.phone || '',
      amount: principal,
      loanAmount: principal,
      durationMonths: duration,
      loanDuration: duration,
      interestModel,
      interestType: interestModel,
      customInterestRate: parseFloat(customRateStr) || 12,
      interestAmount: calc.totalInterest,
      monthlyPayment: calc.monthlyPayment,
      monthlyAmount: calc.monthlyPayment,
      totalAmount: calc.totalAmount,
      paidAmount: 0,
      remainingBalance: calc.totalAmount,
      fineAmount: 0,
      startDate,
      endDate,
      dueDate,
      status: 'active',
      loanStatus: 'active',
      createdByAdminId: 'admin_master',
      createdAt: startDate,
      updatedAt: new Date().toISOString(),
    };

    const initialPayment: Payment = {
      id: `PAY-${Date.now()}`,
      paymentId: `PAY-${Date.now()}`,
      loanId: newLoan.id,
      userId: borrowerUid,
      borrowerId: borrowerUid,
      customerName: newLoan.customerName,
      borrowerUsername: newLoan.customerName,
      amount: newLoan.monthlyPayment,
      dueDate,
      paymentMode: 'Pending',
      paymentMethod: 'Pending',
      status: 'pending',
      paymentStatus: 'pending',
      createdAt: new Date().toISOString(),
    };

    dispatch(addLoan(newLoan));
    dispatch(addPayment(initialPayment));

    try {
      await FirebaseService.saveLoan(newLoan);
      await FirebaseService.savePayment(initialPayment);
    } catch (err) {
      console.error('Error saving loan to Firebase:', err);
    } finally {
      setIsSubmitting(false);
    }

    alert(`✅ Loan contract of ₹${principal.toLocaleString('en-IN')} successfully created for ${selectedUser.username}!`);
    navigation.navigate('AdminDashboardTab');
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="CreateLoan"
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Issue New Loan Contract</Text>
            <Text style={styles.headerSubtitle}>Assign microfinance loan to a registered borrower</Text>
          </View>
          <View style={{ width: 24 }} />
        </View>

        <Card style={styles.card}>
          <Card.Content>
            {/* Borrower Selection */}
            <Text style={styles.stepTitle}>1. Select Registered Borrower</Text>

            {registeredBorrowers.length === 0 ? (
              <View style={styles.noBorrowersBox}>
                <Text style={{ color: '#b45309', fontWeight: 'bold', fontSize: 13 }}>
                  ⚠️ No Registered Borrowers Found
                </Text>
                <Text style={{ color: '#78350f', fontSize: 12, marginTop: 4 }}>
                  Only borrowers who register in the Borrower Portal appear here.
                </Text>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                {registeredBorrowers.map((u) => (
                  <Button
                    key={u.id}
                    mode={selectedUser?.id === u.id ? 'contained' : 'outlined'}
                    style={{ marginRight: 8, borderRadius: 20 }}
                    buttonColor={selectedUser?.id === u.id ? '#312e81' : undefined}
                    textColor={selectedUser?.id === u.id ? '#ffffff' : '#312e81'}
                    onPress={() => setSelectedUser(u)}
                  >
                    {u.username} {u.phone ? `(${u.phone})` : ''}
                  </Button>
                ))}
              </ScrollView>
            )}

            {/* Principal & Duration */}
            <Text style={styles.stepTitle}>2. Loan Amount & Duration</Text>
            <TextInput
              label="Principal Loan Amount (₹) *"
              value={amountStr}
              onChangeText={setAmountStr}
              keyboardType="numeric"
              mode="outlined"
              style={styles.input}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
            />

            <TextInput
              label="Duration (Months) *"
              value={durationStr}
              onChangeText={setDurationStr}
              keyboardType="numeric"
              mode="outlined"
              style={styles.input}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
            />

            {/* Interest Model Selector */}
            <Text style={styles.stepTitle}>3. Interest Calculation Scheme</Text>
            <SegmentedButtons
              value={interestModel}
              onValueChange={(val) => setInterestModel(val as InterestModel)}
              buttons={[
                { value: '30_per_1000', label: '₹30/1k' },
                { value: '50_per_1000', label: '₹50/1k' },
                { value: 'simple', label: 'Simple' },
                { value: 'compound', label: 'Comp' },
                { value: 'custom', label: 'Custom' },
              ]}
              style={{ marginBottom: 16 }}
            />

            {(interestModel === 'simple' || interestModel === 'compound' || interestModel === 'custom') && (
              <TextInput
                label="Interest Rate (% Per Annum)"
                value={customRateStr}
                onChangeText={setCustomRateStr}
                keyboardType="numeric"
                mode="outlined"
                style={styles.input}
                outlineColor="#cbd5e1"
                activeOutlineColor="#312e81"
              />
            )}

            {/* Live Calculation Preview */}
            <Card style={styles.calcPreviewCard}>
              <Card.Content>
                <Text style={{ fontWeight: 'bold', fontSize: 15, color: '#0f172a' }}>
                  Total Interest: ₹{calc.totalInterest.toLocaleString('en-IN')}
                </Text>
                <Text style={{ fontWeight: 'bold', fontSize: 18, color: '#16a34a', marginTop: 2 }}>
                  Total Receivable: ₹{calc.totalAmount.toLocaleString('en-IN')}
                </Text>
                <Text style={{ fontWeight: 'bold', fontSize: 16, color: '#0284c7', marginTop: 2 }}>
                  Monthly EMI: ₹{calc.monthlyPayment.toLocaleString('en-IN')} / month
                </Text>
              </Card.Content>
            </Card>

            <Button
              mode="contained"
              icon="cash-check"
              buttonColor="#312e81"
              disabled={!selectedUser || isSubmitting}
              loading={isSubmitting}
              onPress={handleIssueLoan}
              style={{ paddingVertical: 6, borderRadius: 10, marginTop: 8 }}
            >
              Generate & Assign Loan Contract
            </Button>
          </Card.Content>
        </Card>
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
  },
  stepTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 6,
    fontSize: 14,
    color: '#1e293b',
  },
  input: {
    marginBottom: 12,
    backgroundColor: '#ffffff',
  },
  noBorrowersBox: {
    backgroundColor: '#fef3c7',
    borderColor: '#fde68a',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  calcPreviewCard: {
    backgroundColor: '#f8fafc',
    marginBottom: 16,
    borderRadius: 12,
    borderColor: '#e2e8f0',
    borderWidth: 1,
  },
});
