# ERP System

Application de gestion commerciale complète — articles, stocks, point de vente, caisse, clients, crédits, garanties, transferts, réceptions et inventaire.

---

## Stack technique

| Couche | Technologie |
|---|---|
| Framework | Next.js 15 (App Router, Server Components) |
| Base de données | MySQL 8 |
| ORM | Prisma 5 (5.22) |
| Authentification | Auth.js v5 (NextAuth) — sessions JWT chiffrées |
| UI | Tailwind CSS v4 + shadcn/ui |
| Validation | Zod v4 |
| Tests | Vitest (4 tests unitaires sur schémas Zod) |
| Runtime | Node.js 20+ |

---

## Installation

### 1. Prérequis

- Node.js 20 ou supérieur
- MySQL 8 en local (ou accès à un serveur MySQL)
- Git

### 2. Cloner et installer

```bash
git clone <url-du-repo>
cd erp-client
npm install
```

### 3. Variables d'environnement

Copier `.env.example` en `.env` et remplir les valeurs :

```bash
cp .env.example .env
```

```env
DATABASE_URL="mysql://root:motdepasse@localhost:3306/erp_db"
NEXTAUTH_SECRET="générer avec : openssl rand -base64 32"
NEXTAUTH_URL="http://localhost:3000"
```

> `NEXTAUTH_SECRET` doit être une chaîne aléatoire longue. Ne jamais utiliser la valeur d'exemple en production.

### 4. Base de données

```bash
# Générer le client Prisma
npx prisma generate

# Créer toutes les tables (migration complète)
npx prisma migrate deploy

# Créer le dossier de stockage des photos
mkdir public\uploads\articles

# Peupler avec les données initiales
npm run seed
```

> **Base existante (créée avec `db push` pendant le développement) :** marquer la migration comme déjà appliquée sans la rejouer : `npx prisma migrate resolve --applied 20260628155748_init`. Cela synchronise l'historique de migrations sans toucher aux tables existantes.

Le seed crée un compte administrateur de démo :
- Email : `admin@erp.local`
- Mot de passe : `Admin@1234`

> **Important :** changer ce mot de passe immédiatement après la première connexion. Le seed contient des données de démonstration (articles, stock, sites Paris/Lyon) — ne pas l'exécuter en production sans l'adapter.

### 5. Lancer en développement

```bash
npm run dev
```

L'application est accessible sur `http://localhost:3000`.

---

## Rôles et permissions

L'application utilise 5 rôles hiérarchiques. Chaque utilisateur a un rôle unique.

| Rôle | Permissions |
|---|---|
| `ADMIN` | Accès complet — tous les modules + gestion utilisateurs + référentiels + prix d'achat |
| `MANAGER` | Tous les modules sauf création/suppression d'utilisateurs et suppression d'articles. Valide les transferts et les transferts de caisse. Voit les prix d'achat. |
| `WAREHOUSE` | Articles (lecture), stocks, transferts (créer/expédier/recevoir), inventaires, dashboard |
| `CASHIER` | Articles (lecture), stocks (lecture), POS, caisse (ouverture/fermeture), clients, garanties, crédits (lecture seule) |
| `VIEWER` | Articles (lecture), stocks (lecture), transferts (lecture), dashboard — aucune action d'écriture |

Les prix d'achat des articles sont réservés aux rôles `ADMIN` et `MANAGER`. Les rôles `WAREHOUSE`, `CASHIER` et `VIEWER` ne peuvent pas les consulter.

> La matrice complète des 35 permissions est définie dans `src/lib/permissions.ts`. Pour ajouter un nouveau module, modifier les 3 fichiers suivants : `src/lib/permissions.ts` (permissions), `src/middleware.ts` (protection des routes), `src/components/layout/sidebar.tsx` (liens de navigation).

---

## Modules

### Articles `/articles`
Catalogue produits avec CRUD complet, photos, codes-barres, catégories, prix d'achat/vente. Import en masse via fichier Excel ou CSV.

### Stocks `/stocks`
Niveaux de stock par dépôt avec alertes stock bas et rupture. Chaque mouvement (entrée, sortie, transfert) est tracé.

