import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { cancelMemberOrder, getMemberOrders, uploadMemberOrderPaymentProof } from '../api/member';
import { apiBaseUrl } from '../config/appConfig';
import { formatCurrency, formatShortDate } from '../utils/formatters';

function OrderBadge({ status }) {
  const palette = badgePalette[status] || badgePalette.default;
  return (
    <View style={[styles.badge, { backgroundColor: palette.bgColor, borderColor: palette.borderColor }]}>
      <Text style={[styles.badgeText, { color: palette.textColor }]}>{status || '-'}</Text>
    </View>
  );
}

function ChargeRow({ label, amount, muted = false }) {
  return (
    <View style={[styles.chargeRow, muted && styles.chargeRowMuted]}>
      <Text style={[styles.chargeLabel, muted && styles.chargeLabelMuted]}>{label}</Text>
      <Text style={[styles.chargeValue, muted && styles.chargeValueMuted]}>{formatCurrency(amount || 0)}</Text>
    </View>
  );
}

function buildPublicAssetUrl(path) {
  if (!path) {
    return '';
  }
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const rootUrl = apiBaseUrl.replace(/\/api$/, '');
  return `${rootUrl}${path}`;
}

export default function MemberOrdersScreen({ token }) {
  const [state, setState] = useState({
    loading: true,
    error: '',
    message: '',
    orders: [],
    actionId: null,
    uploadId: null,
  });

  async function load() {
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      const payload = await getMemberOrders(token);
      setState((current) => ({
        ...current,
        loading: false,
        error: '',
        orders: payload.data || [],
      }));
    } catch (error) {
      setState((current) => ({
        ...current,
        loading: false,
        error: error.message || 'Pesanan member gagal dimuat.',
        orders: [],
      }));
    }
  }

  useEffect(() => {
    load();
  }, [token]);

  function confirmCancel(orderId) {
    Alert.alert('Batalkan pesanan', 'Pesanan yang masih diajukan akan dibatalkan. Lanjutkan?', [
      { text: 'Tidak', style: 'cancel' },
      {
        text: 'Ya, batalkan',
        style: 'destructive',
        onPress: () => handleCancel(orderId),
      },
    ]);
  }

  async function handleCancel(orderId) {
    setState((current) => ({
      ...current,
      actionId: orderId,
      message: '',
      error: '',
    }));
    try {
      await cancelMemberOrder(token, orderId);
      setState((current) => ({
        ...current,
        actionId: null,
        message: 'Pesanan berhasil dibatalkan.',
      }));
      await load();
    } catch (error) {
      setState((current) => ({
        ...current,
        actionId: null,
        error: error.message || 'Pesanan gagal dibatalkan.',
      }));
    }
  }

  async function pickAndUploadProof(order) {
    setState((current) => ({
      ...current,
      uploadId: order.id,
      message: '',
      error: '',
    }));

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        throw new Error('Izin akses galeri diperlukan untuk upload bukti transfer.');
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.length) {
        setState((current) => ({
          ...current,
          uploadId: null,
        }));
        return;
      }

      await uploadMemberOrderPaymentProof(token, order.id, result.assets[0]);
      setState((current) => ({
        ...current,
        uploadId: null,
        message: `Bukti transfer untuk ${order.order_no} berhasil diupload.`,
      }));
      await load();
    } catch (error) {
      setState((current) => ({
        ...current,
        uploadId: null,
        error: error.message || 'Bukti transfer gagal diupload.',
      }));
    }
  }

  const unpaidOrders = state.orders.filter((row) => row.payment_status !== 'Terverifikasi' && row.status !== 'Batal');
  const activeOrders = state.orders.filter((row) => !['Selesai', 'Batal'].includes(row.status));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Pesanan Saya</Text>
        <Text style={styles.title}>Pantau produk dan pembayaran</Text>
        <Text style={styles.subtitle}>
          Data ini memakai endpoint `orders` yang sama dengan member web, jadi status, item, dan histori pesanan tetap sinkron.
        </Text>
        <View style={styles.heroActions}>
          <Pressable style={styles.secondaryAction} onPress={load}>
            <Text style={styles.secondaryActionText}>{state.loading ? 'Memuat...' : 'Refresh'}</Text>
          </Pressable>
        </View>
        {state.message ? <Text style={styles.success}>{state.message}</Text> : null}
        {state.error ? <Text style={styles.error}>{state.error}</Text> : null}
      </View>

      <View style={styles.summaryGrid}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Pesanan</Text>
          <Text style={styles.summaryValue}>{String(state.orders.length)}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Masih Aktif</Text>
          <Text style={styles.summaryValue}>{String(activeOrders.length)}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Belum Lunas</Text>
          <Text style={styles.summaryValue}>{String(unpaidOrders.length)}</Text>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Daftar Pesanan</Text>
        {state.orders.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada pesanan produk.</Text>
        ) : (
          state.orders.map((order) => (
            <View key={order.id} style={styles.orderCard}>
              <View style={styles.orderHead}>
                <View style={styles.orderHeadText}>
                  <Text style={styles.orderNo}>{order.order_no}</Text>
                  <Text style={styles.orderMeta}>{formatShortDate(order.created_at)} | {order.fulfillment_method}</Text>
                </View>
                <OrderBadge status={order.status} />
              </View>

              <View style={styles.infoGrid}>
                <Text style={styles.infoText}>Pembayaran: {order.payment_method}</Text>
                <Text style={styles.infoText}>Status bayar: {order.payment_status || '-'}</Text>
                <Text style={styles.infoText}>Kontak: {order.contact_phone || '-'}</Text>
                {order.payment_reference_no ? <Text style={styles.infoText}>Referensi bayar: {order.payment_reference_no}</Text> : null}
                {order.paid_at ? <Text style={styles.infoText}>Tanggal bayar: {formatShortDate(order.paid_at)}</Text> : null}
              </View>

              {order.payment_proof_url ? (
                <View style={styles.proofBox}>
                  <Text style={styles.groupTitle}>Bukti transfer terakhir</Text>
                  <Image source={{ uri: buildPublicAssetUrl(order.payment_proof_url) }} style={styles.proofImage} />
                  <Text style={styles.proofMeta}>Upload {formatShortDate(order.payment_proof_uploaded_at)}</Text>
                </View>
              ) : null}

              <View style={styles.group}>
                {Array.isArray(order.items) && order.items.length > 0 ? (
                  order.items.map((item) => (
                    <View key={`${order.id}-${item.product_id}-${item.product_name}`} style={styles.itemRow}>
                      <View style={styles.itemInfo}>
                        <Text style={styles.itemName}>{item.product_name}</Text>
                        <Text style={styles.itemMeta}>{item.quantity} {item.unit} x {formatCurrency(item.price)}</Text>
                      </View>
                      <Text style={styles.itemSubtotal}>{formatCurrency(item.subtotal)}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.emptySubtext}>Item pesanan belum tersedia.</Text>
                )}
              </View>

              <View style={styles.group}>
                <ChargeRow label="Subtotal" amount={order.base_amount || order.total_amount} muted />
                {Array.isArray(order.charges) && order.charges.map((charge, index) => (
                  <ChargeRow key={`${order.id}-charge-${index}`} label={charge.description || charge.charge_type || 'Biaya'} amount={charge.amount} />
                ))}
                {Number(order.unique_code || 0) > 0 ? <ChargeRow label="Kode unik" amount={order.unique_code} /> : null}
                <ChargeRow label="Total bayar" amount={order.payable_amount || order.total_amount} />
              </View>

              {Number(order.financing_requested) === 1 ? (
                <View style={styles.financingBox}>
                  <Text style={styles.financingTitle}>Pengajuan cicilan: {order.financing_status}</Text>
                  <Text style={styles.financingText}>DP {formatCurrency(order.down_payment)} | Pokok {formatCurrency(order.financing_principal)}</Text>
                  <Text style={styles.financingText}>Tenor {order.financing_tenor_months} bulan | Estimasi {formatCurrency(order.monthly_installment)} / bulan</Text>
                </View>
              ) : null}

              {order.notes ? <Text style={styles.noteText}>Catatan: {order.notes}</Text> : null}

              {Array.isArray(order.logs) && order.logs.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>Riwayat status</Text>
                  {order.logs.slice(0, 4).map((log, index) => (
                    <View key={`${order.id}-log-${index}`} style={styles.logRow}>
                      <Text style={styles.logTitle}>{log.status}</Text>
                      <Text style={styles.logMeta}>{formatShortDate(log.created_at)}</Text>
                      {log.notes ? <Text style={styles.logNotes}>{log.notes}</Text> : null}
                    </View>
                  ))}
                </View>
              ) : null}

              {order.status === 'Diajukan' ? (
                <Pressable
                  style={[styles.cancelButton, state.actionId === order.id && styles.cancelButtonDisabled]}
                  onPress={() => confirmCancel(order.id)}
                  disabled={state.actionId === order.id}
                >
                  <Text style={styles.cancelButtonText}>{state.actionId === order.id ? 'Membatalkan...' : 'Batalkan Pesanan'}</Text>
                </Pressable>
              ) : null}

              {order.payment_method === 'Transfer' && !['Terverifikasi', 'Batal', 'Selesai'].includes(order.payment_status || '') ? (
                <Pressable
                  style={[styles.uploadButton, state.uploadId === order.id && styles.uploadButtonDisabled]}
                  onPress={() => pickAndUploadProof(order)}
                  disabled={state.uploadId === order.id}
                >
                  <Text style={styles.uploadButtonText}>
                    {state.uploadId === order.id ? 'Mengupload...' : order.payment_proof_url ? 'Upload Ulang Bukti Transfer' : 'Upload Bukti Transfer'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const badgePalette = {
  Diajukan: { bgColor: '#eef6fc', borderColor: '#cfe4f6', textColor: '#1e4f8a' },
  Diproses: { bgColor: '#fff4e8', borderColor: '#f6d6a8', textColor: '#9a4b00' },
  Selesai: { bgColor: '#eaf7ee', borderColor: '#c6e7d0', textColor: '#17663a' },
  Batal: { bgColor: '#fef0f0', borderColor: '#f2c9c9', textColor: '#a53737' },
  default: { bgColor: '#f4f7fa', borderColor: '#d7e3ef', textColor: '#4f6b84' },
};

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
    gap: 14,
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
  orderCard: {
    backgroundColor: '#f8fbfe',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#dde8f2',
    gap: 14,
  },
  orderHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  orderHeadText: {
    flex: 1,
  },
  orderNo: {
    fontSize: 16,
    fontWeight: '800',
    color: '#12304f',
  },
  orderMeta: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 18,
    color: '#6a8299',
  },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  infoGrid: {
    gap: 4,
  },
  infoText: {
    fontSize: 13,
    lineHeight: 18,
    color: '#536b84',
  },
  group: {
    gap: 8,
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#12304f',
  },
  proofBox: {
    backgroundColor: '#eef6fc',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#cfe4f6',
    gap: 8,
  },
  proofImage: {
    width: '100%',
    height: 180,
    borderRadius: 14,
    backgroundColor: '#d7e3ef',
  },
  proofMeta: {
    fontSize: 12,
    lineHeight: 18,
    color: '#5f7890',
  },
  itemRow: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e1ebf4',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#12304f',
  },
  itemMeta: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 18,
    color: '#6a8299',
  },
  itemSubtotal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f2742',
  },
  emptySubtext: {
    fontSize: 12,
    color: '#7a8ea3',
  },
  chargeRow: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#e1ebf4',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  chargeRowMuted: {
    backgroundColor: '#f2f6fa',
  },
  chargeLabel: {
    flex: 1,
    fontSize: 13,
    color: '#12304f',
  },
  chargeLabelMuted: {
    color: '#536b84',
  },
  chargeValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#12304f',
  },
  chargeValueMuted: {
    color: '#536b84',
  },
  financingBox: {
    backgroundColor: '#ebf7ef',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#c9e6d0',
  },
  financingTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#17663a',
  },
  financingText: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 18,
    color: '#2a6d46',
  },
  noteText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#536b84',
  },
  logRow: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e1ebf4',
    gap: 4,
  },
  logTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#12304f',
  },
  logMeta: {
    fontSize: 12,
    color: '#6a8299',
  },
  logNotes: {
    fontSize: 12,
    lineHeight: 18,
    color: '#536b84',
  },
  cancelButton: {
    backgroundColor: '#a53737',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelButtonDisabled: {
    opacity: 0.7,
  },
  cancelButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  uploadButton: {
    backgroundColor: '#1e63b6',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  uploadButtonDisabled: {
    opacity: 0.7,
  },
  uploadButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
});
