import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, { scratch: true });
