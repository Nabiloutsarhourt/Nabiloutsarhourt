import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import { apiFetch } from '../../src/utils/api';
import { Feather } from '@expo/vector-icons';

export default function InterpreterProfile() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user?.id) return;
    try {
      const [p, s] = await Promise.all([
        apiFetch(`/api/interpreters/${user.id}`).catch(() => null),
        apiFetch('/api/stats/interpreter').catch(() => null),
      ]);
      setProfile(p);
      setStats(s);
    } catch (err) { console.log(err); }
    finally { setLoading(false); }
  };

  useFocusEffect(useCallback(() => { load(); }, [user?.id]));

  const handleLogout = () => {
    Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Déconnexion', style: 'destructive', onPress: () => logout() },
    ]);
  };

  if (loading) return (
    <SafeAreaView style={styles.container}>
      <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>
    </SafeAreaView>
  );

  const planColors: Record<string, string> = { basic: '#59606D', pro: COLORS.primary, premium: COLORS.accentPremium };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Mon profil</Text>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.name?.charAt(0)}</Text>
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          {profile?.subscription_plan && profile.subscription_plan !== 'none' && (
            <View style={[styles.planBadge, { backgroundColor: planColors[profile.subscription_plan] || COLORS.primary }]}>
              <Text style={styles.planText}>{profile.subscription_plan.toUpperCase()}</Text>
            </View>
          )}
        </View>

        {stats && (
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{stats.responses_count}</Text>
              <Text style={styles.statLabel}>Réponses</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{stats.reviews_count}</Text>
              <Text style={styles.statLabel}>Avis</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{stats.rating_avg?.toFixed(1) || '0'}</Text>
              <Text style={styles.statLabel}>Note</Text>
            </View>
          </View>
        )}

        {profile && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>COMPÉTENCES</Text>
            {profile.languages?.length > 0 && (
              <View style={styles.tagsRow}>
                {profile.languages.map((l: string, i: number) => (
                  <View key={i} style={styles.tag}><Text style={styles.tagText}>{l}</Text></View>
                ))}
              </View>
            )}
            {profile.specialties?.length > 0 && (
              <View style={[styles.tagsRow, { marginTop: 8 }]}>
                {profile.specialties.map((s: string, i: number) => (
                  <View key={i} style={[styles.tag, { backgroundColor: 'rgba(26,43,76,0.1)' }]}><Text style={[styles.tagText, { color: COLORS.primary }]}>{s}</Text></View>
                ))}
              </View>
            )}
            {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ACTIONS</Text>
          <TouchableOpacity testID="interp-profile-subscription-btn" style={styles.actionRow} onPress={() => router.push('/subscription')}>
            <Feather name="credit-card" size={18} color={COLORS.textPrimary} />
            <Text style={styles.actionText}>Gérer mon abonnement</Text>
            <Feather name="chevron-right" size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity testID="interp-profile-responses-btn" style={styles.actionRow} onPress={() => router.push('/(interpreter)/my-responses')}>
            <Feather name="check-circle" size={18} color={COLORS.textPrimary} />
            <Text style={styles.actionText}>Mes réponses</Text>
            <Feather name="chevron-right" size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity testID="interp-logout-btn" style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.85}>
          <Feather name="log-out" size={18} color={COLORS.accentAlert} />
          <Text style={styles.logoutText}>Se déconnecter</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { paddingHorizontal: 24, paddingBottom: 48 },
  heading: { fontFamily: FONTS.heading, fontSize: 28, color: COLORS.textPrimary, letterSpacing: -0.5, paddingVertical: 16 },
  profileCard: { alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 32, marginBottom: 16 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  avatarText: { fontFamily: FONTS.heading, fontSize: 32, color: COLORS.textInverse },
  name: { fontFamily: FONTS.bodySemiBold, fontSize: 20, color: COLORS.textPrimary, marginBottom: 4 },
  email: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary, marginBottom: 12 },
  planBadge: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 100 },
  planText: { fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.textInverse, letterSpacing: 1 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statBox: { flex: 1, backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 16, alignItems: 'center' },
  statNumber: { fontFamily: FONTS.heading, fontSize: 24, color: COLORS.primary },
  statLabel: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  section: { marginBottom: 24 },
  sectionTitle: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textSecondary, letterSpacing: 1.5, marginBottom: 16 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { backgroundColor: '#F0F1F3', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100 },
  tagText: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary },
  bio: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary, lineHeight: 22, marginTop: 16 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  actionText: { fontFamily: FONTS.bodyMedium, fontSize: 15, color: COLORS.textPrimary, flex: 1 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16, marginTop: 16 },
  logoutText: { fontFamily: FONTS.bodySemiBold, fontSize: 15, color: COLORS.accentAlert },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
