/**
 * Espace équipe (/equipe) : accès privé par mot de passe (secret Lovable ADMIN_PASSWORD).
 * Ajouter ou retirer un cercle, une vidéo ou un événement de la veille, envoyer des mailings
 * personnalisés et retrouver les liens utiles.
 * Page exclue de Google (noindex + robots.txt). Mode d'emploi : outils/espace-equipe.md.
 */
import { useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BarChart3, ExternalLink, Eye, EyeOff, LogOut, Megaphone, Pencil, Rocket, Sheet, Trash2 } from "lucide-react";
import {
  adminAnnounce,
  adminAddCircle,
  adminAddEvent,
  adminAddVideo,
  adminLogin,
  adminLogout,
  adminRemove,
  getAdminState,
  type AdminResult,
} from "@/lib/admin.functions";
import { defineCopy, pick, useCopy, useLang } from "@/lib/i18n";
import { formatShortDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { TextAreaField, TextField } from "@/components/site/FormField";
import { Turnstile } from "@/components/site/Turnstile";
import { TeamMailings } from "@/components/site/TeamMailings";

export const Route = createFileRoute("/equipe")({
  head: ({ match }) => ({
    meta: [
      { title: pick(match.context.lang, "Espace équipe | Pro'pulse", "Team area | Pro'pulse") },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  loader: () => getAdminState(),
  component: TeamPage,
});

const COPY = defineCopy({
  fr: {
    title: "Espace équipe",
    loginIntro: "Accès réservé à l'équipe Pro'pulse.",
    password: "Mot de passe",
    login: "Se connecter",
    loggingIn: "Connexion…",
    show: "Afficher le mot de passe",
    hide: "Masquer le mot de passe",
    waitCaptcha: "Vérification anti-robot en cours… Réessaie dans une seconde.",
    loginErrors: {
      wrong: "Mot de passe incorrect. Vérifie les majuscules et les espaces (bouton « Afficher »).",
      captcha: "La vérification anti-robot a échoué. Recharge la page et réessaie.",
      config: "L'espace équipe n'est pas encore activé (secret ADMIN_PASSWORD manquant ou trop court).",
    },
    notConfigured:
      "L'espace équipe n'est pas encore activé : ajouter le secret ADMIN_PASSWORD dans Lovable (voir outils/espace-equipe.md).",
    logout: "Se déconnecter",
    publishTitle: "Comment ça marche",
    publishText:
      "Chaque ajout est enregistré dans GitHub et arrive dans Lovable en une minute environ. Pour le mettre en ligne : Lovable → Publier → Publier les modifications.",
    noGithub: "Le secret GITHUB_TOKEN manque dans Lovable : tu peux consulter, mais pas encore ajouter.",
    links: "Liens utiles",
    lovable: "Lovable (publier, statistiques)",
    sheet: "Google Sheet des inscriptions",
    console: "Google Search Console",
    circles: "Cercles",
    videos: "Vidéos (Actualités)",
    events: "Veille « À ne pas rater »",
    empty: "Rien pour l'instant.",
    remove: "Retirer",
    edit: "Modifier",
    announce: "Annoncer",
    confirmAnnounce: (title: string) =>
      `Envoyer un e-mail à tous les abonnés de la newsletter pour « ${title} » ?\n\nLe cercle doit déjà être publié sur le site (Lovable → Publier), sinon le lien de l'e-mail ne marchera pas.`,
    editing: (title: string) => `Modifier « ${title} »`,
    save: "Enregistrer les modifications",
    cancel: "Annuler",
    confirmRemove: (t: string) => `Retirer « ${t} » du site ?`,
    add: "Ajouter",
    sending: "Enregistrement…",
    optionalEn: "Version anglaise (facultatif, sinon le français s'affiche)",
    f: {
      title: "Titre",
      date: "Date",
      time: "Heure (Paris)",
      endDate: "Dernier jour (si l'événement dure plusieurs jours)",
      location: "Lieu",
      locationHint: "Ex. : Un bar vers Châtelet (adresse envoyée aux participants)",
      sector: "Secteur",
      description: "Description",
      capacity: "Nombre de places (facultatif)",
      speakerName: "Intervenant·e : prénom et nom",
      speakerRole: "Poste et entreprise",
      speakerBio: "Bio courte",
      photo: "Photo (jpg, png ou webp, 1,5 Mo max, publiée avec son accord)",
      video: "Adresse de la vidéo (YouTube, Instagram ou TikTok)",
      url: "Lien de l'événement",
      price: "Prix / conditions",
      why: "Pourquoi y aller (non affiché)",
      source: "Source officielle de la date (obligatoire)",
      enTitle: "Titre en anglais",
      enTitleRequired: "Titre en anglais (obligatoire)",
      enDescription: "Description en anglais",
      enLocation: "Lieu en anglais",
      enSector: "Secteur en anglais",
      enRole: "Poste en anglais",
      enBio: "Bio en anglais",
    },
    network: "Erreur réseau. Réessaie.",
    photoTooBig: "Photo trop lourde (1,5 Mo maximum).",
  },
  en: {
    title: "Team area",
    loginIntro: "Restricted to the Pro'pulse team.",
    password: "Password",
    login: "Log in",
    loggingIn: "Logging in…",
    show: "Show password",
    hide: "Hide password",
    waitCaptcha: "Anti-bot check in progress… Try again in a second.",
    loginErrors: {
      wrong: "Wrong password. Check capital letters and spaces (“Show” button).",
      captcha: "The anti-bot check failed. Reload the page and try again.",
      config: "The team area isn't enabled yet (ADMIN_PASSWORD secret missing or too short).",
    },
    notConfigured:
      "The team area isn't enabled yet: add the ADMIN_PASSWORD secret in Lovable (see outils/espace-equipe.md).",
    logout: "Log out",
    publishTitle: "How it works",
    publishText:
      "Each addition is saved to GitHub and reaches Lovable in about a minute. To put it online: Lovable → Publish → Publish changes.",
    noGithub: "The GITHUB_TOKEN secret is missing in Lovable: you can browse, but not add yet.",
    links: "Useful links",
    lovable: "Lovable (publish, analytics)",
    sheet: "Registrations Google Sheet",
    console: "Google Search Console",
    circles: "Circles",
    videos: "Videos (News)",
    events: "Events watch",
    empty: "Nothing yet.",
    remove: "Remove",
    edit: "Edit",
    announce: "Announce",
    confirmAnnounce: (title: string) =>
      `Email all newsletter subscribers about “${title}”?\n\nThe circle must already be published on the site (Lovable → Publish), otherwise the link in the email won't work.`,
    editing: (title: string) => `Edit “${title}”`,
    save: "Save changes",
    cancel: "Cancel",
    confirmRemove: (t: string) => `Remove “${t}” from the site?`,
    add: "Add",
    sending: "Saving…",
    optionalEn: "English version (optional, French is shown otherwise)",
    f: {
      title: "Title",
      date: "Date",
      time: "Time (Paris)",
      endDate: "Last day (if the event lasts several days)",
      location: "Venue",
      locationHint: "E.g.: A bar near Châtelet (address sent to participants)",
      sector: "Field",
      description: "Description",
      capacity: "Number of seats (optional)",
      speakerName: "Speaker: full name",
      speakerRole: "Position and company",
      speakerBio: "Short bio",
      photo: "Photo (jpg, png or webp, 1.5 MB max, published with consent)",
      video: "Video address (YouTube, Instagram or TikTok)",
      url: "Event link",
      price: "Price / conditions",
      why: "Why go (not shown)",
      source: "Official source for the date (required)",
      enTitle: "English title",
      enTitleRequired: "English title (required)",
      enDescription: "English description",
      enLocation: "English venue",
      enSector: "English field",
      enRole: "English position",
      enBio: "English bio",
    },
    network: "Network error. Try again.",
    photoTooBig: "Photo too large (1.5 MB max).",
  },
});

type Copy = (typeof COPY)["fr"];

function TeamPage() {
  const state = Route.useLoaderData();
  const t = useCopy(COPY);
  return (
    <div className="bg-brand-mist">
      <div className="container-page max-w-4xl py-10 md:py-16">
        <h1 className="text-4xl md:text-5xl">{t.title}</h1>
        {state.loggedIn ? <Dashboard state={state} t={t} /> : <Login configured={state.configured} t={t} />}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Connexion */

function Login({ configured, t }: { configured: boolean; t: Copy }) {
  const router = useRouter();
  const login = useServerFn(adminLogin);
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!configured) return <p className="mt-8 rounded-2xl bg-brand-white p-6 ring-1 ring-border">{t.notConfigured}</p>;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!password) return;
    // Le jeton anti-robot arrive parfois une seconde après l'affichage de la page.
    if (!token) return setError(t.waitCaptcha);
    setPending(true);
    setError(null);
    try {
      const res = await login({ data: { password, turnstileToken: token } });
      if (res.ok) await router.invalidate();
      else {
        setError(t.loginErrors[res.code]);
        setToken(null);
        setWidgetKey((k) => k + 1);
      }
    } catch {
      setError(t.network);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 max-w-md space-y-5 rounded-2xl bg-brand-white p-6 ring-1 ring-border">
      <p className="text-brand-ink">{t.loginIntro}</p>
      <div className="space-y-2">
        <TextField
          id="admin-password"
          type={show ? "text" : "password"}
          label={t.password}
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError(null);
          }}
          error={error ?? undefined}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-pressed={show}
          aria-controls="admin-password"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:underline"
        >
          {show ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          {show ? t.hide : t.show}
        </button>
      </div>
      <Turnstile key={widgetKey} onToken={setToken} />
      <Button type="submit" disabled={pending || !password}>
        {pending ? t.loggingIn : t.login}
      </Button>
    </form>
  );
}

/* ---------------------------------------------------------------- Tableau de bord */

type LoggedState = Extract<Awaited<ReturnType<typeof getAdminState>>, { loggedIn: true }>;

function Dashboard({ state, t }: { state: LoggedState; t: Copy }) {
  const router = useRouter();
  const logout = useServerFn(adminLogout);
  const [flash, setFlash] = useState<AdminResult | null>(null);

  const done = async (res: AdminResult) => {
    setFlash(res);
    if (res.ok) await router.invalidate();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mt-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-brand-ink">
          <strong>{t.publishTitle} : </strong>
          {t.publishText}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await logout();
            await router.invalidate();
          }}
        >
          <LogOut className="size-4" aria-hidden="true" /> {t.logout}
        </Button>
      </div>

      {flash && (
        <p
          role="status"
          className={
            flash.ok
              ? "rounded-xl bg-brand-mint p-4 font-semibold text-brand-ink"
              : "rounded-xl bg-brand-white p-4 font-semibold text-destructive ring-1 ring-destructive/30"
          }
        >
          {flash.ok ? flash.message : flash.error}
        </p>
      )}
      {!state.github && <p className="rounded-xl bg-brand-yellow p-4 text-sm font-semibold">{t.noGithub}</p>}
      {state.warning && <p className="rounded-xl bg-brand-yellow p-4 text-sm font-semibold">{state.warning}</p>}

      <section className="rounded-2xl bg-brand-white p-6 ring-1 ring-border">
        <p className="eyebrow text-brand-ink">{t.links}</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          <QuickLink href="https://lovable.dev/projects" icon={<Rocket className="size-5" />} label={t.lovable} />
          {state.sheetUrl && <QuickLink href={state.sheetUrl} icon={<Sheet className="size-5" />} label={t.sheet} />}
          <QuickLink
            href="https://search.google.com/search-console"
            icon={<BarChart3 className="size-5" />}
            label={t.console}
          />
        </ul>
      </section>

      <Section
        title={t.circles}
        kind="cercles"
        items={state.cercles}
        t={t}
        onDone={done}
        renderForm={(p) => <CircleForm t={t} onDone={done} disabled={!state.github} {...p} />}
      />
      <TeamMailings circles={state.cercles} onDone={done} />
      <Section
        title={t.videos}
        kind="actualites"
        items={state.actualites}
        t={t}
        onDone={done}
        renderForm={(p) => <VideoForm t={t} onDone={done} disabled={!state.github} {...p} />}
      />
      <Section
        title={t.events}
        kind="evenements"
        items={state.evenements}
        t={t}
        onDone={done}
        renderForm={(p) => <EventForm t={t} onDone={done} disabled={!state.github} {...p} />}
      />
    </div>
  );
}

function QuickLink({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 rounded-xl p-3 font-semibold ring-1 ring-border hover:bg-brand-mist"
      >
        {icon} <span className="flex-1">{label}</span> <ExternalLink className="size-4" aria-hidden="true" />
      </a>
    </li>
  );
}

type Item = { id: string; title: string; date: string; raw: string };
/** Ce que reçoit un formulaire : valeurs de départ et identifiant en cas de modification. */
type FormMode = { init?: Init; editId?: string; onSaved: () => void };

function Section({
  title,
  kind,
  items,
  t,
  onDone,
  renderForm,
}: {
  title: string;
  kind: "cercles" | "actualites" | "evenements";
  items: Item[];
  t: Copy;
  onDone: (r: AdminResult) => void;
  renderForm: (mode: FormMode) => ReactNode;
}) {
  const lang = useLang();
  const remove = useServerFn(adminRemove);
  const announce = useServerFn(adminAnnounce);
  const [busy, setBusy] = useState<string | null>(null);
  // null : fermé ; "add" : ajout ; Item : modification de cet élément.
  const [mode, setMode] = useState<null | "add" | Item>(null);
  const close = () => setMode(null);
  return (
    <section className="rounded-2xl bg-brand-white p-6 ring-1 ring-border">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl">{title}</h2>
        <Button size="sm" variant={mode ? "outline" : "default"} onClick={() => setMode(mode ? null : "add")}>
          {mode ? t.cancel : `+ ${t.add}`}
        </Button>
      </div>
      {mode && (
        <div className="mt-6 border-t border-border pt-6">
          {mode !== "add" && <h3 className="mb-4 text-lg">{t.editing(mode.title)}</h3>}
          <div key={mode === "add" ? "add" : mode.id}>
            {renderForm(
              mode === "add" ? { onSaved: close } : { init: flatten(mode.raw), editId: mode.id, onSaved: close },
            )}
          </div>
        </div>
      )}
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-brand-ink">{t.empty}</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {items.map((it) => (
            <li key={it.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
              <span className="w-20 shrink-0 text-xs font-semibold text-brand-ink">
                {formatShortDate(it.date.length === 10 ? `${it.date}T12:00:00+01:00` : it.date, lang)}
                {" "}
                {it.date.slice(0, 4)}
              </span>
              <span className="min-w-0 flex-1 truncate">{it.title}</span>
              <button
                type="button"
                onClick={(e) => {
                  setMode(it);
                  // Remonte au formulaire, affiché en haut de la section.
                  e.currentTarget.closest("section")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand-blue hover:bg-brand-mist"
              >
                <Pencil className="size-4" aria-hidden="true" /> {t.edit}
              </button>
              {kind === "cercles" && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={async () => {
                    if (!window.confirm(t.confirmAnnounce(it.title))) return;
                    setBusy(it.id);
                    try {
                      onDone(await announce({ data: { id: it.id } }));
                    } catch {
                      onDone({ ok: false, error: t.network });
                    } finally {
                      setBusy(null);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand-blue hover:bg-brand-mist disabled:opacity-50"
                >
                  <Megaphone className="size-4" aria-hidden="true" /> {t.announce}
                </button>
              )}
              <button
                type="button"
                disabled={busy !== null}
                onClick={async () => {
                  if (!window.confirm(t.confirmRemove(it.title))) return;
                  setBusy(it.id);
                  try {
                    onDone(await remove({ data: { kind, id: it.id } }));
                  } catch {
                    onDone({ ok: false, error: t.network });
                  } finally {
                    setBusy(null);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"
              >
                <Trash2 className="size-4" aria-hidden="true" /> {t.remove}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- Formulaires */

/** Champs d'un formulaire → objet, et envoi avec gestion d'erreur commune. */
function useSubmit<T>(
  fn: (args: { data: T }) => Promise<AdminResult>,
  onDone: (r: AdminResult) => void,
  t: Copy,
  onSaved?: () => void,
) {
  const [pending, setPending] = useState(false);
  const submit = async (data: T, form: HTMLFormElement) => {
    setPending(true);
    try {
      const res = await fn({ data });
      if (res.ok) {
        form.reset();
        onSaved?.();
      }
      onDone(res);
    } catch (e) {
      // Erreur de validation côté serveur (zod) : on affiche le premier message.
      const msg = e instanceof Error ? e.message : "";
      const match = msg.match(/"message":\s*"([^"]+)"/);
      onDone({ ok: false, error: match?.[1] ?? t.network });
    } finally {
      setPending(false);
    }
  };
  return { pending, submit };
}

const val = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Valeurs de départ d'un formulaire (nom du champ → texte). */
type Init = Record<string, string | undefined>;

/** Entrée d'un fichier de src/data → valeurs des champs du formulaire « Modifier ». */
function flatten(raw: string): Init {
  const e = JSON.parse(raw) as Record<string, unknown>;
  const str = (v: unknown) => (v === null || v === undefined || v === "" ? undefined : String(v));
  const sp = (e["speaker"] ?? {}) as Record<string, unknown>;
  const en = (e["en"] ?? {}) as Record<string, unknown>;
  const start = str(e["start_at"]);
  return {
    title: str(e["title"]),
    // Les dates sont enregistrées à l'heure de Paris (« 2027-01-12T18:30:00+01:00 »).
    date: start ? start.slice(0, 10) : str(e["date"]),
    time: start ? start.slice(11, 16) : undefined,
    endDate: str(e["end_at"])?.slice(0, 10),
    location: str(e["location"]),
    sector: str(e["sector"]),
    description: str(e["description"]),
    capacity: str(e["capacity"]),
    video: str(e["video"]),
    external_url: str(e["external_url"]),
    price: str(e["price"]),
    why: str(e["why"]),
    source: str(e["source"]),
    speakerName: str(sp["name"]),
    speakerRole: str(sp["role"]),
    speakerBio: str(sp["bio"]),
    enTitle: str(en["title"]),
    enDescription: str(en["description"]),
    enLocation: str(en["location"]),
    enSector: str(en["sector"]),
    enRole: str(en["speaker_role"]),
    enBio: str(en["speaker_bio"]),
  };
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}

function EnBlock({ t, children, open }: { t: Copy; children: ReactNode; open?: boolean }) {
  return (
    <details className="rounded-xl bg-brand-mist p-4" open={open}>
      <summary className="cursor-pointer text-sm font-semibold">{t.optionalEn}</summary>
      <div className="mt-4 space-y-4">{children}</div>
    </details>
  );
}

function SubmitRow({ pending, disabled, t, edit }: { pending: boolean; disabled: boolean; t: Copy; edit?: boolean }) {
  return (
    <Button type="submit" disabled={pending || disabled}>
      {pending ? t.sending : edit ? t.save : t.add}
    </Button>
  );
}

/** Le formulaire a-t-il déjà une version anglaise (pour l'ouvrir d'office en modification) ? */
const hasEn = (init?: Init) => Boolean(init && Object.entries(init).some(([k, v]) => k.startsWith("en") && v));

function CircleForm({
  t,
  onDone,
  disabled,
  init,
  editId,
  onSaved,
}: { t: Copy; onDone: (r: AdminResult) => void; disabled: boolean } & FormMode) {
  const { pending, submit } = useSubmit(useServerFn(adminAddCircle), onDone, t, onSaved);
  const d = (k: string) => init?.[k];
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const file = f.get("photo");
    let photo: { base64: string; type: "image/jpeg" | "image/png" | "image/webp" } | undefined;
    if (file instanceof File && file.size > 0) {
      if (file.size > 1_500_000) return onDone({ ok: false, error: t.photoTooBig });
      const bytes = new Uint8Array(await file.arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      photo = { base64: btoa(bin), type: file.type as "image/jpeg" | "image/png" | "image/webp" };
    }
    await submit(
      {
        editId,
        title: val(f, "title"),
        date: val(f, "date"),
        time: val(f, "time"),
        location: val(f, "location"),
        sector: val(f, "sector"),
        description: val(f, "description"),
        capacity: val(f, "capacity") ? Number(val(f, "capacity")) : undefined,
        speakerName: val(f, "speakerName"),
        speakerRole: val(f, "speakerRole"),
        speakerBio: val(f, "speakerBio"),
        photo,
        en: {
          title: val(f, "enTitle"),
          description: val(f, "enDescription"),
          location: val(f, "enLocation"),
          sector: val(f, "enSector"),
          speaker_role: val(f, "enRole"),
          speaker_bio: val(f, "enBio"),
        },
      },
      form,
    );
  }
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <TextField id="c-title" name="title" defaultValue={d("title")} label={t.f.title} required />
      <Grid>
        <TextField id="c-date" name="date" defaultValue={d("date")} type="date" label={t.f.date} required />
        <TextField id="c-time" name="time" type="time" label={t.f.time} required defaultValue={d("time") ?? "18:30"} />
      </Grid>
      <TextField id="c-location" name="location" defaultValue={d("location")} label={t.f.location} hint={t.f.locationHint} required />
      <Grid>
        <TextField id="c-sector" name="sector" defaultValue={d("sector")} label={t.f.sector} optional />
        <TextField id="c-capacity" name="capacity" defaultValue={d("capacity")} type="number" min={1} max={100} label={t.f.capacity} optional />
      </Grid>
      <TextAreaField id="c-description" name="description" defaultValue={d("description")} label={t.f.description} required maxLength={3000} />
      <Grid>
        <TextField id="c-speakerName" name="speakerName" defaultValue={d("speakerName")} label={t.f.speakerName} optional />
        <TextField id="c-speakerRole" name="speakerRole" defaultValue={d("speakerRole")} label={t.f.speakerRole} optional />
      </Grid>
      <TextAreaField id="c-speakerBio" name="speakerBio" defaultValue={d("speakerBio")} label={t.f.speakerBio} optional maxLength={600} />
      <div className="space-y-1.5">
        <label htmlFor="c-photo" className="block text-sm font-semibold">
          {t.f.photo}
        </label>
        <input id="c-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" />
      </div>
      <EnBlock t={t} open={hasEn(init)}>
        <TextField id="c-enTitle" name="enTitle" defaultValue={d("enTitle")} label={t.f.enTitle} optional />
        <TextAreaField id="c-enDescription" name="enDescription" defaultValue={d("enDescription")} label={t.f.enDescription} optional maxLength={3000} />
        <Grid>
          <TextField id="c-enLocation" name="enLocation" defaultValue={d("enLocation")} label={t.f.enLocation} optional />
          <TextField id="c-enSector" name="enSector" defaultValue={d("enSector")} label={t.f.enSector} optional />
        </Grid>
        <TextField id="c-enRole" name="enRole" defaultValue={d("enRole")} label={t.f.enRole} optional />
        <TextAreaField id="c-enBio" name="enBio" defaultValue={d("enBio")} label={t.f.enBio} optional maxLength={600} />
      </EnBlock>
      <SubmitRow pending={pending} disabled={disabled} t={t} edit={Boolean(editId)} />
    </form>
  );
}

function VideoForm({
  t,
  onDone,
  disabled,
  init,
  editId,
  onSaved,
}: { t: Copy; onDone: (r: AdminResult) => void; disabled: boolean } & FormMode) {
  const { pending, submit } = useSubmit(useServerFn(adminAddVideo), onDone, t, onSaved);
  const d = (k: string) => init?.[k];
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        await submit(
          {
            editId,
        title: val(f, "title"),
            date: val(f, "date"),
            video: val(f, "video"),
            description: val(f, "description"),
            speakerName: val(f, "speakerName"),
            speakerRole: val(f, "speakerRole"),
            en: { title: val(f, "enTitle"), description: val(f, "enDescription"), speaker_role: val(f, "enRole") },
          },
          form,
        );
      }}
      className="space-y-4"
    >
      <TextField id="v-title" name="title" defaultValue={d("title")} label={t.f.title} required />
      <Grid>
        <TextField
          id="v-date"
          name="date"
          type="date"
          label={t.f.date}
          required
          defaultValue={d("date") ?? new Date().toISOString().slice(0, 10)}
        />
        <TextField id="v-video" name="video" defaultValue={d("video")} type="url" label={t.f.video} required />
      </Grid>
      <TextAreaField id="v-description" name="description" defaultValue={d("description")} label={t.f.description} optional maxLength={2000} />
      <Grid>
        <TextField id="v-speakerName" name="speakerName" defaultValue={d("speakerName")} label={t.f.speakerName} optional />
        <TextField id="v-speakerRole" name="speakerRole" defaultValue={d("speakerRole")} label={t.f.speakerRole} optional />
      </Grid>
      <EnBlock t={t} open={hasEn(init)}>
        <TextField id="v-enTitle" name="enTitle" defaultValue={d("enTitle")} label={t.f.enTitle} optional />
        <TextAreaField id="v-enDescription" name="enDescription" defaultValue={d("enDescription")} label={t.f.enDescription} optional maxLength={2000} />
        <TextField id="v-enRole" name="enRole" defaultValue={d("enRole")} label={t.f.enRole} optional />
      </EnBlock>
      <SubmitRow pending={pending} disabled={disabled} t={t} edit={Boolean(editId)} />
    </form>
  );
}

function EventForm({
  t,
  onDone,
  disabled,
  init,
  editId,
  onSaved,
}: { t: Copy; onDone: (r: AdminResult) => void; disabled: boolean } & FormMode) {
  const { pending, submit } = useSubmit(useServerFn(adminAddEvent), onDone, t, onSaved);
  const d = (k: string) => init?.[k];
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        await submit(
          {
            editId,
        title: val(f, "title"),
            date: val(f, "date"),
            time: val(f, "time"),
            endDate: val(f, "endDate"),
            location: val(f, "location"),
            sector: val(f, "sector"),
            description: val(f, "description"),
            external_url: val(f, "external_url"),
            price: val(f, "price"),
            why: val(f, "why"),
            source: val(f, "source"),
            en: {
              title: val(f, "enTitle"),
              description: val(f, "enDescription"),
              location: val(f, "enLocation"),
              sector: val(f, "enSector"),
            },
          },
          form,
        );
      }}
      className="space-y-4"
    >
      <TextField id="e-title" name="title" defaultValue={d("title")} label={t.f.title} required />
      <TextField id="e-enTitle" name="enTitle" defaultValue={d("enTitle")} label={t.f.enTitleRequired} required />
      <Grid>
        <TextField id="e-date" name="date" defaultValue={d("date")} type="date" label={t.f.date} required />
        <TextField id="e-time" name="time" type="time" label={t.f.time} required defaultValue={d("time") ?? "10:00"} />
      </Grid>
      <TextField id="e-endDate" name="endDate" defaultValue={d("endDate")} type="date" label={t.f.endDate} optional />
      <Grid>
        <TextField id="e-location" name="location" defaultValue={d("location")} label={t.f.location} required />
        <TextField id="e-sector" name="sector" defaultValue={d("sector")} label={t.f.sector} optional />
      </Grid>
      <TextAreaField id="e-description" name="description" defaultValue={d("description")} label={t.f.description} required maxLength={1000} />
      <TextField id="e-url" name="external_url" defaultValue={d("external_url")} type="url" label={t.f.url} required />
      <TextField id="e-source" name="source" defaultValue={d("source")} label={t.f.source} required />
      <Grid>
        <TextField id="e-price" name="price" defaultValue={d("price")} label={t.f.price} optional />
        <TextField id="e-why" name="why" defaultValue={d("why")} label={t.f.why} optional />
      </Grid>
      <EnBlock t={t} open={hasEn(init)}>
        <TextAreaField id="e-enDescription" name="enDescription" defaultValue={d("enDescription")} label={t.f.enDescription} optional maxLength={1000} />
        <Grid>
          <TextField id="e-enLocation" name="enLocation" defaultValue={d("enLocation")} label={t.f.enLocation} optional />
          <TextField id="e-enSector" name="enSector" defaultValue={d("enSector")} label={t.f.enSector} optional />
        </Grid>
      </EnBlock>
      <SubmitRow pending={pending} disabled={disabled} t={t} edit={Boolean(editId)} />
    </form>
  );
}
