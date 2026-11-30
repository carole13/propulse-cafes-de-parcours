# Pro'pulse : notes pour Claude Code

> Ce fichier est lu automatiquement par Claude Code à l'ouverture du projet.
> Réponds en **français**. L'utilisatrice (Carole, M2 communication, formation d'ingénieur) aime
> un regard **critique** : dis ce qui ne marche pas, et ne donne aucune information sans l'avoir vérifiée.

## 1. Le projet

**Pro'pulse** est un projet étudiant du Master UNIC (communication) de l'Université Paris-Panthéon-Assas.
Il organise chaque mois un **cercle** : quelques étudiants et un·e professionnel·le autour d'une table,
dans un café ou un bar à Paris, pour parler parcours, métiers et doutes. Le principe : sans évaluation,
sans compétition.

- **Site** : https://propulse-students.lovable.app
- **Instagram** : [@propulse.students](https://www.instagram.com/propulse.students/). Le nom a **un point**, pas de tiret bas.
- **E-mail de contact** : propulse382@gmail.com
- **Budget** : 0 €. Tous les services utilisés sont sur leur plan gratuit.

## 2. Règles de travail (importantes)

- **Le dépôt est relié à Lovable.** Tout ce qui est poussé sur `main` arrive automatiquement dans
  Lovable. Pour mettre en ligne, l'utilisatrice clique ensuite sur **Publish**, puis **Update**, dans Lovable.
- **Jamais de force push**, de rebase, d'amend ou de squash sur des commits déjà poussés : Lovable
  perdrait son historique (voir `AGENTS.md`).
- **`main` doit toujours fonctionner.** Avant chaque push :
  ```bash
  bun install          # une seule fois (le projet utilise bun : bun.lock)
  npx tsc --noEmit -p .
  bun run test         # vitest
  bun run build
  ```
- **Aperçu local** : `bun run dev`. Ajoute `--host 127.0.0.1` si le port IPv6 pose problème.
- **Messages de commit** : en français et explicites (ce qui change pour le site, pas seulement le code).
- **Vitesse (30/11)** : `src/start.ts` n'enregistre plus `attachSupabaseAuth` (pas de comptes
  utilisateurs ; retirait ~50 Ko de JavaScript). Si Lovable le remet, le retirer à nouveau. Logos réduits
  dans `public/logo-*.png`, police Noto Serif limitée à la variante utilisée, données gardées 1 min
  côté navigateur (`src/router.tsx`).
- **Fichiers à ne jamais modifier à la main** :
  - `src/integrations/supabase/*` (généré par Lovable) ;
  - `src/routeTree.gen.ts` (généré) ;
  - `drizzle/`, `supabase/`, `.lovable/`, `bun.lock`, `vite.config.ts`.

## 3. Technique

- **Front** : TanStack Start (React 19, routes par fichier dans `src/routes/`), Tailwind CSS v4, Zod.
- **Base de données** : Supabase gérée par **Lovable Cloud**. Il n'y a pas d'accès direct aux clés ni à
  l'éditeur SQL hors de Lovable.
  - Tables : `events`, `articles`, `registrations`, `contact_messages`.
  - Les règles d'accès (RLS) sont activées partout.
  - `registrations` et `contact_messages` ne sont **jamais** lisibles publiquement. On n'y écrit que
    par les fonctions serveur de `src/lib/forms.functions.ts`, qui vérifient Turnstile.
- **Hébergement** : Lovable. Sur le plan gratuit, un badge « Edit with Lovable » s'affiche.

### Carte des fichiers

