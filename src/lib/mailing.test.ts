import { BUILTIN_TEMPLATES, circleValues, fillTemplate, parseRecipients, personalize, usesCircle } from "./mailing";
import { SITE_URL } from "./brand";

describe("mailings de l'espace équipe", () => {
  it("lit une liste collée à la main", () => {
    const { recipients, invalid } = parseRecipients(
      ["Léa ; lea@univ.fr", "Tom Martin <TOM@ecole.fr>", "sam@assas.fr", "lea@univ.fr", "pas une adresse", ""].join("\n"),
    );
    expect(recipients).toEqual([
      { email: "lea@univ.fr", firstName: "Léa" },
      { email: "tom@ecole.fr", firstName: "Tom" },
      { email: "sam@assas.fr", firstName: "" },
    ]);
    expect(invalid).toEqual(["pas une adresse"]);
  });

  it("personnalise le prénom, ou l'enlève proprement", () => {
    expect(personalize("Bonjour {prenom},", "Léa")).toBe("Bonjour Léa,");
    expect(personalize("Bonjour {prenom},", "")).toBe("Bonjour,");
  });

  it("remplit les infos du cercle et retire les lignes vides", () => {
    const values = circleValues({
      id: "isotta",
      title: "Le droit vu de l'intérieur",
      start_at: "2027-01-12T18:30:00+01:00",
      location: "Châtelet",
    });
    const out = fillTemplate("Cercle : {cercle}\nAvec : {intervenant}\nLien : {lien}\nSite : {site}", values);
    expect(out).toBe(
      `Cercle : Le droit vu de l'intérieur\nLien : ${SITE_URL}/agenda/cercle-isotta\nSite : ${SITE_URL}`,
    );
    expect(values["date"]).toBe("Mardi 12 janvier, 18h30");
  });

  it("les modèles fournis utilisent le prénom et un cercle", () => {
    for (const tpl of BUILTIN_TEMPLATES) {
      expect(tpl.body).toContain("{prenom}");
      expect(usesCircle(tpl.subject + tpl.body)).toBe(tpl.needsCircle);
    }
  });
});
