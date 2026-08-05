# PRD — Salawati

**Product Requirements Document**
Version 1.0 · Août 2026 · Librairie Salawati, Casablanca

> Ce document dit **quoi** construire et **pourquoi**.
> Les choix techniques (framework, base de données, bibliothèques) relèvent de
> l'équipe de développement et ne figurent pas ici.

---

## 1. Problème

Une librairie-papeterie indépendante fait tourner son activité sur des outils qui
ne se parlent pas :

- Le stock est suivi sur un cahier ou un tableur, jamais à jour à la minute.
- La caisse ne sait pas ce que le site a vendu ; le site ne sait pas ce que la
  caisse a écoulé. Un livre vendu en magasin reste « disponible » en ligne.
- Les commandes fournisseurs partent au jugé — on découvre les ruptures quand un
  client les signale.
- Le gérant n'a aucune vue consolidée : pour savoir si le mois est bon, il faut
  additionner des tickets à la main.
- Pendant la rentrée scolaire, le pic d'activité rend tout cela ingérable.

**Conséquence chiffrée à corriger :** les ruptures non détectées et les
réassorts tardifs représentent la première cause de vente perdue.

---

## 2. Solution en une phrase

**Une application mobile unique qui permet à une librairie-papeterie de vendre en
magasin et en ligne, tout en pilotant son stock, ses clients, ses fournisseurs et
sa comptabilité — même sans connexion.**

---

## 3. Utilisateurs

| Rôle | Ce qu'il veut | Ce dont il a besoin |
|------|---------------|---------------------|
| **Client** | Trouver un livre, savoir s'il est en stock, l'acheter ou le réserver | Recherche rapide, disponibilité en temps réel, retrait en 1 h ou livraison |
| **Caissier** | Encaisser vite, sans faire attendre la file | Caisse tactile, scan code-barres, calcul du rendu monnaie |
| **Employé** | Réceptionner les livraisons, préparer les commandes | Entrées de stock guidées, liste de préparation |
| **Gérant** | Savoir si le magasin gagne de l'argent, éviter les ruptures | Tableau de bord, alertes de stock, rapports, commandes fournisseurs |
| **Administrateur** | Piloter plusieurs magasins et contrôler les accès | Multi-boutique, rôles et permissions, réglages, exports |

**Utilisateur prioritaire v1 :** le **gérant**. C'est lui qui achète l'outil et
c'est son problème (visibilité et ruptures) qui justifie le projet.

---

## 4. Objectifs mesurables

| Objectif | Indicateur | Cible v1 |
|----------|-----------|----------|
| Supprimer les ruptures non détectées | Ruptures signalées par un client avant l'équipe | 0 |
| Accélérer l'encaissement | Durée moyenne d'une vente en caisse | < 45 s |
| Rendre le stock fiable | Écart constaté à l'inventaire | < 2 % des références |
| Donner la visibilité au gérant | Temps pour connaître le CA du jour | < 5 s (1 écran) |
| Tenir le pic de rentrée | Ventes/jour absorbées sans ralentissement | 150 |
| Fonctionner en zone blanche | Écrans utilisables hors connexion | 100 % en consultation, 100 % en saisie |

---

## 5. Fonctionnalités

### Indispensable — v1

**Boutique (client)**
- Accueil : promotions, rayons, nouveautés, meilleures ventes, recommandations
- Navigation par rayon (10 catégories, 2 niveaux)
- Recherche par titre, auteur, ISBN, référence — avec filtres et tri
- Fiche produit : prix, remise, disponibilité, emplacement en rayon, avis
- Panier, choix du mode de retrait, code promo
- Commande en 3 étapes, 4 moyens de paiement
- Compte : commandes, factures, retours, réservations
- Favoris, liste de souhaits, comparateur
- Scan ISBN / code-barres

