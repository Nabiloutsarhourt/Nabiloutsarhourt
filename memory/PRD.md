# Interprète.io - PRD (Product Requirements Document)

## Vision
Marketplace mobile de services linguistiques connectant clients (entreprises, offices de tourisme, particuliers) avec des prestataires linguistiques professionnels en France/Europe.

## Modèle économique
- **Client** : accès gratuit (publier missions, chercher prestataires, chat)
- **Prestataire** : abonnement payant pour recevoir des missions
  - Basic : 9€/mois (10 missions/mois)
  - Pro : 19€/mois (missions illimitées)
  - Premium : 29€/mois (missions illimitées + priorité + badge TOP)
- **Paiement** : hors plateforme (off-platform entre client et prestataire)

## Types de services
1. **Traduction standard** - Traduction de documents et contenus
2. **Traduction assermentée** - Traductions certifiées (actes, documents juridiques)
3. **Interprétariat** - Interprétation en temps réel (conférence, réunion)
4. **Guide touristique** - Accompagnement et interprétation touristique
5. **Formateur linguistique** - Formation en langues pour entreprises
6. **Langue des Signes (LSF)** - Interprétation en LSF

## Public cible
- **Entreprises** : formations, interprètes pour réunions/conférences
- **Offices de tourisme / Agences** : guides, accompagnateurs, interprètes
- **Particuliers** : traducteurs, guides, interprètes ponctuels

## Inscription professionnelle
- Prestataires avec **numéro SIRET** (France)
- Prestataires hors UE pouvant **facturer** (case à cocher)
- Nom d'entreprise / raison sociale

## Architecture
- **Frontend** : Expo React Native (SDK 54) avec expo-router
- **Backend** : FastAPI (Python)
- **Base de données** : MongoDB (Motor async driver)
- **Authentification** : JWT (email/mot de passe)

## Fonctionnalités implémentées

### Authentification
- Inscription avec choix de rôle (client/prestataire)
- Inscription client : type (entreprise/tourisme/particulier), entreprise optionnelle
- Inscription prestataire : SIRET, raison sociale, option facturation hors UE
- Connexion (email/mot de passe), sessions JWT persistantes

### Client
- Dashboard missions avec badges de type de service
- Recherche avancée de prestataires :
  - Filtrage par type de service (6 types, pills horizontales)
  - Filtrage par spécialité (15 spécialités)
  - Recherche par langue
  - Panneau de filtres toggle
- Création de missions avec sélection de service + public cible
- Détail mission avec réponses reçues
- Profil prestataire avec infos professionnelles (SIRET, entreprise)
- Chat avec prestataires, profil utilisateur

### Prestataire
- Dashboard missions disponibles avec badges de service
- Réponse aux missions (vérification abonnement + limite Basic)
- Banner "déjà répondu" après réponse
- Profil avec stats, compétences, types de services
- Gestion d'abonnement (Basic/Pro/Premium)

### Recherche & filtrage
- Tri par plan (Premium → Pro → Basic)
- Filtrage combiné service + spécialité + langue
- Badge TOP pour prestataires Premium vérifiés
- Étoiles pleines/vides (Ionicons)

## Collections MongoDB
- `users` : comptes (client/prestataire) avec siret, company_name, client_type
- `interpreter_profiles` : profils avec service_types, target_audiences, siret
- `missions` : missions avec service_type, target_audience
- `mission_responses`, `reviews`, `conversations`, `messages`, `subscriptions`

## Données de démonstration
- Client : client@demo.fr / demo123
- 6 prestataires : jean@demo.fr, sophie@demo.fr, ahmed@demo.fr, yuki@demo.fr, clara@demo.fr (LSF), pierre@demo.fr (Guide)
- 6 missions couvrant tous les types de services

## KPI à suivre
- Nombre de prestataires abonnés par type de service
- Taux de conversion par public cible
- Nombre de missions par type de service
- Taux de réponse, rétention mensuelle

## Évolutions futures
- Paiement intégré (Stripe)
- Notifications push temps réel
- Vérification SIRET automatique via API
- Dashboard admin (Next.js)
- Géolocalisation et recherche par proximité
- Calendrier de disponibilités intégré
