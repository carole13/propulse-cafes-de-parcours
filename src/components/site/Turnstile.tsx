/**
 * Cloudflare Turnstile widget (managed mode). Loads the script once on the client
 * and reports the token via onToken. Call reset() via the key prop after submit.
 *
 * Le widget est le plus souvent invisible (« interaction-only ») : une petite ligne d'état indique
 * donc où en est la vérification, pour que personne ne reste bloqué sans savoir pourquoi.
 */
import { useEffect, useRef, useState } from "react";
import { TURNSTILE_SITE_KEY } from "@/lib/brand";
import { defineCopy, useCopy, useLang } from "@/lib/i18n";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      remove: (id: string) => void;
    };
  }
}

const COPY = defineCopy({
  fr: {
    loading: "Vérification anti-robot en cours…",
    ok: "Vérification anti-robot validée.",
    slow: "La vérification anti-robot prend du temps. Si rien ne bouge, recharge la page.",
    error:
      "La vérification anti-robot ne se charge pas. Recharge la page ; si ça continue, désactive ton bloqueur de publicité pour ce site ou essaie un autre navigateur.",
  },
  en: {
    loading: "Anti-bot check in progress…",
    ok: "Anti-bot check passed.",
    slow: "The anti-bot check is taking a while. If nothing happens, reload the page.",
    error:
      "The anti-bot check won't load. Reload the page; if it keeps failing, turn off your ad blocker for this site or try another browser.",
  },
});

type Status = "loading" | "ok" | "slow" | "error";

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<void> | null = null;
function loadScript() {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    if (window.turnstile) return resolve();
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null; // permet de réessayer après un rechargement du widget
      reject(new Error("turnstile load failed"));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export function Turnstile({ onToken }: { onToken: (token: string | null) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const cb = useRef(onToken);
  cb.current = onToken;
  const lang = useLang();
  const t = useCopy(COPY);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    let widgetId: string | null = null;
    let cancelled = false;
    setStatus("loading");
    // Au bout de 12 s sans réponse, on prévient (réseau lent, bloqueur de publicité…).
    const slow = window.setTimeout(() => setStatus((s) => (s === "loading" ? "slow" : s)), 12000);
    const report = (token: string | null, next: Status) => {
      if (cancelled) return;
      setStatus(next);
      cb.current(token);
    };
    loadScript()
      .then(() => {
        if (cancelled || !ref.current || !window.turnstile) return;
        widgetId = window.turnstile.render(ref.current, {
          sitekey: TURNSTILE_SITE_KEY,
          language: lang,
          appearance: "interaction-only",
          callback: (token: string) => report(token, "ok"),
          "expired-callback": () => report(null, "loading"),
          "error-callback": () => report(null, "error"),
        });
      })
      .catch(() => report(null, "error"));
    return () => {
      cancelled = true;
      window.clearTimeout(slow);
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [lang]);

  return (
    <div className="space-y-1">
      <div ref={ref} className="min-h-0" />
      <p
        role={status === "error" ? "alert" : "status"}
        className={
          status === "error"
            ? "text-sm font-semibold text-destructive"
            : status === "ok"
              ? "text-xs text-brand-ink"
              : "text-xs font-semibold text-brand-ink"
        }
      >
        {t[status]}
      </p>
    </div>
  );
}
