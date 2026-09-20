import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, Alert } from 'react-native';
import {
  Text,
  Card,
  Button,
  TextInput,
  Chip,
  SegmentedButtons,
  Surface,
  useTheme,
  Dialog,
  Portal,
  Paragraph,
  Divider,
} from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { logout, completeHistoryOwnerPasswordChange } from '../../redux/slices/authSlice';
import { FirebaseService } from '../../services/firebaseService';
import { downloadCsvFile, downloadComprehensiveFinancialReport } from '../../utils/excelGenerator';
import { User, Loan, Payment, Fine, DigitalSeat, LoginHistoryItem } from '../../types';

export default function HistoryOwnerScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 400;

  const { currentUser } = useSelector((state: RootState) => state.auth);
  const { users, loans, payments, fines, digitalSeats, paymentSettings } = useSelector(
    (state: RootState) => state.thandal
  );

  // Active Audit Tab
  const [activeTab, setActiveTab] = useState<
    'overview' | 'admins' | 'borrowers' | 'loans' | 'payments' | 'seats' | 'fines' | 'logins'
  >('overview');

  // Filters State
  const [adminFilter, setAdminFilter] = useState<string>('all');
  const [borrowerFilter, setBorrowerFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Login history live subscription
  const [loginLogs, setLoginLogs] = useState<LoginHistoryItem[]>([]);

  // Mandatory First-Login Password Change Modal
  const isInitialPassword = currentUser?.isInitialPassword === true;
  const [showPasswordDialog, setShowPasswordDialog] = useState<boolean>(isInitialPassword);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  useEffect(() => {
    const unsub = FirebaseService.subscribeToLoginHistory((logs) => {
      setLoginLogs(logs);
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  const handlePasswordChangeSubmit = async () => {
    setPasswordError('');
    if (!newPassword || newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword === 'tp@456') {
      setPasswordError('Please choose a different password than the default initial password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await FirebaseService.updateHistoryOwnerPassword(newPassword.trim());
      if (res.success) {
        dispatch(completeHistoryOwnerPasswordChange());
        setShowPasswordDialog(false);
        Alert.alert('Security Update', '✅ History Owner password successfully updated! Please remember your new password.');
      } else {
        setPasswordError(res.message || 'Failed to update password.');
      }
    } catch (e: any) {
      setPasswordError(e?.message || 'Failed to update password.');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
  };

  // Filter datasets
  const adminUsers = users.filter((u) => (u.role || '').toLowerCase() === 'admin');
  const borrowerUsers = users.filter(
    (u) => (u.role || 'borrower').toLowerCase() !== 'admin' && u.role !== 'history_owner' && u.id !== 'user_1'
  );

  // Filtered Loans
  const filteredLoans = loans.filter((l) => {
    if (adminFilter !== 'all' && l.adminId !== adminFilter) return false;
    if (borrowerFilter !== 'all' && l.borrowerId !== borrowerFilter && l.userId !== borrowerFilter) return false;
    if (statusFilter !== 'all' && (l.loanStatus || l.status) !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = l.id?.toLowerCase().includes(q) || l.loanId?.toLowerCase().includes(q);
      const matchCustomer = l.customerName?.toLowerCase().includes(q) || l.borrowerUsername?.toLowerCase().includes(q);
      return matchId || matchCustomer;
    }
    return true;
  });

  // Filtered Payments
  const filteredPayments = payments.filter((p) => {
    if (adminFilter !== 'all' && p.adminId !== adminFilter) return false;
    if (borrowerFilter !== 'all' && p.borrowerId !== borrowerFilter && p.userId !== borrowerFilter) return false;
    if (paymentMethodFilter !== 'all' && (p.paymentMode || p.paymentMethod) !== paymentMethodFilter) return false;
    if (statusFilter !== 'all' && (p.paymentStatus || p.status) !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.id?.toLowerCase().includes(q) ||
        p.customerName?.toLowerCase().includes(q) ||
        p.transactionId?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Filtered Digital Seats
  const filteredSeats = digitalSeats.filter((s) => {
    if (adminFilter !== 'all' && s.adminId !== adminFilter) return false;
    if (borrowerFilter !== 'all' && s.borrowerId !== borrowerFilter && s.userId !== borrowerFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.seatNumber?.toLowerCase().includes(q) ||
        s.customerName?.toLowerCase().includes(q) ||
        s.loanId?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Global Cross-Admin Analytics
  const totalPrincipalAll = loans.reduce((sum, l) => sum + (l.amount || 0), 0);
  const totalCollectedAll = loans.reduce((sum, l) => sum + (l.paidAmount || 0), 0);
  const totalPendingAll = loans.reduce((sum, l) => sum + (l.remainingBalance || 0), 0);
  const totalFinesAll = fines.reduce((sum, f) => sum + (f.amount || f.fineAmount || 0), 0);

  const handleExportFullAuditReport = async () => {
    try {
      await downloadComprehensiveFinancialReport({
        loans,
        users,
        payments,
        fines,
        digitalSeats,
        paymentSettings,
      });
      Alert.alert('Export Success', 'Full cross-admin audit spreadsheet generated.');
    } catch (e: any) {
      Alert.alert('Export Error', e?.message || 'Failed to export report.');
    }
  };

  const handleExportAuditCsv = async () => {
    const headers = ['Record Type', 'Record ID', 'Admin ID', 'Borrower ID', 'Amount (₹)', 'Status', 'Date'];
    const rows: (string | number)[][] = [];

    loans.forEach((l) => {
      rows.push(['LOAN', l.id, l.adminId, l.borrowerId, l.amount, l.loanStatus || l.status, l.startDate || '']);
    });
    payments.forEach((p) => {
      rows.push(['PAYMENT', p.id, p.adminId, p.borrowerId, p.amount, p.paymentStatus || p.status, p.paymentDate || p.createdAt || '']);
    });
    digitalSeats.forEach((s) => {
      rows.push(['THANDAL_SEAT', s.id, s.adminId, s.borrowerId, s.amount, s.serialNumber, s.date || '']);
    });

    await downloadCsvFile(`THANDAL_CROSS_ADMIN_AUDIT_${Date.now()}`, headers, rows);
  };

  return (
    <View style={styles.mainWrapper}>
      {/* Top Header */}
      <Surface style={styles.topBar} elevation={4}>
        <View style={styles.topBarContent}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={styles.ownerBadge}>
              <Text style={{ fontSize: 22 }}>🔒</Text>
            </View>
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.portalTitle}>History Owner Audit Portal</Text>
              <Text style={styles.portalSubtitle}>
                Owner: {currentUser?.username || 'Thamizhprabha_0911'} • READ-ONLY AUDIT
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutBtnText}>Logout 🚪</Text>
          </TouchableOpacity>
        </View>
      </Surface>

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Navigation Tabs for Audit Categories */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll}>
          {[
            { key: 'overview', label: '📊 Overview', count: undefined },
            { key: 'admins', label: '👑 Admins', count: adminUsers.length },
            { key: 'borrowers', label: '👥 Borrowers', count: borrowerUsers.length },
            { key: 'loans', label: '📋 All Loans', count: loans.length },
            { key: 'payments', label: '💳 All Payments', count: payments.length },
            { key: 'seats', label: '🎫 Thandal Seats', count: digitalSeats.length },
            { key: 'fines', label: '🛡️ Fines', count: fines.length },
            { key: 'logins', label: '🔒 Login Logs', count: loginLogs.length },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabButton, activeTab === tab.key ? styles.activeTabButton : {}]}
              onPress={() => setActiveTab(tab.key as any)}
            >
              <Text style={[styles.tabText, activeTab === tab.key ? styles.activeTabText : {}]}>
                {tab.label} {tab.count !== undefined ? `(${tab.count})` : ''}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Global Multi-Filter Strip */}
        <Card style={styles.filterCard}>
          <Card.Content style={{ padding: 12 }}>
            <Text style={styles.filterCardTitle}>🔍 Cross-Admin Audit Filters</Text>

            {/* Search Input */}
            <TextInput
              placeholder="Search by ID, Customer Name, or Ref..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              mode="outlined"
              style={styles.searchInput}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
              dense
            />

            {/* Filter by Admin */}
            <View style={styles.filterRow}>
              <Text style={styles.filterLabel}>Admin:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <TouchableOpacity
                  style={[styles.filterChip, adminFilter === 'all' ? styles.activeFilterChip : {}]}
                  onPress={() => setAdminFilter('all')}
                >
                  <Text style={[styles.filterChipText, adminFilter === 'all' ? styles.activeFilterChipText : {}]}>
                    All Admins ({adminUsers.length})
                  </Text>
                </TouchableOpacity>
                {adminUsers.map((a) => (
                  <TouchableOpacity
                    key={a.id}
                    style={[styles.filterChip, adminFilter === a.id ? styles.activeFilterChip : {}]}
                    onPress={() => setAdminFilter(a.id)}
                  >
                    <Text style={[styles.filterChipText, adminFilter === a.id ? styles.activeFilterChipText : {}]}>
                      👑 {a.username}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Filter by Status */}
            <View style={styles.filterRow}>
              <Text style={styles.filterLabel}>Status:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {['all', 'active', 'settled', 'completed', 'pending', 'verified'].map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.filterChip, statusFilter === st ? styles.activeFilterChip : {}]}
                    onPress={() => setStatusFilter(st)}
                  >
                    <Text style={[styles.filterChipText, statusFilter === st ? styles.activeFilterChipText : {}]}>
                      {st.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Export Actions */}
            <View style={styles.exportRow}>
              <Button
                mode="contained"
                buttonColor="#16a34a"
                icon="file-excel"
                compact
                style={{ flex: 1, marginRight: 6 }}
                onPress={handleExportFullAuditReport}
              >
                Export Full Excel
              </Button>
              <Button
                mode="outlined"
                textColor="#312e81"
                icon="file-delimited"
                compact
                style={{ flex: 1, borderColor: '#312e81' }}
                onPress={handleExportAuditCsv}
              >
                Export CSV
              </Button>
            </View>
          </Card.Content>
        </Card>

        {/* ----------------- 1. OVERVIEW TAB ----------------- */}
        {activeTab === 'overview' && (
          <View>
            <View style={styles.metricsGrid}>
              <Card style={[styles.metricCard, { borderLeftColor: '#312e81', borderLeftWidth: 4 }]}>
                <Card.Content style={styles.metricContent}>
                  <View>
                    <Text style={styles.metricLabel}>Total Disbursed (All Admins)</Text>
                    <Text style={styles.metricVal}>₹{totalPrincipalAll.toLocaleString('en-IN')}</Text>
                    <Text style={styles.metricSub}>{loans.length} Total Loans issued</Text>
                  </View>
                  <Text style={{ fontSize: 24 }}>💰</Text>
                </Card.Content>
              </Card>

              <Card style={[styles.metricCard, { borderLeftColor: '#16a34a', borderLeftWidth: 4 }]}>
                <Card.Content style={styles.metricContent}>
                  <View>
                    <Text style={styles.metricLabel}>Total Collected (All Admins)</Text>
                    <Text style={[styles.metricVal, { color: '#16a34a' }]}>
                      ₹{totalCollectedAll.toLocaleString('en-IN')}
                    </Text>
                    <Text style={styles.metricSub}>{payments.filter((p) => p.status === 'paid' || p.paymentStatus === 'verified').length} Verified Payments</Text>
                  </View>
                  <Text style={{ fontSize: 24 }}>📈</Text>
                </Card.Content>
              </Card>

              <Card style={[styles.metricCard, { borderLeftColor: '#ea580c', borderLeftWidth: 4 }]}>
                <Card.Content style={styles.metricContent}>
                  <View>
                    <Text style={styles.metricLabel}>Total Outstanding Receivables</Text>
                    <Text style={[styles.metricVal, { color: '#ea580c' }]}>
                      ₹{totalPendingAll.toLocaleString('en-IN')}
                    </Text>
                    <Text style={styles.metricSub}>Active Capital remaining</Text>
                  </View>
                  <Text style={{ fontSize: 24 }}>⏳</Text>
                </Card.Content>
              </Card>

              <Card style={[styles.metricCard, { borderLeftColor: '#7c3aed', borderLeftWidth: 4 }]}>
                <Card.Content style={styles.metricContent}>
                  <View>
                    <Text style={styles.metricLabel}>Registered System Accounts</Text>
                    <Text style={[styles.metricVal, { color: '#7c3aed' }]}>
                      {adminUsers.length} Admins • {borrowerUsers.length} Borrowers
                    </Text>
                    <Text style={styles.metricSub}>All isolated accounts</Text>
                  </View>
                  <Text style={{ fontSize: 24 }}>👥</Text>
                </Card.Content>
              </Card>
            </View>

            {/* Quick Summary Tables */}
            <Card style={styles.sectionCard}>
              <Card.Title title="👑 Registered Admins Directory" titleStyle={styles.sectionHeaderTitle} />
              <Card.Content>
                {adminUsers.map((admin) => (
                  <View key={admin.id} style={styles.listRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowMainText}>
                        👑 {admin.username} ({admin.businessName || 'Microfinance'})
                      </Text>
                      <Text style={styles.rowSubText}>
                        UID: {admin.id} • 📞 {admin.phone} • ✉️ {admin.email}
                      </Text>
                    </View>
                    <Chip compact style={{ backgroundColor: '#e0e7ff' }}>
                      <Text style={{ color: '#312e81', fontSize: 10, fontWeight: 'bold' }}>
                        {loans.filter((l) => l.adminId === admin.id).length} Loans
                      </Text>
                    </Chip>
                  </View>
                ))}
              </Card.Content>
            </Card>
          </View>
        )}

        {/* ----------------- 2. ADMINS DIRECTORY TAB ----------------- */}
        {activeTab === 'admins' && (
          <View>
            <Text style={styles.sectionTitle}>👑 All Registered Admins ({adminUsers.length})</Text>
            {adminUsers.map((admin) => {
              const aLoans = loans.filter((l) => l.adminId === admin.id);
              const aPayments = payments.filter((p) => p.adminId === admin.id);
              const aSeats = digitalSeats.filter((s) => s.adminId === admin.id);
              const aCapital = aLoans.reduce((sum, l) => sum + (l.amount || 0), 0);
              const aCollected = aLoans.reduce((sum, l) => sum + (l.paidAmount || 0), 0);

              return (
                <Card key={admin.id} style={styles.itemCard}>
                  <Card.Content>
                    <View style={styles.cardHeaderRow}>
                      <View>
                        <Text style={styles.cardItemTitle}>👑 {admin.username}</Text>
                        <Text style={styles.cardItemSub}>{admin.businessName || 'Admin Microfinance'}</Text>
                      </View>
                      <Chip compact style={{ backgroundColor: '#dcfce7' }}>
                        <Text style={{ color: '#15803d', fontWeight: 'bold', fontSize: 10 }}>ACTIVE ADMIN ✓</Text>
                      </Chip>
                    </View>

                    <Surface style={styles.detailsBox} elevation={1}>
                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Firebase Auth UID:</Text>
                        <Text style={styles.dVal}>{admin.id}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Email / Phone:</Text>
                        <Text style={styles.dVal}>{admin.email} • {admin.phone}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Total Loans Issued:</Text>
                        <Text style={styles.dVal}>{aLoans.length} Loans (₹{aCapital.toLocaleString('en-IN')})</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Total Collection:</Text>
                        <Text style={[styles.dVal, { color: '#16a34a' }]}>₹{aCollected.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Issued Thandal Seats:</Text>
                        <Text style={styles.dVal}>{aSeats.length} Seats Generated</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Registered Date:</Text>
                        <Text style={styles.dVal}>{admin.createdAt || 'N/A'}</Text>
                      </View>
                    </Surface>
                  </Card.Content>
                </Card>
              );
            })}
          </View>
        )}

        {/* ----------------- 3. BORROWERS DIRECTORY TAB ----------------- */}
        {activeTab === 'borrowers' && (
          <View>
            <Text style={styles.sectionTitle}>👥 All Registered Borrowers ({borrowerUsers.length})</Text>
            {borrowerUsers.map((b) => {
              const bLoans = loans.filter((l) => l.borrowerId === b.id || l.userId === b.id);
              const bSeats = digitalSeats.filter((s) => s.borrowerId === b.id || s.userId === b.id);

              return (
                <Card key={b.id} style={styles.itemCard}>
                  <Card.Content>
                    <View style={styles.cardHeaderRow}>
                      <View>
                        <Text style={styles.cardItemTitle}>👤 {b.username}</Text>
                        <Text style={styles.cardItemSub}>📞 {b.phone} • ✉️ {b.email}</Text>
                      </View>
                      <Chip compact style={{ backgroundColor: b.accountStatus === 'inactive' ? '#fee2e2' : '#dcfce7' }}>
                        <Text style={{ color: b.accountStatus === 'inactive' ? '#dc2626' : '#15803d', fontWeight: 'bold', fontSize: 10 }}>
                          {b.accountStatus === 'inactive' ? 'DEACTIVATED' : 'ACTIVE'}
                        </Text>
                      </Chip>
                    </View>

                    <Surface style={styles.detailsBox} elevation={1}>
                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Borrower UID:</Text>
                        <Text style={styles.dVal}>{b.id}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Agreement Terms:</Text>
                        <Text style={styles.dVal}>{b.hasAcceptedTerms ? `Accepted (${b.agreementVersion || 'v1.0'})` : 'Pending'}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Active Loans:</Text>
                        <Text style={styles.dVal}>{bLoans.length} Loans Associated</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Digital Seats Stamped:</Text>
                        <Text style={styles.dVal}>{bSeats.length} Verified Seats</Text>
                      </View>
                    </Surface>
                  </Card.Content>
                </Card>
              );
            })}
          </View>
        )}

        {/* ----------------- 4. ALL LOANS TAB ----------------- */}
        {activeTab === 'loans' && (
          <View>
            <Text style={styles.sectionTitle}>📋 Cross-Admin Loan Records ({filteredLoans.length})</Text>
            {filteredLoans.map((l) => (
              <Card key={l.id} style={styles.itemCard}>
                <Card.Content>
                  <View style={styles.cardHeaderRow}>
                    <View>
                      <Text style={styles.cardItemTitle}>Loan #{l.id}</Text>
                      <Text style={styles.cardItemSub}>Borrower: {l.customerName || l.borrowerUsername}</Text>
                    </View>
                    <Chip compact style={{ backgroundColor: l.status === 'completed' || l.loanStatus === 'settled' ? '#dcfce7' : '#e0e7ff' }}>
                      <Text style={{ color: '#312e81', fontWeight: 'bold', fontSize: 10 }}>
                        {(l.loanStatus || l.status || 'ACTIVE').toUpperCase()}
                      </Text>
                    </Chip>
                  </View>

                  <Surface style={styles.detailsBox} elevation={1}>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Lender (Admin ID):</Text>
                      <Text style={[styles.dVal, { color: '#312e81' }]}>{l.adminId}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Principal Amount:</Text>
                      <Text style={styles.dVal}>₹{l.amount.toLocaleString('en-IN')}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Interest Scheme:</Text>
                      <Text style={styles.dVal}>{l.interestModel}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Monthly EMI:</Text>
                      <Text style={styles.dVal}>₹{l.monthlyPayment.toLocaleString('en-IN')}/mo</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Paid / Remaining:</Text>
                      <Text style={styles.dVal}>₹{l.paidAmount.toLocaleString('en-IN')} / ₹{l.remainingBalance.toLocaleString('en-IN')}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Start Date / Due Date:</Text>
                      <Text style={styles.dVal}>{l.startDate} → {l.dueDate || l.endDate}</Text>
                    </View>
                  </Surface>
                </Card.Content>
              </Card>
            ))}
          </View>
        )}

        {/* ----------------- 5. ALL PAYMENTS TAB ----------------- */}
        {activeTab === 'payments' && (
          <View>
            <Text style={styles.sectionTitle}>💳 Cross-Admin Payments ({filteredPayments.length})</Text>
            {filteredPayments.map((p) => (
              <Card key={p.id} style={styles.itemCard}>
                <Card.Content>
                  <View style={styles.cardHeaderRow}>
                    <View>
                      <Text style={styles.cardItemTitle}>Payment #{p.id}</Text>
                      <Text style={styles.cardItemSub}>Borrower: {p.customerName || p.borrowerUsername}</Text>
                    </View>
                    <Chip compact style={{ backgroundColor: p.status === 'paid' || p.paymentStatus === 'verified' ? '#dcfce7' : '#fef3c7' }}>
                      <Text style={{ color: p.status === 'paid' || p.paymentStatus === 'verified' ? '#15803d' : '#d97706', fontWeight: 'bold', fontSize: 10 }}>
                        {(p.paymentStatus || p.status || 'PENDING').toUpperCase()}
                      </Text>
                    </Chip>
                  </View>

                  <Surface style={styles.detailsBox} elevation={1}>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Admin (Lender UID):</Text>
                      <Text style={[styles.dVal, { color: '#312e81' }]}>{p.adminId}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Loan Ref:</Text>
                      <Text style={styles.dVal}>{p.loanId}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Amount & Method:</Text>
                      <Text style={styles.dVal}>₹{p.amount.toLocaleString('en-IN')} via {p.paymentMode || p.paymentMethod}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Transaction / UTR:</Text>
                      <Text style={styles.dVal}>{p.transactionId || 'N/A'}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Submitted / Verified At:</Text>
                      <Text style={styles.dVal}>{p.createdAt} / {p.verifiedAt || 'Pending'}</Text>
                    </View>
                  </Surface>
                </Card.Content>
              </Card>
            ))}
          </View>
        )}

        {/* ----------------- 6. THANDAL SEATS TAB ----------------- */}
        {activeTab === 'seats' && (
          <View>
            <Text style={styles.sectionTitle}>🎫 Digital Thandal Seats ({filteredSeats.length})</Text>
            {filteredSeats.map((s) => (
              <Card key={s.id} style={styles.itemCard}>
                <Card.Content>
                  <View style={styles.cardHeaderRow}>
                    <View>
                      <Text style={styles.cardItemTitle}>Seat #{s.seatNumber || s.serialNumber}</Text>
                      <Text style={styles.cardItemSub}>Borrower: {s.borrowerName || s.customerName}</Text>
                    </View>
                    <Chip compact style={{ backgroundColor: '#dcfce7' }}>
                      <Text style={{ color: '#15803d', fontWeight: 'bold', fontSize: 10 }}>VERIFIED SEAT ✓</Text>
                    </Chip>
                  </View>

                  <Surface style={styles.detailsBox} elevation={1}>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Admin ID (Lender):</Text>
                      <Text style={[styles.dVal, { color: '#312e81' }]}>{s.adminId}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Serial Number:</Text>
                      <Text style={styles.dVal}>{s.serialNumber}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Amount:</Text>
                      <Text style={styles.dVal}>₹{s.amount.toLocaleString('en-IN')}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Payment Mode:</Text>
                      <Text style={styles.dVal}>{s.paymentMode || s.paymentMethod}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Admin Signature Stamp:</Text>
                      <Text style={styles.dVal}>✍️ {s.adminSignature || 'Verified Signature'}</Text>
                    </View>
                  </Surface>
                </Card.Content>
              </Card>
            ))}
          </View>
        )}

        {/* ----------------- 7. FINES TAB ----------------- */}
        {activeTab === 'fines' && (
          <View>
            <Text style={styles.sectionTitle}>🛡️ Issued Fines History ({fines.length})</Text>
            {fines.map((f) => (
              <Card key={f.id} style={styles.itemCard}>
                <Card.Content>
                  <View style={styles.cardHeaderRow}>
                    <View>
                      <Text style={styles.cardItemTitle}>Fine #{f.id}</Text>
                      <Text style={styles.cardItemSub}>Borrower: {f.customerName || f.borrowerUsername}</Text>
                    </View>
                    <Chip compact style={{ backgroundColor: f.status === 'paid' ? '#dcfce7' : f.status === 'waived' ? '#f1f5f9' : '#fee2e2' }}>
                      <Text style={{ color: f.status === 'paid' ? '#15803d' : f.status === 'waived' ? '#64748b' : '#dc2626', fontWeight: 'bold', fontSize: 10 }}>
                        {f.status.toUpperCase()}
                      </Text>
                    </Chip>
                  </View>

                  <Surface style={styles.detailsBox} elevation={1}>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Admin ID:</Text>
                      <Text style={[styles.dVal, { color: '#312e81' }]}>{f.adminId}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Fine Amount:</Text>
                      <Text style={[styles.dVal, { color: '#dc2626' }]}>₹{f.amount || f.fineAmount}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Reason:</Text>
                      <Text style={styles.dVal}>{f.reason}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Date:</Text>
                      <Text style={styles.dVal}>{f.createdAt}</Text>
                    </View>
                  </Surface>
                </Card.Content>
              </Card>
            ))}
          </View>
        )}

        {/* ----------------- 8. LOGIN AUDIT LOGS TAB ----------------- */}
        {activeTab === 'logins' && (
          <View>
            <Text style={styles.sectionTitle}>🔒 Authentication Audit Log ({loginLogs.length})</Text>
            {loginLogs.map((log) => (
              <Card key={log.id} style={styles.itemCard}>
                <Card.Content>
                  <View style={styles.cardHeaderRow}>
                    <View>
                      <Text style={styles.cardItemTitle}>{log.username} ({log.role.toUpperCase()})</Text>
                      <Text style={styles.cardItemSub}>{log.date} at {log.time}</Text>
                    </View>
                    <Chip compact style={{ backgroundColor: log.status === 'success' ? '#dcfce7' : '#fee2e2' }}>
                      <Text style={{ color: log.status === 'success' ? '#15803d' : '#dc2626', fontWeight: 'bold', fontSize: 10 }}>
                        {log.status.toUpperCase()}
                      </Text>
                    </Chip>
                  </View>
                  <Surface style={styles.detailsBox} elevation={1}>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>User ID:</Text>
                      <Text style={styles.dVal}>{log.userId}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.dLabel}>Device / Platform:</Text>
                      <Text style={styles.dVal}>{log.deviceInfo || log.platform}</Text>
                    </View>
                    {log.failureReason ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.dLabel}>Failure Reason:</Text>
                        <Text style={[styles.dVal, { color: '#dc2626' }]}>{log.failureReason}</Text>
                      </View>
                    ) : null}
                  </Surface>
                </Card.Content>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Mandatory Password Change Dialog on First Login */}
      <Portal>
        <Dialog visible={showPasswordDialog} dismissable={false}>
          <Dialog.Title style={{ fontWeight: 'bold', color: '#312e81' }}>
            🔒 Security Notice: Change Initial Password
          </Dialog.Title>
          <Dialog.Content>
            <Paragraph style={{ color: '#475569', fontSize: 13, marginBottom: 12 }}>
              Welcome History Owner. For strict security, you must update your initial default password (tp@456) before accessing the cross-admin historical records.
            </Paragraph>

            <TextInput
              label="New History Owner Password *"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              mode="outlined"
              style={{ marginBottom: 10, backgroundColor: '#ffffff' }}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
            />

            <TextInput
              label="Confirm New Password *"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              mode="outlined"
              style={{ marginBottom: 10, backgroundColor: '#ffffff' }}
              outlineColor="#cbd5e1"
              activeOutlineColor="#312e81"
            />

            {passwordError ? (
              <Surface style={styles.errorSurface} elevation={1}>
                <Text style={{ color: '#dc2626', fontSize: 12, fontWeight: 'bold' }}>⚠️ {passwordError}</Text>
              </Surface>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              mode="contained"
              buttonColor="#312e81"
              loading={isUpdatingPassword}
              disabled={isUpdatingPassword}
              onPress={handlePasswordChangeSubmit}
            >
              Update Password & Proceed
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
  topBar: {
    backgroundColor: '#0f172a',
    paddingTop: 12,
    paddingBottom: 14,
    paddingHorizontal: 16,
  },
  topBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ownerBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1e293b',
    justifyContent: 'center',
    alignItems: 'center',
  },
  portalTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  portalSubtitle: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  logoutBtn: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  logoutBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  contentContainer: {
    padding: 12,
    maxWidth: 600,
    alignSelf: 'center',
    width: '100%',
    paddingBottom: 32,
  },
  tabsScroll: {
    marginVertical: 10,
  },
  tabButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#e2e8f0',
    marginRight: 8,
  },
  activeTabButton: {
    backgroundColor: '#312e81',
  },
  tabText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#475569',
  },
  activeTabText: {
    color: '#ffffff',
  },
  filterCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 12,
  },
  filterCardTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 8,
  },
  searchInput: {
    backgroundColor: '#ffffff',
    marginBottom: 8,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#64748b',
    width: 60,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    marginRight: 6,
  },
  activeFilterChip: {
    backgroundColor: '#312e81',
  },
  filterChipText: {
    fontSize: 11,
    color: '#475569',
  },
  activeFilterChipText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  exportRow: {
    flexDirection: 'row',
    marginTop: 8,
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
  metricVal: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
    marginTop: 2,
  },
  metricSub: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginTop: 8,
  },
  sectionHeaderTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  rowMainText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  rowSubText: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
    marginVertical: 8,
  },
  itemCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 10,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardItemTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  cardItemSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  detailsBox: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  dLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },
  dVal: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#0f172a',
    textAlign: 'right',
  },
  errorSurface: {
    padding: 8,
    backgroundColor: '#fef2f2',
    borderRadius: 6,
    marginTop: 6,
  },
});
