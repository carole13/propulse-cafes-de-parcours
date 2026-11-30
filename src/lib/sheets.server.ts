/**
 * Envoie une demande de place (cercle du fichier src/data/cercles.json) dans le Google Sheet
 * de l'équipe, un onglet par cercle.
 *
 * Le Sheet reçoit les réponses par un petit script Google (Apps Script) rattaché au tableur :
 * voir outils/google-sheets/README.md. Deux secrets dans Lovable (Cloud → Secrets) :
 *   - GOOGLE_SHEET_WEBHOOK_URL : l'adresse « Application Web » du script (…/exec) ;
 *   - GOOGLE_SHEET_SECRET      : un mot de passe inventé, le même que dans le script.
 * Rien de cela n'est dans le code : sans le secret, personne ne peut écrire dans le tableur.
 */

export type SheetRow = {
  tab: string;
  eventTitle: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  motivation: string;
  questions: string;
  /** Nombre de places : le script refuse la demande (« full ») quand l'onglet est plein. */
  capacity?: number;
};

/** Message du formulaire « Vous êtes pro ? » : rangé dans l'onglet « Messages des pros ». */
export type ContactRow = {
  kind: "contact";
  name: string;
  email: string;
  companyRole: string;
  message: string;
};

export type SheetResult = { ok: true } | { ok: false; code: "duplicate" | "full" | "error" };

/** Le Google Sheet est-il branché (les deux secrets sont remplis) ? */
export const sheetConfigured = () =>
  Boolean(process.env["GOOGLE_SHEET_WEBHOOK_URL"] && process.env["GOOGLE_SHEET_SECRET"]);

export async function appendToSheet(row: SheetRow | ContactRow): Promise<SheetResult> {
  const url = process.env["GOOGLE_SHEET_WEBHOOK_URL"];
  const secret = process.env["GOOGLE_SHEET_SECRET"];
  if (!url || !secret) {
    console.error("GOOGLE_SHEET_WEBHOOK_URL ou GOOGLE_SHEET_SECRET manquant dans les secrets Lovable");
    return { ok: false, code: "error" };
  }
  try {
    // text/plain : Apps Script lit le corps tel quel (e.postData.contents).
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ secret, ...row }),
      redirect: "follow",
    });
    const text = await res.text();
    let json: { ok?: boolean; code?: string };
    try {
      json = JSON.parse(text) as { ok?: boolean; code?: string };
    } catch {
      console.error("Réponse inattendue du script Google Sheets", res.status, text.slice(0, 200));
      return { ok: false, code: "error" };
    }
    if (json.ok === true) return { ok: true };
    if (json.code === "duplicate") return { ok: false, code: "duplicate" };
    if (json.code === "full") return { ok: false, code: "full" };
    console.error("Le script Google Sheets a refusé la demande", json);
    return { ok: false, code: "error" };
  } catch (e) {
    console.error("Envoi vers Google Sheets impossible", e);
    return { ok: false, code: "error" };
  }
}

/* Nombre de demandes déjà reçues pour un cercle (onglet), mis en cache 30 secondes. */
const countCache = new Map<string, { at: number; count: number }>();

export async function countInSheet(tab: string): Promise<number | null> {
  const cached = countCache.get(tab);
  if (cached && Date.now() - cached.at < 30_000) return cached.count;
  const url = process.env["GOOGLE_SHEET_WEBHOOK_URL"];
  const secret = process.env["GOOGLE_SHEET_SECRET"];
  if (!url || !secret) return null;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ secret, action: "count", tab }),
      redirect: "follow",
    });
    const json = (await res.json()) as { ok?: boolean; count?: unknown };
    if (json.ok !== true || typeof json.count !== "number") return null;
    countCache.set(tab, { at: Date.now(), count: json.count });
    return json.count;
  } catch (e) {
    console.error("Comptage Google Sheets impossible", e);
    return null;
  }
}

/** Après une nouvelle demande, le compteur doit être relu. */
export const forgetCount = (tab: string) => countCache.delete(tab);
