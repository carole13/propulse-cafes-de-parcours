/** Brand primitives: logo, serif emphasis, decorative symbols, badges. */
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Logo réduit à 240 px de large (public/logo-*.png, environ 18 Ko au lieu de 63 Ko) :
 * il ne s'affiche jamais à plus de 80 px, donc reste net même sur écran Retina.
 */
export function Logo({ variant = "yellow", className }: { variant?: "yellow" | "blue"; className?: string }) {
  const src = variant === "yellow" ? "/logo-yellow.png" : "/logo-blue.png";
  return (
    <img src={src} alt="Pro'pulse" width={240} height={193} decoding="async" className={cn("h-10 w-auto", className)} />
  );
}

/** Italic Noto Serif word inside a title. */
export function Emph({ children, className }: { children: ReactNode; className?: string }) {
  return <em className={cn("emph", className)}>{children}</em>;
}

type SymbolKind = "star" | "face" | "hash" | "tilde";
/** Decorative brand symbols: ✱ (blue), ^^ (yellow face), # (mint), ~ (fuchsia). */
export function BrandSymbol({ kind, className }: { kind: SymbolKind; className?: string }) {
  if (kind === "face") {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-14 flex-col items-center justify-center rounded-full bg-brand-yellow font-extrabold leading-none text-brand-blue",
          className,
        )}
      >
        <span className="text-lg tracking-widest">^^</span>
        <span className="-mt-1 block h-1 w-4 rounded-full bg-brand-blue" />
      </span>
    );
  }
  const map = {
    star: { char: "✱", color: "text-brand-blue" },
    hash: { char: "#", color: "text-brand-mint" },
    tilde: { char: "~", color: "text-brand-fuchsia" },
  } as const;
  const s = map[kind];
  return (
    <span aria-hidden="true" className={cn("inline-block font-extrabold leading-none select-none", s.color, className)}>
      {s.char}
    </span>
  );
}

/** Fuchsia pill badge (labels like "Prochain cercle"). Night-blue text: brand blue is unreadable on fuchsia. */
export function Badge({ children, tone = "fuchsia", className }: { children: ReactNode; tone?: "fuchsia" | "mint" | "yellow" | "blue"; className?: string }) {
  const tones = {
    fuchsia: "bg-brand-fuchsia text-brand-night",
    mint: "bg-brand-mint text-brand-blue",
    yellow: "bg-brand-yellow text-brand-blue",
    blue: "bg-brand-blue text-brand-white",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
