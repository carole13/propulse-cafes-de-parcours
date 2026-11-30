import { createFileRoute } from "@tanstack/react-router";
import { Instagram } from "lucide-react";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/brand";
import { defineCopy, pick, useCopy } from "@/lib/i18n";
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
      "Les interviews vidéo de professionnels et les nouvelles des cercles Pro'pulse : parcours, métiers, conseils pour passer des études au monde pro.",
      "Video interviews with professionals and news from Pro'pulse circles: career paths, jobs and tips for moving from university to work.",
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
    title: { plain: "Ils nous racontent leur", emph: "métier" },
    intro:
      "Des interviews vidéo de pros passés par nos cercles, et les nouvelles de Pro'pulse.",
    emptyTitle: "Les premières interviews arrivent bientôt.",
    emptyText: "En attendant, les coulisses des cercles sont sur notre Instagram.",
    follow: "Suivre",
    newTab: "sur Instagram (nouvel onglet)",
  },
  en: {
    eyebrow: "News",
    title: { plain: "Professionals talk about their", emph: "jobs" },
    intro: "Video interviews with professionals from our circles, and news from Pro'pulse.",
    emptyTitle: "The first interviews are coming soon.",
    emptyText: "In the meantime, behind the scenes of our circles are on Instagram.",
    follow: "Follow",
    newTab: "on Instagram (new tab)",
  },
});

function Actualites() {
  const t = useCopy(COPY);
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

      <section className="container-page py-10 md:py-16">
        {NEWS.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl bg-brand-mist px-6 py-16 text-center">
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
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
