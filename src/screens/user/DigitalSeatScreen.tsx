import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Card, Button, Surface, Chip, useTheme } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import { downloadDocument } from '../../utils/pdfGenerator';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function DigitalSeatScreen({ navigation }: any) {
  const theme = useTheme();
  const currentUser = useSelector((state: RootState) => state.auth.currentUser);
  const { digitalSeats: seats, loans, paymentSettings } = useSelector((state: RootState) => state.thandal);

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

  const mySeats = seats.filter((seat) => {
    if (!currentUser) return false;
    const matchUid = seat.borrowerId === currentUserId || seat.userId === currentUserId;
    const matchName =
      (seat.borrowerName && currentUsername && seat.borrowerName.toLowerCase() === currentUsername) ||
      (seat.customerName && currentUsername && seat.customerName.toLowerCase() === currentUsername);
    const matchLoan = myLoans.some((l) => l.id === seat.loanId);
    return matchUid || matchName || matchLoan;
  });

  const handleDownloadSeatPdf = (seat: any) => {
    downloadDocument({
      title: `Digital Thandal Seat Receipt #${seat.serialNumber || seat.seatNumber}`,
      docType: 'receipt',
      customerName: seat.borrowerName || seat.customerName || currentUser?.username || 'Borrower',
      customerPhone: currentUser?.phone,
      amount: seat.amount,
      date: seat.date || new Date().toISOString().split('T')[0],
      paymentMode: seat.paymentMode || seat.paymentMethod || 'UPI',
      seatNumber: seat.serialNumber || seat.seatNumber,
      receiptNumber: seat.receiptNumber || `RCP-${seat.id?.slice(-6) || '2026'}`,
      loanId: seat.loanId,
      adminSignature:
        seat.adminSignature ||
        seat.adminSignatureUrl ||
        paymentSettings.adminSignatureUrl ||
        'Official Admin Signature',
    });
  };

  return (
    <View style={styles.mainWrapper}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="DigitalSeat"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Mobile Top Header */}
        <View style={styles.topHeaderBar}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>🎫 Digital Thandal Seats</Text>
            <Text style={styles.headerSubtitle}>
              Official receipts stamped by Admin ({mySeats.length} Total)
            </Text>
          </View>
        </View>

        {mySeats.length === 0 ? (
          <Card style={styles.card}>
            <Card.Content style={{ alignItems: 'center', paddingVertical: 32 }}>
              <Text style={{ fontSize: 40, marginBottom: 8 }}>🎫</Text>
              <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1e293b', textAlign: 'center' }}>
                No Thandal Seats Generated Yet
              </Text>
              <Text style={{ color: '#64748b', textAlign: 'center', fontSize: 12, marginTop: 4 }}>
                Hello {currentUser?.username || 'Borrower'}, once you submit an EMI payment and your Admin approves it, your verified Thandal Seat stamped with your Admin's signature and serial number will appear here.
              </Text>
              <Button
                mode="contained"
                buttonColor="#4338ca"
                style={{ marginTop: 14, borderRadius: 10, width: '100%' }}
                onPress={() => navigation.navigate('QRPaymentTab')}
              >
                Pay Due EMI
              </Button>
            </Card.Content>
          </Card>
        ) : (
          mySeats.map((seat) => (
            <Card key={seat.id} style={styles.seatCard}>
              <Card.Content>
                <View style={styles.headerRow}>
                  <View>
                    <Text style={styles.seatNo}>SEAT NUMBER: #{seat.serialNumber || seat.seatNumber}</Text>
                    <Text style={styles.customerName}>{seat.borrowerName || seat.customerName}</Text>
                  </View>
                  <Chip icon="check-decagram" compact style={{ backgroundColor: '#dcfce7' }}>
                    <Text style={{ color: '#15803d', fontSize: 10, fontWeight: 'bold' }}>VERIFIED ✓</Text>
                  </Chip>
                </View>

                <Surface style={styles.receiptBody} elevation={1}>
                  <View style={styles.row}>
                    <Text style={styles.label}>Serial Number:</Text>
                    <Text style={[styles.val, { color: '#4338ca', fontWeight: 'bold' }]}>
                      {seat.serialNumber || seat.seatNumber}
                    </Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.label}>Paid Amount:</Text>
                    <Text style={styles.amountVal}>₹{(seat.amount || 0).toLocaleString('en-IN')}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.label}>Payment Date:</Text>
                    <Text style={styles.val}>{seat.date}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.label}>Payment Mode:</Text>
                    <Text style={styles.val}>{seat.paymentMode || seat.paymentMethod || 'UPI'}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.label}>Loan Reference:</Text>
                    <Text style={[styles.val, { color: '#312e81' }]}>{seat.loanId}</Text>
                  </View>

                  <View style={styles.signatureBox}>
                    <Text style={styles.sigLabel}>Admin Official Stamp:</Text>
                    <Text style={styles.signatureText}>
                      ✍️ {seat.adminSignature || paymentSettings.adminSignature || 'Official Admin Signature'}
                    </Text>
                  </View>
                </Surface>

                <Button
                  mode="contained"
                  buttonColor="#312e81"
                  icon="file-pdf-box"
                  style={{ marginTop: 10, borderRadius: 10, width: '100%' }}
                  onPress={() => handleDownloadSeatPdf(seat)}
                >
                  Download PDF Seat Receipt
                </Button>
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
    width: '100%',
  },
  seatCard: {
    marginBottom: 12,
    borderRadius: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#4338ca',
    backgroundColor: '#ffffff',
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  seatNo: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#4338ca',
  },
  customerName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  receiptBody: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 3,
  },
  label: {
    fontSize: 12,
    color: '#64748b',
  },
  amountVal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#15803d',
  },
  val: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  signatureBox: {
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  sigLabel: {
    fontSize: 10,
    color: '#64748b',
  },
  signatureText: {
    fontSize: 12,
    fontStyle: 'italic',
    fontWeight: 'bold',
    color: '#312e81',
    marginTop: 2,
  },
});
