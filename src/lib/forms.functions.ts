/**
 * Form submissions. These server functions are the ONLY path that writes
 * registrations and contact messages: tables have no public insert policy.
 * Each call verifies the Cloudflare Turnstile token server-side first.
 */
import { createServerFn } from "@tanstack/react-start";
import { contactSchema, newsletterSchema, registrationSchema, type RegistrationInput } from "./validation";
import { findFileCircle, isFileCircleId, sheetTabName } from "./circles-file";

/** Le `code` permet au formulaire d'afficher le message dans la langue du site. */
export type FormErrorCode = "full" | "past" | "duplicate" | "captcha" | "notfound" | "error";
type Result = { ok: true } | { ok: false; error: string; code: FormErrorCode };

async function verifyTurnstile(token: string): Promise<boolean> {
  const secret = process.env["TURNSTILE_SECRET_KEY"];
  if (!secret) {
    console.error("TURNSTILE_SECRET_KEY is not configured");
    return false;
  }
  const body = new URLSearchParams({ secret, response: token });
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch (e) {
    console.error("Turnstile verify failed", e);
    return false;
  }
}

export const registerToCircle = createServerFn({ method: "POST" })
  .inputValidator((d) => registrationSchema.parse(d))
  .handler(async ({ data }): Promise<Result> => {
    if (!(await verifyTurnstile(data.turnstileToken))) {
      return { ok: false, code: "captcha", error: "La vérification anti-robot a échoué. Merci de réessayer." };
    }
    // Cercle du fichier src/data/cercles.json : la demande va dans le Google Sheet de l'équipe.
    if (isFileCircleId(data.eventId)) return requestFileCircleSeat(data);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: event } = await supabaseAdmin
      .from("events")
      .select("id,type,start_at,capacity,published")
      .eq("id", data.eventId)
      .maybeSingle();
    if (!event || !event.published || event.type !== "propulse") {
      return { ok: false, code: "notfound", error: "Ce cercle est introuvable." };
    }
    if (new Date(event.start_at).getTime() < Date.now()) {
      return { ok: false, code: "past", error: "Ce cercle a déjà eu lieu." };
    }
    if (event.capacity !== null) {
      const { count } = await supabaseAdmin
        .from("registrations")
        .select("id", { count: "exact", head: true })
        .eq("event_id", event.id);
      if ((count ?? 0) >= event.capacity) {
        return { ok: false, code: "full", error: "Ce cercle est complet. Le prochain sera annoncé sur notre Instagram." };
      }
    }

    const { error } = await supabaseAdmin.from("registrations").insert({
      event_id: event.id,
      first_name: data.firstName,
      last_name: data.lastName,
      email: data.email,
      motivation: data.motivation,
      questions: data.questions || null,
      consent: data.consent,
    });
    if (error) {
      if (error.code === "23505") {
        return { ok: false, code: "duplicate", error: "Tu es déjà inscrit·e à ce cercle avec cette adresse email." };
      }
      console.error("registration insert", error);
      return { ok: false, code: "error", error: "Oups, l'inscription n'a pas pu être enregistrée. Réessaie dans un instant." };
    }
    const { notifyTeam } = await import("./notify.server");
    await notifyTeam({
      subject: `Nouvelle inscription : ${data.firstName} ${data.lastName}`,
      replyTo: data.email,
      lines: [
        "Nouvelle inscription à un cercle Pro'pulse.",
        "",
        `Nom : ${data.firstName} ${data.lastName}`,
        `Email : ${data.email}`,
        "",
        "Pourquoi ce cercle l'intéresse :",
        data.motivation,
        ...(data.questions ? ["", "Questions pour l'intervenant·e :", data.questions] : []),
      ],
    });
    return { ok: true };
  });

