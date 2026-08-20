import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Image, Alert } from 'react-native';
import { Text, Card, Button, TextInput, Surface, useTheme, SegmentedButtons } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { setAdminSignature, updatePaymentSettings } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import AnimatedSidebar from '../../components/AnimatedSidebar';
import ImagePickerUploader from '../../components/ImagePickerUploader';
import SignaturePad from '../../components/SignaturePad';

export default function AdminSignatureScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const currentUser = useSelector((state: RootState) => state.auth.currentUser);
  const { paymentSettings, paymentSettingsMap } = useSelector((state: RootState) => state.thandal);

  const adminId = currentUser?.id || currentUser?.uid || 'admin_master';
  const adminName = currentUser?.username || 'Admin';
  const currentAdminSettings = paymentSettingsMap[adminId] || paymentSettings;

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [sigMode, setSigMode] = useState<'draw' | 'type' | 'upload'>('draw');
  const [typedSignature, setTypedSignature] = useState(
    currentAdminSettings.adminSignature || `${adminName} Official Signature`
  );
  const [activeSigUrl, setActiveSigUrl] = useState(
    currentAdminSettings.adminSignatureUrl || currentAdminSettings.adminSignature || ''
  );
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveSignature = async (sigValue?: string) => {
    const finalSig = sigValue || (sigMode === 'type' ? typedSignature.trim() : activeSigUrl.trim());
    if (!finalSig) {
      Alert.alert('Signature Required', 'Please enter, draw, or upload a valid signature!');
      return;
    }

    setIsSaving(true);
    try {
      dispatch(setAdminSignature(finalSig));
      dispatch(
        updatePaymentSettings({
          adminId,
          adminSignature: finalSig,
          adminSignatureUrl: finalSig,
        })
      );
      await FirebaseService.saveAdminSignature(adminId, finalSig);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
      Alert.alert('Signature Updated', '✅ Digital signature successfully saved for this Admin account.');
    } catch (e: any) {
      Alert.alert('Save Error', e?.message || 'Failed to save signature.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.mainWrapper}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="AdminSignature"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Mobile Header Bar */}
        <View style={styles.topHeaderBar}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>✍️ Admin Digital Signature</Text>
            <Text style={styles.headerSubtitle}>
              Admin: {adminName} • Stamped on Digital Thandal Seats
            </Text>
          </View>
        </View>

        {/* Live Active Signature Preview */}
        <Card style={styles.previewCard}>
          <Card.Content style={{ alignItems: 'center', paddingVertical: 16 }}>
            <Text style={styles.previewTitle}>Active Admin Legal Stamp</Text>
            <Text style={styles.previewSub}>
              Automatically stamped on verified digital thandal seats and official receipts.
            </Text>

            <Surface style={styles.signatureDisplayBox} elevation={2}>
              {currentAdminSettings.adminSignatureUrl &&
              (currentAdminSettings.adminSignatureUrl.startsWith('http') ||
                currentAdminSettings.adminSignatureUrl.startsWith('data:image')) ? (
                <Image
                  source={{ uri: currentAdminSettings.adminSignatureUrl }}
                  style={{ width: 220, height: 70 }}
                  resizeMode="contain"
                />
              ) : (
                <Text style={styles.signatureScript}>
                  {currentAdminSettings.adminSignature || `${adminName} Official Signature`}
                </Text>
              )}
              <View style={styles.stampBadge}>
                <Text style={{ color: '#15803d', fontSize: 10, fontWeight: 'bold' }}>
                  ✓ OFFICIAL LENDER SIGNATURE STAMP
                </Text>
              </View>
            </Surface>
          </Card.Content>
        </Card>

        {/* Mode Selector & Configuration */}
        <Card style={styles.card}>
          <Card.Title
            title="⚙️ Configure & Replace Signature"
            titleStyle={{ fontWeight: 'bold', color: '#0f172a', fontSize: 15 }}
          />
          <Card.Content>
            <SegmentedButtons
              value={sigMode}
              onValueChange={(val) => setSigMode(val as any)}
              buttons={[
                { value: 'draw', label: '✍️ Draw' },
                { value: 'type', label: '⌨️ Type' },
                { value: 'upload', label: '📷 Gallery' },
              ]}
              style={{ marginBottom: 14 }}
            />

            {sigMode === 'draw' && (
              <View>
                <SignaturePad
                  onSave={(dataUrl) => {
                    setActiveSigUrl(dataUrl);
                    handleSaveSignature(dataUrl);
                  }}
                  onClear={() => setActiveSigUrl('')}
                />
              </View>
            )}

            {sigMode === 'type' && (
              <View>
                <TextInput
                  label="Official Digital Signature Text *"
                  value={typedSignature}
                  onChangeText={setTypedSignature}
                  mode="outlined"
                  placeholder={`e.g. ${adminName} Official Signature`}
                  style={{ marginBottom: 10, backgroundColor: '#ffffff' }}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                />
                <Button
                  mode="contained"
                  buttonColor="#312e81"
                  icon="content-save"
                  loading={isSaving}
                  disabled={isSaving}
                  style={{ borderRadius: 10, marginTop: 4 }}
                  onPress={() => handleSaveSignature(typedSignature)}
                >
                  Save Typed Signature
                </Button>
              </View>
            )}

            {sigMode === 'upload' && (
              <View>
                <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#334155', marginBottom: 4 }}>
                  Official Signature Image (Gallery / File Picker)
                </Text>
                <ImagePickerUploader
                  label="Select Signature Image from Gallery"
                  storagePath={`adminSignatures/${adminId}_signature.jpg`}
                  currentImageUrl={activeSigUrl}
                  onUploadSuccess={(url) => {
                    setActiveSigUrl(url);
                    handleSaveSignature(url);
                  }}
                  onRemove={() => {
                    setActiveSigUrl('');
                  }}
                  buttonColor="#312e81"
                />
              </View>
            )}

            {isSaved && (
              <Surface style={styles.savedAlert} elevation={1}>
                <Text style={{ color: '#15803d', fontWeight: 'bold', fontSize: 12, textAlign: 'center' }}>
                  ✓ Admin Signature Saved Successfully!
                </Text>
              </Surface>
            )}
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
  previewCard: {
    borderRadius: 14,
    backgroundColor: '#ffffff',
    marginBottom: 12,
    width: '100%',
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  previewSub: {
    fontSize: 11,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 10,
  },
  signatureDisplayBox: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    borderColor: '#cbd5e1',
    borderWidth: 1,
    width: '100%',
  },
  signatureScript: {
    fontSize: 20,
    color: '#312e81',
    fontWeight: 'bold',
    fontStyle: 'italic',
    marginVertical: 6,
  },
  stampBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    marginTop: 6,
  },
  card: {
    borderRadius: 14,
    backgroundColor: '#ffffff',
    width: '100%',
  },
  savedAlert: {
    backgroundColor: '#dcfce7',
    padding: 8,
    borderRadius: 8,
    marginTop: 10,
  },
});
