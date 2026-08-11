import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Text, Card, TextInput, Button, Surface, Chip, useTheme, Dialog, Portal, Paragraph } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { updatePaymentSettings, verifyPayment, rejectPayment } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { Payment } from '../../types';
import AnimatedSidebar from '../../components/AnimatedSidebar';
import ImagePickerUploader from '../../components/ImagePickerUploader';

export default function AdminPaymentScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { paymentSettings, payments, loans } = useSelector((state: RootState) => state.thandal);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'qr_settings' | 'pending_verification' | 'verified_log'>('qr_settings');

  // QR & UPI State
  const [upiId, setUpiId] = useState(paymentSettings.adminUpiId || '8668109481@axl');
  const [upiName, setUpiName] = useState(paymentSettings.adminUpiName || 'Thamizhprabha');
  const [qrUrl, setQrUrl] = useState(paymentSettings.adminQrCodeUrl || 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=8668109481@axl&pn=Thamizhprabha&cu=INR');
  const [upiValidationErr, setUpiValidationErr] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  // Verification Dialog State
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [rejectDialogVisible, setRejectDialogVisible] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const pendingPayments = payments.filter((p) => p.status === 'pending' || p.paymentStatus === 'pending');
  const verifiedPayments = payments.filter((p) => p.status === 'paid' || p.paymentStatus === 'verified');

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

    const finalQrUrl = qrUrl.trim() || `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(upiName.trim())}&cu=INR`;

    const updated = {
      adminUpiId: upiId.trim(),
      adminUpiName: upiName.trim(),
      adminQrCodeUrl: finalQrUrl,
      updatedAt: new Date().toISOString(),
    };

    dispatch(updatePaymentSettings(updated));
    await FirebaseService.savePaymentSettings(updated);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handleApprovePayment = async (payment: Payment) => {
    const signature = paymentSettings.adminSignature || 'Thamizhprabha Admin Signature';
    dispatch(verifyPayment({ paymentId: payment.id, adminSignature: signature }));
    await FirebaseService.verifyPayment(payment.id, signature);
    alert(`✅ Payment of ₹${payment.amount.toLocaleString('en-IN')} approved! Thandal Seat generated.`);
  };

  const handleRejectPaymentConfirm = async () => {
    if (!selectedPayment) return;
    dispatch(rejectPayment({ paymentId: selectedPayment.id, reason: rejectReason }));
    await FirebaseService.rejectPayment(selectedPayment.id, rejectReason);
    setRejectDialogVisible(false);
    setSelectedPayment(null);
    setRejectReason('');
    alert(`⚠️ Payment marked as rejected.`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="PaymentSettings"
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>💳 Admin Payment Gateway & Verification</Text>
            <Text style={styles.headerSubtitle}>Manage Merchant UPI, Live QR Image, & Verify Borrower Payments</Text>
          </View>
          <View style={{ width: 24 }} />
        </View>

        {/* Tab Switcher */}
        <View style={styles.tabSwitcher}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'qr_settings' ? styles.tabBtnActive : {}]}
            onPress={() => setActiveTab('qr_settings')}
          >
            <Text style={[styles.tabBtnText, activeTab === 'qr_settings' ? styles.tabBtnTextActive : {}]}>
              📲 QR & UPI Settings
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'pending_verification' ? styles.tabBtnActive : {}]}
            onPress={() => setActiveTab('pending_verification')}
          >
            <Text style={[styles.tabBtnText, activeTab === 'pending_verification' ? styles.tabBtnTextActive : {}]}>
              ⏳ Pending Verification ({pendingPayments.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'verified_log' ? styles.tabBtnActive : {}]}
            onPress={() => setActiveTab('verified_log')}
          >
            <Text style={[styles.tabBtnText, activeTab === 'verified_log' ? styles.tabBtnTextActive : {}]}>
              ✅ Verified History ({verifiedPayments.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* ---------------- 1. QR & UPI MANAGEMENT TAB ---------------- */}
        {activeTab === 'qr_settings' && (
          <View>
            {/* Live QR Card */}
            <Card style={styles.card}>
              <Card.Content style={{ alignItems: 'center', paddingVertical: 18 }}>
                <Text style={styles.cardTitle}>Live Admin Merchant QR Code Image</Text>
                <Text style={styles.cardSub}>
                  This QR Code image and UPI ID is synchronized real-time to all borrowers' payment pages.
                </Text>

                <Surface style={styles.qrImageBox} elevation={3}>
                  <Image
                    source={{ uri: qrUrl }}
                    style={{ width: 220, height: 220, borderRadius: 12 }}
                    resizeMode="contain"
                  />
                  <Chip compact style={{ backgroundColor: '#dcfce7', marginTop: 10 }}>
                    <Text style={{ color: '#15803d', fontSize: 11, fontWeight: 'bold' }}>✓ REALTIME SYNCHRONIZED</Text>
                  </Chip>
                </Surface>

                <View style={styles.upiDisplayRow}>
                  <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#0f172a' }}>
                    UPI ID: {upiId}
                  </Text>
                  <TouchableOpacity
                    style={{ marginLeft: 8 }}
                    onPress={() => alert(`Copied UPI ID: ${upiId}`)}
                  >
                    <Text style={{ fontSize: 16 }}>📋</Text>
                  </TouchableOpacity>
                </View>
                <Text style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Merchant: {upiName}</Text>
              </Card.Content>
            </Card>

            {/* Edit QR & UPI Form */}
            <Card style={[styles.card, { marginTop: 16 }]}>
              <Card.Title
                title="⚙️ Configure UPI ID & QR Code Image"
                titleStyle={{ fontWeight: 'bold', color: '#0f172a', fontSize: 16 }}
              />
              <Card.Content>
                <Text style={styles.fieldLabel}>Admin UPI ID / VPA *</Text>
                <TextInput
                  value={upiId}
                  onChangeText={(val) => {
                    setUpiId(val);
                    setUpiValidationErr('');
                  }}
                  mode="outlined"
                  placeholder="e.g. 8668109481@axl"
                  left={<TextInput.Icon icon="qrcode-scan" />}
                  style={styles.textInput}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                />
                {upiValidationErr ? (
                  <Text style={{ color: '#dc2626', fontSize: 12, marginBottom: 8, fontWeight: 'bold' }}>
                    {upiValidationErr}
                  </Text>
                ) : null}

                <Text style={styles.fieldLabel}>Merchant / Account Holder Name *</Text>
                <TextInput
                  value={upiName}
                  onChangeText={setUpiName}
                  mode="outlined"
                  placeholder="e.g. Thamizhprabha"
                  left={<TextInput.Icon icon="account" />}
                  style={styles.textInput}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                />

                {/* Real Device Gallery Image Picker for Admin QR */}
                <Text style={styles.fieldLabel}>Custom Merchant QR Code Image (Gallery Upload)</Text>
                <ImagePickerUploader
                  label="Select QR Code Image from Gallery"
                  storagePath="paymentSettings/qrCode.jpg"
                  currentImageUrl={qrUrl}
                  onUploadSuccess={(url) => {
                    setQrUrl(url);
                    dispatch(updatePaymentSettings({ adminQrCodeUrl: url }));
                    FirebaseService.savePaymentSettings({ adminQrCodeUrl: url });
                  }}
                  onRemove={() => {
                    const fallbackUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&cu=INR`;
                    setQrUrl(fallbackUrl);
                    dispatch(updatePaymentSettings({ adminQrCodeUrl: fallbackUrl }));
                  }}
                  buttonColor="#312e81"
                />

                {isSaved && (
                  <Surface style={styles.savedAlert} elevation={1}>
                    <Text style={{ color: '#15803d', fontWeight: 'bold', fontSize: 13, textAlign: 'center' }}>
                      ✓ Payment Gateway Settings Saved to Firebase Database!
                    </Text>
                  </Surface>
                )}

                <Button
                  mode="contained"
                  buttonColor="#312e81"
                  icon="content-save"
                  style={{ marginTop: 8, borderRadius: 10 }}
                  contentStyle={{ paddingVertical: 6 }}
                  onPress={handleSaveQrAndUpi}
                >
                  Save & Publish Live QR Code to Borrowers
                </Button>
              </Card.Content>
            </Card>
          </View>
        )}

        {/* ---------------- 2. PENDING PAYMENT VERIFICATION TAB ---------------- */}
        {activeTab === 'pending_verification' && (
          <Card style={styles.card}>
            <Card.Title
              title="⏳ Pending Payments Awaiting Admin Approval"
              titleStyle={{ fontWeight: 'bold', color: '#0f172a', fontSize: 16 }}
            />
            <Card.Content>
              {pendingPayments.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                  <Text style={{ fontSize: 36, marginBottom: 8 }}>✅</Text>
                  <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1e293b' }}>
                    All Payments Verified!
                  </Text>
                  <Text style={{ color: '#64748b', fontSize: 13, textAlign: 'center', marginTop: 4 }}>
                    No pending payment submissions awaiting approval at this time.
                  </Text>
                </View>
              ) : (
                pendingPayments.map((p) => (
                  <Surface key={p.id} style={styles.verificationCard} elevation={2}>
                    <View style={styles.verifyHeaderRow}>
                      <View>
                        <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#0f172a' }}>
                          {p.customerName || 'Borrower'}
                        </Text>
                        <Text style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                          Loan ID: {p.loanId} • Submitted: {p.dueDate || 'Today'}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#312e81' }}>
                          ₹{(p.amount || 0).toLocaleString('en-IN')}
                        </Text>
                        <Chip compact style={{ backgroundColor: '#fef3c7', marginTop: 4 }}>
                          <Text style={{ fontSize: 10, color: '#b45309', fontWeight: 'bold' }}>
                            {p.paymentMode} PENDING
                          </Text>
                        </Chip>
                      </View>
                    </View>

                    {/* Transaction Reference & Proof */}
                    <View style={styles.verifyDetailBox}>
                      {p.transactionId ? (
                        <View style={styles.vRow}>
                          <Text style={styles.vLabel}>Transaction ID / UTR:</Text>
                          <Text style={[styles.vVal, { color: '#0284c7' }]}>{p.transactionId}</Text>
                        </View>
                      ) : null}

                      {p.receiptImage ? (
                        <View style={{ marginTop: 8 }}>
                          <Text style={styles.vLabel}>Payment Screenshot / Receipt Proof:</Text>
                          <Image
                            source={{ uri: p.receiptImage }}
                            style={{ width: '100%', height: 200, borderRadius: 8, marginTop: 6 }}
                            resizeMode="contain"
                          />
                        </View>
                      ) : null}
                    </View>

                    {/* Approve / Reject Actions */}
                    <View style={styles.verifyActionRow}>
                      <Button
                        mode="contained"
                        buttonColor="#16a34a"
                        icon="check-circle"
                        style={{ flex: 1, marginRight: 8 }}
                        onPress={() => handleApprovePayment(p)}
                      >
                        APPROVE & ISSUE SEAT
                      </Button>
                      <Button
                        mode="outlined"
                        textColor="#dc2626"
                        icon="close-circle"
                        style={{ borderColor: '#fca5a5' }}
                        onPress={() => {
                          setSelectedPayment(p);
                          setRejectDialogVisible(true);
                        }}
                      >
                        REJECT
                      </Button>
                    </View>
                  </Surface>
                ))
              )}
            </Card.Content>
          </Card>
        )}

        {/* ---------------- 3. VERIFIED PAYMENT HISTORY TAB ---------------- */}
        {activeTab === 'verified_log' && (
          <Card style={styles.card}>
            <Card.Title
              title="📋 Verified Payments & Digital Seats Log"
              titleStyle={{ fontWeight: 'bold', color: '#0f172a', fontSize: 16 }}
            />
            <Card.Content>
              {verifiedPayments.length === 0 ? (
                <Text style={{ color: '#64748b', textAlign: 'center', paddingVertical: 24 }}>
                  No verified payments recorded yet.
                </Text>
              ) : (
                verifiedPayments.map((p, idx) => (
                  <Surface key={p.id || idx} style={styles.verifiedRow} elevation={1}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#0f172a' }}>
                        {p.customerName || 'Borrower'}
                      </Text>
                      <Text style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                        Loan ID: {p.loanId} • Paid on: {p.paymentDate || p.dueDate} • Mode: {p.paymentMode}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#16a34a' }}>
                        ₹{(p.amount || 0).toLocaleString('en-IN')}
                      </Text>
                      <Chip compact style={{ backgroundColor: '#dcfce7', marginTop: 4 }}>
                        <Text style={{ fontSize: 10, color: '#15803d', fontWeight: 'bold' }}>
                          VERIFIED ✓
                        </Text>
                      </Chip>
                    </View>
                  </Surface>
                ))
              )}
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      {/* Reject Payment Reason Dialog */}
      <Portal>
        <Dialog visible={rejectDialogVisible} onDismiss={() => setRejectDialogVisible(false)}>
          <Dialog.Title style={{ color: '#dc2626', fontWeight: 'bold' }}>
            ⚠️ Reject Payment Submission
          </Dialog.Title>
          <Dialog.Content>
            <Paragraph style={{ fontSize: 14, color: '#1e293b' }}>
              Specify the reason for rejecting payment of ₹{selectedPayment?.amount} from {selectedPayment?.customerName}:
            </Paragraph>
            <TextInput
              label="Rejection Reason *"
              value={rejectReason}
              onChangeText={setRejectReason}
              mode="outlined"
              placeholder="e.g. Invalid transaction ID / Amount mismatch"
              style={{ marginTop: 12, backgroundColor: '#ffffff' }}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setRejectDialogVisible(false)}>Cancel</Button>
            <Button buttonColor="#dc2626" textColor="#ffffff" onPress={handleRejectPaymentConfirm}>
              Confirm Reject
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    maxWidth: 900,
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
  tabSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#e2e8f0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabBtnActive: {
    backgroundColor: '#312e81',
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#475569',
  },
  tabBtnTextActive: {
    color: '#ffffff',
  },
  card: {
    borderRadius: 16,
    backgroundColor: '#ffffff',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  cardSub: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  qrImageBox: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  upiDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 4,
    marginTop: 8,
  },
  textInput: {
    marginBottom: 10,
    backgroundColor: '#ffffff',
  },
  savedAlert: {
    backgroundColor: '#dcfce7',
    padding: 10,
    borderRadius: 8,
    marginVertical: 10,
  },
  verificationCard: {
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    marginBottom: 14,
  },
  verifyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  verifyDetailBox: {
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 10,
    marginVertical: 12,
  },
  vRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 2,
  },
  vLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  vVal: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  verifyActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  verifiedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    marginBottom: 10,
  },
});
