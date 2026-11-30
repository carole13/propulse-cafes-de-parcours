import sitemap from "../../public/sitemap.xml?raw";
import robots from "../../public/robots.txt?raw";
import raw from "@/data/cercles.json";
import { SITE_URL } from "./brand";

describe("plan du site (public/sitemap.xml)", () => {
  it("chaque cercle de cercles.json a son adresse dans le sitemap", () => {
    for (const c of (raw as { id: string; masque?: boolean }[]).filter((c) => !c.masque)) {
      expect(sitemap).toContain(`<loc>${SITE_URL}/agenda/cercle-${c.id}</loc>`);
    }
  });

  it("toutes les adresses utilisent le domaine du site", () => {
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs.length).toBeGreaterThan(0);
    for (const loc of locs) expect(loc?.startsWith(`${SITE_URL}/`)).toBe(true);
  });

  it("un cercle masqué (test) n'est pas dans le sitemap", () => {
    for (const c of (raw as { id: string; masque?: boolean }[]).filter((c) => c.masque)) {
      expect(sitemap).not.toContain(`cercle-${c.id}<`);
    }
  });

  it("robots.txt indique le sitemap", () => {
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });
});
