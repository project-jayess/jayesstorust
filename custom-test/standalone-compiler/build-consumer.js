import { copyFileSync } from "node:fs";
import { join } from "node:path";
import { compileFile } from "jayesstorust";
import { stageLibrary } from "./stage-library.js";

export async function buildConsumer(work, stage = stageLibrary) {
  stage(work);
  const entry = join(work, "compiler-app.js");
  copyFileSync(new URL("src/compiler-app.js", import.meta.url), entry);
  return compileFile(entry, join(work, "consumer"));
}
