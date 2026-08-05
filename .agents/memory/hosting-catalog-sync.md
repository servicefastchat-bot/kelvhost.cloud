---
name: Catalogue d’hébergement
description: Règle durable pour ajouter des produits d’hébergement commandables.
---

Une offre d’hébergement n’est complète que si elle existe dans la source catalogue du serveur, dans le contrat OpenAPI généré et dans l’interface de catégories/cartes. Le checkout doit retrouver le même identifiant serveur afin de recalculer le prix côté backend.

**Why:** Le panier et Whop utilisent le catalogue API comme source de vérité ; une carte ajoutée uniquement dans le frontend ne peut pas être commandée de façon fiable.

**How to apply:** Pour chaque nouveau produit, ajouter l’identifiant, le prix, la catégorie et les caractéristiques côté API, modifier l’enum OpenAPI si nécessaire, lancer le codegen, puis vérifier le rendu et la réponse `/api/hosting/products`. Pour une durée promotionnelle, envoyer seulement le nombre de mois depuis le client ; le backend doit retrouver la remise dans le catalogue et recalculer le total. Les serveurs dédiés et Minecraft restent mensuels uniquement, sans options longues.