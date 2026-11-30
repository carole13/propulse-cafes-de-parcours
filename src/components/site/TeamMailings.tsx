/**
 * Espace équipe : section « Mailings ».
 * Modèles fournis (annonce d'un cercle, remerciement) + modèles de l'équipe (onglet « Modèles » du
 * tableur newsletter). Envoi aux abonnés de la newsletter ou à une liste collée à la main,
 * personnalisé avec le prénom de chaque personne. Envoi depuis le Gmail Pro'pulse (script newsletter.gs).
 */
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mail, Save, Send, Trash2 } from "lucide-react";
import {
  adminDeleteTemplate,
  adminMailingInfo,
  adminSaveTemplate,
  adminSendMailing,
  type AdminResult,
  type MailingInfo,
} from "@/lib/admin.functions";
import {
  BUILTIN_TEMPLATES,
  circleValues,
  fillTemplate,
  parseRecipients,
  personalize,
  usesCircle,
  type MailTemplate,
} from "@/lib/mailing";
import { defineCopy, useCopy } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { TextAreaField, TextField } from "./FormField";

const COPY = defineCopy({
  fr: {
    title: "Mailings",
    intro:
      "Écris {prenom} là où tu veux le prénom de chaque personne. Avec un cercle choisi : {cercle}, {date}, {lieu}, {intervenant}, {lien}. Et {site} pour l'adresse du site.",
    loading: "Chargement des modèles…",
    stats: (subs: number | null, quota: number | null) =>
      [subs !== null ? `${subs} abonné·e(s) à la newsletter` : "", quota !== null ? `${quota} e-mails encore possibles aujourd'hui (limite Gmail)` : ""]
        .filter(Boolean)
        .join(" · "),
    template: "Modèle",
    builtin: "Modèles fournis",
    saved: "Modèles de l'équipe",
    blank: "Nouveau mailing (vierge)",
    circle: "Cercle",
    chooseCircle: "Choisir un cercle…",
    subject: "Objet",
    body: "Texte",
    to: "Destinataires",
    subscribers: (n: number | null) => `Abonnés de la newsletter${n !== null ? ` (${n})` : ""}`,
    list: "Liste d'adresses (saisie à la main)",
    listLabel: "Une personne par ligne",
    listHint: "Ex. : « Léa ; lea@univ.fr », « Léa Martin <lea@univ.fr> » ou juste l'adresse. Pour tester, mets seulement ton adresse.",
    parsed: (n: number) => `${n} adresse(s) reconnue(s)`,
    invalid: (lines: string) => `Lignes ignorées (pas d'adresse valide) : ${lines}`,
    preview: "Aperçu",
    previewFor: (who: string) => `pour ${who}`,
    send: "Envoyer",
    sending: "Envoi…",
    confirmSend: (n: string) => `Envoyer ce mailing à ${n} depuis le Gmail Pro'pulse ?\n\nImpossible d'annuler une fois envoyé.`,
    everyone: "tous les abonnés",
    people: (n: number) => `${n} personne(s)`,
    saveAs: "Enregistrer comme modèle",
    askName: "Nom du modèle (le même nom remplace l'ancien) :",
    remove: "Supprimer ce modèle",
    confirmRemove: (n: string) => `Supprimer le modèle « ${n} » ?`,
    needCircle: "Choisis un cercle : le texte contient {cercle}, {date}…",
    needList: "Ajoute au moins une adresse valide.",
    network: "Erreur réseau. Réessaie.",
    langNote: "Le mailing part en français pour tout le monde.",
  },
  en: {
    title: "Mailings",
    intro:
      "Write {prenom} where you want each person's first name. With a circle selected: {cercle}, {date}, {lieu}, {intervenant}, {lien}. And {site} for the site address.",
    loading: "Loading templates…",
    stats: (subs: number | null, quota: number | null) =>
      [subs !== null ? `${subs} newsletter subscriber(s)` : "", quota !== null ? `${quota} emails left today (Gmail limit)` : ""]
        .filter(Boolean)
        .join(" · "),
    template: "Template",
    builtin: "Built-in templates",
    saved: "Team templates",
    blank: "New mailing (blank)",
    circle: "Circle",
    chooseCircle: "Choose a circle…",
    subject: "Subject",
    body: "Text",
    to: "Recipients",
    subscribers: (n: number | null) => `Newsletter subscribers${n !== null ? ` (${n})` : ""}`,
    list: "List of addresses (typed by hand)",
    listLabel: "One person per line",
    listHint: "E.g.: “Léa ; lea@univ.fr”, “Léa Martin <lea@univ.fr>” or just the address. To test, enter only your own address.",
    parsed: (n: number) => `${n} address(es) recognised`,
    invalid: (lines: string) => `Ignored lines (no valid address): ${lines}`,
    preview: "Preview",
    previewFor: (who: string) => `for ${who}`,
    send: "Send",
    sending: "Sending…",
    confirmSend: (n: string) => `Send this mailing to ${n} from the Pro'pulse Gmail?\n\nThis cannot be undone once sent.`,
    everyone: "all subscribers",
    people: (n: number) => `${n} person(s)`,
    saveAs: "Save as template",
    askName: "Template name (the same name replaces the old one):",
    remove: "Delete this template",
    confirmRemove: (n: string) => `Delete the template “${n}”?`,
    needCircle: "Choose a circle: the text contains {cercle}, {date}…",
    needList: "Add at least one valid address.",
    network: "Network error. Try again.",
    langNote: "The mailing is sent in French to everyone.",
  },
});

