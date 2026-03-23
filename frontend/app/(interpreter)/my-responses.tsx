import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS } from '../../src/constants/theme';
import { apiFetch } from '../../src/utils/api';
import { Feather } from '@expo/vector-icons';

export default function MyResponses() {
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

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.heading}>Mes réponses</Text>
      </View>
      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>
      ) : (
        <FlatList
          data={missions}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />}
          renderItem={({ item }) => (
            <TouchableOpacity testID={`response-mission-${item.id}`} style={styles.card} onPress={() => router.push(`/mission/${item.id}`)} activeOpacity={0.85}>
              <Text style={styles.langPair}>{item.source_language} → {item.target_language}</Text>
              <Text style={styles.title}>{item.title}</Text>
              <View style={styles.meta}>
                <Feather name="map-pin" size={13} color={COLORS.textSecondary} />
                <Text style={styles.metaText}>{item.location}</Text>
                <Feather name="calendar" size={13} color={COLORS.textSecondary} />
                <Text style={styles.metaText}>{item.date}</Text>
              </View>
              <Text style={styles.client}>Client : {item.client_name}</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="check-circle" size={48} color={COLORS.border} />
              <Text style={styles.emptyText}>Aucune réponse envoyée</Text>
              <Text style={styles.emptySubtext}>Parcourez les missions disponibles</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: 24, paddingVertical: 16 },
  heading: { fontFamily: FONTS.heading, fontSize: 28, color: COLORS.textPrimary, letterSpacing: -0.5 },
  list: { paddingHorizontal: 24, paddingBottom: 24 },
  card: { backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 20, marginBottom: 12 },
  langPair: { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.primary, marginBottom: 8 },
  title: { fontFamily: FONTS.bodySemiBold, fontSize: 15, color: COLORS.textPrimary, marginBottom: 10 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  metaText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, marginRight: 12 },
  client: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyText: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textPrimary },
  emptySubtext: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary },
});
