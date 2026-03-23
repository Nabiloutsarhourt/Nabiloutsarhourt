import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS } from '../src/constants/theme';
import { useAuth } from '../src/contexts/AuthContext';
import { apiFetch } from '../src/utils/api';
import { Feather } from '@expo/vector-icons';

export default function SubscriptionScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [plans, setPlans] = useState<any[]>([]);
  const [currentPlan, setCurrentPlan] = useState('none');
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState('');

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const [p, sub] = await Promise.all([
        apiFetch('/api/subscriptions/plans'),
        apiFetch('/api/subscriptions/mine').catch(() => ({ plan: 'none' })),
      ]);
      setPlans(p);
      setCurrentPlan(sub.plan || 'none');
    } catch (err) { console.log(err); }
    finally { setLoading(false); }
  };

  const handleSubscribe = async (planId: string) => {
    if (currentPlan === planId) return;
    Alert.alert(
      'Confirmer',
      `Activer le plan ${planId.charAt(0).toUpperCase() + planId.slice(1)} ? Le paiement se fait hors plateforme.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Activer',
          onPress: async () => {
            setSubscribing(planId);
            try {
              await apiFetch('/api/subscriptions/subscribe', {
                method: 'POST',
                body: JSON.stringify({ plan: planId }),
              });
              Alert.alert('Succès', `Abonnement ${planId} activé !`);
              setCurrentPlan(planId);
            } catch (err: any) { Alert.alert('Erreur', err.message); }
            finally { setSubscribing(''); }
          },
        },
      ]
    );
  };

  if (loading) return (
    <SafeAreaView style={styles.container}>
      <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>
    </SafeAreaView>
  );

  const planIcons: Record<string, string> = { basic: 'zap', pro: 'trending-up', premium: 'award' };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity testID="subscription-back" onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="x" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Abonnements</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.headline}>Choisissez votre plan</Text>
        <Text style={styles.subtitle}>Accédez aux missions et développez votre activité</Text>

        {currentPlan !== 'none' && (
          <View style={styles.currentPlanBanner}>
            <Feather name="check-circle" size={18} color={COLORS.success} />
            <Text style={styles.currentPlanText}>Plan actuel : <Text style={styles.currentPlanBold}>{currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)}</Text></Text>
          </View>
        )}

        {plans.map((plan) => {
          const isPremium = plan.id === 'premium';
          const isCurrent = currentPlan === plan.id;
          return (
            <View key={plan.id} style={[styles.planCard, isPremium && styles.premiumCard, isCurrent && styles.currentCard]}>
              <View style={styles.planHeader}>
                <View style={[styles.planIcon, isPremium && { backgroundColor: 'rgba(212,175,55,0.2)' }]}>
                  <Feather name={planIcons[plan.id] as any || 'star'} size={22} color={isPremium ? COLORS.accentPremium : COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.planName, isPremium && { color: COLORS.accentPremium }]}>{plan.name}</Text>
                  <View style={styles.priceRow}>
                    <Text style={[styles.planPrice, isPremium && { color: COLORS.textInverse }]}>{plan.price}€</Text>
                    <Text style={[styles.planPeriod, isPremium && { color: 'rgba(255,255,255,0.6)' }]}>/mois</Text>
                  </View>
                </View>
              </View>

              <View style={styles.features}>
                {plan.features.map((f: string, i: number) => (
                  <View key={i} style={styles.featureRow}>
                    <Feather name="check" size={16} color={isPremium ? COLORS.accentPremium : COLORS.success} />
                    <Text style={[styles.featureText, isPremium && { color: COLORS.textInverse }]}>{f}</Text>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                testID={`subscribe-${plan.id}-btn`}
                style={[styles.planBtn, isPremium && styles.premiumBtn, isCurrent && styles.currentBtn]}
                onPress={() => handleSubscribe(plan.id)}
                disabled={isCurrent || subscribing === plan.id}
                activeOpacity={0.85}
              >
                {subscribing === plan.id ? (
                  <ActivityIndicator color={isPremium ? COLORS.surfaceDark : COLORS.textInverse} />
                ) : (
                  <Text style={[styles.planBtnText, isPremium && { color: COLORS.surfaceDark }]}>{isCurrent ? 'Plan actuel' : 'Choisir'}</Text>
                )}
              </TouchableOpacity>
            </View>
          );
        })}

        <Text style={styles.note}>Le paiement se fait hors plateforme. Contactez notre équipe pour activer votre abonnement.</Text>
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
  headline: { fontFamily: FONTS.heading, fontSize: 28, color: COLORS.textPrimary, letterSpacing: -1, marginBottom: 8, marginTop: 16 },
  subtitle: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textSecondary, marginBottom: 24 },
  currentPlanBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#E8F5E9', borderRadius: 8, padding: 16, marginBottom: 24 },
  currentPlanText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textPrimary },
  currentPlanBold: { fontFamily: FONTS.bodySemiBold },
  planCard: { backgroundColor: COLORS.surface, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 24, marginBottom: 16 },
  premiumCard: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  currentCard: { borderColor: COLORS.success, borderWidth: 2 },
  planHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20 },
  planIcon: { width: 48, height: 48, borderRadius: 12, backgroundColor: 'rgba(26,43,76,0.1)', justifyContent: 'center', alignItems: 'center' },
  planName: { fontFamily: FONTS.bodySemiBold, fontSize: 18, color: COLORS.textPrimary, marginBottom: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline' },
  planPrice: { fontFamily: FONTS.heading, fontSize: 28, color: COLORS.textPrimary, letterSpacing: -1 },
  planPeriod: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary, marginLeft: 2 },
  features: { gap: 12, marginBottom: 20 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textPrimary },
  planBtn: { backgroundColor: COLORS.primary, borderRadius: 4, paddingVertical: 14, alignItems: 'center' },
  premiumBtn: { backgroundColor: COLORS.accentPremium },
  currentBtn: { backgroundColor: COLORS.success },
  planBtnText: { fontFamily: FONTS.bodySemiBold, fontSize: 15, color: COLORS.textInverse },
  note: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', marginTop: 16, lineHeight: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
