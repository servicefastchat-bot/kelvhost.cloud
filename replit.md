# Kelvhost

Plateforme française pour rechercher et acheter des domaines, activer des services VPS/Python, gérer le DNS, recevoir du support et télécharger ses factures.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — API Express
- `pnpm --filter @workspace/kelvhost run dev` — frontend Vite
- `pnpm run typecheck` — typecheck complet
- `pnpm run build` — typecheck + build
- `pnpm --filter @workspace/api-spec run codegen` — régénérer les clients depuis OpenAPI
- `pnpm --filter @workspace/db run push` — appliquer le schéma PostgreSQL en développement
- Voir `.env.example`, `docs/DEPLOYMENT.md` et `docs/LARAVEL_MIGRATION.md`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- Frontend : `artifacts/kelvhost/src/App.tsx`
- API : `artifacts/api-server/src`
- Schéma DB : `lib/db/src/schema`
- Contrat API : `lib/api-spec/openapi.yaml`
- Déploiement : `vercel.json` et `docs/DEPLOYMENT.md`

## Architecture decisions

- Whop reste la source de vérité : aucune activation métier depuis le seul retour navigateur.
- L’adresse admin `kyliansantos1318@gmail.com` est configurée par `ADMIN_EMAIL` et vérifiée côté serveur avec Clerk.
- `VITE_API_URL` permet de séparer le frontend et l’API ; sans cette variable, les appels utilisent `/api`.
- Le contrat OpenAPI est la frontière de compatibilité pour une future API Laravel.

## Product

Recherche et achat de domaines, panier mixte domaine/hébergement, checkout Whop, espace client Clerk, DNS, WHOIS, VPS KVM, offre Python gratuite, tickets support, factures PDF et panel administrateur.

## User preferences

L’administrateur actuel est `kyliansantos1318@gmail.com`. Son mot de passe est géré uniquement dans Clerk.

## Gotchas

- Les builds Vite manuels nécessitent `PORT` et `BASE_PATH`.
- Pour Vercel + API Laravel séparée, définir `API_ORIGIN` côté Vercel et laisser `VITE_API_URL` vide afin d’utiliser le proxy `/api` first-party ; définir `VITE_CLERK_PROXY_URL` vers `/api/__clerk` et `CLERK_SECRET_KEY` côté serveur. Pour un accès API direct, utiliser `VITE_API_URL`, `PUBLIC_APP_URL` et `CORS_ORIGINS`.
- Ne jamais afficher ni stocker de secrets dans le dépôt.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
