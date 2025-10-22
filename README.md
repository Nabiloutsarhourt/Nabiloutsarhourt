# InterprèteConnect – Prototype API

Ce dépôt propose une implémentation de référence pour le concept **InterprèteConnect**. Il s'agit d'une API FastAPI qui orchestre le cycle de vie complet d'une mission d'interprétariat entre les quatre acteurs : Service Public, Administrateur, Société Mandatée et Interprète.

## Fonctionnalités clés

- Création de mission par le Service Public avec toutes les métadonnées nécessaires (langue, lieu, date, contacts).
- Affectation par l'administrateur (choix de l'interprète, de la société mandatée et du tarif).
- Acceptation / refus de la mission par l'interprète.
- Déclaration de fin de mission, gestion des pièces justificatives et boucles de correction.
- Validation administrative puis contrôle financier par la société mandatée.
- Enregistrement du paiement et clôture de la mission.
- Statistiques globales sur les états du portefeuille de missions.

L'implémentation repose sur un stockage en mémoire pour simplifier la démonstration. Elle peut aisément être connectée à une base de données ou à des services tiers si nécessaire.

## Prérequis

- Python 3.11+
- `pip`

Installez les dépendances :

```bash
pip install -r requirements.txt
```

## Lancer l'API

```bash
uvicorn app.main:app --reload
```

L'API est ensuite disponible sur <http://127.0.0.1:8000>. La documentation interactive Swagger UI est accessible sur <http://127.0.0.1:8000/docs>.

## Exécuter la suite de tests

```bash
pytest
```

Les tests reproduisent différents scénarios métier :

- Workflow nominal depuis la création jusqu'au paiement final.
- Refus d'une mission par un interprète et remise à disposition pour réaffectation.
- Rejet administratif suivi d'une nouvelle déclaration par l'interprète.

## Aller plus loin

- Remplacer le stockage en mémoire par une base de données relationnelle ou NoSQL.
- Ajouter un système d'authentification et de rôles.
- Connecter le module financier à Chorus Pro via des webhooks.
- Implémenter une interface web/mobile en React Native ou Flutter consommant cette API.
