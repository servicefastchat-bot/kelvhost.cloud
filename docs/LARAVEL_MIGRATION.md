# Migration de l’API vers Laravel

Le frontend ne dépend pas d’Express directement. Il dépend du contrat `lib/api-spec/openapi.yaml`. Une API Laravel compatible doit conserver les mêmes préfixes et réponses.

## Architecture recommandée avec Vercel

Pour un frontend Vercel et une API Laravel séparée, utiliser le proxy serveur `api/[...path].ts` du dépôt :

```text
Navigateur -> Vercel /api/* -> API_ORIGIN/api/*
```

Configurer `API_ORIGIN` dans Vercel et laisser `VITE_API_URL` vide. Les requêtes du navigateur restent ainsi first-party pour les cookies Clerk. Le proxy doit transmettre `Cookie`, `Authorization`, `Content-Type`, les corps de requête, les réponses binaires PDF et `Set-Cookie`.

Si Laravel est servi directement sous le même domaine, le proxy Vercel n’est pas nécessaire. Dans tous les cas, ne jamais mettre `CLERK_SECRET_KEY`, `WHOP_API_KEY` ou une clé privée dans une variable `VITE_*`.

## Routes principales

```text
GET    /api/healthz
GET    /api/domains/search?q=...
GET    /api/hosting/products
POST   /api/checkout
GET    /api/checkout/{checkoutId}/status
GET    /api/domains
PATCH  /api/domains/{domainId}/whois
GET    /api/domains/{domainId}/dns
POST   /api/domains/{domainId}/dns
DELETE /api/domains/{domainId}/dns/{recordId}
GET    /api/hosting/services
GET    /api/tickets
POST   /api/tickets
GET    /api/tickets/{ticketId}
PATCH  /api/tickets/{ticketId}
POST   /api/tickets/{ticketId}/messages
GET    /api/invoices
GET    /api/invoices/{invoiceId}.pdf
GET    /api/admin/overview
PATCH  /api/admin/tickets/{ticketId}
```

## Modèle de données minimal

Les tables existantes sont définies dans `lib/db/src/schema` :

- `domains`
- `dns_records`
- `hosting_services`
- `tickets`
- `ticket_messages`
- `checkout_sessions`
- `invoices`

Conserver les identifiants Clerk dans `user_id`. Ne jamais faire confiance à un `user_id` envoyé par le navigateur : Laravel doit le récupérer depuis le jeton Clerk validé côté serveur.

## Authentification Laravel

Toutes les routes privées doivent valider l’identité Clerk côté serveur avant d’appeler le contrôleur. Le middleware Laravel doit :

1. récupérer la session Clerk transmise par le cookie first-party ou le bearer token ;
2. vérifier la signature et l’expiration auprès de Clerk ;
3. utiliser le `sub`/identifiant utilisateur vérifié pour `user_id` ;
4. refuser un `user_id` fourni dans le JSON ;
5. retourner `401` en JSON, sans redirection HTML vers une page de connexion.

Le chemin `/api/__clerk` est traité directement par le handler Vercel et relayé vers Clerk avec `CLERK_SECRET_KEY`. Laravel ne doit donc pas l’implémenter ni le traiter comme une route métier. Si le frontend est servi directement par Laravel, il faut alors reproduire le proxy Clerk existant avec les mêmes en-têtes et la même réécriture de chemin.

## Paiement

Le checkout doit :

1. recalculer les prix côté serveur ;
2. créer une session Whop ;
3. enregistrer la session et son `user_id` ;
4. vérifier le paiement auprès de Whop ;
5. seulement ensuite activer le domaine ou le service et créer la facture.

Un retour navigateur réussi ne constitue pas une preuve de paiement.

## Autorisation admin

Le compte administrateur actuel est `kyliansantos1318@gmail.com`. Laravel doit appliquer la même règle côté serveur, idéalement avec un middleware `EnsureAdmin`, et comparer l’adresse principale de l’identité Clerk vérifiée avec `ADMIN_EMAIL`.

Le mot de passe doit rester exclusivement dans Clerk. Il ne doit pas être migré dans Laravel ou PostgreSQL.

## Héberger le frontend dans Laravel

Le frontend peut aussi être servi comme application statique par Laravel :

```bash
PORT=4173 BASE_PATH=/ pnpm --filter @workspace/kelvhost run build
cp -R artifacts/kelvhost/dist/public/. public/
```

Configurez ensuite le fallback SPA vers `public/index.html` et définissez `VITE_API_URL` avant le build vers l’URL HTTPS de l’API.

### Contrat HTTP à respecter

- Préfixe API : `/api`.
- JSON UTF-8 pour les réponses métier.
- `204` sans corps pour la suppression DNS.
- `Content-Type: application/pdf` pour les factures.
- Codes `401`, `403`, `404` et `422` retournés en JSON.
- CORS avec `Access-Control-Allow-Credentials: true` uniquement si l’API est appelée directement depuis un autre domaine.
- Répondre aux requêtes `OPTIONS` avant les routes authentifiées.
