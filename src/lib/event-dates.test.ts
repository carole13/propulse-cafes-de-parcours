import { formatEventWhen } from "./format";
import { upcomingExternalEvents } from "./external-events";

describe("événements sur plusieurs jours", () => {
  it("affiche « du … au … » pour un salon de trois jours", () => {
    expect(formatEventWhen("2026-12-04T09:30:00+01:00", "2026-12-06T17:00:00+01:00", "fr")).toBe(
      "Du vendredi 4 décembre au dimanche 6 décembre · dès 09h30",
    );
    expect(formatEventWhen("2026-12-10T11:00:00+01:00", null, "fr")).toBe("Jeudi 10 décembre · 11h00");
  });

  it("garde un salon affiché jusqu'à son dernier jour", () => {
    const ids = upcomingExternalEvents(new Date("2026-12-05T12:00:00+01:00")).map((e) => e.id);
    expect(ids).toContain("veille-salon-orientation-formations-metiers-education-paris-2026");
    const after = upcomingExternalEvents(new Date("2026-12-07T12:00:00+01:00")).map((e) => e.id);
    expect(after).not.toContain("veille-salon-orientation-formations-metiers-education-paris-2026");
  });
});
