import { useState, type FormEvent } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';

type AuthMode = 'login' | 'register';

export function AuthScreen({ onSuccess }: { onSuccess?: () => void }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password || (mode === 'register' && password.length < 10)) {
      setError(mode === 'register' ? 'Password must be at least 10 characters.' : 'Enter your password.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await (mode === 'login' ? login(email.trim(), password) : register(email.trim(), password));
      onSuccess?.();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign in. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.panel}>
        <Text style={styles.kicker}>RIKA / DAILY RECORD</Text>
        <Text style={styles.title}>{mode === 'login' ? 'WELCOME BACK.' : 'START HERE.'}</Text>
        <Text style={styles.description}>A place to keep the days as they happen.</Text>

        <Text style={styles.label}>EMAIL</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor="#737373"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          returnKeyType="next"
        />

        <Text style={styles.label}>PASSWORD</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder={mode === 'register' ? '10 characters minimum' : 'Enter your password'}
          placeholderTextColor="#737373"
          secureTextEntry
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
        />

        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}

        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => void submit()}
          style={({ pressed }) => [styles.submit, pressed && styles.pressed, busy && styles.disabled]}
        >
          {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitText}>{mode === 'login' ? 'LOG IN' : 'CREATE ACCOUNT'}</Text>}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError('');
          }}
          style={styles.switchMode}
        >
          <Text style={styles.switchText}>{mode === 'login' ? 'NEED AN ACCOUNT? CREATE ONE' : 'ALREADY HAVE AN ACCOUNT? LOG IN'}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#01010D',
    paddingHorizontal: 24,
  },
  panel: {
    width: '100%',
    maxWidth: 440,
    paddingVertical: 28,
  },
  kicker: {
    marginBottom: 36,
    color: '#A1A1AA',
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -2,
    lineHeight: 52,
  },
  description: {
    marginTop: 16,
    marginBottom: 28,
    color: '#E5E5E5',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 24,
  },
  label: {
    marginTop: 14,
    marginBottom: 8,
    color: '#D4D4D8',
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  input: {
    height: 56,
    paddingHorizontal: 14,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderRadius: 0,
    color: '#000000',
    backgroundColor: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  submit: {
    minHeight: 56,
    justifyContent: 'center',
    alignItems: 'flex-start',
    marginTop: 24,
    paddingHorizontal: 16,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderRadius: 0,
    backgroundColor: '#01010D',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  pressed: { backgroundColor: '#22222A' },
  disabled: { opacity: 0.6 },
  switchMode: { alignSelf: 'flex-start', marginTop: 22, paddingVertical: 10 },
  switchText: {
    color: '#FFFFFF',
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  error: {
    marginTop: 12,
    color: '#FF5A5A',
    fontSize: 14,
    fontWeight: '700',
  },
});
