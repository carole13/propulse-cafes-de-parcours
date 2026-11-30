/**
 * Référencement : adresse canonique de chaque page et données structurées (JSON-LD).
 *
 * - `canonical("/agenda")` donne la balise <link rel="canonical"> et le `og:url` de la page,
 *   pour que Google n'indexe qu'une seule adresse (sans ?filtre=…&vue=…).
 * - `jsonLd({...})` produit un <script type="application/ld+json"> lu par Google
 *   (fiche de l'organisation, événements).
 * Quand le site aura son propre nom de domaine, il suffit de changer SITE_URL dans brand.ts.
 */
import {
  BRAND_NAME,
  CONTACT_EMAIL,
  INSTAGRAM_URL,
  SITE_DESCRIPTION,
  SITE_URL,
} from "./brand";

export const absoluteUrl = (path: string) =>
  /^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

/** Lien canonique + og:url d'une page (chemin sans paramètres, ex. "/agenda"). */
export function canonical(path: string) {
  const href = absoluteUrl(path);
  return {
    meta: { property: "og:url", content: href },
    link: { rel: "canonical", href },
  };
}

/** Balise <script type="application/ld+json">. Les « < » sont échappés par sécurité. */
export function jsonLd(data: Record<string, unknown>) {
  return {
    type: "application/ld+json",
    children: JSON.stringify(data).replace(/</g, "\\u003c"),
  };
}

/** Fiche de l'organisation et du site, présente sur toutes les pages. */
export const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organisation`,
      name: BRAND_NAME,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/favicon.png`,
      image: `${SITE_URL}/og-propulse.jpg`,
      description: SITE_DESCRIPTION,
      email: CONTACT_EMAIL,
      sameAs: [INSTAGRAM_URL],
      areaServed: { "@type": "City", name: "Paris" },
      parentOrganization: {
        "@type": "CollegeOrUniversity",
        name: "Université Paris-Panthéon-Assas",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#site`,
      name: BRAND_NAME,
      url: `${SITE_URL}/`,
      inLanguage: "fr-FR",
      publisher: { "@id": `${SITE_URL}/#organisation` },
    },
  ],
};

type CircleForJsonLd = {
  path: string;
  title: string;
  description: string | null;
  start_at: string;
  location: string | null;
  speaker_name: string | null;
  speaker_role: string | null;
  image: string | null;
};

/** Données structurées d'un cercle (type schema.org Event). */
export function circleJsonLd(c: CircleForJsonLd) {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: c.title,
    ...(c.description ? { description: c.description } : {}),
    startDate: c.start_at,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: c.location ?? "Paris",
      address: { "@type": "PostalAddress", addressLocality: "Paris", addressCountry: "FR" },
    },
    image: [absoluteUrl(c.image ?? "/og-propulse.jpg")],
    url: absoluteUrl(c.path),
    organizer: { "@type": "Organization", name: BRAND_NAME, url: `${SITE_URL}/` },
    ...(c.speaker_name
      ? {
          performer: {
            "@type": "Person",
            name: c.speaker_name,
            ...(c.speaker_role ? { jobTitle: c.speaker_role } : {}),
          },
        }
      : {}),
  };
}