**Back-office**
- Tableau de bord temps réel : CA, marge, panier moyen, ruptures, commandes en attente
- Catalogue : création, édition, archivage, marges, seuils
- Stock : alertes, entrées, sorties, pertes, transferts, inventaire
- Commandes : pipeline avec changement d'état
- Caisse (POS) : grille tactile, ticket, encaissement, rendu monnaie
- Clients, fournisseurs, commandes fournisseurs, dépenses
- Employés, rôles et permissions
- Multi-magasins
- Rapports jour / semaine / mois / année

**Transverse**
- Mode hors ligne avec synchronisation au retour du réseau
- Thème clair et sombre
- Téléphone et tablette

### Important — v1.1

- Programme de fidélité étendu (parrainage, offres personnalisées)
- Notifications push réelles
- Impression thermique Bluetooth des tickets
- Sauvegarde cloud automatique
- Export comptable au format du logiciel du cabinet

### Plus tard — v2

- Recherche vocale
- Chat en direct avec un agent humain
- Espace scolaire : listes de fournitures par établissement
- Application client web (en plus du mobile)
- Marketplace : vendeurs tiers

---

## 6. Règles métier

### Prix et taxes
- Les montants sont stockés en **centimes** (entiers). Aucun calcul en décimal.
- **Livres : TVA 0 %** (exonération marocaine sur le livre).
- **Papeterie et fournitures : TVA 20 %**.
- Un prix barré n'est valide que s'il est **strictement supérieur** au prix de vente.
- La remise affichée est calculée, jamais saisie.

### Stock
- Trois états, **dérivés du stock**, jamais stockés :
  - `0` → **rupture**
  - `≤ seuil` → **stock faible**
  - `> seuil` → **en stock**
- Seuil d'alerte par défaut : **8** pour un livre, **15** pour une fourniture.
- Le panier ne peut jamais dépasser le stock réel.
- Toute variation de stock produit un **mouvement** horodaté, avec auteur et motif.
  Le stock et son journal ne peuvent pas diverger.
- Quantité de réassort suggérée = `(seuil × 3) − stock actuel`, minimum 10.

### Vente et livraison
- Trois modes : **livraison**, **click & collect** (prêt en 1 h), **achat en magasin**.
- **Livraison offerte à partir de 300 DH**, sinon 30 DH forfaitaires.
- Le paiement à la livraison n'est proposé **que** pour le mode livraison.
- Une réservation est tenue **48 h** au comptoir, puis expire automatiquement.
- Retour accepté **14 jours** après réception.

### Commandes
- Pipeline : `reçue → confirmée → en préparation → prête → expédiée → livrée`.
- Une commande ne peut avancer que d'un cran, jamais reculer.
- L'étape `expédiée` n'existe pas pour un retrait en magasin.
- Toute transition est journalisée avec l'auteur et l'horodatage.

### Fidélité
- **1 point pour 10 DH** dépensés.
- Niveaux : Bronze `0` · Argent `800` · Or `2 500` · Platine `5 000`.
- **100 points offerts** à l'inscription.
- Le programme ne s'applique **qu'aux clients**, jamais au personnel.

### Rôles et permissions
- Cinq rôles : administrateur, gérant, caissier, employé, client.
- Les permissions sont une **table de données**, pas des conditions dispersées
  dans le code. La matrice affichée au gérant est celle que le système applique.
- Un client qui atteint une URL du back-office est renvoyé vers la connexion.

### Hors ligne
- L'application démarre et reste utilisable **sans réseau**.
- Toute écriture est mise en **file d'attente locale** et rejouée au retour du réseau.
- L'utilisateur voit en permanence combien d'écritures sont en attente.

---

## 7. Parcours principaux

### A — Le client achète un livre

1. Ouvre l'app → voit les promotions et les rayons
2. Recherche « Le Petit Prince » ou scanne l'ISBN en magasin
3. Consulte la fiche : prix, disponibilité, emplacement en rayon
4. Ajoute au panier (sans quitter la liste)
5. Choisit livraison ou retrait en 1 h
6. Paie — carte, mobile, ou à la livraison
7. Reçoit une notification à chaque étape jusqu'à la livraison

