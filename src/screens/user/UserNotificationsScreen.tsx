import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Text, Card, Chip, useTheme, Button } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import AnimatedSidebar from '../../components/AnimatedSidebar';

export default function UserNotificationsScreen({ navigation }: any) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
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
    <View style={styles.mainWrapper}>
      <AnimatedSidebar
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navigation={navigation}
        activeNav="Notifications"
      />

      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Mobile Header Bar */}
        <View style={styles.topHeaderBar}>
          <TouchableOpacity onPress={() => setIsDrawerOpen(true)} style={styles.hamburgerBtn}>
            <Text style={{ fontSize: 24, color: '#312e81', fontWeight: 'bold' }}>☰</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>🔔 Notifications</Text>
            <Text style={styles.headerSubtitle}>Real-time updates for {currentUser?.username || 'you'}</Text>
          </View>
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
              <Card.Content style={{ padding: 12 }}>
                <View style={styles.headerRow}>
                  <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#0f172a', flex: 1, marginRight: 6 }}>
                    {n.title}
                  </Text>
                  <Chip compact style={{ backgroundColor: '#e0e7ff' }}>
                    <Text style={{ fontSize: 9, color: '#312e81', fontWeight: 'bold' }}>{n.date}</Text>
                  </Chip>
                </View>
                <Text style={{ color: '#475569', fontSize: 12, marginTop: 4, lineHeight: 18 }}>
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
    marginBottom: 10,
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
