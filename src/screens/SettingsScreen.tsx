import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Text, Card, Switch, TextInput, Button, useTheme, Surface, Portal, Dialog, Paragraph } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../redux/store';
import { updatePaymentSettings } from '../redux/slices/thandalSlice';
import { FirebaseService } from '../services/firebaseService';
import { useAppTheme } from '../context/ThemeContext';
import AnimatedSidebar from '../components/AnimatedSidebar';
import ImagePickerUploader from '../components/ImagePickerUploader';

export default function SettingsScreen({ navigation }: any) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { role } = useSelector((state: RootState) => state.auth);
  const { paymentSettings } = useSelector((state: RootState) => state.thandal);
  const { isDarkMode, toggleTheme } = useAppTheme();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [upiId, setUpiId] = useState(paymentSettings.adminUpiId || '8668109481@axl');
  const [upiName, setUpiName] = useState(paymentSettings.adminUpiName || 'Thamizhprabha');
  const [qrUrl, setQrUrl] = useState(paymentSettings.adminQrCodeUrl || 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=8668109481@axl&pn=THANDAL%20APP&cu=INR');
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);

  const handleSavePaymentSettings = async () => {
    const activeQrUrl = qrUrl || `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&cu=INR`;
    const updatedSettings = {
      adminUpiId: upiId.trim(),
      adminUpiName: upiName.trim(),
      adminQrCodeUrl: activeQrUrl,
      updatedAt: new Date().toISOString(),
    };

    dispatch(updatePaymentSettings(updatedSettings));
    await FirebaseService.savePaymentSettings(updatedSettings);
    setShowSuccessDialog(true);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Settings"
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>⚙️ Settings & Configuration</Text>
            <Text style={styles.headerSubtitle}>System preferences and payment gateway setup</Text>
          </View>
          <View style={{ width: 24 }} />
        </View>

        {/* Dedicated Admin UPI & QR Code Settings Box */}
        {role === 'admin' && (
          <Card style={[styles.card, { borderColor: '#4338ca', borderWidth: 2 }]}>
            <Card.Title
              title="💳 Admin Payment Gateway & QR Code"
              subtitle="Update your UPI ID and merchant QR code shown to borrowers"
              titleStyle={{ fontWeight: 'bold', color: '#312e81' }}
            />
            <Card.Content>
              <TextInput
                label="Admin UPI ID *"
                value={upiId}
                onChangeText={(val) => {
                  setUpiId(val);
                }}
                mode="outlined"
                placeholder="8668109481@axl"
                left={<TextInput.Icon icon="qrcode-scan" />}
                style={{ marginBottom: 10, backgroundColor: '#ffffff' }}
                outlineColor="#cbd5e1"
                activeOutlineColor="#312e81"
              />

              <TextInput
                label="Merchant / Account Holder Name *"
                value={upiName}
                onChangeText={setUpiName}
                mode="outlined"
                placeholder="Thamizhprabha"
                left={<TextInput.Icon icon="account" />}
                style={{ marginBottom: 10, backgroundColor: '#ffffff' }}
                outlineColor="#cbd5e1"
                activeOutlineColor="#312e81"
              />

              {/* Real Device Gallery Image Picker for Admin QR in Settings */}
              <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#334155', marginTop: 4 }}>
                Admin Merchant QR Code Image (Gallery Upload)
              </Text>
              <ImagePickerUploader
                label="Select QR Code Image from Gallery"
                storagePath="paymentSettings/qrCode.jpg"
                currentImageUrl={qrUrl}
                onUploadSuccess={(url) => {
                  setQrUrl(url);
                  dispatch(updatePaymentSettings({ adminQrCodeUrl: url }));
                  FirebaseService.savePaymentSettings({ adminQrCodeUrl: url });
                }}
                onRemove={() => {
                  const fallbackUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&cu=INR`;
                  setQrUrl(fallbackUrl);
                  dispatch(updatePaymentSettings({ adminQrCodeUrl: fallbackUrl }));
                }}
                buttonColor="#312e81"
              />

              <Button
                mode="contained"
                buttonColor="#312e81"
                icon="content-save"
                style={{ marginTop: 12, borderRadius: 10 }}
                onPress={handleSavePaymentSettings}
              >
                Save Payment Settings to Firebase
              </Button>
            </Card.Content>
          </Card>
        )}

        {/* Theme Settings */}
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.settingRow}>
              <View>
                <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#0f172a' }}>Dark Theme Interface</Text>
                <Text style={{ color: '#64748b', fontSize: 12 }}>Toggle dark mode styling</Text>
              </View>
              <Switch value={isDarkMode} onValueChange={toggleTheme} />
            </View>
          </Card.Content>
        </Card>

        {/* App Info Card */}
        <Card style={styles.card}>
          <Card.Title title="ℹ️ Application Information" titleStyle={{ fontWeight: 'bold', color: '#0f172a' }} />
          <Card.Content>
            <Text style={{ color: '#475569', fontSize: 13 }}>App Name: THANDAL APP</Text>
            <Text style={{ color: '#475569', fontSize: 13, marginTop: 4 }}>Framework: React Native / TypeScript (Expo 57)</Text>
            <Text style={{ color: '#475569', fontSize: 13, marginTop: 4 }}>Database: Firebase Realtime Database</Text>
            <Text style={{ color: '#475569', fontSize: 13, marginTop: 4 }}>Storage: Firebase Storage</Text>
            <Text style={{ color: '#475569', fontSize: 13, marginTop: 4 }}>Authentication: Firebase Authentication</Text>
          </Card.Content>
        </Card>
      </ScrollView>

      {/* Success Dialog */}
      <Portal>
        <Dialog visible={showSuccessDialog} onDismiss={() => setShowSuccessDialog(false)}>
          <Dialog.Title style={{ color: '#16a34a', fontWeight: 'bold' }}>
            ✅ Saved to Firebase Database!
          </Dialog.Title>
          <Dialog.Content>
            <Paragraph style={{ fontSize: 14, color: '#1e293b' }}>
              Your Admin Payment Gateway settings have been updated securely in Firebase Realtime Database.
            </Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button buttonColor="#312e81" textColor="#ffffff" onPress={() => setShowSuccessDialog(false)}>
              OK, Got It!
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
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
    marginBottom: 14,
    borderRadius: 16,
    backgroundColor: '#ffffff',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
