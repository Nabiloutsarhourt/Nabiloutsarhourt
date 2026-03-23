import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS } from '../../src/constants/theme';
import { apiFetch } from '../../src/utils/api';
import { Feather } from '@expo/vector-icons';

export default function MyMissions() {
  const router = useRouter();
  const [missions, setMissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const data = await apiFetch('/api/missions/mine');
      setMissions(data);
    } catch (err) { console.log(err); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return { bg: '#E8F5E9', text: COLORS.success };
      case 'in_progress': return { bg: '#E3F2FD', text: COLORS.info };
      case 'completed': return { bg: '#F0F1F3', text: COLORS.textSecondary };
      default: return { bg: '#FFF3E0', text: COLORS.warning };
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'open': return 'Ouverte';
      case 'in_progress': return 'En cours';
      case 'completed': return 'Terminée';
      case 'cancelled': return 'Annulée';
      default: return status;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.heading}>Mes missions</Text>
        <TouchableOpacity testID="my-missions-add-btn" style={styles.addBtn} onPress={() => router.push('/mission/create')}>
          <Feather name="plus" size={20} color={COLORS.textInverse} />
        </TouchableOpacity>
      </View>
      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>
      ) : (
        <FlatList
          data={missions}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />}
          renderItem={({ item }) => {
            const sc = getStatusColor(item.status);
            return (
              <TouchableOpacity testID={`my-mission-${item.id}`} style={styles.card} onPress={() => router.push(`/mission/${item.id}`)} activeOpacity={0.85}>
                <View style={styles.cardTop}>
                  <Text style={styles.langPair}>{item.source_language} → {item.target_language}</Text>
                  <View style={[styles.badge, { backgroundColor: sc.bg }]}>
                    <Text style={[styles.badgeText, { color: sc.text }]}>{getStatusLabel(item.status)}</Text>
                  </View>
                </View>
                <Text style={styles.title}>{item.title}</Text>
                <View style={styles.meta}>
                  <Feather name="map-pin" size={13} color={COLORS.textSecondary} />
                  <Text style={styles.metaText}>{item.location}</Text>
                  <Feather name="calendar" size={13} color={COLORS.textSecondary} />
                  <Text style={styles.metaText}>{item.date}</Text>
                </View>
                <Text style={styles.responses}>{item.responses_count} réponse{item.responses_count !== 1 ? 's' : ''}</Text>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="clipboard" size={48} color={COLORS.border} />
              <Text style={styles.emptyText}>Aucune mission créée</Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/mission/create')}>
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
  heading: { fontFamily: FONTS.heading, fontSize: 28, color: COLORS.textPrimary, letterSpacing: -0.5 },
  addBtn: { backgroundColor: COLORS.primary, width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  list: { paddingHorizontal: 24, paddingBottom: 24 },
  card: { backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 20, marginBottom: 12 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  langPair: { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.primary },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 100 },
  badgeText: { fontFamily: FONTS.bodySemiBold, fontSize: 11 },
  title: { fontFamily: FONTS.bodySemiBold, fontSize: 15, color: COLORS.textPrimary, marginBottom: 10 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  metaText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, marginRight: 12 },
  responses: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 16 },
  emptyText: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textSecondary },
  emptyBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 4 },
  emptyBtnText: { fontFamily: FONTS.bodySemiBold, fontSize: 14, color: COLORS.textInverse },
});
