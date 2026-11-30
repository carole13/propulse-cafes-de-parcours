import { z } from "zod";
import type { Lang } from "./i18n";

/**
 * Messageries personnelles refusées pour l'inscription à un cercle : on demande l'adresse
 * fournie par l'école ou l'université, qui montre que la personne est étudiante.
 */
export const PERSONAL_EMAIL_DOMAINS = [
  "gmail.com",
  "googlemail.com",
  "hotmail.com",
  "hotmail.fr",
  "hotmail.co.uk",
  "outlook.com",
  "outlook.fr",
  "live.com",
  "live.fr",
  "msn.com",
  "yahoo.com",
  "yahoo.fr",
  "ymail.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "aol.fr",
  "proton.me",
  "protonmail.com",
  "pm.me",
  "gmx.fr",
  "gmx.com",
  "gmx.de",
  "yandex.com",
  "mail.com",
  "orange.fr",
  "wanadoo.fr",
  "free.fr",
  "sfr.fr",
  "neuf.fr",
  "laposte.net",
  "bbox.fr",
];

export const ACADEMIC_EMAIL_MESSAGE =
  "Gmail, iCloud, Outlook, Yahoo… sont des adresses personnelles. Utilise l'adresse donnée par ton école ou ton université : elle nous permet de vérifier que tu es étudiant·e.";
export const ACADEMIC_EMAIL_MESSAGE_EN =
  "Gmail, iCloud, Outlook, Yahoo… are personal addresses. Please use the address given by your school or university: it lets us check that you are a student.";

export function isPersonalEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split("@").pop() ?? "";
  return PERSONAL_EMAIL_DOMAINS.includes(domain);
}

/** Messages d'erreur des formulaires, dans les deux langues. */
const MSG = {
  fr: {
    firstName: "Ton prénom est requis.",
    lastName: "Ton nom est requis.",
    email: "Ton email est requis.",
    phone: "Ton numéro de téléphone est requis.",
    phoneInvalid: "Ce numéro n'est pas valide (ex. 06 12 34 56 78 ou +33 6 12 34 56 78).",
    emailInvalid: "Cette adresse email n'est pas valide.",
    emailAccent:
      "Une adresse e-mail ne contient pas d'accent ni d'espace : vérifie la partie après le @ (ex. assas-universite.org, sans « é »).",
    academic: ACADEMIC_EMAIL_MESSAGE,
    motivation: "Dis-nous en quelques mots pourquoi ce cercle t'intéresse.",
    max: (n: number) => `${n} caractères maximum.`,
    consent: "Ton accord est nécessaire pour t'inscrire.",
    newsletterConsent: "Coche la case pour recevoir la newsletter.",
    captcha: "La vérification anti-robot n'est pas encore terminée : attends quelques secondes, puis renvoie.",
    name: "Votre nom est requis.",
    proEmail: "Votre email est requis.",
    companyRole: "Votre entreprise / poste est requis.",
    message: "Votre message est requis.",
  },
  en: {
    firstName: "Please enter your first name.",
    lastName: "Please enter your last name.",
    email: "Please enter your email.",
    phone: "Please enter your phone number.",
    phoneInvalid: "This number is not valid (e.g. 06 12 34 56 78 or +33 6 12 34 56 78).",
    emailInvalid: "This email address is not valid.",
    emailAccent:
      "Email addresses contain no accents or spaces: check the part after the @ (e.g. assas-universite.org, without « é »).",
    academic: ACADEMIC_EMAIL_MESSAGE_EN,
    motivation: "Tell us in a few words why this circle interests you.",
    max: (n: number) => `${n} characters maximum.`,
    consent: "We need your consent to register you.",
    newsletterConsent: "Tick the box to receive the newsletter.",
    captcha: "The anti-bot check isn't finished yet: wait a few seconds, then send again.",
    name: "Please enter your name.",
    proEmail: "Please enter your email.",
    companyRole: "Please enter your company / position.",
    message: "Please enter a message.",
  },
};

/** Schéma partagé : formulaire (client, dans la langue du site) ET fonction serveur (français). */
export function makeRegistrationSchema(lang: Lang = "fr") {
  const m = MSG[lang];
  return z.object({
    // Cercle de la base (UUID) ou du fichier src/data/cercles.json (« cercle-… »).
    eventId: z.union([z.string().uuid(), z.string().regex(/^cercle-[a-z0-9-]+$/)]),
    firstName: z.string().trim().min(1, m.firstName).max(80),
    lastName: z.string().trim().min(1, m.lastName).max(80),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, m.email)
      .max(255)
      // Accent ou espace (ex. « université ») : message clair avant le message général.
      .regex(/^[\x21-\x7E]*$/, m.emailAccent)
      .email(m.emailInvalid)
      .refine((v) => !isPersonalEmail(v), m.academic),
    // Numéro français (06…, 07…, 01…) ou international (+…) ; espaces, points et tirets acceptés.
    phone: z
      .string()
      .trim()
      .min(1, m.phone)
      .max(25)
      .transform((v) => v.replace(/[\s.\-()]/g, ""))
      .refine((v) => /^(0[1-9]\d{8}|\+[1-9]\d{7,14})$/.test(v), m.phoneInvalid),
    motivation: z.string().trim().min(1, m.motivation).max(500, m.max(500)),
    questions: z.string().trim().max(1000, m.max(1000)).optional().default(""),
    consent: z.literal(true, { errorMap: () => ({ message: m.consent }) }),
    turnstileToken: z.string().min(1, m.captcha),
  });
}
export const registrationSchema = makeRegistrationSchema("fr");
export type RegistrationInput = z.infer<typeof registrationSchema>;

export function makeContactSchema(lang: Lang = "fr") {
  const m = MSG[lang];
  return z.object({
    name: z.string().trim().min(1, m.name).max(120),
    email: z.string().trim().toLowerCase().min(1, m.proEmail).max(255).email(m.emailInvalid),
    companyRole: z.string().trim().min(1, m.companyRole).max(160),
    message: z.string().trim().min(1, m.message).max(2000, m.max(2000)),
    turnstileToken: z.string().min(1, m.captcha),
  });
}
export const contactSchema = makeContactSchema("fr");
export type ContactInput = z.infer<typeof contactSchema>;

/** Inscription à la newsletter : toute adresse valide (pas seulement universitaire). */
export function makeNewsletterSchema(lang: Lang = "fr") {
  const m = MSG[lang];
  return z.object({
    firstName: z.string().trim().min(1, m.firstName).max(80, m.max(80)),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, m.email)
      .max(255)
      .regex(/^[\x21-\x7E]*$/, m.emailAccent)
      .email(m.emailInvalid),
    lang: z.enum(["fr", "en"]).default("fr"),
    consent: z.literal(true, { errorMap: () => ({ message: m.newsletterConsent }) }),
    turnstileToken: z.string().min(1, m.captcha),
  });
}
export const newsletterSchema = makeNewsletterSchema("fr");
