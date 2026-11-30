/**
 * Fonctions serveur de l'espace équipe (/equipe). Chacune vérifie d'abord la session.
 *
 * Les ajouts sont validés avec les MÊMES règles que les fichiers de src/data (schémas exportés),
 * puis enregistrés par un commit sur GitHub. Lovable reçoit le commit tout seul ; la mise en ligne
 * se fait ensuite avec Publier → Publier les modifications.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { circleSchema } from "./circles-file";
import { externalEventSchema } from "./external-events";
import { newsSchema, parseVideoUrl } from "./actualites";
import { mergeEdit, parisIso, sitemapAdd, sitemapRemove, slugify, uniqueId } from "./admin-utils";

const FILES = {
  cercles: "src/data/cercles.json",
  actualites: "src/data/actualites.json",
  evenements: "src/data/evenements-externes.json",
  sitemap: "public/sitemap.xml",
} as const;
type Kind = "cercles" | "actualites" | "evenements";

export type AdminResult = { ok: true; message: string } | { ok: false; error: string };

const NOT_LOGGED: AdminResult = { ok: false, error: "Session expirée : reconnecte-toi." };

async function requireLogin(): Promise<boolean> {
  const { isLoggedIn } = await import("./admin-auth.server");
  return isLoggedIn();
}

async function verifyTurnstile(token: string): Promise<boolean> {
  const secret = process.env["TURNSTILE_SECRET_KEY"];
  if (!secret) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
    });
    return ((await res.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}

/* ---------------------------------------------------------------- Connexion */

/** Le `code` permet d'afficher le message d'erreur dans la langue du site. */
export type LoginResult = { ok: true } | { ok: false; code: "config" | "captcha" | "wrong" };

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password: z.string().min(1).max(200), turnstileToken: z.string().min(1) }).parse(d))
  .handler(async ({ data }): Promise<LoginResult> => {
    const auth = await import("./admin-auth.server");
    if (!auth.adminConfigured()) return { ok: false, code: "config" };
    if (!(await verifyTurnstile(data.turnstileToken))) return { ok: false, code: "captcha" };
    if (!(await auth.checkPassword(data.password))) {
      await new Promise((r) => setTimeout(r, 800)); // ralentit les essais en série
      return { ok: false, code: "wrong" };
    }
    await auth.openSession();
    return { ok: true };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const { closeSession } = await import("./admin-auth.server");
  closeSession();
  return { ok: true as const };
});

/* ---------------------------------------------------------------- Lecture */

/** `raw` : l'entrée complète (JSON), pour préremplir le formulaire « Modifier ». */
type Listed = { id: string; title: string; date: string; raw: string };
export type AdminState =
  | { loggedIn: false; configured: boolean }
  | {
      loggedIn: true;
      github: boolean;
      sheetUrl: string | null;
      /** Erreur de lecture GitHub (jeton invalide…) : les listes viennent alors du site publié. */
      warning: string | null;
      cercles: Listed[];
      actualites: Listed[];
      evenements: Listed[];
    };

async function readJson(kind: Kind): Promise<{ list: Record<string, unknown>[]; sha: string | undefined }> {
  const { readFile } = await import("./github.server");
  const file = await readFile(FILES[kind]);
  const list = file ? (JSON.parse(file.text) as Record<string, unknown>[]) : [];
  return { list: Array.isArray(list) ? list : [], sha: file?.sha };
}

const toListed = (kind: Kind, e: Record<string, unknown>): Listed => ({
  id: String(e["id"]),
  title: String(e["title"]),
  date: String(kind === "actualites" ? e["date"] : e["start_at"]),
  raw: JSON.stringify(e),
});

