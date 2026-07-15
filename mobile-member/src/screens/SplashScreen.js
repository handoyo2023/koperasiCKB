import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export default function SplashScreen({ title, subtitle }) {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <ActivityIndicator size="large" color="#1e63b6" />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#d7e3ef',
    alignItems: 'center',
  },
  title: {
    marginTop: 18,
    fontSize: 20,
    fontWeight: '800',
    color: '#0f2742',
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: '#566f86',
    textAlign: 'center',
  },
});