type CircleItem = { id: string; title: string; date: string; raw: string };

export function TeamMailings({ circles, onDone }: { circles: CircleItem[]; onDone: (r: AdminResult) => void }) {
  const t = useCopy(COPY);
  const loadInfo = useServerFn(adminMailingInfo);
  const save = useServerFn(adminSaveTemplate);
  const del = useServerFn(adminDeleteTemplate);
  const send = useServerFn(adminSendMailing);

  const [info, setInfo] = useState<MailingInfo | null>(null);
  const [choice, setChoice] = useState(`b:${BUILTIN_TEMPLATES[0]!.id}`);
  const [subject, setSubject] = useState(BUILTIN_TEMPLATES[0]!.subject);
  const [body, setBody] = useState(BUILTIN_TEMPLATES[0]!.body);
  const [circleId, setCircleId] = useState("");
  const [audience, setAudience] = useState<"abonnes" | "liste">("liste");
  const [listText, setListText] = useState("");
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const refresh = async () => {
    try {
      setInfo(await loadInfo());
    } catch {
      setInfo({ ok: false, error: t.network });
    }
  };
  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saved = info?.ok ? info.templates : [];
  const pickTemplate = (key: string) => {
    setChoice(key);
    setLocalError(null);
    let tpl: MailTemplate | undefined;
    if (key.startsWith("b:")) tpl = BUILTIN_TEMPLATES.find((b) => `b:${b.id}` === key);
    else if (key.startsWith("s:")) tpl = saved.find((s) => `s:${s.name}` === key);
    setSubject(tpl?.subject ?? "");
    setBody(tpl?.body ?? "");
  };

  const circle = circles.find((c) => c.id === circleId);
  const values = useMemo(() => (circle ? circleValues(JSON.parse(circle.raw) as Record<string, unknown>) : null), [circle]);
  const needsCircle = usesCircle(subject + body);
  const finalSubject = fillTemplate(subject, values);
  const finalBody = fillTemplate(body, values);
  const { recipients, invalid } = useMemo(() => parseRecipients(listText), [listText]);
  const sampleName = audience === "liste" ? (recipients[0]?.firstName ?? "") : "Léa";

  async function onSend() {
    setLocalError(null);
    if (needsCircle && !values) return setLocalError(t.needCircle);
    if (audience === "liste" && recipients.length === 0) return setLocalError(t.needList);
    const who = audience === "abonnes" ? t.everyone : t.people(recipients.length);
    if (!window.confirm(t.confirmSend(who))) return;
    setBusy(true);
    try {
      const res = await send({ data: { subject: finalSubject, body: finalBody, audience, recipients } });
      onDone(res);
      if (res.ok) void refresh();
    } catch (e) {
      const match = (e instanceof Error ? e.message : "").match(/"message":\s*"([^"]+)"/);
      onDone({ ok: false, error: match?.[1] ?? t.network });
    } finally {
      setBusy(false);
    }
  }

  async function onSave() {
    const current = choice.startsWith("s:") ? choice.slice(2) : "";
    const name = window.prompt(t.askName, current)?.trim();
    if (!name) return;
    setBusy(true);
    try {
      const res = await save({ data: { name, subject, body } });
      onDone(res);
      if (res.ok) {
        await refresh();
        setChoice(`s:${name}`);
      }
    } catch {
      onDone({ ok: false, error: t.network });
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    const name = choice.slice(2);
    if (!window.confirm(t.confirmRemove(name))) return;
    setBusy(true);
    try {
      const res = await del({ data: { name } });
      onDone(res);
      if (res.ok) {
        await refresh();
        pickTemplate("new");
      }
    } catch {
      onDone({ ok: false, error: t.network });
    } finally {
      setBusy(false);
    }
  }

  const selectClass = "w-full rounded-lg border border-input bg-brand-white px-4 py-3 text-base text-brand-blue focus:border-brand-blue focus:outline-none focus:ring-4 focus:ring-brand-blue/15";

  return (
    <section className="rounded-2xl bg-brand-white p-6 ring-1 ring-border">
      <h2 className="flex items-center gap-2 text-2xl">
        <Mail className="size-6 text-brand-blue" aria-hidden="true" /> {t.title}
      </h2>
      <p className="mt-2 text-sm text-brand-ink">{t.intro}</p>
      {info === null && <p className="mt-3 text-sm text-brand-ink">{t.loading}</p>}
      {info && !info.ok && <p className="mt-3 rounded-xl bg-brand-yellow p-3 text-sm font-semibold">{info.error}</p>}
      {info?.ok && (info.subscribers !== null || info.quota !== null) && (
        <p className="mt-3 text-sm font-semibold text-brand-ink">{t.stats(info.subscribers, info.quota)}</p>
      )}

      <div className="mt-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="ml-template" className="block text-sm font-semibold">
              {t.template}
            </label>
            <select id="ml-template" value={choice} onChange={(e) => pickTemplate(e.target.value)} className={selectClass}>
              <optgroup label={t.builtin}>
                {BUILTIN_TEMPLATES.map((b) => (
                  <option key={b.id} value={`b:${b.id}`}>
                    {b.name}
                  </option>
                ))}
              </optgroup>
              {saved.length > 0 && (
                <optgroup label={t.saved}>
                  {saved.map((s) => (
                    <option key={s.name} value={`s:${s.name}`}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
              )}
              <option value="new">{t.blank}</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ml-circle" className="block text-sm font-semibold">
              {t.circle}
            </label>
            <select id="ml-circle" value={circleId} onChange={(e) => setCircleId(e.target.value)} className={selectClass}>
              <option value="">{t.chooseCircle}</option>
              {circles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.date.slice(0, 10)} · {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <TextField id="ml-subject" label={t.subject} maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} />
        <TextAreaField id="ml-body" label={t.body} rows={14} maxLength={10000} value={body} onChange={(e) => setBody(e.target.value)} />

        <fieldset className="space-y-3">
          <legend className="block text-sm font-semibold">{t.to}</legend>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="radio" name="ml-audience" checked={audience === "liste"} onChange={() => setAudience("liste")} className="accent-brand-blue" />
            {t.list}
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="radio" name="ml-audience" checked={audience === "abonnes"} onChange={() => setAudience("abonnes")} className="accent-brand-blue" />
            {t.subscribers(info?.ok ? info.subscribers : null)}
          </label>
          {audience === "liste" && (
            <div className="space-y-1.5">
              <TextAreaField id="ml-list" label={t.listLabel} rows={6} value={listText} onChange={(e) => setListText(e.target.value)} />
              <p className="text-xs text-brand-ink">{t.listHint}</p>
              {listText.trim() && <p className="text-sm font-semibold">{t.parsed(recipients.length)}</p>}
              {invalid.length > 0 && <p className="text-sm font-semibold text-destructive">{t.invalid(invalid.join(" | "))}</p>}
            </div>
          )}
          {audience === "abonnes" && <p className="text-xs text-brand-ink">{t.langNote}</p>}
        </fieldset>

        <div className="rounded-xl bg-brand-mist p-4">
          <p className="eyebrow text-brand-ink">
            {t.preview} {sampleName && <span className="normal-case">{t.previewFor(sampleName)}</span>}
          </p>
          <p className="mt-2 font-bold">{personalize(finalSubject, sampleName)}</p>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-sm">{personalize(finalBody, sampleName)}</pre>
        </div>

        {localError && (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {localError}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={onSend} disabled={busy || !info?.ok} aria-busy={busy}>
            <Send className="size-4" aria-hidden="true" /> {busy ? t.sending : t.send}
          </Button>
          <Button type="button" variant="outline" onClick={onSave} disabled={busy || !info?.ok || !body.trim()}>
            <Save className="size-4" aria-hidden="true" /> {t.saveAs}
          </Button>
          {choice.startsWith("s:") && (
            <Button type="button" variant="outline" onClick={onDelete} disabled={busy} className="text-destructive">
              <Trash2 className="size-4" aria-hidden="true" /> {t.remove}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
