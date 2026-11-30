import {
  findFileCircle,
  isFileCircleId,
  isOnRequest,
  sheetTabName,
  parseFileCircles,
  upcomingFileCircles,
} from "./circles-file";
import raw from "@/data/cercles.json";

const valid = {
  id: "test-cercle",
  title: "Cercle test",
  start_at: "2026-11-24T18:30:00+01:00",
  location: "Paris",
  speaker: { name: "Camille Test", role: "Cheffe de projet", photo: "/intervenants/test.jpg" },
};

describe("cercles du fichier", () => {
  it("le fichier des cercles est valide en entier", () => {
    expect(Array.isArray(raw)).toBe(true);
    expect(parseFileCircles(raw)).toHaveLength((raw as unknown[]).length);
  });

  it("transforme un cercle en événement Pro'pulse sur demande", () => {
    const [c] = parseFileCircles([valid]);
    expect(c).toMatchObject({
      id: "cercle-test-cercle",
      type: "propulse",
      speaker_name: "Camille Test",
      speaker_photo_url: "/intervenants/test.jpg",
      registration: "sheet",
    });
  });

  it("un cercle masqué n'apparaît pas dans les cercles à venir mais sa page existe", () => {
    const [c] = parseFileCircles([{ ...valid, id: "test-masque", start_at: "2099-01-01T18:30:00+01:00", masque: true }]);
    expect(c?.hidden).toBe(true);
    expect(upcomingFileCircles().some((e) => e.hidden)).toBe(false);
  });

  it("garde l'inscription par message Instagram quand le fichier la demande", () => {
    const [c] = parseFileCircles([{ ...valid, inscription: "message" }]);
    expect(c?.registration).toBe("message");
    expect(c && isOnRequest(c)).toBe(true);
  });

  it("nomme l'onglet du Google Sheet avec la date et le titre, sans caractère interdit", () => {
    expect(sheetTabName({ start_at: "2026-12-15T18:30:00+01:00", title: "Com : RP/influence ?" })).toBe(
      "2026-12-15 Com RP influence",
    );
    expect(sheetTabName({ start_at: "2026-12-15T23:30:00Z", title: "x".repeat(200) })).toHaveLength(100);
  });

  it("ignore une entrée mal formée", () => {
    expect(parseFileCircles([{ ...valid, id: "Avec Espaces" }, valid])).toHaveLength(1);
  });

  it("reconnaît les identifiants de page et retrouve le cercle", () => {
    expect(isFileCircleId("cercle-conseil-isotta-marcelli-2026-11")).toBe(true);
    expect(isFileCircleId("2b7c3f0e-0000-4000-8000-000000000000")).toBe(false);
    expect(findFileCircle("cercle-conseil-isotta-marcelli-2026-11")?.speaker_name).toBe(
      "Isotta Marcelli",
    );
  });

  it("ne garde que les cercles à venir", () => {
    expect(upcomingFileCircles(new Date("2030-01-01")).length).toBe(0);
  });
});
