import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  getMemberLoanApplications,
  getMemberLoanPayments,
  getMemberLoans,
  getMemberLoanSchedules,
} from '../api/member';
import { formatCurrency, formatShortDate } from '../utils/formatters';

function paymentTone(payment) {
  if (payment.is_reversed) {
    return { bg: '#fef0f0', border: '#f2c9c9', text: '#a53737' };
  }

  return { bg: '#eef6fc', border: '#cfe4f6', text: '#1e4f8a' };
}

export default function MemberLoansScreen({ token, onOpenApply }) {
  const [state, setState] = useState({
    loading: true,
    error: '',
    applications: [],
    loans: [],
    schedules: [],
    payments: [],
  });

  async function load() {
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      const [applicationPayload, loanPayload, schedulePayload, paymentPayload] = await Promise.all([
        getMemberLoanApplications(token),
        getMemberLoans(token),
        getMemberLoanSchedules(token),
        getMemberLoanPayments(token),
      ]);
      setState({
        loading: false,
        error: '',
        applications: applicationPayload.data || [],
        loans: loanPayload.data || [],
        schedules: schedulePayload.data || [],
        payments: paymentPayload.data || [],
      });
    } catch (error) {
      setState({
        loading: false,
        error: error.message || 'Data pinjaman tidak dapat dimuat.',
        applications: [],
        loans: [],
        schedules: [],
        payments: [],
      });
    }
  }

  useEffect(() => {
    load();
  }, [token]);

  const activeLoans = state.loans.filter((row) => ['Berjalan', 'Macet'].includes(row.status));
  const openSchedules = state.schedules.filter((row) => Number(row.remaining_amount || 0) > 0);
  const recentPayments = state.payments.slice(0, 8);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Pinjaman Saya</Text>
        <Text style={styles.title}>Status pengajuan dan angsuran</Text>
        <Text style={styles.subtitle}>
          Screen ini reuse endpoint `loan-applications`, `loans`, `loan-schedules`, dan `loan-payments` yang sudah aktif di web.
        </Text>
        <View style={styles.heroActions}>
          <Pressable style={styles.primaryAction} onPress={onOpenApply}>
            <Text style={styles.primaryActionText}>Ajukan Pinjaman</Text>
          </Pressable>
          <Pressable style={styles.secondaryAction} onPress={load}>
            <Text style={styles.secondaryActionText}>{state.loading ? 'Memuat...' : 'Refresh'}</Text>
          </Pressable>
        </View>
        {state.error ? <Text style={styles.error}>{state.error}</Text> : null}
      </View>

      <View style={styles.summaryGrid}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Pinjaman Aktif</Text>
          <Text style={styles.summaryValue}>{String(activeLoans.length)}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Pengajuan</Text>
          <Text style={styles.summaryValue}>{String(state.applications.length)}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Jadwal Terbuka</Text>
          <Text style={styles.summaryValue}>{String(openSchedules.length)}</Text>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Pinjaman Berjalan</Text>
        {activeLoans.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada pinjaman berjalan.</Text>
        ) : (
          activeLoans.map((loan) => (
            <View key={loan.id} style={styles.loanCard}>
              <Text style={styles.loanTitle}>{loan.loan_type_name}</Text>
              <Text style={styles.loanMeta}>{loan.loan_no} | {loan.status}</Text>
              <Text style={styles.loanAmount}>Sisa {formatCurrency(loan.remaining_amount)}</Text>
              <Text style={styles.loanMeta}>Angsuran {formatCurrency(loan.monthly_installment)} / bulan</Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Pengajuan Terbaru</Text>
        {state.applications.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada pengajuan pinjaman.</Text>
        ) : (
          state.applications.slice(0, 6).map((application) => (
            <View key={application.id} style={styles.listCard}>
              <Text style={styles.listTitle}>{application.loan_type_name}</Text>
              <Text style={styles.listMeta}>{application.application_no} | {application.status}</Text>
              <Text style={styles.listMeta}>Nominal {formatCurrency(application.amount)} | Tenor {application.tenor_months} bulan</Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Jadwal Angsuran Terdekat</Text>
        {openSchedules.length === 0 ? (
          <Text style={styles.emptyText}>Tidak ada jadwal angsuran terbuka.</Text>
        ) : (
          openSchedules.slice(0, 8).map((schedule) => (
            <View key={schedule.id} style={styles.listCard}>
              <Text style={styles.listTitle}>{schedule.loan_no} | Angsuran ke-{schedule.installment_no}</Text>
              <Text style={styles.listMeta}>Jatuh tempo {formatShortDate(schedule.due_date)} | Status {schedule.status}</Text>
              <Text style={styles.listMeta}>Sisa {formatCurrency(schedule.remaining_amount)}</Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Riwayat Pembayaran</Text>
        {recentPayments.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada pembayaran pinjaman tercatat.</Text>
        ) : (
          recentPayments.map((payment) => {
            const tone = paymentTone(payment);
            return (
              <View key={payment.id} style={styles.listCard}>
                <View style={styles.paymentHead}>
                  <View style={styles.paymentTextWrap}>
                    <Text style={styles.listTitle}>{payment.loan_no} | Angsuran ke-{payment.installment_no}</Text>
                    <Text style={styles.listMeta}>{payment.loan_type_name}</Text>
                  </View>
                  <View style={[styles.paymentBadge, { backgroundColor: tone.bg, borderColor: tone.border }]}>
                    <Text style={[styles.paymentBadgeText, { color: tone.text }]}>
                      {payment.is_reversed ? 'Reversal' : 'Dibayar'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.listMeta}>Tanggal bayar {formatShortDate(payment.payment_date)} | Ref {payment.reference_no || '-'}</Text>
                <Text style={styles.listMeta}>Pokok {formatCurrency(payment.principal_amount)} | Margin {formatCurrency(payment.margin_amount)}</Text>
                <Text style={styles.paymentAmount}>{formatCurrency(payment.amount)}</Text>
                {payment.notes ? <Text style={styles.listMeta}>Catatan: {payment.notes}</Text> : null}
                {payment.is_reversed && payment.reversal_notes ? <Text style={styles.reversalText}>Reversal: {payment.reversal_notes}</Text> : null}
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
  error: {
    marginTop: 12,
    color: '#b42318',
    fontSize: 13,
  },
  summaryGrid: {
    gap: 10,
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
  loanCard: {
    backgroundColor: '#f8fbfe',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#dde8f2',
  },
  loanTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#12304f',
  },
  loanMeta: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 18,
    color: '#6a8299',
  },
  loanAmount: {
    marginTop: 10,
    fontSize: 18,
    fontWeight: '800',
    color: '#0f2742',
  },
  listCard: {
    backgroundColor: '#f8fbfe',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#dde8f2',
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#12304f',
  },
  listMeta: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 18,
    color: '#6a8299',
  },
  paymentHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  paymentTextWrap: {
    flex: 1,
  },
  paymentBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  paymentBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  paymentAmount: {
    marginTop: 8,
    fontSize: 18,
    fontWeight: '800',
    color: '#0f2742',
  },
  reversalText: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 18,
    color: '#a53737',
  },
});
