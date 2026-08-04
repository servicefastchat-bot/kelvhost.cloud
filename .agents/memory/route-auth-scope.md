---
name: Portée des protections Express
description: Les middleware d’authentification doivent rester limités aux préfixes privés dans les routeurs montés en chaîne.
---

Dans Express, un `router.use(requireAuth)` sans préfixe peut laisser le middleware s’appliquer aux routeurs enregistrés ensuite sur l’application et rendre privées des routes publiques.

**Why:** Le catalogue public Kelvhost a reçu des 401 après l’ajout d’une protection globale au routeur domaines.

**How to apply:** Préférer `router.use("/tickets", requireAuth)`, `router.use("/domains/:domainId", requireAuth)` ou un middleware directement sur chaque route privée ; tester les routes publiques et privées après chaque changement.