/**
 * Pro'pulse : reçoit les demandes de place envoyées par le site et les range dans ce tableur,
 * un onglet par cercle (créé automatiquement au premier inscrit), ainsi que les messages du
 * formulaire « Vous êtes pro ? » (onglet « Messages des pros »).
 * Ajoute aussi un menu « Pro'pulse » pour envoyer un e-mail de rappel aux inscrits, depuis Gmail.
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
  "Téléphone",
  "Pourquoi ce cercle",
  "Question pour l'intervenant·e",
  "Statut (à remplir par l'équipe)",
  "Dernier rappel envoyé",
];
// Numéros de colonnes (1 = A).
const COL = { email: 4, status: 8, reminder: 9 };

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000); // évite que deux inscriptions simultanées s'écrasent
  try {
    const data = JSON.parse(e.postData.contents);
    if (SECRET.indexOf("REMPLACER") === 0 || data.secret !== SECRET) {
      return reply({ ok: false, code: "forbidden" });
    }
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (data.kind === "contact") return ajouterMessagePro_(ss, data);
    const tab = String(data.tab || "Sans titre").slice(0, 100);
    // Compteur de places : nombre de demandes déjà reçues pour ce cercle.
    if (data.action === "count") {
      const existing = ss.getSheetByName(tab);
      return reply({ ok: true, count: existing ? Math.max(0, existing.getLastRow() - 1) : 0 });
    }
    let sheet = ss.getSheetByName(tab);
    if (!sheet) {
      sheet = ss.insertSheet(tab);
      sheet.appendRow(HEADERS);
      sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold").setBackground("#B8F2E6");
      sheet.setFrozenRows(1);
      sheet.setColumnWidths(6, 2, 360);
      sheet.getRange("E:E").setNumberFormat("@"); // garde le 0 au début des numéros
    }
    const email = String(data.email || "").trim().toLowerCase();
    const last = sheet.getLastRow();
    // Cercle complet : refusé ici, sous verrou, pour ne jamais dépasser le nombre de places.
    const capacity = Number(data.capacity) || 0;
    if (capacity > 0 && last - 1 >= capacity) return reply({ ok: false, code: "full" });
    if (last > 1) {
      const emails = sheet.getRange(2, COL.email, last - 1, 1).getValues().map((r) => String(r[0]).toLowerCase());
      if (emails.indexOf(email) !== -1) return reply({ ok: false, code: "duplicate" });
    }
    sheet.appendRow([
      new Date(),
      clean(data.firstName),
      clean(data.lastName),
      clean(email),
      // L'apostrophe force le texte : sinon Google Sheets retire le 0 de « 06… ».
      "'" + String(data.phone || "").replace(/[^\d+]/g, ""),
      clean(data.motivation),
      clean(data.questions),
      "",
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

/** Formulaire « Vous êtes pro ? » du site : un seul onglet pour tous les messages. */
const CONTACT_TAB = "Messages des pros";
const CONTACT_HEADERS = ["Date", "Nom", "E-mail", "Entreprise / poste", "Message", "Suivi (à remplir par l'équipe)"];

function ajouterMessagePro_(ss, data) {
  let sheet = ss.getSheetByName(CONTACT_TAB);
  if (!sheet) {
    sheet = ss.insertSheet(CONTACT_TAB, 0); // en premier, pour le voir tout de suite
    sheet.appendRow(CONTACT_HEADERS);
    sheet.getRange(1, 1, 1, CONTACT_HEADERS.length).setFontWeight("bold").setBackground("#FFFD82");
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(5, 420);
  }
  sheet.appendRow([
    new Date(),
    clean(data.name),
    clean(String(data.email || "").trim().toLowerCase()),
    clean(data.companyRole),
    clean(data.message),
    "",
  ]);
  return reply({ ok: true });
}

/** Empêche une réponse commençant par = + - @ d'être lue comme une formule. */
function clean(value) {
  const s = String(value || "").slice(0, 2000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ------------------------------------------------------------------------------------------
 * Menu « Pro'pulse » : e-mail de rappel aux inscrits d'un cercle (onglet ouvert).
 * Les e-mails partent du compte Gmail propriétaire du tableur (gratuit, environ 100 par jour).
 * ---------------------------------------------------------------------------------------- */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Pro'pulse")
    .addItem("Envoyer un rappel aux personnes retenues", "rappelRetenus")
    .addItem("Envoyer un message à tous les inscrits de l'onglet", "rappelTous")
    .addToUi();
}

function rappelRetenus() {
  envoyerRappel_(true);
}

function rappelTous() {
  envoyerRappel_(false);
}

function envoyerRappel_(seulementRetenus) {
  const ui = SpreadsheetApp.getUi();
  const sheet = SpreadsheetApp.getActiveSheet();
  if (sheet.getRange(1, COL.email).getValue() !== "E-mail") {
    ui.alert("Ouvre d'abord l'onglet d'un cercle (celui qui contient les inscriptions).");
    return;
  }
  const last = sheet.getLastRow();
  if (last < 2) {
    ui.alert("Personne n'est inscrit dans cet onglet.");
    return;
  }
  const rows = sheet.getRange(2, 1, last - 1, HEADERS.length).getValues();
  const cibles = [];
  rows.forEach(function (r, i) {
    const statut = String(r[COL.status - 1]).toLowerCase();
    if (seulementRetenus && statut.indexOf("retenu") === -1) return;
    if (!r[COL.email - 1]) return;
    cibles.push({ ligne: i + 2, prenom: String(r[1]), email: String(r[COL.email - 1]) });
  });
  if (cibles.length === 0) {
    ui.alert(
      seulementRetenus
        ? "Aucune personne avec « retenu·e » dans la colonne Statut."
        : "Aucune adresse e-mail dans cet onglet.",
    );
    return;
  }
  const quota = MailApp.getRemainingDailyQuota();
  if (cibles.length > quota) {
    ui.alert("Gmail n'autorise plus que " + quota + " e-mails aujourd'hui. Réessaie demain.");
    return;
  }

  const objet = ui.prompt(
    "Objet de l'e-mail",
    "Ex. : Rappel : cercle Pro'pulse demain à 18h30",
    ui.ButtonSet.OK_CANCEL,
  );
  if (objet.getSelectedButton() !== ui.Button.OK || !objet.getResponseText().trim()) return;
  const message = ui.prompt(
    "Message",
    "« Bonjour {prénom}, » est ajouté automatiquement au début. Écris la suite (adresse, heure, consignes…).",
    ui.ButtonSet.OK_CANCEL,
  );
  if (message.getSelectedButton() !== ui.Button.OK || !message.getResponseText().trim()) return;

  const ok = ui.alert(
    "Confirmer l'envoi",
    "Envoyer cet e-mail à " + cibles.length + " personne(s) ?",
    ui.ButtonSet.YES_NO,
  );
  if (ok !== ui.Button.YES) return;

  const maintenant = new Date();
  cibles.forEach(function (c) {
    MailApp.sendEmail({
      to: c.email,
      subject: objet.getResponseText().trim(),
      body:
        "Bonjour " + c.prenom + ",\n\n" + message.getResponseText().trim() + "\n\nL'équipe Pro'pulse",
      name: "Pro'pulse",
    });
    sheet.getRange(c.ligne, COL.reminder).setValue(maintenant);
  });
  ui.alert(cibles.length + " e-mail(s) envoyé(s). La date est notée dans la colonne « Dernier rappel envoyé ».");
}
