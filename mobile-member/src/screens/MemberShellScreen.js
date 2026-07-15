import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MemberDashboardScreen from './MemberDashboardScreen';
import MemberLoanApplyScreen from './MemberLoanApplyScreen';
import MemberLoansScreen from './MemberLoansScreen';
import MemberOrdersScreen from './MemberOrdersScreen';
import MemberSavingsScreen from './MemberSavingsScreen';
import NotificationsScreen from './NotificationsScreen';

const tabs = [
  { key: 'dashboard', label: 'Beranda', icon: 'view-dashboard-outline' },
  { key: 'savings', label: 'Simpanan', icon: 'wallet-outline' },
  { key: 'loans', label: 'Pinjaman', icon: 'cash-multiple' },
  { key: 'orders', label: 'Pesanan', icon: 'clipboard-list-outline' },
  { key: 'notifications', label: 'Info', icon: 'bell-outline' },
];

export default function MemberShellScreen({ token, user, onLogout, busy = false }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const activeNavKey = activeTab === 'apply' ? 'loans' : activeTab;

  const content = useMemo(() => {
    if (activeTab === 'savings') {
      return <MemberSavingsScreen token={token} />;
    }
    if (activeTab === 'loans') {
      return <MemberLoansScreen token={token} onOpenApply={() => setActiveTab('apply')} />;
    }
    if (activeTab === 'apply') {
      return <MemberLoanApplyScreen token={token} onSuccessOpenLoans={() => setActiveTab('loans')} />;
    }
    if (activeTab === 'orders') {
      return <MemberOrdersScreen token={token} />;
    }
    if (activeTab === 'notifications') {
      return <NotificationsScreen token={token} />;
    }
    return (
      <MemberDashboardScreen
        token={token}
        user={user}
        onOpenSavings={() => setActiveTab('savings')}
        onOpenLoans={() => setActiveTab('loans')}
        onOpenApply={() => setActiveTab('apply')}
      />
    );
  }, [activeTab, token, user]);

  const screenMeta = useMemo(() => {
    if (activeTab === 'savings') {
      return {
        eyebrow: 'Member Area',
        title: 'Simpanan',
        subtitle: 'Ringkasan saldo dan mutasi anggota.',
      };
    }
    if (activeTab === 'loans') {
      return {
        eyebrow: 'Member Area',
        title: 'Pinjaman',
        subtitle: 'Pantau pengajuan, pinjaman berjalan, dan angsuran.',
      };
    }
    if (activeTab === 'apply') {
      return {
        eyebrow: 'Pinjaman',
        title: 'Ajukan Pinjaman',
        subtitle: 'Form pengajuan pinjaman baru untuk anggota.',
      };
    }
    if (activeTab === 'orders') {
      return {
        eyebrow: 'Member Area',
        title: 'Pesanan',
        subtitle: 'Cek status belanja dan pembayaran produk.',
      };
    }
    if (activeTab === 'notifications') {
      return {
        eyebrow: 'Member Area',
        title: 'Notifikasi',
        subtitle: 'Aktivitas terbaru dan update akun Anda.',
      };
    }
    return {
      eyebrow: 'CKB2026 Member',
      title: user?.name || 'Anggota',
      subtitle: user?.email || 'Dashboard anggota koperasi',
    };
  }, [activeTab, user]);

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.profileWrap}>
          <Text style={styles.profileEyebrow}>{screenMeta.eyebrow}</Text>
          <Text style={styles.profileName}>{screenMeta.title}</Text>
          <Text style={styles.profileMeta}>{screenMeta.subtitle}</Text>
        </View>
        <View style={styles.topActions}>
          {activeTab === 'apply' ? (
            <Pressable style={styles.backButton} onPress={() => setActiveTab('loans')}>
              <Text style={styles.backButtonText}>Kembali</Text>
            </Pressable>
          ) : null}
          <Pressable style={[styles.logoutButton, busy && styles.logoutButtonDisabled]} onPress={onLogout} disabled={busy}>
            <MaterialCommunityIcons name="logout" size={18} color="#ffffff" />
            <Text style={styles.logoutButtonText}>{busy ? 'Keluar...' : 'Logout'}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.screenWrap}>{content}</View>

      <View style={styles.bottomBarWrap}>
        <View style={styles.bottomBar}>
          {tabs.map((tab) => {
            const active = tab.key === activeNavKey;
            return (
              <Pressable key={tab.key} style={styles.bottomTab} onPress={() => setActiveTab(tab.key)}>
                <View style={[styles.bottomIconWrap, active && styles.bottomIconWrapActive]}>
                  <MaterialCommunityIcons
                    name={tab.icon}
                    size={20}
                    color={active ? '#ffffff' : '#6f859b'}
                  />
                </View>
                <Text style={[styles.bottomTabText, active && styles.bottomTabTextActive]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e9f1',
    backgroundColor: '#f3f7fb',
  },
  profileWrap: {
    flex: 1,
  },
  profileEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: '#1e63b6',
  },
  profileName: {
    marginTop: 4,
    fontSize: 22,
    fontWeight: '800',
    color: '#0f2742',
  },
  profileMeta: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 18,
    color: '#6a8299',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backButton: {
    borderWidth: 1,
    borderColor: '#d7e3ef',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backButtonText: {
    color: '#12304f',
    fontSize: 13,
    fontWeight: '800',
  },
  logoutButton: {
    backgroundColor: '#0f2742',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  logoutButtonDisabled: {
    opacity: 0.7,
  },
  logoutButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  screenWrap: {
    flex: 1,
  },
  bottomBarWrap: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
    backgroundColor: '#f3f7fb',
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#d7e3ef',
    shadowColor: '#163455',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  bottomTab: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  bottomIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f2f6fa',
  },
  bottomIconWrapActive: {
    backgroundColor: '#1e63b6',
  },
  bottomTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6f859b',
  },
  bottomTabTextActive: {
    color: '#12304f',
  },
});