export const getAdminState = createServerFn({ method: "GET" }).handler(async (): Promise<AdminState> => {
  const auth = await import("./admin-auth.server");
  if (!(await auth.isLoggedIn())) return { loggedIn: false, configured: auth.adminConfigured() };
  const { githubConfigured } = await import("./github.server");
  const github = githubConfigured();
  const lists = { cercles: [] as Listed[], actualites: [] as Listed[], evenements: [] as Listed[] };
  let warning: string | null = null;
  const kinds: Kind[] = ["cercles", "actualites", "evenements"];
  if (github) {
    try {
      for (const k of kinds) lists[k] = (await readJson(k)).list.map((e) => toListed(k, e));
    } catch {
      warning = "Lecture GitHub impossible : vérifie le secret GITHUB_TOKEN dans Lovable.";
    }
  }
  if (!github || warning) {
    // Repli : contenu du site actuellement publié.
    const [c, a, e] = await Promise.all([
      import("@/data/cercles.json"),
      import("@/data/actualites.json"),
      import("@/data/evenements-externes.json"),
    ]);
    lists.cercles = (c.default as Record<string, unknown>[]).map((x) => toListed("cercles", x));
    lists.actualites = (a.default as Record<string, unknown>[]).map((x) => toListed("actualites", x));
    lists.evenements = (e.default as Record<string, unknown>[]).map((x) => toListed("evenements", x));
  }
  for (const k of kinds) lists[k].sort((x, y) => y.date.localeCompare(x.date));
  return { loggedIn: true, github, sheetUrl: process.env["GOOGLE_SHEET_URL"] || null, warning, ...lists };
});

/* ---------------------------------------------------------------- Écriture */

function githubError(e: unknown): AdminResult {
  const status = (e as { status?: number }).status;
  // Le code (401, 403, 404…) est écrit en clair dans les logs Lovable pour le diagnostic.
  console.error(`Espace équipe : GitHub a répondu ${status ?? "sans code"}`, e);
  if (status === 409 || status === 422) {
    return { ok: false, error: "Le fichier a changé entre-temps. Recharge la page et réessaie." };
  }
  // Message précis selon la réponse de GitHub, pour savoir quoi corriger dans le jeton.
  if (status === 401) {
    return { ok: false, error: "GitHub refuse le jeton (401) : GITHUB_TOKEN est faux, expiré ou mal copié. Recrée-le et recolle-le dans Lovable, puis Publier." };
  }
  if (status === 403) {
    return { ok: false, error: "GitHub refuse l'écriture (403) : dans le jeton, Contents doit être sur « Read and write » (pas « Read-only »)." };
  }
  if (status === 404) {
    return { ok: false, error: "GitHub ne trouve pas le dépôt (404) : dans le jeton, Repository access doit inclure propulse-cafes-de-parcours." };
  }
  return { ok: false, error: "Enregistrement impossible pour le moment. Réessaie dans un instant." };
}

const PUBLISH = "Enregistré. Dans Lovable : Publier → Publier les modifications pour le mettre en ligne.";

async function appendEntry(
  kind: Kind,
  build: (takenIds: string[]) => Record<string, unknown>,
  validate: (entry: Record<string, unknown>) => { success: boolean; error?: z.ZodError },
  label: string,
  sitemapPath?: (id: string) => string,
  /** Identifiant de l'élément à modifier ; absent = ajout. */
  editId?: string,
): Promise<AdminResult> {
  const { githubConfigured, writeFile, readFile } = await import("./github.server");
  if (!githubConfigured()) return { ok: false, error: "Secret GITHUB_TOKEN manquant dans Lovable." };
  try {
    const { list, sha } = await readJson(kind);
    let entry = build(list.map((e) => String(e["id"])).filter((id) => id !== editId));
    const index = editId ? list.findIndex((e) => e["id"] === editId) : -1;
    if (editId) {
      if (index < 0) return { ok: false, error: "Élément introuvable (retiré entre-temps ?)." };
      entry = mergeEdit(list[index] ?? {}, entry, editId);
    }
    const check = validate(entry);
    if (!check.success) {
      return { ok: false, error: `Donnée refusée : ${check.error?.issues.map((i) => i.message).join(", ")}` };
    }
    if (editId) list[index] = entry;
    else list.push(entry);
    list.sort((a, b) => String(a["start_at"] ?? a["date"]).localeCompare(String(b["start_at"] ?? b["date"])));
    const verb = editId ? "modifie" : "ajoute";
    await writeFile(FILES[kind], `${JSON.stringify(list, null, 2)}\n`, `Espace équipe : ${verb} ${label}`, sha);
    // L'adresse d'un cercle ne change pas quand on le modifie : le plan du site ne bouge pas.
    if (sitemapPath && !editId) {
      const map = await readFile(FILES.sitemap);
      if (map) {
        await writeFile(FILES.sitemap, sitemapAdd(map.text, sitemapPath(String(entry["id"]))),
          `Espace équipe : ajoute ${label} au plan du site`, map.sha);
      }
    }
    return { ok: true, message: PUBLISH };
  } catch (e) {
    return githubError(e);
  }
}

