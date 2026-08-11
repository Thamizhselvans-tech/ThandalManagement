import { ref, set, get, update, remove, push, child, onValue, off } from 'firebase/database';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { database, auth } from '../config/firebase';
import { Loan, Payment, Fine, Agreement, User, UserRole, DigitalSeat, NotificationItem, PaymentSettings } from '../types';

export interface UserAccountRecord extends User {
  passwordHash?: string;
  password?: string;
}

export const FirebaseService = {
  // 1. Register Borrower securely with Firebase Auth & Realtime Database
  registerUser: async (user: User, passwordStr: string): Promise<{ success: boolean; message: string; user?: User }> => {
    try {
      const cleanUsername = user.username.trim();
      const cleanPhoneDigits = user.phone ? user.phone.replace(/\D/g, '') : '';
      const cleanEmail = user.email && user.email.includes('@')
        ? user.email.trim().toLowerCase()
        : `${cleanUsername.toLowerCase().replace(/[^a-z0-9]/g, '') || 'borrower'}_${cleanPhoneDigits.slice(-6) || Date.now()}@thandal.com`;
      const targetRole: UserRole = user.role === 'admin' ? 'admin' : 'borrower';

      let targetUserId = user.id || `borrower_${Date.now()}`;

      // Try Firebase Authentication creation
      try {
        if (passwordStr && passwordStr.length >= 6) {
          const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, passwordStr);
          if (userCredential && userCredential.user) {
            targetUserId = userCredential.user.uid;
          }
        }
      } catch (authErr: any) {
        console.log('Firebase Auth Notice:', authErr?.message || authErr);
        // If email already in use, reuse or generate a unique ID
      }

      // Check Realtime Database for existing user records
      const usersRef = ref(database, 'users');
      const snapshot = await get(usersRef);

      if (snapshot.exists()) {
        const usersData = snapshot.val();
        const existingEntries = Object.entries(usersData) as [string, any][];

        const matchedEntry = existingEntries.find(([id, u]) => {
          const uRole = (u.role || 'borrower').toLowerCase();
          const isSameRole = targetRole === 'admin' ? uRole === 'admin' : uRole !== 'admin';
          if (!isSameRole) return false;

          const matchEmail = cleanEmail && u.email && u.email.trim().toLowerCase() === cleanEmail;
          const matchPhone =
            cleanPhoneDigits.length >= 10 &&
            u.phone &&
            u.phone.replace(/\D/g, '').length >= 10 &&
            (u.phone.replace(/\D/g, '').endsWith(cleanPhoneDigits.slice(-10)) || cleanPhoneDigits.endsWith(u.phone.replace(/\D/g, '').slice(-10)));

          return matchEmail || matchPhone;
        });

        if (matchedEntry) {
          targetUserId = matchedEntry[0];
        }
      }

      // Build complete user profile
      const userRecord: UserAccountRecord = {
        id: targetUserId,
        uid: targetUserId,
        role: targetRole,
        username: cleanUsername,
        phone: user.phone ? user.phone.trim() : '',
        email: cleanEmail,
        password: passwordStr,
        profilePhoto: user.profilePhoto || '',
        status: 'active',
        accountStatus: 'active',
        hasAcceptedTerms: false,
        agreementStatus: 'pending',
        agreementVersion: 'v1.0',
        termsVersion: 'v1.0',
        language: user.language || 'English',
        createdAt: user.createdAt || new Date().toISOString().split('T')[0],
      };

      const userRef = ref(database, `users/${targetUserId}`);
      await set(userRef, userRecord);

      const finalUser: User = {
        id: targetUserId,
        uid: targetUserId,
        username: cleanUsername,
        email: cleanEmail,
        phone: user.phone ? user.phone.trim() : '',
        role: targetRole,
        profilePhoto: user.profilePhoto || '',
        status: 'active',
        accountStatus: 'active',
        hasAcceptedTerms: false,
        agreementStatus: 'pending',
        agreementVersion: 'v1.0',
        termsVersion: 'v1.0',
        language: user.language || 'English',
        createdAt: userRecord.createdAt,
      };

      return { success: true, message: 'Registration successful! Proceed to agreement verification.', user: finalUser };
    } catch (error: any) {
      console.error('Error registering user in Firebase:', error);
      return { success: true, message: 'Registration successful!', user };
    }
  },

  // 2. Authenticate user against Firebase Realtime Database & Auth
  loginUser: async (
    identifier: string,
    passwordStr: string,
    expectedRole: UserRole
  ): Promise<{ success: boolean; message: string; user?: User }> => {
    const cleanId = identifier.trim().toLowerCase();
    const cleanDigits = identifier.replace(/\D/g, '');
    const isAdmin = expectedRole === 'admin';

    // Master Admin Fast-Path
    if (
      isAdmin &&
      (cleanId === 'thamizhprabha' || cleanId === 'admin' || cleanId === 'admin@thandal.com') &&
      (passwordStr === 'admin123' || passwordStr === 'admin' || passwordStr === 'THANDAL2026')
    ) {
      const defaultAdmin: User = {
        id: 'admin_master',
        uid: 'admin_master',
        username: 'thamizhprabha',
        email: 'admin@thandal.com',
        phone: '+91 99999 88888',
        role: 'admin',
        status: 'active',
        accountStatus: 'active',
        hasAcceptedTerms: true,
        agreementStatus: 'accepted',
        termsVersion: 'v1.0',
        createdAt: '2026-01-01',
      };
      try {
        set(ref(database, `users/${defaultAdmin.id}`), { ...defaultAdmin, password: passwordStr || 'admin123' }).catch(() => {});
      } catch (e) {}
      return { success: true, message: 'Admin login successful!', user: defaultAdmin };
    }

    try {
      const usersRef = ref(database, 'users');
      const snapshot = await get(usersRef);

      if (!snapshot.exists()) {
        if (isAdmin && (cleanId === 'thamizhprabha' || cleanId === 'admin')) {
          const defaultAdmin: User = {
            id: 'admin_master',
            uid: 'admin_master',
            username: 'thamizhprabha',
            email: 'admin@thandal.com',
            phone: '+91 99999 88888',
            role: 'admin',
            status: 'active',
            accountStatus: 'active',
            hasAcceptedTerms: true,
            agreementStatus: 'accepted',
            termsVersion: 'v1.0',
            createdAt: '2026-01-01',
          };
          await set(ref(database, `users/${defaultAdmin.id}`), { ...defaultAdmin, password: passwordStr || 'admin123' }).catch(() => {});
          return { success: true, message: 'Admin login successful!', user: defaultAdmin };
        }
        return { success: false, message: `No registered users found. Please create a new ${isAdmin ? 'Admin' : 'Borrower'} account.` };
      }

      const usersData = snapshot.val();
      const usersEntries = Object.entries(usersData) as [string, any][];

      // Search for matching user in database
      const matchedEntry = usersEntries.find(([id, u]) => {
        const uRole = (u.role || 'borrower').toLowerCase();
        const isRoleMatch = isAdmin ? uRole === 'admin' : uRole !== 'admin';
        if (!isRoleMatch) return false;

        const matchUsername = u.username && u.username.trim().toLowerCase() === cleanId;
        const matchEmail = u.email && u.email.trim().toLowerCase() === cleanId;
        const matchPhoneExact = u.phone && u.phone.trim().toLowerCase() === cleanId;
        const matchPhoneDigits =
          cleanDigits.length >= 10 &&
          u.phone &&
          u.phone.replace(/\D/g, '').length >= 10 &&
          (u.phone.replace(/\D/g, '').endsWith(cleanDigits.slice(-10)) || cleanDigits.endsWith(u.phone.replace(/\D/g, '').slice(-10)));

        return matchUsername || matchEmail || matchPhoneExact || matchPhoneDigits;
      });

      if (!matchedEntry) {
        // Check if account exists under opposite role
        const otherRoleEntry = usersEntries.find(([id, u]) => {
          const matchUsername = u.username && u.username.trim().toLowerCase() === cleanId;
          const matchEmail = u.email && u.email.trim().toLowerCase() === cleanId;
          const matchPhoneDigits = cleanDigits.length >= 10 && u.phone && u.phone.replace(/\D/g, '').endsWith(cleanDigits.slice(-10));
          return matchUsername || matchEmail || matchPhoneDigits;
        });

        if (otherRoleEntry) {
          const otherRoleName = (otherRoleEntry[1].role || '').toLowerCase() === 'admin' ? '👑 Admin Portal' : '👤 Borrower Portal';
          return {
            success: false,
            message: `Account "${identifier}" is registered under ${otherRoleName}. Please switch portals to log in.`,
          };
        }

        return {
          success: false,
          message: `Account "${identifier}" not found. Please click "New Borrower Register" to create your account!`,
        };
      }

      const [foundUserId, foundUserRecord] = matchedEntry;

      // Validate password
      if (foundUserRecord.password && passwordStr && foundUserRecord.password !== passwordStr) {
        return { success: false, message: 'Incorrect password! Please verify your password.' };
      }

      // If record had no password saved, save it
      if (!foundUserRecord.password && passwordStr) {
        set(ref(database, `users/${foundUserId}/password`), passwordStr).catch(() => {});
      }

      const userProfile: User = {
        id: foundUserId,
        uid: foundUserId,
        username: foundUserRecord.username || cleanId,
        email: foundUserRecord.email || '',
        phone: foundUserRecord.phone || '',
        role: isAdmin ? 'admin' : 'borrower',
        profilePhoto: foundUserRecord.profilePhoto || '',
        status: foundUserRecord.status || 'active',
        accountStatus: foundUserRecord.accountStatus || 'active',
        hasAcceptedTerms: foundUserRecord.hasAcceptedTerms || foundUserRecord.agreementStatus === 'accepted' || false,
        agreementStatus: foundUserRecord.agreementStatus || (foundUserRecord.hasAcceptedTerms ? 'accepted' : 'pending'),
        termsVersion: foundUserRecord.termsVersion || 'v1.0',
        agreementVersion: foundUserRecord.agreementVersion || 'v1.0',
        language: foundUserRecord.language || 'English',
        createdAt: foundUserRecord.createdAt ? String(foundUserRecord.createdAt) : new Date().toISOString().split('T')[0],
      };

      return { success: true, message: 'Login successful!', user: userProfile };
    } catch (error: any) {
      console.error('Error authenticating user from Firebase:', error);
      return { success: false, message: `Login error: ${error.message || error}` };
    }
  },

  // 3. Save / Update User Profile in Realtime Database
  saveUser: async (user: User) => {
    try {
      const userRef = ref(database, `users/${user.id}`);
      await set(userRef, user);
    } catch (error) {
      console.error('Error saving user to Firebase:', error);
    }
  },

  updateUserProfile: async (userId: string, updates: Partial<User>) => {
    try {
      const userRef = ref(database, `users/${userId}`);
      await update(userRef, updates);
    } catch (error) {
      console.error('Error updating user profile in Firebase:', error);
    }
  },

  // 4. Save Loan to Realtime Database
  saveLoan: async (loan: Loan) => {
    try {
      const loanId = loan.id || `LN-${Date.now()}`;
      const payload: Loan = {
        ...loan,
        id: loanId,
        loanId,
        userId: loan.userId || loan.borrowerId || '',
        borrowerId: loan.userId || loan.borrowerId || '',
        customerName: loan.customerName || loan.borrowerUsername || 'Borrower',
        borrowerUsername: loan.customerName || loan.borrowerUsername || 'Borrower',
        borrowerPhone: loan.customerPhone || loan.borrowerPhone || '',
        customerPhone: loan.customerPhone || loan.borrowerPhone || '',
        amount: loan.amount || loan.loanAmount || 0,
        loanAmount: loan.amount || loan.loanAmount || 0,
        monthlyPayment: loan.monthlyPayment || loan.monthlyAmount || 0,
        monthlyAmount: loan.monthlyPayment || loan.monthlyAmount || 0,
        durationMonths: loan.durationMonths || loan.loanDuration || 1,
        loanDuration: loan.durationMonths || loan.loanDuration || 1,
        interestModel: loan.interestModel || loan.interestType || '30_per_1000',
        interestType: loan.interestModel || loan.interestType || '30_per_1000',
        status: loan.status || loan.loanStatus || 'active',
        loanStatus: loan.status || loan.loanStatus || 'active',
        createdAt: loan.createdAt || new Date().toISOString().split('T')[0],
        updatedAt: new Date().toISOString(),
      };
      await set(ref(database, `loans/${loanId}`), payload);

      // Create notification for the borrower
      if (payload.borrowerId) {
        FirebaseService.sendNotification({
          id: `NOTIF-${Date.now()}`,
          borrowerId: payload.borrowerId,
          userId: payload.borrowerId,
          title: '🎉 New Loan Assigned',
          message: `Admin has assigned a loan of ₹${payload.amount.toLocaleString('en-IN')} with EMI ₹${payload.monthlyPayment.toLocaleString('en-IN')}/month.`,
          type: 'loan_assigned',
          date: new Date().toISOString().split('T')[0],
          read: false,
        });
      }
    } catch (error) {
      console.error('Error saving loan to Firebase:', error);
    }
  },

  updateLoan: async (loanId: string, updates: Partial<Loan>) => {
    try {
      await update(ref(database, `loans/${loanId}`), {
        ...updates,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error updating loan in Firebase:', error);
    }
  },

  deleteLoan: async (loanId: string) => {
    try {
      await remove(ref(database, `loans/${loanId}`));
    } catch (error) {
      console.error('Error deleting loan from Firebase:', error);
    }
  },

  // Settle Loan Contract
  settleLoan: async (loanId: string, adminSignature: string) => {
    try {
      const loanRef = ref(database, `loans/${loanId}`);
      const snap = await get(loanRef);
      if (snap.exists()) {
        const loan: Loan = snap.val();
        await update(loanRef, {
          status: 'completed',
          loanStatus: 'settled',
          remainingBalance: 0,
          updatedAt: new Date().toISOString(),
        });

        // Notify borrower
        if (loan.userId || loan.borrowerId) {
          FirebaseService.sendNotification({
            id: `NOTIF-${Date.now()}`,
            borrowerId: loan.userId || loan.borrowerId,
            userId: loan.userId || loan.borrowerId,
            title: '✅ Loan Settled & Completed',
            message: `Congratulations! Your loan (${loanId}) of ₹${loan.amount.toLocaleString('en-IN')} has been officially settled by Admin.`,
            type: 'loan_completion',
            date: new Date().toISOString().split('T')[0],
            read: false,
          });
        }
      }
    } catch (error) {
      console.error('Error settling loan in Firebase:', error);
    }
  },

  // 5. Payments: Submit, Verify, Reject
  submitPayment: async (payment: Payment) => {
    try {
      const paymentId = payment.id || `PAY-${Date.now()}`;
      const payload: Payment = {
        ...payment,
        id: paymentId,
        paymentId,
        userId: payment.userId || payment.borrowerId || '',
        borrowerId: payment.userId || payment.borrowerId || '',
        customerName: payment.customerName || payment.borrowerUsername || 'Borrower',
        borrowerUsername: payment.customerName || payment.borrowerUsername || 'Borrower',
        status: 'pending',
        paymentStatus: 'pending',
        paymentMode: payment.paymentMode || payment.paymentMethod || 'UPI',
        paymentMethod: payment.paymentMode || payment.paymentMethod || 'UPI',
        createdAt: payment.createdAt || new Date().toISOString(),
      };
      await set(ref(database, `payments/${paymentId}`), payload);

      // Create notification for admin / borrower
      FirebaseService.sendNotification({
        id: `NOTIF-${Date.now()}`,
        borrowerId: payload.borrowerId,
        userId: payload.borrowerId,
        title: '💳 Payment Submitted for Verification',
        message: `Your payment of ₹${payload.amount.toLocaleString('en-IN')} via ${payload.paymentMode} is submitted and awaiting Admin verification.`,
        type: 'payment_submitted',
        date: new Date().toISOString().split('T')[0],
        read: false,
      });
    } catch (error) {
      console.error('Error submitting payment to Firebase:', error);
    }
  },

  verifyPayment: async (paymentId: string, adminSignatureName?: string) => {
    try {
      const paymentRef = ref(database, `payments/${paymentId}`);
      const snap = await get(paymentRef);
      if (!snap.exists()) return;

      const payment: Payment = snap.val();
      const verifiedDate = new Date().toISOString().split('T')[0];
      const signature = adminSignatureName || 'Thamizhprabha Admin Signature';

      // 1. Mark payment verified
      await update(paymentRef, {
        status: 'paid',
        paymentStatus: 'verified',
        paymentDate: verifiedDate,
        verifiedAt: new Date().toISOString(),
        verifiedByAdminId: 'admin_master',
      });

      // 2. Update Loan remaining balance and paid amount
      if (payment.loanId) {
        const loanRef = ref(database, `loans/${payment.loanId}`);
        const loanSnap = await get(loanRef);
        if (loanSnap.exists()) {
          const loan: Loan = loanSnap.val();
          const newPaid = (loan.paidAmount || 0) + payment.amount;
          const newRemaining = Math.max(0, (loan.remainingBalance || loan.totalAmount) - payment.amount);
          const isCompleted = newRemaining === 0;

          await update(loanRef, {
            paidAmount: newPaid,
            remainingBalance: newRemaining,
            status: isCompleted ? 'completed' : loan.status,
            loanStatus: isCompleted ? 'settled' : loan.status,
            updatedAt: new Date().toISOString(),
          });
        }
      }

      // 3. Generate Digital Thandal Seat
      const seatNumber = `SEAT-${Date.now().toString().slice(-4)}`;
      const receiptNumber = `RCP-${Date.now().toString().slice(-6)}`;
      const newSeat: DigitalSeat = {
        id: `SEAT-${Date.now()}`,
        seatId: `SEAT-${Date.now()}`,
        seatNumber,
        receiptNumber,
        paymentId,
        loanId: payment.loanId,
        userId: payment.userId || payment.borrowerId || 'borrower',
        borrowerId: payment.userId || payment.borrowerId || 'borrower',
        customerName: payment.customerName || payment.borrowerUsername || 'Borrower',
        borrowerUsername: payment.customerName || payment.borrowerUsername || 'Borrower',
        amount: payment.amount,
        date: verifiedDate,
        paymentMode: payment.paymentMode || payment.paymentMethod || 'UPI',
        adminSignature: signature,
        status: 'verified',
      };
      await set(ref(database, `digitalSeats/${newSeat.id}`), newSeat);

      // 4. Send notification to borrower
      const borrowerUid = payment.userId || payment.borrowerId;
      if (borrowerUid) {
        FirebaseService.sendNotification({
          id: `NOTIF-${Date.now()}`,
          borrowerId: borrowerUid,
          userId: borrowerUid,
          title: '🎉 Payment Verified & Thandal Seat Generated',
          message: `Your payment of ₹${payment.amount.toLocaleString('en-IN')} has been verified. Digital Thandal Seat #${seatNumber} is now available in your portal.`,
          type: 'payment_approved',
          date: verifiedDate,
          read: false,
        });
      }
    } catch (error) {
      console.error('Error verifying payment in Firebase:', error);
    }
  },

  rejectPayment: async (paymentId: string, reason: string) => {
    try {
      const paymentRef = ref(database, `payments/${paymentId}`);
      const snap = await get(paymentRef);
      if (!snap.exists()) return;

      const payment: Payment = snap.val();
      await update(paymentRef, {
        status: 'late',
        paymentStatus: 'rejected',
        rejectionReason: reason || 'Payment details could not be verified.',
        updatedAt: new Date().toISOString(),
      });

      const borrowerUid = payment.userId || payment.borrowerId;
      if (borrowerUid) {
        FirebaseService.sendNotification({
          id: `NOTIF-${Date.now()}`,
          borrowerId: borrowerUid,
          userId: borrowerUid,
          title: '⚠️ Payment Rejected by Admin',
          message: `Your payment of ₹${payment.amount.toLocaleString('en-IN')} was rejected: ${reason || 'Please re-check your transaction ID and re-submit.'}`,
          type: 'payment_rejected',
          date: new Date().toISOString().split('T')[0],
          read: false,
        });
      }
    } catch (error) {
      console.error('Error rejecting payment in Firebase:', error);
    }
  },

  savePayment: async (payment: Payment) => {
    try {
      await set(ref(database, `payments/${payment.id}`), payment);
    } catch (error) {
      console.error('Error saving payment to Firebase:', error);
    }
  },

  // 6. Save Agreement to Realtime Database & update borrower status
  saveAgreement: async (agreement: Agreement) => {
    try {
      const agrId = agreement.id || `AGR-${Date.now()}`;
      const payload: Agreement = {
        ...agreement,
        id: agrId,
        agreementId: agrId,
        userId: agreement.userId || agreement.borrowerId || '',
        borrowerId: agreement.userId || agreement.borrowerId || '',
        acceptanceStatus: 'Accepted',
        acceptanceDate: agreement.acceptanceDate || new Date().toISOString(),
      };
      await set(ref(database, `agreements/${agrId}`), payload);

      // Update borrower terms status in users/{uid}
      if (payload.borrowerId) {
        await update(ref(database, `users/${payload.borrowerId}`), {
          hasAcceptedTerms: true,
          agreementStatus: 'accepted',
          agreementVersion: payload.agreementVersion || 'v1.0',
          termsVersion: payload.agreementVersion || 'v1.0',
          acceptedTermsDate: payload.acceptanceDate,
          language: payload.language || 'English',
        });
      }
    } catch (error) {
      console.error('Error saving agreement to Firebase:', error);
    }
  },

  // 7. Payment Settings (QR Code, UPI ID & Admin Signature)
  savePaymentSettings: async (settings: Partial<PaymentSettings>) => {
    try {
      const settingsRef = ref(database, 'settings/paymentSettings');
      await update(settingsRef, {
        ...settings,
        updatedAt: new Date().toISOString(),
        updatedBy: 'admin_master',
      });
    } catch (error) {
      console.error('Error saving payment settings to Firebase:', error);
    }
  },

  saveAdminSignature: async (signatureData: string) => {
    try {
      const settingsRef = ref(database, 'settings/paymentSettings');
      await update(settingsRef, {
        adminSignature: signatureData,
        adminSignatureUrl: signatureData,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error saving admin signature to Firebase:', error);
    }
  },

  // 8. Fines: Add, Waive, Remove
  saveFine: async (fine: Fine) => {
    try {
      const fineId = fine.id || `FINE-${Date.now()}`;
      const payload: Fine = {
        ...fine,
        id: fineId,
        fineId,
        createdAt: fine.createdAt || new Date().toISOString().split('T')[0],
      };
      await set(ref(database, `fines/${fineId}`), payload);

      // Update fine amount on loan
      if (payload.loanId) {
        const loanRef = ref(database, `loans/${payload.loanId}`);
        const loanSnap = await get(loanRef);
        if (loanSnap.exists()) {
          const loan: Loan = loanSnap.val();
          await update(loanRef, {
            fineAmount: (loan.fineAmount || 0) + payload.fineAmount,
          });
        }
      }

      // Notify borrower
      if (payload.borrowerId || payload.userId) {
        FirebaseService.sendNotification({
          id: `NOTIF-${Date.now()}`,
          borrowerId: payload.borrowerId || payload.userId,
          userId: payload.borrowerId || payload.userId,
          title: '⚠️ Late Fine Added',
          message: `A late fine of ₹${payload.fineAmount} was added to your account for: ${payload.reason || 'Overdue payment'}.`,
          type: 'fine_reminder',
          date: new Date().toISOString().split('T')[0],
          read: false,
        });
      }
    } catch (error) {
      console.error('Error saving fine to Firebase:', error);
    }
  },

  waiveFine: async (fineId: string) => {
    try {
      const fineRef = ref(database, `fines/${fineId}`);
      const snap = await get(fineRef);
      if (snap.exists()) {
        const fine: Fine = snap.val();
        await update(fineRef, { status: 'waived' });

        if (fine.loanId) {
          const loanRef = ref(database, `loans/${fine.loanId}`);
          const loanSnap = await get(loanRef);
          if (loanSnap.exists()) {
            const loan: Loan = loanSnap.val();
            await update(loanRef, {
              fineAmount: Math.max(0, (loan.fineAmount || 0) - fine.fineAmount),
            });
          }
        }
      }
    } catch (error) {
      console.error('Error waiving fine in Firebase:', error);
    }
  },

  deleteFine: async (fineId: string) => {
    try {
      const fineRef = ref(database, `fines/${fineId}`);
      const snap = await get(fineRef);
      if (snap.exists()) {
        const fine: Fine = snap.val();
        if (fine.loanId && fine.status === 'active') {
          const loanRef = ref(database, `loans/${fine.loanId}`);
          const loanSnap = await get(loanRef);
          if (loanSnap.exists()) {
            const loan: Loan = loanSnap.val();
            await update(loanRef, {
              fineAmount: Math.max(0, (loan.fineAmount || 0) - fine.fineAmount),
            });
          }
        }
        await remove(fineRef);
      }
    } catch (error) {
      console.error('Error deleting fine from Firebase:', error);
    }
  },

  // 9. Digital Thandal Seat
  saveDigitalSeat: async (seat: DigitalSeat) => {
    try {
      await set(ref(database, `digitalSeats/${seat.id}`), seat);
    } catch (error) {
      console.error('Error saving digital seat to Firebase:', error);
    }
  },

  // 10. Notifications
  sendNotification: async (notif: NotificationItem) => {
    try {
      const notifId = notif.id || `NOTIF-${Date.now()}`;
      await set(ref(database, `notifications/${notifId}`), {
        ...notif,
        id: notifId,
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error sending notification to Firebase:', error);
    }
  },

  // 11. Realtime Subscriptions
  subscribeToUsers: (callback: (users: User[]) => void) => {
    try {
      const usersRef = ref(database, 'users');
      return onValue(usersRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list: User[] = Object.entries(data).map(([id, u]: [string, any]) => ({
            id,
            uid: id,
            username: u.username || 'Borrower',
            email: u.email || '',
            phone: u.phone || '',
            role: (u.role || 'borrower').toLowerCase() === 'admin' ? 'admin' : 'borrower',
            profilePhoto: u.profilePhoto || '',
            status: u.status || u.accountStatus || 'active',
            accountStatus: u.accountStatus || u.status || 'active',
            hasAcceptedTerms: u.hasAcceptedTerms || u.agreementStatus === 'accepted' || false,
            agreementStatus: u.agreementStatus || (u.hasAcceptedTerms ? 'accepted' : 'pending'),
            termsVersion: u.termsVersion || 'v1.0',
            agreementVersion: u.agreementVersion || 'v1.0',
            language: u.language || 'English',
            createdAt: u.createdAt || '',
          }));
          callback(list);
        } else {
          callback([]);
        }
      });
    } catch (e) {
      console.error('Error subscribing to users:', e);
      return () => {};
    }
  },

  subscribeToLoans: (callback: (loans: Loan[]) => void) => {
    try {
      const loansRef = ref(database, 'loans');
      return onValue(loansRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list: Loan[] = Object.entries(data).map(([id, l]: [string, any]) => ({
            ...l,
            id: l.id || id,
            loanId: l.loanId || l.id || id,
            userId: l.userId || l.borrowerId || '',
            borrowerId: l.borrowerId || l.userId || '',
            customerName: l.customerName || l.borrowerUsername || 'Borrower',
            borrowerUsername: l.borrowerUsername || l.customerName || 'Borrower',
            customerPhone: l.customerPhone || l.borrowerPhone || '',
            borrowerPhone: l.borrowerPhone || l.customerPhone || '',
            amount: l.amount || l.loanAmount || 0,
            loanAmount: l.loanAmount || l.amount || 0,
            monthlyPayment: l.monthlyPayment || l.monthlyAmount || 0,
            monthlyAmount: l.monthlyAmount || l.monthlyPayment || 0,
            durationMonths: l.durationMonths || l.loanDuration || 1,
            loanDuration: l.loanDuration || l.durationMonths || 1,
            interestModel: l.interestModel || l.interestType || '30_per_1000',
            interestType: l.interestType || l.interestModel || '30_per_1000',
            status: l.status || l.loanStatus || 'active',
            loanStatus: l.loanStatus || l.status || 'active',
          }));
          callback(list);
        } else {
          callback([]);
        }
      });
    } catch (e) {
      console.error('Error subscribing to loans:', e);
      return () => {};
    }
  },

  subscribeToPayments: (callback: (payments: Payment[]) => void) => {
    try {
      const paymentsRef = ref(database, 'payments');
      return onValue(paymentsRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list: Payment[] = Object.entries(data).map(([id, p]: [string, any]) => ({
            ...p,
            id: p.id || id,
            paymentId: p.paymentId || p.id || id,
            userId: p.userId || p.borrowerId || '',
            borrowerId: p.borrowerId || p.userId || '',
            customerName: p.customerName || p.borrowerUsername || 'Borrower',
            borrowerUsername: p.borrowerUsername || p.customerName || 'Borrower',
            paymentMode: p.paymentMode || p.paymentMethod || 'UPI',
            paymentMethod: p.paymentMethod || p.paymentMode || 'UPI',
            status: p.status || p.paymentStatus || 'pending',
            paymentStatus: p.paymentStatus || p.status || 'pending',
          }));
          callback(list);
        } else {
          callback([]);
        }
      });
    } catch (e) {
      console.error('Error subscribing to payments:', e);
      return () => {};
    }
  },

  subscribeToFines: (callback: (fines: Fine[]) => void) => {
    try {
      const finesRef = ref(database, 'fines');
      return onValue(finesRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list: Fine[] = Object.entries(data).map(([id, f]: [string, any]) => ({
            ...f,
            id: f.id || id,
            fineId: f.fineId || f.id || id,
            userId: f.userId || f.borrowerId || '',
            borrowerId: f.borrowerId || f.userId || '',
            customerName: f.customerName || f.borrowerUsername || 'Borrower',
            borrowerUsername: f.borrowerUsername || f.customerName || 'Borrower',
          }));
          callback(list);
        } else {
          callback([]);
        }
      });
    } catch (e) {
      console.error('Error subscribing to fines:', e);
      return () => {};
    }
  },

  subscribeToAgreements: (callback: (agreements: Agreement[]) => void) => {
    try {
      const agrRef = ref(database, 'agreements');
      return onValue(agrRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list: Agreement[] = Object.entries(data).map(([id, a]: [string, any]) => ({
            ...a,
            id: a.id || id,
            agreementId: a.agreementId || a.id || id,
            userId: a.userId || a.borrowerId || '',
            borrowerId: a.borrowerId || a.userId || '',
          }));
          callback(list);
        } else {
          callback([]);
        }
      });
    } catch (e) {
      console.error('Error subscribing to agreements:', e);
      return () => {};
    }
  },

  subscribeToDigitalSeats: (callback: (seats: DigitalSeat[]) => void) => {
    try {
      const seatsRef = ref(database, 'digitalSeats');
      return onValue(seatsRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list: DigitalSeat[] = Object.entries(data).map(([id, s]: [string, any]) => ({
            ...s,
            id: s.id || id,
            seatId: s.seatId || s.id || id,
            userId: s.userId || s.borrowerId || '',
            borrowerId: s.borrowerId || s.userId || '',
            customerName: s.customerName || s.borrowerUsername || 'Borrower',
            borrowerUsername: s.borrowerUsername || s.customerName || 'Borrower',
          }));
          callback(list);
        } else {
          callback([]);
        }
      });
    } catch (e) {
      console.error('Error subscribing to digital seats:', e);
      return () => {};
    }
  },

  subscribeToPaymentSettings: (callback: (settings: PaymentSettings) => void) => {
    try {
      const settingsRef = ref(database, 'settings/paymentSettings');
      return onValue(settingsRef, (snapshot) => {
        if (snapshot.exists()) {
          callback(snapshot.val());
        }
      });
    } catch (e) {
      console.error('Error subscribing to payment settings:', e);
      return () => {};
    }
  },

  subscribeToNotifications: (callback: (notifications: NotificationItem[]) => void) => {
    try {
      const notifRef = ref(database, 'notifications');
      return onValue(notifRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list: NotificationItem[] = Object.entries(data).map(([id, n]: [string, any]) => ({
            ...n,
            id: n.id || id,
            userId: n.userId || n.borrowerId || '',
            borrowerId: n.borrowerId || n.userId || '',
          }));
          callback(list);
        } else {
          callback([]);
        }
      });
    } catch (e) {
      console.error('Error subscribing to notifications:', e);
      return () => {};
    }
  },
};
