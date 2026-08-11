import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Text, Card, Button, TextInput, Surface, Chip, Avatar, useTheme } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function BorrowersListScreen({ navigation }: any) {
  const theme = useTheme();
  const { users, loans, payments, fines } = useSelector((state: RootState) => state.thandal);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBorrowerId, setSelectedBorrowerId] = useState<string | null>(null);

  // STRICTLY filter only registered borrowers (role === 'borrower' or 'user', exclude admin and demo user_1)
  const registeredBorrowers = users.filter(
    (u) => (u.role || 'borrower').toLowerCase() !== 'admin' && u.id !== 'user_1'
  );

  const filteredBorrowers = registeredBorrowers.filter((b) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (b.username && b.username.toLowerCase().includes(q)) ||
      (b.phone && b.phone.includes(q)) ||
      (b.email && b.email.toLowerCase().includes(q))
    );
  });

  const selectedBorrower = registeredBorrowers.find((b) => b.id === selectedBorrowerId) || null;
  const borrowerLoans = selectedBorrower
    ? loans.filter(
        (l) =>
          l.userId === selectedBorrower.id ||
          (l.customerName && selectedBorrower.username && l.customerName.toLowerCase() === selectedBorrower.username.toLowerCase())
      )
    : [];
  const activeLoan = borrowerLoans.find((l) => l.status === 'active') || borrowerLoans[0] || null;

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Borrowers"
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Registered Borrowers Directory</Text>
            <Text style={styles.headerSubtitle}>
              {registeredBorrowers.length} Real Registered Borrowers in Firebase
            </Text>
          </View>
          <Button
            mode="contained"
            buttonColor="#312e81"
            compact
            icon="plus"
            onPress={() => navigation.navigate('CreateLoanTab')}
          >
            New Loan
          </Button>
        </View>

        {/* Search Bar */}
        <TextInput
          placeholder="Search by borrower name, phone, or email..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          mode="outlined"
          left={<TextInput.Icon icon="magnify" />}
          style={styles.searchInput}
          outlineColor="#cbd5e1"
          activeOutlineColor="#312e81"
        />

        {/* Borrowers List Grid */}
        {filteredBorrowers.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Card.Content style={{ alignItems: 'center', paddingVertical: 32 }}>
              <Text style={{ fontSize: 40, marginBottom: 8 }}>👥</Text>
              <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1e293b' }}>
                {registeredBorrowers.length === 0
                  ? 'No Registered Borrowers Found'
                  : `No borrowers matching "${searchQuery}"`}
              </Text>
              <Text style={{ color: '#64748b', fontSize: 13, textAlign: 'center', marginTop: 4 }}>
                Only real borrowers who register via the Borrower Portal appear here.
              </Text>
            </Card.Content>
          </Card>
        ) : (
          filteredBorrowers.map((borrower) => {
            const bLoans = loans.filter(
              (l) =>
                l.userId === borrower.id ||
                (l.customerName && borrower.username && l.customerName.toLowerCase() === borrower.username.toLowerCase())
            );
            const bActiveLoan = bLoans.find((l) => l.status === 'active') || bLoans[0] || null;
            const isSelected = selectedBorrowerId === borrower.id;

            return (
              <Card
                key={borrower.id}
                style={[styles.borrowerCard, isSelected ? { borderColor: '#312e81', borderWidth: 2 } : {}]}
              >
                <Card.Content>
                  <View style={styles.borrowerRow}>
                    {borrower.profilePhoto ? (
                      <Avatar.Image size={50} source={{ uri: borrower.profilePhoto }} />
                    ) : (
                      <Avatar.Text
                        size={50}
                        label={borrower.username.substring(0, 2).toUpperCase()}
                        style={{ backgroundColor: '#312e81' }}
                      />
                    )}

                    <View style={{ marginLeft: 14, flex: 1 }}>
                      <Text style={styles.borrowerName}>{borrower.username}</Text>
                      <Text style={styles.borrowerContact}>
                        📞 {borrower.phone || 'No phone'} • ✉️ {borrower.email || 'No email'}
                      </Text>
                      <Text style={styles.regDate}>Registered: {borrower.createdAt || 'Active'}</Text>
                    </View>

                    <View style={{ alignItems: 'flex-end' }}>
                      <Chip
                        compact
                        style={{
                          backgroundColor: bActiveLoan ? '#dcfce7' : '#f1f5f9',
                          marginBottom: 6,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            color: bActiveLoan ? '#15803d' : '#64748b',
                            fontWeight: 'bold',
                          }}
                        >
                          {bActiveLoan ? `LOAN: ${bActiveLoan.status.toUpperCase()}` : 'NO LOAN'}
                        </Text>
                      </Chip>
                      <Chip compact style={{ backgroundColor: '#e0e7ff' }}>
                        <Text style={{ fontSize: 10, color: '#312e81', fontWeight: 'bold' }}>
                          {borrower.hasAcceptedTerms || borrower.agreementStatus === 'accepted' ? 'AGREEMENT SIGNED ✓' : 'PENDING TERMS'}
                        </Text>
                      </Chip>
                    </View>
                  </View>

                  {/* Quick Financial Summary */}
                  {bActiveLoan ? (
                    <Surface style={styles.loanSummaryBox} elevation={1}>
                      <View style={styles.summaryItem}>
                        <Text style={styles.sumLabel}>Loan Amount</Text>
                        <Text style={styles.sumVal}>₹{bActiveLoan.amount.toLocaleString('en-IN')}</Text>
                      </View>
                      <View style={styles.summaryItem}>
                        <Text style={styles.sumLabel}>Paid</Text>
                        <Text style={[styles.sumVal, { color: '#16a34a' }]}>
                          ₹{bActiveLoan.paidAmount.toLocaleString('en-IN')}
                        </Text>
                      </View>
                      <View style={styles.summaryItem}>
                        <Text style={styles.sumLabel}>Remaining</Text>
                        <Text style={[styles.sumVal, { color: '#dc2626' }]}>
                          ₹{bActiveLoan.remainingBalance.toLocaleString('en-IN')}
                        </Text>
                      </View>
                      <View style={styles.summaryItem}>
                        <Text style={styles.sumLabel}>Monthly EMI</Text>
                        <Text style={[styles.sumVal, { color: '#312e81' }]}>
                          ₹{bActiveLoan.monthlyPayment.toLocaleString('en-IN')}
                        </Text>
                      </View>
                    </Surface>
                  ) : null}

                  {/* Actions */}
                  <View style={styles.actionsRow}>
                    {bActiveLoan ? (
                      <Button
                        mode="outlined"
                        compact
                        textColor="#312e81"
                        style={{ flex: 1, marginRight: 8 }}
                        onPress={() => setSelectedBorrowerId(isSelected ? null : borrower.id)}
                      >
                        {isSelected ? 'Hide Details' : 'View Full Details'}
                      </Button>
                    ) : (
                      <Button
                        mode="contained"
                        compact
                        buttonColor="#312e81"
                        style={{ flex: 1, marginRight: 8 }}
                        onPress={() => navigation.navigate('CreateLoanTab')}
                      >
                        ➕ Issue Loan to {borrower.username}
                      </Button>
                    )}

                    <Button
                      mode="text"
                      compact
                      textColor="#4338ca"
                      onPress={() => navigation.navigate('AdminPaymentTab')}
                    >
                      Verify Payments
                    </Button>
                  </View>
                </Card.Content>
              </Card>
            );
          })
        )}
      </ScrollView>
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
  searchInput: {
    marginBottom: 16,
    backgroundColor: '#ffffff',
  },
  emptyCard: {
    borderRadius: 16,
    backgroundColor: '#ffffff',
  },
  borrowerCard: {
    borderRadius: 16,
    backgroundColor: '#ffffff',
    marginBottom: 12,
  },
  borrowerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  borrowerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  borrowerContact: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  regDate: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  loanSummaryBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    marginTop: 12,
  },
  summaryItem: {
    alignItems: 'center',
  },
  sumLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  sumVal: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    marginTop: 12,
    alignItems: 'center',
  },
});
