---
name: Variables Replit et .replit
description: Comportement de synchronisation des variables d’environnement avec le fichier .replit.
---

Les variables non secrètes configurées via l’environnement Replit peuvent être
répercutées dans `.replit` localement. Une valeur d’exécution peut donc rendre
le fichier de travail différent de la version publique du dépôt, même si elle
n’est pas destinée à être commitée.

**Why:** Une adresse d’administration avait été ajoutée à l’environnement pour
faire fonctionner l’API, puis réapparaissait dans `.replit` après les
opérations de configuration.

**How to apply:** Avant un commit public, vérifier `git diff -- .replit` et
restaurer la version publique validée si nécessaire. Confirmer séparément que
la variable active est présente dans l’environnement d’exécution.