const editId = z.string().regex(/^[a-z0-9-]+$/).optional();

const opt = z.string().trim().max(2000).optional().transform((v) => (v ? v : undefined));
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date invalide");
const time = z.string().regex(/^\d{2}:\d{2}$/, "heure invalide");

const circleInput = z.object({
  editId,
  title: z.string().trim().min(1, "titre requis").max(150),
  date,
  time,
  location: z.string().trim().min(1, "lieu requis").max(200),
  sector: opt,
  description: z.string().trim().min(1, "description requise").max(3000),
  capacity: z.coerce.number().int().positive().max(100).optional().catch(undefined),
  speakerName: opt,
  speakerRole: opt,
  speakerBio: opt,
  /** Photo envoyée en base64 (jpg, png ou webp, 1,5 Mo max). */
  photo: z
    .object({ base64: z.string().max(2_100_000), type: z.enum(["image/jpeg", "image/png", "image/webp"]) })
    .optional(),
  en: z.object({ title: opt, description: opt, location: opt, sector: opt, speaker_role: opt, speaker_bio: opt }),
});

export const adminAddCircle = createServerFn({ method: "POST" })
  .inputValidator((d) => circleInput.parse(d))
  .handler(async ({ data }): Promise<AdminResult> => {
    if (!(await requireLogin())) return NOT_LOGGED;
    let photoPath: string | undefined;
    if (data.photo && data.speakerName) {
      const { githubConfigured, writeFile } = await import("./github.server");
      if (!githubConfigured()) return { ok: false, error: "Secret GITHUB_TOKEN manquant dans Lovable." };
      const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[data.photo.type];
      photoPath = `/intervenants/${slugify(data.speakerName)}-${data.date.slice(0, 7)}.${ext}`;
      try {
        const bytes = Uint8Array.from(atob(data.photo.base64), (c) => c.charCodeAt(0));
        if (bytes.length > 1_500_000) return { ok: false, error: "Photo trop lourde (1,5 Mo maximum)." };
        await writeFile(`public${photoPath}`, bytes, `Espace équipe : photo de ${data.speakerName}`);
      } catch (e) {
        return githubError(e);
      }
    }
    const en = Object.fromEntries(Object.entries(data.en).filter(([, v]) => v));
    return appendEntry(
      "cercles",
      (taken) => ({
        id: uniqueId(`${slugify(data.title)}-${data.date.slice(0, 7)}`, taken),
        title: data.title,
        description: data.description,
        start_at: parisIso(data.date, data.time),
        location: data.location,
        ...(data.sector ? { sector: data.sector } : {}),
        ...(data.speakerName
          ? {
              speaker: {
                name: data.speakerName,
                ...(data.speakerRole ? { role: data.speakerRole } : {}),
                ...(data.speakerBio ? { bio: data.speakerBio } : {}),
                ...(photoPath ? { photo: photoPath } : {}),
              },
            }
          : {}),
        ...(data.capacity ? { capacity: data.capacity } : {}),
        ...(Object.keys(en).length ? { en } : {}),
      }),
      (e) => circleSchema.safeParse(e),
      `le cercle « ${data.title} »`,
      (id) => `/agenda/cercle-${id}`,
      data.editId,
    );
  });

const videoInput = z.object({
  editId,
  title: z.string().trim().min(1, "titre requis").max(150),
  date,
  video: z.string().trim().refine((v) => parseVideoUrl(v) !== null, "adresse YouTube, Instagram ou TikTok non reconnue"),
  description: opt,
  speakerName: opt,
  speakerRole: opt,
  en: z.object({ title: opt, description: opt, speaker_role: opt }),
});

export const adminAddVideo = createServerFn({ method: "POST" })
  .inputValidator((d) => videoInput.parse(d))
  .handler(async ({ data }): Promise<AdminResult> => {
    if (!(await requireLogin())) return NOT_LOGGED;
    const en = Object.fromEntries(Object.entries(data.en).filter(([, v]) => v));
    return appendEntry(
      "actualites",
      (taken) => ({
        id: uniqueId(`${slugify(data.title)}-${data.date.slice(0, 7)}`, taken),
        date: data.date,
        title: data.title,
        ...(data.description ? { description: data.description } : {}),
        video: data.video,
        ...(data.speakerName
          ? { speaker: { name: data.speakerName, ...(data.speakerRole ? { role: data.speakerRole } : {}) } }
          : {}),
        ...(Object.keys(en).length ? { en } : {}),
      }),
      (e) => newsSchema.safeParse(e),
      `la vidéo « ${data.title} »`,
      undefined,
      data.editId,
    );
  });

