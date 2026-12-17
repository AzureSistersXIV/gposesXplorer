import fs from "node:fs";
import path from "node:path";

const envFile = process.argv[2];
if (!envFile) {
  throw new Error("Usage: node scripts/use-config.js <env-file>");
}

const envPath = path.resolve(envFile);
const env = Object.create(null);

for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;

  const separator = trimmed.indexOf("=");
  if (separator === -1) continue;

  const key = trimmed.slice(0, separator).trim();
  let value = trimmed.slice(separator + 1).trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  env[key] = value;
}

const host = env.API_HOST;
if (!host) {
  throw new Error(`API_HOST is missing from ${envFile}`);
}

const configPath = path.resolve("assets/js/config.js");
fs.writeFileSync(configPath, `export const host = ${JSON.stringify(host)};\n`);
console.log(`Generated ${configPath} from ${envFile}`);
