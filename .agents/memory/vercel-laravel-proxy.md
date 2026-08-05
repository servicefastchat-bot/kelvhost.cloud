---
name: Proxy Vercel Laravel
description: Architecture de transport et d’authentification pour un frontend Vercel avec API Laravel séparée
---

Le frontend Vercel doit utiliser des appels relatifs `/api`. Le handler Vercel relaie les routes métier vers `API_ORIGIN`, mais traite `/api/__clerk` séparément vers Clerk avec `CLERK_SECRET_KEY`.

**Why:** Un catch-all qui relaie aussi `/api/__clerk` vers Laravel casse le proxy Clerk prévu et rend les sessions dépendantes d’une réimplémentation côté Laravel.

**How to apply:** Garder `VITE_API_URL` vide dans ce mode, conserver `VITE_CLERK_PROXY_URL` sur l’URL Vercel `/api/__clerk`, et ne jamais exposer `CLERK_SECRET_KEY` dans une variable `VITE_*`.