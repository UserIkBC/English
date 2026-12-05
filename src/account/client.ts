"use client";

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

/** Traduce los errores de Better Auth a mensajes en español. */
export function authErrorMessage(code: string | undefined, fallback?: string): string {
  switch (code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "El email o la contraseña no son correctos.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "Ya existe una cuenta con ese email. Inicia sesión.";
    case "PASSWORD_TOO_SHORT":
      return "La contraseña debe tener al menos 8 caracteres.";
    case "INVALID_EMAIL":
      return "Ese email no parece válido.";
    default:
      return fallback && /[áéíóúñ]/i.test(fallback) ? fallback : "No se ha podido completar. Inténtalo de nuevo.";
  }
}
