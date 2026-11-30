/**
 * Section Instagram de l'accueil : les 4 dernières publications, présentation sobre (charte « pro »).
 * Masquée tant que le flux n'est pas configuré ou ne renvoie rien (aucun trou sur la page).
 */
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Copy, Instagram, Play } from "lucide-react";
import { instagramQuery } from "@/lib/queries";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/brand";
import { defineCopy, useCopy } from "@/lib/i18n";

const COPY = defineCopy({
  fr: {
    eyebrow: "Instagram",
    title: "Les coulisses des cercles",
    see: "Voir le compte",
    kinds: { video: "Vidéo", carousel: "Carrousel", image: "Photo" },
    newTab: "(nouvel onglet)",
  },
  en: {
    eyebrow: "Instagram",
    title: "Behind the scenes",
    see: "See the account",
    kinds: { video: "Video", carousel: "Carousel", image: "Photo" },
    newTab: "(new tab)",
  },
});

/** Nombre de publications affichées : 4 suffisent, la grille reste calme et lisible. */
const MAX_POSTS = 4;

export function InstagramFeed() {
  const { data: posts = [] } = useQuery(instagramQuery);
  const t = useCopy(COPY);
  if (posts.length === 0) return null;

  return (
    <section aria-labelledby="instagram-title" className="container-page pt-16 md:pt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-brand-ink">{t.eyebrow}</p>
          <h2 id="instagram-title" className="mt-3 text-3xl md:text-4xl">
            {t.title}
          </h2>
        </div>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-bold text-brand-blue underline-offset-4 hover:underline"
        >
          <Instagram className="size-4" aria-hidden="true" />
          {INSTAGRAM_HANDLE}
          <ArrowUpRight className="size-4" aria-hidden="true" />
          <span className="sr-only">
            {t.see} {t.newTab}
          </span>
        </a>
      </div>

      <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {posts.slice(0, MAX_POSTS).map((p) => (
          <li key={p.id} className="reveal">
            <a
              href={p.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block aspect-square overflow-hidden rounded-lg bg-brand-mist ring-1 ring-border"
            >
              <img
                src={p.imageUrl}
                alt={p.alt}
                width={p.width ?? undefined}
                height={p.height ?? undefined}
                loading="lazy"
                decoding="async"
                className="size-full object-cover transition-opacity duration-300 group-hover:opacity-85"
              />
              {p.kind !== "image" && (
                <span
                  aria-hidden="true"
                  className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-brand-night/60 text-brand-white"
                >
                  {p.kind === "video" ? <Play className="ml-0.5 size-3.5 fill-current" /> : <Copy className="size-3.5" />}
                </span>
              )}
              <span className="sr-only">
                {t.kinds[p.kind]} : {p.alt} {t.newTab}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
