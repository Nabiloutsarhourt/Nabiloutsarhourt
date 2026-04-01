import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS, DOMAINS, LANGUAGES, SERVICE_TYPES, TARGET_AUDIENCES } from '../../src/constants/theme';
import { apiFetch } from '../../src/utils/api';
import { Feather } from '@expo/vector-icons';

export default function CreateMission() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sourceLang, setSourceLang] = useState('Français');
  const [targetLang, setTargetLang] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('');
  const [domain, setDomain] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPicker, setShowPicker] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!title || !description || !sourceLang || !targetLang || !location || !date || !domain || !serviceType) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires');
      return;
    }
    setLoading(true);
    try {
      await apiFetch('/api/missions', {
        method: 'POST',
        body: JSON.stringify({ title, description, source_language: sourceLang, target_language: targetLang, location, date, domain, service_type: serviceType, target_audience: targetAudience }),
      });
      Alert.alert('Succès', 'Mission créée avec succès', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (err: any) { Alert.alert('Erreur', err.message); }
    finally { setLoading(false); }
  };

  const renderPicker = (items: { id: string; label: string }[] | string[], selected: string, onSelect: (v: string) => void) => (
    <View style={styles.pickerOverlay}>
      <TouchableOpacity style={styles.pickerBg} onPress={() => setShowPicker(null)} activeOpacity={1} />
      <View style={styles.pickerSheet}>
        <View style={styles.pickerHeader}>
          <Text style={styles.pickerTitle}>Choisir</Text>
          <TouchableOpacity onPress={() => setShowPicker(null)}><Feather name="x" size={24} color={COLORS.textPrimary} /></TouchableOpacity>
        </View>
        <ScrollView style={styles.pickerScroll}>
          {items.map((item) => {
            const id = typeof item === 'string' ? item : item.id;
            const label = typeof item === 'string' ? item : item.label;
            return (
              <TouchableOpacity key={id} style={[styles.pickerItem, selected === id && styles.pickerItemActive]} onPress={() => { onSelect(id); setShowPicker(null); }}>
                <Text style={[styles.pickerItemText, selected === id && styles.pickerItemTextActive]}>{label}</Text>
                {selected === id && <Feather name="check" size={18} color={COLORS.primary} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <TouchableOpacity testID="create-mission-back" onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="x" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Nouvelle mission</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Service type selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>TYPE DE SERVICE *</Text>
            <View style={styles.chipGrid}>
              {SERVICE_TYPES.map(st => (
                <TouchableOpacity
                  key={st.id}
                  testID={`service-type-${st.id}`}
                  style={[styles.serviceChip, serviceType === st.id && styles.serviceChipActive]}
                  onPress={() => setServiceType(st.id)}
                >
                  <Feather name={st.icon as any} size={16} color={serviceType === st.id ? COLORS.textInverse : COLORS.primary} />
                  <Text style={[styles.serviceChipText, serviceType === st.id && styles.serviceChipTextActive]}>{st.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>TITRE *</Text>
            <TextInput testID="create-title-input" style={styles.input} value={title} onChangeText={setTitle} placeholder="Ex: Traduction réunion d'affaires" placeholderTextColor={COLORS.textSecondary} />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>DESCRIPTION *</Text>
            <TextInput testID="create-desc-input" style={[styles.input, styles.textArea]} value={description} onChangeText={setDescription} placeholder="Décrivez votre besoin en détail..." placeholderTextColor={COLORS.textSecondary} multiline numberOfLines={4} textAlignVertical="top" />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>LANGUE SOURCE *</Text>
              <TouchableOpacity testID="create-source-lang" style={styles.selectBtn} onPress={() => setShowPicker('source')}>
                <Text style={styles.selectText}>{sourceLang || 'Choisir'}</Text>
                <Feather name="chevron-down" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>LANGUE CIBLE *</Text>
              <TouchableOpacity testID="create-target-lang" style={styles.selectBtn} onPress={() => setShowPicker('target')}>
                <Text style={styles.selectText}>{targetLang || 'Choisir'}</Text>
                <Feather name="chevron-down" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>LIEU *</Text>
            <TextInput testID="create-location-input" style={styles.input} value={location} onChangeText={setLocation} placeholder="Ex: Paris - La Défense" placeholderTextColor={COLORS.textSecondary} />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>DATE *</Text>
            <TextInput testID="create-date-input" style={styles.input} value={date} onChangeText={setDate} placeholder="AAAA-MM-JJ" placeholderTextColor={COLORS.textSecondary} />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>DOMAINE *</Text>
            <TouchableOpacity testID="create-domain-select" style={styles.selectBtn} onPress={() => setShowPicker('domain')}>
              <Text style={styles.selectText}>{domain || 'Choisir un domaine'}</Text>
              <Feather name="chevron-down" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>VOUS ÊTES</Text>
            <View style={styles.chipRow}>
              {TARGET_AUDIENCES.map(ta => (
                <TouchableOpacity
                  key={ta.id}
                  testID={`audience-${ta.id}`}
                  style={[styles.audienceChip, targetAudience === ta.id && styles.audienceChipActive]}
                  onPress={() => setTargetAudience(ta.id)}
                >
                  <Feather name={ta.icon as any} size={14} color={targetAudience === ta.id ? COLORS.textInverse : COLORS.textPrimary} />
                  <Text style={[styles.audienceChipText, targetAudience === ta.id && styles.audienceChipTextActive]}>{ta.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <TouchableOpacity testID="create-mission-submit" style={[styles.submitBtn, loading && { opacity: 0.7 }]} onPress={handleCreate} disabled={loading} activeOpacity={0.85}>
            {loading ? <ActivityIndicator color={COLORS.textInverse} /> : <Text style={styles.submitText}>Publier la mission</Text>}
          </TouchableOpacity>
        </ScrollView>

        {showPicker === 'source' && renderPicker(LANGUAGES, sourceLang, setSourceLang)}
        {showPicker === 'target' && renderPicker(LANGUAGES, targetLang, setTargetLang)}
        {showPicker === 'domain' && renderPicker(DOMAINS, domain, setDomain)}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  topTitle: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textPrimary },
  scroll: { paddingHorizontal: 24, paddingBottom: 48, gap: 24 },
  inputGroup: { gap: 8 },
  label: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textSecondary, letterSpacing: 1.5 },
  input: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textPrimary, borderBottomWidth: 1, borderBottomColor: COLORS.primary, paddingVertical: 12 },
  textArea: { borderBottomWidth: 0, backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 16, minHeight: 100 },
  row: { flexDirection: 'row', gap: 16 },
  selectBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: COLORS.primary, paddingVertical: 14 },
  selectText: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textPrimary },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  serviceChip: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 12 },
  serviceChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  serviceChipText: { fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.textPrimary },
  serviceChipTextActive: { color: COLORS.textInverse },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  audienceChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: 100, paddingHorizontal: 14, paddingVertical: 10 },
  audienceChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  audienceChipText: { fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.textPrimary },
  audienceChipTextActive: { color: COLORS.textInverse },
  submitBtn: { backgroundColor: COLORS.primary, borderRadius: 4, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  submitText: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textInverse },
  pickerOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', zIndex: 100 },
  pickerBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
  pickerSheet: { backgroundColor: COLORS.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '60%' },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  pickerTitle: { fontFamily: FONTS.bodySemiBold, fontSize: 18, color: COLORS.textPrimary },
  pickerScroll: { maxHeight: 300 },
  pickerItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  pickerItemActive: { backgroundColor: 'rgba(26,43,76,0.05)' },
  pickerItemText: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textPrimary },
  pickerItemTextActive: { fontFamily: FONTS.bodySemiBold, color: COLORS.primary },
});
