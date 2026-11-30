/**
 * Pro'pulse : newsletter. À coller dans le Google Sheet « newsletter » du compte Pro'pulse
 * (Extensions → Apps Script), puis à déployer en Application Web. Voir outils/google-sheets/README.md.
 *
 * - Le site y range les inscriptions (onglet « Abonnés »).
 * - Le bouton « Annoncer » de l'espace équipe envoie un e-mail à tous les abonnés actifs (depuis Gmail).
 * - La section « Mailings » de l'espace équipe envoie des e-mails personnalisés (prénom) aux abonnés
 *   ou à une liste d'adresses collée à la main, et range les modèles de l'équipe (onglet « Modèles »).
 * - Chaque e-mail aux abonnés contient un lien de désinscription en un clic (obligatoire, RGPD).
 *
 * Seule ligne à modifier : SECRET (même valeur que le secret Lovable NEWSLETTER_SECRET).
 */
const SECRET = "REMPLACER-PAR-UN-MOT-DE-PASSE-LONG";

const TAB = "Abonnés";
const HEADERS = ["Date d'inscription", "Prénom", "E-mail", "Langue", "Statut", "Date de désinscription"];
const COL = { firstName: 2, email: 3, lang: 4, status: 5, left: 6 };
const LOG_TAB = "Envois";

const TPL_TAB = "Modèles";
const TPL_HEADERS = ["Nom du modèle", "Objet", "Texte", "Modifié le"];
const MAX_RECIPIENTS = 100; // limite Gmail gratuite : environ 100 e-mails par jour

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, code: "error" });
  }
  if (SECRET.indexOf("REMPLACER") === 0 || data.secret !== SECRET) return reply({ ok: false, code: "forbidden" });
  try {
    // Les envois ne prennent pas le verrou : une inscription pendant un envoi n'attend pas.
    if (data.action === "announce") return announce_(data);
    if (data.action === "send") return send_(data);
    if (data.action === "count") return reply({ ok: true, count: actifs_().length, quota: MailApp.getRemainingDailyQuota() });
    if (data.action === "templates") return reply({ ok: true, templates: modeles_() });
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (data.action === "subscribe") return subscribe_(data);
      if (data.action === "saveTemplate") return saveTemplate_(data);
      if (data.action === "deleteTemplate") return deleteTemplate_(data);
    } finally {
      lock.releaseLock();
    }
    return reply({ ok: false, code: "unknown" });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, code: "error" });
  }
}

/** Lien de désinscription : https://…/exec?u=<e-mail>&t=<jeton>. */
function doGet(e) {
  const email = String((e.parameter && e.parameter.u) || "").trim().toLowerCase();
  const token = String((e.parameter && e.parameter.t) || "");
  if (!email || token !== jeton_(email)) return page_("Lien de désinscription invalide ou incomplet.");
  const sheet = feuille_();
  const row = ligneDe_(sheet, email);
  if (row > 0 && sheet.getRange(row, COL.status).getValue() !== "désinscrit") {
    sheet.getRange(row, COL.status).setValue("désinscrit");
    sheet.getRange(row, COL.left).setValue(new Date());
  }
  return page_("C'est fait : tu ne recevras plus la newsletter Pro'pulse. / You have been unsubscribed.");
}

