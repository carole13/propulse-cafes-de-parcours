import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Calendar, Clock, Lock, MapPin, Users } from "lucide-react";
import { circleQuery, seatsLeftQuery } from "@/lib/queries";
import { capitalize, formatDay, formatTime } from "@/lib/format";
import { INSTAGRAM_URL } from "@/lib/brand";
import { defineCopy, pick, useCopy, useLang } from "@/lib/i18n";
import { localizeEvent } from "@/lib/localize";
import { Badge } from "@/components/site/Brand";
import { RegistrationForm } from "@/components/site/RegistrationForm";
import { RequestSeat } from "@/components/site/RequestSeat";
import { isOnRequest } from "@/lib/circles-file";
import { canonical, circleJsonLd, jsonLd } from "@/lib/seo";

export const Route = createFileRoute("/agenda/$id")({
  loader: async ({ context, params }) => {
    if (!/^([0-9a-f-]{36}|cercle-[a-z0-9-]+)$/i.test(params.id)) throw notFound();
    const data = await context.queryClient.ensureQueryData(circleQuery(params.id));
    if (!data) throw notFound();
    const e = localizeEvent(data.event, context.lang);
    return {
      title: e.title,
      description: e.description,
      image: e.image_url,
      start_at: e.start_at,
      hidden: e.hidden === true,
      location: e.location,
      speaker_name: e.speaker_name,
      speaker_role: e.speaker_role,
      speaker_photo: e.speaker_photo_url ?? null,
    };
  },
  head: ({ loaderData, match, params }) => {
    const lang = match.context.lang;
    if (!loaderData) {
      return {
        meta: [
          { title: pick(lang, "Cercle introuvable | Pro'pulse", "Circle not found | Pro'pulse") },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const desc = (
      loaderData.description ??
      pick(lang, "Un cercle de rencontre informelle Pro'pulse.", "An informal Pro'pulse circle.")
    ).slice(0, 160);
    const meta = [
      { title: `${loaderData.title} | Pro'pulse` },
      { name: "description", content: desc },
      { property: "og:title", content: `${loaderData.title} | Pro'pulse` },
      { property: "og:description", content: desc },
      { property: "og:type", content: "event" },
      { name: "twitter:card", content: "summary_large_image" },
      canonical(`/agenda/${params.id}`).meta,
    ];
    if (loaderData.image?.startsWith("https://")) {
      meta.push(
        { property: "og:image", content: loaderData.image },
        { name: "twitter:image", content: loaderData.image },
      );
    }
    // Cercle de test : jamais indexé par Google, sans données structurées.
    if (loaderData.hidden) {
      return { meta: [...meta, { name: "robots", content: "noindex, nofollow" }] };
    }
    return {
      meta,
      links: [canonical(`/agenda/${params.id}`).link],
      // Données structurées « Event » : permettent à Google d'afficher le cercle comme un événement.
      scripts: [
        jsonLd(
          circleJsonLd({
            path: `/agenda/${params.id}`,
            title: loaderData.title,
            description: loaderData.description,
            start_at: loaderData.start_at,
            location: loaderData.location,
            speaker_name: loaderData.speaker_name,
            speaker_role: loaderData.speaker_role,
            image: loaderData.image ?? loaderData.speaker_photo,
          }),
        ),
      ],
    };
  },
  notFoundComponent: NotFound,
  component: CirclePage,
});

const COPY = defineCopy({
  fr: {
    notFound: "Ce cercle est introuvable.",
    seeAgenda: "Voir l'agenda",
    back: "Agenda",
    badge: "Cercle Pro'pulse",
    sector: "Secteur",
    about: "Le cercle",
    speaker: "L'intervenant·e",
    portrait: "Portrait de",
    practical: "Infos pratiques",
    onRequest: "Places limitées, sur demande",
    full: "Complet",
    seats: (n: number) => `${n} place${n > 1 ? "s" : ""} restante${n > 1 ? "s" : ""}`,
    capacity: (n: number) => `${n} place${n > 1 ? "s" : ""} au total`,
    request: "Demander une place",
    register: "Je m'inscris",
    past: "Ce cercle a déjà eu lieu. Rendez-vous au prochain !",
    fullBefore: "Ce cercle est complet. Le prochain sera annoncé sur notre",
    sheetIntro: {
      before: "Ce cercle se fait en",
      strong: "petit comité",
      after:
        ": remplis ce formulaire pour demander ta place. L'équipe lit toutes les demandes et te répond par e-mail.",
    },
    newTab: "(nouvel onglet)",
  },
  en: {
    notFound: "This circle could not be found.",
    seeAgenda: "See all events",
    back: "Events",
    badge: "Pro'pulse circle",
    sector: "Field",
    about: "About this circle",
    speaker: "Guest speaker",
    portrait: "Portrait of",
    practical: "Practical details",
    onRequest: "Limited seats, on request",
    full: "Full",
    seats: (n: number) => `${n} seat${n > 1 ? "s" : ""} left`,
    capacity: (n: number) => `${n} seat${n > 1 ? "s" : ""} in total`,
    request: "Request a seat",
    register: "Register",
    past: "This circle has already taken place. See you at the next one!",
    fullBefore: "This circle is full. The next one will be announced on our",
    sheetIntro: {
      before: "This circle is a",
      strong: "small group",
      after: ": fill in this form to request a seat. The team reads every request and replies by email.",
    },
    newTab: "(new tab)",
  },
});

function NotFound() {
  const t = useCopy(COPY);
  return (
    <div className="container-page py-20 text-center">
      <h1 className="text-3xl">{t.notFound}</h1>
      <Link to="/agenda" className="mt-6 inline-block font-bold underline">
        {t.seeAgenda}
      </Link>
    </div>
  );
}

function CirclePage() {
  const lang = useLang();
  const t = useCopy(COPY);
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(circleQuery(id));
  const [forcedFull, setForcedFull] = useState(false);
  // Cercle du fichier avec un nombre de places : compteur lu dans le Google Sheet, après l'affichage.
  const countSeats = Boolean(data?.event.capacity) && data?.event.registration === "sheet" && !data?.isPast;
  const { data: seatsLeft } = useQuery({ ...seatsLeftQuery(id), enabled: countSeats });
  if (!data) return null;
  const { isPast } = data;
  const remaining = data.remaining ?? (countSeats ? (seatsLeft ?? null) : null);
  const event = localizeEvent(data.event, lang);
  const isFull = forcedFull || remaining === 0;

  return (
    <>
      <section className="bg-brand-blue text-brand-white">
        <div className="container-page py-10 md:py-16">
          <Link
            to="/agenda"
            className="inline-flex items-center gap-2 text-sm font-semibold hover:text-brand-yellow"
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> {t.back}
          </Link>
          <div className="mt-6">
            <Badge>{t.badge}</Badge>
          </div>
          <h1 className="mt-4 max-w-3xl text-4xl md:text-6xl">{event.title}</h1>
          {event.sector && (
            <p className="mt-3 text-lg text-brand-yellow">
              {t.sector} : {event.sector}
            </p>
          )}
        </div>
      </section>

      <div className="container-page grid gap-10 py-10 md:py-16 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-10">
          {event.image_url && (
            <img
              src={event.image_url}
              alt=""
              className="aspect-[16/9] w-full rounded-2xl object-cover"
            />
          )}
          {event.description && (
            <div>
              <p className="eyebrow text-brand-ink">{t.about}</p>
              <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-brand-ink">
                {event.description}
              </p>
            </div>
          )}
          {event.speaker_name && (
            <div className="flex flex-col gap-6 rounded-2xl bg-brand-mist p-6 sm:flex-row sm:items-center md:p-8">
              {event.speaker_photo_url && (
                <img
                  src={event.speaker_photo_url}
                  alt={`${t.portrait} ${event.speaker_name}`}
                  width={160}
                  height={160}
                  className="size-28 shrink-0 rounded-full object-cover md:size-36"
                />
              )}
              <div className="text-brand-ink">
                <p className="eyebrow">{t.speaker}</p>
                <h2 className="mt-3 text-2xl text-brand-blue">{event.speaker_name}</h2>
                {event.speaker_role && <p className="font-semibold">{event.speaker_role}</p>}
                {event.speaker_bio && <p className="mt-3 leading-relaxed">{event.speaker_bio}</p>}
              </div>
            </div>
          )}
        </div>

        <aside
          aria-label={t.practical}
          className="h-fit rounded-2xl bg-brand-yellow p-6 lg:sticky lg:top-28"
        >
          <p className="eyebrow">{t.practical}</p>
          <ul className="mt-4 space-y-3 font-semibold">
            <li className="flex gap-3">
              <Calendar className="size-5 shrink-0" aria-hidden="true" />
              {capitalize(formatDay(event.start_at, lang))}
            </li>
            <li className="flex gap-3">
              <Clock className="size-5 shrink-0" aria-hidden="true" />
              {formatTime(event.start_at, lang)}
            </li>
            {event.location && (
              <li className="flex gap-3">
                <MapPin className="size-5 shrink-0" aria-hidden="true" />
                {event.location}
              </li>
            )}
            {isOnRequest(event) && (
              <li className="flex gap-3">
                <Lock className="size-5 shrink-0" aria-hidden="true" />
                {t.onRequest}
              </li>
            )}
            {remaining !== null ? (
              <li className="flex gap-3" aria-live="polite">
                <Users className="size-5 shrink-0" aria-hidden="true" />
                {isFull ? t.full : t.seats(remaining)}
              </li>
            ) : (
              event.capacity && (
                <li className="flex gap-3">
                  <Users className="size-5 shrink-0" aria-hidden="true" />
                  {t.capacity(event.capacity)}
                </li>
              )
            )}
          </ul>
        </aside>
      </div>

      <section aria-labelledby="inscription" className="bg-brand-mist">
        <div className="container-page max-w-3xl py-12 md:py-20">
          <h2 id="inscription" className="text-3xl md:text-4xl">
            {isOnRequest(event) ? t.request : t.register}
          </h2>
          <div className="mt-8">
            {isPast ? (
              <p className="rounded-2xl bg-brand-white p-6 text-lg font-semibold">{t.past}</p>
            ) : isFull ? (
              <p className="rounded-2xl bg-brand-white p-6 text-lg font-semibold">
                {t.fullBefore}{" "}
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4"
                >
                  Instagram<span className="sr-only"> {t.newTab}</span>
                </a>
                .
              </p>
            ) : event.registration === "message" ? (
              <RequestSeat />
            ) : event.registration === "sheet" ? (
              <>
                <p className="mb-8 text-lg text-brand-ink">
                  {t.sheetIntro.before} <strong>{t.sheetIntro.strong}</strong> {t.sheetIntro.after}
                </p>
                <RegistrationForm eventId={event.id} onRequest onFull={() => setForcedFull(true)} />
              </>
            ) : (
              <RegistrationForm eventId={event.id} onFull={() => setForcedFull(true)} />
            )}
          </div>
        </div>
      </section>
    </>
  );
}
