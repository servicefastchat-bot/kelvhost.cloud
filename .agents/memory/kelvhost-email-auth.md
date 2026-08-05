---
name: E-mails Kelvhost
description: Séparation entre les e-mails Clerk et les notifications métier.
---

Clerk géré par Replit est la source de vérité pour les e-mails de connexion, inscription, vérification d’adresse, récupération de mot de passe et événements de sécurité. Les confirmations de commande, factures et notifications support nécessitent un fournisseur transactionnel séparé, comme Resend ou SendGrid, connecté au workspace.

**Why:** Les e-mails d’identité et de sécurité doivent rester dans le parcours Clerk ; tenter de les reproduire côté API créerait des risques de sécurité et des doublons. Le fournisseur métier n’a pas été connecté, donc aucun envoi métier ne doit être simulé.

**How to apply:** Ne jamais demander ou afficher une clé SMTP/API manuellement. Lorsqu’un fournisseur est connecté, brancher les événements métier côté serveur avec des envois idempotents ; sinon conserver un état explicite « non configuré ».