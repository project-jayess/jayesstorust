import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, args: ["probe"], env: { ...process.env, JAYESS_PROCESS_PROBE: "ready" },
});
