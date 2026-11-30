import { describe, expect, it } from "vitest";
import { newsletterSchema, registrationSchema, ACADEMIC_EMAIL_MESSAGE } from "./validation";

const base = {
  eventId: "8b1f7c1e-5d6a-4b9e-9f2a-1c3d4e5f6a7b",
  firstName: "Léa",
  lastName: "Martin",
  email: "lea.martin@etu.univ-paris.fr",
  phone: "06 12 34 56 78",
  motivation: "J'aimerais découvrir ce secteur.",
  consent: true as const,
  turnstileToken: "tok",
};

describe("registration rules", () => {
  it("accepts an academic email", () => {
    expect(registrationSchema.safeParse(base).success).toBe(true);
  });

  it.each(["x@gmail.com", "x@hotmail.fr", "x@wanadoo.fr", "X@Yahoo.FR"])(
    "refuses personal domain %s with the student message",
    (email) => {
      const r = registrationSchema.safeParse({ ...base, email });
      expect(r.success).toBe(false);
      if (!r.success) expect(r.error.issues[0]?.message).toBe(ACADEMIC_EMAIL_MESSAGE);
    },
  );

  it("limits motivation to 500 characters", () => {
    expect(registrationSchema.safeParse({ ...base, motivation: "a".repeat(501) }).success).toBe(false);
  });

  it("limits questions to 1000 characters and keeps them optional", () => {
    expect(registrationSchema.safeParse({ ...base, questions: "a".repeat(1001) }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...base, questions: undefined }).success).toBe(true);
  });

  it("requires consent", () => {
    expect(registrationSchema.safeParse({ ...base, consent: false }).success).toBe(false);
  });

  it("accepts a circle from the file (cercle-…) and refuses other ids", () => {
    expect(registrationSchema.safeParse({ ...base, eventId: "cercle-com-2026-12" }).success).toBe(true);
    expect(registrationSchema.safeParse({ ...base, eventId: "../hack" }).success).toBe(false);
  });

  it.each(["x@me.com", "x@proton.me", "x@live.com", "X@GMAIL.COM"])("refuses personal address %s", (email) => {
    expect(registrationSchema.safeParse({ ...base, email }).success).toBe(false);
  });

  it("accepts French and international phone numbers and normalises them", () => {
    for (const phone of ["06 12 34 56 78", "07.12.34.56.78", "+33 6 12 34 56 78", "+44 7911 123456"]) {
      const r = registrationSchema.safeParse({ ...base, phone });
      expect(r.success).toBe(true);
    }
    const r = registrationSchema.safeParse({ ...base, phone: "06 12 34 56 78" });
    if (r.success) expect(r.data.phone).toBe("0612345678");
  });

  it("refuses a missing or invalid phone number", () => {
    for (const phone of ["", "1234", "06 12 34", "abcdefghij", "00 12 34 56 78"]) {
      expect(registrationSchema.safeParse({ ...base, phone }).success).toBe(false);
    }
  });

  it("explains that an email address has no accents", () => {
    const r = registrationSchema.safeParse({ ...base, email: "carole.guinard@assas-université.org" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]?.message).toContain("accent");
    expect(registrationSchema.safeParse({ ...base, email: "carole.guinard@assas-universite.org" }).success).toBe(true);
  });

  it("newsletter: any valid address, first name and consent required", () => {
    const ok = { firstName: "Léa", email: "Lea@Gmail.com", consent: true as const, turnstileToken: "tok" };
    const r = newsletterSchema.safeParse(ok);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("lea@gmail.com");
    expect(newsletterSchema.safeParse({ ...ok, consent: false }).success).toBe(false);
    expect(newsletterSchema.safeParse({ ...ok, email: "pas-un-mail" }).success).toBe(false);
    expect(newsletterSchema.safeParse({ ...ok, firstName: "  " }).success).toBe(false);
  });
});