const eventInput = z.object({
  editId,
  title: z.string().trim().min(1, "titre requis").max(150),
  date,
  time,
  /** Dernier jour, pour un salon sur plusieurs jours (vide sinon). */
  endDate: z.union([date, z.literal("")]).default(""),
  location: z.string().trim().min(1, "lieu requis").max(200),
  sector: opt,
  description: z.string().trim().min(1, "description requise").max(1000),
  external_url: z.string().trim().url("lien de l'événement invalide"),
  price: opt,
  why: opt,
  source: z.string().trim().min(1, "source requise : la page officielle où la date a été vérifiée"),
  en: z.object({
    title: z.string().trim().min(1, "titre anglais requis"),
    description: opt,
    location: opt,
    sector: opt,
  }),
});

export const adminAddEvent = createServerFn({ method: "POST" })
  .inputValidator((d) => eventInput.parse(d))
  .handler(async ({ data }): Promise<AdminResult> => {
    if (!(await requireLogin())) return NOT_LOGGED;
    const en = Object.fromEntries(Object.entries(data.en).filter(([, v]) => v));
    return appendEntry(
      "evenements",
      (taken) => ({
        id: uniqueId(`${slugify(data.title)}-${data.date.slice(0, 7)}`, taken),
        title: data.title,
        description: data.description,
        start_at: parisIso(data.date, data.time),
        ...(data.endDate > data.date ? { end_at: parisIso(data.endDate, "18:00") } : {}),
        location: data.location,
        ...(data.sector ? { sector: data.sector } : {}),
        external_url: data.external_url,
        ...(data.price ? { price: data.price } : {}),
        ...(data.why ? { why: data.why } : {}),
        source: data.source,
        en,
      }),
      (e) => externalEventSchema.safeParse(e),
      `l'événement « ${data.title} »`,
      undefined,
      data.editId,
    );
  });

/* ---------------------------------------------------------------- Suppression */

export const adminRemove = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ kind: z.enum(["cercles", "actualites", "evenements"]), id: z.string().regex(/^[a-z0-9-]+$/) }).parse(d),
  )
  .handler(async ({ data }): Promise<AdminResult> => {
    if (!(await requireLogin())) return NOT_LOGGED;
    const { githubConfigured, writeFile, readFile } = await import("./github.server");
    if (!githubConfigured()) return { ok: false, error: "Secret GITHUB_TOKEN manquant dans Lovable." };
    try {
      const { list, sha } = await readJson(data.kind);
      const item = list.find((e) => e["id"] === data.id);
      if (!item) return { ok: false, error: "Élément introuvable (déjà retiré ?)." };
      const rest = list.filter((e) => e["id"] !== data.id);
      await writeFile(FILES[data.kind], `${JSON.stringify(rest, null, 2)}\n`,
        `Espace équipe : retire « ${String(item["title"])} »`, sha);
      if (data.kind === "cercles") {
        const map = await readFile(FILES.sitemap);
        if (map) {
          await writeFile(FILES.sitemap, sitemapRemove(map.text, `/agenda/cercle-${data.id}`),
            `Espace équipe : retire « ${String(item["title"])} » du plan du site`, map.sha);
        }
      }
      return { ok: true, message: PUBLISH };
    } catch (e) {
      return githubError(e);
    }
  });

/* ---------------------------------------------------------------- Newsletter */

/**
 * Annonce d'un cercle aux abonnés de la newsletter (e-mail envoyé depuis le Gmail du compte Pro'pulse).
 * À faire APRÈS la publication dans Lovable, sinon le lien de l'e-mail mène à une page pas encore en ligne.
 */
