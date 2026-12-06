"use client";

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

/** Traduce los errores de Better Auth a mensajes en español. */
export function authErrorMessage(code: string | undefined, fallback?: string): string {
  switch (code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "The email or password is incorrect.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with that email already exists. Sign in instead.";
    case "PASSWORD_TOO_SHORT":
      return "Your password must be at least 8 characters long.";
    case "INVALID_EMAIL":
      return "That email does not look valid.";
    default:
      return fallback || "Something went wrong. Please try again.";
  }
}
