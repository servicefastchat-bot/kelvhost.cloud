---
name: Retour des actions admin
description: Les mutations de la console admin doivent rendre leur résultat visible à l’administrateur.
---

Chaque action admin qui modifie une donnée doit afficher un état de chargement puis une confirmation ou une erreur explicite, en plus du rafraîchissement des données.

**Why:** Un bouton relié à une route mais silencieux donne l’impression d’être cassé et rend les échecs difficiles à diagnostiquer.

**How to apply:** Ajouter ces retours aux prochaines mutations admin, sans déplacer l’autorisation côté serveur ni remplacer la source API par une logique navigateur.