function subscribe_(data) {
  const email = String(data.email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return reply({ ok: false, code: "invalid" });
  const sheet = feuille_();
  const row = ligneDe_(sheet, email);
  if (row > 0) {
    // Déjà inscrit : on réactive si besoin, sans doublon.
    sheet.getRange(row, COL.status).setValue("actif");
    sheet.getRange(row, COL.left).setValue("");
    return reply({ ok: true, already: true });
  }
  sheet.appendRow([new Date(), clean_(data.firstName), email, data.lang === "en" ? "en" : "fr", "actif", ""]);
  return reply({ ok: true });
}

/** Annonce d'un cercle : un e-mail simple à chaque abonné actif, dans sa langue. */
function announce_(data) {
  const cibles = actifs_();
  if (cibles.length === 0) return reply({ ok: true, sent: 0 });
  const quota = MailApp.getRemainingDailyQuota();
  if (cibles.length > quota) return reply({ ok: false, code: "quota", remaining: quota, needed: cibles.length });
  const base = String(data.unsubscribeBase || "");
  cibles.forEach(function (c) {
    const t = c.lang === "en" && data.en ? data.en : data.fr;
    const lien = base + "?u=" + encodeURIComponent(c.email) + "&t=" + jeton_(c.email);
    const bonjour = (c.lang === "en" ? "Hello" : "Bonjour") + (c.firstName ? " " + c.firstName : "") + ",";
    const pied =
      c.lang === "en"
        ? "You receive this email because you subscribed to the Pro'pulse newsletter. Unsubscribe: "
        : "Tu reçois cet e-mail car tu t'es inscrit·e à la newsletter Pro'pulse. Se désinscrire : ";
    MailApp.sendEmail({
      to: c.email,
      subject: t.subject,
      name: "Pro'pulse",
      body: [bonjour, "", t.body, "", t.cta + " : " + data.url, "", "— L'équipe Pro'pulse", "", pied + lien].join("\n"),
    });
  });
  journal_(data.fr.subject, cibles.length, "Annonce aux abonnés");
  return reply({ ok: true, sent: cibles.length });
}

/**
 * Mailing de l'espace équipe : objet et texte en français, {prenom} remplacé pour chaque personne.
 * audience « abonnes » : abonnés actifs (avec lien de désinscription) ; « liste » : data.recipients.
 */
function send_(data) {
  const subject = String(data.subject || "").slice(0, 200);
  const body = String(data.body || "").slice(0, 10000);
  if (!subject || !body) return reply({ ok: false, code: "invalid" });
  const abonnes = data.audience === "abonnes";
  const cibles = abonnes
    ? actifs_()
    : (Array.isArray(data.recipients) ? data.recipients : [])
        .map(function (r) {
          return { email: String((r && r.email) || "").trim().toLowerCase(), firstName: String((r && r.firstName) || "").slice(0, 80) };
        })
        .filter(function (r) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r.email); });
  if (cibles.length === 0) return reply({ ok: true, sent: 0 });
  if (cibles.length > MAX_RECIPIENTS) return reply({ ok: false, code: "tooMany", max: MAX_RECIPIENTS });
  const quota = MailApp.getRemainingDailyQuota();
  if (cibles.length > quota) return reply({ ok: false, code: "quota", remaining: quota, needed: cibles.length });
  const base = String(data.unsubscribeBase || "");
  let sent = 0;
  cibles.forEach(function (c) {
    let texte = prenom_(body, c.firstName);
    if (abonnes) {
      const lien = base + "?u=" + encodeURIComponent(c.email) + "&t=" + jeton_(c.email);
      texte += "\n\n—\nTu reçois cet e-mail car tu t'es inscrit·e à la newsletter Pro'pulse. Se désinscrire : " + lien;
    }
    MailApp.sendEmail({ to: c.email, subject: prenom_(subject, c.firstName), name: "Pro'pulse", body: texte });
    sent++;
  });
  journal_(subject, sent, abonnes ? "Mailing aux abonnés" : "Mailing à une liste");
  return reply({ ok: true, sent: sent });
}

/** « Bonjour {prenom}, » → « Bonjour Léa, » ou « Bonjour, » quand le prénom manque. */
function prenom_(texte, prenom) {
  const p = String(prenom || "").trim();
  return texte.replace(/(\s?)\{prenom\}/g, function (_, sp) { return p ? sp + p : ""; });
}

function journal_(objet, nombre, type) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let log = ss.getSheetByName(LOG_TAB);
  if (!log) {
    log = ss.insertSheet(LOG_TAB);
    log.appendRow(["Date d'envoi", "Objet", "Destinataires", "Type"]);
    log.getRange(1, 1, 1, 4).setFontWeight("bold");
  }
  log.appendRow([new Date(), objet, nombre, type]);
}

