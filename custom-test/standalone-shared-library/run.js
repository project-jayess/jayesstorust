import { copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../standalone-compiler/build-consumer.js";
import { buildLibraryProbe } from "./probe.js";

const temp = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temp, { recursive: true });
const work = mkdtempSync(join(temp, "standalone-library-"));
const { executablePath: compiler } = await buildConsumer(work);
const built = buildLibraryProbe(compiler, work);
const dist = fileURLToPath(new URL("dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
for (const file of [built.host, built.libraryPath, built.headerPath]) {
  copyFileSync(file, join(dist, basename(file)));
}
console.log(`Native host verified the library and printed 42. Run ${join(dist, basename(built.host))}`);
