import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "./build-consumer.js";
import { buildUtilityProbes } from "./build-utility-probes.js";
import { utilityProbes } from "./utility-probes.js";

const requested = [...new Set(process.argv.slice(2))];
const probes = requested.length === 0 ? utilityProbes : requested.map((name) => {
  const probe = utilityProbes.find((item) => item.name === name);
  if (!probe) throw new Error(`Unknown utility probe '${name}'`);
  return probe;
});
const directory = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(directory, { recursive: true });
const work = mkdtempSync(join(directory, "compiler-utilities-"));
const { executablePath } = await buildConsumer(work);
buildUtilityProbes(executablePath, work, { probes, install: true });
