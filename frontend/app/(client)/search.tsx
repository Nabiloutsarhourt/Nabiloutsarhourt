import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, TextInput, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS } from '../../src/constants/theme';
import { apiFetch } from '../../src/utils/api';
import { Feather, Ionicons } from '@expo/vector-icons';

export default function SearchInterpreters() {
  const router = useRouter();
  const [interpreters, setInterpreters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadInterpreters = async () => {
    try {
      let url = '/api/interpreters';
      if (search) url += `?language=${encodeURIComponent(search)}`;
      const data = await apiFetch(url);
      setInterpreters(data);
    } catch (err) {
      console.log('Error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { loadInterpreters(); }, [search]));

  const renderStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Ionicons key={i} name={i <= Math.round(rating) ? 'star' : 'star-outline'} size={14} color={COLORS.accentPremium} />
      );
    }
    return stars;
  };

  const renderInterpreter = ({ item }: { item: any }) => (
    <TouchableOpacity
      testID={`interpreter-card-${item.user_id}`}
      style={styles.card}
      activeOpacity={0.85}
      onPress={() => router.push(`/interpreter/${item.user_id}`)}
    >
      <View style={styles.cardTop}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.cardInfo}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{item.name}</Text>
            {item.badge_verified && (
              <View style={styles.premiumBadge}>
                <Feather name="award" size={12} color={COLORS.accentPremium} />
                <Text style={styles.premiumText}>TOP</Text>
              </View>
            )}
          </View>
          <Text style={styles.location}>{item.location}</Text>
          <View style={styles.starsRow}>
            {renderStars(item.rating_avg)}
            <Text style={styles.ratingText}>{item.rating_avg.toFixed(1)} ({item.rating_count})</Text>
          </View>
        </View>
      </View>
      <View style={styles.langs}>
        {item.languages.slice(0, 4).map((lang: string, i: number) => (
          <View key={i} style={styles.langBadge}>
            <Text style={styles.langText}>{lang}</Text>
          </View>
        ))}
      </View>
      {item.specialties.length > 0 && (
        <Text style={styles.specialties}>{item.specialties.join(' · ')}</Text>
      )}
      <View style={styles.cardBottom}>
        <Text style={styles.rate}>{item.hourly_rate > 0 ? `${item.hourly_rate}€/h` : ''}</Text>
        <Text style={styles.experience}>{item.experience_years} ans d'exp.</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.heading}>Interprètes</Text>
      </View>
      <View style={styles.searchBar}>
        <Feather name="search" size={18} color={COLORS.textSecondary} />
        <TextInput
          testID="search-interpreters-input"
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher par langue..."
          placeholderTextColor={COLORS.textSecondary}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Feather name="x" size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>
      ) : (
        <FlatList
          data={interpreters}
          keyExtractor={item => item.id}
          renderItem={renderInterpreter}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadInterpreters(); }} tintColor={COLORS.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="users" size={48} color={COLORS.border} />
              <Text style={styles.emptyText}>Aucun interprète trouvé</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 8 },
  heading: { fontFamily: FONTS.heading, fontSize: 28, color: COLORS.textPrimary, letterSpacing: -0.5 },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, marginHorizontal: 24, marginBottom: 16, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 16, gap: 12 },
  searchInput: { flex: 1, fontFamily: FONTS.body, fontSize: 15, color: COLORS.textPrimary, paddingVertical: 14 },
  list: { paddingHorizontal: 24, paddingBottom: 24 },
  card: { backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 20, marginBottom: 16 },
  cardTop: { flexDirection: 'row', gap: 16, marginBottom: 16 },
  avatar: { width: 56, height: 56, borderRadius: 8, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontFamily: FONTS.heading, fontSize: 22, color: COLORS.textInverse },
  cardInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textPrimary },
  premiumBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(212,175,55,0.15)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 100 },
  premiumText: { fontFamily: FONTS.bodySemiBold, fontSize: 10, color: COLORS.accentPremium, letterSpacing: 0.5 },
  location: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  starsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  ratingText: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginLeft: 4 },
  langs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  langBadge: { backgroundColor: '#F0F1F3', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100 },
  langText: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.primary },
  specialties: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, marginBottom: 12 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 12 },
  rate: { fontFamily: FONTS.bodySemiBold, fontSize: 15, color: COLORS.textPrimary },
  experience: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 16 },
  emptyText: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textSecondary },
});
