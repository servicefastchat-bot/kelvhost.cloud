# Déploiement Kelvhost

Kelvhost est organisé en deux services indépendants :

- **Frontend React/Vite** : `artifacts/kelvhost`
- **API Express + PostgreSQL** : `artifacts/api-server`

Cette séparation permet d’utiliser Vercel pour le frontend et Laravel, un VPS ou un autre hébergeur pour l’API sans modifier le panier, Clerk ou les contrats OpenAPI.

## Option Vercel

Le dépôt contient `vercel.json` et `api/[...path].ts`. Vercel publie le frontend statique et relaie les appels `/api/*` vers l’API configurée côté serveur. Ce proxy est important lorsque le frontend et l’API sont sur des domaines différents : il conserve les cookies Clerk côté navigateur et évite de dépendre d’un cookie cross-domain.

```bash
pnpm install --frozen-lockfile
pnpm --filter @workspace/kelvhost run build
```

Le fichier `vercel.json` injecte automatiquement `PORT=4173` et `BASE_PATH=/` pendant le build.

Variables Vercel à renseigner :

```text
VITE_CLERK_PUBLISHABLE_KEY
VITE_CLERK_PROXY_URL       # URL publique du frontend + /api/__clerk
API_ORIGIN                 # URL HTTPS de l’API Laravel, Express ou VPS, sans slash final
CLERK_SECRET_KEY            # secret serveur Vercel, jamais préfixé par VITE_
```

Exemple :

```text
API_ORIGIN=https://api.example.com
VITE_CLERK_PROXY_URL=https://app.example.com/api/__clerk
```

En production Vercel, laissez `VITE_API_URL` vide : le client utilise les routes relatives `/api`. Le handler `api/[...path].ts` relaie les routes métier vers `API_ORIGIN` et traite séparément `/api/__clerk` vers Clerk avec `CLERK_SECRET_KEY`. Il transmet les cookies Clerk, les en-têtes d’autorisation éventuels, les corps JSON, les réponses PDF et les en-têtes `Set-Cookie`.

`VITE_API_URL` reste disponible pour un déploiement direct ou un reverse proxy déjà configuré, mais il doit alors pointer vers une API qui accepte réellement le mode d’authentification choisi. Pour le couple Vercel + Laravel, préférez `API_ORIGIN` et les routes relatives.

## API séparée

L’API nécessite :

- Node.js 20+ ;
- PostgreSQL ;
- les secrets Clerk ;
- `PUBLIC_APP_URL` ;
- `CORS_ORIGINS` ;
- les variables Whop ;
- `ADMIN_EMAIL`.

Commandes :

```bash
pnpm install --frozen-lockfile
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run build
node artifacts/api-server/dist/index.mjs
```

L’API écoute sur `PORT` et expose son contrôle de santé sur `/api/healthz`.

Sur Replit, l’API peut utiliser le connecteur Whop déjà installé. Sur Laravel, un VPS ou un autre hébergeur, renseigner `WHOP_API_KEY` côté serveur ; cette clé ne doit jamais être exposée dans une variable `VITE_*`.

## Option Laravel

Deux chemins sont supportés :

1. **Laravel comme hébergeur du frontend** : construire `artifacts/kelvhost`, copier `dist/public` dans `public/`, configurer le fallback SPA vers `index.html`, et garder l’API sous `/api` ou définir `VITE_API_URL` avant le build.
2. **Laravel comme remplacement de l’API derrière Vercel** : définir `API_ORIGIN=https://api.example.com` dans Vercel, garder `VITE_API_URL` vide et suivre `docs/LARAVEL_MIGRATION.md`. Le fichier source est `lib/api-spec/openapi.yaml`, ce qui permet de recréer les contrôleurs, validateurs, ressources JSON et middleware d’autorisation sans changer le frontend.
3. **Déploiement direct Laravel + Vite** : utiliser le même domaine pour le frontend et `/api`, afin que les cookies Clerk restent first-party. Si l’API est sur un autre domaine, configurer explicitement le proxy Clerk et le CORS avant de définir `VITE_API_URL`.

Laravel ne doit pas recevoir les secrets Whop ou Clerk dans le code frontend. Ils restent dans les variables d’environnement du serveur.
