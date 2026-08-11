import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Image, TouchableOpacity, Linking } from 'react-native';
import { Text, Card, Button, SegmentedButtons, Surface, useTheme, Snackbar, TextInput, Chip } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { addPayment } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { Payment } from '../../types';
import AnimatedSidebar from '../../components/AnimatedSidebar';
import ImagePickerUploader from '../../components/ImagePickerUploader';

export default function QRPaymentScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const currentUser = useSelector((state: RootState) => state.auth.currentUser);
  const { loans, payments, paymentSettings } = useSelector((state: RootState) => state.thandal);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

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

  const pendingPayment =
    myPayments.find((p) => p.status === 'pending' || p.paymentStatus === 'pending') ||
    (activeLoan
      ? {
          id: `PAY-${Date.now()}`,
          paymentId: `PAY-${Date.now()}`,
          loanId: activeLoan.id,
          userId: currentUser?.id || '',
          borrowerId: currentUser?.id || '',
          customerName: currentUser?.username || 'Borrower',
          borrowerUsername: currentUser?.username || 'Borrower',
          amount: activeLoan.monthlyPayment,
          dueDate: activeLoan.endDate || 'This Month',
          paymentMode: 'UPI' as const,
          paymentMethod: 'UPI' as const,
          status: 'pending' as const,
          paymentStatus: 'pending' as const,
        }
      : null);

  const [payMode, setPayMode] = useState<'UPI' | 'Cash' | 'Bank Transfer'>('UPI');

  // Input States
  const [upiTxnId, setUpiTxnId] = useState('');
  const [cashRemarks, setCashRemarks] = useState('');
  const [bankRefNo, setBankRefNo] = useState('');

  // Uploaded Photo Proof URLs from Firebase Storage
  const [uploadedUpiProofUrl, setUploadedUpiProofUrl] = useState<string>('');
  const [uploadedCashProofUrl, setUploadedCashProofUrl] = useState<string>('');
  const [uploadedBankProofUrl, setUploadedBankProofUrl] = useState<string>('');

  const [snackbar, setSnackbar] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenUpiApp = () => {
    const cleanUpi = paymentSettings.adminUpiId || '8668109481@axl';
    const amount = pendingPayment ? pendingPayment.amount : 500;
    const upiUrl = `upi://pay?pa=${encodeURIComponent(cleanUpi)}&pn=${encodeURIComponent(paymentSettings.adminUpiName || 'Thamizhprabha')}&am=${amount}&cu=INR`;
    Linking.openURL(upiUrl).catch(() => {
      alert(`Please copy UPI ID (${cleanUpi}) and make payment in your UPI app.`);
    });
  };

  // Submit button validation logic
  const isUpiValid = upiTxnId.trim().length >= 4 && uploadedUpiProofUrl.length > 0;
  const isCashValid = uploadedCashProofUrl.length > 0;
  const isBankValid = (bankRefNo.trim().length >= 4 || uploadedBankProofUrl.length > 0) && uploadedBankProofUrl.length > 0;

  const isSubmitDisabled =
    !pendingPayment ||
    isSubmitting ||
    (payMode === 'UPI' && !isUpiValid) ||
    (payMode === 'Cash' && !isCashValid) ||
    (payMode === 'Bank Transfer' && !isBankValid);

  const handleConfirmPay = async () => {
    if (!pendingPayment || !currentUser) return;

    if (payMode === 'UPI') {
      if (!upiTxnId.trim()) {
        setErrorMessage('⚠️ Please enter your UPI Transaction ID / UTR Number before submitting!');
        return;
      }
      if (!uploadedUpiProofUrl) {
        setErrorMessage('⚠️ Please attach your UPI Payment Screenshot from Gallery and wait for upload!');
        return;
      }
    }

    if (payMode === 'Cash') {
      if (!uploadedCashProofUrl) {
        setErrorMessage('⚠️ Cash payment requires selecting and uploading Cash Handover Photo / Paper Receipt!');
        return;
      }
    }

    if (payMode === 'Bank Transfer') {
      if (!uploadedBankProofUrl) {
        setErrorMessage('⚠️ Bank transfer payment requires selecting and uploading Bank Receipt / Transfer Slip!');
        return;
      }
    }

    setErrorMessage('');
    setIsSubmitting(true);

    const paymentId = `PAY-${Date.now()}`;
    const borrowerUid = currentUser.id || currentUser.uid || '';
    const activeReceiptProof =
      payMode === 'UPI'
        ? uploadedUpiProofUrl
        : payMode === 'Cash'
        ? uploadedCashProofUrl
        : uploadedBankProofUrl;

    const newPayment: Payment = {
      id: paymentId,
      paymentId,
      loanId: pendingPayment.loanId,
      userId: borrowerUid,
      borrowerId: borrowerUid,
      customerName: currentUser.username,
      borrowerUsername: currentUser.username,
      amount: pendingPayment.amount,
      dueDate: pendingPayment.dueDate,
      paymentMode: payMode,
      paymentMethod: payMode,
      transactionId: payMode === 'UPI' ? upiTxnId.trim() : payMode === 'Bank Transfer' ? bankRefNo.trim() : (cashRemarks.trim() || 'Cash Handover'),
      receiptImage: activeReceiptProof,
      status: 'pending',
      paymentStatus: 'pending',
      createdAt: new Date().toISOString(),
    };

    dispatch(addPayment(newPayment));

    try {
      await FirebaseService.submitPayment(newPayment);
      setSnackbar(true);
      setTimeout(() => {
        navigation.navigate('DigitalSeatTab');
      }, 1500);
    } catch (e) {
      console.error('Error submitting payment:', e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const borrowerUid = currentUser?.id || currentUser?.uid || 'borrower';
  const paymentRefId = pendingPayment?.id || `PAY-${Date.now()}`;

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Payment"
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>📱 UPI QR & EMI Payment</Text>
            <Text style={styles.headerSubtitle}>Real-time payment gateway connected to Admin</Text>
          </View>
          <View style={{ width: 24 }} />
        </View>

        {pendingPayment ? (
          <Card style={styles.card}>
            <Card.Content style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '600' }}>Current Due Amount</Text>
              <Text style={{ fontSize: 34, fontWeight: 'bold', color: '#0f172a', marginVertical: 4 }}>
                ₹{pendingPayment.amount.toLocaleString('en-IN')}
              </Text>
              <Chip compact style={{ backgroundColor: '#e0e7ff', marginBottom: 14 }}>
                <Text style={{ fontSize: 11, color: '#312e81', fontWeight: 'bold' }}>
                  Borrower: {currentUser?.username || pendingPayment.customerName}
                </Text>
              </Chip>

              <Text style={styles.fieldLabelLeft}>Select Payment Method:</Text>

              <SegmentedButtons
                value={payMode}
                onValueChange={(val) => {
                  setPayMode(val as any);
                  setErrorMessage('');
                }}
                buttons={[
                  { value: 'UPI', label: '📱 PhonePe / UPI' },
                  { value: 'Cash', label: '💵 Hand Cash' },
                  { value: 'Bank Transfer', label: '🏦 Bank Transfer' },
                ]}
                style={{ marginBottom: 16, width: '100%' }}
              />

              {errorMessage ? (
                <Surface style={styles.errorBanner} elevation={1}>
                  <Text style={styles.errorBannerText}>{errorMessage}</Text>
                </Surface>
              ) : null}

              {/* ---------------- 1. PhonePe / UPI Mode ---------------- */}
              {payMode === 'UPI' && (
                <Surface style={styles.paymentDetailBox} elevation={2}>
                  <View style={styles.phonePeHeader}>
                    <Text style={{ color: '#5f259f', fontWeight: 'bold', fontSize: 18 }}>पे PhonePe / UPI</Text>
                    <Text style={{ color: '#15803d', fontSize: 11, fontWeight: 'bold' }}>✓ LIVE ADMIN QR</Text>
                  </View>

                  <Image
                    source={{ uri: paymentSettings.adminQrCodeUrl }}
                    style={{ width: 210, height: 210, marginVertical: 12, borderRadius: 12 }}
                    resizeMode="contain"
                  />

                  <View style={styles.upiBadge}>
                    <Text style={{ color: '#1e293b', fontSize: 14, fontWeight: 'bold' }}>
                      UPI ID: {paymentSettings.adminUpiId}
                    </Text>
                    <TouchableOpacity onPress={() => alert(`Copied UPI ID: ${paymentSettings.adminUpiId}`)}>
                      <Text style={{ fontSize: 16, marginLeft: 8 }}>📋</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={{ fontSize: 12, color: '#64748b', marginTop: 4, marginBottom: 12 }}>
                    Merchant: {paymentSettings.adminUpiName}
                  </Text>

                  <Button
                    mode="contained"
                    buttonColor="#5f259f"
                    icon="open-in-app"
                    style={{ width: '100%', marginBottom: 12, borderRadius: 10 }}
                    onPress={handleOpenUpiApp}
                  >
                    Open UPI App to Pay (₹{pendingPayment.amount})
                  </Button>

                  <TextInput
                    label="Enter UPI Transaction ID / UTR Number *"
                    value={upiTxnId}
                    onChangeText={setUpiTxnId}
                    mode="outlined"
                    placeholder="e.g. 421988102938 (12 Digits)"
                    keyboardType="number-pad"
                    left={<TextInput.Icon icon="pound" />}
                    style={{ width: '100%', marginBottom: 6, backgroundColor: '#ffffff' }}
                    outlineColor="#cbd5e1"
                    activeOutlineColor="#4338ca"
                  />

                  {/* Real Device Gallery Image Picker for UPI Screenshot */}
                  <View style={{ width: '100%', marginTop: 6 }}>
                    <Text style={styles.inputInnerLabel}>Attach UPI Payment Screenshot (Required) *</Text>
                    <ImagePickerUploader
                      label="Select UPI Screenshot from Gallery"
                      storagePath={`paymentProofs/${borrowerUid}/${paymentRefId}/upi-screenshot.jpg`}
                      currentImageUrl={uploadedUpiProofUrl}
                      onUploadSuccess={(url) => {
                        setUploadedUpiProofUrl(url);
                        setErrorMessage('');
                      }}
                      onRemove={() => setUploadedUpiProofUrl('')}
                      buttonColor="#5f259f"
                      required
                    />
                  </View>
                </Surface>
              )}

              {/* ---------------- 2. Hand Cash Mode ---------------- */}
              {payMode === 'Cash' && (
                <Surface style={styles.paymentDetailBox} elevation={2}>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ fontSize: 44, marginBottom: 4 }}>💵</Text>
                    <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#166534' }}>
                      Direct Hand Cash Payment
                    </Text>
                    <Text style={{ fontSize: 12, color: '#64748b', textAlign: 'center', marginTop: 4 }}>
                      Handover ₹{pendingPayment.amount} cash directly to Admin ({paymentSettings.adminUpiName})
                    </Text>
                  </View>

                  <TextInput
                    label="Cash Payment Remarks / Collector Name"
                    value={cashRemarks}
                    onChangeText={setCashRemarks}
                    mode="outlined"
                    placeholder="e.g. Paid cash directly to Thamizhprabha"
                    style={{ width: '100%', marginVertical: 10, backgroundColor: '#ffffff' }}
                  />

                  {/* Real Device Gallery Image Picker for Cash Photo Proof */}
                  <View style={{ width: '100%', marginTop: 4 }}>
                    <Text style={styles.inputInnerLabel}>Upload Cash Handover Photo / Paper Slip *</Text>
                    <ImagePickerUploader
                      label="Select Cash Photo from Gallery"
                      storagePath={`paymentProofs/${borrowerUid}/${paymentRefId}/cash-receipt.jpg`}
                      currentImageUrl={uploadedCashProofUrl}
                      onUploadSuccess={(url) => {
                        setUploadedCashProofUrl(url);
                        setErrorMessage('');
                      }}
                      onRemove={() => setUploadedCashProofUrl('')}
                      buttonColor="#16a34a"
                      required
                    />
                  </View>
                </Surface>
              )}

              {/* ---------------- 3. Bank Transfer Mode ---------------- */}
              {payMode === 'Bank Transfer' && (
                <Surface style={styles.paymentDetailBox} elevation={2}>
                  <View style={{ alignItems: 'center', marginBottom: 8 }}>
                    <Text style={{ fontSize: 36 }}>🏦</Text>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1e3a8a' }}>
                      Admin Bank Transfer Details
                    </Text>
                  </View>

                  <View style={styles.bankDetailCard}>
                    <View style={styles.bankRow}>
                      <Text style={styles.bankLabel}>Bank Name:</Text>
                      <Text style={styles.bankVal}>State Bank of India (SBI)</Text>
                    </View>
                    <View style={styles.bankRow}>
                      <Text style={styles.bankLabel}>Account Holder:</Text>
                      <Text style={styles.bankVal}>{paymentSettings.adminUpiName}</Text>
                    </View>
                    <View style={styles.bankRow}>
                      <Text style={styles.bankLabel}>Account Number:</Text>
                      <Text style={[styles.bankVal, { color: '#1e40af', fontWeight: 'bold' }]}>39882201948</Text>
                    </View>
                    <View style={styles.bankRow}>
                      <Text style={styles.bankLabel}>IFSC Code:</Text>
                      <Text style={[styles.bankVal, { color: '#1e40af', fontWeight: 'bold' }]}>SBIN0001420</Text>
                    </View>
                  </View>

                  <TextInput
                    label="Bank Transaction Ref / UTR Number *"
                    value={bankRefNo}
                    onChangeText={setBankRefNo}
                    mode="outlined"
                    placeholder="e.g. UTR123456789"
                    style={{ width: '100%', marginVertical: 8, backgroundColor: '#ffffff' }}
                  />

                  {/* Real Device Gallery Image Picker for Bank Slip */}
                  <View style={{ width: '100%', marginTop: 4 }}>
                    <Text style={styles.inputInnerLabel}>Upload Bank Transfer Slip / Receipt *</Text>
                    <ImagePickerUploader
                      label="Select Bank Slip from Gallery"
                      storagePath={`paymentProofs/${borrowerUid}/${paymentRefId}/bank-slip.jpg`}
                      currentImageUrl={uploadedBankProofUrl}
                      onUploadSuccess={(url) => {
                        setUploadedBankProofUrl(url);
                        setErrorMessage('');
                      }}
                      onRemove={() => setUploadedBankProofUrl('')}
                      buttonColor="#1e40af"
                      required
                    />
                  </View>
                </Surface>
              )}

              {/* Submit Payment Button with dynamic enablement */}
              <Button
                mode="contained"
                buttonColor="#4338ca"
                icon="cash-check"
                loading={isSubmitting}
                disabled={isSubmitDisabled}
                style={{ width: '100%', paddingVertical: 6, marginTop: 14, borderRadius: 10 }}
                onPress={handleConfirmPay}
              >
                {isSubmitting
                  ? 'Submitting Payment...'
                  : isSubmitDisabled
                  ? 'Complete Required Fields & Attach Photo'
                  : `Submit ${payMode} Payment for Admin Approval`}
              </Button>
            </Card.Content>
          </Card>
        ) : (
          <Card style={styles.card}>
            <Card.Content style={{ alignItems: 'center', paddingVertical: 32 }}>
              <Text style={{ fontSize: 40, marginBottom: 8 }}>✅</Text>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#16a34a' }}>
                No Pending Dues!
              </Text>
              <Text style={{ color: '#64748b', textAlign: 'center', marginTop: 4 }}>
                All your payments are up to date. You can view your verified Digital Thandal Seat receipts in the Seats tab.
              </Text>
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      <Snackbar visible={snackbar} onDismiss={() => setSnackbar(false)} duration={3000}>
        UPI payment submitted successfully and is waiting for Admin verification.
      </Snackbar>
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
  fieldLabelLeft: {
    fontSize: 13,
    color: '#475569',
    marginBottom: 8,
    alignSelf: 'flex-start',
    fontWeight: 'bold',
  },
  inputInnerLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#334155',
    marginBottom: 4,
  },
  errorBanner: {
    width: '100%',
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    marginBottom: 12,
  },
  errorBannerText: {
    color: '#dc2626',
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  paymentDetailBox: {
    marginVertical: 10,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    width: '100%',
    alignItems: 'center',
  },
  phonePeHeader: {
    alignItems: 'center',
  },
  upiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    marginTop: 4,
  },
  bankDetailCard: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    width: '100%',
    marginVertical: 8,
  },
  bankRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  bankLabel: {
    fontSize: 12,
    color: '#475569',
  },
  bankVal: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1e293b',
  },
});
