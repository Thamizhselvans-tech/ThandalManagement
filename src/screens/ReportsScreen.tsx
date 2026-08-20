import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, Alert } from 'react-native';
import { Text, Card, Button, useTheme, Surface, Chip } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { RootState } from '../redux/store';
import { downloadDocument } from '../utils/pdfGenerator';
import {
  downloadComprehensiveFinancialReport,
  downloadBorrowersExcelReport,
  downloadPaymentsExcelReport,
  downloadCsvFile,
} from '../utils/excelGenerator';
import AnimatedSidebar from '../components/AnimatedSidebar';

export default function ReportsScreen({ navigation }: any) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { currentUser, role } = useSelector((state: RootState) => state.auth);
  const currentAdminUid = currentUser?.id || currentUser?.uid || 'admin_master';
  const adminName = currentUser?.username || 'Admin';

  const { loans, payments, fines, users, digitalSeats, paymentSettings } = useSelector(
    (state: RootState) => state.thandal
  );

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [exportingType, setExportingType] = useState<string | null>(null);

  // STRICT MULTI-ADMIN ISOLATION:
  // If role is admin, filter datasets strictly to currentAdminUid. If history_owner, use full set.
  const isAdmin = role === 'admin';
  const scopedLoans = isAdmin ? loans.filter((l) => l.adminId === currentAdminUid) : loans;
  const scopedPayments = isAdmin ? payments.filter((p) => p.adminId === currentAdminUid) : payments;
  const scopedFines = isAdmin ? fines.filter((f) => f.adminId === currentAdminUid) : fines;
  const scopedSeats = isAdmin ? digitalSeats.filter((s) => s.adminId === currentAdminUid) : digitalSeats;

  const associatedBorrowerIds = new Set(scopedLoans.map((l) => l.borrowerId || l.userId));
  const scopedBorrowers = users.filter(
    (u) =>
      (u.role || 'borrower').toLowerCase() !== 'admin' &&
      u.role !== 'history_owner' &&
      (!isAdmin || associatedBorrowerIds.has(u.id))
  );

  const totalCapital = scopedLoans.reduce((acc, l) => acc + (l.amount || 0), 0);
  const totalReceivables = scopedLoans.reduce((acc, l) => acc + (l.totalAmount || 0), 0);
  const totalProfitExpected = totalReceivables - totalCapital;
  const totalCollected = scopedLoans.reduce((acc, l) => acc + (l.paidAmount || 0), 0);
  const outstandingAmount = scopedLoans.reduce((acc, l) => acc + (l.remainingBalance || 0), 0);
  const totalFinesCollected = scopedFines
    .filter((f) => f.status === 'paid')
    .reduce((acc, f) => acc + (f.amount || f.fineAmount || 0), 0);

  const activeLoansCount = scopedLoans.filter((l) => l.status === 'active').length;
  const settledLoansCount = scopedLoans.filter(
    (l) => l.status === 'completed' || l.loanStatus === 'settled'
  ).length;
  const verifiedReceiptsCount = scopedPayments.filter(
    (p) => p.status === 'paid' || p.paymentStatus === 'verified'
  ).length;

  const handleDownloadPdfReport = async () => {
    try {
      setExportingType('pdf');
      await downloadDocument({
        title: `Financial Analytics & Summary - ${adminName}`,
        docType: 'report',
        customerName: `${adminName} Microfinance Portfolio`,
        amount: totalCapital,
        date: new Date().toLocaleDateString('en-IN'),
        loanId: `FIN-${currentAdminUid.slice(-6)}-2026`,
        adminSignature: paymentSettings?.adminSignature || `${adminName} Official Signature`,
      });
    } finally {
      setExportingType(null);
    }
  };

  const handleExportFullExcel = async () => {
    try {
      setExportingType('excel_full');
      const res = await downloadComprehensiveFinancialReport({
        loans: scopedLoans,
        users: scopedBorrowers,
        payments: scopedPayments,
        fines: scopedFines,
        digitalSeats: scopedSeats,
        paymentSettings,
      });
      if (res.message && !res.success) {
        Alert.alert('Excel Export Notice', res.message);
      }
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Failed to export Excel file');
    } finally {
      setExportingType(null);
    }
  };

  const handleExportLoansCsv = async () => {
    try {
      setExportingType('csv_loans');
      const headers = [
        'Loan ID',
        'Borrower Name',
        'Phone Number',
        'Principal Amount (₹)',
        'Interest Model',
        'Duration Months',
        'Monthly EMI (₹)',
        'Total Payable (₹)',
        'Paid Amount (₹)',
        'Remaining Balance (₹)',
        'Fine Amount (₹)',
        'Start Date',
        'Due Date',
        'Status',
      ];
      const rows = scopedLoans.map((l) => [
        l.id,
        l.customerName || l.borrowerUsername || 'N/A',
        l.customerPhone || l.borrowerPhone || 'N/A',
        l.amount,
        l.interestModel,
        l.durationMonths || l.loanDuration || 1,
        l.monthlyPayment,
        l.totalAmount,
        l.paidAmount,
        l.remainingBalance,
        l.fineAmount || 0,
        l.startDate,
        l.dueDate || l.endDate,
        (l.loanStatus || l.status || 'active').toUpperCase(),
      ]);
      await downloadCsvFile(`THANDAL_LOANS_${currentAdminUid}_${Date.now()}`, headers, rows);
    } finally {
      setExportingType(null);
    }
  };

  return (
    <View style={styles.mainWrapper}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Reports"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Top Header Bar */}
        <View style={styles.topHeaderBar}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>📊 Financial Analytics & Reports</Text>
            <Text style={styles.headerSubtitle}>
              Lender: {adminName} • {scopedLoans.length} Loans Analyzed
            </Text>
          </View>
        </View>

        {/* 6 Real-Time Scoped Metrics Cards */}
        <View style={styles.metricsGrid}>
          <Card style={[styles.metricCard, { borderLeftColor: '#4338ca', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.metricContent}>
              <View>
                <Text style={styles.metricLabel}>Total Capital Disbursed</Text>
                <Text style={styles.metricValue}>₹{totalCapital.toLocaleString('en-IN')}</Text>
                <Text style={styles.metricSub}>{scopedLoans.length} Total Loans</Text>
              </View>
              <Text style={{ fontSize: 24 }}>💰</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.metricCard, { borderLeftColor: '#16a34a', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.metricContent}>
              <View>
                <Text style={styles.metricLabel}>Total Collections Received</Text>
                <Text style={[styles.metricValue, { color: '#16a34a' }]}>
                  ₹{totalCollected.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.metricSub}>{verifiedReceiptsCount} Verified Receipts</Text>
              </View>
              <Text style={{ fontSize: 24 }}>📈</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.metricCard, { borderLeftColor: '#0284c7', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.metricContent}>
              <View>
                <Text style={styles.metricLabel}>Expected Gross Interest</Text>
                <Text style={[styles.metricValue, { color: '#0284c7' }]}>
                  +₹{totalProfitExpected.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.metricSub}>Interest profit margin</Text>
              </View>
              <Text style={{ fontSize: 24 }}>💹</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.metricCard, { borderLeftColor: '#dc2626', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.metricContent}>
              <View>
                <Text style={styles.metricLabel}>Outstanding Receivables</Text>
                <Text style={[styles.metricValue, { color: '#dc2626' }]}>
                  ₹{outstandingAmount.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.metricSub}>Active Capital remaining</Text>
              </View>
              <Text style={{ fontSize: 24 }}>⏳</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.metricCard, { borderLeftColor: '#ea580c', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.metricContent}>
              <View>
                <Text style={styles.metricLabel}>Active Loan Contracts</Text>
                <Text style={[styles.metricValue, { color: '#ea580c' }]}>{activeLoansCount}</Text>
                <Text style={styles.metricSub}>{settledLoansCount} Settled</Text>
              </View>
              <Text style={{ fontSize: 24 }}>📋</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.metricCard, { borderLeftColor: '#7c3aed', borderLeftWidth: 4 }]}>
            <Card.Content style={styles.metricContent}>
              <View>
                <Text style={styles.metricLabel}>Associated Borrowers</Text>
                <Text style={[styles.metricValue, { color: '#7c3aed' }]}>{scopedBorrowers.length}</Text>
                <Text style={styles.metricSub}>{scopedSeats.length} Thandal Seats issued</Text>
              </View>
              <Text style={{ fontSize: 24 }}>👥</Text>
            </Card.Content>
          </Card>
        </View>

        {/* Download & Export Report Actions */}
        <Card style={styles.card}>
          <Card.Title
            title="📥 Export Official Financial Reports"
            subtitle="Download PDF and Excel spreadsheets"
            titleStyle={styles.cardTitle}
            subtitleStyle={styles.cardSub}
          />
          <Card.Content style={{ paddingHorizontal: 12 }}>
            <View style={styles.exportButtonsGrid}>
              <Button
                mode="contained"
                buttonColor="#16a34a"
                icon="file-excel"
                loading={exportingType === 'excel_full'}
                disabled={!!exportingType}
                style={styles.exportBtn}
                contentStyle={{ height: 46 }}
                onPress={handleExportFullExcel}
              >
                Export Full 5-Sheet Excel
              </Button>

              <Button
                mode="contained"
                buttonColor="#dc2626"
                icon="file-pdf-box"
                loading={exportingType === 'pdf'}
                disabled={!!exportingType}
                style={styles.exportBtn}
                contentStyle={{ height: 46 }}
                onPress={handleDownloadPdfReport}
              >
                Download PDF Summary
              </Button>

              <Button
                mode="outlined"
                textColor="#312e81"
                icon="file-delimited"
                loading={exportingType === 'csv_loans'}
                disabled={!!exportingType}
                style={[styles.exportBtn, { borderColor: '#312e81' }]}
                contentStyle={{ height: 46 }}
                onPress={handleExportLoansCsv}
              >
                Export Loans CSV
              </Button>
            </View>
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
  metricsGrid: {
    gap: 8,
    marginBottom: 12,
  },
  metricCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
  },
  metricContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
  },
  metricLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
    marginTop: 2,
  },
  metricSub: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 1,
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
  exportButtonsGrid: {
    gap: 8,
    marginTop: 4,
  },
  exportBtn: {
    borderRadius: 10,
  },
});
