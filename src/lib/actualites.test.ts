import raw from "@/data/actualites.json";
import { parseNews, parseVideoUrl } from "./actualites";

describe("vidéos des actualités", () => {
  it("reconnaît YouTube (vidéo, lien court, Short)", () => {
    expect(parseVideoUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10")).toMatchObject({
      provider: "youtube",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0",
      vertical: false,
    });
    expect(parseVideoUrl("https://youtu.be/dQw4w9WgXcQ")?.provider).toBe("youtube");
    expect(parseVideoUrl("https://youtube.com/shorts/dQw4w9WgXcQ")?.vertical).toBe(true);
  });

  it("reconnaît Instagram et TikTok", () => {
    expect(parseVideoUrl("https://www.instagram.com/reel/C1a2B3c4D5e/?igsh=abc")?.embedUrl).toBe(
      "https://www.instagram.com/reel/C1a2B3c4D5e/embed",
    );
    expect(parseVideoUrl("https://www.tiktok.com/@propulse/video/7312345678901234567")?.embedUrl).toBe(
      "https://www.tiktok.com/embed/v2/7312345678901234567",
    );
  });

  it("refuse les autres adresses", () => {
    for (const u of ["http://youtu.be/dQw4w9WgXcQ", "https://vimeo.com/1", "javascript:alert(1)", "pas une url"]) {
      expect(parseVideoUrl(u)).toBeNull();
    }
  });

  it("le fichier des actualités est valide en entier", () => {
    expect(parseNews(raw)).toHaveLength((raw as unknown[]).length);
  });

  it("trie de la plus récente à la plus ancienne et ignore une entrée invalide", () => {
    const video = "https://youtu.be/dQw4w9WgXcQ";
    const list = parseNews([
      { id: "a", date: "2026-11-01", title: "A", video },
      { id: "b", date: "2026-12-01", title: "B", video },
      { id: "c", date: "2026-12-02", title: "C", video: "https://vimeo.com/1" },
    ]);
    expect(list.map((n) => n.id)).toEqual(["b", "a"]);
  });
});