/** Demande de place pour un cercle du fichier : un onglet par cercle dans le Google Sheet. */
async function requestFileCircleSeat(data: RegistrationInput): Promise<Result> {
  const circle = findFileCircle(data.eventId);
  if (!circle || circle.registration !== "sheet") {
    return { ok: false, code: "notfound", error: "Ce cercle est introuvable." };
  }
  if (new Date(circle.start_at).getTime() < Date.now()) {
    return { ok: false, code: "past", error: "Ce cercle a déjà eu lieu." };
  }
  const { appendToSheet, forgetCount } = await import("./sheets.server");
  const tab = sheetTabName(circle);
  const saved = await appendToSheet({
    tab,
    ...(circle.capacity ? { capacity: circle.capacity } : {}),
    eventTitle: circle.title,
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    phone: data.phone,
    motivation: data.motivation,
    questions: data.questions,
  });
  if (!saved.ok) {
    if (saved.code === "duplicate") {
      return { ok: false, code: "duplicate", error: "Tu as déjà demandé ta place pour ce cercle avec cette adresse email." };
    }
    if (saved.code === "full") {
      return { ok: false, code: "full", error: "Ce cercle est complet. Le prochain sera annoncé sur notre Instagram." };
    }
    return { ok: false, code: "error", error: "Oups, ta demande n'a pas pu être enregistrée. Réessaie dans un instant." };
  }
  forgetCount(tab);
  const { notifyTeam } = await import("./notify.server");
  await notifyTeam({
    subject: `Demande de place : ${data.firstName} ${data.lastName} (${circle.title})`,
    replyTo: data.email,
    lines: [
      `Nouvelle demande de place pour le cercle « ${circle.title} ».`,
      "Elle est aussi rangée dans le Google Sheet des réponses.",
      "",
      `Nom : ${data.firstName} ${data.lastName}`,
      `Email : ${data.email}`,
      `Téléphone : ${data.phone}`,
      "",
      "Pourquoi ce cercle l'intéresse :",
      data.motivation,
      ...(data.questions ? ["", "Question pour l'intervenant·e :", data.questions] : []),
    ],
  });
  return { ok: true };
}

export const sendContactMessage = createServerFn({ method: "POST" })
  .inputValidator((d) => contactSchema.parse(d))
  .handler(async ({ data }): Promise<Result> => {
    if (!(await verifyTurnstile(data.turnstileToken))) {
      return { ok: false, code: "captcha", error: "La vérification anti-robot a échoué. Merci de réessayer." };
    }
    // Le message est rangé dans le Google Sheet de l'équipe (onglet « Messages des pros »).
    // Tant que le Sheet n'est pas branché, il reste enregistré dans la base Lovable, comme avant.
    const sheets = await import("./sheets.server");
    if (sheets.sheetConfigured()) {
      const saved = await sheets.appendToSheet({
        kind: "contact",
        name: data.name,
        email: data.email,
        companyRole: data.companyRole,
        message: data.message,
      });
      if (!saved.ok) {
        return { ok: false, code: "error", error: "Oups, le message n'a pas pu être envoyé. Réessayez dans un instant." };
      }
    } else {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin.from("contact_messages").insert({
        name: data.name,
        email: data.email,
        company_role: data.companyRole,
        message: data.message,
      });
      if (error) {
        console.error("contact insert", error);
        return { ok: false, code: "error", error: "Oups, le message n'a pas pu être envoyé. Réessayez dans un instant." };
      }
    }
    const { notifyTeam } = await import("./notify.server");
    await notifyTeam({
      subject: `Nouveau message pro : ${data.name} (${data.companyRole})`,
      replyTo: data.email,
      lines: [
        "Nouveau message reçu via le formulaire « Vous êtes pro ? » du site Pro'pulse.",
        "",
        `Nom : ${data.name}`,
        `Email : ${data.email}`,
        `Entreprise / poste : ${data.companyRole}`,
        "",
        "Message :",
        data.message,
        "",
        "Répondre à cet e-mail écrit directement à cette personne.",
      ],
    });
    return { ok: true };
  });

/** Inscription à la newsletter : rangée dans le tableur « newsletter » du compte Pro'pulse. */
export const subscribeNewsletter = createServerFn({ method: "POST" })
  .inputValidator((d) => newsletterSchema.parse(d))
  .handler(async ({ data }): Promise<Result> => {
    if (!(await verifyTurnstile(data.turnstileToken))) {
      return { ok: false, code: "captcha", error: "La vérification anti-robot a échoué. Merci de réessayer." };
    }
    const { callNewsletter } = await import("./newsletter.server");
    const res = await callNewsletter({
      action: "subscribe",
      email: data.email,
      firstName: data.firstName,
      lang: data.lang,
    });
    if (res.ok !== true) {
      console.error("Newsletter : inscription refusée", res);
      return { ok: false, code: "error", error: "Oups, l'inscription n'a pas pu être enregistrée. Réessaie dans un instant." };
    }
    return { ok: true };
  });