| Fichier / dossier | Rôle |
|---|---|
| `src/routes/index.tsx` | Accueil : hero, prochain cercle, « Comment ça marche », approche, Instagram, appel aux pros |
| `src/routes/agenda.index.tsx`, `agenda.$id.tsx` | Agenda (vue calendrier ou liste) et page d'un cercle |
| `src/routes/actualites.tsx` | Actualités : interviews vidéo (YouTube, Instagram, TikTok) depuis `src/data/actualites.json` |
| `src/routes/parcours.*` | Interviews et articles (masqués du menu tant qu'il n'y en a aucun) |
| `src/routes/a-propos.tsx` | À propos, équipe, formulaire pour les pros |
| `src/routes/equipe.tsx` + `src/lib/admin*.ts`, `github.server.ts` | Espace équipe privé (mot de passe) : ajoute/retire cercles, vidéos, événements par commit GitHub. Voir `outils/espace-equipe.md` |
| `src/routes/newsletter.tsx` + `src/lib/newsletter.server.ts` + `outils/google-sheets/newsletter.gs` | Newsletter : inscription (prénom obligatoire), annonce d'un cercle (bouton « Annoncer »), mailings personnalisés de l'espace équipe (`src/lib/mailing.ts`, `src/components/site/TeamMailings.tsx`, modèles dans l'onglet « Modèles »), désinscription en un clic |
| `src/routes/mentions-legales.tsx`, `confidentialite.tsx` | Pages légales (en FR et en EN) |
| `src/components/site/` | En-tête (bouton FR/EN), pied de page, cartes, calendrier, formulaires, etc. |
| `src/lib/brand.ts` | Constantes : nom, e-mail, Instagram, URL du site, clé publique Turnstile, URL du flux Behold |
| `src/lib/i18n.ts` | Système de langue FR / EN |
| `src/lib/content.functions.ts` | Lecture des événements et articles (base + fichiers de `src/data`) |
| `src/lib/forms.functions.ts`, `validation.ts` | Inscriptions et contact (validation, Turnstile, codes d'erreur) |
| `src/lib/sheets.server.ts` + `outils/google-sheets/` | Demandes de place aux cercles et messages des pros envoyés dans le Google Sheet de l'équipe (Apps Script) |
| `src/lib/notify.server.ts` | E-mail à l'équipe à chaque message ou inscription (Resend) |
| `src/lib/instagram*.ts` | Fil Instagram (flux Behold, cache de 6 h côté serveur) |
| `src/styles.css` | Couleurs, polices, rayons, animations |
| `src/data/*.json` + `src/data/README.md` | **Contenus éditables sans base de données** (voir section 4) |

## 4. Contenus éditables (fichiers JSON dans `src/data/`)

La documentation détaillée est dans `src/data/README.md`.

- **`cercles.json`** : les cercles Pro'pulse. Chaque cercle a :
  - une **inscription sur demande** par formulaire (nom, prénom, e-mail universitaire, motivation, question).
    Les demandes vont dans le Google Sheet de l'équipe, un onglet par cercle (voir `outils/google-sheets/README.md`).
    `"inscription": "message"` revient à l'ancienne méthode (message privé Instagram) ;
  - une photo d'intervenant·e, rangée dans `public/intervenants/` et publiée **avec son accord** ;
  - un bloc `"en"` facultatif pour la version anglaise.
  - La page d'un cercle est à l'adresse `/agenda/cercle-<id>`.
- **`evenements-externes.json`** : la veille d'événements « À ne pas rater » (forums, salons,
  conférences pour étudiants en com à Paris).
  - **Vérifier chaque date** sur une source officielle et la noter dans le champ `source`.
  - Quand l'heure n'est pas publiée, l'indiquer dans le champ `why`.
  - Ajouter le bloc `"en"` (titre, description, lieu, secteur).
  - Les événements passés disparaissent tout seuls.
- **`actualites.json`** : les vidéos de la page Actualités (format dans `src/data/README.md`).
- **`equipe.json`** : vide pour l'instant, **et c'est voulu**. L'équipe reste présentée de façon
  collective (« un projet éducatif »). Ne pas ajouter de noms sans demande explicite.
- Les tests (`src/lib/*.test.ts`) vérifient que ces fichiers sont valides et que tous les événements
  ont un titre anglais.

## 5. Version anglaise (FR / EN)

- La langue est gardée dans le cookie `lang`, lue côté serveur et côté navigateur (`readLang`). Le
  bouton FR | EN pose le cookie, puis recharge la page.
- **Chaque composant déclare ses textes** dans les deux langues :
  ```ts
  const COPY = defineCopy({ fr: { … }, en: { … } });
  const t = useCopy(COPY);
  ```
  TypeScript refuse une version anglaise incomplète.
- **Titres d'onglet** : dans `head: ({ match }) => …`, utiliser `pick(match.context.lang, fr, en)`.
- **Dates** : `formatDay(iso, lang)` et `formatTime(iso, lang)` dans `src/lib/format.ts`. Le fuseau est toujours Europe/Paris.
- **Événements** : passer par `localizeEvent(event, lang)` pour afficher le bloc `"en"` quand il existe.
- **Tout nouveau texte doit exister en FR et en EN.** Les interviews restent en français.

## 6. Charte graphique (à respecter)

- **Couleurs** :
  - bleu `#4361EE`, couleur dominante ;
  - jaune `#FFFD82` ;
  - menthe `#B8F2E6` ;
  - fuchsia `#FF74D4`, en accent ponctuel ;
  - bleu nuit `brand-night` pour le texte sur fuchsia.
- **Lisibilité** :
  - pas de texte bleu sur fuchsia ;
  - pas de texte blanc sur menthe ;
  - les petits textes sur menthe ou gris clair sont en `brand-ink`.
- **Polices** : Montserrat (qui remplace Proxima Nova) et Noto Serif italique condensé (`emph`), réservé à un mot clé dans un titre.
- **Style « pro », pas enfantin** (choix validé le 17/11) :
  - cartes blanches avec un filet fin (`ring-1 ring-border`) et des arrondis modérés ;
  - sur-titres de section avec la classe `eyebrow` ;
  - **pas** de symboles décoratifs ✱ ^^ # ~ dans les pages : ils sont réservés aux stories Instagram ;
  - le jaune et le bleu en aplat seulement pour les moments clés.
- **Animations discrètes** : `rise`, `reveal` (au défilement), `word-in`.
  - Toujours désactivées si l'appareil demande de réduire les animations.
  - Seuls les boutons d'action principaux grossissent au survol.
- **Mobile d'abord** : le site est le lien en bio Instagram. Il ne doit jamais y avoir de défilement horizontal.

## 7. Secrets et services externes

- **Les secrets sont dans Lovable** (More → Settings → Secrets), **jamais dans le code** :
  - `TURNSTILE_SECRET_KEY` ;
  - `RESEND_API_KEY` ;
  - `CONTACT_NOTIFY_EMAIL` ;
  - `GOOGLE_SHEET_WEBHOOK_URL` et `GOOGLE_SHEET_SECRET` (formulaire des cercles → Google Sheet) ;
  - `ADMIN_PASSWORD`, `GITHUB_TOKEN` et `GOOGLE_SHEET_URL` (facultatif) pour l'espace équipe ;
  - `NEWSLETTER_WEBHOOK_URL` et `NEWSLETTER_SECRET` pour la newsletter (tableur du compte Pro'pulse).
- **Les clés publiques peuvent être dans le code** : clé publique Turnstile, URL du flux Behold, URL et clé `publishable` Supabase dans `.env`.
- **Services** (tous en plan gratuit) :
  - **Cloudflare Turnstile** : anti-robot des formulaires, pour le hostname `propulse-students.lovable.app` ;
  - **Resend** : notifications par e-mail. Sans domaine vérifié, il n'envoie qu'à l'adresse du compte Resend ;
  - **Behold** : fil Instagram, 6 publications, mis à jour une fois par jour, 1 200 lectures par mois.

## 8. État au 30 novembre 2026 et pistes

- **Le cercle du 24 novembre** (Isotta Marcelli, Wavestone) est passé.
  - L'accueil affiche donc « Le prochain cercle sera bientôt annoncé » tant qu'aucun nouveau cercle n'est ajouté dans `cercles.json`.
  - Le cercle passé peut rester dans le fichier : il n'est plus affiché.
- **Plusieurs événements de la veille sont passés.** Une nouvelle veille (décembre et janvier) serait utile.
- **Référencement (fait le 30/11)** : `public/sitemap.xml` (à compléter à chaque nouveau cercle, un test le vérifie),
  `Sitemap:` dans `robots.txt`, `public/llms.txt`, adresse canonique sur chaque page et données structurées
  (Organization sur tout le site, Event sur la page d'un cercle) via `src/lib/seo.ts`.
  - Limite : la version anglaise dépend d'un cookie, à la même adresse. Google n'indexe donc que le français.
- **Décision (30/11) : hébergement futur = option « D »** : quitter Lovable pour un hébergeur gratuit
  (Cloudflare) avec un nom de domaine à environ 10 € par an, quand le budget du domaine est trouvé.
  - Préparation : le site ne dépend presque plus de la base Lovable (cercles, vidéos, événements en fichiers ;
    inscriptions et messages des pros dans le Google Sheet).
  - Le jour du déménagement : changer `SITE_URL` (brand.ts), `sitemap.xml`, `robots.txt`, `llms.txt`,
    `SITEMAP_BASE` (admin-utils.ts), ajouter une redirection 301 de l'ancienne adresse `.lovable.app`,
    et déclarer le changement d'adresse dans Google Search Console.
- **Pistes évoquées, non faites** :
  - code de confirmation par e-mail à l'inscription ;
  - bouton « Ajouter à mon agenda » (.ics) ;
  - inscription sur Google Search Console et Bing Webmaster Tools ;
  - interviews en fichiers Markdown sur GitHub ;
  - vrai nom de domaine. Ce n'est possible qu'avec un plan Lovable payant, ou une migration vers Vercel/Netlify avec sa propre base Supabase.
- **Décisions de l'équipe à respecter** :
  - cercles ouverts aux étudiants de toutes les écoles, **priorité aux étudiants d'Assas** (décision du 30/11) ;
  - aucune promesse aux pros sur la validation des contenus ;
  - direction de la publication = « L'équipe Pro'pulse » ;
  - données conservées 12 mois.
