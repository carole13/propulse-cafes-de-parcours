/** Petites fonctions de l'espace équipe, sans dépendance serveur (testées dans admin-utils.test.ts). */

/** « Le conseil, vu de l'intérieur » → « le-conseil-vu-de-l-interieur » (50 caractères max). */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/g, "");
}

/** Identifiant libre : ajoute -2, -3… si `base` est déjà pris. */
export function uniqueId(base: string, taken: string[]): string {
  if (!taken.includes(base)) return base;
  let i = 2;
  while (taken.includes(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}

/** Date et heure saisies à Paris → ISO avec le bon décalage (hiver +01:00, été +02:00). */
export function parisIso(date: string, time: string): string {
  const guess = new Date(`${date}T${time}:00Z`);
  const name =
    new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Paris", timeZoneName: "shortOffset" })
      .formatToParts(guess)
      .find((p) => p.type === "timeZoneName")?.value ?? "GMT+1";
  const m = name.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  const offset = m ? `${m[1]}${(m[2] ?? "1").padStart(2, "0")}:${m[3] ?? "00"}` : "+01:00";
  return `${date}T${time}:00${offset}`;
}

const SITEMAP_BASE = "https://propulse-students.lovable.app";

/** Ajoute l'adresse d'une page au sitemap (avant </urlset>), sans doublon. */
export function sitemapAdd(xml: string, path: string): string {
  const line = `  <url><loc>${SITEMAP_BASE}${path}</loc></url>`;
  if (xml.includes(`<loc>${SITEMAP_BASE}${path}</loc>`)) return xml;
  return xml.replace("</urlset>", `${line}\n</urlset>`);
}

/** Retire l'adresse d'une page du sitemap. */
export function sitemapRemove(xml: string, path: string): string {
  return xml
    .split("\n")
    .filter((l) => !l.includes(`<loc>${SITEMAP_BASE}${path}</loc>`))
    .join("\n");
}

/**
 * Modification : garde l'identifiant (donc l'adresse de la page) et les réglages absents du
 * formulaire (cercle masqué, mode d'inscription, image, photo déjà en ligne).
 */
export function mergeEdit(old: Record<string, unknown>, next: Record<string, unknown>, id: string) {
  const kept = Object.fromEntries(
    ["masque", "inscription", "image"].filter((k) => k in old).map((k) => [k, old[k]]),
  );
  const merged: Record<string, unknown> = { ...kept, ...next, id };
  const oldSpeaker = old["speaker"] as { photo?: string } | undefined;
  const newSpeaker = merged["speaker"] as { photo?: string } | undefined;
  if (oldSpeaker?.photo && newSpeaker && !newSpeaker.photo) merged["speaker"] = { ...newSpeaker, photo: oldSpeaker.photo };
  return merged;
}