### B — Le caissier encaisse

1. Ouvre la caisse
2. Scanne les articles ou les touche dans la grille
3. Vérifie le ticket
4. Choisit espèces → saisit le montant reçu → l'app affiche le rendu
5. Valide : le stock est décrémenté, le mouvement est journalisé, le ticket s'imprime

### C — Le gérant évite une rupture

1. Ouvre le tableau de bord → voit « 4 ruptures · 6 stock faible »
2. Touche l'alerte → arrive sur la liste, triée par urgence
3. Pour chaque article : saisit une entrée de stock, ou l'ajoute à un bon de commande
4. L'app propose la quantité et le fournisseur habituel
5. À réception, la commande fournisseur met le stock à jour en un tap

---

## 8. Hors périmètre — v1

Ce que l'application **ne fait pas**, et qui ne doit pas être discuté avant la v2 :

- **Pas de paiement réellement débité.** Le parcours est complet côté application,
  mais aucun prestataire bancaire n'est branché.
- **Pas de serveur.** Les données vivent sur l'appareil. La synchronisation
  multi-appareils est préparée dans l'architecture mais pas active.
- **Pas de notifications push distantes.** Le centre de notifications est local.
- **Pas de recherche vocale.** L'entrée existe dans l'interface, la reconnaissance
  n'est pas branchée.
- **Pas d'impression thermique réelle.** L'action est déclenchée, le pilote n'est
  pas connecté.
- **Pas d'application web pour le client.** Mobile uniquement.
- **Pas de gestion de la comptabilité complète.** Les dépenses sont saisies, mais
  l'app n'est pas un logiciel comptable et ne produit pas de liasse fiscale.
- **Pas de multi-langue.** Français uniquement — l'arabe est présent dans les
  contenus, pas dans l'interface.

---

## 9. Contraintes

- **Marché** : Maroc. Dirhams, TVA marocaine, villes et opérateurs locaux.
- **Langue d'interface** : français.
- **Plateformes** : iOS et Android, téléphone et tablette.
- **Réseau** : doit fonctionner en 3G instable et hors connexion.
- **Matériel** : doit tourner sur un Android d'entrée de gamme — c'est le
  téléphone du caissier, pas celui du gérant, qui fixe la barre.
- **Accessibilité** : contrastes conformes, cibles tactiles ≥ 44 pt, respect du
  réglage « réduire les animations », taille de texte ajustable.

---

## 10. Critères de réussite

La v1 est réussie si, après un mois d'usage réel :

- [ ] Le gérant n'a plus jamais appris une rupture par un client.
- [ ] Le caissier n'utilise plus l'ancienne caisse.
- [ ] Le stock affiché correspond au stock réel à ± 2 % lors de l'inventaire.
- [ ] Une vente en caisse prend moins de 45 secondes.
- [ ] L'équipe a continué à encaisser pendant une coupure réseau.
- [ ] Le gérant consulte le tableau de bord au moins une fois par jour.

Si les six cases ne sont pas cochées, la v2 ne commence pas : on corrige la v1.

---

## 11. Ce qui a été livré

**Application complète, données de démonstration embarquées.**

- 5 rôles · 3 magasins · 10 rayons · 52 références · 20 clients · 48 commandes
- 20 écrans client + back-office
- Mode hors ligne et file de synchronisation opérationnels
- Thème clair et sombre, téléphone et tablette
- 60 captures d'écran générées depuis l'application réelle

**Pour passer en production**, trois fonctions sont à brancher sur un vrai
serveur : l'authentification, le chargement du catalogue, et la file de
synchronisation. Le reste du code n'a pas à changer.

---

*Document vivant. Toute évolution du périmètre passe par une mise à jour de ce
fichier avant d'atteindre le code.*
