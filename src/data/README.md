# Veille des événements externes

Le fichier `evenements-externes.json` contient les événements « À ne pas rater » (en menthe dans le calendrier).
Ils s'ajoutent aux événements de la base Supabase.

## Comment ça marche

1. Chaque lundi, une veille automatique cherche des événements utiles aux étudiants en communication à Paris.
2. Elle ouvre une **Pull Request** sur GitHub qui ajoute ses propositions dans ce fichier.
3. **L'équipe relit** la Pull Request : supprimer une proposition = supprimer son bloc `{ … }` (attention aux virgules).
4. Cliquer sur **Merge** : les événements arrivent dans Lovable. Puis **Publish → Update**.

Rien n'apparaît sur le site sans ce Merge. Les événements passés disparaissent tout seuls.

## Format d'un événement

```json
{
  "id": "heavent-paris-2026",
  "title": "Heavent Paris",
  "description": "Le salon de l'événementiel : stands d'agences, conférences.",
  "start_at": "2026-11-17T09:00:00+01:00",
  "location": "Espace Grande Arche, Paris La Défense",
  "sector": "Événementiel",
  "external_url": "https://…",
  "price": "Gratuit sur inscription",
  "why": "Pour découvrir les métiers de l'événementiel et rencontrer des agences.",
  "source": "https://… (page où la date a été vérifiée)"
}
```

- `id` : minuscules, chiffres et tirets, unique.
- `start_at` : date et heure avec le décalage horaire (`+01:00` en hiver, `+02:00` en été).
- `price`, `why` et `source` servent à la relecture ; ils ne s'affichent pas sur le site.
- Une entrée mal formée est ignorée (le site ne casse pas), et un test le signale.

# Cercles Pro'pulse gérés depuis GitHub

Le fichier `cercles.json` contient les cercles organisés par l'équipe (en fuchsia dans le calendrier).
Ils s'ajoutent aux cercles de la base Supabase et apparaissent aussi dans l'encart « Prochain cercle » de l'accueil.

L'inscription y est **sur demande** : la page du cercle affiche un formulaire (nom, prénom, e-mail
universitaire, pourquoi ce cercle, question pour l'intervenant·e). Chaque demande arrive :
- dans le **Google Sheet des réponses**, dans un onglet créé automatiquement pour le cercle
  (« 2026-12-15 Titre du cercle ») ;
- par e-mail à l'équipe (si Resend est configuré).

L'équipe choisit ensuite les participants et leur envoie l'adresse exacte. Installation du Google Sheet :
voir `outils/google-sheets/README.md`.

Pour revenir à l'ancienne méthode (message privé Instagram, sans formulaire), ajouter `"inscription": "message"`.

## Format d'un cercle

```json
{
  "id": "conseil-prenom-nom-2026-11",
  "title": "Le conseil, vu de l'intérieur",
  "description": "Texte de présentation. \n\n crée un nouveau paragraphe.",
  "start_at": "2026-11-24T18:30:00+01:00",
  "location": "Un bar vers Châtelet (adresse envoyée aux participants)",
  "sector": "Conseil",
  "speaker": {
    "name": "Prénom Nom",
    "role": "Poste chez Entreprise",
    "bio": "Une ou deux phrases.",
    "photo": "/intervenants/prenom-nom.jpg"
  }
}
```

- La page du cercle sera `/agenda/cercle-<id>`.
- **Référencement** : ajouter cette adresse dans `public/sitemap.xml` (une ligne `<url><loc>https://propulse-students.lovable.app/agenda/cercle-<id></loc></url>`). Un test échoue si on l'oublie.
- Photo de l'intervenant·e : la déposer dans `public/intervenants/` (carrée, environ 480 px), **avec son accord**.
- `capacity` (facultatif) : nombre de places, affiché à titre indicatif.
- `"masque": true` (facultatif) : cercle de test ou brouillon. Il n'apparaît ni dans l'agenda, ni sur
  l'accueil, ni dans Google, mais sa page reste ouverte à son adresse directe. Le cercle
  `test-formulaire` sert à tester le formulaire : https://propulse-students.lovable.app/agenda/cercle-test-formulaire
- Un cercle passé disparaît de l'agenda tout seul.

# L'équipe (page « À propos »)

Le fichier `equipe.json` liste les membres de l'équipe affichés dans « À propos ».
Tant qu'il est vide (`[]`), seule la présentation collective de l'équipe s'affiche.

```json
[
  {
    "name": "Prénom Nom",
    "role": "Partenariats et intervenants",
    "photo": "/equipe/prenom-nom.jpg",
    "linkedin": "https://www.linkedin.com/in/…"
  }
]
```

- `photo` (facultatif) : photo carrée d'environ 480 px, déposée dans `public/equipe/`. Sans photo, l'initiale s'affiche.
- `linkedin` (facultatif) : lien vers le profil.
- Chacun doit être d'accord pour apparaître sur le site.

# Version anglaise des contenus

Le site a un bouton FR / EN. Les textes de l'interface sont traduits dans le code ; pour les
contenus de ces fichiers, on peut ajouter un bloc `"en"` facultatif (sinon le français s'affiche) :

```json
"en": {
  "title": "Consulting, from the inside",
  "description": "…",
  "location": "A bar near Châtelet",
  "sector": "Consulting",
  "speaker_role": "Senior Consultant at Wavestone",
  "speaker_bio": "…"
}
```

`speaker_role` et `speaker_bio` ne concernent que les cercles (`cercles.json`).

# Actualités : interviews vidéo (page /actualites)

Le fichier `actualites.json` alimente la page **Actualités**. Une entrée = une vidéo :

```json
{
  "id": "interview-prenom-nom-2026-12",
  "date": "2026-12-10",
  "title": "Consultante : à quoi ressemble vraiment une journée ?",
  "description": "Isotta revient sur son parcours, de Panthéon-Assas au conseil.",
  "video": "https://www.youtube.com/watch?v=XXXXXXXXXXX",
  "speaker": { "name": "Prénom Nom", "role": "Poste chez Entreprise" },
  "en": {
    "title": "Consultant: what does a day really look like?",
    "description": "Isotta looks back on her path, from Panthéon-Assas to consulting.",
    "speaker_role": "Position at Company"
  }
}
```

- `video` : l'adresse de la vidéo, copiée depuis le navigateur ou le bouton Partager. Sont acceptés :
  YouTube (vidéo, lien `youtu.be`, Short), Instagram (reel ou publication) et TikTok.
  Une adresse non reconnue est ignorée, et un test le signale.
- `date` : date de publication (AAAA-MM-JJ). Les vidéos les plus récentes s'affichent en premier.
- `speaker` et `en` sont facultatifs. Publier une interview **avec l'accord** de la personne.
- Le lecteur vidéo ne se charge qu'au clic : la page reste rapide et sans cookie tiers avant le clic.
- Conseil référencement : YouTube est le meilleur choix (Google affiche la vignette dans ses résultats).