/* ---------- Modèles de l'équipe (onglet « Modèles », modifiable aussi à la main) ---------- */

function feuilleModeles_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(TPL_TAB);
  if (!sheet) {
    sheet = ss.insertSheet(TPL_TAB);
    sheet.appendRow(TPL_HEADERS);
    sheet.getRange(1, 1, 1, TPL_HEADERS.length).setFontWeight("bold").setBackground("#B8F2E6");
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(3, 480);
  }
  return sheet;
}

function modeles_() {
  const sheet = feuilleModeles_();
  const last = sheet.getLastRow();
  if (last < 2) return [];
  return sheet
    .getRange(2, 1, last - 1, 3)
    .getValues()
    .filter(function (r) { return r[0] && r[2]; })
    .map(function (r) { return { name: String(r[0]), subject: String(r[1]), body: String(r[2]) }; });
}

function ligneModele_(sheet, name) {
  const last = sheet.getLastRow();
  if (last < 2) return 0;
  const noms = sheet.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return String(r[0]); });
  const i = noms.indexOf(name);
  return i === -1 ? 0 : i + 2;
}

function saveTemplate_(data) {
  const name = String(data.name || "").trim().slice(0, 100);
  if (!name || !data.body) return reply({ ok: false, code: "invalid" });
  const values = [clean_(name), texte_(data.subject, 200), texte_(data.body, 10000), new Date()];
  const sheet = feuilleModeles_();
  const row = ligneModele_(sheet, values[0]);
  if (row > 0) sheet.getRange(row, 1, 1, 4).setValues([values]);
  else sheet.appendRow(values);
  return reply({ ok: true });
}

function deleteTemplate_(data) {
  const sheet = feuilleModeles_();
  const row = ligneModele_(sheet, clean_(String(data.name || "").trim().slice(0, 100)));
  if (row > 0) sheet.deleteRow(row);
  return reply({ ok: true });
}

/** Texte long rangé dans une cellule (protégé contre les formules). */
function texte_(value, max) {
  const s = String(value || "").slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function feuille_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(TAB);
  if (!sheet) {
    sheet = ss.insertSheet(TAB, 0);
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold").setBackground("#B8F2E6");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ligneDe_(sheet, email) {
  const last = sheet.getLastRow();
  if (last < 2) return 0;
  const emails = sheet.getRange(2, COL.email, last - 1, 1).getValues().map(function (r) {
    return String(r[0]).toLowerCase();
  });
  const i = emails.indexOf(email);
  return i === -1 ? 0 : i + 2;
}

function actifs_() {
  const sheet = feuille_();
  const last = sheet.getLastRow();
  if (last < 2) return [];
  return sheet
    .getRange(2, 1, last - 1, HEADERS.length)
    .getValues()
    .filter(function (r) { return r[COL.status - 1] === "actif" && r[COL.email - 1]; })
    .map(function (r) {
      return { firstName: String(r[COL.firstName - 1]), email: String(r[COL.email - 1]), lang: String(r[COL.lang - 1]) };
    });
}

/** Jeton de désinscription : propre à chaque adresse, impossible à deviner sans SECRET. */
function jeton_(email) {
  const sig = Utilities.computeHmacSha256Signature(email.toLowerCase(), SECRET);
  return Utilities.base64EncodeWebSafe(sig).replace(/=+$/, "").slice(0, 24);
}

function clean_(value) {
  const s = String(value || "").slice(0, 80);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function page_(texte) {
  return HtmlService.createHtmlOutput(
    '<div style="font-family:sans-serif;max-width:480px;margin:60px auto;text-align:center;color:#1E2A80">' +
      "<h1 style=\"color:#4361EE\">Pro'pulse</h1><p>" + texte + "</p></div>",
  ).setTitle("Pro'pulse : newsletter");
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
