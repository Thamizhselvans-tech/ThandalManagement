import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Image, TouchableOpacity, useWindowDimensions, Alert } from 'react-native';
import { Text, Card, TextInput, Button, Surface, Chip, useTheme, Dialog, Portal, Paragraph, SegmentedButtons } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { updatePaymentSettings, verifyPayment, rejectPayment } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { downloadPaymentsExcelReport } from '../../utils/excelGenerator';
import { Payment } from '../../types';
import AnimatedSidebar from '../../components/AnimatedSidebar';
import ImagePickerUploader from '../../components/ImagePickerUploader';

export default function AdminPaymentScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();

  const currentUser = useSelector((state: RootState) => state.auth.currentUser);
  const currentAdminUid = currentUser?.id || currentUser?.uid || 'admin_master';
  const adminName = currentUser?.username || 'Admin';

  const { paymentSettings, payments, loans, paymentSettingsMap } = useSelector(
    (state: RootState) => state.thandal
  );

  const adminSettings = paymentSettingsMap[currentAdminUid] || paymentSettings;

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'qr_settings' | 'pending_verification' | 'verified_log'>('qr_settings');
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  // QR & UPI State isolated to current admin
  const [upiId, setUpiId] = useState(adminSettings.upiId || adminSettings.adminUpiId || '8668109481@axl');
  const [upiName, setUpiName] = useState(adminSettings.adminUpiName || adminName);
  const [qrUrl, setQrUrl] = useState(
    adminSettings.qrCodeUrl ||
      adminSettings.adminQrCodeUrl ||
      `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&cu=INR`
  );
  const [upiValidationErr, setUpiValidationErr] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Verification Dialog State
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [rejectDialogVisible, setRejectDialogVisible] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    const unsub = FirebaseService.subscribeToPaymentSettings(currentAdminUid, (settings) => {
      if (settings) {
        if (settings.upiId || settings.adminUpiId) setUpiId(settings.upiId || settings.adminUpiId || '');
        if (settings.adminUpiName) setUpiName(settings.adminUpiName);
        if (settings.qrCodeUrl || settings.adminQrCodeUrl) setQrUrl(settings.qrCodeUrl || settings.adminQrCodeUrl || '');
      }
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [currentAdminUid]);

  // STRICT MULTI-ADMIN ISOLATION: Payments filtered for this admin only
  const pendingPayments = payments.filter(
    (p) =>
      p.adminId === currentAdminUid &&
      (p.status === 'pending' || p.paymentStatus === 'pending')
  );

  const verifiedPayments = payments.filter(
    (p) =>
      p.adminId === currentAdminUid &&
      (p.status === 'paid' || p.paymentStatus === 'verified')
  );

  const validateUpiId = (id: string) => {
    const upiRegex = /^[\w.-]+@[\w.-]+$/;
    return upiRegex.test(id.trim());
  };

  const handleSaveQrAndUpi = async () => {
    setUpiValidationErr('');
    if (!validateUpiId(upiId)) {
      setUpiValidationErr('⚠️ Invalid UPI ID format! Example: name@bank (e.g. 8668109481@axl)');
      return;
    }

    const finalQrUrl =
      qrUrl.trim() ||
      `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${encodeURIComponent(
        upiId.trim()
      )}&pn=${encodeURIComponent(upiName.trim())}&cu=INR`;

    const updated = {
      adminId: currentAdminUid,
      upiId: upiId.trim(),
      adminUpiId: upiId.trim(),
      adminUpiName: upiName.trim(),
      qrCodeUrl: finalQrUrl,
      adminQrCodeUrl: finalQrUrl,
      updatedAt: new Date().toISOString(),
    };

    setIsSavingSettings(true);
    try {
      dispatch(updatePaymentSettings(updated));
      await FirebaseService.savePaymentSettings(currentAdminUid, updated);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
      Alert.alert('Payment Settings Saved', '✅ Your UPI ID and QR code have been updated for your borrowers.');
    } catch (e: any) {
      Alert.alert('Save Error', e?.message || 'Failed to save payment settings.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleApprovePayment = async (payment: Payment) => {
    const signature = adminSettings.adminSignature || `${adminName} Official Signature`;
    dispatch(verifyPayment({ paymentId: payment.id, adminSignature: signature }));
    await FirebaseService.verifyPayment(payment.id, currentAdminUid, signature);
    Alert.alert(
      'Payment Verified',
      `✅ Payment of ₹${payment.amount.toLocaleString('en-IN')} approved! Digital Thandal Seat generated.`
    );
  };

  const handleRejectPaymentConfirm = async () => {
    if (!selectedPayment) return;
    dispatch(rejectPayment({ paymentId: selectedPayment.id, reason: rejectReason }));
    await FirebaseService.rejectPayment(selectedPayment.id, currentAdminUid, rejectReason);
    setRejectDialogVisible(false);
    setSelectedPayment(null);
    setRejectReason('');
    Alert.alert('Payment Rejected', '⚠️ Payment marked as rejected.');
  };

  const handleExportPayments = async () => {
    try {
      setIsExportingExcel(true);
      await downloadPaymentsExcelReport(verifiedPayments.length > 0 ? verifiedPayments : pendingPayments);
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Failed to export payment spreadsheet.');
    } finally {
      setIsExportingExcel(false);
    }
  };

  const generatedDynamicQr = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${encodeURIComponent(
    upiId.trim()
  )}&pn=${encodeURIComponent(upiName.trim())}&cu=INR`;

  return (
    <View style={styles.mainWrapper}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="PaymentSettings"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Mobile Header Bar */}
        <View style={styles.topHeaderBar}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>💳 UPI, QR & Verifications</Text>
            <Text style={styles.headerSubtitle}>
              Admin: {adminName} • {pendingPayments.length} Pending Verifications
            </Text>
          </View>
        </View>

        {/* Tab Switcher */}
        <SegmentedButtons
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as any)}
          buttons={[
            { value: 'qr_settings', label: '📲 My QR Setup' },
            { value: 'pending_verification', label: `⏳ Pending (${pendingPayments.length})` },
            { value: 'verified_log', label: `✅ Log (${verifiedPayments.length})` },
          ]}
          style={{ marginBottom: 12 }}
        />

        {/* ---------------- 1. QR & UPI MANAGEMENT TAB ---------------- */}
        {activeTab === 'qr_settings' && (
          <View>
            <Card style={styles.card}>
              <Card.Content style={{ alignItems: 'center', padding: 14 }}>
                <Text style={styles.cardTitle}>Live Admin Merchant QR Code</Text>
                <Text style={styles.cardSub}>
                  Displayed to borrowers when making payments on your loans.
                </Text>

                <Surface style={styles.qrSurface} elevation={3}>
                  <Image
                    source={{ uri: qrUrl || generatedDynamicQr }}
                    style={styles.qrImage}
                    resizeMode="contain"
                  />
                </Surface>

                <Chip compact style={{ backgroundColor: '#dcfce7', marginTop: 8 }}>
                  <Text style={{ color: '#15803d', fontWeight: 'bold', fontSize: 10 }}>
                    ACTIVE UPI: {upiId}
                  </Text>
                </Chip>
              </Card.Content>
            </Card>

            <Card style={styles.card}>
              <Card.Title
                title="⚙️ Configure Your UPI & QR Code"
                subtitle="Updates paymentSettings for your Admin account"
                titleStyle={styles.cardTitle}
                subtitleStyle={styles.cardSub}
              />
              <Card.Content style={{ paddingHorizontal: 12 }}>
                <Text style={styles.inputLabel}>Admin UPI ID (VPA) *</Text>
                <TextInput
                  value={upiId}
                  onChangeText={setUpiId}
                  mode="outlined"
                  placeholder="e.g. 8668109481@axl or yourname@okaxis"
                  left={<TextInput.Icon icon="at" />}
                  style={styles.inputField}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                />

                <Text style={styles.inputLabel}>Merchant / Account Name *</Text>
                <TextInput
                  value={upiName}
                  onChangeText={setUpiName}
                  mode="outlined"
                  placeholder="e.g. Thamizhprabha"
                  left={<TextInput.Icon icon="account" />}
                  style={styles.inputField}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                />

                <Text style={styles.inputLabel}>Upload Custom Merchant QR Image (Optional)</Text>
                <ImagePickerUploader
                  label="Select QR Image from Gallery"
                  storagePath={`adminQRCodes/${currentAdminUid}_qr.jpg`}
                  currentImageUrl={qrUrl}
                  onUploadSuccess={(url) => setQrUrl(url)}
                  onRemove={() => setQrUrl(generatedDynamicQr)}
                  buttonColor="#312e81"
                />

                {upiValidationErr ? (
                  <Surface style={styles.errorSurface} elevation={1}>
                    <Text style={styles.errorText}>{upiValidationErr}</Text>
                  </Surface>
                ) : null}

                {isSaved ? (
                  <Surface style={styles.successSurface} elevation={1}>
                    <Text style={styles.successText}>✓ Payment settings saved to Firebase!</Text>
                  </Surface>
                ) : null}

                <Button
                  mode="contained"
                  buttonColor="#312e81"
                  loading={isSavingSettings}
                  disabled={isSavingSettings}
                  style={{ borderRadius: 10, marginTop: 10 }}
                  contentStyle={{ height: 46 }}
                  onPress={handleSaveQrAndUpi}
                >
                  Save Payment Settings
                </Button>
              </Card.Content>
            </Card>
          </View>
        )}

        {/* ---------------- 2. PENDING VERIFICATION TAB ---------------- */}
        {activeTab === 'pending_verification' && (
          <View>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                ⏳ Pending Submissions ({pendingPayments.length})
              </Text>
              <Button
                mode="contained"
                buttonColor="#16a34a"
                icon="file-excel"
                compact
                onPress={handleExportPayments}
              >
                Export
              </Button>
            </View>

            {pendingPayments.length === 0 ? (
              <Card style={styles.card}>
                <Card.Content style={{ alignItems: 'center', paddingVertical: 24 }}>
                  <Text style={{ fontSize: 32, marginBottom: 6 }}>🎉</Text>
                  <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#0f172a' }}>
                    All Caught Up!
                  </Text>
                  <Text style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                    No payments are waiting for verification on your loans.
                  </Text>
                </Card.Content>
              </Card>
            ) : (
              pendingPayments.map((payment) => (
                <Card key={payment.id} style={styles.paymentCard}>
                  <Card.Content style={{ padding: 12 }}>
                    <View style={styles.cardTopRow}>
                      <View>
                        <Text style={styles.borrowerNameText}>
                          👤 {payment.customerName || payment.borrowerUsername || 'Borrower'}
                        </Text>
                        <Text style={styles.loanRefText}>Loan #{payment.loanId}</Text>
                      </View>
                      <Chip compact style={{ backgroundColor: '#fef3c7' }}>
                        <Text style={{ color: '#d97706', fontWeight: 'bold', fontSize: 10 }}>
                          PENDING
                        </Text>
                      </Chip>
                    </View>

                    <Surface style={styles.payDetailsBox} elevation={1}>
                      <View style={styles.payDetailRow}>
                        <Text style={styles.pLabel}>Payment Amount:</Text>
                        <Text style={[styles.pVal, { color: '#16a34a', fontSize: 14 }]}>
                          ₹{payment.amount.toLocaleString('en-IN')}
                        </Text>
                      </View>
                      <View style={styles.payDetailRow}>
                        <Text style={styles.pLabel}>Mode / Method:</Text>
                        <Text style={styles.pVal}>{payment.paymentMode || payment.paymentMethod || 'UPI'}</Text>
                      </View>
                      <View style={styles.payDetailRow}>
                        <Text style={styles.pLabel}>Transaction / UTR ID:</Text>
                        <Text style={styles.pVal}>{payment.transactionId || 'N/A'}</Text>
                      </View>
                      <View style={styles.payDetailRow}>
                        <Text style={styles.pLabel}>Submitted Date:</Text>
                        <Text style={styles.pVal}>{payment.createdAt || payment.paymentDate}</Text>
                      </View>
                    </Surface>

                    <View style={styles.verificationActionsRow}>
                      <Button
                        mode="contained"
                        buttonColor="#16a34a"
                        icon="check-circle"
                        style={{ flex: 1, marginRight: 6, borderRadius: 8 }}
                        onPress={() => handleApprovePayment(payment)}
                      >
                        Approve & Issue Seat
                      </Button>

                      <Button
                        mode="outlined"
                        textColor="#dc2626"
                        icon="close-circle"
                        style={{ flex: 1, borderColor: '#fca5a5', borderRadius: 8 }}
                        onPress={() => {
                          setSelectedPayment(payment);
                          setRejectDialogVisible(true);
                        }}
                      >
                        Reject
                      </Button>
                    </View>
                  </Card.Content>
                </Card>
              ))
            )}
          </View>
        )}

        {/* ---------------- 3. VERIFIED PAYMENT LOG TAB ---------------- */}
        {activeTab === 'verified_log' && (
          <View>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                ✅ Verified Payments ({verifiedPayments.length})
              </Text>
              <Button
                mode="contained"
                buttonColor="#16a34a"
                icon="file-excel"
                compact
                onPress={handleExportPayments}
              >
                Export
              </Button>
            </View>

            {verifiedPayments.length === 0 ? (
              <Card style={styles.card}>
                <Card.Content style={{ alignItems: 'center', paddingVertical: 24 }}>
                  <Text style={{ fontSize: 32, marginBottom: 6 }}>💳</Text>
                  <Text style={{ fontSize: 13, color: '#64748b' }}>No verified payments yet.</Text>
                </Card.Content>
              </Card>
            ) : (
              verifiedPayments.map((payment) => (
                <Card key={payment.id} style={styles.paymentCard}>
                  <Card.Content style={{ padding: 12 }}>
                    <View style={styles.cardTopRow}>
                      <View>
                        <Text style={styles.borrowerNameText}>
                          {payment.customerName || payment.borrowerUsername}
                        </Text>
                        <Text style={styles.loanRefText}>
                          Loan #{payment.loanId} • Payment #{payment.id}
                        </Text>
                      </View>
                      <Chip compact style={{ backgroundColor: '#dcfce7' }}>
                        <Text style={{ color: '#15803d', fontWeight: 'bold', fontSize: 10 }}>
                          VERIFIED ✓
                        </Text>
                      </Chip>
                    </View>

                    <View style={styles.payDetailsBox}>
                      <View style={styles.payDetailRow}>
                        <Text style={styles.pLabel}>Amount Collected:</Text>
                        <Text style={[styles.pVal, { color: '#16a34a', fontWeight: 'bold' }]}>
                          ₹{payment.amount.toLocaleString('en-IN')}
                        </Text>
                      </View>
                      <View style={styles.payDetailRow}>
                        <Text style={styles.pLabel}>Payment Mode:</Text>
                        <Text style={styles.pVal}>{payment.paymentMode || payment.paymentMethod || 'UPI'}</Text>
                      </View>
                      <View style={styles.payDetailRow}>
                        <Text style={styles.pLabel}>Verified On:</Text>
                        <Text style={styles.pVal}>{payment.verifiedAt || payment.paymentDate}</Text>
                      </View>
                    </View>
                  </Card.Content>
                </Card>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Reject Payment Reason Dialog */}
      <Portal>
        <Dialog visible={rejectDialogVisible} onDismiss={() => setRejectDialogVisible(false)}>
          <Dialog.Title style={{ fontWeight: 'bold', color: '#dc2626' }}>
            Reject Payment #{selectedPayment?.id}?
          </Dialog.Title>
          <Dialog.Content>
            <Paragraph style={{ color: '#475569', marginBottom: 8 }}>
              Please specify why this payment submission for {selectedPayment?.customerName} is being
              rejected:
            </Paragraph>
            <TextInput
              label="Rejection Reason *"
              value={rejectReason}
              onChangeText={setRejectReason}
              mode="outlined"
              placeholder="e.g. Invalid UTR / Funds not credited"
              style={{ backgroundColor: '#ffffff' }}
              outlineColor="#cbd5e1"
              activeOutlineColor="#dc2626"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setRejectDialogVisible(false)} textColor="#64748b">
              Cancel
            </Button>
            <Button
              onPress={handleRejectPaymentConfirm}
              textColor="#dc2626"
              labelStyle={{ fontWeight: 'bold' }}
            >
              Confirm Rejection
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
  cardSub: {
    fontSize: 11,
    color: '#64748b',
  },
  qrSurface: {
    padding: 10,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  qrImage: {
    width: 190,
    height: 190,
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
    marginVertical: 4,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  successSurface: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f0fdf4',
    marginVertical: 4,
  },
  successText: {
    color: '#16a34a',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  paymentCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  borrowerNameText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  loanRefText: {
    fontSize: 11,
    color: '#64748b',
  },
  payDetailsBox: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    marginVertical: 4,
  },
  payDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  pLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  pVal: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0f172a',
  },
  verificationActionsRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
});
