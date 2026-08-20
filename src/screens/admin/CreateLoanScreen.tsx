import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Text, Card, Button, TextInput, SegmentedButtons, useTheme, Chip, Surface, Divider } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { addLoan, addPayment } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { calculateLoanInterest } from '../../utils/interestCalculator';
import {
  InterestModel,
  Loan,
  Payment,
  User,
  CompoundingFrequency,
  InterestRateType,
  InterestDeductionType,
} from '../../types';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function CreateLoanScreen({ navigation, route }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const allUsers = useSelector((state: RootState) => state.thandal.users);
  const currentUser = useSelector((state: RootState) => state.auth.currentUser);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // STRICTLY only include registered active borrowers
  const registeredBorrowers = allUsers.filter(
    (u) =>
      (u.role || 'borrower').toLowerCase() !== 'admin' &&
      u.id !== 'user_1' &&
      u.accountStatus !== 'inactive' &&
      u.status !== 'inactive' &&
      u.isActive !== false
  );

  const paramBorrowerId = route?.params?.selectedBorrowerId;

  const [selectedUser, setSelectedUser] = useState<User | null>(() => {
    if (paramBorrowerId) {
      const found = registeredBorrowers.find((u) => u.id === paramBorrowerId || u.uid === paramBorrowerId);
      if (found) return found;
    }
    return registeredBorrowers[0] || null;
  });

  // Loan Configuration State
  const [amountStr, setAmountStr] = useState('50000');
  const [durationStr, setDurationStr] = useState('10');
  const [interestModel, setInterestModel] = useState<InterestModel>('30_per_1000');
  
  // Rate & Mode Options
  const [rateType, setRateType] = useState<InterestRateType>('per_month');
  const [customRateStr, setCustomRateStr] = useState('2');
  const [compoundingFrequency, setCompoundingFrequency] = useState<CompoundingFrequency>('monthly');
  const [customCalculationMode, setCustomCalculationMode] = useState<'percentage' | 'flat_amount'>('percentage');
  const [customFlatAmountStr, setCustomFlatAmountStr] = useState('5000');
  const [interestDeductionType, setInterestDeductionType] = useState<InterestDeductionType>('monthly_emi');
  const [showAmortization, setShowAmortization] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (paramBorrowerId) {
      const found = registeredBorrowers.find((u) => u.id === paramBorrowerId || u.uid === paramBorrowerId);
      if (found) {
        setSelectedUser(found);
        return;
      }
    }

    if (registeredBorrowers.length > 0) {
      if (!selectedUser || !registeredBorrowers.some((u) => u.id === selectedUser.id)) {
        setSelectedUser(registeredBorrowers[0]);
      }
    } else {
      setSelectedUser(null);
    }
  }, [paramBorrowerId, registeredBorrowers]);

  // Set intelligent defaults when switching interest models
  const handleModelChange = (newModel: InterestModel) => {
    setInterestModel(newModel);
    setErrorMessage('');
    if (newModel === 'simple') {
      setRateType('per_month');
      setCustomRateStr('2'); // 2% per month / 2 rupee vaddi
    } else if (newModel === 'compound') {
      setRateType('per_annum');
      setCustomRateStr('14'); // 14% p.a.
      setCompoundingFrequency('monthly');
    } else if (newModel === 'custom') {
      setCustomCalculationMode('percentage');
      setRateType('per_month');
      setCustomRateStr('3');
    }
  };

  const parsedPrincipal = parseFloat(amountStr) || 0;
  const parsedDuration = parseInt(durationStr) || 1;
  const parsedRate = parseFloat(customRateStr) || 0;
  const parsedFlatAmount = parseFloat(customFlatAmountStr) || 0;

  const calc = calculateLoanInterest(
    parsedPrincipal,
    parsedDuration,
    interestModel,
    {
      customRate: parsedRate,
      rateType,
      compoundingFrequency,
      customCalculationMode,
      customFlatAmount: parsedFlatAmount,
      interestDeductionType,
    }
  );

  const handleIssueLoan = async () => {
    setErrorMessage('');

    if (!selectedUser) {
      setErrorMessage('⚠️ Please select a registered active borrower first!');
      return;
    }

    if (parsedPrincipal <= 0) {
      setErrorMessage('⚠️ Please enter a valid principal loan amount greater than 0.');
      return;
    }

    if (parsedDuration <= 0) {
      setErrorMessage('⚠️ Please enter a valid loan duration in months (e.g. 6, 10 or 12).');
      return;
    }

    const borrowerUid = selectedUser.id || selectedUser.uid;
    if (!borrowerUid) {
      setErrorMessage('⚠️ Selected borrower does not have a valid Firebase UID.');
      return;
    }

    setIsSubmitting(true);

    const loanId = `LN-${Date.now()}`;
    const startDate = new Date().toISOString().split('T')[0];
    const endDate = new Date(Date.now() + parsedDuration * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const currentAdminUid = currentUser?.id || currentUser?.uid || 'admin_master';

    const newLoan: Loan = {
      id: loanId,
      loanId,
      adminId: currentAdminUid,
      borrowerId: borrowerUid,
      userId: borrowerUid,
      customerName: selectedUser.username,
      borrowerUsername: selectedUser.username,
      borrowerEmail: selectedUser.email || '',
      customerPhone: selectedUser.phone || '',
      borrowerPhone: selectedUser.phone || '',
      amount: parsedPrincipal,
      loanAmount: parsedPrincipal,
      durationMonths: parsedDuration,
      loanDuration: parsedDuration,
      interestModel,
      interestType: interestModel,
      customInterestRate: parsedRate,
      interestRate: parsedRate,
      rateType,
      compoundingFrequency: interestModel === 'compound' ? compoundingFrequency : undefined,
      interestDeductionType,
      netDisbursedAmount: calc.netDisbursedAmount,
      formulaBreakdown: calc.formulaBreakdown,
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
      createdByAdminId: currentAdminUid,
      createdAt: startDate,
      updatedAt: new Date().toISOString(),
    };

    const initialPayment: Payment = {
      id: `PAY-${Date.now()}`,
      paymentId: `PAY-${Date.now()}`,
      adminId: currentAdminUid,
      borrowerId: borrowerUid,
      userId: borrowerUid,
      loanId: newLoan.id,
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
      alert(
        `✅ Loan Contract Created!\n\nBorrower: ${selectedUser.username}\nPrincipal: ₹${parsedPrincipal.toLocaleString('en-IN')}\nScheme: ${calc.modelDisplayName}\nMonthly EMI: ₹${calc.monthlyPayment.toLocaleString('en-IN')}\nTotal Receivable: ₹${calc.totalAmount.toLocaleString('en-IN')}`
      );
      navigation.navigate('AdminDashboardTab');
    } catch (err) {
      console.error('Error saving loan to Firebase:', err);
      setErrorMessage('⚠️ Failed to save loan in Firebase. Please check your connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.mainWrapper}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="CreateLoan"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Mobile Header Bar */}
        <View style={styles.topHeaderBar}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>➕ Issue Loan Contract</Text>
            <Text style={styles.headerSubtitle}>Multi-Scheme Interest Calculator & Assignment</Text>
          </View>
        </View>

        <Card style={styles.card}>
          <Card.Content style={{ padding: 14 }}>
            {/* Step 1: Borrower Selection */}
            <Text style={styles.stepTitle}>1. Select Registered Borrower *</Text>

            {registeredBorrowers.length === 0 ? (
              <View style={styles.noBorrowersBox}>
                <Text style={{ color: '#b45309', fontWeight: 'bold', fontSize: 13 }}>
                  ⚠️ No Active Registered Borrowers Found
                </Text>
                <Text style={{ color: '#78350f', fontSize: 11, marginTop: 2 }}>
                  Borrowers must register in the Borrower Portal before a loan contract can be assigned to them.
                </Text>
              </View>
            ) : (
              <View style={{ marginBottom: 12 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {registeredBorrowers.map((u) => {
                    const isSelected = selectedUser?.id === u.id;
                    return (
                      <Button
                        key={u.id}
                        mode={isSelected ? 'contained' : 'outlined'}
                        style={{ marginRight: 6, borderRadius: 16 }}
                        contentStyle={{ height: 36 }}
                        buttonColor={isSelected ? '#312e81' : undefined}
                        textColor={isSelected ? '#ffffff' : '#312e81'}
                        onPress={() => {
                          setSelectedUser(u);
                          setErrorMessage('');
                        }}
                      >
                        {u.username} {u.phone ? `(${u.phone})` : ''}
                      </Button>
                    );
                  })}
                </ScrollView>

                {selectedUser && (
                  <Surface style={styles.selectedBorrowerBanner} elevation={1}>
                    <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#15803d' }}>
                      ✓ Selected Borrower: {selectedUser.username}
                    </Text>
                    <Text style={{ fontSize: 10, color: '#64748b' }}>
                      UID: {selectedUser.id} • Phone: {selectedUser.phone || 'N/A'} • Email: {selectedUser.email || 'N/A'}
                    </Text>
                  </Surface>
                )}
              </View>
            )}

            {/* Step 2: Principal & Duration */}
            <Text style={styles.stepTitle}>2. Loan Principal & Duration *</Text>
            <TextInput
              label="Principal Loan Amount (₹) *"
              value={amountStr}
              onChangeText={(val) => {
                setAmountStr(val);
                setErrorMessage('');
              }}
              keyboardType="numeric"
              mode="outlined"
              style={styles.input}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
              left={<TextInput.Icon icon="currency-inr" />}
            />

            {/* Quick Amount Pills */}
            <View style={styles.pillsRow}>
              {[10000, 25000, 50000, 100000, 200000].map((amt) => (
                <TouchableOpacity
                  key={amt}
                  style={[styles.pill, parsedPrincipal === amt ? styles.pillActive : {}]}
                  onPress={() => setAmountStr(amt.toString())}
                >
                  <Text style={[styles.pillText, parsedPrincipal === amt ? styles.pillTextActive : {}]}>
                    ₹{(amt / 1000).toFixed(0)}k
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              label="Loan Duration (Months) *"
              value={durationStr}
              onChangeText={(val) => {
                setDurationStr(val);
                setErrorMessage('');
              }}
              keyboardType="numeric"
              mode="outlined"
              style={styles.input}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
              left={<TextInput.Icon icon="calendar-month" />}
            />

            {/* Quick Duration Pills */}
            <View style={styles.pillsRow}>
              {[3, 6, 10, 12, 24].map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.pill, parsedDuration === m ? styles.pillActive : {}]}
                  onPress={() => setDurationStr(m.toString())}
                >
                  <Text style={[styles.pillText, parsedDuration === m ? styles.pillTextActive : {}]}>
                    {m} Months
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Step 3: Interest Scheme Selector */}
            <Text style={styles.stepTitle}>3. Select Interest Scheme *</Text>
            <View style={styles.schemeGrid}>
              {[
                { id: '30_per_1000', label: '₹30/1k', sub: 'Thandal 3%/mo' },
                { id: '50_per_1000', label: '₹50/1k', sub: 'Thandal 5%/mo' },
                { id: 'simple', label: 'Simple', sub: 'தனி வட்டி' },
                { id: 'compound', label: 'Compound', sub: 'கூட்டு வட்டி' },
                { id: 'custom', label: 'Custom', sub: 'தனிப்பயன்' },
              ].map((item) => {
                const isSelected = interestModel === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.schemeCard, isSelected ? styles.schemeCardActive : {}]}
                    onPress={() => handleModelChange(item.id as InterestModel)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.schemeCardTitle, isSelected ? styles.schemeCardTitleActive : {}]}>
                      {item.label}
                    </Text>
                    <Text style={[styles.schemeCardSub, isSelected ? styles.schemeCardSubActive : {}]}>
                      {item.sub}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* ----------------- SPECIFIC SCHEME CONFIGURATION CONTROLS ----------------- */}

            {/* 1. SIMPLE INTEREST CONTROLS */}
            {interestModel === 'simple' && (
              <Surface style={styles.schemeConfigBox} elevation={1}>
                <Text style={styles.configHeader}>⚙️ Simple Interest Configuration</Text>
                
                {/* Rate Type Selector */}
                <Text style={styles.subLabel}>Rate Specification:</Text>
                <SegmentedButtons
                  value={rateType}
                  onValueChange={(val) => setRateType(val as InterestRateType)}
                  buttons={[
                    { value: 'per_month', label: '% Per Month (₹ வட்டி)' },
                    { value: 'per_annum', label: '% Per Annum (Annual)' },
                  ]}
                  style={{ marginBottom: 10 }}
                />

                <TextInput
                  label={rateType === 'per_month' ? 'Monthly Interest Rate (% / ₹ per ₹100)' : 'Annual Interest Rate (% p.a.)'}
                  value={customRateStr}
                  onChangeText={setCustomRateStr}
                  keyboardType="numeric"
                  mode="outlined"
                  style={styles.input}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                  left={<TextInput.Icon icon="percent" />}
                />

                {/* Quick Preset Buttons for Simple Interest */}
                <View style={styles.pillsRow}>
                  {rateType === 'per_month'
                    ? [1, 1.5, 2, 3, 5].map((r) => (
                        <TouchableOpacity
                          key={r}
                          style={[styles.pill, parsedRate === r ? styles.pillActive : {}]}
                          onPress={() => setCustomRateStr(r.toString())}
                        >
                          <Text style={[styles.pillText, parsedRate === r ? styles.pillTextActive : {}]}>
                            {r}% (₹{r} வட்டி)
                          </Text>
                        </TouchableOpacity>
                      ))
                    : [8, 12, 14, 18, 24].map((r) => (
                        <TouchableOpacity
                          key={r}
                          style={[styles.pill, parsedRate === r ? styles.pillActive : {}]}
                          onPress={() => setCustomRateStr(r.toString())}
                        >
                          <Text style={[styles.pillText, parsedRate === r ? styles.pillTextActive : {}]}>
                            {r}% p.a.
                          </Text>
                        </TouchableOpacity>
                      ))}
                </View>

                <Surface style={styles.infoBadge} elevation={0}>
                  <Text style={{ fontSize: 11, color: '#1e293b' }}>
                    💡 {rateType === 'per_month'
                      ? `At ${parsedRate}% per month: ₹${((parsedPrincipal * parsedRate) / 100).toFixed(0)} interest / month (${(parsedRate * 12).toFixed(0)}% p.a.)`
                      : `At ${parsedRate}% per annum: Monthly rate is ${(parsedRate / 12).toFixed(2)}% per month`}
                  </Text>
                </Surface>
              </Surface>
            )}

            {/* 2. COMPOUND INTEREST CONTROLS */}
            {interestModel === 'compound' && (
              <Surface style={styles.schemeConfigBox} elevation={1}>
                <Text style={styles.configHeader}>🔄 Compound Interest Configuration</Text>

                {/* Rate Type */}
                <Text style={styles.subLabel}>Rate Type:</Text>
                <SegmentedButtons
                  value={rateType}
                  onValueChange={(val) => setRateType(val as InterestRateType)}
                  buttons={[
                    { value: 'per_annum', label: 'Annual Rate (% p.a.)' },
                    { value: 'per_month', label: 'Monthly Rate (% p.m.)' },
                  ]}
                  style={{ marginBottom: 10 }}
                />

                <TextInput
                  label={rateType === 'per_annum' ? 'Annual Compounding Rate (% p.a.)' : 'Monthly Rate (% per month)'}
                  value={customRateStr}
                  onChangeText={setCustomRateStr}
                  keyboardType="numeric"
                  mode="outlined"
                  style={styles.input}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                  left={<TextInput.Icon icon="percent" />}
                />

                {/* Compounding Frequency */}
                <Text style={styles.subLabel}>Compounding Frequency (கூட்டுவட்டி காலமுறை):</Text>
                <SegmentedButtons
                  value={compoundingFrequency}
                  onValueChange={(val) => setCompoundingFrequency(val as CompoundingFrequency)}
                  buttons={[
                    { value: 'monthly', label: 'Monthly (12x)' },
                    { value: 'quarterly', label: 'Quarterly (4x)' },
                    { value: 'annually', label: 'Yearly (1x)' },
                  ]}
                  style={{ marginBottom: 10 }}
                />

                <Surface style={styles.infoBadge} elevation={0}>
                  <Text style={{ fontSize: 11, color: '#1e293b' }}>
                    📈 Compound Formula: A = P × (1 + r/n)^(n×t). Interest is recalculated on the growing balance every {compoundingFrequency} period.
                  </Text>
                </Surface>
              </Surface>
            )}

            {/* 3. CUSTOM SCHEME CONTROLS */}
            {interestModel === 'custom' && (
              <Surface style={styles.schemeConfigBox} elevation={1}>
                <Text style={styles.configHeader}>🛠️ Custom Lending Model</Text>

                {/* Calculation Mode */}
                <Text style={styles.subLabel}>Calculation Method:</Text>
                <SegmentedButtons
                  value={customCalculationMode}
                  onValueChange={(val) => setCustomCalculationMode(val as any)}
                  buttons={[
                    { value: 'percentage', label: '% Percentage Rate' },
                    { value: 'flat_amount', label: 'Fixed Flat ₹ Interest' },
                  ]}
                  style={{ marginBottom: 10 }}
                />

                {customCalculationMode === 'percentage' ? (
                  <>
                    <SegmentedButtons
                      value={rateType}
                      onValueChange={(val) => setRateType(val as InterestRateType)}
                      buttons={[
                        { value: 'per_month', label: '% Monthly' },
                        { value: 'per_annum', label: '% Annual' },
                      ]}
                      style={{ marginBottom: 10 }}
                    />
                    <TextInput
                      label={`Custom Interest Rate (${rateType === 'per_month' ? '% per month' : '% per annum'})`}
                      value={customRateStr}
                      onChangeText={setCustomRateStr}
                      keyboardType="numeric"
                      mode="outlined"
                      style={styles.input}
                      outlineColor="#cbd5e1"
                      activeOutlineColor="#312e81"
                    />
                  </>
                ) : (
                  <TextInput
                    label="Fixed Flat Total Interest Amount (₹) *"
                    value={customFlatAmountStr}
                    onChangeText={setCustomFlatAmountStr}
                    keyboardType="numeric"
                    mode="outlined"
                    style={styles.input}
                    outlineColor="#cbd5e1"
                    activeOutlineColor="#312e81"
                    left={<TextInput.Icon icon="currency-inr" />}
                  />
                )}

                {/* Upfront Interest Deduction Option */}
                <Text style={styles.subLabel}>Interest Deduction Mode (பிடித்தம்):</Text>
                <SegmentedButtons
                  value={interestDeductionType}
                  onValueChange={(val) => setInterestDeductionType(val as InterestDeductionType)}
                  buttons={[
                    { value: 'monthly_emi', label: 'Standard Monthly EMI' },
                    { value: 'upfront_deduction', label: 'Upfront Deduction (பிடித்தம்)' },
                  ]}
                  style={{ marginBottom: 6 }}
                />

                {interestDeductionType === 'upfront_deduction' && (
                  <Surface style={[styles.infoBadge, { backgroundColor: '#fef3c7' }]} elevation={0}>
                    <Text style={{ fontSize: 11, color: '#92400e', fontWeight: 'bold' }}>
                      ⚠️ Upfront Deduction Active: Interest of ₹{calc.totalInterest.toLocaleString('en-IN')} will be deducted beforehand. Borrower receives Net Cash of ₹{calc.netDisbursedAmount.toLocaleString('en-IN')}, and repays ₹{calc.monthlyPayment.toLocaleString('en-IN')}/month.
                    </Text>
                  </Surface>
                )}
              </Surface>
            )}

            {/* Step 4: Comprehensive Live Calculation Preview Card */}
            <Card style={styles.calcPreviewCard}>
              <Card.Title
                title="🧮 Live Loan Financial Simulation"
                subtitle={calc.modelDisplayName}
                titleStyle={{ fontWeight: 'bold', fontSize: 14, color: '#312e81' }}
                subtitleStyle={{ fontSize: 11, color: '#64748b' }}
              />
              <Card.Content style={{ paddingHorizontal: 12, paddingBottom: 12 }}>
                {/* 2x2 Primary KPI Matrix */}
                <View style={styles.calcGrid}>
                  <View style={styles.calcCell}>
                    <Text style={styles.calcLabel}>Disbursed Principal</Text>
                    <Text style={styles.calcVal}>₹{calc.principal.toLocaleString('en-IN')}</Text>
                  </View>

                  <View style={styles.calcCell}>
                    <Text style={styles.calcLabel}>Total Expected Interest</Text>
                    <Text style={[styles.calcVal, { color: '#16a34a' }]}>
                      +₹{calc.totalInterest.toLocaleString('en-IN')}
                    </Text>
                  </View>

                  <View style={styles.calcCell}>
                    <Text style={styles.calcLabel}>Total Receivable</Text>
                    <Text style={[styles.calcVal, { color: '#0f172a' }]}>
                      ₹{calc.totalAmount.toLocaleString('en-IN')}
                    </Text>
                  </View>

                  <View style={styles.calcCell}>
                    <Text style={styles.calcLabel}>Monthly Installment (EMI)</Text>
                    <Text style={[styles.calcVal, { color: '#312e81' }]}>
                      ₹{calc.monthlyPayment.toLocaleString('en-IN')} / mo
                    </Text>
                  </View>
                </View>

                {/* Additional Financial Metrics */}
                <Surface style={styles.metricsBar} elevation={0}>
                  <View style={styles.metricRow}>
                    <Text style={styles.mLabel}>Duration:</Text>
                    <Text style={styles.mVal}>{calc.months} Months ({calc.months * 30} Days)</Text>
                  </View>
                  <View style={styles.metricRow}>
                    <Text style={styles.mLabel}>Daily Installment Equiv:</Text>
                    <Text style={[styles.mVal, { color: '#0284c7' }]}>~₹{calc.dailyPaymentEstimate.toLocaleString('en-IN')} / day</Text>
                  </View>
                  <View style={styles.metricRow}>
                    <Text style={styles.mLabel}>Effective Rate:</Text>
                    <Text style={styles.mVal}>{calc.effectiveMonthlyRate}% / month ({calc.effectiveAnnualRate}% p.a.)</Text>
                  </View>
                  {calc.interestDeductionType === 'upfront_deduction' && (
                    <View style={styles.metricRow}>
                      <Text style={styles.mLabel}>Net Cash Disbursal:</Text>
                      <Text style={[styles.mVal, { color: '#d97706', fontWeight: 'bold' }]}>
                        ₹{calc.netDisbursedAmount.toLocaleString('en-IN')}
                      </Text>
                    </View>
                  )}
                </Surface>

                {/* Mathematical Formula Breakdown */}
                <Text style={styles.formulaText}>
                  📐 {calc.formulaBreakdown}
                </Text>

                {/* Toggle Amortization Schedule */}
                <TouchableOpacity
                  onPress={() => setShowAmortization(!showAmortization)}
                  style={styles.scheduleToggleBtn}
                >
                  <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#312e81' }}>
                    {showAmortization ? '▲ Hide Repayment Schedule' : '▼ View Month-by-Month Amortization'}
                  </Text>
                </TouchableOpacity>

                {showAmortization && calc.amortizationSchedule && (
                  <View style={styles.amortizationBox}>
                    <View style={styles.tableHeader}>
                      <Text style={[styles.th, { flex: 0.8 }]}>Mo</Text>
                      <Text style={[styles.th, { flex: 1.4 }]}>EMI</Text>
                      <Text style={[styles.th, { flex: 1.4 }]}>Principal</Text>
                      <Text style={[styles.th, { flex: 1.4 }]}>Interest</Text>
                      <Text style={[styles.th, { flex: 1.8 }]}>Balance</Text>
                    </View>
                    {calc.amortizationSchedule.map((row) => (
                      <View key={row.month} style={styles.tableRow}>
                        <Text style={[styles.td, { flex: 0.8, fontWeight: 'bold' }]}>#{row.month}</Text>
                        <Text style={[styles.td, { flex: 1.4, color: '#312e81', fontWeight: 'bold' }]}>
                          ₹{row.installment.toLocaleString('en-IN')}
                        </Text>
                        <Text style={[styles.td, { flex: 1.4 }]}>₹{row.principalPortion.toLocaleString('en-IN')}</Text>
                        <Text style={[styles.td, { flex: 1.4, color: '#16a34a' }]}>
                          ₹{row.interestPortion.toLocaleString('en-IN')}
                        </Text>
                        <Text style={[styles.td, { flex: 1.8, color: '#dc2626' }]}>
                          ₹{row.closingBalance.toLocaleString('en-IN')}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </Card.Content>
            </Card>

            {errorMessage ? (
              <Surface style={styles.errorBox} elevation={1}>
                <Text style={{ color: '#dc2626', fontSize: 12, fontWeight: 'bold', textAlign: 'center' }}>
                  {errorMessage}
                </Text>
              </Surface>
            ) : null}

            <Button
              mode="contained"
              icon="cash-check"
              buttonColor="#312e81"
              disabled={!selectedUser || isSubmitting}
              loading={isSubmitting}
              onPress={handleIssueLoan}
              style={{ width: '100%', paddingVertical: 4, borderRadius: 10, marginTop: 4 }}
              contentStyle={{ height: 46 }}
            >
              {isSubmitting
                ? 'Assigning Loan...'
                : selectedUser
                ? `Issue Loan to ${selectedUser.username} (₹${calc.totalAmount.toLocaleString('en-IN')})`
                : 'Select Borrower to Assign'}
            </Button>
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
    maxWidth: 520,
    alignSelf: 'center',
    width: '100%',
    paddingBottom: 28,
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
    width: '100%',
  },
  stepTitle: {
    fontWeight: 'bold',
    marginBottom: 6,
    marginTop: 8,
    fontSize: 13,
    color: '#1e293b',
  },
  subLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#475569',
    marginBottom: 4,
  },
  input: {
    marginBottom: 8,
    backgroundColor: '#ffffff',
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  pillActive: {
    backgroundColor: '#312e81',
    borderColor: '#312e81',
  },
  pillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  pillTextActive: {
    color: '#ffffff',
  },
  schemeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  schemeCard: {
    flex: 1,
    minWidth: '30%',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  schemeCardActive: {
    backgroundColor: '#eef2ff',
    borderColor: '#4338ca',
  },
  schemeCardTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#334155',
  },
  schemeCardTitleActive: {
    color: '#312e81',
  },
  schemeCardSub: {
    fontSize: 9,
    color: '#64748b',
    marginTop: 1,
  },
  schemeCardSubActive: {
    color: '#4338ca',
    fontWeight: 'bold',
  },
  schemeConfigBox: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    marginBottom: 12,
  },
  configHeader: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#312e81',
    marginBottom: 8,
  },
  infoBadge: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#e0e7ff',
    marginTop: 4,
  },
  noBorrowersBox: {
    backgroundColor: '#fef3c7',
    borderColor: '#fde68a',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  selectedBorrowerBanner: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    marginTop: 6,
  },
  calcPreviewCard: {
    backgroundColor: '#ffffff',
    marginBottom: 12,
    borderRadius: 12,
    borderColor: '#c7d2fe',
    borderWidth: 1.5,
  },
  calcGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  calcCell: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#f8fafc',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  calcLabel: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  calcVal: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#0f172a',
    marginTop: 2,
  },
  metricsBar: {
    backgroundColor: '#f8fafc',
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 2,
  },
  mLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  mVal: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  formulaText: {
    fontSize: 10,
    color: '#475569',
    fontFamily: 'monospace',
    backgroundColor: '#f1f5f9',
    padding: 6,
    borderRadius: 6,
    marginBottom: 8,
  },
  scheduleToggleBtn: {
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#e0e7ff',
  },
  amortizationBox: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#312e81',
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  th: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#ffffff',
  },
  td: {
    fontSize: 9,
    textAlign: 'center',
    color: '#334155',
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5',
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    marginBottom: 10,
  },
});
