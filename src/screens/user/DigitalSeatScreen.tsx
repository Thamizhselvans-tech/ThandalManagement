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

  const myLoans = loans.filter(
    (l) =>
      l.userId === currentUser?.id ||
      l.borrowerId === currentUser?.id ||
      (currentUser?.username && l.customerName && l.customerName.toLowerCase() === currentUser.username.toLowerCase())
  );

  const mySeats = seats.filter((seat) => {
    if (!currentUser) return false;
    const matchUid = seat.userId === currentUser.id || seat.borrowerId === currentUser.id;
    const matchName =
      seat.customerName &&
      currentUser.username &&
      seat.customerName.toLowerCase() === currentUser.username.toLowerCase();
    const matchLoan = myLoans.some((l) => l.id === seat.loanId);
    return matchUid || matchName || matchLoan;
  });

  const handleDownloadSeatPdf = (seat: any) => {
    downloadDocument({
      title: `Digital Thandal Seat Receipt #${seat.seatNumber}`,
      docType: 'receipt',
      customerName: seat.customerName || currentUser?.username || 'Borrower',
      customerPhone: currentUser?.phone,
      amount: seat.amount,
      date: seat.date,
      paymentMode: seat.paymentMode,
      seatNumber: seat.seatNumber,
      receiptNumber: seat.receiptNumber || `RCP-${seat.id?.slice(-6) || '2026'}`,
      loanId: seat.loanId,
      adminSignature: seat.adminSignature || paymentSettings.adminSignature || 'Thamizhprabha Official Signature',
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="DigitalSeat"
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>🎫 Digital Thandal Seats</Text>
            <Text style={styles.headerSubtitle}>
              Official verified receipts stamped by Admin ({mySeats.length} Total)
            </Text>
          </View>
          <View style={{ width: 24 }} />
        </View>

        {mySeats.length === 0 ? (
          <Card style={styles.card}>
            <Card.Content style={{ alignItems: 'center', paddingVertical: 36 }}>
              <Text style={{ fontSize: 44, marginBottom: 12 }}>🎫</Text>
              <Text style={{ fontSize: 17, fontWeight: 'bold', color: '#1e293b', textAlign: 'center' }}>
                No Thandal Seats Generated Yet
              </Text>
              <Text style={{ color: '#64748b', textAlign: 'center', fontSize: 13, marginTop: 6, maxWidth: 360 }}>
                Hello {currentUser?.username || 'Borrower'}, once you submit an EMI payment and Admin approves it, your official verified Thandal Seat receipt will be stamped with Admin Signature and displayed here.
              </Text>
              <Button
                mode="contained"
                buttonColor="#4338ca"
                style={{ marginTop: 16, borderRadius: 10 }}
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
                    <Text style={styles.seatNo}>SEAT NUMBER: {seat.seatNumber}</Text>
                    <Text style={styles.customerName}>{seat.customerName}</Text>
                  </View>
                  <Chip icon="check-decagram" style={{ backgroundColor: '#dcfce7' }}>
                    <Text style={{ color: '#15803d', fontSize: 11, fontWeight: 'bold' }}>VERIFIED & SIGNED ✓</Text>
                  </Chip>
                </View>

                <Surface style={styles.receiptBody} elevation={1}>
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
                    <Text style={styles.val}>{seat.paymentMode}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.label}>Loan Reference:</Text>
                    <Text style={[styles.val, { color: '#312e81' }]}>{seat.loanId}</Text>
                  </View>

                  <View style={styles.signatureBox}>
                    <Text style={styles.sigLabel}>Admin Signature:</Text>
                    <Text style={styles.signatureText}>
                      ✍️ {seat.adminSignature || paymentSettings.adminSignature || 'Thamizhprabha Admin Signature'}
                    </Text>
                  </View>
                </Surface>

                <Button
                  mode="contained"
                  buttonColor="#312e81"
                  icon="file-pdf-box"
                  style={{ marginTop: 12, borderRadius: 10 }}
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
  seatCard: {
    marginBottom: 16,
    borderRadius: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#312e81',
    backgroundColor: '#ffffff',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  seatNo: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#312e81',
  },
  customerName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  receiptBody: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  label: {
    fontSize: 13,
    color: '#64748b',
  },
  amountVal: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#16a34a',
  },
  val: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#334155',
  },
  signatureBox: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  sigLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  signatureText: {
    fontSize: 13,
    fontStyle: 'italic',
    fontWeight: 'bold',
    color: '#312e81',
    marginTop: 2,
  },
});
