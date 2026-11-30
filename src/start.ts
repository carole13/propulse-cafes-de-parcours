import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

// Le site n'a pas de connexion d'utilisateur Supabase (l'espace équipe a son propre cookie).
// L'attacheur d'authentification Supabase (src/integrations/supabase/auth-attacher.ts) a donc été
// retiré : il envoyait toute la bibliothèque Supabase au navigateur (environ 50 Ko compressés) et
// ajoutait une attente avant chaque appel au serveur. À remettre seulement si l'on ajoute un jour
// des comptes utilisateurs : functionMiddleware: [attachSupabaseAuth].
export const startInstance = createStart(() => ({
  requestMiddleware: [errorMiddleware, csrfMiddleware],
}));
