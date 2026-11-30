/**
 * Pro'pulse : reçoit les demandes de place envoyées par le site et les range dans ce tableur,
 * un onglet par cercle (créé automatiquement au premier inscrit).
 *
 * Installation : voir outils/google-sheets/README.md dans le dépôt GitHub.
 * Seule ligne à modifier : SECRET ci-dessous. Mettre exactement la même valeur dans le secret
 * Lovable GOOGLE_SHEET_SECRET. Sans ce mot de passe, personne ne peut écrire dans le tableur.
 */
const SECRET = "REMPLACER-PAR-UN-MOT-DE-PASSE-LONG";

const HEADERS = [
  "Date de la demande",
  "Prénom",
  "Nom",
  "E-mail",
  "Pourquoi ce cercle",
  "Question pour l'intervenant·e",
  "Statut (à remplir par l'équipe)",
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000); // évite que deux inscriptions simultanées s'écrasent
  try {
    const data = JSON.parse(e.postData.contents);
    if (SECRET.indexOf("REMPLACER") === 0 || data.secret !== SECRET) {
      return reply({ ok: false, code: "forbidden" });
    }
    const tab = String(data.tab || "Sans titre").slice(0, 100);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(tab);
    if (!sheet) {
      sheet = ss.insertSheet(tab);
      sheet.appendRow(HEADERS);
      sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold").setBackground("#B8F2E6");
      sheet.setFrozenRows(1);
      sheet.setColumnWidths(5, 2, 360);
    }
    const email = String(data.email || "").trim().toLowerCase();
    const last = sheet.getLastRow();
    if (last > 1) {
      const emails = sheet.getRange(2, 4, last - 1, 1).getValues().map((r) => String(r[0]).toLowerCase());
      if (emails.indexOf(email) !== -1) return reply({ ok: false, code: "duplicate" });
    }
    sheet.appendRow([
      new Date(),
      clean(data.firstName),
      clean(data.lastName),
      clean(email),
      clean(data.motivation),
      clean(data.questions),
      "",
    ]);
    return reply({ ok: true });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, code: "error" });
  } finally {
    lock.releaseLock();
  }
}

/** Empêche une réponse commençant par = + - @ d'être lue comme une formule. */
function clean(value) {
  const s = String(value || "").slice(0, 2000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
