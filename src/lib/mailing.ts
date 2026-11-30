/**
 * Mailings de l'espace équipe : modèles prêts à l'emploi, remplissage des infos d'un cercle
 * et lecture d'une liste d'adresses collée à la main.
 *
 * Mots à trous disponibles dans l'objet et le texte :
 *   {prenom}       remplacé pour CHAQUE destinataire par le script Google (vide → « Bonjour, »)
 *   {cercle} {date} {lieu} {intervenant} {lien}   remplis ici quand un cercle est choisi
 *   {site}         adresse du site
 * Une ligne dont un mot à trous du cercle est vide (ex. pas d'intervenant) est retirée.
 */
import { capitalize, formatDay, formatTime } from "./format";
import { SITE_URL } from "./brand";

export type MailTemplate = { name: string; subject: string; body: string };

/** Modèles fournis avec le site (non supprimables ; on peut les modifier avant l'envoi). */
export const BUILTIN_TEMPLATES: (MailTemplate & { id: string; needsCircle: boolean })[] = [
  {
    id: "annonce",
    name: "Annonce d'un cercle (2 à 3 semaines avant)",
    needsCircle: true,
    subject: "Prochain cercle Pro'pulse : {cercle}",
    body: [
      "Bonjour {prenom},",
      "",
      "Un nouveau cercle Pro'pulse arrive dans quelques semaines : {cercle}.",
      "",
      "Date : {date}",
      "Lieu : {lieu}",
      "Avec : {intervenant}",
      "",
      "Un moment en petit comité pour poser toutes tes questions à un·e professionnel·le et découvrir un parcours de l'intérieur. Les places sont limitées : demande la tienne dès maintenant.",
      "",
      "Demander ta place : {lien}",
      "",
      "À très vite,",
      "L'équipe Pro'pulse",
    ].join("\n"),
  },
  {
    id: "merci",
    name: "Remerciement après un cercle",
    needsCircle: true,
    subject: "Merci d'être venu·e au cercle {cercle}",
    body: [
      "Bonjour {prenom},",
      "",
      "Merci d'avoir participé au cercle Pro'pulse « {cercle} » ! On espère que cette rencontre t'a donné des idées pour la suite.",
      "",
      "Une remarque, une question, une envie de thème pour un prochain cercle ? Réponds simplement à cet e-mail : on lit tout.",
      "",
      "Pour ne rater aucun prochain cercle, abonne-toi à la newsletter : {site}/newsletter",
      "Et retrouve les coulisses sur Instagram : @propulse.students",
      "",
      "Merci encore,",
      "L'équipe Pro'pulse",
    ].join("\n"),
  },
];

export const CIRCLE_FIELDS = ["cercle", "date", "lieu", "intervenant", "lien"] as const;

/** Le texte contient-il des infos de cercle à remplir ? */
export const usesCircle = (text: string) => CIRCLE_FIELDS.some((f) => text.includes(`{${f}}`));

/** Valeurs des mots à trous pour un cercle (entrée de src/data/cercles.json). */
export function circleValues(c: Record<string, unknown>): Record<string, string> {
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const speaker = (c["speaker"] ?? {}) as Record<string, unknown>;
  const start = str(c["start_at"]);
  const name = str(speaker["name"]);
  const role = str(speaker["role"]);
  return {
    cercle: str(c["title"]),
    date: start ? `${capitalize(formatDay(start, "fr"))}, ${formatTime(start, "fr")}` : "",
    lieu: str(c["location"]),
    intervenant: name ? (role ? `${name}, ${role}` : name) : "",
    lien: str(c["id"]) ? `${SITE_URL}/agenda/cercle-${str(c["id"])}` : "",
  };
}

/** Remplit {site} et les infos du cercle ; {prenom} reste pour le script Google. */
export function fillTemplate(text: string, values: Record<string, string> | null): string {
  const withSite = text.replace(/\{site\}/g, SITE_URL);
  if (!values) return withSite;
  return withSite
    .split("\n")
    .filter((line) => !CIRCLE_FIELDS.some((f) => line.includes(`{${f}}`) && !values[f]))
    .join("\n")
    .replace(/\{(cercle|date|lieu|intervenant|lien)\}/g, (_, f: string) => values[f] ?? "");
}

/** Aperçu pour un destinataire : même règle que le script (« Bonjour {prenom}, » → « Bonjour, »). */
export const personalize = (text: string, firstName: string) =>
  text.replace(/(\s?)\{prenom\}/g, (_, sp: string) => (firstName ? sp + firstName : ""));

export type Recipient = { email: string; firstName: string };

const EMAIL = /^[^@\s<>,;]+@[^@\s<>,;]+\.[^@\s<>,;]+$/;

/**
 * Liste collée à la main, une personne par ligne :
 *   « Léa ; lea@univ.fr », « Léa, lea@univ.fr », « Léa Martin <lea@univ.fr> » ou « lea@univ.fr ».
 * Seul le premier mot du nom est gardé comme prénom. Doublons retirés.
 */
export function parseRecipients(text: string): { recipients: Recipient[]; invalid: string[] } {
  const recipients: Recipient[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const found = line.match(/[^\s<>,;]+@[^\s<>,;]+/);
    const email = found?.[0].toLowerCase() ?? "";
    if (!found || !EMAIL.test(email)) {
      invalid.push(line);
      continue;
    }
    if (seen.has(email)) continue;
    seen.add(email);
    const rest = line.replace(found[0], " ").replace(/[<>,;"]/g, " ").trim();
    recipients.push({ email, firstName: (rest.split(/\s+/)[0] ?? "").slice(0, 80) });
  }
  return { recipients, invalid };
}
