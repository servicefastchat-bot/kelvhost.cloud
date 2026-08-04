# Migration de l’API vers Laravel

Le frontend ne dépend pas d’Express directement. Il dépend du contrat `lib/api-spec/openapi.yaml`. Une API Laravel compatible doit conserver les mêmes préfixes et réponses.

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
