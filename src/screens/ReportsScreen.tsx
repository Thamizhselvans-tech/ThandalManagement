import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Card, Button, useTheme, Surface, Chip } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { RootState } from '../redux/store';
import { downloadDocument } from '../utils/pdfGenerator';
import AnimatedSidebar from '../components/AnimatedSidebar';

export default function ReportsScreen({ navigation }: any) {
  const theme = useTheme();
  const { loans, payments, fines, users } = useSelector((state: RootState) => state.thandal);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const registeredBorrowers = users.filter(
    (u) => (u.role || 'borrower').toLowerCase() !== 'admin' && u.id !== 'user_1'
  );

  const totalCapital = loans.reduce((acc, l) => acc + (l.amount || 0), 0);
  const totalReceivables = loans.reduce((acc, l) => acc + (l.totalAmount || 0), 0);
  const totalProfitExpected = totalReceivables - totalCapital;
  const totalCollected = loans.reduce((acc, l) => acc + (l.paidAmount || 0), 0);
  const outstandingAmount = loans.reduce((acc, l) => acc + (l.remainingBalance || 0), 0);
  const totalFinesCollected = fines.filter((f) => f.status === 'paid').reduce((acc, f) => acc + f.fineAmount, 0);

  const activeLoansCount = loans.filter((l) => l.status === 'active').length;
  const settledLoansCount = loans.filter((l) => l.status === 'completed' || l.loanStatus === 'settled').length;
  const verifiedReceiptsCount = payments.filter((p) => p.status === 'paid' || p.paymentStatus === 'verified').length;

  const handleDownloadPdfReport = () => {
    downloadDocument({
      title: 'Financial Analytics & Profitability Summary',
      docType: 'report',
      customerName: 'THANDAL APP Admin Portfolio',
      amount: totalCapital,
      date: new Date().toLocaleDateString('en-IN'),
      loanId: 'FIN-PORTFOLIO-2026',
      adminSignature: 'Thamizhprabha Official Signature',
    });
  };

  const handleExportCsv = () => {
    const csvRows = [
      ['Loan ID', 'Borrower Name', 'Principal Amount', 'Total Payable', 'Paid Amount', 'Remaining Balance', 'Fine Amount', 'Status'],
      ...loans.map((l) => [
        l.id,
        l.customerName,
        l.amount,
        l.totalAmount,
        l.paidAmount,
        l.remainingBalance,
        l.fineAmount || 0,
        l.status,
      ]),
    ];
    const csvString = csvRows.map((e) => e.join(',')).join('\n');
    if (typeof window !== 'undefined' && window.document) {
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Thandal_Financial_Report_${Date.now()}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } else {
      alert('CSV Exported: Thandal_Financial_Report.csv');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Reports"
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>📈 Reports & Portfolio Analytics</Text>
            <Text style={styles.headerSubtitle}>Complete business metrics, returns, and collection efficiency</Text>
          </View>
          <View style={{ width: 24 }} />
        </View>

        {/* 3 Main Financial Metric Cards */}
        <Card style={[styles.reportCard, { backgroundColor: '#1e1b4b' }]}>
          <Card.Content>
            <Text style={{ color: '#c7d2fe', fontSize: 13, textTransform: 'uppercase', fontWeight: 'bold' }}>
              Total Investment Capital (Disbursed)
            </Text>
            <Text style={{ color: '#ffffff', fontSize: 28, fontWeight: 'bold', marginTop: 4 }}>
              ₹{totalCapital.toLocaleString('en-IN')}
            </Text>
          </Card.Content>
        </Card>

        <Card style={[styles.reportCard, { backgroundColor: '#065f46' }]}>
          <Card.Content>
            <Text style={{ color: '#a7f3d0', fontSize: 13, textTransform: 'uppercase', fontWeight: 'bold' }}>
              Total Interest & Returns Expected
            </Text>
            <Text style={{ color: '#ffffff', fontSize: 28, fontWeight: 'bold', marginTop: 4 }}>
              +₹{totalProfitExpected.toLocaleString('en-IN')}
            </Text>
          </Card.Content>
        </Card>

        <Card style={[styles.reportCard, { backgroundColor: '#9a3412' }]}>
          <Card.Content>
            <Text style={{ color: '#ffedd5', fontSize: 13, textTransform: 'uppercase', fontWeight: 'bold' }}>
              Outstanding Balance to Collect
            </Text>
            <Text style={{ color: '#ffffff', fontSize: 28, fontWeight: 'bold', marginTop: 4 }}>
              ₹{outstandingAmount.toLocaleString('en-IN')}
            </Text>
          </Card.Content>
        </Card>

        {/* Breakdown Card */}
        <Card style={styles.summaryCard}>
          <Card.Title
            title="📊 Collection Efficiency Breakdown"
            titleStyle={{ fontWeight: 'bold', color: '#0f172a' }}
          />
          <Card.Content>
            <View style={styles.row}>
              <Text style={styles.label}>Registered Borrowers:</Text>
              <Text style={styles.value}>{registeredBorrowers.length}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Active Contracts:</Text>
              <Text style={[styles.value, { color: '#0284c7' }]}>{activeLoansCount}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Settled / Completed Loans:</Text>
              <Text style={[styles.value, { color: '#16a34a' }]}>{settledLoansCount}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Total Verified Thandal Seats:</Text>
              <Text style={styles.value}>{verifiedReceiptsCount}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Total Recovered Funds:</Text>
              <Text style={[styles.value, { color: '#16a34a' }]}>₹{totalCollected.toLocaleString('en-IN')}</Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
              <Button
                mode="contained"
                buttonColor="#312e81"
                icon="file-pdf-box"
                style={{ flex: 1, borderRadius: 10 }}
                onPress={handleDownloadPdfReport}
              >
                Download PDF Report
              </Button>
              <Button
                mode="outlined"
                icon="file-excel"
                style={{ flex: 1, borderRadius: 10, borderColor: '#312e81' }}
                textColor="#312e81"
                onPress={handleExportCsv}
              >
                Export Excel CSV
              </Button>
            </View>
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
  reportCard: {
    marginBottom: 12,
    borderRadius: 14,
  },
  summaryCard: {
    borderRadius: 16,
    backgroundColor: '#ffffff',
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  label: {
    color: '#475569',
    fontSize: 14,
  },
  value: {
    fontWeight: 'bold',
    fontSize: 15,
  },
});
