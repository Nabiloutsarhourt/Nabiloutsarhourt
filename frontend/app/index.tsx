import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../src/contexts/AuthContext';
import { COLORS, FONTS } from '../src/constants/theme';
import { Feather } from '@expo/vector-icons';

export default function WelcomeScreen() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) {
      if (user.role === 'client') {
        router.replace('/(client)');
      } else {
        router.replace('/(interpreter)');
      }
    }
  }, [user, loading]);

  if (loading) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topSection}>
        <View style={styles.logoRow}>
          <Feather name="globe" size={28} color={COLORS.primary} />
          <Text style={styles.logoText}>Interprète</Text>
        </View>
        <Text style={styles.headline}>
          Trouvez votre{'\n'}interprète idéal
        </Text>
        <Text style={styles.subtitle}>
          La plateforme qui connecte clients et interprètes professionnels
        </Text>
      </View>

      <View style={styles.bottomSection}>
        <TouchableOpacity
          testID="welcome-client-btn"
          style={styles.clientButton}
          activeOpacity={0.85}
          onPress={() => router.push({ pathname: '/auth/register', params: { role: 'client' } })}
        >
          <View style={styles.buttonContent}>
            <Feather name="search" size={24} color={COLORS.primary} />
            <View style={styles.buttonText}>
              <Text style={styles.buttonTitle}>Je cherche un interprète</Text>
              <Text style={styles.buttonDesc}>Accès gratuit • Publiez vos missions</Text>
            </View>
            <Feather name="arrow-right" size={20} color={COLORS.textSecondary} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          testID="welcome-interpreter-btn"
          style={styles.interpreterButton}
          activeOpacity={0.85}
          onPress={() => router.push({ pathname: '/auth/register', params: { role: 'interpreter' } })}
        >
          <View style={styles.buttonContent}>
            <Feather name="mic" size={24} color={COLORS.textInverse} />
            <View style={styles.buttonText}>
              <Text style={[styles.buttonTitle, { color: COLORS.textInverse }]}>Je suis interprète</Text>
              <Text style={[styles.buttonDesc, { color: 'rgba(255,255,255,0.7)' }]}>Recevez des missions qualifiées</Text>
            </View>
            <Feather name="arrow-right" size={20} color="rgba(255,255,255,0.7)" />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          testID="welcome-login-btn"
          style={styles.loginLink}
          onPress={() => router.push('/auth/login')}
        >
          <Text style={styles.loginText}>Déjà inscrit ? <Text style={styles.loginBold}>Se connecter</Text></Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  topSection: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: 40,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 32,
  },
  logoText: {
    fontFamily: FONTS.heading,
    fontSize: 22,
    color: COLORS.primary,
    letterSpacing: -0.5,
  },
  headline: {
    fontFamily: FONTS.headingBlack,
    fontSize: 38,
    color: COLORS.textPrimary,
    letterSpacing: -1,
    lineHeight: 44,
    marginBottom: 16,
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 16,
    color: COLORS.textSecondary,
    lineHeight: 24,
  },
  bottomSection: {
    paddingBottom: 32,
    gap: 12,
  },
  clientButton: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  interpreterButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 20,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  buttonText: {
    flex: 1,
  },
  buttonTitle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  buttonDesc: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  loginLink: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  loginText: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  loginBold: {
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.primary,
  },
});
