import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, TextInput, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS, SERVICE_TYPES } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import { apiFetch } from '../../src/utils/api';
import { Feather } from '@expo/vector-icons';

export default function MissionDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [mission, setMission] = useState<any>(null);
  const [responses, setResponses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [responseMsg, setResponseMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [hasResponded, setHasResponded] = useState(false);

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    try {
      const [m, r] = await Promise.all([
        apiFetch(`/api/missions/${id}`),
        apiFetch(`/api/missions/${id}/responses`).catch(() => []),
      ]);
      setMission(m);
      setResponses(r);
      // Check if current interpreter already responded
      if (user?.role === 'interpreter') {
        const alreadyResponded = r.some((resp: any) => resp.interpreter_id === user.id);
        setHasResponded(alreadyResponded);
      }
    } catch (err: any) { Alert.alert('Erreur', err.message); }
    finally { setLoading(false); }
  };

  const handleRespond = async () => {
    if (!responseMsg.trim()) { Alert.alert('Erreur', 'Veuillez saisir un message'); return; }
    setSending(true);
    try {
      await apiFetch(`/api/missions/${id}/respond`, {
        method: 'POST',
        body: JSON.stringify({ message: responseMsg }),
      });
      setResponseMsg('');
      Alert.alert('Succès', 'Votre réponse a été envoyée');
      load();
    } catch (err: any) { Alert.alert('Erreur', err.message); }
    finally { setSending(false); }
  };

  const handleContact = async (interpreterId: string) => {
    try {
      const conv = await apiFetch(`/api/conversations?other_user_id=${interpreterId}`, { method: 'POST' });
      router.push(`/conversation/${conv.id}?name=Interprète`);
    } catch (err: any) { Alert.alert('Erreur', err.message); }
  };

  if (loading) return (
    <SafeAreaView style={styles.container}>
      <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>
    </SafeAreaView>
  );

  if (!mission) return (
    <SafeAreaView style={styles.container}>
      <View style={styles.center}><Text style={styles.errorText}>Mission non trouvée</Text></View>
    </SafeAreaView>
  );

  const isClient = user?.role === 'client';
  const isOwner = mission.client_id === user?.id;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity testID="mission-detail-back" onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Détail mission</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.langPair}>{mission.source_language} → {mission.target_language}</Text>
        <Text style={styles.title}>{mission.title}</Text>

        {mission.service_type ? (
          <View style={styles.serviceTag}>
            <Feather name={SERVICE_TYPES.find(s => s.id === mission.service_type)?.icon as any || 'globe'} size={14} color={COLORS.primary} />
            <Text style={styles.serviceTagText}>{SERVICE_TYPES.find(s => s.id === mission.service_type)?.label || mission.service_type}</Text>
          </View>
        ) : null}

        <View style={styles.metaSection}>
          <View style={styles.metaRow}>
            <Feather name="map-pin" size={16} color={COLORS.textSecondary} />
            <Text style={styles.metaText}>{mission.location}</Text>
          </View>
          <View style={styles.metaRow}>
            <Feather name="calendar" size={16} color={COLORS.textSecondary} />
            <Text style={styles.metaText}>{mission.date}</Text>
          </View>
          <View style={styles.metaRow}>
            <Feather name="tag" size={16} color={COLORS.textSecondary} />
            <Text style={styles.metaText}>{mission.domain}</Text>
          </View>
          <View style={styles.metaRow}>
            <Feather name="user" size={16} color={COLORS.textSecondary} />
            <Text style={styles.metaText}>Par {mission.client_name}</Text>
          </View>
        </View>

        <View style={styles.descSection}>
          <Text style={styles.sectionLabel}>DESCRIPTION</Text>
          <Text style={styles.description}>{mission.description}</Text>
        </View>

        <View style={styles.statusSection}>
          <View style={[styles.statusBadge, mission.status === 'open' ? styles.statusOpen : styles.statusOther]}>
            <Text style={[styles.statusText, mission.status === 'open' ? { color: COLORS.success } : { color: COLORS.textSecondary }]}>
              {mission.status === 'open' ? 'Ouverte' : mission.status === 'in_progress' ? 'En cours' : mission.status === 'completed' ? 'Terminée' : mission.status}
            </Text>
          </View>
          <Text style={styles.responseCountText}>{mission.responses_count} réponse{mission.responses_count !== 1 ? 's' : ''}</Text>
        </View>

        {/* Interpreter response form */}
        {!isClient && mission.status === 'open' && !hasResponded && (
          <View style={styles.responseForm}>
            <Text style={styles.sectionLabel}>RÉPONDRE À CETTE MISSION</Text>
            <TextInput
              testID="mission-response-input"
              style={styles.textArea}
              value={responseMsg}
              onChangeText={setResponseMsg}
              placeholder="Décrivez votre disponibilité et votre proposition..."
              placeholderTextColor={COLORS.textSecondary}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <TouchableOpacity
              testID="mission-respond-btn"
              style={[styles.respondBtn, sending && { opacity: 0.7 }]}
              onPress={handleRespond}
              disabled={sending}
              activeOpacity={0.85}
            >
              {sending ? <ActivityIndicator color={COLORS.textInverse} /> : <Text style={styles.respondBtnText}>Envoyer ma réponse</Text>}
            </TouchableOpacity>
          </View>
        )}

        {!isClient && hasResponded && (
          <View style={styles.respondedBanner}>
            <Feather name="check-circle" size={20} color={COLORS.success} />
            <Text style={styles.respondedText}>Vous avez déjà répondu à cette mission</Text>
          </View>
        )}

        {/* Responses list - visible to mission owner */}
        {isOwner && responses.length > 0 && (
          <View style={styles.responsesSection}>
            <Text style={styles.sectionLabel}>RÉPONSES REÇUES ({responses.length})</Text>
            {responses.map((r) => (
              <View key={r.id} style={styles.responseCard}>
                <View style={styles.responseHeader}>
                  <View style={styles.responseAvatar}>
                    <Text style={styles.responseAvatarText}>{r.interpreter_name.charAt(0)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.responseName}>{r.interpreter_name}</Text>
                    <Text style={styles.responseDate}>{new Date(r.created_at).toLocaleDateString('fr-FR')}</Text>
                  </View>
                  <TouchableOpacity testID={`contact-interpreter-${r.interpreter_id}`} style={styles.contactBtn} onPress={() => handleContact(r.interpreter_id)}>
                    <Feather name="message-circle" size={16} color={COLORS.textInverse} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.responseMessage}>{r.message}</Text>
                <TouchableOpacity testID={`view-interpreter-${r.interpreter_id}`} onPress={() => router.push(`/interpreter/${r.interpreter_id}`)}>
                  <Text style={styles.viewProfile}>Voir le profil →</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  topTitle: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textPrimary },
  scroll: { paddingHorizontal: 24, paddingBottom: 48 },
  langPair: { fontFamily: FONTS.heading, fontSize: 28, color: COLORS.primary, letterSpacing: -1, marginBottom: 8 },
  title: { fontFamily: FONTS.bodySemiBold, fontSize: 20, color: COLORS.textPrimary, lineHeight: 28, marginBottom: 16 },
  serviceTag: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(26,43,76,0.08)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100, alignSelf: 'flex-start', marginBottom: 20 },
  serviceTagText: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.primary },
  metaSection: { gap: 12, marginBottom: 24 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  metaText: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textPrimary },
  descSection: { marginBottom: 24 },
  sectionLabel: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textSecondary, letterSpacing: 1.5, marginBottom: 12 },
  description: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textPrimary, lineHeight: 24 },
  statusSection: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 32, paddingVertical: 16, borderTopWidth: 1, borderTopColor: COLORS.border },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100 },
  statusOpen: { backgroundColor: '#E8F5E9' },
  statusOther: { backgroundColor: '#F0F1F3' },
  statusText: { fontFamily: FONTS.bodySemiBold, fontSize: 12 },
  responseCountText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary },
  responseForm: { marginBottom: 32 },
  textArea: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textPrimary, backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 16, minHeight: 100, marginBottom: 16 },
  respondBtn: { backgroundColor: COLORS.primary, borderRadius: 4, paddingVertical: 16, alignItems: 'center' },
  respondBtnText: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textInverse },
  responsesSection: { marginBottom: 32 },
  responseCard: { backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 20, marginBottom: 12 },
  responseHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  responseAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
  responseAvatarText: { fontFamily: FONTS.heading, fontSize: 16, color: COLORS.textInverse },
  responseName: { fontFamily: FONTS.bodySemiBold, fontSize: 15, color: COLORS.textPrimary },
  responseDate: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary },
  contactBtn: { backgroundColor: COLORS.primary, width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  responseMessage: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textPrimary, lineHeight: 22, marginBottom: 12 },
  viewProfile: { fontFamily: FONTS.bodySemiBold, fontSize: 13, color: COLORS.primary },
  respondedBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#E8F5E9', borderRadius: 8, padding: 16, marginBottom: 24 },
  respondedText: { fontFamily: FONTS.bodySemiBold, fontSize: 14, color: COLORS.success, flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textSecondary },
});
