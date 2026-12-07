import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true,
  env: { ...process.env, JAYESS_TERMINAL_PROBE: "configured", COLUMNS: "80", LINES: "24" },
});
