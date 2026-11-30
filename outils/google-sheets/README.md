# Recevoir les demandes de place et les messages des pros dans Google Sheets

Le formulaire d'une page de cercle envoie chaque demande dans le Google Sheet « réponse formulaire »,
**un onglet par cercle**, créé tout seul au premier inscrit (ex. « 2026-12-15 Le conseil, vu de l'intérieur »).
Les messages du formulaire « Vous êtes pro ? » (page À propos) arrivent dans l'onglet **« Messages des pros »**.
Tant que le Google Sheet n'est pas branché, ces messages restent enregistrés dans la base Lovable, comme avant.
Tout est gratuit. À faire **une seule fois** (environ 10 minutes).

## 1. Coller le script dans le tableur

1. Ouvrir le Google Sheet des réponses.
2. Menu **Extensions → Apps Script**.
3. Tout effacer dans l'éditeur, puis coller le contenu de `inscriptions.gs` (ce dossier).
4. À la ligne `const SECRET = "…"`, remplacer le texte par un **mot de passe long inventé**
   (au moins 30 caractères, sans espace, ex. trois mots et des chiffres). Le garder de côté.
5. Cliquer sur l'icône **Enregistrer** (disquette).

## 2. Publier le script

1. En haut à droite : **Déployer → Nouveau déploiement**.
2. Roue dentée à côté de « Sélectionner le type » → **Application Web**.
3. Remplir :
   - Description : `Inscriptions Pro'pulse` ;
   - Exécuter en tant que : **Moi** ;
   - Qui a accès : **Tout le monde**.
     (C'est nécessaire pour que le site puisse envoyer les demandes. Personne ne peut **lire** le tableur
     pour autant, et sans le mot de passe le script refuse toute écriture.)
4. **Déployer**. Google demande d'autoriser l'accès : choisir son compte, puis
   « Paramètres avancés » → « Accéder à … (non sécurisé) » → **Autoriser**. C'est normal : le script
   est le vôtre et n'est pas vérifié par Google.
5. Copier l'**URL de l'application Web** (elle finit par `/exec`).

## 3. Donner les deux valeurs à Lovable

Dans Lovable : **More → Settings → Secrets** (ou Cloud → Secrets), ajouter :

| Nom du secret | Valeur |
|---|---|
| `GOOGLE_SHEET_WEBHOOK_URL` | l'URL `…/exec` copiée à l'étape 2 |
| `GOOGLE_SHEET_SECRET` | le mot de passe mis dans le script à l'étape 1 |

Puis **Publish → Update**.

## 4. Tester

Ajouter un cercle à venir dans `src/data/cercles.json`, ouvrir sa page et envoyer une demande avec une
adresse universitaire. Un onglet doit apparaître dans le tableur.

Si rien n'arrive : le site affiche « ta demande n'a pas pu être enregistrée ». Vérifier que les deux
secrets sont bien remplis et que le mot de passe est identique des deux côtés.

## 5. Envoyer un rappel aux inscrits

À la réouverture du tableur, un menu **Pro'pulse** apparaît (à droite de « Aide »).

1. Ouvrir l'onglet du cercle.
2. Dans la colonne **Statut**, écrire `retenu·e` (ou `retenu`, `retenue`) pour les personnes choisies.
3. Menu **Pro'pulse → Envoyer un rappel aux personnes retenues** (ou « … à tous les inscrits de l'onglet »).
4. Saisir l'objet puis le message. « Bonjour {prénom}, » est ajouté tout seul au début, et la signature
   « L'équipe Pro'pulse » à la fin. Une confirmation affiche le nombre de destinataires avant l'envoi.

Les e-mails partent **du compte Gmail propriétaire du tableur** (gratuit, limite d'environ 100 par jour
pour un compte Gmail). Au premier envoi, Google redemande une autorisation (accès à Gmail) : c'est normal.
La date d'envoi est notée dans la colonne « Dernier rappel envoyé ».

## Places limitées

