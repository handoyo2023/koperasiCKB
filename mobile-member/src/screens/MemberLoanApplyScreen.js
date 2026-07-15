import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { createMemberLoanApplication, getMemberDashboardSummary, getMemberLoans, getMemberLoanSettings, getMemberLoanTypes } from '../api/member';
import { formatCurrency } from '../utils/formatters';

function limitRuleLabel(type) {
  const fixed = formatCurrency(type?.max_amount || 0);
  const salaryMultiplier = Number(type?.salary_multiplier || 0);
  switch (type?.limit_rule) {
    case 'SAVING_BALANCE':
      return 'Maksimal saldo simpanan';
    case 'SALARY_MULTIPLE':
      return `Maksimal ${salaryMultiplier}x gaji`;
    case 'SAVING_OR_SALARY_MULTIPLE':
      return `Maksimal saldo simpanan atau ${salaryMultiplier}x gaji`;
    default:
      return `Plafon tetap ${fixed}`;
  }
}

function calculateLoanLimit(type, takeHomePay, savingBalance) {
  const fixed = Number(type?.max_amount || 0);
  const salaryLimit = (Number(takeHomePay) || 0) * (Number(type?.salary_multiplier) || 0);
  if (type?.limit_rule === 'SAVING_BALANCE') return savingBalance;
  if (type?.limit_rule === 'SALARY_MULTIPLE') return salaryLimit;
  if (type?.limit_rule === 'SAVING_OR_SALARY_MULTIPLE') return Math.max(savingBalance, salaryLimit);
  return fixed;
}

function FormLabel({ children }) {
  return <Text style={styles.label}>{children}</Text>;
}

function TextField({ value, onChangeText, placeholder, keyboardType = 'default', editable = true }) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#8ca0b4"
      keyboardType={keyboardType}
      editable={editable}
      style={[styles.input, !editable && styles.inputReadonly]}
      multiline={false}
    />
  );
}

