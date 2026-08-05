---
name: Vercel multi-racines
description: Déploiement Vercel du monorepo lorsque le projet utilise la racine ou un artefact comme Root Directory.
---

Le monorepo doit conserver une configuration Vercel à la racine et une
configuration locale pour chaque artefact susceptible d’être utilisé comme
Root Directory. Le frontend publie ses fichiers statiques ; l’API Express
doit exposer des entrées serverless et ne doit jamais être traitée comme un
site statique.

**Why:** Le projet Vercel existant pointait sur l’artefact API et échouait en
cherchant un dossier `public` après le build.

**How to apply:** Quand plusieurs projets Vercel existent, vérifier le dépôt,
la branche et le Root Directory du projet avant d’analyser le build. Garder les
configurations locales synchronisées avec les commandes et sorties propres à
chaque artefact. Dans les entrées serverless TypeScript Vercel, utiliser les
extensions `.js` dans les imports relatifs, même si les fichiers source sont
`.ts`, car le compilateur Vercel peut utiliser `node16` ou `nodenext`.