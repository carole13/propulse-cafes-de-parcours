import { mergeEdit, parisIso, sitemapAdd, sitemapRemove, slugify, uniqueId } from "./admin-utils";

describe("espace équipe : utilitaires", () => {
  it("fabrique un identifiant propre", () => {
    expect(slugify("Le conseil, vu de l'intérieur !")).toBe("le-conseil-vu-de-l-interieur");
    expect(slugify("x".repeat(80))).toHaveLength(50);
    expect(uniqueId("a", ["a", "a-2"])).toBe("a-3");
    expect(uniqueId("b", ["a"])).toBe("b");
  });

  it("met le bon décalage horaire de Paris (hiver / été)", () => {
    expect(parisIso("2027-01-12", "18:30")).toBe("2027-01-12T18:30:00+01:00");
    expect(parisIso("2027-06-15", "18:30")).toBe("2027-06-15T18:30:00+02:00");
  });

  it("ajoute et retire une page du sitemap sans doublon", () => {
    const xml = '<urlset>\n  <url><loc>https://propulse-students.lovable.app/</loc></url>\n</urlset>';
    const added = sitemapAdd(xml, "/agenda/cercle-x");
    expect(added).toContain("<loc>https://propulse-students.lovable.app/agenda/cercle-x</loc>");
    expect(sitemapAdd(added, "/agenda/cercle-x")).toBe(added);
    expect(sitemapRemove(added, "/agenda/cercle-x")).toBe(xml);
  });

  it("une modification garde l'adresse, le masquage et la photo", () => {
    const old = { id: "test", title: "A", masque: true, speaker: { name: "X", photo: "/intervenants/x.jpg" } };
    const next = { id: "autre-id", title: "B", capacity: 5, speaker: { name: "X" } };
    expect(mergeEdit(old, next, "test")).toEqual({
      id: "test",
      title: "B",
      masque: true,
      capacity: 5,
      speaker: { name: "X", photo: "/intervenants/x.jpg" },
    });
  });
});
