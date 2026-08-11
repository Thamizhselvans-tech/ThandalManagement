import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Card, Chip, useTheme, Button } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function UserNotificationsScreen({ navigation }: any) {
  const theme = useTheme();
  const currentUser = useSelector((state: RootState) => state.auth.currentUser);
  const notifications = useSelector((state: RootState) => state.thandal.notifications);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const myNotifications = notifications.filter(
    (n) =>
      !n.userId ||
      !n.borrowerId ||
      n.userId === currentUser?.id ||
      n.borrowerId === currentUser?.id ||
      (currentUser && n.title.toLowerCase().includes(currentUser.username.toLowerCase()))
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Notifications"
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>🔔 Alerts & Notifications</Text>
            <Text style={styles.headerSubtitle}>Real-time updates for {currentUser?.username || 'you'}</Text>
          </View>
          <View style={{ width: 24 }} />
        </View>

        {myNotifications.length === 0 ? (
          <Card style={styles.card}>
            <Card.Content style={{ alignItems: 'center', paddingVertical: 32 }}>
              <Text style={{ fontSize: 36, marginBottom: 8 }}>🔔</Text>
              <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1e293b' }}>
                No Notifications
              </Text>
              <Text style={{ color: '#64748b', fontSize: 12, marginTop: 4, textAlign: 'center' }}>
                Payment approvals, fine updates, and loan announcements will appear here.
              </Text>
            </Card.Content>
          </Card>
        ) : (
          myNotifications.map((n) => (
            <Card key={n.id} style={styles.card}>
              <Card.Content>
                <View style={styles.headerRow}>
                  <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#0f172a' }}>{n.title}</Text>
                  <Chip compact style={{ backgroundColor: '#e0e7ff' }}>
                    <Text style={{ fontSize: 10, color: '#312e81', fontWeight: 'bold' }}>{n.date}</Text>
                  </Chip>
                </View>
                <Text style={{ color: '#475569', fontSize: 13, marginTop: 6, lineHeight: 19 }}>
                  {n.message}
                </Text>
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
    marginBottom: 12,
    borderRadius: 14,
    backgroundColor: '#ffffff',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
