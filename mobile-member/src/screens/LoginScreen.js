import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { apiBaseUrl } from '../config/appConfig';

export default function LoginScreen({ onSubmit, errorMessage = '' }) {
  const [email, setEmail] = useState('anggota@ckb.local');
  const [password, setPassword] = useState('anggota123');

  function submit() {
    onSubmit({
      email: email.trim(),
      password,
    });
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>CKB2026 Member</Text>
        <Text style={styles.title}>Masuk ke aplikasi anggota</Text>
        <Text style={styles.subtitle}>
          Fondasi mobile sudah memakai secure token storage dan langsung terhubung ke API auth aktif.
        </Text>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            placeholder="anggota@ckb.local"
            placeholderTextColor="#8ca0b4"
            style={styles.input}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholder="Masukkan password"
            placeholderTextColor="#8ca0b4"
            style={styles.input}
          />
        </View>

        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

        <Pressable style={styles.button} onPress={submit}>
          <Text style={styles.buttonText}>Masuk</Text>
        </Pressable>

        <View style={styles.noteBox}>
          <Text style={styles.noteTitle}>Endpoint default emulator Android</Text>
          <Text style={styles.noteText}>{apiBaseUrl}</Text>
          <Text style={styles.noteText}>
            Ubah `EXPO_PUBLIC_API_BASE_URL` jika app dijalankan ke server lain.
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#d7e3ef',
    shadowColor: '#1e3a5f',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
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
  fieldGroup: {
    marginTop: 18,
  },
  label: {
    marginBottom: 8,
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
  error: {
    marginTop: 14,
    color: '#b42318',
    fontSize: 13,
    lineHeight: 19,
  },
  button: {
    marginTop: 20,
    backgroundColor: '#1e63b6',
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  noteBox: {
    marginTop: 18,
    backgroundColor: '#eef6fc',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#d2e5f5',
  },
  noteTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1e4f8a',
    marginBottom: 6,
  },
  noteText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#40637f',
  },
});
