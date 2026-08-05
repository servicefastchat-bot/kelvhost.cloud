---
name: Console admin Kelvhost
description: Règles de sécurité et d’architecture pour les opérations administrateur.
---

La console admin doit rester une interface d’exploitation connectée à des mutations API protégées par `requireAdmin`. Le lien de navigation peut être visible pour une session connectée, mais les listes et actions admin restent contrôlées côté serveur. Les services livrés doivent toujours reprendre un produit du catalogue API.

**Why:** L’identité administrateur et les droits ne doivent pas être forgeables dans le navigateur, et un service livré manuellement doit conserver les mêmes identifiants, prix et caractéristiques que le checkout.

**How to apply:** Toute nouvelle action admin doit avoir une route dédiée avec validation Zod/OpenAPI, vérification `requireAdmin`, mutation serveur et rafraîchissement de l’overview après succès. Ne pas conditionner la visibilité du lien admin à un email lu uniquement dans le navigateur.