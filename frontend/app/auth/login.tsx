import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/contexts/AuthContext';
import { COLORS, FONTS } from '../../src/constants/theme';
import { Feather } from '@expo/vector-icons';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (err: any) {
      Alert.alert('Erreur', err.message || 'Connexion échouée');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity testID="login-back-btn" onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <Text style={styles.heading}>Connexion</Text>
          <Text style={styles.subtitle}>Accédez à votre espace</Text>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>EMAIL</Text>
              <TextInput
                testID="login-email-input"
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="votre@email.fr"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>MOT DE PASSE</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  testID="login-password-input"
                  style={[styles.input, { flex: 1 }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor={COLORS.textSecondary}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                  <Feather name={showPassword ? 'eye-off' : 'eye'} size={20} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              testID="login-submit-btn"
              style={[styles.submitBtn, loading && { opacity: 0.7 }]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.textInverse} />
              ) : (
                <Text style={styles.submitText}>Se connecter</Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity testID="login-register-link" style={styles.link} onPress={() => router.push('/auth/register')}>
            <Text style={styles.linkText}>Pas encore de compte ? <Text style={styles.linkBold}>S'inscrire</Text></Text>
          </TouchableOpacity>

          <View style={styles.demoBox}>
            <Text style={styles.demoTitle}>Comptes démo</Text>
            <TouchableOpacity testID="login-demo-client" onPress={() => { setEmail('client@demo.fr'); setPassword('demo123'); }}>
              <Text style={styles.demoText}>Client : client@demo.fr</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="login-demo-interpreter" onPress={() => { setEmail('jean@demo.fr'); setPassword('demo123'); }}>
              <Text style={styles.demoText}>Interprète : jean@demo.fr</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="login-demo-lsf" onPress={() => { setEmail('clara@demo.fr'); setPassword('demo123'); }}>
              <Text style={styles.demoText}>LSF : clara@demo.fr</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="login-demo-guide" onPress={() => { setEmail('pierre@demo.fr'); setPassword('demo123'); }}>
              <Text style={styles.demoText}>Guide : pierre@demo.fr</Text>
            </TouchableOpacity>
            <Text style={styles.demoPassword}>Mot de passe : demo123</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { paddingHorizontal: 24, paddingBottom: 48 },
  backBtn: { marginTop: 16, marginBottom: 32, width: 44, height: 44, justifyContent: 'center' },
  heading: { fontFamily: FONTS.heading, fontSize: 32, color: COLORS.textPrimary, letterSpacing: -1, marginBottom: 8 },
  subtitle: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textSecondary, marginBottom: 48 },
  form: { gap: 28 },
  inputGroup: { gap: 8 },
  label: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textSecondary, letterSpacing: 1.5, textTransform: 'uppercase' },
  input: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textPrimary, borderBottomWidth: 1, borderBottomColor: COLORS.primary, paddingVertical: 12 },
  passwordRow: { flexDirection: 'row', alignItems: 'center' },
  eyeBtn: { padding: 12, marginLeft: -44 },
  submitBtn: { backgroundColor: COLORS.primary, borderRadius: 4, paddingVertical: 16, alignItems: 'center', marginTop: 12 },
  submitText: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textInverse },
  link: { alignItems: 'center', paddingVertical: 24 },
  linkText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary },
  linkBold: { fontFamily: FONTS.bodySemiBold, color: COLORS.primary },
  demoBox: { backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 20, gap: 8 },
  demoTitle: { fontFamily: FONTS.bodySemiBold, fontSize: 14, color: COLORS.textPrimary, marginBottom: 4 },
  demoText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.info },
  demoPassword: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
});
