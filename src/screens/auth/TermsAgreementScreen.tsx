import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Text, Button, Checkbox, Surface, TextInput, SegmentedButtons, Chip, useTheme } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import { acceptTermsSuccess } from '../../redux/slices/authSlice';
import { saveAgreement } from '../../redux/slices/thandalSlice';
import { FirebaseService } from '../../services/firebaseService';
import { Agreement } from '../../types';
import SignaturePad from '../../components/SignaturePad';

export default function TermsAgreementScreen() {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const currentUser = useSelector((state: RootState) => state.auth.currentUser);

  const [language, setLanguage] = useState<'English' | 'Tamil'>('English');
  const [agreed1, setAgreed1] = useState(false);
  const [agreed2, setAgreed2] = useState(false);
  const [verificationMethod, setVerificationMethod] = useState<'Digital Signature' | 'SMS OTP'>('Digital Signature');
  const [sigTypeMode, setSigTypeMode] = useState<'type' | 'draw'>('type');
  const [signatureText, setSignatureText] = useState(currentUser?.username || '');
  const [drawnSignatureUrl, setDrawnSignatureUrl] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpNotice, setOtpNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const englishClauses = [
    "1. Principal & Loan Acceptance: The Borrower acknowledges receipt of the agreed principal amount and agrees to repay the total loan amount with stipulated interest within the scheduled tenure.",
    "2. Interest Model & Calculations: Interest is calculated based on the selected scheme (e.g. ₹30/₹1,000, ₹50/₹1,000, Simple, or Custom) as displayed in the dashboard and cannot be disputed once disbursed.",
    "3. Repayment Schedule & Due Dates: All EMI installments must be paid on or before the due date indicated on the Borrower calendar and payment screen.",
    "4. Grace Period: A grace period of 2 business days is granted from the installment due date before late penalties are levied.",
    "5. Late Payment Penalty & Fines: Overdue installments beyond the grace period will incur automatic daily or weekly late fees as defined by the Lender.",
    "6. Default & Acceleration Clause: Failure to pay consecutive installments permits the Lender to demand immediate repayment of the total outstanding balance.",
    "7. Modes of Payment: Payments may be made via live UPI QR Code, Cash Handover, or direct Bank Transfer as authorized on the platform.",
    "8. Digital Seat & Receipt Generation: A payment is only considered verified and legal once approved by the Admin and issued a Digital Thandal Seat stamped with Admin Signature.",
    "9. Collateral & Security Guarantee: Any pledged collateral or guarantor details provided during verification remain binding until the loan is marked SETTLED.",
    "10. Communication & Notifications: The Borrower agrees to receive payment reminders, overdue notices, and system alerts via SMS, Phone, and App Notifications.",
    "11. Prepayment & Foreclosure: Borrowers may prepay or foreclose loans with applicable interest adjustments approved by the Lender.",
    "12. Legal Dispute Jurisdiction: All disputes arising under this agreement are subject to the local civil court jurisdiction of the Lender's operating district.",
    "13. Right to Recovery: The Lender reserves legal rights under the Negotiable Instruments and Microfinance laws to recover default amounts.",
    "14. Identity Verification: The Borrower certifies that all personal identification, phone numbers, and address details provided are accurate and truthful.",
    "15. Prohibition of Assignment: The Borrower cannot transfer, assign, or delegate loan obligations to any third party without written Lender consent.",
    "16. Loan Restructuring: Any adjustment or extension of tenure requires mutual consent and updated Digital Agreement signing.",
    "17. Data Privacy & Financial Records: Transaction records and payment logs are securely stored in the Firebase Microfinance Database for auditing.",
    "18. Electronic Signature Binding: Digital signatures or OTP confirmations submitted on this platform carry the full evidentiary weight of a physical signature under the Information Technology Act.",
    "19. Force Majeure: Delays caused by natural disasters or systemic banking failures will be reviewed under special administrative discretion.",
    "20. Settlement Certificate: Upon full repayment of principal, interest, and fines, the Lender will issue a Digital Settlement & No-Dues Certificate.",
    "21. Final Agreement Acceptance: By completing signature verification and clicking accept, the Borrower enters into an irrevocable, legally binding microfinance contract."
  ];

  const tamilClauses = [
    "1. கடன் அசல் மற்றும் ஏற்பு: கடன் வாங்குபவர் ஒப்புக் கொள்ளப்பட்ட கடன் அசலை பெற்றுக்கொண்டதை உறுதிசெய்து, குறித்த காலத்திற்குள் முழு தொகையையும் வட்டியுடன் திருப்பிச் செலுத்த ஒப்புக்கொள்கிறார்.",
    "2. வட்டி கணக்கீட்டு முறை: தேர்ந்தெடுக்கப்பட்ட வட்டி திட்டத்தின்படி (எ.கா: ₹1,000-க்கு ₹30, ₹50 அல்லது எளிய வட்டி) கணக்கிடப்படும் வட்டி இறுதி செய்யப்படுகிறது.",
    "3. தவணை செலுத்தும் தேதிகள்: காலண்டர் மற்றும் கட்டண பக்கத்தில் குறிப்பிடப்பட்டுள்ள தவணைத் தேதியில் அல்லது அதற்கு முன்பாக மாதத் தவணை செலுத்தப்பட வேண்டும்.",
    "4. சலுகை காலம்: தவணைத் தேதியிலிருந்து 2 நாட்கள் சலுகை காலம் வழங்கப்படும்.",
    "5. தாமதக் கட்டணம் & அபராதம்: சலுகை காலத்திற்குப் பிறகு செலுத்தப்படாத தவணைகளுக்கு நிர்வாகியால் நிர்ணயிக்கப்பட்ட தினசரி/வாராந்திர அபராதம் விதிக்கப்படும்.",
    "6. கடன் தவணை தவறுதல்: தொடர்ச்சியாக தவணைகளை செலுத்த தவறினால், மொத்த நிலுவைத் தொகையையும் உடனடியாக வசூலிக்க நிர்வாகிக்கு உரிமை உண்டு.",
    "7. கட்டண முறைகள்: நேரடி UPI QR, ரொக்கப் பணம் அல்லது வங்கிப் பரிவர்த்தனை மூலம் தவணைகளை செலுத்தலாம்.",
    "8. டிஜிட்டல் தண்டல் சீட்டு: நிர்வாகியால் சரிபார்க்கப்பட்டு நிர்வாகியின் கையொப்பத்துடன் வழங்கப்படும் டிஜிட்டல் தண்டல் சீட்டே சட்டப்பூர்வ ரசீதாகும்.",
    "9. பிணை உத்தரவாதம்: கடன் வழங்கப்படும் போது சமர்ப்பிக்கப்பட்ட ஆவணங்கள் கடன் முடிவடையும் வரை செல்லுபடியாகும்.",
    "10. அறிவிப்புகள் & தொடர்புகள்: கடன் தொடர்பான நினைவூட்டல்கள் மற்றும் எச்சரிக்கைகள் SMS மற்றும் செயலி வழியாக பெற ஒப்புக்கொள்கிறார்.",
    "11. முன்கூட்டியே கடன் முடித்தல்: முன்கூட்டியே மொத்த தொகையை செலுத்தி கடனை முடித்துக்கொள்ள நிர்வாகி ஒப்புதலுடன் அனுமதி உண்டு.",
    "12. சட்ட அதிகார வரம்பு: இந்த ஒப்பந்தம் தொடர்பான அனைத்து சட்ட சிக்கல்களும் உள்ளூர் நீதிமன்ற அதிகார வரம்பிற்கு உட்பட்டது.",
    "13. கடன் வசூலிக்கும் உரிமை: கடன் தொகையை சட்டப்பூர்வமாக வசூலிக்க கடன் வழங்குநருக்கு முழு உரிமை உண்டு.",
    "14. அடையாளச் சான்று உண்மைத்தன்மை: சமர்ப்பிக்கப்பட்ட பெயர், தொலைபேசி எண் மற்றும் முகவரி விவரங்கள் முற்றிலும் உண்மையானவை என உறுதியளிக்கிறார்.",
    "15. கடன் பொறுப்பு மாற்றம் தடை: நிர்வாகியின் எழுத்துப்பூர்வ அனுமதியின்றி கடன் பொறுப்பை மூன்றாம் நபருக்கு மாற்ற முடியாது.",
    "16. கடன் மறுசீரமைப்பு: காலக்கெடு நீட்டிப்பு போன்ற மாற்றங்கள் நிர்வாகியின் ஒப்புதலுடன் மட்டுமே செயல்படுத்தப்படும்.",
    "17. தரவு பாதுகாப்பு: அனைத்து பரிவர்த்தனை விவரங்களும் பாதுகாப்பான Firebase தரவுத்தளத்தில் பதிவு செய்யப்படும்.",
    "18. டிஜிட்டல் கையொப்ப செல்லுபடி: இந்த செயலியில் பதிவு செய்யப்படும் டிஜிட்டல் கையொப்பம் மற்றும் OTP சட்டப்படி செல்லுபடியாகும்.",
    "19. தவிர்க்க முடியாத சூழ்நிலைகள்: பேரிடர் காலங்களில் தவணை செலுத்துவதில் ஏற்படும் தாமதங்கள் நிர்வாக பரிசீலனைக்கு உட்பட்டது.",
    "20. கடன் நிறைவு சான்றிதழ்: அனைத்து தவணைகளும் முழுமையாக செலுத்தப்பட்டதும் 'கடன் தீர்வு சான்றிதழ் (No Due Certificate)' வழங்கப்படும்.",
    "21. இறுதி ஒப்பந்த ஏற்பு: டிஜிட்டல் கையொப்பமிட்டு 'ஏற்றுக்கொள்கிறேன்' என்பதை கிளிக் செய்வதன் மூலம் இந்த சட்டப்பூர்வ ஒப்பந்தம் உடனடியாக நடைமுறைக்கு வருகிறது."
  ];

  const clauses = language === 'English' ? englishClauses : tamilClauses;

  const handleSendOtp = () => {
    const recipient = currentUser?.phone || currentUser?.email || 'user';
    const res = FirebaseService.generateOtp(recipient, 'agreement');
    setOtpSent(true);
    setOtpNotice(res.message);
  };

  const handleAcceptAgreement = async () => {
    setErrorMessage('');
    if (!agreed1 || !agreed2) {
      setErrorMessage('Please check both agreement checkboxes to confirm your legal consent.');
      return;
    }

    const finalSignature = sigTypeMode === 'draw' ? drawnSignatureUrl : signatureText.trim();

    if (verificationMethod === 'Digital Signature') {
      if (!finalSignature) {
        setErrorMessage('Please type or draw your digital signature.');
        return;
      }
    } else {
      if (!otpCode.trim()) {
        setErrorMessage('Please enter the 6-digit verification code.');
        return;
      }
      const recipient = currentUser?.phone || currentUser?.email || 'user';
      const verifyRes = FirebaseService.verifyOtp(recipient, otpCode.trim());
      if (!verifyRes.success) {
        setErrorMessage(verifyRes.message);
        return;
      }
    }

    setIsSubmitting(true);

    const agreementId = `AGR-${Date.now()}`;
    const borrowerUid = currentUser?.id || currentUser?.uid || '';
    const newAgreement: Agreement = {
      id: agreementId,
      agreementId,
      borrowerId: borrowerUid,
      userId: borrowerUid,
      username: currentUser?.username || 'Borrower',
      borrowerUsername: currentUser?.username || 'Borrower',
      email: currentUser?.email || '',
      phone: currentUser?.phone || '',
      agreementVersion: 'v1.0',
      language,
      verificationMethod,
      signatureData: verificationMethod === 'Digital Signature' ? finalSignature : undefined,
      signature: verificationMethod === 'Digital Signature' ? finalSignature : undefined,
      otpCode: verificationMethod === 'SMS OTP' ? otpCode.trim() : undefined,
      acceptanceDate: new Date().toISOString(),
      acceptedAt: new Date().toISOString(),
      status: 'accepted',
      agreementStatus: 'accepted',
      totalClausesCount: 21,
    };

    dispatch(saveAgreement(newAgreement));
    dispatch(acceptTermsSuccess({ version: 'v1.0' }));

    try {
      await FirebaseService.saveAgreement(newAgreement);
      if (currentUser?.id) {
        await FirebaseService.updateUserProfile(currentUser.id, {
          hasAcceptedTerms: true,
          agreementStatus: 'accepted',
          termsVersion: 'v1.0',
          agreementVersion: 'v1.0',
          acceptedTermsDate: new Date().toISOString(),
          language,
        });
      }
    } catch (e) {
      console.error('Error saving agreement:', e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Surface style={styles.card} elevation={4}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 28, marginRight: 8 }}>📜</Text>
            <View>
              <Text style={styles.title}>THANDAL APP</Text>
              <Text style={styles.subtitle}>Microfinance Loan Terms & Agreement (21 Clauses)</Text>
            </View>
          </View>

          <Chip compact style={styles.versionChip}>
            <Text style={{ fontSize: 10, color: '#312e81', fontWeight: 'bold' }}>v1.0 LEGAL</Text>
          </Chip>
        </View>

        {/* Language Selector */}
        <View style={styles.langRow}>
          <Text style={styles.langLabel}>Select Agreement Language / மொழி:</Text>
          <SegmentedButtons
            value={language}
            onValueChange={(val) => setLanguage(val as any)}
            buttons={[
              { value: 'English', label: '🇬🇧 English' },
              { value: 'Tamil', label: '🇮🇳 தமிழ் (Tamil)' },
            ]}
            style={{ marginTop: 4 }}
          />
        </View>

        {/* Scrollable Terms Clauses Box */}
        <Text style={styles.sectionHeader}>21 Legal Clauses & Regulatory Requirements:</Text>
        <Surface style={styles.clausesScrollContainer} elevation={1}>
          <ScrollView nestedScrollEnabled style={{ height: 260 }} showsVerticalScrollIndicator={true}>
            {clauses.map((clause, idx) => (
              <View key={idx} style={styles.clauseItem}>
                <Text style={styles.clauseText}>{clause}</Text>
              </View>
            ))}
          </ScrollView>
        </Surface>

        {/* Consent Checkboxes */}
        <View style={styles.checkboxSection}>
          <TouchableOpacity style={styles.checkRow} onPress={() => setAgreed1(!agreed1)}>
            <Checkbox status={agreed1 ? 'checked' : 'unchecked'} color="#4338ca" />
            <Text style={styles.checkText}>
              I have read and understood all 21 microfinance repayment, interest calculation, and digital signature terms.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.checkRow} onPress={() => setAgreed2(!agreed2)}>
            <Checkbox status={agreed2 ? 'checked' : 'unchecked'} color="#4338ca" />
            <Text style={styles.checkText}>
              I accept that Digital Thandal Seats stamped by Admin constitute valid, legally binding accounting records.
            </Text>
          </TouchableOpacity>
        </View>

        {/* Verification Method */}
        <Text style={styles.sectionHeader}>Signature & Identity Verification:</Text>
        <SegmentedButtons
          value={verificationMethod}
          onValueChange={(val) => setVerificationMethod(val as any)}
          buttons={[
            { value: 'Digital Signature', label: '✍️ Signature' },
            { value: 'SMS OTP', label: '📱 Phone OTP' },
          ]}
          style={{ marginBottom: 10 }}
        />

        {verificationMethod === 'Digital Signature' ? (
          <View style={styles.sigContainer}>
            <SegmentedButtons
              value={sigTypeMode}
              onValueChange={(val) => setSigTypeMode(val as any)}
              buttons={[
                { value: 'type', label: '⌨️ Type Full Name' },
                { value: 'draw', label: '✍️ Draw on Screen' },
              ]}
              style={{ marginBottom: 8 }}
            />

            {sigTypeMode === 'type' ? (
              <TextInput
                label="Full Legal Name for Digital Signature *"
                value={signatureText}
                onChangeText={setSignatureText}
                mode="outlined"
                style={{ backgroundColor: '#ffffff', marginBottom: 4 }}
                outlineColor="#cbd5e1"
                activeOutlineColor="#4338ca"
              />
            ) : (
              <SignaturePad
                onSave={(url) => setDrawnSignatureUrl(url)}
                onClear={() => setDrawnSignatureUrl('')}
              />
            )}
          </View>
        ) : (
          <View style={styles.otpContainer}>
            <Text style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>
              Recipient: {currentUser?.phone || currentUser?.email || 'Registered Contact'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              <TextInput
                label="6-Digit OTP Code"
                value={otpCode}
                onChangeText={setOtpCode}
                mode="outlined"
                keyboardType="numeric"
                maxLength={6}
                style={{ flex: 1, backgroundColor: '#ffffff' }}
                outlineColor="#cbd5e1"
                activeOutlineColor="#4338ca"
              />
              <Button
                mode="contained"
                buttonColor="#4338ca"
                onPress={handleSendOtp}
                style={{ borderRadius: 8 }}
                contentStyle={{ height: 48 }}
              >
                {otpSent ? 'Resend' : 'Send Code'}
              </Button>
            </View>
            {otpNotice ? (
              <Text style={{ fontSize: 11, color: '#16a34a', marginTop: 4 }}>✓ {otpNotice}</Text>
            ) : null}
          </View>
        )}

        {errorMessage ? (
          <Surface style={styles.errorSurface} elevation={1}>
            <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
          </Surface>
        ) : null}

        {/* Final Acceptance Action */}
        <Button
          mode="contained"
          buttonColor="#16a34a"
          loading={isSubmitting}
          disabled={isSubmitting || !agreed1 || !agreed2}
          style={styles.acceptBtn}
          contentStyle={{ height: 48 }}
          onPress={handleAcceptAgreement}
        >
          Accept Terms & Enter Borrower Portal
        </Button>
      </Surface>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 14,
    flexGrow: 1,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 480,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 11,
    color: '#64748b',
  },
  versionChip: {
    backgroundColor: '#e0e7ff',
  },
  langRow: {
    marginVertical: 10,
  },
  langLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#334155',
    marginBottom: 4,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#0f172a',
    marginTop: 8,
    marginBottom: 4,
  },
  clausesScrollContainer: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    marginBottom: 10,
  },
  clauseItem: {
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  clauseText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#334155',
  },
  checkboxSection: {
    marginVertical: 6,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
  },
  checkText: {
    flex: 1,
    fontSize: 11,
    color: '#334155',
    lineHeight: 16,
  },
  sigContainer: {
    marginVertical: 4,
  },
  otpContainer: {
    marginVertical: 4,
  },
  errorSurface: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#fef2f2',
    marginVertical: 6,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  acceptBtn: {
    borderRadius: 10,
    marginTop: 12,
  },
});
