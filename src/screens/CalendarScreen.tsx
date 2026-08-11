import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Card, Button, Surface, Chip, Avatar, useTheme } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { RootState } from '../redux/store';
import AnimatedSidebar from '../components/AnimatedSidebar';

export default function CalendarScreen({ navigation }: any) {
  const theme = useTheme();
  const { role, currentUser } = useSelector((state: RootState) => state.auth);
  const { loans, payments, fines } = useSelector((state: RootState) => state.thandal);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState(10);
  const [currentMonth, setCurrentMonth] = useState('May 2026');

  // If borrower, filter only borrower's data
  const myLoans = loans.filter(
    (l) =>
      role === 'admin' ||
      l.userId === currentUser?.id ||
      l.borrowerId === currentUser?.id ||
      (currentUser && l.customerName && l.customerName.toLowerCase() === currentUser.username.toLowerCase())
  );

  const myPayments = payments.filter(
    (p) =>
      role === 'admin' ||
      p.userId === currentUser?.id ||
      p.borrowerId === currentUser?.id ||
      (currentUser && p.customerName && p.customerName.toLowerCase() === currentUser.username.toLowerCase()) ||
      (myLoans.some((l) => l.id === p.loanId))
  );

  const paidDays = [1, 2, 5, 8, 13, 14, 20, 22];
  const dueDays = [10, 15, 25];
  const unpaidDays = [3, 7, 27];

  const getDayStatus = (day: number) => {
    if (paidDays.includes(day)) return 'paid';
    if (dueDays.includes(day)) return 'due';
    if (unpaidDays.includes(day)) return 'unpaid';
    return 'normal';
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Calendar"
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>📅 Collection & Payment Calendar</Text>
            <Text style={styles.headerSubtitle}>
              {role === 'admin'
                ? 'Overall portfolio collection calendar'
                : `Payment schedule for ${currentUser?.username || 'you'}`}
            </Text>
          </View>
          <View style={{ width: 24 }} />
        </View>

        {/* Month Bar */}
        <Surface style={styles.monthBar} elevation={1}>
          <TouchableOpacity onPress={() => alert('Previous Month')}>
            <Text style={styles.arrowText}>◀ April 2026</Text>
          </TouchableOpacity>
          <Text style={styles.monthTitle}>{currentMonth}</Text>
          <TouchableOpacity onPress={() => alert('Next Month')}>
            <Text style={styles.arrowText}>June 2026 ▶</Text>
          </TouchableOpacity>
        </Surface>

        {/* Calendar Grid Card */}
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.calGrid}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <Text key={d} style={styles.calHeader}>{d}</Text>
              ))}

              {[27, 28, 29, 30, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31].map((day, idx) => {
                const status = getDayStatus(day);
                const isSelected = selectedDay === day;

                let bgStyle = {};
                let textStyle = {};

                if (status === 'paid') {
                  bgStyle = { backgroundColor: '#16a34a' };
                  textStyle = { color: '#ffffff', fontWeight: 'bold' };
                } else if (status === 'due') {
                  bgStyle = { backgroundColor: '#ea580c' };
                  textStyle = { color: '#ffffff', fontWeight: 'bold' };
                } else if (status === 'unpaid') {
                  bgStyle = { backgroundColor: '#dc2626' };
                  textStyle = { color: '#ffffff', fontWeight: 'bold' };
                }

                if (isSelected) {
                  bgStyle = { ...bgStyle, borderWidth: 2, borderColor: '#312e81' };
                }

                return (
                  <TouchableOpacity
                    key={idx}
                    style={[styles.calDayBox, bgStyle]}
                    onPress={() => setSelectedDay(day)}
                  >
                    <Text style={[styles.calDayText, textStyle]}>{day}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Legend Indicators */}
            <View style={styles.legendRow}>
              <Chip compact style={{ backgroundColor: '#dcfce7' }}><Text style={{ fontSize: 11, color: '#15803d' }}>🟢 Paid</Text></Chip>
              <Chip compact style={{ backgroundColor: '#fef3c7' }}><Text style={{ fontSize: 11, color: '#b45309' }}>🟡 Due Today</Text></Chip>
              <Chip compact style={{ backgroundColor: '#fee2e2' }}><Text style={{ fontSize: 11, color: '#b91c1c' }}>🔴 Not Paid</Text></Chip>
              <Chip compact style={{ backgroundColor: '#e0e7ff' }}><Text style={{ fontSize: 11, color: '#4338ca' }}>⚪ Scheduled</Text></Chip>
            </View>
          </Card.Content>
        </Card>

        {/* Selected Date Details */}
        <Card style={[styles.card, { marginTop: 16 }]}>
          <Card.Title
            title={`📅 Schedule for ${selectedDay} May 2026`}
            titleStyle={{ fontWeight: 'bold', color: '#0f172a' }}
          />
          <Card.Content>
            {role === 'admin' ? (
              <View>
                <View style={styles.scheduleRow}>
                  <Avatar.Icon size={34} icon="account-check" style={{ backgroundColor: '#dcfce7' }} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={{ fontWeight: 'bold', fontSize: 14 }}>Murugan K</Text>
                    <Text style={{ fontSize: 12, color: '#16a34a' }}>Paid ₹500 via PhonePe UPI</Text>
                  </View>
                  <Chip compact style={{ backgroundColor: '#dcfce7' }}><Text style={{ color: '#15803d', fontSize: 10, fontWeight: 'bold' }}>PAID ✓</Text></Chip>
                </View>

                <View style={styles.scheduleRow}>
                  <Avatar.Icon size={34} icon="clock-alert-outline" style={{ backgroundColor: '#fef3c7' }} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={{ fontWeight: 'bold', fontSize: 14 }}>Santhosh M</Text>
                    <Text style={{ fontSize: 12, color: '#b45309' }}>Due Today: ₹500 EMI</Text>
                  </View>
                  <Button mode="contained" compact buttonColor="#312e81" onPress={() => alert('SMS Reminder sent to borrower!')}>
                    <Text style={{ fontSize: 10 }}>Reminder</Text>
                  </Button>
                </View>
              </View>
            ) : (
              <View>
                {myLoans.length > 0 ? (
                  <View style={styles.scheduleRow}>
                    <Avatar.Icon size={34} icon="calendar-check" style={{ backgroundColor: '#e0e7ff' }} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={{ fontWeight: 'bold', fontSize: 14 }}>Monthly EMI Installment</Text>
                      <Text style={{ fontSize: 12, color: '#4338ca' }}>
                        Due Amount: ₹{myLoans[0].monthlyPayment.toLocaleString('en-IN')}
                      </Text>
                    </View>
                    <Button mode="contained" compact buttonColor="#4338ca" onPress={() => navigation.navigate('QRPaymentTab')}>
                      Pay Now
                    </Button>
                  </View>
                ) : (
                  <Text style={{ color: '#64748b', textAlign: 'center', paddingVertical: 12 }}>
                    No payment due on this date.
                  </Text>
                )}
              </View>
            )}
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
  monthBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    marginBottom: 16,
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#312e81',
  },
  arrowText: {
    fontSize: 13,
    color: '#4338ca',
    fontWeight: 'bold',
  },
  card: {
    borderRadius: 16,
    backgroundColor: '#ffffff',
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
  },
  calHeader: {
    width: '14.28%',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 12,
    color: '#64748b',
    marginBottom: 6,
  },
  calDayBox: {
    width: '14.28%',
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 19,
  },
  calDayText: {
    fontSize: 13,
    color: '#334155',
  },
  legendRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
});
