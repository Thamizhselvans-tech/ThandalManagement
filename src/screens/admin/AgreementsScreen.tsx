import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Card, Button, TextInput, Chip, SegmentedButtons, Surface, useTheme } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import { downloadDocument } from '../../utils/pdfGenerator';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function AgreementsScreen({ navigation }: any) {
  const theme = useTheme();
  const agreements = useSelector((state: RootState) => state.thandal.agreements);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLang, setFilterLang] = useState<'All' | 'English' | 'Tamil'>('All');

  const handleDownloadAgreementPdf = (agreement: any) => {
    downloadDocument({
      title: `Signed Loan Agreement - ${agreement.username}`,
      docType: 'agreement',
      customerName: agreement.username,
      customerPhone: agreement.phone,
      amount: 50000,
      date: new Date(agreement.acceptanceDate).toLocaleDateString('en-IN'),
      loanId: agreement.id || 'LN-2026-AGR',
      adminSignature: 'Thamizhprabha Official Signature',
      language: agreement.language,
    });
  };

  const filteredAgreements = agreements.filter((a) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (a.username && a.username.toLowerCase().includes(q)) ||
      (a.email && a.email.toLowerCase().includes(q)) ||
      (a.phone && a.phone.includes(searchQuery));

    const matchesLang = filterLang === 'All' || a.language === filterLang;

    return matchesSearch && matchesLang;
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Agreements"
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>📜 Signed Agreements Audit</Text>
            <Text style={styles.headerSubtitle}>
              Legally Verified Borrower Contracts ({agreements.length} Total)
            </Text>
          </View>
          <View style={{ width: 24 }} />
        </View>

        {/* Search Input */}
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

        {/* Filter Buttons */}
        <Text style={styles.filterTitle}>Filter by Contract Language:</Text>
        <SegmentedButtons
          value={filterLang}
          onValueChange={(val) => setFilterLang(val as any)}
          buttons={[
            { value: 'All', label: 'All Contracts' },
            { value: 'English', label: '🇬🇧 English' },
            { value: 'Tamil', label: '🇮🇳 தமிழ் (Tamil)' },
          ]}
          style={{ marginBottom: 16 }}
        />

        {/* Agreements List */}
        {filteredAgreements.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Card.Content style={{ alignItems: 'center', paddingVertical: 32 }}>
              <Text style={{ fontSize: 36, marginBottom: 8 }}>📜</Text>
              <Text style={{ color: '#64748b', fontSize: 14, fontWeight: 'bold' }}>
                No agreements found matching "{searchQuery}".
              </Text>
            </Card.Content>
          </Card>
        ) : (
          filteredAgreements.map((agreement) => (
            <Card key={agreement.id} style={styles.agreementCard}>
              <Card.Content>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.usernameText}>{agreement.username}</Text>
                    <Text style={styles.contactText}>
                      📞 {agreement.phone} • ✉️ {agreement.email}
                    </Text>
                  </View>
                  <Chip icon="check-decagram" style={styles.acceptedChip}>
                    <Text style={{ color: '#15803d', fontWeight: 'bold', fontSize: 11 }}>ACCEPTED & SIGNED</Text>
                  </Chip>
                </View>

                {/* Details Box */}
                <Surface style={styles.detailsBox} elevation={1}>
                  <View style={styles.detailRow}>
                    <Text style={styles.label}>Agreement Version:</Text>
                    <Text style={styles.val}>{agreement.agreementVersion || 'v1.0'}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.label}>Language Selected:</Text>
                    <Text style={styles.val}>
                      {agreement.language === 'Tamil' ? '🇮🇳 தமிழ் (Tamil)' : '🇬🇧 English'}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.label}>Verification Method:</Text>
                    <Text style={[styles.val, { color: '#312e81' }]}>
                      {agreement.verificationMethod || 'Digital Signature'}
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.label}>
                      {agreement.verificationMethod === 'Digital Signature' ? 'Signature Data:' : 'OTP Code:'}
                    </Text>
                    <Text style={[styles.val, { color: '#0284c7' }]}>
                      {agreement.signatureData || agreement.signature
                        ? `✍️ ${agreement.signatureData || agreement.signature}`
                        : `📱 ${agreement.otpCode || 'Verified'}`}
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.label}>Signed Date & Timestamp:</Text>
                    <Text style={styles.val}>{new Date(agreement.acceptanceDate).toLocaleString()}</Text>
                  </View>
                </Surface>

                <Button
                  mode="contained"
                  buttonColor="#312e81"
                  icon="file-pdf-box"
                  style={{ marginTop: 12, borderRadius: 10 }}
                  onPress={() => handleDownloadAgreementPdf(agreement)}
                >
                  Download Signed Agreement PDF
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
    maxWidth: 800,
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
    backgroundColor: '#ffffff',
    marginBottom: 12,
  },
  filterTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#312e81',
    marginBottom: 6,
  },
  emptyCard: {
    borderRadius: 14,
    backgroundColor: '#ffffff',
  },
  agreementCard: {
    marginBottom: 16,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderLeftWidth: 4,
    borderLeftColor: '#312e81',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  usernameText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  contactText: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  acceptedChip: {
    backgroundColor: '#dcfce7',
  },
  detailsBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 3,
  },
  label: {
    fontSize: 12,
    color: '#64748b',
  },
  val: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1e293b',
  },
});