Si un cercle a un nombre de places (champ « Nombre de places » de l'espace équipe, ou `capacity` dans
`cercles.json`), sa page affiche « X places restantes ». Le compteur baisse à **chaque demande reçue**
(chaque ligne de l'onglet du cercle). Quand il arrive à zéro, le formulaire est remplacé par « Complet ».
Supprimer une ligne de l'onglet (désistement) libère une place.

## Mettre à jour un script déjà installé

À faire après chaque modification de `inscriptions.gs` sur GitHub (dernière : 30 novembre 2026,
compteur de places et téléphone qui garde son 0) :

1. Copier le contenu à jour de `inscriptions.gs` (bouton Copier sur GitHub).
2. Dans Apps Script : tout sélectionner, coller, puis **remettre votre ligne `const SECRET = …`**
   (votre mot de passe, pas `REMPLACER-…`). Enregistrer (Cmd + S).
3. **Déployer → Gérer les déploiements → crayon → Version : Nouvelle version → Déployer.**
   L'adresse `/exec` ne change pas : rien à modifier dans Lovable.

## Ancien paragraphe : script installé avant le 30 novembre 2026 ?

Pour recevoir aussi les messages des pros : recoller le contenu à jour de `inscriptions.gs` (en gardant
**votre** ligne `const SECRET = …`), enregistrer, puis **Déployer → Gérer les déploiements → crayon →
Version : Nouvelle version → Déployer**. L'adresse `/exec` ne change pas.

## À savoir

- **Modifier le script** plus tard : après l'avoir enregistré, faire **Déployer → Gérer les déploiements →
  crayon → Version : Nouvelle version → Déployer**. Sinon l'ancienne version reste en ligne.
- **Partager le tableur** avec l'équipe : bouton Partager, en « Éditeur », **personne par personne**.
  Ne jamais activer « Tous les utilisateurs disposant du lien » : il contient des données personnelles.
- **RGPD** : supprimer les onglets des cercles de plus de 12 mois (règle de l'équipe).
- Une même adresse e-mail ne peut demander qu'une fois sa place pour un cercle donné.
- La colonne « Statut » est libre (« retenu·e », « liste d'attente »…). Seul le mot « retenu » compte
  pour le menu de rappel.
- Si le tableur change de propriétaire (ex. compte de l'équipe), les rappels partiront de ce nouveau compte.

---

# Newsletter (tableur « newsletter » du compte Pro'pulse)

La page **/newsletter** du site (lien à mettre en bio Instagram / Linktree :
https://propulse-students.lovable.app/newsletter) range chaque inscription dans l'onglet **« Abonnés »**
du tableur newsletter. Dans l'espace équipe, le bouton **« Annoncer »** d'un cercle envoie un e-mail simple
à tous les abonnés actifs, avec un lien de désinscription en un clic. La section **« Mailings »** de
l'espace équipe envoie des e-mails personnalisés avec le prénom (voir plus bas).

## Installation (une fois, connecté·e au compte Pro'pulse, en fenêtre privée)

1. Ouvrir le tableur newsletter → **Extensions → Apps Script**.
2. Tout effacer, coller le contenu de **`newsletter.gs`** (ce dossier, sur GitHub → bouton Copier).
3. Ligne `const SECRET = "…"` : mettre un mot de passe long inventé (peut être différent de celui des
   inscriptions). Enregistrer (Cmd + S).
4. **Déployer → Nouveau déploiement → Application Web** : « Moi » et **« Tout le monde »** → Déployer →
   autoriser (Advanced → Go to… → Allow). Copier l'adresse `/exec`.
5. Dans Lovable → Secrets : `NEWSLETTER_WEBHOOK_URL` = l'adresse `/exec`, `NEWSLETTER_SECRET` = le mot de
   passe de l'étape 3. Puis **Publier**.

## Annoncer un cercle

1. Ajouter le cercle (espace équipe), puis **Publier** dans Lovable : la page doit être en ligne.
2. Espace équipe → bouton **« Annoncer »** sur le cercle → confirmer.
3. Chaque abonné reçoit l'e-mail dans sa langue (français ou anglais). L'envoi est noté dans l'onglet « Envois ».

## Mailings personnalisés (espace équipe → section « Mailings »)

1. Choisir un modèle : **Annonce d'un cercle** (2 à 3 semaines avant), **Remerciement après un cercle**,
   un modèle de l'équipe, ou **Nouveau mailing (vierge)**.
2. Choisir le cercle concerné : `{cercle}`, `{date}`, `{lieu}`, `{intervenant}` et `{lien}` se remplissent seuls.
   `{prenom}` est remplacé par le prénom de chaque personne (s'il manque : « Bonjour, »).
3. Destinataires : les **abonnés de la newsletter** (avec lien de désinscription), ou une **liste collée à la
   main**, une personne par ligne : `Léa ; lea@univ.fr` (ou juste l'adresse). Pour tester : ta seule adresse.
4. Vérifier l'**aperçu**, puis **Envoyer**. L'envoi est noté dans l'onglet « Envois ».

**Enregistrer comme modèle** range le texte dans l'onglet **« Modèles »** du tableur newsletter (même nom =
remplacement). On peut aussi y corriger un modèle à la main.

**Script installé avant le 30 novembre 2026 ?** Les mailings ont besoin de la dernière version de
`newsletter.gs` : Apps Script → tout remplacer par le nouveau code **en gardant ta ligne `SECRET`** →
Enregistrer → **Déployer → Gérer les déploiements → crayon → Version : Nouvelle version → Déployer**
(l'adresse `/exec` ne change pas, rien à toucher dans Lovable).

## À savoir

- **Limite Gmail** : environ 100 e-mails par jour pour un compte Gmail gratuit. Au-delà, le site prévient
  et il faut réessayer le lendemain.
- **Désinscription** : le lien de chaque e-mail passe la ligne à « désinscrit » (elle reste pour l'historique ;
  la supprimer à la main si la personne demande l'effacement de ses données).
- Se réinscrire avec la même adresse réactive simplement la ligne (pas de doublon).
