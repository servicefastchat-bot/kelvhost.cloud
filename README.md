# Kelvhost

Plateforme française d’hébergement web avec catalogue de domaines, services VPS,
Minecraft, Pterodactyl et serveurs dédiés. Le projet comprend une vitrine React,
une API Express, un contrat OpenAPI et un espace client protégé par Clerk.

## Fonctionnalités

- Recherche et panier mixte domaines + hébergement
- Checkout Whop vérifié côté serveur
- Authentification et comptes clients Clerk
- Catalogue VPS KVM, Bot Python, Pterodactyl, Minecraft et serveurs dédiés
- Portail client pour les services, domaines, tickets et factures
- Panel administrateur protégé côté serveur
- Compatibilité avec une API Laravel séparée via OpenAPI et proxy Vercel

## Stack

- React, Vite et TypeScript
- Express 5 et PostgreSQL avec Drizzle ORM
- pnpm workspaces
- Zod et Orval pour la validation et le code généré
- Clerk pour l’identité
- Whop pour le paiement

## Démarrage local

Prérequis : Node.js 20 ou supérieur, pnpm et PostgreSQL.

```bash
pnpm install
cp .env.example .env
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run dev
pnpm --filter @workspace/kelvhost run dev
```

Renseignez les variables de `.env` avant de démarrer l’API. Les clés Clerk,
Whop, la chaîne PostgreSQL et le secret de session doivent rester côté serveur.
Ne placez jamais une clé secrète dans une variable `VITE_*`.

## Scripts utiles

```bash
pnpm run typecheck
pnpm run build
pnpm --filter @workspace/api-spec run codegen
```

Le frontend et l’API sont séparés :

- frontend : `artifacts/kelvhost`
- API : `artifacts/api-server`
- schéma PostgreSQL : `lib/db`
- contrat OpenAPI : `lib/api-spec/openapi.yaml`

Pour le déploiement Vercel, consultez
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md). Pour une migration vers Laravel,
consultez [`docs/LARAVEL_MIGRATION.md`](docs/LARAVEL_MIGRATION.md).

### Vercel en version simple

Le projet Vercel du frontend doit utiliser la racine du dépôt (`/`), pas
`artifacts/api-server`. La configuration `vercel.json` construit alors
`artifacts/kelvhost/dist/public`. L’API Express reste un service séparé et son
URL doit être renseignée dans `API_ORIGIN`.

Dans les réglages du projet Vercel, utilisez donc :

- **Root Directory** : `/` (racine du dépôt) ;
- **Build Command** : `PORT=4173 BASE_PATH=/ pnpm --filter @workspace/kelvhost run build && rm -rf public && cp -R artifacts/kelvhost/dist/public public` ;
- **Output Directory** : `public` ;
- **Framework Preset** : `Other` ou configuration définie par `vercel.json`.

Si le Root Directory est `artifacts/kelvhost`, Vercel ne lit pas la
configuration racine du monorepo. Remettez impérativement le Root Directory à
`/` : la configuration racine construit le package frontend puis crée
explicitement `public/`, ce qui évite l’erreur « No Output Directory named
public ».

Ne choisissez jamais `artifacts/api-server` comme Root Directory pour le
frontend : ce dossier contient uniquement l’API Express.

## Sécurité

Les données privées, paiements, activations et actions administrateur sont
validés côté serveur. Les fichiers `.env` sont ignorés par Git ; seul
`.env.example` est destiné à être versionné. Si vous trouvez une vulnérabilité,
merci de ne pas publier de secret ou d’exploit dans une issue publique.

## Licence

Ce projet est distribué sous licence MIT. Voir le fichier [LICENSE](LICENSE).