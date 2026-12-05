// Genera BETTER_AUTH_SECRET al azar y lo guarda en Vercel (producción).
// El valor nunca se muestra. Uso: node scripts/set-auth-secret.mjs
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";

const vercel = process.platform === "win32" ? "vercel.cmd" : "vercel";
const secret = randomBytes(32).toString("base64url");

for (const target of ["production"]) {
  const r = spawnSync(vercel, ["env", "add", "BETTER_AUTH_SECRET", target, "--force"], {
    input: secret,
    stdio: ["pipe", "inherit", "inherit"],
    shell: process.platform === "win32",
  });
  if (r.status !== 0) {
    console.error(`No se pudo guardar en ${target}`);
    process.exit(1);
  }
}

console.log("BETTER_AUTH_SECRET guardado en producción. Para probar en local, define BETTER_AUTH_SECRET en tu terminal.");