export default function MemberLoanApplyScreen({ token, onSuccessOpenLoans }) {
  const [state, setState] = useState({
    loading: true,
    submitting: false,
    error: '',
    success: '',
    loanTypes: [],
    loanSettings: null,
    loans: [],
    dashboard: null,
  });
  const [form, setForm] = useState({
    loan_type_id: '',
    amount: '',
    tenor_months: '',
    margin_percent: '',
    purpose: '',
    take_home_pay: '',
    existing_deduction: '',
    topup_loan_id: '',
    notes: '',
  });

  async function load() {
    setState((current) => ({ ...current, loading: true, error: '', success: '' }));
    try {
      const [loanTypesPayload, loanSettingsPayload, loansPayload, dashboardPayload] = await Promise.all([
        getMemberLoanTypes(token),
        getMemberLoanSettings(token),
        getMemberLoans(token),
        getMemberDashboardSummary(token),
      ]);

      const loanTypes = loanTypesPayload.data || [];
      const firstType = loanTypes.find((item) => item.status === 'ACTIVE') || null;

      setState({
        loading: false,
        submitting: false,
        error: '',
        success: '',
        loanTypes,
        loanSettings: loanSettingsPayload.data,
        loans: loansPayload.data || [],
        dashboard: dashboardPayload.data,
      });

      setForm((current) => ({
        ...current,
        loan_type_id: current.loan_type_id || String(firstType?.id || ''),
        tenor_months: current.tenor_months || String(firstType?.default_tenor_months || ''),
        margin_percent: String(firstType?.margin_percent || 0),
      }));
    } catch (error) {
      setState({
        loading: false,
        submitting: false,
        error: error.message || 'Form pinjaman tidak dapat dimuat.',
        success: '',
        loanTypes: [],
        loanSettings: null,
        loans: [],
        dashboard: null,
      });
    }
  }

  useEffect(() => {
    load();
  }, [token]);

  const selectedType = state.loanTypes.find((item) => String(item.id) === String(form.loan_type_id));
  const amount = Number(form.amount || 0);
  const tenor = Math.max(1, Number(form.tenor_months || 1));
  const marginPercent = Number(form.margin_percent || 0);
  const takeHomePay = Number(form.take_home_pay || 0);
  const existingDeduction = Number(form.existing_deduction || 0);
  const monthlyInstallment = tenor > 0 ? (amount * (1 + marginPercent / 100)) / tenor : 0;
  const ratio = takeHomePay > 0 ? ((existingDeduction + monthlyInstallment) / takeHomePay) * 100 : 0;
  const savingBalance = Number(state.dashboard?.savings?.total_assets || 0);
  const estimatedLimit = useMemo(
    () => calculateLoanLimit(selectedType, takeHomePay, savingBalance),
    [selectedType, takeHomePay, savingBalance]
  );

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function selectType(typeId) {
    const chosen = state.loanTypes.find((item) => String(item.id) === String(typeId));
    setForm((current) => ({
      ...current,
      loan_type_id: String(typeId),
      tenor_months: String(chosen?.default_tenor_months || current.tenor_months || ''),
      margin_percent: String(chosen?.margin_percent || 0),
    }));
  }

  async function submit() {
    setState((current) => ({ ...current, submitting: true, error: '', success: '' }));
    try {
      const payload = {
        loan_type_id: Number(form.loan_type_id),
        amount: Number(form.amount || 0),
        tenor_months: Number(form.tenor_months || 0),
        margin_percent: Number(form.margin_percent || 0),
        purpose: form.purpose.trim(),
        take_home_pay: Number(form.take_home_pay || 0),
        existing_deduction: Number(form.existing_deduction || 0),
        topup_loan_id: form.topup_loan_id ? Number(form.topup_loan_id) : '',
        notes: form.notes.trim(),
      };
      await createMemberLoanApplication(token, payload);
      setState((current) => ({
        ...current,
        submitting: false,
        error: '',
        success: 'Pengajuan pinjaman berhasil dibuat.',
      }));
      onSuccessOpenLoans();
    } catch (error) {
      setState((current) => ({
        ...current,
        submitting: false,
        error: error.message || 'Pengajuan pinjaman gagal.',
        success: '',
      }));
    }
  }

  const activeLoans = state.loans.filter((loan) => ['Berjalan', 'Macet'].includes(loan.status));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Ajukan Pinjaman</Text>
        <Text style={styles.title}>Form pengajuan mobile</Text>
        <Text style={styles.subtitle}>Screen ini langsung submit ke endpoint `loan-applications` yang sama dengan web member.</Text>
        <Pressable style={styles.refreshButton} onPress={load}>
          <Text style={styles.refreshButtonText}>{state.loading ? 'Memuat...' : 'Refresh Form'}</Text>
        </Pressable>
        {state.error ? <Text style={styles.error}>{state.error}</Text> : null}
        {state.success ? <Text style={styles.success}>{state.success}</Text> : null}
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Jenis Pinjaman</Text>
        {state.loanTypes.filter((type) => type.status === 'ACTIVE').map((type) => {
          const active = String(type.id) === String(form.loan_type_id);
          return (
            <Pressable key={type.id} style={[styles.typeCard, active && styles.typeCardActive]} onPress={() => selectType(type.id)}>
              <Text style={[styles.typeTitle, active && styles.typeTitleActive]}>{type.name}</Text>
              <Text style={[styles.typeMeta, active && styles.typeMetaActive]}>
                {limitRuleLabel(type)} • tenor maks {type.max_tenor_months} bulan
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Detail Pengajuan</Text>
        <FormLabel>Nominal Pinjaman</FormLabel>
        <TextField value={form.amount} onChangeText={(value) => updateField('amount', value)} placeholder="Contoh 5000000" keyboardType="numeric" />

        <FormLabel>Tenor (bulan)</FormLabel>
        <TextField value={String(form.tenor_months)} onChangeText={(value) => updateField('tenor_months', value)} placeholder="Contoh 12" keyboardType="numeric" />

        <FormLabel>Margin dari Master</FormLabel>
        <TextField value={`${form.margin_percent || 0}%`} onChangeText={() => {}} editable={false} />

        <FormLabel>Take Home Pay</FormLabel>
        <TextField value={form.take_home_pay} onChangeText={(value) => updateField('take_home_pay', value)} placeholder="Contoh 7000000" keyboardType="numeric" />

        <FormLabel>Potongan Berjalan</FormLabel>
        <TextField value={form.existing_deduction} onChangeText={(value) => updateField('existing_deduction', value)} placeholder="Contoh 500000" keyboardType="numeric" />

        <FormLabel>Top Up dari Pinjaman Lama</FormLabel>
        {activeLoans.length === 0 ? (
          <Text style={styles.helperText}>Belum ada pinjaman aktif untuk top up.</Text>
        ) : (
          activeLoans.map((loan) => {
            const active = String(loan.id) === String(form.topup_loan_id);
            return (
              <Pressable key={loan.id} style={[styles.typeCard, active && styles.typeCardActive]} onPress={() => updateField('topup_loan_id', active ? '' : String(loan.id))}>
                <Text style={[styles.typeTitle, active && styles.typeTitleActive]}>{loan.loan_no}</Text>
                <Text style={[styles.typeMeta, active && styles.typeMetaActive]}>
                  {loan.loan_type_name} • sisa {formatCurrency(loan.remaining_amount)}
                </Text>
              </Pressable>
            );
          })
        )}

        <FormLabel>Tujuan Pinjaman</FormLabel>
        <TextInput
          value={form.purpose}
          onChangeText={(value) => updateField('purpose', value)}
          placeholder="Tulis tujuan pinjaman"
          placeholderTextColor="#8ca0b4"
          style={[styles.input, styles.textArea]}
          multiline
          textAlignVertical="top"
        />

        <FormLabel>Catatan Tambahan</FormLabel>
        <TextInput
          value={form.notes}
          onChangeText={(value) => updateField('notes', value)}
          placeholder="Catatan tambahan bila perlu"
          placeholderTextColor="#8ca0b4"
          style={[styles.input, styles.textArea]}
          multiline
          textAlignVertical="top"
        />
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Simulasi</Text>
        <Text style={styles.helperText}>Estimasi angsuran: {formatCurrency(monthlyInstallment)} / bulan</Text>
        <Text style={styles.helperText}>Rasio potong gaji: {ratio.toFixed(1)}% dari batas {Number(state.loanSettings?.payroll_max_ratio || 35)}%</Text>
        <Text style={styles.helperText}>Estimasi limit pinjaman: {formatCurrency(estimatedLimit)}</Text>
        {selectedType?.next_month_deduction ? (
          <Text style={styles.helperText}>Jenis ini mengikuti potongan gaji bulan berikutnya.</Text>
        ) : null}
        <Pressable style={[styles.submitButton, state.submitting && styles.submitButtonDisabled]} onPress={submit} disabled={state.submitting}>
          <Text style={styles.submitButtonText}>{state.submitting ? 'Mengirim...' : 'Kirim Pengajuan'}</Text>
        </Pressable>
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
  success: {
    marginTop: 12,
    color: '#067647',
    fontSize: 13,
    lineHeight: 19,
  },
  panel: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#d7e3ef',
    gap: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#12304f',
  },
  label: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: '700',
    color: '#294764',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d7e3ef',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#0f2742',
    backgroundColor: '#f9fbfd',
  },
  inputReadonly: {
    backgroundColor: '#eef4f9',
    color: '#6a8299',
  },
  textArea: {
    minHeight: 96,
  },
  typeCard: {
    backgroundColor: '#f8fbfe',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#dde8f2',
  },
  typeCardActive: {
    backgroundColor: '#eaf3ff',
    borderColor: '#7db0e5',
  },
  typeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#12304f',
  },
  typeTitleActive: {
    color: '#0f4f8f',
  },
  typeMeta: {
    marginTop: 5,
    fontSize: 12,
    lineHeight: 18,
    color: '#6a8299',
  },
  typeMetaActive: {
    color: '#356ea6',
  },
  helperText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#5c758e',
  },
  submitButton: {
    marginTop: 10,
    backgroundColor: '#1e63b6',
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
});
