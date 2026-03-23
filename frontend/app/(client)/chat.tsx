import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS } from '../../src/constants/theme';
import { apiFetch } from '../../src/utils/api';
import { Feather } from '@expo/vector-icons';

export default function ChatList() {
  const router = useRouter();
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const data = await apiFetch('/api/conversations');
      setConversations(data);
    } catch (err) { console.log(err); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.heading}>Messages</Text>
      </View>
      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />}
          renderItem={({ item }) => (
            <TouchableOpacity testID={`conversation-${item.id}`} style={styles.card} onPress={() => router.push(`/conversation/${item.id}?name=${encodeURIComponent(item.other_user_name)}`)} activeOpacity={0.85}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.other_user_name.charAt(0)}</Text>
              </View>
              <View style={styles.cardContent}>
                <View style={styles.nameRow}>
                  <Text style={styles.name}>{item.other_user_name}</Text>
                  <Text style={styles.roleBadge}>{item.other_user_role === 'interpreter' ? 'Interprète' : 'Client'}</Text>
                </View>
                <Text style={styles.lastMsg} numberOfLines={1}>{item.last_message || 'Pas encore de message'}</Text>
              </View>
              <Feather name="chevron-right" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="message-circle" size={48} color={COLORS.border} />
              <Text style={styles.emptyText}>Aucune conversation</Text>
              <Text style={styles.emptySubtext}>Contactez un interprète pour démarrer</Text>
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
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 16, marginBottom: 8, gap: 14 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.textInverse },
  cardContent: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  name: { fontFamily: FONTS.bodySemiBold, fontSize: 15, color: COLORS.textPrimary },
  roleBadge: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary, backgroundColor: '#F0F1F3', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 100 },
  lastMsg: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyText: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textPrimary },
  emptySubtext: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary },
});
