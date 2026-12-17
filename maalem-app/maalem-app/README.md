# Maalem — application de services à domicile

Application web mobile (React + Supabase) construite à partir du prototype Maalem :
un client décrit son problème, un maalem vérifié accepte la demande, fait le diagnostic,
envoie un devis ; le client accepte, paie un acompte de 30 %, suit l'intervention, puis
paie le solde et laisse un avis.

## Ce qui est inclus

**Côté client**
- Connexion par numéro de téléphone + code SMS
- Création du compte : coordonnées et localisation (position GPS, ville, quartier, adresse, indications)
- Accueil : recherche, 8 catégories de services, demande en cours, maalems vérifiés de la ville
- Demande d'intervention : type de problème, description, photos, jour et créneau
- Suivi en temps réel : maalem assigné (appel direct), devis détaillé, accepter / refuser, étapes
- Paiement de l'acompte (30 %) et du solde, avis (note + commentaire), annulation
- Profil modifiable

**Côté maalem**
- Inscription en 3 étapes : identité (CNI, recto, verso, selfie), métiers et quartiers, disponibilités hebdomadaires
- Écran « dossier en vérification » tant que l'équipe n'a pas validé
- Tableau de bord : nouvelles demandes correspondant à ses métiers, quartiers **et créneaux**, et ses interventions
- Fiche demande : accepter, voir le client et l'itinéraire, envoyer le devis, « Je suis en route », « Travaux terminés »
- Modification des disponibilités à tout moment

**Sécurité**
- Chaque table est protégée (Row Level Security) : un client ne voit que ses demandes, un maalem ne voit que celles qui lui sont assignées ou ouvertes sur ses créneaux.
- Les changements d'état (accepter, devis, paiement, clôture) passent par des fonctions SQL qui vérifient qui agit et à quel moment.
- Un maalem ne peut pas valider son propre dossier. Les pièces d'identité sont dans un espace de stockage privé.

## Installation

### 1. Créer le projet Supabase
1. Créez un projet sur [supabase.com](https://supabase.com).
2. **SQL Editor > New query** : collez le contenu de `supabase/migrations/001_schema.sql` et cliquez sur **Run**.
3. **Authentication > Sign In / Providers > Phone** : activez la connexion par téléphone et branchez un fournisseur SMS (Twilio, MessageBird, Vonage ou Textlocal). Il faut un compte chez ce fournisseur.
   - Pour tester sans SMS : dans la même page, ajoutez des **numéros de test** avec un code fixe (ex. `212600000001` → `123456`).
4. **Project Settings > API** : copiez l'URL du projet et la clé `anon public`.

### 2. Lancer l'application en local
Il faut [Node.js](https://nodejs.org) 18 ou plus.

```bash
cp .env.example .env      # puis remplissez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY
npm install
npm run dev               # ouvre http://localhost:5173
```

### 3. Mettre en ligne sur Vercel
1. Envoyez ce dossier sur un dépôt GitHub.
2. Sur Vercel : **Add New > Project**, choisissez le dépôt (Vercel détecte Vite tout seul).
3. Dans **Environment Variables**, ajoutez `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` et `VITE_DIAGNOSTIC_FEE`, puis **Deploy**.

## Gestion par l'équipe (back-office provisoire)

Le fichier `supabase/admin.sql` contient les requêtes pour :
- se déclarer administrateur ;
- lister les maalems en attente et voir leurs pièces d'identité ;
- **valider ou refuser un maalem** ;
- lister et **confirmer les paiements** (un acompte confirmé débloque automatiquement l'intervention).

## Réglages

- `src/config.ts` : catégories et types de problèmes, villes, quartiers, créneaux, moyens de paiement.
- `.env` → `VITE_DIAGNOSTIC_FEE` : frais de diagnostic affichés au client (0 = diagnostic gratuit).
- Couleurs et polices : variables en haut de `src/styles.css`.

## Ce qui reste à faire

| Sujet | État | Ce qu'il faut |
|---|---|---|
| **Paiement par carte (CMI)** | Désactivé dans l'écran de paiement | Un contrat CMI (via la banque de la société). Ensuite : une fonction serveur (Supabase Edge Function) qui crée la transaction, reçoit le retour CMI et passe le paiement à `confirmed`. Activer `CARD_ENABLED` dans `src/pages/client/Paiement.tsx`. |
| **SMS** | Fonctionne dès qu'un fournisseur est branché dans Supabase | Compte Twilio (ou autre) |
| **Langues (darija, anglais)** | Interface en français uniquement | Ajouter une bibliothèque de traduction (ex. `react-i18next`) et les textes |
| **Back-office web** | Requêtes SQL dans `admin.sql` | Une page d'administration (validation CNI, paiements, litiges) |
| **Notifications** | Le suivi se met à jour en direct quand l'appli est ouverte | Notifications SMS ou push (nouvelle demande, devis reçu…) |
| **Messagerie client ↔ maalem** | Appel téléphonique direct | Une table de messages + écran de discussion |
| **Application mobile (stores)** | Application web, installable sur l'écran d'accueil | Capacitor ou React Native si besoin des stores |

## Structure

```
supabase/
  migrations/001_schema.sql   base de données, sécurité, fonctions métier
  admin.sql                   requêtes pour l'équipe
src/
  config.ts                   catégories, villes, quartiers, créneaux
  lib/                        connexion Supabase, session, formats
  components/                 icônes, en-têtes, navigation, frise de suivi
  pages/auth/                 connexion, code SMS, création du compte client
  pages/client/               accueil, demande, mes demandes, suivi, paiement
  pages/artisan/              inscription (identité, métier, dispos), attente, tableau de bord, fiche demande
```