### Transferts `/transferts`
Workflow de transfert inter-dépôts : création → validation (manager) → expédition → réception. Génère un **bon de préparation imprimable** avec zones de double signature.

### Réceptions `/achats/reception`
Réception de commandes fournisseur avec entrée automatique en stock. Génère un **bon de réception imprimable** avec zones de signature livreur + réceptionnaire.

### Point de vente `/pos`
Caisse avec recherche article par code-barre ou nom, gestion du panier, association client, calcul de monnaie rendue. Modes de paiement : espèces, carte, chèque, virement, points fidélité, crédit (en plusieurs fois).

### Caisse `/caisse`
Session de caisse (ouverture/clôture), suivi des ventes de la journée, transfert du montant vers le manager. Le manager valide ou refuse le transfert.

### Clients `/clients`
Fiche client complète : informations, statistiques (total dépensé, solde crédit dû), historique achats, crédits en cours, garanties, carte fidélité avec transactions.

### Crédits `/credits`
Gestion des ventes à crédit : mensualités, barre de progression, alerte retard, paiement d'échéance depuis la fiche client ou la fiche crédit.

### Garanties `/garanties`
Certificats de garantie avec numéro de série auto-généré, badge de validité (Valide / Expire bientôt / Expirée), téléchargement PDF et impression avec zones de signature.

### Inventaire `/inventaire`
Inventaires complets ou tournants avec saisie des quantités réelles, calcul automatique des écarts, ajustement du stock à la validation. Fiche d'inventaire imprimable.

### Notifications
Cloche en haut à droite, mise à jour toutes les 30 secondes. Les notifications sont cliquables et redirigent directement vers la page concernée (transfert à valider, réception reçue, transfert de caisse). Marquées lues au clic.

---

## Structure du projet

```
src/
├── app/
│   ├── (erp)/          # Toutes les pages de l'application (layout protégé)
│   │   ├── articles/
│   │   ├── stocks/
│   │   ├── transferts/
│   │   ├── achats/
│   │   ├── clients/
│   │   ├── credits/
│   │   ├── garanties/
│   │   ├── inventaire/
│   │   ├── pos/
│   │   ├── caisse/
│   │   └── ...
│   ├── api/            # Routes API REST (auth, articles, notifications...)
│   └── (auth)/         # Pages login/logout
├── components/
│   ├── layout/         # Header, sidebar, notification bell
│   └── ui/             # Composants shadcn/ui
├── lib/
│   ├── permissions.ts        # Matrice RBAC statique (35 permissions × 5 rôles)
│   ├── require-permission.ts # Guard server-side — re-vérifie en base de données
│   ├── audit.ts              # writeAuditLog() — échoue silencieusement
│   ├── system-user.ts        # getSystemUserId() — compte system@erp.local
│   └── prisma.ts             # Instance Prisma singleton
├── services/           # Logique métier (une fonction = un service)
├── schemas/            # Schémas de validation Zod
├── types/              # Augmentation de types next-auth
└── middleware.ts       # Protection des routes (lecture JWT — peut être à jour de 8h)
prisma/
├── schema.prisma       # Schéma de base de données
├── migrations/         # Historique des migrations
└── seed.ts             # Données initiales
```

---

## Sécurité

- **3 couches de protection** : middleware Next.js → layout ERP → `requirePermission()` avec re-vérification en base
- **Sessions JWT chiffrées** (JWE AES-256) via Auth.js
- **RBAC strict** : chaque route et chaque action vérifie le rôle depuis la base de données, jamais uniquement depuis le token
- **Validation des entrées** : toutes les données passent par Zod avant d'atteindre la base

---

## Scripts utiles

```bash
npm run dev              # Serveur de développement
npm run build            # Build production
npm run start            # Serveur production
npm run seed             # Peupler la base de données (données de démo)
npm run test             # Tests unitaires Vitest (4 tests sur schémas Zod)
npx prisma migrate deploy  # Appliquer les migrations en production
npx prisma studio        # Interface visuelle base de données
npx prisma generate      # Régénérer le client Prisma après un changement de schéma
```

