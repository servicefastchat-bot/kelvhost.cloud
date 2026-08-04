---
name: Paiement Kelvhost
description: Règle durable pour relier le checkout Whop à l’activation des domaines.
---

Le checkout Whop est hébergé et la confirmation serveur doit interroger Whop avant de créer ou d’activer les domaines. Un retour navigateur, un email ou un identifiant fourni par le client ne constitue pas une preuve de paiement.

**Why:** Un utilisateur peut falsifier les paramètres de redirection ou le statut local ; Whop doit rester la source de vérité du paiement.

**How to apply:** Toute évolution du checkout doit conserver une session serveur, vérifier le paiement associé à la configuration Whop, puis seulement effectuer les mutations métier.

Les plans dynamiques Whop limitent leur titre à 30 caractères.

**Why:** Whop refuse la création du checkout avec une erreur 400 si le titre dépasse cette limite.

**How to apply:** Garder un titre court et stable pour les plans créés à la volée ; placer le détail des domaines dans la description et les métadonnées.