---
name: Identité Clerk Backend
description: Particularité du tenant Clerk géré pour les contrôles d’identité serveur.
---

Pour ce tenant géré, `users.getUser()` peut rejeter un identifiant provenant de l’objet d’authentification même lorsque la session est valide. La résolution serveur de l’utilisateur par adresse via `users.getUserList({ emailAddress })`, suivie d’une comparaison avec les sujets d’identité du JWT, est plus fiable.

**Why:** Les routes privées reconnaissaient correctement la session, mais la recherche directe de l’utilisateur échouait avec « A valid resource ID is required. » ; une autorisation admin fondée uniquement sur le navigateur aurait été incorrecte.

**How to apply:** Garder l’autorisation côté API, comparer l’utilisateur trouvé par l’adresse administrateur aux identités vérifiées du JWT, et ne jamais journaliser les valeurs complètes d’identifiants, de cookies ou de tokens.