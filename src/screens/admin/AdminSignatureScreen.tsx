import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Text, Card, Button, TextInput, Surface, useTheme, SegmentedButtons } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store';
import { setAdminSignature, updatePaymentSettings } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import AnimatedSidebar from '../../components/AnimatedSidebar';
import ImagePickerUploader from '../../components/ImagePickerUploader';

export default function AdminSignatureScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { paymentSettings } = useSelector((state: RootState) => state.thandal);
  const currentUser = useSelector((state: RootState) => state.auth.currentUser);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [sigMode, setSigMode] = useState<'type' | 'upload'>('type');
  const [typedSignature, setTypedSignature] = useState(
    paymentSettings.adminSignature || 'Thamizhprabha Official Signature'
  );
  const [uploadedImageUrl, setUploadedImageUrl] = useState(paymentSettings.adminSignatureUrl || '');
  const [isSaved, setIsSaved] = useState(false);

  const adminId = currentUser?.id || 'admin_master';

  const handleSaveSignature = async () => {
    const activeSig = sigMode === 'upload' && uploadedImageUrl.trim() ? uploadedImageUrl.trim() : typedSignature.trim();
    if (!activeSig) {
      alert('Please enter or upload a valid signature!');
      return;
    }

    dispatch(setAdminSignature(activeSig));
    await FirebaseService.saveAdminSignature(activeSig);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="AdminSignature"
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>✍️ Admin Digital Signature</Text>
            <Text style={styles.headerSubtitle}>
              Official signature stamped on Digital Thandal Seats & Verified Receipts
            </Text>
          </View>
          <View style={{ width: 30 }} />
        </View>

        {/* Live Active Signature Preview */}
        <Card style={styles.previewCard}>
          <Card.Content style={{ alignItems: 'center', paddingVertical: 20 }}>
            <Text style={styles.previewTitle}>Active Admin Signature on Legal Documents</Text>
            <Text style={styles.previewSub}>
              This digital signature will automatically stamp on all verified Thandal Seats and Receipts.
            </Text>

            <Surface style={styles.signatureDisplayBox} elevation={2}>
              {paymentSettings.adminSignatureUrl && (paymentSettings.adminSignatureUrl.startsWith('http') || paymentSettings.adminSignatureUrl.startsWith('data:image')) ? (
                <Image
                  source={{ uri: paymentSettings.adminSignatureUrl }}
                  style={{ width: 220, height: 80, resizeMode: 'contain' }}
                />
              ) : (
                <Text style={styles.signatureScript}>
                  {paymentSettings.adminSignature || 'Thamizhprabha Official Signature'}
                </Text>
              )}
              <View style={styles.stampBadge}>
                <Text style={{ color: '#15803d', fontSize: 11, fontWeight: 'bold' }}>
                  ✓ OFFICIAL LENDER SIGNATURE
                </Text>
              </View>
            </Surface>
          </Card.Content>
        </Card>

        {/* Edit / Update Signature */}
        <Card style={styles.card}>
          <Card.Title
            title="⚙️ Configure & Replace Signature"
            titleStyle={{ fontWeight: 'bold', color: '#0f172a' }}
          />
          <Card.Content>
            <SegmentedButtons
              value={sigMode}
              onValueChange={(val) => setSigMode(val as any)}
              buttons={[
                { value: 'type', label: '✍️ Type Signature' },
                { value: 'upload', label: '📷 Upload Image' },
              ]}
              style={{ marginBottom: 16 }}
            />

            {sigMode === 'type' ? (
              <View>
                <TextInput
                  label="Official Digital Signature Text *"
                  value={typedSignature}
                  onChangeText={setTypedSignature}
                  mode="outlined"
                  placeholder="e.g. Thamizhprabha Official Signature"
                  style={{ marginBottom: 12, backgroundColor: '#ffffff' }}
                  outlineColor="#cbd5e1"
                  activeOutlineColor="#312e81"
                />
                <Text style={styles.helperText}>
                  Your typed name will be styled in legal script font on all borrower seats & receipts.
                </Text>
              </View>
            ) : (
              <View>
                <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#334155', marginBottom: 4 }}>
                  Official Signature Image (Gallery / File Picker)
                </Text>
                <ImagePickerUploader
                  label="Select Signature Image from Gallery"
                  storagePath={`adminSignatures/${adminId}/signature.jpg`}
                  currentImageUrl={uploadedImageUrl}
                  onUploadSuccess={(url) => {
                    setUploadedImageUrl(url);
                    dispatch(setAdminSignature(url));
                    FirebaseService.saveAdminSignature(url);
                  }}
                  onRemove={() => {
                    setUploadedImageUrl('');
                    dispatch(setAdminSignature(typedSignature));
                  }}
                  buttonColor="#312e81"
                />
              </View>
            )}

            {isSaved && (
              <Surface style={styles.savedAlert} elevation={1}>
                <Text style={{ color: '#15803d', fontWeight: 'bold', fontSize: 13, textAlign: 'center' }}>
                  ✓ Admin Signature Saved Successfully to Firebase Realtime Database!
                </Text>
              </Surface>
            )}

            <Button
              mode="contained"
              buttonColor="#312e81"
              icon="content-save"
              style={{ marginTop: 8, borderRadius: 10 }}
              contentStyle={{ paddingVertical: 6 }}
              onPress={handleSaveSignature}
            >
              Save & Apply Active Signature
            </Button>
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
  previewCard: {
    borderRadius: 16,
    backgroundColor: '#ffffff',
    marginBottom: 16,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  previewSub: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  signatureDisplayBox: {
    padding: 20,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    borderColor: '#cbd5e1',
    borderWidth: 1,
    width: '100%',
  },
  signatureScript: {
    fontFamily: 'Brush Script MT',
    fontSize: 28,
    color: '#312e81',
    marginVertical: 8,
  },
  stampBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  card: {
    borderRadius: 16,
    backgroundColor: '#ffffff',
  },
  helperText: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 12,
  },
  savedAlert: {
    backgroundColor: '#dcfce7',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
});
