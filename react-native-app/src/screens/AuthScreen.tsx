import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAuth } from '../auth/AuthContext';

export function AuthScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true); setError('');
    try { await (mode === 'login' ? login(email.trim(), password) : register(email.trim(), password)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not authenticate'); }
    finally { setBusy(false); }
  }
  return <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><View style={styles.card}>
    <View style={styles.mark}><Text style={styles.markText}>d</Text></View><Text style={styles.eyebrow}>A LITTLE BETTER, EVERY DAY</Text><Text style={styles.title}>{mode === 'login' ? 'Welcome back.' : 'Start your journey.'}</Text><Text style={styles.muted}>Build consistency one day at a time.</Text>
    <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#8b918d" autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
    <TextInput style={styles.input} placeholder="Password (10+ characters)" placeholderTextColor="#8b918d" secureTextEntry autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChangeText={setPassword} />
    {!!error && <Text style={styles.error}>{error}</Text>}
    <Pressable style={[styles.primary, busy && styles.disabled]} onPress={submit} disabled={busy}>{busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>{mode === 'login' ? 'Log in' : 'Create account'}</Text>}</Pressable>
    <View style={styles.switchRow}><Text style={styles.mutedSmall}>{mode === 'login' ? 'New here?' : 'Already have an account?'}</Text><Pressable onPress={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}><Text style={styles.link}>{mode === 'login' ? 'Create an account' : 'Log in'}</Text></Pressable></View>
  </View></KeyboardAvoidingView>;
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#f5f6f4', justifyContent: 'center', padding: 22 }, card: { backgroundColor: '#fff', borderRadius: 22, borderWidth: 1, borderColor: '#e8ebe8', padding: 26 }, mark: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#1db954', alignItems: 'center', justifyContent: 'center', marginBottom: 25 }, markText: { color: '#fff', fontSize: 25, fontWeight: '800' }, eyebrow: { color: '#62816d', fontSize: 11, fontWeight: '700', letterSpacing: 1.3, marginBottom: 12 }, title: { color: '#202522', fontSize: 31, fontWeight: '800', letterSpacing: -1 }, muted: { color: '#777e79', fontSize: 14, marginTop: 8, marginBottom: 22 }, input: { borderWidth: 1, borderColor: '#dfe4df', borderRadius: 10, paddingHorizontal: 13, paddingVertical: 13, marginBottom: 14, color: '#202522' }, primary: { borderRadius: 10, backgroundColor: '#1db954', alignItems: 'center', justifyContent: 'center', padding: 14, marginTop: 2 }, disabled: { opacity: 0.65 }, primaryText: { color: '#fff', fontWeight: '700' }, error: { color: '#b42318', marginBottom: 12, fontSize: 13 }, switchRow: { marginTop: 22, flexDirection: 'row', justifyContent: 'center', gap: 5 }, mutedSmall: { color: '#777e79', fontSize: 13 }, link: { color: '#14853c', fontSize: 13, fontWeight: '700' } });
