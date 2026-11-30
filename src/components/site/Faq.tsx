/**
 * Questions fréquentes de l'accueil. Écrites comme les étudiants cherchent sur Google ou demandent à
 * une IA (« quoi faire plus tard », « rencontrer des professionnels »…), pour que Pro'pulse ressorte
 * sur ces recherches. Les mêmes textes alimentent les données structurées FAQPage (voir index.tsx).
 */
import type { Lang } from "@/lib/i18n";
import { useCopy, defineCopy } from "@/lib/i18n";

export type FaqItem = { q: string; a: string };

export const FAQ = defineCopy<{ eyebrow: string; title: string; items: FaqItem[] }>({
  fr: {
    eyebrow: "Questions fréquentes",
    title: "Tu te poses des questions ? Nous aussi, on s'en posait.",
    items: [
      {
        q: "Je ne sais pas quoi faire plus tard : Pro'pulse peut m'aider ?",
        a: "C'est fait pour ça. À chaque cercle, un·e professionnel·le raconte son parcours, ses choix d'études et son vrai quotidien, et tu peux poser toutes tes questions, même celles qu'on n'ose pas poser en entretien. De quoi te faire une idée concrète des métiers avant de choisir.",
      },
      {
        q: "Comment rencontrer des professionnels quand on est étudiant ?",
        a: "En venant à un cercle Pro'pulse : quelques étudiants et un·e pro autour d'une table, dans un café à Paris. Pas besoin de réseau, de CV ni de pitch : c'est une conversation, sans évaluation et sans compétition.",
      },
      {
        q: "Qui peut participer ? Faut-il être étudiant à Assas ?",
        a: "Pro'pulse est un projet d'étudiants pour les étudiants. Il est né dans le Master UNIC (communication) de l'Université Paris-Panthéon-Assas, et les cercles sont ouverts aux étudiants de toutes les écoles et universités, avec une priorité pour les étudiants d'Assas quand les places manquent. Il suffit d'une adresse e-mail étudiante pour demander sa place.",
      },
      {
        q: "Comment s'inscrire à un cercle ?",
        a: "Les places sont limitées pour garder un petit comité. Ouvre la page du cercle dans l'agenda et remplis le formulaire de demande de place. L'équipe lit toutes les demandes et envoie l'adresse exacte aux participants par e-mail.",
      },
      {
        q: "Où et quand ont lieu les cercles ?",
        a: "Environ une fois par mois, en soirée, dans un café ou un bar à Paris. Les dates sont dans l'agenda du site, et la newsletter t'envoie un e-mail à chaque nouveau cercle.",
      },
      {
        q: "De quels métiers et secteurs parle-t-on ?",
        a: "Un secteur ou un parcours différent à chaque cercle : conseil, communication, reconversion… Les parcours atypiques sont les bienvenus : ce sont souvent eux qui rassurent le plus.",
      },
      {
        q: "Je suis professionnel·le : comment participer ?",
        a: "Écris-nous depuis la page À propos. Une soirée, un verre, quelques étudiants curieux : il suffit d'avoir envie de partager ton parcours.",
      },
    ],
  },
  en: {
    eyebrow: "FAQ",
    title: "Got questions? We had them too.",
    items: [
      {
        q: "I don't know what to do later: can Pro'pulse help?",
        a: "That's what it's for. At each circle, a professional shares their path, study choices and real day-to-day work, and you can ask anything, even the questions you wouldn't dare ask in a job interview. It gives you a concrete idea of jobs before you choose.",
      },
      {
        q: "How can students meet professionals?",
        a: "By joining a Pro'pulse circle: a few students and one professional around a table in a Paris café. No network, CV or pitch needed: it's a conversation, with no evaluation and no competition.",
      },
      {
        q: "Who can join? Do I need to study at Assas?",
        a: "Pro'pulse is run by students, for students. It started in the UNIC Master's programme (communication) at Université Paris-Panthéon-Assas, and circles are open to students from every school and university, with priority for Assas students when seats are short. A student email address is all you need to request a seat.",
      },
      {
        q: "How do I sign up for a circle?",
        a: "Seats are limited to keep the group small. Open the circle's page in the events section and fill in the seat request form. The team reads every request and emails the exact address to participants.",
      },
      {
        q: "Where and when do circles take place?",
        a: "About once a month, in the evening, in a café or bar in Paris. Dates are on the events page, and the newsletter emails you about each new circle.",
      },
      {
        q: "Which jobs and sectors are covered?",
        a: "A different sector or path at each circle: consulting, communication, career change… Unconventional paths are welcome: they are often the most reassuring.",
      },
      {
        q: "I'm a professional: how can I take part?",
        a: "Write to us from the About page. One evening, a drink, a few curious students: all it takes is wanting to share your path.",
      },
    ],
  },
});

/** Données structurées FAQPage (Google, et surtout les moteurs de réponse IA). */
export function faqJsonLd(lang: Lang) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: lang === "en" ? "en" : "fr-FR",
    mainEntity: FAQ[lang].items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };
}

/** Questions dépliables (balises <details> : lisibles par Google même fermées). */
export function Faq() {
  const t = useCopy(FAQ);
  return (
    <section aria-labelledby="faq-title" className="bg-brand-mist">
      <div className="container-page max-w-3xl py-16 md:py-24">
        <p className="eyebrow text-brand-ink">{t.eyebrow}</p>
        <h2 id="faq-title" className="mt-4 text-3xl md:text-5xl">
          {t.title}
        </h2>
        <div className="mt-10 divide-y divide-border rounded-2xl bg-brand-white ring-1 ring-border">
          {t.items.map((item) => (
            <details key={item.q} className="group p-5 md:p-6">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-lg font-bold text-brand-blue">
                <h3 className="text-lg">{item.q}</h3>
                <span
                  aria-hidden="true"
                  className="mt-1 shrink-0 text-2xl leading-none transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 leading-relaxed text-brand-ink">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
