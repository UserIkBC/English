import "server-only";

/** Gemini settings from the environment. The key itself is never returned. */
export function aiConfig(): { configured: boolean; model: string; fallbackModel: string; dailyLimit: number } {
  const limit = Number.parseInt(process.env.AI_DAILY_LIMIT ?? "", 10);
  return {
    configured: Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY),
    model: process.env.GEMINI_MODEL || "gemini-flash-latest",
    fallbackModel: process.env.GEMINI_FALLBACK_MODEL || "gemini-flash-lite-latest",
    dailyLimit: Number.isFinite(limit) && limit > 0 ? limit : 50,
  };
}
