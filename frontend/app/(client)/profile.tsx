import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import { Feather } from '@expo/vector-icons';

export default function ClientProfile() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Déconnexion', style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Profil</Text>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.name?.charAt(0) || 'C'}</Text>
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>CLIENT</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>INFORMATIONS</Text>
          <View style={styles.infoRow}>
            <Feather name="mail" size={18} color={COLORS.textSecondary} />
            <Text style={styles.infoText}>{user?.email}</Text>
          </View>
          {user?.phone ? (
            <View style={styles.infoRow}>
              <Feather name="phone" size={18} color={COLORS.textSecondary} />
              <Text style={styles.infoText}>{user.phone}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ACTIONS</Text>
          <TouchableOpacity testID="profile-my-missions-btn" style={styles.actionRow} onPress={() => router.push('/(client)/my-missions')}>
            <Feather name="clipboard" size={18} color={COLORS.textPrimary} />
            <Text style={styles.actionText}>Mes missions</Text>
            <Feather name="chevron-right" size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity testID="profile-messages-btn" style={styles.actionRow} onPress={() => router.push('/(client)/chat')}>
            <Feather name="message-circle" size={18} color={COLORS.textPrimary} />
            <Text style={styles.actionText}>Messages</Text>
            <Feather name="chevron-right" size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity testID="profile-logout-btn" style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.85}>
          <Feather name="log-out" size={18} color={COLORS.accentAlert} />
          <Text style={styles.logoutText}>Se déconnecter</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { paddingHorizontal: 24, paddingBottom: 48 },
  heading: { fontFamily: FONTS.heading, fontSize: 28, color: COLORS.textPrimary, letterSpacing: -0.5, paddingVertical: 16 },
  profileCard: { alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 32, marginBottom: 24 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  avatarText: { fontFamily: FONTS.heading, fontSize: 32, color: COLORS.textInverse },
  name: { fontFamily: FONTS.bodySemiBold, fontSize: 20, color: COLORS.textPrimary, marginBottom: 4 },
  email: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary, marginBottom: 12 },
  roleBadge: { backgroundColor: '#E8F5E9', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 100 },
  roleText: { fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.success, letterSpacing: 1 },
  section: { marginBottom: 24 },
  sectionTitle: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textSecondary, letterSpacing: 1.5, marginBottom: 16 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  infoText: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textPrimary, flex: 1 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  actionText: { fontFamily: FONTS.bodyMedium, fontSize: 15, color: COLORS.textPrimary, flex: 1 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16, marginTop: 16 },
  logoutText: { fontFamily: FONTS.bodySemiBold, fontSize: 15, color: COLORS.accentAlert },
});
