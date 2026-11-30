/**
 * Connexion à l'espace équipe (/equipe).
 *
 * - Le mot de passe est le secret Lovable ADMIN_PASSWORD (jamais dans le code).
 * - Une fois connecté, un cookie « pp_equipe » signé (HMAC-SHA256 avec ce mot de passe) est valable
 *   7 jours. Il est HttpOnly (illisible par JavaScript) et SameSite=Strict.
 * - Changer ADMIN_PASSWORD dans Lovable déconnecte tout le monde.
 */
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";

const COOKIE = "pp_equipe";
const MAX_AGE = 7 * 24 * 3600;
const enc = new TextEncoder();

function password(): string | null {
  // Espaces et retours à la ligne en trop (copier-coller) ignorés.
  const p = process.env["ADMIN_PASSWORD"]?.trim();
  return p && p.length >= 12 ? p : null;
}

export const adminConfigured = () => password() !== null;

async function hmac(key: string, data: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Comparaison en temps constant (évite de deviner le mot de passe caractère par caractère). */
function sameString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function checkPassword(candidate: string): Promise<boolean> {
  const p = password();
  if (!p) return false;
  // On compare des empreintes de même longueur, pas les textes eux-mêmes.
  const [a, b] = await Promise.all([hmac("pp-compare", candidate.trim()), hmac("pp-compare", p)]);
  return sameString(a, b);
}

export async function openSession(): Promise<void> {
  const p = password();
  if (!p) return;
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const sig = await hmac(p, `equipe:${exp}`);
  setCookie(COOKIE, `${exp}.${sig}`, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export function closeSession(): void {
  deleteCookie(COOKIE, { path: "/" });
}

export async function isLoggedIn(): Promise<boolean> {
  const p = password();
  const raw = getCookie(COOKIE);
  if (!p || !raw) return false;
  const [expStr, sig] = raw.split(".");
  const exp = Number(expStr);
  if (!sig || !Number.isFinite(exp) || exp < Date.now() / 1000) return false;
  return sameString(sig, await hmac(p, `equipe:${exp}`));
}
