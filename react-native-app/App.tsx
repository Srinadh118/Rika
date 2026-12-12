import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { AuthProvider, useAuth } from './src/auth/AuthContext';
import { AuthScreen } from './src/screens/AuthScreen';
import { HomeScreen } from './src/screens/HomeScreen';

function AppContent() {
  const { user, loading } = useAuth();
  if (loading) return <View style={styles.loading}><ActivityIndicator color="#1db954" size="large" /></View>;
  return <>{user ? <HomeScreen /> : <AuthScreen />}<StatusBar style="dark" /></>;
}

export default function App() {
  return <AuthProvider><AppContent /></AuthProvider>;
}

const styles = StyleSheet.create({ loading: { flex: 1, backgroundColor: '#f5f6f4', alignItems: 'center', justifyContent: 'center' } });
