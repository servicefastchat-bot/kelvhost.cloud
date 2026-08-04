---
name: Accès administrateur Kelvhost
description: Règle durable de séparation entre comptes clients et compte administrateur.
---

Le panel administrateur Kelvhost repose sur la session Clerk vérifiée côté serveur et sur l’adresse principale configurée comme administrateur. Le mot de passe reste exclusivement géré par Clerk ; il ne doit jamais être copié dans le code, PostgreSQL ou une variable applicative.

**Why:** Le même système de connexion sert aux clients et à l’administrateur, mais l’accès admin doit rester impossible à usurper depuis l’interface ou une requête fabriquée.

**How to apply:** Conserver le contrôle côté API pour chaque route `/admin`. Pour changer l’administrateur, modifier l’adresse configurée et créer/administrer le compte depuis l’Auth pane Clerk, sans ajouter de secret local.