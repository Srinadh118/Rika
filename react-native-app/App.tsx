import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './src/auth/AuthContext';
import { AuthScreen } from './src/screens/AuthScreen';
import { HomeScreen } from './src/screens/HomeScreen';

function AppContent() {
  const { user, loading } = useAuth();
  const [showSplash, setShowSplash] = useState(true);
  const [showLoginTransition, setShowLoginTransition] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;
  const letterOpacity = useRef(new Animated.Value(1)).current;
  const loginOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.sequence([
        Animated.delay(2_000),
        Animated.timing(scale, {
          toValue: 50,
          duration: 1_250,
          easing: (value) => 1 - Math.pow(1 - value, 3),
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.delay(2_160),
        Animated.timing(letterOpacity, {
          toValue: 0,
          duration: 380,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    const timer = setTimeout(() => setShowSplash(false), 3_250);
    return () => clearTimeout(timer);
  }, [letterOpacity, scale]);

  useEffect(() => {
    if (!showLoginTransition) return;
    loginOpacity.setValue(1);
    const animation = Animated.timing(loginOpacity, {
      toValue: 0,
      duration: 1_100,
      useNativeDriver: true,
    });
    animation.start();
    const timer = setTimeout(() => setShowLoginTransition(false), 1_100);
    return () => {
      animation.stop();
      clearTimeout(timer);
    };
  }, [loginOpacity, showLoginTransition]);

  if (showSplash || loading) {
    return (
      <View style={styles.splash}>
        <Animated.View style={[styles.logo, { transform: [{ scale }] }]}>
          <Animated.Text style={[styles.letter, { opacity: letterOpacity }]}>R<Text style={styles.period}>.</Text></Animated.Text>
        </Animated.View>
        <StatusBar hidden />
      </View>
    );
  }

  if (!user) {
    return (
      <>
        <AuthScreen onSuccess={() => setShowLoginTransition(true)} />
        <StatusBar style="light" />
      </>
    );
  }

  return (
    <View style={styles.app}>
      <HomeScreen />
      {showLoginTransition && (
        <Animated.View style={[styles.loginOverlay, { opacity: loginOpacity }]}>
          <AuthScreen onSuccess={() => undefined} />
        </Animated.View>
      )}
      <StatusBar style={showLoginTransition ? 'light' : 'auto'} />
    </View>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1 },
  loginOverlay: { ...StyleSheet.absoluteFill },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  logo: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#000000',
    backgroundColor: '#01010D',
  },
  letter: {
    color: '#FFFFFF',
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: -2,
    lineHeight: 62,
  },
  period: { color: '#0000FF' },
});
