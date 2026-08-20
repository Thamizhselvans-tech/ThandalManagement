import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Image, TouchableOpacity, Linking, useWindowDimensions, Alert } from 'react-native';
import { Text, Card, Button, SegmentedButtons, Surface, useTheme, Snackbar, TextInput, Chip } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { addPayment, setAdminPaymentSettingsForAdmin } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { Payment, PaymentSettings } from '../../types';
import AnimatedSidebar from '../../components/AnimatedSidebar';
import ImagePickerUploader from '../../components/ImagePickerUploader';

export default function QRPaymentScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const currentUser = useSelector((state: RootState) => state.auth.currentUser);
  const { loans, payments, paymentSettings, paymentSettingsMap, selectedLoanId } = useSelector(
    (state: RootState) => state.thandal
  );

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const currentUserId = currentUser?.id || currentUser?.uid || '';
  const currentUsername = (currentUser?.username || '').trim().toLowerCase();

  const myLoans = loans.filter(
    (l) =>
      (l.borrowerId && (l.borrowerId === currentUserId || l.userId === currentUserId)) ||
      (l.userId && (l.userId === currentUserId || l.borrowerId === currentUserId)) ||
      (!l.userId &&
        !l.borrowerId &&
        l.customerName &&
        currentUsername &&
        l.customerName.toLowerCase() === currentUsername)
  );

  // 1. Identify selected or active loan
  const activeLoan =
    myLoans.find((l) => l.id === selectedLoanId) ||
    myLoans.find((l) => l.status === 'active') ||
    myLoans[0] ||
    null;

  // 2. Identify the Admin who owns this loan
  const lenderAdminId = activeLoan?.adminId || 'admin_master';

  // 3. Admin payment settings live state
  const [adminSettings, setAdminSettings] = useState<PaymentSettings>(
    paymentSettingsMap[lenderAdminId] || paymentSettings
  );

  useEffect(() => {
    if (lenderAdminId) {
      const unsub = FirebaseService.subscribeToPaymentSettings(lenderAdminId, (settings) => {
        if (settings) {
          setAdminSettings(settings);
          dispatch(setAdminPaymentSettingsForAdmin({ adminId: lenderAdminId, settings }));
        }
      });
      return () => {
        if (typeof unsub === 'function') unsub();
      };
    }
  }, [lenderAdminId]);

  const adminUpiId = adminSettings.upiId || adminSettings.adminUpiId || '8668109481@axl';
  const adminUpiName = adminSettings.adminUpiName || 'Merchant Admin';
  const adminQrCodeUrl =
    adminSettings.qrCodeUrl ||
    adminSettings.adminQrCodeUrl ||
    `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${encodeURIComponent(
      adminUpiId
    )}&pn=${encodeURIComponent(adminUpiName)}&cu=INR`;

  const [payMode, setPayMode] = useState<'UPI' | 'Cash' | 'Bank Transfer'>('UPI');
  const [amountStr, setAmountStr] = useState(
    activeLoan ? String(activeLoan.monthlyPayment || 1000) : '1000'
  );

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
    const amt = parseFloat(amountStr) || activeLoan?.monthlyPayment || 500;
    const upiUrl = `upi://pay?pa=${encodeURIComponent(adminUpiId)}&pn=${encodeURIComponent(
      adminUpiName
    )}&am=${amt}&cu=INR`;
    Linking.openURL(upiUrl).catch(() => {
      Alert.alert(
        'UPI App Launch',
        `Please open Google Pay, PhonePe, or Paytm and pay ₹${amt} to UPI ID: ${adminUpiId}`
      );
    });
  };

  const handleConfirmPay = async () => {
    if (!activeLoan || !currentUser) {
      setErrorMessage('⚠️ No active loan found.');
      return;
    }

    const payAmount = parseFloat(amountStr) || activeLoan.monthlyPayment;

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
        setErrorMessage('⚠️ Bank transfer requires selecting and uploading Bank Receipt / Transfer Slip!');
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
      adminId: lenderAdminId,
      borrowerId: borrowerUid,
      userId: borrowerUid,
      loanId: activeLoan.id,
      customerName: currentUser.username,
      borrowerUsername: currentUser.username,
      amount: payAmount,
      dueDate: activeLoan.dueDate || activeLoan.endDate,
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMode: payMode,
      paymentMethod: payMode,
      transactionId: payMode === 'UPI' ? upiTxnId.trim() : payMode === 'Bank Transfer' ? bankRefNo.trim() : 'CASH',
      receiptUrl: activeReceiptProof,
      status: 'pending',
      paymentStatus: 'pending',
      createdAt: new Date().toISOString(),
    };

    dispatch(addPayment(newPayment));

    try {
      await FirebaseService.submitPayment(newPayment);
      setSnackbar(true);
      setUpiTxnId('');
      setUploadedUpiProofUrl('');
      setUploadedCashProofUrl('');
      setUploadedBankProofUrl('');
      Alert.alert(
        'Payment Submitted',
        `✅ Payment of ₹${payAmount.toLocaleString('en-IN')} submitted to Admin for verification.\n\nYour Admin will verify this submission and issue your stamped Digital Thandal Seat.`
      );
      navigation.navigate('UserDashboardTab');
    } catch (err: any) {
      setErrorMessage(err.message || '⚠️ Failed to submit payment. Please try again.');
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
        activeNav="QRPayment"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Mobile Header Bar */}
        <View style={styles.topHeaderBar}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
            <Text style={{ fontSize: 24, color: '#4338ca', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>📱 UPI & QR Payment</Text>
            <Text style={styles.headerSubtitle}>
              Lender: {adminUpiName} (Admin ID: {lenderAdminId.slice(-6)})
            </Text>
          </View>
        </View>

        {/* Selected Loan Banner */}
        {activeLoan ? (
          <Surface style={styles.loanBanner} elevation={2}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#0f172a' }}>
                  Loan #{activeLoan.id}
                </Text>
                <Text style={{ fontSize: 11, color: '#64748b', marginTop: 1 }}>
                  Monthly EMI: ₹{activeLoan.monthlyPayment.toLocaleString('en-IN')} • Due:{' '}
                  {activeLoan.dueDate || activeLoan.endDate}
                </Text>
              </View>
              <Chip compact style={{ backgroundColor: '#e0e7ff' }}>
                <Text style={{ color: '#4338ca', fontSize: 10, fontWeight: 'bold' }}>
                  ₹{activeLoan.remainingBalance.toLocaleString('en-IN')} Rem.
                </Text>
              </Chip>
            </View>
          </Surface>
        ) : (
          <Card style={styles.card}>
            <Card.Content style={{ alignItems: 'center', padding: 16 }}>
              <Text style={{ color: '#dc2626', fontWeight: 'bold' }}>
                ⚠️ No active loan found. Please contact your lender.
              </Text>
            </Card.Content>
          </Card>
        )}

        {/* Payment Mode Selector */}
        <SegmentedButtons
          value={payMode}
          onValueChange={(val) => setPayMode(val as any)}
          buttons={[
            { value: 'UPI', label: '📱 UPI QR' },
            { value: 'Cash', label: '💵 Cash' },
            { value: 'Bank Transfer', label: '🏦 Bank' },
          ]}
          style={{ marginBottom: 12 }}
        />

        {/* ================= 1. UPI QR PAYMENT MODE ================= */}
        {payMode === 'UPI' && (
          <View>
            <Card style={styles.card}>
              <Card.Content style={{ alignItems: 'center', padding: 14 }}>
                <Text style={styles.qrCardTitle}>Scan Admin Merchant QR Code</Text>
                <Text style={styles.qrCardSub}>
                  Pay directly to Lender: <Text style={{ fontWeight: 'bold' }}>{adminUpiName}</Text>
                </Text>

                <Surface style={styles.qrSurface} elevation={3}>
                  <Image
                    source={{ uri: adminQrCodeUrl }}
                    style={styles.qrImage}
                    resizeMode="contain"
                  />
                </Surface>

                {/* VPA Tag */}
                <Surface style={styles.vpaPill} elevation={1}>
                  <Text style={styles.vpaLabel}>Admin UPI ID:</Text>
                  <Text style={styles.vpaValue}>{adminUpiId}</Text>
                </Surface>

                {/* Direct UPI App Intent Trigger */}
                <Button
                  mode="contained"
                  buttonColor="#16a34a"
                  icon="open-in-app"
                  style={styles.openUpiBtn}
                  contentStyle={{ height: 44 }}
                  onPress={handleOpenUpiApp}
                >
                  Pay with GPay / PhonePe / Paytm
                </Button>
              </Card.Content>
            </Card>

            {/* UPI Verification Submission Card */}
            <Card style={styles.card}>
              <Card.Title
                title="📝 Submit UPI Proof for Admin Approval"
                titleStyle={styles.cardTitle}
                subtitle="Admin will verify and issue your Digital Thandal Seat"
                subtitleStyle={styles.cardSub}
              />
              <Card.Content style={{ paddingHorizontal: 12 }}>
                <Text style={styles.inputLabel}>Payment Amount (₹) *</Text>
                <TextInput
                  value={amountStr}
                  onChangeText={setAmountStr}
                  keyboardType="numeric"
                  mode="outlined"
                  style={styles.inputField}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#4338ca"
                />

                <Text style={styles.inputLabel}>UPI 12-Digit Reference / UTR / Transaction ID *</Text>
                <TextInput
                  value={upiTxnId}
                  onChangeText={setUpiTxnId}
                  mode="outlined"
                  placeholder="e.g. 402918239012"
                  style={styles.inputField}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#4338ca"
                />

                <Text style={styles.inputLabel}>Attach Payment Screenshot (Required) *</Text>
                <ImagePickerUploader
                  label="Select UPI Screenshot from Gallery"
                  storagePath={`paymentProofs/${currentUserId}/upi_${Date.now()}.jpg`}
                  currentImageUrl={uploadedUpiProofUrl}
                  onUploadSuccess={(url) => setUploadedUpiProofUrl(url)}
                  onRemove={() => setUploadedUpiProofUrl('')}
                  buttonColor="#4338ca"
                />
              </Card.Content>
            </Card>
          </View>
        )}

        {/* ================= 2. CASH PAYMENT MODE ================= */}
        {payMode === 'Cash' && (
          <Card style={styles.card}>
            <Card.Title
              title="💵 Cash Handover Submission"
              titleStyle={styles.cardTitle}
              subtitle="Upload proof of cash handover to Admin"
              subtitleStyle={styles.cardSub}
            />
            <Card.Content style={{ paddingHorizontal: 12 }}>
              <Text style={styles.inputLabel}>Cash Amount Paid (₹) *</Text>
              <TextInput
                value={amountStr}
                onChangeText={setAmountStr}
                keyboardType="numeric"
                mode="outlined"
                style={styles.inputField}
                outlineColor="#cbd5e1"
                activeOutlineColor="#4338ca"
              />

              <Text style={styles.inputLabel}>Cash Handover Remarks (Optional)</Text>
              <TextInput
                value={cashRemarks}
                onChangeText={setCashRemarks}
                mode="outlined"
                placeholder="e.g. Paid in cash at shop"
                style={styles.inputField}
                outlineColor="#cbd5e1"
                activeOutlineColor="#4338ca"
              />

              <Text style={styles.inputLabel}>Attach Handover Photo / Paper Slip (Required) *</Text>
              <ImagePickerUploader
                label="Select Cash Slip Photo from Gallery"
                storagePath={`paymentProofs/${currentUserId}/cash_${Date.now()}.jpg`}
                currentImageUrl={uploadedCashProofUrl}
                onUploadSuccess={(url) => setUploadedCashProofUrl(url)}
                onRemove={() => setUploadedCashProofUrl('')}
                buttonColor="#4338ca"
              />
            </Card.Content>
          </Card>
        )}

        {/* ================= 3. BANK TRANSFER MODE ================= */}
        {payMode === 'Bank Transfer' && (
          <Card style={styles.card}>
            <Card.Title
              title="🏦 Bank Transfer / NEFT / IMPS"
              titleStyle={styles.cardTitle}
              subtitle="Upload bank transfer counterfoil"
              subtitleStyle={styles.cardSub}
            />
            <Card.Content style={{ paddingHorizontal: 12 }}>
              <Text style={styles.inputLabel}>Transfer Amount (₹) *</Text>
              <TextInput
                value={amountStr}
                onChangeText={setAmountStr}
                keyboardType="numeric"
                mode="outlined"
                style={styles.inputField}
                outlineColor="#cbd5e1"
                activeOutlineColor="#4338ca"
              />

              <Text style={styles.inputLabel}>IMPS / NEFT Reference Number *</Text>
              <TextInput
                value={bankRefNo}
                onChangeText={setBankRefNo}
                mode="outlined"
                placeholder="e.g. N123456789"
                style={styles.inputField}
                outlineColor="#cbd5e1"
                activeOutlineColor="#4338ca"
              />

              <Text style={styles.inputLabel}>Attach Bank Transfer Slip (Required) *</Text>
              <ImagePickerUploader
                label="Select Transfer Slip from Gallery"
                storagePath={`paymentProofs/${currentUserId}/bank_${Date.now()}.jpg`}
                currentImageUrl={uploadedBankProofUrl}
                onUploadSuccess={(url) => setUploadedBankProofUrl(url)}
                onRemove={() => setUploadedBankProofUrl('')}
                buttonColor="#4338ca"
              />
            </Card.Content>
          </Card>
        )}

        {errorMessage ? (
          <Surface style={styles.errorSurface} elevation={1}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </Surface>
        ) : null}

        {/* Final Submit Button */}
        <Button
          mode="contained"
          buttonColor="#4338ca"
          loading={isSubmitting}
          disabled={isSubmitting || !activeLoan}
          style={styles.submitBtn}
          contentStyle={{ height: 48 }}
          onPress={handleConfirmPay}
        >
          Submit Payment to {adminUpiName}
        </Button>
      </ScrollView>

      <Snackbar visible={snackbar} onDismiss={() => setSnackbar(false)} duration={3000}>
        Payment proof submitted to Admin for verification!
      </Snackbar>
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
  loanBanner: {
    padding: 12,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#4338ca',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  cardSub: {
    fontSize: 10,
    color: '#64748b',
  },
  qrCardTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  qrCardSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  qrSurface: {
    padding: 10,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  qrImage: {
    width: 190,
    height: 190,
  },
  vpaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    marginBottom: 10,
  },
  vpaLabel: {
    fontSize: 11,
    color: '#64748b',
    marginRight: 4,
  },
  vpaValue: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  openUpiBtn: {
    borderRadius: 10,
    width: '100%',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#334155',
    marginBottom: 2,
    marginTop: 6,
  },
  inputField: {
    backgroundColor: '#ffffff',
    marginBottom: 4,
  },
  errorSurface: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#fef2f2',
    marginVertical: 6,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  submitBtn: {
    borderRadius: 10,
    marginTop: 6,
  },
});
