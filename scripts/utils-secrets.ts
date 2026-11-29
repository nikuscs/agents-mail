#!/usr/bin/env bun
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const LINKS = [".infisical.json", ".infisical.yaml"];

const [environment, separator, ...command] = process.argv.slice(2);

if (!environment || separator !== "--" || command.length === 0) {
  console.error("Usage: bun scripts/utils-secrets.ts <dev|prod> -- <command...>");
  process.exit(1);
}

const files = await Promise.all(LINKS.map(async (name) => Bun.file(join(ROOT, name)).exists()));
const linked = files.includes(true) || Boolean(process.env.INFISICAL_PROJECT_ID);

const child = Bun.spawn(linked ? ["infisical", "run", `--env=${environment}`, "--silent", "--", ...command] : command, {
  cwd: ROOT,
  env: linked ? { ...process.env, AGENTS_MAIL_SECRETS: "infisical" } : process.env,
  stdio: ["inherit", "inherit", "inherit"],
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => child.kill(signal));
}

process.exit(await child.exited);
