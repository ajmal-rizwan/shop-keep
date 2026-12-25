import React, { useState } from 'react';
import { Pressable, StatusBar, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LoginScreen } from './src/screens/LoginScreen';
import { User } from './src/services/auth';
import { colors } from './src/theme';

function App() {
  const [user, setUser] = useState<User | null>(null);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      {user ? (
        // Placeholder until the shifts screens exist.
        <SafeAreaView style={styles.home}>
          <Text style={styles.homeTitle}>Hi, {user.name}</Text>
          <Text style={styles.homeText}>You're signed in as {user.role}.</Text>
          <Pressable onPress={() => setUser(null)} style={styles.logout}>
            <Text style={styles.logoutText}>Sign out</Text>
          </Pressable>
        </SafeAreaView>
      ) : (
        <LoginScreen onLoginSuccess={setUser} />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  home: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  homeTitle: { fontSize: 24, fontWeight: '700', color: colors.text },
  homeText: { fontSize: 16, color: colors.textMuted, marginTop: 8 },
  logout: { marginTop: 24 },
  logoutText: { color: colors.primary, fontWeight: '600', fontSize: 16 },
});

export default App;
