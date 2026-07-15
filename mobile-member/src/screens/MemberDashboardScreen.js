import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getMemberDashboardSummary } from '../api/member';
import { formatCurrency, formatShortDate } from '../utils/formatters';

function StatCard({ label, value, hint }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      {hint ? <Text style={styles.statHint}>{hint}</Text> : null}
    </View>
  );
}

export default function MemberDashboardScreen({ token, user, onOpenSavings, onOpenLoans, onOpenApply }) {
  const [state, setState] = useState({
    loading: true,
    error: '',
    data: null,
  });

  async function load() {
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      const payload = await getMemberDashboardSummary(token);
      setState({ loading: false, error: '', data: payload.data });
    } catch (error) {
      setState({ loading: false, error: error.message || 'Dashboard member gagal dimuat.', data: null });
    }
  }

  useEffect(() => {
    load();
  }, [token]);

  const data = state.data;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Dashboard Member</Text>
        <Text style={styles.title}>Halo, {data?.member?.name || user?.name || 'Anggota'}</Text>
        <Text style={styles.subtitle}>
          Ringkasan ini diambil dari endpoint `member/dashboard-summary` agar mobile tidak perlu merakit semua angka dari banyak request terpisah.
        </Text>
        <Pressable style={styles.refreshButton} onPress={load}>
          <Text style={styles.refreshButtonText}>{state.loading ? 'Memuat...' : 'Refresh Dashboard'}</Text>
        </Pressable>
        {state.error ? <Text style={styles.error}>{state.error}</Text> : null}
      </View>

      <View style={styles.grid}>
        <StatCard
          label="Total Simpanan"
          value={formatCurrency(data?.savings?.total_assets || 0)}
          hint={`Update terakhir ${formatShortDate(data?.savings?.balance_as_of)}`}
        />
        <StatCard
          label="Pinjaman Aktif"
          value={String(data?.loans?.active_count || 0)}
          hint={`Sisa ${formatCurrency(data?.loans?.remaining_amount || 0)}`}
        />
        <StatCard
          label="Pengajuan Pending"
          value={String(data?.loans?.pending_application_count || 0)}
          hint={data?.loans?.latest_application_status ? `Status terbaru ${data.loans.latest_application_status}` : 'Belum ada pengajuan'}
        />
        <StatCard
          label="Notifikasi Baru"
          value={String(data?.notifications?.unread_count || 0)}
          hint={data?.notifications?.latest_title || 'Belum ada notifikasi'}
        />
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionRow}>
          <Pressable style={styles.primaryAction} onPress={onOpenSavings}>
            <Text style={styles.primaryActionText}>Buka Simpanan</Text>
          </Pressable>
          <Pressable style={styles.secondaryAction} onPress={onOpenLoans}>
            <Text style={styles.secondaryActionText}>Lihat Pinjaman</Text>
          </Pressable>
        </View>
        <Pressable style={styles.secondaryWideAction} onPress={onOpenApply}>
          <Text style={styles.secondaryActionText}>Ajukan Pinjaman Baru</Text>
        </Pressable>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Ringkasan Lanjutan</Text>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Komposisi Simpanan</Text>
          <Text style={styles.summaryText}>Pokok: {formatCurrency(data?.savings?.principal || 0)}</Text>
          <Text style={styles.summaryText}>Wajib: {formatCurrency(data?.savings?.mandatory || 0)}</Text>
          <Text style={styles.summaryText}>Sukarela: {formatCurrency(data?.savings?.voluntary || 0)}</Text>
          <Text style={styles.summaryText}>Bunga: {formatCurrency(data?.savings?.interest || 0)}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Pinjaman & Pesanan</Text>
          <Text style={styles.summaryText}>Jatuh tempo terdekat: {formatShortDate(data?.loans?.next_due_date)}</Text>
          <Text style={styles.summaryText}>Nominal jatuh tempo: {formatCurrency(data?.loans?.next_due_amount || 0)}</Text>
          <Text style={styles.summaryText}>Pesanan aktif: {String(data?.orders?.active_count || 0)}</Text>
          <Text style={styles.summaryText}>Pesanan belum lunas: {String(data?.orders?.unpaid_count || 0)}</Text>
        </View>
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
  refreshButton: {
    marginTop: 16,
    alignSelf: 'flex-start',
    backgroundColor: '#0f2742',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  refreshButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  error: {
    marginTop: 12,
    color: '#b42318',
    fontSize: 13,
    lineHeight: 19,
  },
  grid: {
    gap: 12,
  },
  statCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#d7e3ef',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: '#63809b',
  },
  statValue: {
    marginTop: 8,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    color: '#12304f',
  },
  statHint: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 18,
    color: '#587089',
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
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryAction: {
    flex: 1,
    backgroundColor: '#1e63b6',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryActionText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryAction: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d7e3ef',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#f8fbfe',
  },
  secondaryWideAction: {
    borderWidth: 1,
    borderColor: '#d7e3ef',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#f8fbfe',
  },
  secondaryActionText: {
    color: '#12304f',
    fontSize: 14,
    fontWeight: '800',
  },
  summaryCard: {
    backgroundColor: '#f8fbfe',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#dde8f2',
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#12304f',
    marginBottom: 8,
  },
  summaryText: {
    fontSize: 14,
    lineHeight: 21,
    color: '#536b84',
  },
});
