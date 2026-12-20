// Gale Harbor hand-in program: copy game/ and screenshots/ to the output
// directory and write dossier.json with the kit's buildDossier. Runs twice
// in the grader and must produce identical bytes, so it reads no clock,
// no randomness and no network — only the repository beside it.
import { cpSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) {
    console.error(`gale-harbor: missing ${name}/ beside main.ts`);
    process.exitCode = 1;
    return;
  }
  cpSync(from, join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree("game");
copyTree("screenshots");

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(`gale-harbor: dossier.json written (${dossier.length} bytes)`);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`gale-harbor: dossier refused: ${error.message}`);
  } else {
    console.error(`gale-harbor: ${(error as Error).message}`);
  }
  process.exitCode = 1;
}
