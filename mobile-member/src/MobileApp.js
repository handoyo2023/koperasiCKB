import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import { loginWithEmail, logoutSession, readCurrentUser } from './api/auth';
import { getStoredAuthToken, removeStoredAuthToken, saveStoredAuthToken } from './storage/authStorage';
import LoginScreen from './screens/LoginScreen';
import MemberShellScreen from './screens/MemberShellScreen';
import SplashScreen from './screens/SplashScreen';

export default function MobileApp() {
  const [authState, setAuthState] = useState({
    status: 'booting',
    token: '',
    user: null,
    error: '',
  });

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const token = await getStoredAuthToken();
        if (!token) {
          if (active) {
            setAuthState({ status: 'signed_out', token: '', user: null, error: '' });
          }
          return;
        }

        const user = await readCurrentUser(token);
        if (!active) return;
        setAuthState({ status: 'signed_in', token, user, error: '' });
      } catch (error) {
        await removeStoredAuthToken();
        if (active) {
          setAuthState({
            status: 'signed_out',
            token: '',
            user: null,
            error: error.message || 'Sesi sebelumnya tidak dapat dipulihkan.',
          });
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(credentials) {
    setAuthState((current) => ({ ...current, status: 'signing_in', error: '' }));
    try {
      const payload = await loginWithEmail(credentials);
      await saveStoredAuthToken(payload.token);
      setAuthState({
        status: 'signed_in',
        token: payload.token,
        user: payload.user,
        error: '',
      });
    } catch (error) {
      setAuthState({
        status: 'signed_out',
        token: '',
        user: null,
        error: error.message || 'Login gagal.',
      });
    }
  }

  async function handleLogout() {
    const token = authState.token;
    setAuthState((current) => ({ ...current, status: 'signing_out' }));
    try {
      if (token) {
        await logoutSession(token);
      }
    } catch (_error) {
      // Logout mobile tetap membersihkan sesi lokal walau request backend gagal.
    } finally {
      await removeStoredAuthToken();
      setAuthState({ status: 'signed_out', token: '', user: null, error: '' });
    }
  }

  const content = useMemo(() => {
    if (authState.status === 'booting') {
      return <SplashScreen title="Menyiapkan aplikasi member..." subtitle="Memulihkan sesi dan mengecek token login." />;
    }

    if (authState.status === 'signing_in') {
      return <SplashScreen title="Memproses login..." subtitle="Sedang menghubungkan aplikasi ke API CKB2026." />;
    }

    if (authState.status === 'signed_in') {
      return <MemberShellScreen token={authState.token} user={authState.user} onLogout={handleLogout} busy={authState.status === 'signing_out'} />;
    }

    return <LoginScreen onSubmit={handleLogin} errorMessage={authState.error} />;
  }, [authState, handleLogout]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.container}>{content}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f3f7fb',
  },
  container: {
    flex: 1,
  },
});
