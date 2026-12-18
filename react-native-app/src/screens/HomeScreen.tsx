import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { useAuth } from '../auth/AuthContext';

export function HomeScreen() {
  const { logout } = useAuth();
  const isDark = useColorScheme() === 'dark';
  const theme = isDark ? darkStyles : lightStyles;

  return (
    <View style={[styles.screen, theme.screen]}>
      <View style={[styles.header, theme.header]}>
        <Text style={[styles.wordmark, theme.foreground]}>R.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void logout()}
          style={({ pressed }) => [styles.logout, theme.logout, pressed && theme.pressed]}
        >
          <Text style={[styles.logoutText, theme.foreground]}>LOG OUT</Text>
        </Pressable>
      </View>
      <View style={styles.content}>
        <Text style={[styles.caption, theme.muted]}>RIKA / DAILY RECORD</Text>
        <Text style={[styles.title, theme.foreground]}>HOME.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    borderBottomWidth: 4,
  },
  wordmark: { fontSize: 28, fontWeight: '900', letterSpacing: -1 },
  logout: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 3,
  },
  logoutText: { fontFamily: 'monospace', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  content: { paddingHorizontal: 24, paddingTop: 44 },
  caption: {
    marginBottom: 18,
    paddingLeft: 12,
    borderLeftWidth: 3,
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: { fontSize: 72, fontWeight: '900', letterSpacing: -3, lineHeight: 78 },
});

const lightStyles = StyleSheet.create({
  screen: { backgroundColor: '#FFFFFF' },
  header: { borderBottomColor: '#000000' },
  foreground: { color: '#000000' },
  muted: { color: '#737373', borderLeftColor: '#000000' },
  logout: { borderColor: '#000000', backgroundColor: '#FFFFFF' },
  pressed: { backgroundColor: '#F4F4F5' },
});

const darkStyles = StyleSheet.create({
  screen: { backgroundColor: '#01010D' },
  header: { borderBottomColor: '#FFFFFF' },
  foreground: { color: '#FFFFFF' },
  muted: { color: '#A1A1AA', borderLeftColor: '#FFFFFF' },
  logout: { borderColor: '#FFFFFF', backgroundColor: '#01010D' },
  pressed: { backgroundColor: '#22222A' },
});
