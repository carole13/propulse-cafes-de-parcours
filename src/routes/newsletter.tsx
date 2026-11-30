import { createFileRoute } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { defineCopy, pick, useCopy } from "@/lib/i18n";
import { canonical } from "@/lib/seo";
import { Emph } from "@/components/site/Brand";
import { NewsletterForm } from "@/components/site/NewsletterForm";

export const Route = createFileRoute("/newsletter")({
  head: ({ match }) => {
    const lang = match.context.lang;
    const title = pick(lang, "Newsletter | Pro'pulse", "Newsletter | Pro'pulse");
    const description = pick(
      lang,
      "Reçois un e-mail à chaque nouveau cercle Pro'pulse : des rencontres entre étudiants et professionnels à Paris.",
      "Get an email for each new Pro'pulse circle: meetups between students and professionals in Paris.",
    );
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        canonical("/newsletter").meta,
      ],
      links: [canonical("/newsletter").link],
    };
  },
  component: Newsletter,
});

const COPY = defineCopy({
  fr: {
    eyebrow: "Newsletter",
    title: { plain: "Ne rate plus aucun", emph: "cercle" },
    intro: "Un petit e-mail à chaque nouveau cercle Pro'pulse, et c'est tout.",
    points: [
      "Un e-mail par nouveau cercle, pas plus.",
      "Pas de pub, ton adresse n'est jamais partagée.",
      "Désinscription en un clic depuis chaque e-mail.",
    ],
  },
  en: {
    eyebrow: "Newsletter",
    title: { plain: "Never miss a", emph: "circle" },
    intro: "A short email for each new Pro'pulse circle, nothing more.",
    points: [
      "One email per new circle, no more.",
      "No ads, your address is never shared.",
      "Unsubscribe in one click from any email.",
    ],
  },
});

function Newsletter() {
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
      <section className="bg-brand-mist">
        <div className="container-page grid max-w-4xl gap-8 py-10 md:grid-cols-[1fr_16rem] md:py-16">
          <NewsletterForm />
          <ul className="space-y-4 text-brand-ink">
            {t.points.map((p) => (
              <li key={p} className="flex gap-3">
                <Mail className="mt-0.5 size-5 shrink-0 text-brand-blue" aria-hidden="true" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
