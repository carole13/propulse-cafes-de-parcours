/** Inscription à la newsletter : prénom (obligatoire, pour des e-mails personnalisés), e-mail, accord, anti-robot. */
import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2 } from "lucide-react";
import { makeNewsletterSchema } from "@/lib/validation";
import { subscribeNewsletter } from "@/lib/forms.functions";
import { defineCopy, useCopy, useLang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { TextField } from "./FormField";
import { Turnstile } from "./Turnstile";

const COPY = defineCopy({
  fr: {
    firstName: "Prénom",
    email: "E-mail",
    emailPlaceholder: "prenom@exemple.fr",
    consent:
      "J'accepte de recevoir un e-mail de Pro'pulse à chaque nouveau cercle. Je peux me désinscrire en un clic depuis chaque e-mail.",
    privacy: "Politique de confidentialité",
    submit: "Je m'abonne",
    sending: "Inscription…",
    doneTitle: "C'est noté !",
    doneText: "Tu recevras un petit e-mail à chaque nouveau cercle Pro'pulse.",
    captcha: "La vérification anti-robot a échoué. Merci de réessayer.",
    error: "Oups, l'inscription n'a pas pu être enregistrée. Réessaie dans un instant.",
  },
  en: {
    firstName: "First name",
    email: "Email",
    emailPlaceholder: "name@example.com",
    consent:
      "I agree to receive an email from Pro'pulse for each new circle. I can unsubscribe in one click from any email.",
    privacy: "Privacy policy",
    submit: "Subscribe",
    sending: "Subscribing…",
    doneTitle: "You're in!",
    doneText: "You'll get a short email for each new Pro'pulse circle.",
    captcha: "The anti-bot check failed. Please try again.",
    error: "Sorry, your subscription couldn't be saved. Please try again in a moment.",
  },
});

export function NewsletterForm() {
  const lang = useLang();
  const t = useCopy(COPY);
  const submit = useServerFn(subscribeNewsletter);
  const [values, setValues] = useState({ firstName: "", email: "", consent: false });
  const [token, setToken] = useState<string | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = makeNewsletterSchema(lang).safeParse({ ...values, lang, turnstileToken: token ?? "" });
    if (!parsed.success) {
      const errs: Partial<Record<string, string>> = {};
      for (const issue of parsed.error.issues) errs[String(issue.path[0])] ??= issue.message;
      setErrors(errs);
      if (errs["turnstileToken"]) setFormError(errs["turnstileToken"]);
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const res = await submit({ data: parsed.data });
      if (res.ok) setDone(true);
      else {
        setFormError(res.code === "captcha" ? t.captcha : t.error);
        setToken(null);
        setWidgetKey((k) => k + 1);
      }
    } catch {
      setFormError(t.error);
      setToken(null);
      setWidgetKey((k) => k + 1);
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div role="status" className="flex flex-col items-start gap-3 rounded-2xl bg-brand-white p-8 ring-1 ring-border">
        <CheckCircle2 className="size-8 text-brand-blue" aria-hidden="true" />
        <h2 className="text-2xl">{t.doneTitle}</h2>
        <p className="text-lg text-brand-ink">{t.doneText}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5 rounded-2xl bg-brand-white p-6 ring-1 ring-border md:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id="nl-firstName"
          label={t.firstName}
          required
          autoComplete="given-name"
          maxLength={80}
          value={values.firstName}
          onChange={(e) => setValues((v) => ({ ...v, firstName: e.target.value }))}
          error={errors["firstName"]}
        />
        <TextField
          id="nl-email"
          type="email"
          label={t.email}
          required
          autoComplete="email"
          inputMode="email"
          placeholder={t.emailPlaceholder}
          maxLength={255}
          value={values.email}
          onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
          error={errors["email"]}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="nl-consent" className="flex cursor-pointer items-start gap-3 text-sm">
          <input
            id="nl-consent"
            type="checkbox"
            checked={values.consent}
            onChange={(e) => setValues((v) => ({ ...v, consent: e.target.checked }))}
            aria-invalid={!!errors["consent"]}
            className="mt-0.5 size-5 shrink-0 accent-brand-blue"
          />
          <span>
            {t.consent}{" "}
            <Link to="/confidentialite" className="font-bold underline underline-offset-2">
              {t.privacy}
            </Link>
          </span>
        </label>
        {errors["consent"] && <p className="text-sm font-semibold text-destructive">{errors["consent"]}</p>}
      </div>
      <Turnstile key={widgetKey} onToken={setToken} />
      {formError && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {formError}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} aria-busy={pending} className="w-full sm:w-auto">
        {pending ? t.sending : t.submit}
      </Button>
    </form>
  );
}