export const adminAnnounce = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().regex(/^[a-z0-9-]+$/) }).parse(d))
  .handler(async ({ data }): Promise<AdminResult> => {
    if (!(await requireLogin())) return NOT_LOGGED;
    const nl = await import("./newsletter.server");
    if (!nl.newsletterConfigured()) {
      return { ok: false, error: "Newsletter pas encore branchée : secrets NEWSLETTER_WEBHOOK_URL et NEWSLETTER_SECRET manquants dans Lovable." };
    }
    // Le cercle tel qu'il est publié sur le site (fichier embarqué), pour que l'e-mail corresponde à la page.
    const { findFileCircle } = await import("./circles-file");
    const circle = findFileCircle(`cercle-${data.id}`);
    if (!circle) {
      return { ok: false, error: "Ce cercle n'est pas encore en ligne : publie d'abord dans Lovable, puis annonce-le." };
    }
    if (circle.hidden) return { ok: false, error: "Ce cercle est masqué (test) : il ne peut pas être annoncé." };
    if (new Date(circle.start_at).getTime() < Date.now()) return { ok: false, error: "Ce cercle est déjà passé." };
    const { formatDay, formatTime, capitalize } = await import("./format");
    const { SITE_URL } = await import("./brand");
    const en = circle.en ?? {};
    const text = (lang: "fr" | "en") => {
      const title = lang === "en" ? (en.title ?? circle.title) : circle.title;
      const location = lang === "en" ? (en.location ?? circle.location) : circle.location;
      const when = `${capitalize(formatDay(circle.start_at, lang))}, ${formatTime(circle.start_at, lang)}`;
      const who = circle.speaker_name
        ? `${lang === "en" ? "With" : "Avec"} ${circle.speaker_name}${
            (lang === "en" ? (en.speaker_role ?? circle.speaker_role) : circle.speaker_role)
              ? `, ${lang === "en" ? (en.speaker_role ?? circle.speaker_role) : circle.speaker_role}`
              : ""
          }`
        : "";
      return lang === "en"
        ? {
            subject: `New Pro'pulse circle: ${title}`,
            body: [`A new circle is coming up: ${title}.`, "", when, location ?? "", who, "", "Seats are limited."]
              .filter((l, i, a) => l !== "" || a[i - 1] !== "")
              .join("\n"),
            cta: "Request your seat",
          }
        : {
            subject: `Nouveau cercle Pro'pulse : ${title}`,
            body: [`Un nouveau cercle arrive : ${title}.`, "", when, location ?? "", who, "", "Les places sont limitées."]
              .filter((l, i, a) => l !== "" || a[i - 1] !== "")
              .join("\n"),
            cta: "Demander ta place",
          };
    };
    const res = await nl.callNewsletter({
      action: "announce",
      fr: text("fr"),
      en: text("en"),
      url: `${SITE_URL}/agenda/cercle-${data.id}`,
      unsubscribeBase: nl.newsletterUrl(),
    });
    if (res.ok === true) {
      return { ok: true, message: `Annonce envoyée à ${res.sent ?? 0} abonné·e(s).` };
    }
    if (res.code === "quota") {
      return {
        ok: false,
        error: `Gmail limite les envois : il reste ${res.remaining ?? 0} e-mails aujourd'hui pour ${res.needed ?? "?"} abonné·e(s). Réessaie demain.`,
      };
    }
    if (res.code === "forbidden") {
      return { ok: false, error: "Le script newsletter refuse le mot de passe : NEWSLETTER_SECRET doit être identique à la ligne SECRET du script." };
    }
    return { ok: false, error: "L'envoi de la newsletter a échoué. Vérifie le script du tableur newsletter (voir les logs)." };
  });

/* ---------------------------------------------------------------- Mailings */

const NL_MISSING = "Newsletter pas encore branchée : secrets NEWSLETTER_WEBHOOK_URL et NEWSLETTER_SECRET manquants dans Lovable.";
const NL_OLD_SCRIPT =
  "Le script du tableur newsletter n'est pas à jour : colle la dernière version de outils/google-sheets/newsletter.gs, puis Déployer → Gérer les déploiements → crayon → Nouvelle version.";

function newsletterError(res: { code?: string; remaining?: number; needed?: number; max?: number }): AdminResult {
  if (res.code === "config") return { ok: false, error: NL_MISSING };
  if (res.code === "forbidden") {
    return { ok: false, error: "Le script newsletter refuse le mot de passe : NEWSLETTER_SECRET doit être identique à la ligne SECRET du script." };
  }
  if (res.code === "unknown") return { ok: false, error: NL_OLD_SCRIPT };
  if (res.code === "quota") {
    return {
      ok: false,
      error: `Gmail limite les envois : il reste ${res.remaining ?? 0} e-mails aujourd'hui pour ${res.needed ?? "?"} destinataire(s). Réessaie demain ou réduis la liste.`,
    };
  }
  if (res.code === "tooMany") return { ok: false, error: `${res.max ?? 100} destinataires maximum par envoi (limite Gmail).` };
  return { ok: false, error: "Le script du tableur newsletter a échoué. Regarde ses « Exécutions » dans Apps Script." };
}

