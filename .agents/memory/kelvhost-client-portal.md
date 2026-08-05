---
name: Portail client Kelvhost
description: Structure durable du portail client et de ses sections protégées.
---

Le portail client doit rester une application multi-sections sous `/account` : vue d’ensemble, services, domaines et DNS, support, factures, puis profil et facturation. Chaque section doit réutiliser les hooks API existants et rester accessible après rechargement via son URL.

**Why:** Une page unique rendait les données difficiles à parcourir et mélangeait des actions très différentes ; des routes dédiées améliorent la lisibilité, le partage des liens et la navigation mobile.

**How to apply:** Toute nouvelle fonctionnalité client doit être rattachée à une section ou créer une section dédiée dans la navigation du portail, sans déplacer les protections Clerk ni remplacer les données serveur par des valeurs simulées.