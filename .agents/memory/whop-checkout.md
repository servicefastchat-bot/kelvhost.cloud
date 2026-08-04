---
name: Paiement Kelvhost
description: Règle durable pour relier le checkout Whop à l’activation des domaines.
---

Le checkout Whop est hébergé et la confirmation serveur doit interroger Whop avant de créer ou d’activer les domaines. Un retour navigateur, un email ou un identifiant fourni par le client ne constitue pas une preuve de paiement.

**Why:** Un utilisateur peut falsifier les paramètres de redirection ou le statut local ; Whop doit rester la source de vérité du paiement.

**How to apply:** Toute évolution du checkout doit conserver une session serveur, vérifier le paiement associé à la configuration Whop, puis seulement effectuer les mutations métier.

Les plans dynamiques Whop limitent leur titre à 30 caractères.

**Why:** Whop refuse la création du checkout avec une erreur 400 si le titre dépasse cette limite.

**How to apply:** Garder un titre court et stable pour les plans créés à la volée ; placer le détail des domaines dans la description et les métadonnées.

Les commandes gratuites ne passent pas par Whop : elles sont enregistrées comme payées côté serveur et doivent renvoyer une URL absolue compatible avec le contrat de checkout.

**Why:** Le contrat API valide `purchaseUrl` comme une URL complète, même lorsque le panier Python à 0 € ne nécessite aucun paiement externe.

**How to apply:** Utiliser l’origine de la requête pour construire le retour `/checkout/success`, puis conserver la vérification du statut via la session serveur.