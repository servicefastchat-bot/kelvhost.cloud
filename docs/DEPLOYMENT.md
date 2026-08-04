# Déploiement Kelvhost

Kelvhost est organisé en deux services indépendants :

- **Frontend React/Vite** : `artifacts/kelvhost`
- **API Express + PostgreSQL** : `artifacts/api-server`

Cette séparation permet d’utiliser Vercel pour le frontend et Laravel, un VPS ou un autre hébergeur pour l’API sans modifier le panier, Clerk ou les contrats OpenAPI.

## Option Vercel

Le dépôt contient déjà `vercel.json`. Il publie le frontend statique avec :

```bash
pnpm install --frozen-lockfile
pnpm --filter @workspace/kelvhost run build
```

Le fichier `vercel.json` injecte automatiquement `PORT=4173` et `BASE_PATH=/` pendant le build.

Variables Vercel à renseigner :

```text
VITE_CLERK_PUBLISHABLE_KEY
VITE_CLERK_PROXY_URL       # URL de l’API + /api/__clerk si l’API est séparée
VITE_API_URL               # URL HTTPS de l’API, sans slash final
```

Exemple :

```text
VITE_API_URL=https://api.example.com
VITE_CLERK_PROXY_URL=https://api.example.com/api/__clerk
```

Quand `VITE_API_URL` est défini, le frontend envoie automatiquement le jeton Clerk à l’API distante. Quand il est vide, les appels restent relatifs à `/api`, ce qui convient à un reverse proxy ou à un déploiement sur le même domaine.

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

1. **Laravel comme hébergeur du frontend** : construire `artifacts/kelvhost`, copier `dist/public` dans `public/`, configurer le fallback SPA vers `index.html`, et définir `VITE_API_URL` vers l’API Express ou Laravel.
2. **Laravel comme remplacement de l’API** : suivre `docs/LARAVEL_MIGRATION.md`. Le fichier source est `lib/api-spec/openapi.yaml`, ce qui permet de recréer les contrôleurs, validateurs, ressources JSON et middleware d’autorisation sans changer le frontend.

Laravel ne doit pas recevoir les secrets Whop ou Clerk dans le code frontend. Ils restent dans les variables d’environnement du serveur.
