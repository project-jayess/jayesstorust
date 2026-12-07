import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 0, { project: true, scratch: true });
