import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import {
  Text,
  Card,
  Button,
  TextInput,
  useTheme,
  Surface,
  Chip,
  Portal,
  Dialog,
  Paragraph,
  Divider,
} from 'react-native-paper';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import { FirebaseService } from '../../services/firebaseService';
import { LoginHistoryItem } from '../../types';
import AnimatedSidebar from '../../components/AnimatedSidebar';
import { downloadCsvFile } from '../../utils/excelGenerator';

export default function LoginHistoryScreen({ navigation }: any) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { role, currentUser } = useSelector((state: RootState) => state.auth);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [historyList, setHistoryList] = useState<LoginHistoryItem[]>([]);
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'borrower' | 'failed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isClearing, setIsClearing] = useState(false);
  const [showClearDialog, setShowClearDialog] = useState(false);

  useEffect(() => {
    const unsubscribe = FirebaseService.subscribeToLoginHistory((list) => {
      setHistoryList(list);
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  const filteredHistory = historyList.filter((item) => {
    // Filter by category
    if (filterRole === 'admin' && item.role !== 'admin') return false;
    if (filterRole === 'borrower' && item.role !== 'borrower') return false;
    if (filterRole === 'failed' && item.status !== 'failed') return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = item.username?.toLowerCase().includes(q);
      const matchEmail = item.email?.toLowerCase().includes(q);
      const matchPhone = item.phone?.includes(q);
      const matchDevice = item.deviceInfo?.toLowerCase().includes(q);
      return matchName || matchEmail || matchPhone || matchDevice;
    }
    return true;
  });

  const handleExportCsv = async () => {
    if (historyList.length === 0) {
      alert('⚠️ No login records available to export.');
      return;
    }
    const headers = ['Log ID', 'Username', 'Role', 'Status', 'Date', 'Time', 'Platform/Device', 'Failure Reason'];
    const rows = historyList.map((h) => [
      h.id,
      h.username,
      h.role.toUpperCase(),
      h.status.toUpperCase(),
      h.date,
      h.time,
      h.deviceInfo || h.platform,
      h.failureReason || 'None',
    ]);
    await downloadCsvFile(`THANDAL_LOGIN_AUDIT_REPORT_${Date.now()}`, headers, rows);
  };

  const handleClearHistoryConfirm = async () => {
    setIsClearing(true);
    try {
      await FirebaseService.clearLoginHistory();
      setShowClearDialog(false);
      alert('✅ Login History cleared successfully.');
    } catch (e) {
      alert('⚠️ Failed to clear login history.');
    } finally {
      setIsClearing(false);
    }
  };

  // Only Admin has access
  if (role !== 'admin') {
    return (
      <View style={styles.accessDeniedContainer}>
        <Surface style={styles.accessDeniedCard} elevation={3}>
          <Text style={{ fontSize: 36, textAlign: 'center', marginBottom: 10 }}>🔒</Text>
          <Text style={styles.accessDeniedTitle}>Admin Access Only</Text>
          <Text style={styles.accessDeniedSub}>
            Login history and audit records are strictly restricted to Chief Administrators.
          </Text>
          <Button
            mode="contained"
            buttonColor="#312e81"
            style={{ marginTop: 16 }}
            onPress={() => navigation.navigate('UserDashboardTab')}
          >
            Return to Borrower Dashboard
          </Button>
        </Surface>
      </View>
    );
  }

  return (
    <View style={styles.mainWrapper}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="LoginHistory"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Top Header */}
        <View style={styles.topHeaderBar}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>🔒 Login History & Audit Log</Text>
            <Text style={styles.headerSubtitle}>Real-Time User & Admin Authentication Records</Text>
          </View>
        </View>

        {/* Primary Action Buttons */}
        <View style={styles.actionBar}>
          <Button
            mode="contained"
            buttonColor="#312e81"
            icon="file-excel-outline"
            style={{ flex: 1, marginRight: 6, borderRadius: 10 }}
            contentStyle={{ height: 38 }}
            onPress={handleExportCsv}
          >
            Export Log (.CSV)
          </Button>

          <Button
            mode="outlined"
            textColor="#dc2626"
            icon="trash-can-outline"
            style={{ borderColor: '#fca5a5', borderRadius: 10 }}
            contentStyle={{ height: 38 }}
            onPress={() => setShowClearDialog(true)}
          >
            Clear Log
          </Button>
        </View>

        {/* Filter Pills */}
        <View style={styles.filterRow}>
          {[
            { id: 'all', label: `All (${historyList.length})` },
            { id: 'admin', label: `👑 Admins (${historyList.filter((h) => h.role === 'admin').length})` },
            { id: 'borrower', label: `👤 Borrowers (${historyList.filter((h) => h.role === 'borrower').length})` },
            { id: 'failed', label: `⚠️ Failed (${historyList.filter((h) => h.status === 'failed').length})` },
          ].map((f) => {
            const isSelected = filterRole === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                style={[styles.filterPill, isSelected ? styles.filterPillActive : {}]}
                onPress={() => setFilterRole(f.id as any)}
              >
                <Text style={[styles.filterPillText, isSelected ? styles.filterPillTextActive : {}]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Search Input */}
        <TextInput
          placeholder="Search by username, device, email..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          mode="outlined"
          left={<TextInput.Icon icon="magnify" />}
          style={styles.searchInput}
          outlineColor="#cbd5e1"
          activeOutlineColor="#312e81"
        />

        {/* History Records List */}
        {filteredHistory.length === 0 ? (
          <Surface style={styles.emptyCard} elevation={1}>
            <Text style={{ fontSize: 28, marginBottom: 6 }}>📜</Text>
            <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#0f172a' }}>No Login Records Found</Text>
            <Text style={{ fontSize: 11, color: '#64748b', textAlign: 'center', marginTop: 2 }}>
              When borrowers or admins authenticate, their login timestamps and device info will appear here.
            </Text>
          </Surface>
        ) : (
          filteredHistory.map((item) => {
            const isSuccess = item.status === 'success';
            const isAdmin = item.role === 'admin';
            return (
              <Surface key={item.id} style={styles.historyCard} elevation={1}>
                <View style={styles.cardTopRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <View
                      style={[
                        styles.roleBadge,
                        { backgroundColor: isAdmin ? '#312e81' : '#4338ca' },
                      ]}
                    >
                      <Text style={{ color: '#ffffff', fontWeight: 'bold', fontSize: 10 }}>
                        {isAdmin ? '👑 ADMIN' : '👤 BORROWER'}
                      </Text>
                    </View>
                    <Text style={styles.usernameText}>{item.username}</Text>
                  </View>

                  <Chip
                    compact
                    style={{
                      backgroundColor: isSuccess ? '#dcfce7' : '#fee2e2',
                    }}
                  >
                    <Text
                      style={{
                        color: isSuccess ? '#15803d' : '#dc2626',
                        fontSize: 9,
                        fontWeight: 'bold',
                      }}
                    >
                      {isSuccess ? '✓ SUCCESS' : '✗ FAILED'}
                    </Text>
                  </Chip>
                </View>

                <Divider style={{ marginVertical: 6 }} />

                <View style={styles.metaRow}>
                  <Text style={styles.metaLabel}>📅 Date & Time:</Text>
                  <Text style={styles.metaVal}>{item.date} • {item.time}</Text>
                </View>

                <View style={styles.metaRow}>
                  <Text style={styles.metaLabel}>📱 Device & OS:</Text>
                  <Text style={[styles.metaVal, { color: '#0284c7' }]}>{item.deviceInfo || item.platform}</Text>
                </View>

                {item.email || item.phone ? (
                  <View style={styles.metaRow}>
                    <Text style={styles.metaLabel}>📞 Contact:</Text>
                    <Text style={styles.metaVal}>{item.phone || item.email}</Text>
                  </View>
                ) : null}

                {!isSuccess && item.failureReason ? (
                  <View style={styles.errorBanner}>
                    <Text style={{ color: '#b91c1c', fontSize: 10, fontWeight: 'bold' }}>
                      ⚠️ Failure Reason: {item.failureReason}
                    </Text>
                  </View>
                ) : null}
              </Surface>
            );
          })
        )}
      </ScrollView>

      {/* Clear Confirmation Dialog */}
      <Portal>
        <Dialog visible={showClearDialog} onDismiss={() => setShowClearDialog(false)}>
          <Dialog.Title style={{ color: '#dc2626', fontWeight: 'bold', fontSize: 16 }}>
            🗑️ Clear All Login History?
          </Dialog.Title>
          <Dialog.Content>
            <Paragraph style={{ fontSize: 13, color: '#1e293b' }}>
              Are you sure you want to permanently delete all login history audit records from Firebase? This action cannot be undone.
            </Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowClearDialog(false)} textColor="#64748b">
              Cancel
            </Button>
            <Button
              buttonColor="#dc2626"
              textColor="#ffffff"
              loading={isClearing}
              disabled={isClearing}
              onPress={handleClearHistoryConfirm}
            >
              Clear Now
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
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterPillActive: {
    backgroundColor: '#312e81',
    borderColor: '#312e81',
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  filterPillTextActive: {
    color: '#ffffff',
  },
  searchInput: {
    marginBottom: 12,
    backgroundColor: '#ffffff',
  },
  historyCard: {
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 8,
  },
  usernameText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 2,
  },
  metaLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  metaVal: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1e293b',
  },
  errorBanner: {
    backgroundColor: '#fef2f2',
    padding: 6,
    borderRadius: 6,
    marginTop: 4,
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  accessDeniedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 20,
  },
  accessDeniedCard: {
    padding: 24,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    maxWidth: 380,
    width: '100%',
  },
  accessDeniedTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#dc2626',
  },
  accessDeniedSub: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 6,
  },
});
