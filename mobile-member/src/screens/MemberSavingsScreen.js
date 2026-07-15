import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getMemberSavingsAccounts, getMemberSavingsLedger } from '../api/member';
import { formatCurrency, formatShortDate } from '../utils/formatters';

function AccountCard({ account }) {
  return (
    <View style={styles.accountCard}>
      <Text style={styles.accountType}>{account.account_name || account.account_type}</Text>
      <Text style={styles.accountNo}>{account.account_no}</Text>
      <Text style={styles.accountBalance}>{formatCurrency(account.balance)}</Text>
      <Text style={styles.accountMeta}>Saldo per {formatShortDate(account.balance_as_of)}</Text>
    </View>
  );
}

export default function MemberSavingsScreen({ token }) {
  const [state, setState] = useState({
    loading: true,
    error: '',
    accountsPayload: null,
    ledgerPayload: null,
  });

  async function load() {
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      const currentYear = new Date().getFullYear();
      const today = new Date().toISOString().slice(0, 10);
      const from = `${currentYear}-01-01`;
      const [accountsPayload, ledgerPayload] = await Promise.all([
        getMemberSavingsAccounts(token),
        getMemberSavingsLedger(token, { from, to: today }),
      ]);
      setState({
        loading: false,
        error: '',
        accountsPayload: accountsPayload.data,
        ledgerPayload: ledgerPayload.data,
      });
    } catch (error) {
      setState({
        loading: false,
        error: error.message || 'Data simpanan tidak dapat dimuat.',
        accountsPayload: null,
        ledgerPayload: null,
      });
    }
  }

  useEffect(() => {
    load();
  }, [token]);

  const accounts = state.accountsPayload?.accounts || [];
  const summary = state.accountsPayload?.summary || {};
  const rows = state.ledgerPayload?.rows || [];
  const totals = state.ledgerPayload?.totals || {};

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Simpanan Saya</Text>
        <Text style={styles.title}>Saldo dan mutasi anggota</Text>
        <Text style={styles.subtitle}>Screen ini reuse endpoint `savings/accounts` dan `savings/ledger` yang sudah aktif di web.</Text>
        <Pressable style={styles.refreshButton} onPress={load}>
          <Text style={styles.refreshButtonText}>{state.loading ? 'Memuat...' : 'Refresh Simpanan'}</Text>
        </Pressable>
        {state.error ? <Text style={styles.error}>{state.error}</Text> : null}
      </View>

      <View style={styles.summaryGrid}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Aset</Text>
          <Text style={styles.summaryValue}>{formatCurrency(summary.total_assets || 0)}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Rekening Aktif</Text>
          <Text style={styles.summaryValue}>{String(summary.saving_accounts || 0)}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Ledger</Text>
          <Text style={styles.summaryValue}>{formatCurrency(totals.balance || 0)}</Text>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Rekening Simpanan</Text>
        {accounts.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada rekening simpanan aktif.</Text>
        ) : (
          accounts.map((account) => <AccountCard key={account.id} account={account} />)
        )}
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Mutasi Terbaru</Text>
        {rows.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada mutasi pada periode berjalan.</Text>
        ) : (
          rows.slice(0, 10).map((row, index) => (
            <View key={`${row.transaction_date}-${row.sandi}-${index}`} style={styles.ledgerRow}>
              <View style={styles.ledgerMain}>
                <Text style={styles.ledgerTitle}>{row.description || '-'}</Text>
                <Text style={styles.ledgerMeta}>
                  {row.sandi || '-'} | {formatShortDate(row.transaction_date)}
                </Text>
              </View>
              <View style={styles.ledgerRight}>
                <Text style={styles.ledgerAmount}>{formatCurrency(row.balance || 0)}</Text>
              </View>
            </View>
          ))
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
  accountCard: {
    backgroundColor: '#f8fbfe',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#dde8f2',
  },
  accountType: {
    fontSize: 15,
    fontWeight: '800',
    color: '#12304f',
  },
  accountNo: {
    marginTop: 4,
    fontSize: 12,
    color: '#6a8299',
  },
  accountBalance: {
    marginTop: 10,
    fontSize: 20,
    fontWeight: '800',
    color: '#0f2742',
  },
  accountMeta: {
    marginTop: 6,
    fontSize: 12,
    color: '#6a8299',
  },
  emptyText: {
    fontSize: 14,
    color: '#6a8299',
  },
  ledgerRow: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fbfe',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#dde8f2',
  },
  ledgerMain: {
    flex: 1,
  },
  ledgerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#12304f',
  },
  ledgerMeta: {
    marginTop: 4,
    fontSize: 12,
    color: '#6a8299',
  },
  ledgerRight: {
    alignItems: 'flex-end',
  },
  ledgerAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f2742',
  },
});
