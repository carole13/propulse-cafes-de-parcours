# Espace équipe (/equipe)

Page privée, accessible par le lien discret « Espace équipe » en bas du site. Elle permet, sans toucher
au code :

- d'**ajouter, modifier ou retirer un cercle** (avec photo de l'intervenant·e, nombre de places et version anglaise) ;
- d'**ajouter, modifier ou retirer une vidéo** de la page Actualités ;
- d'**ajouter, modifier ou retirer un événement** de la veille « À ne pas rater » ;
- d'**envoyer des mailings personnalisés** (prénom) : annonce d'un cercle, remerciement, ou modèles créés par
  l'équipe, aux abonnés de la newsletter ou à une liste d'adresses (mode d'emploi : `google-sheets/README.md`) ;

Le bouton **Modifier** ouvre le formulaire déjà rempli. L'adresse de la page ne change pas, et les
réglages absents du formulaire (cercle masqué, photo déjà en ligne) sont conservés.
- d'ouvrir les liens utiles (Lovable, Google Sheet des inscriptions, Search Console).

La page est exclue de Google (`noindex` et `robots.txt`).

## Comment ça marche

Chaque ajout crée un **commit sur GitHub** (comme si quelqu'un modifiait les fichiers de `src/data`),
que Lovable reçoit en une minute environ. Pour la mise en ligne, il faut ensuite cliquer dans Lovable sur
**Publier → Publier les modifications**. Les ajouts sont vérifiés avec les mêmes règles que les tests
(date, lien vidéo reconnu, titre anglais des événements…), donc le site ne peut pas casser.

Un nouveau cercle est aussi ajouté au plan du site (`public/sitemap.xml`), et retiré quand on le supprime.

## Activer l'espace (une seule fois)

Dans Lovable : **More → Settings → Secrets** (ou Cloud → Secrets), ajouter :

| Secret | Valeur |
|---|---|
| `ADMIN_PASSWORD` | le mot de passe de l'équipe, **12 caractères minimum** (une phrase de 4-5 mots, par exemple) |
| `GITHUB_TOKEN` | un jeton GitHub limité au dépôt du site (voir ci-dessous) |
| `GOOGLE_SHEET_URL` | (facultatif) l'adresse du Google Sheet des inscriptions, pour l'avoir en lien rapide |

Puis **Publier → Publier les modifications**.

### Créer le jeton GITHUB_TOKEN

1. https://github.com/settings/personal-access-tokens/new
2. **Token name** : `site propulse espace equipe` ; **Expiration** : 1 an (à renouveler ensuite).
3. **Repository access** : « Only select repositories » → `propulse-cafes-de-parcours`.
4. **Permissions → Repository permissions → Contents** : **Read and write**.
5. **Generate token**, copier le jeton et le coller **uniquement** dans le secret Lovable `GITHUB_TOKEN`.

Ce jeton ne peut modifier que ce dépôt. S'il fuit, le supprimer sur GitHub et en créer un autre.

## Sécurité

- Le mot de passe n'est jamais dans le code : il est vérifié côté serveur, avec l'anti-robot Turnstile,
  et un délai après chaque erreur pour ralentir les essais en série.
- Une fois connecté, la session dure 7 jours (cookie protégé, illisible par les scripts de la page).
- **Changer `ADMIN_PASSWORD` dans Lovable déconnecte tout le monde** : à faire quand quelqu'un quitte l'équipe.
- Ne jamais partager le mot de passe par Instagram ou dans un groupe public.

## Statistiques

Le bouton **« Voyez qui visite votre application »** de Lovable (et l'onglet d'analytics du projet) donne
les visites. Pour le référencement : Google Search Console (clics et positions dans Google).
