# Interprète.io - PRD (Product Requirements Document)

## Vision
Marketplace mobile connectant des clients avec des interprètes professionnels en France/Europe.

## Modèle économique
- **Client** : accès gratuit (publier missions, chercher interprètes, chat)
- **Interprète** : abonnement payant pour recevoir des missions
  - Basic : 9€/mois (10 missions/mois)
  - Pro : 19€/mois (missions illimitées)
  - Premium : 29€/mois (missions illimitées + priorité + badge TOP)
- **Paiement** : hors plateforme (off-platform entre client et interprète)

## Architecture
- **Frontend** : Expo React Native (SDK 54) avec expo-router
- **Backend** : FastAPI (Python)
- **Base de données** : MongoDB (Motor async driver)
- **Authentification** : JWT (email/mot de passe)

## Fonctionnalités MVP (Implémentées)
### Authentification
- Inscription avec choix de rôle (client/interprète)
- Connexion (email/mot de passe)
- Sessions JWT persistantes

### Client
- Dashboard missions (feed des missions ouvertes)
- Recherche d'interprètes (filtrage par langue)
- Création de missions (titre, description, langues, lieu, date, domaine)
- Mes missions (suivi des missions créées)
- Détail mission avec réponses reçues
- Profil interprète détaillé (langues, spécialités, avis, disponibilités)
- Chat avec interprètes
- Profil utilisateur avec déconnexion

### Interprète
- Dashboard missions disponibles
- Répondre aux missions (avec vérification d'abonnement)
- Mes réponses (historique)
- Chat avec clients
- Profil avec statistiques (réponses, avis, note)
- Gestion d'abonnement (Basic/Pro/Premium)

### Système d'avis
- Les clients peuvent laisser des notes et commentaires
- Calcul automatique de la note moyenne

### Chat
- Conversations entre clients et interprètes
- Messages en temps différé (polling 5s)

## Collections MongoDB
- `users` : comptes utilisateurs (client/interprète)
- `interpreter_profiles` : profils détaillés des interprètes
- `missions` : missions publiées par les clients
- `mission_responses` : réponses des interprètes aux missions
- `reviews` : avis clients sur les interprètes
- `conversations` : conversations de chat
- `messages` : messages de chat
- `subscriptions` : historique des abonnements

## Données de démonstration
- Client : client@demo.fr / demo123
- Interprète : jean@demo.fr / demo123
- 4 interprètes avec profils complets
- 3 missions de démonstration

## Design
- Thème "Editorial Diplomat" (professionnel et luxueux)
- Polices : Playfair Display (titres) + Manrope (corps)
- Palette : Louvre Blue (#1A2B4C), Seal Red (#D9381E), Archive Gold (#D4AF37)
- Interface en français

## KPI à suivre
- Nombre d'interprètes abonnés
- Taux de conversion (gratuit → payant)
- Nombre de missions postées
- Taux de réponse aux missions
- Rétention mensuelle

## Évolutions futures
- Paiement intégré (Stripe)
- Notifications push en temps réel
- Système de commission
- Vérification d'identité des interprètes
- Dashboard admin
- Facturation automatique
