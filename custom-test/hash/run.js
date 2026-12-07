import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, cwd: fileURLToPath(new URL("../../", import.meta.url)),
});
