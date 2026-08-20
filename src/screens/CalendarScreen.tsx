import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Text, Card, Button, Surface, Chip, useTheme } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { RootState } from '../redux/store';
import AnimatedSidebar from '../components/AnimatedSidebar';

export default function CalendarScreen({ navigation }: any) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { role, currentUser } = useSelector((state: RootState) => state.auth);
  const { loans, payments } = useSelector((state: RootState) => state.thandal);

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
    <View style={styles.mainWrapper}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Calendar"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Mobile Header Bar */}
        <View style={styles.topHeaderBar}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>📅 Payment Calendar</Text>
            <Text style={styles.headerSubtitle}>
              {role === 'admin'
                ? 'Portfolio collection calendar'
                : `Payment schedule for ${currentUser?.username || 'you'}`}
            </Text>
          </View>
        </View>

        {/* Calendar Card */}
        <Card style={styles.card}>
          <Card.Content style={{ padding: 12 }}>
            <View style={styles.monthHeader}>
              <TouchableOpacity onPress={() => setCurrentMonth('April 2026')}>
                <Text style={{ fontSize: 18, color: '#312e81', fontWeight: 'bold' }}>◀</Text>
              </TouchableOpacity>
              <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#0f172a' }}>{currentMonth}</Text>
              <TouchableOpacity onPress={() => setCurrentMonth('June 2026')}>
                <Text style={{ fontSize: 18, color: '#312e81', fontWeight: 'bold' }}>▶</Text>
              </TouchableOpacity>
            </View>

            {/* Days of Week Header */}
            <View style={styles.weekRow}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <Text key={d} style={styles.weekDayLabel}>
                  {d}
                </Text>
              ))}
            </View>

            {/* Days Grid */}
            <View style={styles.daysGrid}>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                const status = getDayStatus(day);
                const isSelected = selectedDay === day;

                let bg = '#f8fafc';
                let border = '#e2e8f0';
                let textColor = '#334155';

                if (status === 'paid') {
                  bg = '#dcfce7';
                  textColor = '#15803d';
                } else if (status === 'due') {
                  bg = '#fef3c7';
                  textColor = '#b45309';
                } else if (status === 'unpaid') {
                  bg = '#fee2e2';
                  textColor = '#dc2626';
                }

                if (isSelected) {
                  border = '#312e81';
                }

                return (
                  <TouchableOpacity
                    key={day}
                    style={[
                      styles.dayCell,
                      { backgroundColor: bg, borderColor: isSelected ? '#312e81' : border, borderWidth: isSelected ? 2 : 1 },
                    ]}
                    onPress={() => setSelectedDay(day)}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: isSelected ? 'bold' : '600',
                        color: textColor,
                      }}
                    >
                      {day}
                    </Text>
                    {status !== 'normal' && (
                      <View
                        style={[
                          styles.dot,
                          {
                            backgroundColor:
                              status === 'paid' ? '#16a34a' : status === 'due' ? '#d97706' : '#dc2626',
                          },
                        ]}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Legend */}
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#16a34a' }]} />
                <Text style={styles.legendText}>Paid</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#d97706' }]} />
                <Text style={styles.legendText}>Due</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#dc2626' }]} />
                <Text style={styles.legendText}>Overdue</Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Selected Date Summary */}
        <Card style={[styles.card, { marginTop: 12 }]}>
          <Card.Title
            title={`📌 ${selectedDay} May 2026 Schedule`}
            titleStyle={{ fontWeight: 'bold', color: '#0f172a', fontSize: 15 }}
          />
          <Card.Content style={{ padding: 12 }}>
            <Surface style={styles.dayEventBox} elevation={1}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                  <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#0f172a' }}>
                    {role === 'admin' ? 'Scheduled EMI Collection' : 'Monthly Interest Installment'}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                    Status: {getDayStatus(selectedDay).toUpperCase()}
                  </Text>
                </View>
                <Chip
                  compact
                  style={{
                    backgroundColor:
                      getDayStatus(selectedDay) === 'paid'
                        ? '#dcfce7'
                        : getDayStatus(selectedDay) === 'due'
                        ? '#fef3c7'
                        : '#fee2e2',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 9,
                      fontWeight: 'bold',
                      color:
                        getDayStatus(selectedDay) === 'paid'
                          ? '#15803d'
                          : getDayStatus(selectedDay) === 'due'
                          ? '#b45309'
                          : '#dc2626',
                    }}
                  >
                    {getDayStatus(selectedDay).toUpperCase()}
                  </Text>
                </Chip>
              </View>

              {role === 'borrower' && getDayStatus(selectedDay) !== 'paid' && (
                <Button
                  mode="contained"
                  buttonColor="#4338ca"
                  icon="qrcode-scan"
                  style={{ marginTop: 10, borderRadius: 8, width: '100%' }}
                  onPress={() => navigation.navigate('QRPaymentTab')}
                >
                  Pay Now via UPI QR
                </Button>
              )}
            </Surface>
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
  card: {
    borderRadius: 14,
    backgroundColor: '#ffffff',
    width: '100%',
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  weekDayLabel: {
    width: '13.5%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: 'bold',
    color: '#64748b',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  dayCell: {
    width: '13.5%',
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    marginTop: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  legendText: {
    fontSize: 11,
    color: '#64748b',
  },
  dayEventBox: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
  },
});
