import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getMemberNotifications, markAllMemberNotificationsRead, markMemberNotificationRead } from '../api/member';
import { formatDateTimeShort } from '../utils/formatters';

export default function NotificationsScreen({ token }) {
  const [state, setState] = useState({
    loading: true,
    error: '',
    message: '',
    notifications: [],
    action: '',
  });

  async function load() {
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      const payload = await getMemberNotifications(token);
      setState((current) => ({
        ...current,
        loading: false,
        error: '',
        notifications: payload.data || [],
      }));
    } catch (error) {
      setState((current) => ({
        ...current,
        loading: false,
        error: error.message || 'Notifikasi gagal dimuat.',
        notifications: [],
      }));
    }
  }

  useEffect(() => {
    load();
  }, [token]);

  async function handleMarkRead(notificationId) {
    setState((current) => ({ ...current, action: `read-${notificationId}`, error: '', message: '' }));
    try {
      await markMemberNotificationRead(token, notificationId);
      setState((current) => ({ ...current, action: '', message: 'Notifikasi ditandai dibaca.' }));
      await load();
    } catch (error) {
      setState((current) => ({ ...current, action: '', error: error.message || 'Notifikasi gagal ditandai.' }));
    }
  }

  async function handleMarkAllRead() {
    setState((current) => ({ ...current, action: 'all', error: '', message: '' }));
    try {
      await markAllMemberNotificationsRead(token);
      setState((current) => ({ ...current, action: '', message: 'Semua notifikasi ditandai dibaca.' }));
      await load();
    } catch (error) {
      setState((current) => ({ ...current, action: '', error: error.message || 'Notifikasi gagal diperbarui.' }));
    }
  }

  const unreadCount = state.notifications.filter((item) => !item.is_read).length;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Notifikasi</Text>
        <Text style={styles.title}>Aktivitas terbaru koperasi</Text>
        <Text style={styles.subtitle}>
          Screen ini langsung memakai endpoint `notifications`, termasuk aksi `dibaca` dan `dibaca semua`.
        </Text>
        <View style={styles.heroActions}>
          <Pressable style={styles.primaryAction} onPress={handleMarkAllRead} disabled={state.action === 'all' || unreadCount === 0}>
            <Text style={styles.primaryActionText}>{state.action === 'all' ? 'Memproses...' : 'Tandai Semua Dibaca'}</Text>
          </Pressable>
          <Pressable style={styles.secondaryAction} onPress={load}>
            <Text style={styles.secondaryActionText}>{state.loading ? 'Memuat...' : 'Refresh'}</Text>
          </Pressable>
        </View>
        {state.message ? <Text style={styles.success}>{state.message}</Text> : null}
        {state.error ? <Text style={styles.error}>{state.error}</Text> : null}
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Belum Dibaca</Text>
        <Text style={styles.summaryValue}>{String(unreadCount)}</Text>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Daftar Notifikasi</Text>
        {state.notifications.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada notifikasi untuk akun ini.</Text>
        ) : (
          state.notifications.map((item) => {
            const busy = state.action === `read-${item.id}`;
            return (
              <View key={item.id} style={[styles.notificationCard, !item.is_read && styles.notificationCardUnread]}>
                <View style={styles.notificationHead}>
                  <View style={styles.notificationTextWrap}>
                    <Text style={styles.notificationTitle}>{item.title}</Text>
                    <Text style={styles.notificationMeta}>{formatDateTimeShort(item.created_at)}</Text>
                  </View>
                  <View style={[styles.readBadge, item.is_read ? styles.readBadgeDone : styles.readBadgeUnread]}>
                    <Text style={[styles.readBadgeText, item.is_read ? styles.readBadgeTextDone : styles.readBadgeTextUnread]}>
                      {item.is_read ? 'Dibaca' : 'Baru'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.notificationBody}>{item.message}</Text>
                {item.link ? <Text style={styles.notificationLink}>Rujukan: {item.link}</Text> : null}
                {!item.is_read ? (
                  <Pressable style={[styles.inlineAction, busy && styles.inlineActionDisabled]} onPress={() => handleMarkRead(item.id)} disabled={busy}>
                    <Text style={styles.inlineActionText}>{busy ? 'Memproses...' : 'Tandai Dibaca'}</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 16,
  },
  hero: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#d7e3ef',
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: '#1e63b6',
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: '#0f2742',
  },
  subtitle: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 21,
    color: '#566f86',
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  primaryAction: {
    flex: 1,
    backgroundColor: '#1e63b6',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryActionText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  secondaryAction: {
    borderWidth: 1,
    borderColor: '#d7e3ef',
    backgroundColor: '#f8fbfe',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionText: {
    color: '#12304f',
    fontSize: 13,
    fontWeight: '800',
  },
  success: {
    marginTop: 12,
    color: '#17663a',
    fontSize: 13,
    lineHeight: 19,
  },
  error: {
    marginTop: 12,
    color: '#b42318',
    fontSize: 13,
    lineHeight: 19,
  },
  summaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#d7e3ef',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: '#63809b',
  },
  summaryValue: {
    marginTop: 8,
    fontSize: 22,
    fontWeight: '800',
    color: '#12304f',
  },
  panel: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#d7e3ef',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#12304f',
  },
  emptyText: {
    fontSize: 14,
    color: '#6a8299',
  },
  notificationCard: {
    backgroundColor: '#f8fbfe',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#dde8f2',
    gap: 10,
  },
  notificationCardUnread: {
    backgroundColor: '#eef6fc',
    borderColor: '#cfe4f6',
  },
  notificationHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  notificationTextWrap: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#12304f',
  },
  notificationMeta: {
    marginTop: 4,
    fontSize: 12,
    color: '#6a8299',
  },
  notificationBody: {
    fontSize: 13,
    lineHeight: 20,
    color: '#536b84',
  },
  notificationLink: {
    fontSize: 12,
    lineHeight: 18,
    color: '#1e63b6',
  },
  readBadge: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  readBadgeUnread: {
    backgroundColor: '#ffffff',
    borderColor: '#9bc7eb',
  },
  readBadgeDone: {
    backgroundColor: '#f4f7fa',
    borderColor: '#d7e3ef',
  },
  readBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  readBadgeTextUnread: {
    color: '#1e4f8a',
  },
  readBadgeTextDone: {
    color: '#667d94',
  },
  inlineAction: {
    alignSelf: 'flex-start',
    backgroundColor: '#1e63b6',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inlineActionDisabled: {
    opacity: 0.7,
  },
  inlineActionText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
});
