/**
 * Carte d'une actualité vidéo. Le lecteur (YouTube, Instagram, TikTok) ne se charge qu'au clic :
 * la page reste rapide et aucune plateforme ne dépose de cookie avant que l'on clique.
 */
import { useState } from "react";
import { ExternalLink, Play } from "lucide-react";
import { localizeNews, PROVIDER_LABEL, type NewsItem } from "@/lib/actualites";
import { formatLongDate } from "@/lib/format";
import { defineCopy, useCopy, useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Badge } from "./Brand";

const COPY = defineCopy({
  fr: {
    play: (title: string, provider: string) => `Lire la vidéo « ${title} » (${provider})`,
    playShort: "Lire la vidéo",
    notice: (provider: string) => `La vidéo se charge depuis ${provider}.`,
    watchOn: (provider: string) => `Voir sur ${provider}`,
    newTab: "(nouvel onglet)",
    interview: "Interview",
  },
  en: {
    play: (title: string, provider: string) => `Play the video “${title}” (${provider})`,
    playShort: "Play video",
    notice: (provider: string) => `The video loads from ${provider}.`,
    watchOn: (provider: string) => `Watch on ${provider}`,
    newTab: "(new tab)",
    interview: "Interview",
  },
});

export function VideoCard({ item }: { item: NewsItem }) {
  const lang = useLang();
  const t = useCopy(COPY);
  const [playing, setPlaying] = useState(false);
  const { title, description, speakerRole } = localizeNews(item, lang);
  const v = item.videoInfo;
  const provider = PROVIDER_LABEL[v.provider];

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-brand-white ring-1 ring-border">
      <div
        className={cn(
          "relative w-full overflow-hidden bg-brand-blue",
          v.vertical ? "mx-auto aspect-[9/16] max-h-[36rem]" : "aspect-video",
        )}
      >
        {playing ? (
          <iframe
            src={v.embedUrl}
            title={title}
            className="absolute inset-0 size-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={t.play(title, provider)}
            className="group absolute inset-0 flex size-full flex-col items-center justify-center gap-3 text-brand-white"
          >
            {v.thumbnail && (
              <img
                src={v.thumbnail}
                alt=""
                loading="lazy"
                className="absolute inset-0 size-full object-cover opacity-80 transition-opacity group-hover:opacity-60"
              />
            )}
            <span className="relative inline-flex size-16 items-center justify-center rounded-full bg-brand-yellow text-brand-blue shadow-lg transition-transform group-hover:scale-105">
              <Play className="size-7 translate-x-0.5" aria-hidden="true" />
            </span>
            <span className="relative rounded-full bg-brand-blue/80 px-3 py-1 text-xs font-semibold">
              {t.playShort} · {provider}
            </span>
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          {item.speaker && <Badge tone="mint">{t.interview}</Badge>}
          <time dateTime={item.date} className="text-xs font-semibold text-brand-ink">
            {formatLongDate(`${item.date}T12:00:00+01:00`, lang)}
          </time>
        </div>
        <h2 className="text-xl">{title}</h2>
        {item.speaker && (
          <p className="text-sm text-brand-ink">
            <strong className="text-brand-blue">{item.speaker.name}</strong>
            {speakerRole ? `, ${speakerRole}` : ""}
          </p>
        )}
        {description && <p className="whitespace-pre-line leading-relaxed text-brand-ink">{description}</p>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-brand-ink">
          {!playing && <span>{t.notice(provider)}</span>}
          <a
            href={v.watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-brand-blue underline-offset-4 hover:underline"
          >
            {t.watchOn(provider)}
            <ExternalLink className="size-3.5" aria-hidden="true" />
            <span className="sr-only">{t.newTab}</span>
          </a>
        </div>
      </div>
    </article>
  );
}
