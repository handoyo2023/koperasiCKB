import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const modules = [
  {
    title: 'Simpanan Saya',
    status: 'Next',
    description: 'Hubungkan ke saldo rekening, ledger, dan mutasi simpanan milik member.',
  },
  {
    title: 'Pinjaman Saya',
    status: 'Next',
    description: 'Hubungkan ke pengajuan, pinjaman berjalan, jadwal angsuran, dan pembayaran.',
  },
  {
    title: 'Ajukan Pinjaman',
    status: 'Next',
    description: 'Form mobile untuk pengajuan pinjaman dengan validasi backend aktif.',
  },
  {
    title: 'Pesanan Saya',
    status: 'Next',
    description: 'Lanjutkan ke daftar pesanan, status bayar, dan upload bukti transfer.',
  },
  {
    title: 'Notifikasi',
    status: 'Next',
    description: 'Sambungkan ke daftar notifikasi member dan status read/unread.',
  },
];

export default function MemberHomeScreen({ user, onLogout, busy = false }) {
  const roleLabel = user?.role || 'member';

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Login Berhasil</Text>
        <Text style={styles.title}>Halo, {user?.name || 'Anggota'}</Text>
        <Text style={styles.subtitle}>
          Fondasi tahap 2 sudah aktif. App berhasil menyimpan token secara aman, membaca sesi, dan
          mengambil data user dari endpoint `auth/me`.
        </Text>

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Role</Text>
            <Text style={styles.summaryValue}>{roleLabel}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Email</Text>
            <Text style={styles.summaryValue}>{user?.email || '-'}</Text>
          </View>
        </View>

        <Pressable style={[styles.button, busy && styles.buttonDisabled]} onPress={onLogout} disabled={busy}>
          <Text style={styles.buttonText}>{busy ? 'Keluar...' : 'Logout'}</Text>
        </Pressable>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Modul berikutnya</Text>
        {modules.map((item) => (
          <View key={item.title} style={styles.moduleCard}>
            <View style={styles.moduleHeader}>
              <Text style={styles.moduleTitle}>{item.title}</Text>
              <Text style={styles.badge}>{item.status}</Text>
            </View>
            <Text style={styles.moduleDescription}>{item.description}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 18,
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
  summaryRow: {
    marginTop: 18,
    gap: 12,
  },
  summaryCard: {
    backgroundColor: '#f7fbfe',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#dbe8f3',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: '#63809b',
    marginBottom: 6,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#12304f',
  },
  button: {
    marginTop: 18,
    backgroundColor: '#0f2742',
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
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
  moduleCard: {
    backgroundColor: '#f8fbfe',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#dde8f2',
  },
  moduleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  moduleTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: '#12304f',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: '#dcecff',
    color: '#1e63b6',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  moduleDescription: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: '#536b84',
  },
});
