import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/contexts/AuthContext';
import { COLORS, FONTS } from '../../src/constants/theme';
import { Feather } from '@expo/vector-icons';

export default function RegisterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();
  const { register } = useAuth();
  const [role, setRole] = useState<string>(params.role || '');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name || !email || !password || !role) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Erreur', 'Le mot de passe doit contenir au moins 6 caractères');
      return;
    }
    setLoading(true);
    try {
      await register(email.trim().toLowerCase(), password, name.trim(), role, phone.trim());
    } catch (err: any) {
      Alert.alert('Erreur', err.message || "Inscription échouée");
    } finally {
      setLoading(false);
    }
  };

  if (!role) {
    return (
      <SafeAreaView style={styles.container}>
        <TouchableOpacity testID="register-back-btn" onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.heading}>Qui êtes-vous ?</Text>
        <Text style={styles.subtitle}>Choisissez votre profil pour commencer</Text>

        <View style={styles.roleContainer}>
          <TouchableOpacity
            testID="register-role-client"
            style={styles.roleCard}
            activeOpacity={0.85}
            onPress={() => setRole('client')}
          >
            <Feather name="search" size={32} color={COLORS.primary} />
            <Text style={styles.roleTitle}>Client</Text>
            <Text style={styles.roleDesc}>Je cherche un interprète pour mes projets</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>GRATUIT</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            testID="register-role-interpreter"
            style={[styles.roleCard, styles.roleCardDark]}
            activeOpacity={0.85}
            onPress={() => setRole('interpreter')}
          >
            <Feather name="mic" size={32} color={COLORS.accentPremium} />
            <Text style={[styles.roleTitle, { color: COLORS.textInverse }]}>Interprète</Text>
            <Text style={[styles.roleDesc, { color: 'rgba(255,255,255,0.7)' }]}>Je propose mes services d'interprétation</Text>
            <View style={[styles.roleBadge, { backgroundColor: 'rgba(212,175,55,0.2)' }]}>
              <Text style={[styles.roleBadgeText, { color: COLORS.accentPremium }]}>ABONNEMENT</Text>
            </View>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity testID="register-back-form" onPress={() => setRole('')} style={styles.backBtn}>
            <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <Text style={styles.heading}>Inscription</Text>
          <Text style={styles.subtitle}>
            {role === 'client' ? 'Créez votre compte client gratuit' : 'Rejoignez notre réseau d\'interprètes'}
          </Text>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>NOM COMPLET</Text>
              <TextInput
                testID="register-name-input"
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Jean Dupont"
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>EMAIL</Text>
              <TextInput
                testID="register-email-input"
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="votre@email.fr"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>MOT DE PASSE</Text>
              <TextInput
                testID="register-password-input"
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="6 caractères minimum"
                placeholderTextColor={COLORS.textSecondary}
                secureTextEntry
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>TÉLÉPHONE (OPTIONNEL)</Text>
              <TextInput
                testID="register-phone-input"
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                placeholder="+33 6 12 34 56 78"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="phone-pad"
              />
            </View>

            <TouchableOpacity
              testID="register-submit-btn"
              style={[styles.submitBtn, loading && { opacity: 0.7 }]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.textInverse} />
              ) : (
                <Text style={styles.submitText}>Créer mon compte</Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity testID="register-login-link" style={styles.link} onPress={() => router.push('/auth/login')}>
            <Text style={styles.linkText}>Déjà inscrit ? <Text style={styles.linkBold}>Se connecter</Text></Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 24 },
  scroll: { paddingBottom: 48 },
  backBtn: { marginTop: 16, marginBottom: 32, width: 44, height: 44, justifyContent: 'center' },
  heading: { fontFamily: FONTS.heading, fontSize: 32, color: COLORS.textPrimary, letterSpacing: -1, marginBottom: 8 },
  subtitle: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textSecondary, marginBottom: 40 },
  roleContainer: { gap: 16, marginTop: 24 },
  roleCard: { backgroundColor: COLORS.surface, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 28, gap: 12 },
  roleCardDark: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  roleTitle: { fontFamily: FONTS.heading, fontSize: 24, color: COLORS.textPrimary, letterSpacing: -0.5 },
  roleDesc: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  roleBadge: { backgroundColor: '#E8F5E9', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100, alignSelf: 'flex-start' },
  roleBadgeText: { fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.success, letterSpacing: 1 },
  form: { gap: 24 },
  inputGroup: { gap: 8 },
  label: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textSecondary, letterSpacing: 1.5, textTransform: 'uppercase' },
  input: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textPrimary, borderBottomWidth: 1, borderBottomColor: COLORS.primary, paddingVertical: 12 },
  submitBtn: { backgroundColor: COLORS.primary, borderRadius: 4, paddingVertical: 16, alignItems: 'center', marginTop: 12 },
  submitText: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textInverse },
  link: { alignItems: 'center', paddingVertical: 24 },
  linkText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary },
  linkBold: { fontFamily: FONTS.bodySemiBold, color: COLORS.primary },
});
