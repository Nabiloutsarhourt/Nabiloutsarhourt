import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS, SERVICE_TYPES } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import { apiFetch } from '../../src/utils/api';
import { Feather } from '@expo/vector-icons';

export default function ClientHome() {
  const router = useRouter();
  const { user } = useAuth();
  const [missions, setMissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadMissions = async () => {
    try {
      const data = await apiFetch('/api/missions?status=open');
      setMissions(data);
    } catch (err) {
      console.log('Error loading missions:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { loadMissions(); }, []));

  const renderMission = ({ item }: { item: any }) => (
    <TouchableOpacity
      testID={`mission-card-${item.id}`}
      style={styles.card}
      activeOpacity={0.85}
      onPress={() => router.push(`/mission/${item.id}`)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.langPair}>{item.source_language} → {item.target_language}</Text>
        <View style={[styles.statusBadge, item.status === 'open' ? styles.statusOpen : styles.statusClosed]}>
          <Text style={[styles.statusText, item.status === 'open' ? styles.statusTextOpen : styles.statusTextClosed]}>
            {item.status === 'open' ? 'Ouverte' : item.status}
          </Text>
        </View>
      </View>
      <Text style={styles.cardTitle}>{item.title}</Text>
      {item.service_type ? (
        <View style={styles.serviceTag}>
          <Feather name={SERVICE_TYPES.find(s => s.id === item.service_type)?.icon as any || 'globe'} size={12} color={COLORS.primary} />
          <Text style={styles.serviceTagText}>{SERVICE_TYPES.find(s => s.id === item.service_type)?.label || item.service_type}</Text>
        </View>
      ) : null}
      <View style={styles.cardMeta}>
        <View style={styles.metaItem}>
          <Feather name="map-pin" size={14} color={COLORS.textSecondary} />
          <Text style={styles.metaText}>{item.location}</Text>
        </View>
        <View style={styles.metaItem}>
          <Feather name="calendar" size={14} color={COLORS.textSecondary} />
          <Text style={styles.metaText}>{item.date}</Text>
        </View>
      </View>
      <View style={styles.cardFooter}>
        <View style={styles.domainBadge}>
          <Text style={styles.domainText}>{item.domain}</Text>
        </View>
        <Text style={styles.responseCount}>{item.responses_count} réponse{item.responses_count !== 1 ? 's' : ''}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Bonjour {user?.name?.split(' ')[0]}</Text>
          <Text style={styles.headerSubtitle}>Missions disponibles</Text>
        </View>
        <TouchableOpacity
          testID="create-mission-btn"
          style={styles.addBtn}
          onPress={() => router.push('/mission/create')}
        >
          <Feather name="plus" size={22} color={COLORS.textInverse} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>
      ) : (
        <FlatList
          data={missions}
          keyExtractor={item => item.id}
          renderItem={renderMission}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadMissions(); }} tintColor={COLORS.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="inbox" size={48} color={COLORS.border} />
              <Text style={styles.emptyText}>Aucune mission disponible</Text>
              <TouchableOpacity testID="empty-create-btn" style={styles.emptyBtn} onPress={() => router.push('/mission/create')}>
                <Text style={styles.emptyBtnText}>Créer une mission</Text>
              </TouchableOpacity>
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
  headerSubtitle: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
  addBtn: { backgroundColor: COLORS.primary, width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  list: { paddingHorizontal: 24, paddingBottom: 24 },
  card: { backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 24, marginBottom: 16 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  langPair: { fontFamily: FONTS.heading, fontSize: 20, color: COLORS.primary, letterSpacing: -0.5 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 100 },
  statusOpen: { backgroundColor: '#E8F5E9' },
  statusClosed: { backgroundColor: '#FFF3E0' },
  statusText: { fontFamily: FONTS.bodySemiBold, fontSize: 11 },
  statusTextOpen: { color: COLORS.success },
  statusTextClosed: { color: COLORS.warning },
  cardTitle: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textPrimary, marginBottom: 8 },
  serviceTag: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(26,43,76,0.08)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 100, alignSelf: 'flex-start', marginBottom: 12 },
  serviceTagText: { fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.primary },
  cardMeta: { flexDirection: 'row', gap: 20, marginBottom: 16 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 12 },
  domainBadge: { backgroundColor: '#F0F1F3', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100 },
  domainText: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.primary },
  responseCount: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 16 },
  emptyText: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textSecondary },
  emptyBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 4, marginTop: 8 },
  emptyBtnText: { fontFamily: FONTS.bodySemiBold, fontSize: 14, color: COLORS.textInverse },
});
