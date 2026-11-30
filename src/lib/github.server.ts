/**
 * Lecture / écriture de fichiers du dépôt GitHub, pour l'espace équipe.
 *
 * Secret Lovable GITHUB_TOKEN : un jeton « fine-grained » limité au dépôt du site, avec la
 * permission Contents en lecture et écriture. Chaque ajout crée un commit sur main, que Lovable
 * reçoit tout seul ; il reste à cliquer sur Publier dans Lovable pour la mise en ligne.
 */
import { GITHUB_REPO } from "./brand";

const API = `https://api.github.com/repos/${GITHUB_REPO}/contents/`;

// Espaces ou retours à la ligne copiés avec le jeton : ignorés (sinon GitHub répond 401).
const token = () => process.env["GITHUB_TOKEN"]?.trim() ?? "";

export const githubConfigured = () => Boolean(token());

function headers() {
  return {
    Authorization: `Bearer ${token()}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "propulse-site",
  };
}

const toBase64 = (bytes: Uint8Array) => {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const fromBase64 = (b64: string) => Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0));

export class GithubError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** Contenu texte d'un fichier et son identifiant de version (sha), ou null s'il n'existe pas. */
export async function readFile(path: string): Promise<{ text: string; sha: string } | null> {
  const res = await fetch(`${API}${path}?ref=main`, { headers: headers() });
  if (res.status === 404) return null;
  if (!res.ok) throw new GithubError(`Lecture de ${path} impossible`, res.status);
  const json = (await res.json()) as { content: string; sha: string };
  return { text: new TextDecoder().decode(fromBase64(json.content)), sha: json.sha };
}

/** Crée ou remplace un fichier (texte ou octets) par un commit sur main. */
export async function writeFile(
  path: string,
  content: string | Uint8Array,
  message: string,
  sha?: string,
): Promise<void> {
  const bytes = typeof content === "string" ? new TextEncoder().encode(content) : content;
  const res = await fetch(`${API}${path}`, {
    method: "PUT",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify({ message, content: toBase64(bytes), branch: "main", ...(sha ? { sha } : {}) }),
  });
  if (!res.ok) throw new GithubError(`Écriture de ${path} impossible`, res.status);
}
