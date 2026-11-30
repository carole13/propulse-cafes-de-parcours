import { createFileRoute, Link } from "@tanstack/react-router";
import { Calendar, Instagram } from "lucide-react";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/brand";
import { defineCopy, pick, useCopy, useLang } from "@/lib/i18n";
import { pastFileCircles } from "@/lib/circles-file";
import type { EventRow } from "@/lib/content.functions";
import { capitalize, formatLongDate } from "@/lib/format";
import { localizeEvent } from "@/lib/localize";
import { localizeNews, NEWS } from "@/lib/actualites";
import { canonical, jsonLd } from "@/lib/seo";
import { Emph } from "@/components/site/Brand";
import { VideoCard } from "@/components/site/VideoCard";
import { buttonVariants } from "@/components/ui/button";

export const Route = createFileRoute("/actualites")({
  head: ({ match }) => {
    const lang = match.context.lang;
    const title = pick(lang, "Actualités | Pro'pulse", "News | Pro'pulse");
    const description = pick(
      lang,
      "Nos derniers cercles et les interviews vidéo de professionnels rencontrés par Pro'pulse : parcours, métiers, conseils pour passer des études au monde pro.",
      "Our latest circles and video interviews with professionals met by Pro'pulse: career paths, jobs and tips for moving from university to work.",
    );
    // Données structurées « VideoObject » pour les vidéos YouTube (les seules avec une vignette publique).
    const videos = NEWS.filter((n) => n.videoInfo.thumbnail).map((n) => {
      const l = localizeNews(n, lang);
      return {
        "@type": "VideoObject",
        name: l.title,
        description: l.description ?? l.title,
        thumbnailUrl: n.videoInfo.thumbnail,
        uploadDate: n.date,
        embedUrl: n.videoInfo.embedUrl.split("?")[0],
        contentUrl: n.videoInfo.watchUrl,
      };
    });
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        canonical("/actualites").meta,
      ],
      links: [canonical("/actualites").link],
      scripts: videos.length
        ? [jsonLd({ "@context": "https://schema.org", "@graph": videos })]
        : [],
    };
  },
  component: Actualites,
});

const COPY = defineCopy({
  fr: {
    eyebrow: "Actualités",
    title: { plain: "La vie des", emph: "cercles" },
    intro: "Nos derniers cercles, et des interviews vidéo de pros passés par nos tables.",
    pastTitle: "Nos derniers cercles",
    pastIntro: "Les pros qui se sont déjà assis à notre table.",
    with: "Avec",
    see: "Voir le cercle",
    videosTitle: "Interviews vidéo",
    emptyTitle: "Les premières interviews arrivent bientôt.",
    emptyText: "En attendant, les coulisses des cercles sont sur notre Instagram.",
    follow: "Suivre",
    newTab: "sur Instagram (nouvel onglet)",
  },
  en: {
    eyebrow: "News",
    title: { plain: "Life of our", emph: "circles" },
    intro: "Our latest circles, and video interviews with professionals who joined our tables.",
    pastTitle: "Our latest circles",
    pastIntro: "The professionals who have already sat at our table.",
    with: "With",
    see: "See the circle",
    videosTitle: "Video interviews",
    emptyTitle: "The first interviews are coming soon.",
    emptyText: "In the meantime, behind the scenes of our circles are on Instagram.",
    follow: "Follow",
    newTab: "on Instagram (new tab)",
  },
});

type Copy = (typeof COPY)["fr"];

function Actualites() {
  const t = useCopy(COPY);
  const past = pastFileCircles();
  return (
    <>
      <section className="bg-brand-blue text-brand-white">
        <div className="container-page py-12 md:py-20">
          <p className="eyebrow text-brand-yellow">{t.eyebrow}</p>
          <h1 className="mt-4 max-w-3xl text-5xl md:text-7xl">
            {t.title.plain} <Emph className="text-brand-yellow">{t.title.emph}</Emph>
          </h1>
          <p className="mt-4 max-w-lg text-lg text-brand-white/90">{t.intro}</p>
        </div>
      </section>

      {past.length > 0 && (
        <section className="container-page pt-10 md:pt-16" aria-labelledby="derniers-cercles">
          <h2 id="derniers-cercles" className="text-3xl md:text-4xl">
            {t.pastTitle}
          </h2>
          <p className="mt-2 text-brand-ink">{t.pastIntro}</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((c) => (
              <PastCircleCard key={c.id} circle={c} t={t} />
            ))}
          </div>
        </section>
      )}

      <section className="container-page py-10 md:py-16" aria-labelledby="interviews">
        <h2 id="interviews" className="text-3xl md:text-4xl">
          {t.videosTitle}
        </h2>
        {NEWS.length === 0 ? (
          <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl bg-brand-mist px-6 py-12 text-center">
            <p className="text-xl font-bold">{t.emptyTitle}</p>
            <p className="text-brand-ink">{t.emptyText}</p>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ size: "lg" })}
            >
              <Instagram className="size-5" aria-hidden="true" />
              {t.follow} {INSTAGRAM_HANDLE}
              <span className="sr-only"> {t.newTab}</span>
            </a>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {NEWS.map((item) => (
              <div key={item.id} className="reveal">
                <VideoCard item={item} />
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

/** Carte d'un cercle passé : photo de l'intervenant·e, date, thème, lien vers la page du cercle. */
function PastCircleCard({ circle: raw, t }: { circle: EventRow; t: Copy }) {
  const lang = useLang();
  const c = localizeEvent(raw, lang);
  return (
    <article className="flex h-full flex-col gap-4 rounded-2xl bg-brand-white p-6 ring-1 ring-border">
      <p className="flex items-center gap-2 text-sm font-semibold text-brand-ink">
        <Calendar className="size-4" aria-hidden="true" /> {capitalize(formatLongDate(c.start_at, lang))}
        {c.sector && <span>· {c.sector}</span>}
      </p>
      <h3 className="text-xl md:text-2xl">{c.title}</h3>
      {c.speaker_name && (
        <p className="flex items-center gap-3 text-sm text-brand-ink">
          {c.speaker_photo_url && (
            <img
              src={c.speaker_photo_url}
              alt=""
              width={56}
              height={56}
              loading="lazy"
              className="size-14 shrink-0 rounded-full object-cover"
            />
          )}
          <span>
            {t.with} <strong className="text-brand-blue">{c.speaker_name}</strong>
            {c.speaker_role ? `, ${c.speaker_role}` : ""}
          </span>
        </p>
      )}
      <div className="mt-auto pt-2">
        <Link to="/agenda/$id" params={{ id: c.id }} className={buttonVariants({ variant: "outline" })}>
          {t.see}
        </Link>
      </div>
    </article>
  );
}