---

## Déploiement production

Variables d'environnement supplémentaires requises en production :

```env
AUTH_SECRET="<chaîne aléatoire — openssl rand -base64 32>"
AUTH_URL="https://votre-domaine.com"
AUTH_TRUST_HOST=true   # obligatoire derrière un reverse proxy
```

> Auth.js v5 lit `AUTH_SECRET` (pas `NEXTAUTH_SECRET`) et `AUTH_URL` (pas `NEXTAUTH_URL`). Les deux variantes fonctionnent dans ce projet mais `AUTH_*` est la forme officielle.

**Photos articles :** `public/uploads/articles/` fonctionne en développement mais les fichiers uploadés après le build ne sont pas servis par `next start`. Passer à un stockage externe (S3, Cloudinary, MinIO) en production en remplaçant la route `/api/upload`.

**Build :**
```bash
npm run build
npm run start
```

---

## Données système critiques

Ces éléments ne doivent jamais être supprimés ou modifiés manuellement :

| Élément | Valeur | Rôle |
|---|---|---|
| Compte système | `system@erp.local` | Utilisé par `getSystemUserId()` pour les réceptions sans utilisateur. Suppression = crash. |
| Format référence vente | `VNT-YYYYMMDD-XXXXXX` | Généré automatiquement, unique en base |
| Format référence crédit | `CRD-…` | Idem |
| Format code client | `CLI-XXXX` | Auto-incrémenté |
| Format carte fidélité | `FID-…` | Auto-généré |

---

## Backlog — fonctionnalités prévues non livrées

| Fonctionnalité | État | Effort estimé |
|---|---|---|
| **Compte bancaire après validation transfert de caisse** | Aucun modèle. `CashTransfer` s'arrête à VALIDATED. | Modèle Prisma (`BankAccount`, `BankDeposit`) + migration + service + UI dans `/caisse` + référentiel admin |
| **Paiement partiel d'une mensualité de crédit** | `CreditInstallment.paidAmount` existe mais `payInstallment()` impose le montant exact. L'enum `InstallmentStatus` n'a pas de valeur `PARTIAL`. | Modifier le schéma Prisma + migration + service `credit.service.ts` + UI |
| **Import de photos depuis Excel** | `Article.photoUrl` existe. SheetJS CE (version npm) ne lit pas les images intégrées. | Nouvelle route `/api/articles/import-photos` ou remplacement de SheetJS par `exceljs` |
| **Colonne "solde crédits" sur la liste clients** | La fiche client affiche déjà le solde. La liste `/clients` n'a pas cette colonne. | Ajouter un `groupBy` dans `listCustomers()` + colonne dans le tableau |

---

## Notes de passation

- **Migration** : `prisma/migrations/20260628155748_init/migration.sql` contient le schéma complet (toutes les tables). Sur une base neuve : `npx prisma migrate deploy`. Sur une base existante créée pendant le développement avec `db push` : `npx prisma migrate resolve --applied 20260628155748_init`.
- **Compte `system@erp.local`** : compte système pour les opérations automatiques, ne peut pas s'authentifier, ne jamais le supprimer.
- **Table `AuditLog`** : immuable par convention (aucun trigger SQL). Les échecs d'écriture sont silencieux (try/catch sans rethrow).
- **Encodage base de données** : ajouter `?charset=utf8mb4` à `DATABASE_URL` si des caractères spéciaux s'affichent mal.
- **Schéma Prisma** : contient des modèles sans interface (`Promotion`, `Pack`, `ReturnOrder`, `ArticleVariant`, `UserLocationAccess`). Ces modèles sont hérités du cahier des charges initial, non développés.
- **RBAC triple** : les règles d'accès existent en 3 endroits (`middleware.ts`, `sidebar.tsx`, `permissions.ts`). Modifier les 3 pour chaque changement de rôle.
- **Dossier uploads** : `public/uploads/articles/` doit exister avant le premier upload (créé à l'installation, non suivi par git).
