import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, TextInput, ActivityIndicator, RefreshControl, ScrollView } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS, SERVICE_TYPES, SPECIALTIES } from '../../src/constants/theme';
import { apiFetch } from '../../src/utils/api';
import { Feather, Ionicons } from '@expo/vector-icons';

const SERVICE_LABELS: Record<string, string> = {
  traduction: 'Traduction',
  assermentee: 'Assermentée',
  interpretation: 'Interprétariat',
  guide: 'Guide',
  formateur: 'Formateur',
  lsf: 'LSF',
};

export default function SearchInterpreters() {
  const router = useRouter();
  const [interpreters, setInterpreters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedService, setSelectedService] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const loadInterpreters = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('language', search);
      if (selectedService) params.append('service_type', selectedService);
      if (selectedSpecialty) params.append('specialty', selectedSpecialty);
      const url = `/api/interpreters${params.toString() ? '?' + params.toString() : ''}`;
      const data = await apiFetch(url);
      setInterpreters(data);
    } catch (err) {
      console.log('Error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { loadInterpreters(); }, [search, selectedService, selectedSpecialty]));

  const renderStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Ionicons key={i} name={i <= Math.round(rating) ? 'star' : 'star-outline'} size={14} color={COLORS.accentPremium} />
      );
    }
    return stars;
  };

  const clearFilters = () => {
    setSelectedService('');
    setSelectedSpecialty('');
    setSearch('');
  };

  const activeFilterCount = (selectedService ? 1 : 0) + (selectedSpecialty ? 1 : 0) + (search ? 1 : 0);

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

      {/* Service types */}
      {item.service_types?.length > 0 && (
        <View style={styles.serviceRow}>
          {item.service_types.map((st: string, i: number) => (
            <View key={i} style={styles.serviceBadge}>
              <Feather name={SERVICE_TYPES.find(s => s.id === st)?.icon as any || 'globe'} size={12} color={COLORS.primary} />
              <Text style={styles.serviceText}>{SERVICE_LABELS[st] || st}</Text>
            </View>
          ))}
        </View>
      )}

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
        <Text style={styles.heading}>Services linguistiques</Text>
      </View>

      {/* Service type pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.servicePills} contentContainerStyle={{ paddingHorizontal: 24, gap: 8 }}>
        <TouchableOpacity
          testID="service-filter-all"
          style={[styles.pill, !selectedService && styles.pillActive]}
          onPress={() => setSelectedService('')}
        >
          <Text style={[styles.pillText, !selectedService && styles.pillTextActive]}>Tous</Text>
        </TouchableOpacity>
        {SERVICE_TYPES.map(st => (
          <TouchableOpacity
            key={st.id}
            testID={`service-filter-${st.id}`}
            style={[styles.pill, selectedService === st.id && styles.pillActive]}
            onPress={() => setSelectedService(selectedService === st.id ? '' : st.id)}
          >
            <Feather name={st.icon as any} size={14} color={selectedService === st.id ? COLORS.textInverse : COLORS.textPrimary} />
            <Text style={[styles.pillText, selectedService === st.id && styles.pillTextActive]}>{st.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Search and filter bar */}
      <View style={styles.searchRow}>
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
        <TouchableOpacity
          testID="toggle-filters-btn"
          style={[styles.filterBtn, showFilters && styles.filterBtnActive]}
          onPress={() => setShowFilters(!showFilters)}
        >
          <Feather name="sliders" size={18} color={showFilters ? COLORS.textInverse : COLORS.textPrimary} />
          {activeFilterCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Specialty filters */}
      {showFilters && (
        <View style={styles.filtersPanel}>
          <View style={styles.filterHeader}>
            <Text style={styles.filterTitle}>SPÉCIALITÉS</Text>
            {activeFilterCount > 0 && (
              <TouchableOpacity onPress={clearFilters}>
                <Text style={styles.clearText}>Effacer</Text>
              </TouchableOpacity>
            )}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {SPECIALTIES.map(sp => (
              <TouchableOpacity
                key={sp}
                testID={`specialty-filter-${sp}`}
                style={[styles.specChip, selectedSpecialty === sp && styles.specChipActive]}
                onPress={() => setSelectedSpecialty(selectedSpecialty === sp ? '' : sp)}
              >
                <Text style={[styles.specChipText, selectedSpecialty === sp && styles.specChipTextActive]}>{sp}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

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
              <Text style={styles.emptyText}>Aucun prestataire trouvé</Text>
              {activeFilterCount > 0 && (
                <TouchableOpacity onPress={clearFilters}>
                  <Text style={styles.clearFiltersBtn}>Effacer les filtres</Text>
                </TouchableOpacity>
              )}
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
  servicePills: { maxHeight: 48, marginBottom: 12 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: 100, paddingHorizontal: 16, paddingVertical: 10 },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillText: { fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.textPrimary },
  pillTextActive: { color: COLORS.textInverse },
  searchRow: { flexDirection: 'row', paddingHorizontal: 24, marginBottom: 12, gap: 10 },
  searchBar: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14, gap: 10 },
  searchInput: { flex: 1, fontFamily: FONTS.body, fontSize: 15, color: COLORS.textPrimary, paddingVertical: 12 },
  filterBtn: { width: 48, height: 48, borderRadius: 8, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, justifyContent: 'center', alignItems: 'center' },
  filterBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterBadge: { position: 'absolute', top: -4, right: -4, backgroundColor: COLORS.accentAlert, width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  filterBadgeText: { fontFamily: FONTS.bodySemiBold, fontSize: 10, color: COLORS.textInverse },
  filtersPanel: { paddingHorizontal: 24, marginBottom: 12, gap: 10 },
  filterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  filterTitle: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textSecondary, letterSpacing: 1.5 },
  clearText: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.accentAlert },
  specChip: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: 100, paddingHorizontal: 14, paddingVertical: 8 },
  specChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  specChipText: { fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.textPrimary },
  specChipTextActive: { color: COLORS.textInverse },
  list: { paddingHorizontal: 24, paddingBottom: 24 },
  card: { backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 20, marginBottom: 16 },
  cardTop: { flexDirection: 'row', gap: 16, marginBottom: 14 },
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
  serviceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  serviceBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(26,43,76,0.08)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 100 },
  serviceText: { fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.primary },
  langs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  langBadge: { backgroundColor: '#F0F1F3', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100 },
  langText: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary },
  specialties: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, marginBottom: 12 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 12 },
  rate: { fontFamily: FONTS.bodySemiBold, fontSize: 15, color: COLORS.textPrimary },
  experience: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 16 },
  emptyText: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textSecondary },
  clearFiltersBtn: { fontFamily: FONTS.bodySemiBold, fontSize: 14, color: COLORS.primary },
});
