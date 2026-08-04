---
name: Artefacts Vite
description: Contraintes d’environnement observées pour builder les applications web enregistrées.
---

Les applications Vite enregistrées comme artefacts attendent `PORT` et `BASE_PATH` au chargement de leur configuration. Ces variables sont injectées par le workflow géré ; un build shell manuel doit les fournir explicitement.

**Why:** La configuration refuse volontairement de démarrer sans routage d’artefact explicite, pour éviter qu’une application ne sorte de son préfixe proxy.

**How to apply:** Utiliser le workflow géré pour le développement et fournir `PORT=<port> BASE_PATH=<prefix>` lors d’un build local ou CI.