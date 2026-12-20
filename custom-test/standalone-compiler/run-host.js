import { copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "./build-consumer.js";
import { buildUtilityProbes } from "./build-utility-probes.js";
import { hostProbes } from "./host-probes.js";
import { stagePackedLibrary } from "./pack-library.js";

const requested = [...new Set(process.argv.slice(2).filter((name) => name !== "--packed"))];
const probes = requested.length === 0 ? hostProbes : requested.map((name) => {
  const probe = hostProbes.find((item) => (item.label ?? item.name) === name);
  if (!probe) throw new Error(`Unknown host probe '${name}'`);
  return probe;
});
const directory = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(directory, { recursive: true });
const work = mkdtempSync(join(directory, "compiler-host-"));
if (probes.some(({ name }) => name === "hash")) {
  const fixture = join(work, "custom-test", "hash", "fixtures");
  mkdirSync(fixture, { recursive: true });
  copyFileSync(new URL("../hash/fixtures/input.txt", import.meta.url), join(fixture, "input.txt"));
}
const { executablePath } = await buildConsumer(work, process.argv.includes("--packed") ? stagePackedLibrary : undefined);
buildUtilityProbes(executablePath, work, { probes, install: true, description: "host" });