export type MailingInfo =
  | { ok: true; templates: { name: string; subject: string; body: string }[]; subscribers: number | null; quota: number | null }
  | { ok: false; error: string };

/** Modèles enregistrés, nombre d'abonnés et e-mails encore possibles aujourd'hui. */
export const adminMailingInfo = createServerFn({ method: "POST" }).handler(async (): Promise<MailingInfo> => {
  if (!(await requireLogin())) return NOT_LOGGED;
  const nl = await import("./newsletter.server");
  if (!nl.newsletterConfigured()) return { ok: false, error: NL_MISSING };
  const [tpl, count] = await Promise.all([nl.callNewsletter({ action: "templates" }), nl.callNewsletter({ action: "count" })]);
  if (tpl.ok !== true) return newsletterError(tpl) as { ok: false; error: string };
  return {
    ok: true,
    templates: tpl.templates ?? [],
    subscribers: typeof count.count === "number" ? count.count : null,
    quota: typeof count.quota === "number" ? count.quota : null,
  };
});

const templateInput = z.object({
  name: z.string().trim().min(1, "Donne un nom au modèle.").max(100),
  subject: z.string().trim().max(200),
  body: z.string().trim().min(1, "Le texte est vide.").max(10000),
});

export const adminSaveTemplate = createServerFn({ method: "POST" })
  .inputValidator((d) => templateInput.parse(d))
  .handler(async ({ data }): Promise<AdminResult> => {
    if (!(await requireLogin())) return NOT_LOGGED;
    const nl = await import("./newsletter.server");
    const res = await nl.callNewsletter({ action: "saveTemplate", ...data });
    return res.ok === true ? { ok: true, message: `Modèle « ${data.name} » enregistré.` } : newsletterError(res);
  });

export const adminDeleteTemplate = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ name: z.string().trim().min(1).max(100) }).parse(d))
  .handler(async ({ data }): Promise<AdminResult> => {
    if (!(await requireLogin())) return NOT_LOGGED;
    const nl = await import("./newsletter.server");
    const res = await nl.callNewsletter({ action: "deleteTemplate", name: data.name });
    return res.ok === true ? { ok: true, message: `Modèle « ${data.name} » supprimé.` } : newsletterError(res);
  });

const sendInput = z
  .object({
    subject: z.string().trim().min(1, "L'objet est vide.").max(200),
    body: z.string().trim().min(1, "Le texte est vide.").max(10000),
    audience: z.enum(["abonnes", "liste"]),
    recipients: z
      .array(z.object({ email: z.string().trim().toLowerCase().email(), firstName: z.string().trim().max(80) }))
      .max(100, "100 destinataires maximum par envoi (limite Gmail).")
      .default([]),
  })
  .refine((d) => d.audience === "abonnes" || d.recipients.length > 0, { message: "Ajoute au moins une adresse." });

/** Envoie un mailing personnalisé (prénom) depuis le Gmail Pro'pulse. */
export const adminSendMailing = createServerFn({ method: "POST" })
  .inputValidator((d) => sendInput.parse(d))
  .handler(async ({ data }): Promise<AdminResult> => {
    if (!(await requireLogin())) return NOT_LOGGED;
    const { usesCircle } = await import("./mailing");
    if (usesCircle(data.subject + data.body)) {
      return { ok: false, error: "Le texte contient encore {cercle}, {date}… : choisis un cercle ou retire ces mots." };
    }
    const nl = await import("./newsletter.server");
    const res = await nl.callNewsletter({
      action: "send",
      subject: data.subject,
      body: data.body,
      audience: data.audience,
      recipients: data.audience === "liste" ? data.recipients : [],
      unsubscribeBase: nl.newsletterUrl(),
    });
    if (res.ok === true) return { ok: true, message: `Mailing envoyé à ${res.sent ?? 0} personne(s).` };
    return newsletterError(res);
  });
