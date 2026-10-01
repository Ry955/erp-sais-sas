# Guide d'installation et d'utilisation — ERP SAIS SAS

---

## Sommaire

1. [Installation](#1-installation)
2. [Première connexion](#2-première-connexion)
3. [Rôles et accès](#3-rôles-et-accès)
4. [Articles](#4-articles)
5. [Stocks](#5-stocks)
6. [Transferts inter-dépôts](#6-transferts-inter-dépôts)
7. [Réceptions fournisseurs](#7-réceptions-fournisseurs)
8. [Inventaire](#8-inventaire)
9. [Point de vente (POS)](#9-point-de-vente-pos)
10. [Caisse](#10-caisse)
11. [Clients](#11-clients)
12. [Crédits](#12-crédits)
13. [Garanties](#13-garanties)
14. [Administration — Utilisateurs](#14-administration--utilisateurs)
15. [Administration — Référentiels](#15-administration--référentiels)

---

## 1. Installation

### Prérequis

| Logiciel | Version minimale | Rôle |
|---|---|---|
| Node.js | 20 | Exécution de l'application |
| MySQL | 8.0 | Base de données |
| Git | — | Récupérer le code source |

### Étapes

**1. Récupérer le code source**

```bash
git clone https://github.com/Ry955/erp-sais-sas.git
cd erp-sais-sas
npm install
```

**2. Créer la base de données MySQL**

```sql
CREATE DATABASE erp_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

**3. Configurer les variables d'environnement**

Copier `.env.example` en `.env` et remplir les valeurs :

```env
DATABASE_URL="mysql://USER:MOTDEPASSE@localhost:3306/erp_db?charset=utf8mb4"
NEXTAUTH_SECRET="chaine-aleatoire-longue-a-generer"
NEXTAUTH_URL="http://localhost:3000"
```

Générer `NEXTAUTH_SECRET` : `openssl rand -base64 32`

**4. Créer les tables et les données initiales**

```bash
npx prisma generate
npx prisma migrate deploy
npm run seed
```

**5. Créer le dossier de stockage des photos**

```bash
# Windows
mkdir public\uploads\articles

# Linux / macOS
mkdir -p public/uploads/articles
```

**6. Démarrer l'application**

```bash
# Développement
npm run dev

# Production
npm run build
npm run start
```

L'application est accessible sur **http://localhost:3000**

> **Compte admin par défaut :** `admin@erp.local` / `Admin@1234` — à changer immédiatement après la première connexion.

> **En production :** ajouter `AUTH_TRUST_HOST=true` et `AUTH_URL=https://votre-domaine.com` si l'application est derrière un reverse proxy.

---

## 2. Première connexion

1. Ouvrir l'application dans un navigateur.
2. Se connecter avec `admin@erp.local` / `Admin@1234`.
3. Le système redirige automatiquement vers la page de changement de mot de passe. Définir un nouveau mot de passe (minimum 8 caractères, une majuscule, un chiffre).
4. Aller dans **Administration → Utilisateurs** pour créer les comptes de l'équipe.

La connexion fonctionne avec l'adresse email **ou** le nom d'utilisateur. En cas d'oubli de mot de passe, un administrateur peut le réinitialiser depuis la liste des utilisateurs.

---

## 3. Rôles et accès

| Rôle | À attribuer à | Accès |
|---|---|---|
| `ADMIN` | Responsable informatique | Accès complet — tous les modules + gestion utilisateurs + référentiels + prix d'achat |
| `MANAGER` | Directeur, responsable de site | Tous les modules, validation des transferts et transferts de caisse. Voit les prix d'achat. Ne peut pas créer/supprimer des utilisateurs. |
| `WAREHOUSE` | Responsable entrepôt, magasinier | Articles (lecture), stocks, transferts, inventaires. Pas d'accès aux ventes ni à la caisse. |
| `CASHIER` | Caissier, vendeur | POS, caisse, clients, garanties, crédits (lecture). Ne voit pas les prix d'achat. |
| `VIEWER` | Direction, audit | Consultation uniquement — articles, stocks, transferts, dashboard. Aucune action d'écriture. |

> Les prix d'achat des articles sont réservés aux rôles `ADMIN` et `MANAGER`.

---

## 4. Articles

**Route :** `/articles`

### Créer un article

1. Aller dans **Articles → Nouvel article**.
2. Remplir : code article, désignation, catégorie, marque, famille, unité, prix d'achat, prix de vente.
3. Ajouter une photo (optionnel) — formats : JPG, PNG, WebP. Taille max : 5 Mo.
4. Ajouter des codes-barres (optionnel) — un article peut en avoir plusieurs.
5. Enregistrer.

### Modifier le prix

Ouvrir la fiche article → onglet **Prix**. L'historique des prix est conservé automatiquement.

### Import en masse (Excel / CSV)

1. Aller dans **Articles → Import**.
2. Colonnes attendues : `code`, `designation`, `salePrice`, `purchasePrice`, `category`, `brand`, `unit`.
3. Déposer le fichier et lancer l'import. Un rapport d'erreurs s'affiche ligne par ligne.

Si un article avec le même code existe déjà, il est mis à jour (pas créé en double).

### Supprimer un article

La suppression est logique : l'article n'apparaît plus dans les listes mais son historique de ventes est conservé. Seul l'`ADMIN` peut supprimer un article.

---

## 5. Stocks

**Route :** `/stocks`

| Indicateur | Signification |
|---|---|
| Physique | Quantité réellement présente dans le dépôt |
| Disponible | Physique moins les quantités réservées ou en transit sortant |
| En transit | Quantité en cours de transfert vers ce dépôt (pas encore reçue) |
| Réservé | Quantité bloquée par des commandes en attente |

**Alertes :** badge orange (Stock bas) si le disponible est sous le seuil minimum configuré. Badge rouge (Rupture) si le stock est à zéro.

**Mouvements :** fiche article → onglet **Mouvements** — liste complète des entrées, sorties, transferts et ajustements.

---

## 6. Transferts inter-dépôts

**Route :** `/transferts`

| Étape | Qui | Ce qui se passe |
|---|---|---|
| 1. Création (DRAFT) | WAREHOUSE, MANAGER, ADMIN | Saisie des articles et quantités, dépôts source et destination |
| 2. Validation (VALIDATED) | MANAGER, ADMIN | Notification envoyée à l'entrepôt source |
| 3. Expédition (SHIPPED) | WAREHOUSE, MANAGER, ADMIN | Stock source décrémenté. Bon de préparation imprimable. |
| 4. Réception (RECEIVED) | WAREHOUSE, MANAGER, ADMIN | Stock destination incrémenté. Transfert terminé. |

À l'étape Expédition, cliquer sur **Bon de préparation** pour imprimer le document avec les zones de signature (expéditeur + réceptionnaire).

> Un transfert ne peut pas être expédié si le stock disponible est insuffisant.

---

## 7. Réceptions fournisseurs

**Route :** `/achats/reception`

1. Aller dans **Achats → Nouvelle réception**.
2. Sélectionner le fournisseur et le dépôt de destination.
3. Ajouter les articles reçus avec les quantités et prix unitaires.
4. Valider — le stock est mis à jour immédiatement.
5. Imprimer le bon de réception (optionnel) pour signature livreur + réceptionnaire.

---

## 8. Inventaire

**Route :** `/inventaire`

1. Aller dans **Inventaire → Nouvel inventaire**.
2. Choisir le type : **Complet** (tous les articles du dépôt) ou **Tournant** (sélection d'articles).
3. Saisir les quantités comptées — le système affiche l'écart avec le stock théorique.
4. Valider — le stock est ajusté automatiquement et un mouvement d'ajustement est enregistré.
5. Imprimer la fiche d'inventaire si nécessaire.

> La validation d'un inventaire est définitive. Vérifier les quantités avant de valider.

---

## 9. Point de vente (POS)

**Route :** `/pos`

Une session de caisse doit être ouverte pour accéder au POS.

### Effectuer une vente

1. Rechercher un article par nom, code ou en scannant son code-barres.
2. Ajuster la quantité et appliquer une remise si nécessaire.
3. Associer un client (optionnel — requis pour les points fidélité ou un paiement en crédit).
4. Choisir le mode de paiement et valider.

### Modes de paiement

| Mode | Conditions |
|---|---|
| Espèces | Toujours disponible. Le système calcule la monnaie à rendre. |
| Carte bancaire | — |
| Chèque | — |
| Virement | — |
| Points fidélité | Client obligatoire. 1 point = 1 €. Le solde est vérifié avant la vente. |
| Crédit | Client obligatoire. 1 à 60 mensualités. Crée automatiquement un dossier crédit. |

> Les points fidélité s'accumulent automatiquement : 1 € dépensé = 1 point gagné (espèces, carte, chèque, virement).

---

## 10. Caisse

**Route :** `/caisse`

### Cycle d'une journée

| Moment | Action | Qui |
|---|---|---|
| Matin | Ouverture de session — saisir le fond de caisse de départ | CASHIER, MANAGER, ADMIN |
| Journée | Ventes au POS enregistrées dans la session | — |
| Fin de journée | Clôture — saisir le montant réel compté. L'écart est calculé automatiquement. | CASHIER, MANAGER, ADMIN |
| Après clôture | Transfert du montant vers le manager | CASHIER |

### Côté manager — valider un transfert

1. Aller dans **Caisse → transferts en attente**.
2. Vérifier le montant et valider (ou refuser avec une note).
3. Le caissier est notifié du résultat.

---

## 11. Clients

**Route :** `/clients`

### Créer un client

1. Aller dans **Clients → Nouveau client**.
2. Remplir : nom, prénom, téléphone, email, adresse.
3. Enregistrer — un code client (`CLI-XXXX`) et une carte fidélité sont générés automatiquement.

### Fiche client

- Total dépensé, solde des crédits en cours, points fidélité
- Historique complet des achats
- Dossiers crédits et garanties du client
- Transactions de points (gains et utilisations)

---

## 12. Crédits

**Route :** `/credits`

Un crédit peut être créé depuis le POS (paiement en plusieurs fois lors de la vente) ou depuis le module Crédits.

### Créer un dossier crédit

1. Sélectionner le client et le montant total.
2. Choisir le nombre de mensualités (1 à 60).
3. Le montant de chaque mensualité est calculé automatiquement (la dernière absorbe l'arrondi).

### Encaisser une mensualité

1. Ouvrir le dossier crédit depuis la liste ou la fiche client.
2. Cliquer sur **Payer** à côté de la mensualité concernée.
3. Confirmer le paiement.

Les crédits en retard affichent un badge **En retard**. Un filtre permet d'afficher uniquement les dossiers en retard.

---

## 13. Garanties

**Route :** `/garanties`

### Créer un certificat de garantie

1. Aller dans **Garanties → Nouvelle garantie**.
2. Sélectionner le client et l'article.
3. Saisir la durée de garantie en mois et le numéro de série du produit.
4. Enregistrer — un numéro de certificat est généré automatiquement.

Depuis la fiche garantie : **Télécharger PDF** ou **Imprimer** pour générer le certificat avec les zones de signature.

Badge de validité automatique : **Valide**, **Expire bientôt** (moins de 30 jours), **Expirée**.

---

## 14. Administration — Utilisateurs

**Route :** `/admin/utilisateurs` — accessible uniquement à l'`ADMIN`.

### Créer un utilisateur

1. Aller dans **Administration → Utilisateurs → Nouvel utilisateur**.
2. Remplir : nom, prénom, email, nom d'utilisateur, rôle.
3. Enregistrer — un mot de passe temporaire est généré. L'utilisateur doit le changer à la première connexion.

### Autres actions

- **Désactiver un compte** : l'utilisateur ne peut plus se connecter mais ses données sont conservées.
- **Réinitialiser le mot de passe** : génère un nouveau mot de passe temporaire.
- **Modifier le rôle** : pris en compte à la prochaine connexion de l'utilisateur.

---

## 15. Administration — Référentiels

**Route :** `/admin/referentiels` — accessible uniquement à l'`ADMIN`.

| Référentiel | Utilisé pour |
|---|---|
| Catégories | Classification des articles (ex : Électroménager, Informatique) |
| Marques | Marque des articles (ex : Samsung, LG) |
| Familles | Sous-classification des articles |
| Fournisseurs | Réceptions et achats |

Chaque modification est historisée : l'ancien nom est conservé pour ne pas altérer les données passées.
