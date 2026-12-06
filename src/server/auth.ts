import "server-only";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { pool } from "./db";
import { signupAllowed } from "./signup";

export const authOptions = {
  database: pool,
  emailAndPassword: { enabled: true, minPasswordLength: 8, autoSignIn: true },
  session: { expiresIn: 60 * 60 * 24 * 90, updateAge: 60 * 60 * 24 },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const { rows } = await pool.query<{ n: number }>('select count(*)::int as n from "user"');
          if (!signupAllowed(rows[0].n)) {
            throw new APIError("FORBIDDEN", { message: "This app already has its account. Please sign in." });
          }
          return { data: user };
        },
      },
    },
  },
  plugins: [nextCookies()],
} satisfies BetterAuthOptions;

export const auth = betterAuth(authOptions);
