import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS, SERVICE_TYPES } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import { apiFetch } from '../../src/utils/api';
import { Feather, Ionicons } from '@expo/vector-icons';

export default function InterpreterDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    try {
      const [p, r] = await Promise.all([
        apiFetch(`/api/interpreters/${id}`),
        apiFetch(`/api/reviews/${id}`).catch(() => []),
      ]);
      setProfile(p);
      setReviews(r);
    } catch (err: any) { Alert.alert('Erreur', err.message); }
    finally { setLoading(false); }
  };

  const handleContact = async () => {
    try {
      const conv = await apiFetch(`/api/conversations?other_user_id=${id}`, { method: 'POST' });
      router.push(`/conversation/${conv.id}?name=${encodeURIComponent(profile?.name || 'Interprète')}`);
    } catch (err: any) { Alert.alert('Erreur', err.message); }
  };

  const renderStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(<Ionicons key={i} name={i <= Math.round(rating) ? 'star' : 'star-outline'} size={16} color={COLORS.accentPremium} />);
    }
    return stars;
  };

  if (loading) return (
    <SafeAreaView style={styles.container}>
      <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>
    </SafeAreaView>
  );

  if (!profile) return (
    <SafeAreaView style={styles.container}>
      <View style={styles.center}><Text style={{ fontFamily: FONTS.body, color: COLORS.textSecondary }}>Profil non trouvé</Text></View>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity testID="interpreter-detail-back" onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Profil interprète</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{profile.name.charAt(0)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{profile.name}</Text>
              {profile.badge_verified && (
                <View style={styles.premiumBadge}>
                  <Feather name="award" size={14} color={COLORS.accentPremium} />
                  <Text style={styles.premiumText}>TOP</Text>
                </View>
              )}
            </View>
            <Text style={styles.location}>{profile.location}</Text>
            <View style={styles.starsRow}>
              {renderStars(profile.rating_avg)}
              <Text style={styles.ratingText}>{profile.rating_avg.toFixed(1)} ({profile.rating_count} avis)</Text>
            </View>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{profile.experience_years}</Text>
            <Text style={styles.statLabel}>Ans d'exp.</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{profile.hourly_rate}€</Text>
            <Text style={styles.statLabel}>Par heure</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{profile.languages.length}</Text>
            <Text style={styles.statLabel}>Langues</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>LANGUES</Text>
          <View style={styles.tagsRow}>
            {profile.languages.map((l: string, i: number) => (
              <View key={i} style={styles.tag}><Text style={styles.tagText}>{l}</Text></View>
            ))}
          </View>
        </View>

        {profile.service_types?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>SERVICES PROPOSÉS</Text>
            <View style={styles.tagsRow}>
              {profile.service_types.map((st: string, i: number) => {
                const stInfo = SERVICE_TYPES.find(s => s.id === st);
                return (
                  <View key={i} style={[styles.tag, { flexDirection: 'row', gap: 6, backgroundColor: 'rgba(26,43,76,0.08)' }]}>
                    <Feather name={stInfo?.icon as any || 'globe'} size={12} color={COLORS.primary} />
                    <Text style={[styles.tagText, { color: COLORS.primary }]}>{stInfo?.label || st}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {profile.specialties.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>SPÉCIALITÉS</Text>
            <View style={styles.tagsRow}>
              {profile.specialties.map((s: string, i: number) => (
                <View key={i} style={[styles.tag, { backgroundColor: 'rgba(26,43,76,0.1)' }]}><Text style={[styles.tagText, { color: COLORS.primary }]}>{s}</Text></View>
              ))}
            </View>
          </View>
        )}

        {profile.bio ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>À PROPOS</Text>
            <Text style={styles.bio}>{profile.bio}</Text>
          </View>
        ) : null}

        {profile.availability?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>DISPONIBILITÉS</Text>
            <View style={styles.tagsRow}>
              {profile.availability.map((d: string, i: number) => (
                <View key={i} style={[styles.tag, { backgroundColor: '#E8F5E9' }]}><Text style={[styles.tagText, { color: COLORS.success }]}>{d}</Text></View>
              ))}
            </View>
          </View>
        )}

        {(profile.siret || profile.company_name) && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>INFORMATIONS PROFESSIONNELLES</Text>
            {profile.company_name ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <Feather name="briefcase" size={16} color={COLORS.textSecondary} />
                <Text style={{ fontFamily: FONTS.body, fontSize: 14, color: COLORS.textPrimary }}>{profile.company_name}</Text>
              </View>
            ) : null}
            {profile.siret ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Feather name="check-circle" size={16} color={COLORS.success} />
                <Text style={{ fontFamily: FONTS.body, fontSize: 14, color: COLORS.textPrimary }}>SIRET : {profile.siret}</Text>
              </View>
            ) : null}
          </View>
        )}

        {reviews.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>AVIS ({reviews.length})</Text>
            {reviews.map((r) => (
              <View key={r.id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewAuthor}>{r.client_name}</Text>
                  <View style={styles.reviewStars}>{renderStars(r.rating)}</View>
                </View>
                <Text style={styles.reviewComment}>{r.comment}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {user?.role === 'client' && (
        <View style={styles.bottomBar}>
          <TouchableOpacity testID="contact-interpreter-btn" style={styles.contactBtn} onPress={handleContact} activeOpacity={0.85}>
            <Feather name="message-circle" size={20} color={COLORS.textInverse} />
            <Text style={styles.contactBtnText}>Contacter</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  topTitle: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textPrimary },
  scroll: { paddingHorizontal: 24, paddingBottom: 120 },
  profileHeader: { flexDirection: 'row', gap: 20, marginBottom: 24 },
  avatar: { width: 72, height: 72, borderRadius: 8, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontFamily: FONTS.heading, fontSize: 28, color: COLORS.textInverse },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontFamily: FONTS.bodySemiBold, fontSize: 20, color: COLORS.textPrimary },
  premiumBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(212,175,55,0.15)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 100 },
  premiumText: { fontFamily: FONTS.bodySemiBold, fontSize: 10, color: COLORS.accentPremium, letterSpacing: 0.5 },
  location: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
  starsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  ratingText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, marginLeft: 8 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 28 },
  statBox: { flex: 1, backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 16, alignItems: 'center' },
  statNumber: { fontFamily: FONTS.heading, fontSize: 22, color: COLORS.primary },
  statLabel: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary, marginTop: 4 },
  section: { marginBottom: 24 },
  sectionLabel: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textSecondary, letterSpacing: 1.5, marginBottom: 12 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { backgroundColor: '#F0F1F3', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100 },
  tagText: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary },
  bio: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textPrimary, lineHeight: 24 },
  reviewCard: { backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 16, marginBottom: 12 },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  reviewAuthor: { fontFamily: FONTS.bodySemiBold, fontSize: 14, color: COLORS.textPrimary },
  reviewStars: { flexDirection: 'row', gap: 2 },
  reviewComment: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary, lineHeight: 22 },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.border, padding: 24, paddingBottom: 36 },
  contactBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: COLORS.primary, borderRadius: 4, paddingVertical: 16 },
  contactBtnText: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textInverse },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
