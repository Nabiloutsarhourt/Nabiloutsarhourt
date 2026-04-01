import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator, RefreshControl, Alert } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS, SERVICE_TYPES } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import { apiFetch } from '../../src/utils/api';
import { Feather } from '@expo/vector-icons';

export default function InterpreterHome() {
  const router = useRouter();
  const { user } = useAuth();
  const [missions, setMissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profile, setProfile] = useState<any>(null);

  const load = async () => {
    if (!user?.id) return;
    try {
      const [missionsData, profileData] = await Promise.all([
        apiFetch('/api/missions?status=open'),
        apiFetch(`/api/interpreters/${user.id}`).catch(() => null),
      ]);
      setMissions(missionsData);
      setProfile(profileData);
    } catch (err) { console.log(err); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useFocusEffect(useCallback(() => { load(); }, [user?.id]));

  const needsSub = !profile || profile.subscription_plan === 'none';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Bonjour {user?.name?.split(' ')[0]}</Text>
          <Text style={styles.subGreeting}>
            {needsSub ? 'Abonnez-vous pour répondre' : `Plan ${profile?.subscription_plan}`}
          </Text>
        </View>
        {needsSub && (
          <TouchableOpacity testID="interp-subscribe-btn" style={styles.subBtn} onPress={() => router.push('/subscription')}>
            <Text style={styles.subBtnText}>S'abonner</Text>
          </TouchableOpacity>
        )}
      </View>

      {needsSub && (
        <TouchableOpacity testID="interp-sub-banner" style={styles.banner} onPress={() => router.push('/subscription')} activeOpacity={0.85}>
          <Feather name="alert-circle" size={20} color={COLORS.accentPremium} />
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>Abonnement requis</Text>
            <Text style={styles.bannerDesc}>Souscrivez un plan pour accéder aux missions et contacter les clients</Text>
          </View>
          <Feather name="chevron-right" size={18} color={COLORS.accentPremium} />
        </TouchableOpacity>
      )}

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>
      ) : (
        <FlatList
          data={missions}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />}
          renderItem={({ item }) => (
            <TouchableOpacity testID={`interp-mission-${item.id}`} style={styles.card} onPress={() => router.push(`/mission/${item.id}`)} activeOpacity={0.85}>
              <View style={styles.cardHeader}>
                <Text style={styles.langPair}>{item.source_language} → {item.target_language}</Text>
                <View style={styles.domainBadge}>
                  <Text style={styles.domainText}>{item.domain}</Text>
                </View>
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              {item.service_type ? (
                <View style={styles.serviceTag}>
                  <Feather name={SERVICE_TYPES.find(s => s.id === item.service_type)?.icon as any || 'globe'} size={12} color={COLORS.primary} />
                  <Text style={styles.serviceTagText}>{SERVICE_TYPES.find(s => s.id === item.service_type)?.label || item.service_type}</Text>
                </View>
              ) : null}
              <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
              <View style={styles.cardMeta}>
                <View style={styles.metaItem}>
                  <Feather name="map-pin" size={13} color={COLORS.textSecondary} />
                  <Text style={styles.metaText}>{item.location}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Feather name="calendar" size={13} color={COLORS.textSecondary} />
                  <Text style={styles.metaText}>{item.date}</Text>
                </View>
              </View>
              <View style={styles.cardFooter}>
                <Text style={styles.clientName}>Par {item.client_name}</Text>
                <Text style={styles.responseCount}>{item.responses_count} réponse{item.responses_count !== 1 ? 's' : ''}</Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="briefcase" size={48} color={COLORS.border} />
              <Text style={styles.emptyText}>Aucune mission disponible</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 },
  greeting: { fontFamily: FONTS.heading, fontSize: 28, color: COLORS.textPrimary, letterSpacing: -0.5 },
  subGreeting: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
  subBtn: { backgroundColor: COLORS.accentPremium, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 4 },
  subBtnText: { fontFamily: FONTS.bodySemiBold, fontSize: 13, color: COLORS.surfaceDark },
  banner: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(212,175,55,0.1)', marginHorizontal: 24, borderRadius: 8, padding: 16, gap: 12, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(212,175,55,0.3)' },
  bannerTitle: { fontFamily: FONTS.bodySemiBold, fontSize: 14, color: COLORS.textPrimary },
  bannerDesc: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  list: { paddingHorizontal: 24, paddingBottom: 24 },
  card: { backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 24, marginBottom: 16 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  langPair: { fontFamily: FONTS.heading, fontSize: 20, color: COLORS.primary, letterSpacing: -0.5 },
  domainBadge: { backgroundColor: '#F0F1F3', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100 },
  domainText: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.primary },
  cardTitle: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textPrimary, marginBottom: 8 },
  serviceTag: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(26,43,76,0.08)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 100, alignSelf: 'flex-start', marginBottom: 8 },
  serviceTagText: { fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.primary },
  cardDesc: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary, lineHeight: 20, marginBottom: 16 },
  cardMeta: { flexDirection: 'row', gap: 20, marginBottom: 16 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 12 },
  clientName: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  responseCount: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 16 },
  emptyText: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textSecondary },
});
