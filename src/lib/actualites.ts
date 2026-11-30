/**
 * Actualités : interviews vidéo et nouvelles de Pro'pulse, gérées depuis GitHub
 * (fichier `src/data/actualites.json`, voir `src/data/README.md`).
 *
 * Une vidéo peut venir de YouTube (vidéo ou Short), d'Instagram (reel ou publication) ou de TikTok :
 * il suffit de coller son adresse. Le lecteur ne se charge qu'au clic (« Lire la vidéo »),
 * ce qui garde la page rapide et évite les cookies de ces plateformes tant qu'on ne clique pas.
 */
import { z } from "zod";
import raw from "@/data/actualites.json";
import type { Lang } from "./i18n";

export type VideoProvider = "youtube" | "instagram" | "tiktok";
export type Video = {
  provider: VideoProvider;
  /** Adresse du lecteur intégré (chargé au clic). */
  embedUrl: string;
  /** Adresse publique de la vidéo (lien « Voir sur … »). */
  watchUrl: string;
  /** Vignette, quand la plateforme en fournit une sans compte (YouTube). */
  thumbnail: string | null;
  /** Format vertical (Shorts, reels, TikTok). */
  vertical: boolean;
};

export const PROVIDER_LABEL: Record<VideoProvider, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  tiktok: "TikTok",
};

/** Reconnaît une adresse YouTube, Instagram ou TikTok ; renvoie null sinon. */
export function parseVideoUrl(input: string): Video | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (host === "youtube.com" || host === "youtu.be") {
    let id: string | null = null;
    let vertical = false;
    if (host === "youtu.be") id = parts[0] ?? null;
    else if (parts[0] === "watch") id = url.searchParams.get("v");
    else if (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") {
      id = parts[1] ?? null;
      vertical = parts[0] === "shorts";
    }
    if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
    return {
      provider: "youtube",
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
      watchUrl: vertical ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      vertical,
    };
  }

  if (host === "instagram.com") {
    const [kind, code] = parts;
    if (!kind || !code || !["p", "reel", "reels", "tv"].includes(kind) || !/^[A-Za-z0-9_-]+$/.test(code)) {
      return null;
    }
    const path = kind === "p" ? "p" : "reel";
    return {
      provider: "instagram",
      embedUrl: `https://www.instagram.com/${path}/${code}/embed`,
      watchUrl: `https://www.instagram.com/${path}/${code}/`,
      thumbnail: null,
      vertical: true,
    };
  }

  if (host === "tiktok.com") {
    const i = parts.indexOf("video");
    const id = i >= 0 ? parts[i + 1] : undefined;
    if (!id || !/^\d+$/.test(id)) return null;
    return {
      provider: "tiktok",
      embedUrl: `https://www.tiktok.com/embed/v2/${id}`,
      watchUrl: `https://www.tiktok.com${url.pathname}`,
      thumbnail: null,
      vertical: true,
    };
  }
  return null;
}

export const newsSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "id en minuscules, chiffres et tirets"),
  /** Date de publication, AAAA-MM-JJ. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date au format AAAA-MM-JJ"),
  title: z.string().min(1),
  description: z.string().optional(),
  video: z.string().refine((v) => parseVideoUrl(v) !== null, "adresse YouTube, Instagram ou TikTok non reconnue"),
  /** Personne interviewée (facultatif). */
  speaker: z.object({ name: z.string().min(1), role: z.string().optional() }).optional(),
  /** Version anglaise facultative (sinon le texte français s'affiche). */
  en: z
    .object({ title: z.string().optional(), description: z.string().optional(), speaker_role: z.string().optional() })
    .optional(),
});

export type NewsItem = z.infer<typeof newsSchema> & { videoInfo: Video };

/** Valide la liste (une entrée mal formée est ignorée), de la plus récente à la plus ancienne. */
export function parseNews(input: unknown): NewsItem[] {
  if (!Array.isArray(input)) return [];
  const items: NewsItem[] = [];
  for (const entry of input) {
    const parsed = newsSchema.safeParse(entry);
    if (!parsed.success) {
      console.error("Actualité ignorée", entry, parsed.error.issues);
      continue;
    }
    const videoInfo = parseVideoUrl(parsed.data.video);
    if (videoInfo) items.push({ ...parsed.data, videoInfo });
  }
  return items.sort((a, b) => b.date.localeCompare(a.date));
}

export const NEWS: NewsItem[] = parseNews(raw);

/** Textes dans la langue du site (le français sert de secours). */
export function localizeNews(item: NewsItem, lang: Lang) {
  const en = lang === "en" ? item.en : undefined;
  return {
    title: en?.title ?? item.title,
    description: en?.description ?? item.description,
    speakerRole: en?.speaker_role ?? item.speaker?.role,
  };
}
