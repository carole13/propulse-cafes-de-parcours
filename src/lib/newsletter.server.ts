/**
 * Newsletter : envoie les inscriptions et les annonces au script Google du tableur « newsletter »
 * (compte Pro'pulse). Voir outils/google-sheets/newsletter.gs et README.md.
 * Secrets Lovable : NEWSLETTER_WEBHOOK_URL (adresse /exec du script) et NEWSLETTER_SECRET.
 */
export const newsletterConfigured = () =>
  Boolean(process.env["NEWSLETTER_WEBHOOK_URL"]?.trim() && process.env["NEWSLETTER_SECRET"]?.trim());

/** Adresse du script : sert aussi de base aux liens de désinscription des e-mails. */
export const newsletterUrl = () => process.env["NEWSLETTER_WEBHOOK_URL"]?.trim() ?? "";

export type NewsletterReply = {
  ok?: boolean;
  code?: string;
  sent?: number;
  remaining?: number;
  needed?: number;
  max?: number;
  count?: number;
  quota?: number;
  templates?: { name: string; subject: string; body: string }[];
};

export async function callNewsletter(payload: Record<string, unknown>): Promise<NewsletterReply> {
  const url = newsletterUrl();
  const secret = process.env["NEWSLETTER_SECRET"]?.trim();
  if (!url || !secret) return { ok: false, code: "config" };
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ secret, ...payload }),
      redirect: "follow",
    });
    const text = await res.text();
    try {
      return JSON.parse(text) as NewsletterReply;
    } catch {
      console.error("Newsletter : réponse inattendue du script Google", res.status, text.slice(0, 200));
      return { ok: false, code: "error" };
    }
  } catch (e) {
    console.error("Newsletter : script Google injoignable", e);
    return { ok: false, code: "error" };
  }
}
