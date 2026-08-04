---
name: Initialisation Clerk côté client
description: Le client API Kelvhost utilise un getter de jeton Clerk partagé pour authentifier les requêtes privées.
---

Le pont entre Clerk et le client API doit enregistrer le getter `getToken` avant de rendre les pages qui déclenchent des requêtes privées. Le montage anticipé d’une page protégée peut sinon lancer une requête sans jeton et afficher un faux refus d’accès.

**Why:** L’écran administrateur pouvait apparaître comme refusé alors que l’adresse principale Clerk était correcte, simplement parce que la requête de statistiques partait avant l’installation du getter.

**How to apply:** Garder le provider de requêtes derrière l’état d’initialisation du pont Clerk, et conserver la vérification d’autorisation côté serveur comme source de vérité.