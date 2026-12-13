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
    const normalizedEmail = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) { setError('Enter a valid email address.'); return; }
    if (mode === 'register' && password.length < 10) { setError('Use at least 10 characters for your password.'); return; }
    if (!password) { setError('Enter your password.'); return; }
    setBusy(true); setError('');
    try { await (mode === 'login' ? login(email.trim(), password) : register(email.trim(), password)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not authenticate'); }
    finally { setBusy(false); }
  }
  return <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><View style={styles.card}>
    <View style={styles.mark}><Text style={styles.markText}>r</Text></View><Text style={styles.eyebrow}>A QUIETER KIND OF TRACKING</Text><Text style={styles.title}>{mode === 'login' ? 'Welcome back.' : 'Make room for a routine.'}</Text><Text style={styles.muted}>One day at a time, with no score to keep.</Text>
    <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#8b918d" autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
    <TextInput style={styles.input} placeholder="Password (10+ characters)" placeholderTextColor="#8b918d" secureTextEntry autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChangeText={setPassword} />
    {!!error && <Text style={styles.error}>{error}</Text>}
    <Pressable style={[styles.primary, busy && styles.disabled]} onPress={submit} disabled={busy}>{busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>{mode === 'login' ? 'Log in' : 'Create account'}</Text>}</Pressable>
    <View style={styles.switchRow}><Text style={styles.mutedSmall}>{mode === 'login' ? 'New here?' : 'Already have an account?'}</Text><Pressable onPress={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}><Text style={styles.link}>{mode === 'login' ? 'Create an account' : 'Log in'}</Text></Pressable></View>
  </View></KeyboardAvoidingView>;
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#FBF7F1', justifyContent: 'center', padding: 22 }, card: { backgroundColor: '#FFFDF9', borderRadius: 10, borderWidth: 2, borderColor: '#211D28', padding: 26, shadowColor: '#211D28', shadowOffset: { width: 5, height: 5 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4 }, mark: { width: 42, height: 42, borderRadius: 0, backgroundColor: '#EBBCBA', borderWidth: 2, borderColor: '#211D28', alignItems: 'center', justifyContent: 'center', marginBottom: 25 }, markText: { color: '#211D28', fontSize: 25, fontWeight: '900' }, eyebrow: { color: '#665285', fontSize: 11, fontWeight: '900', letterSpacing: 1.3, marginBottom: 12 }, title: { color: '#211D28', fontSize: 31, fontWeight: '900', letterSpacing: -1 }, muted: { color: '#766F79', fontSize: 14, marginTop: 8, marginBottom: 22 }, input: { borderWidth: 1.5, borderColor: '#211D28', borderRadius: 0, paddingHorizontal: 13, paddingVertical: 13, marginBottom: 14, color: '#211D28', backgroundColor: '#fff' }, primary: { borderRadius: 0, borderWidth: 2, borderColor: '#211D28', backgroundColor: '#C4A7E7', alignItems: 'center', justifyContent: 'center', padding: 14, marginTop: 2 }, disabled: { opacity: 0.65 }, primaryText: { color: '#302B3C', fontWeight: '900' }, error: { color: '#A1263D', marginBottom: 12, fontSize: 13 }, switchRow: { marginTop: 22, flexDirection: 'row', justifyContent: 'center', gap: 5 }, mutedSmall: { color: '#766F79', fontSize: 13 }, link: { color: '#665285', fontSize: 13, fontWeight: '900' } });
