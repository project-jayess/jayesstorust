import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true,
  scratch: true,
  env: {
    ...process.env, JAYESS_OS_PROBE: "configured",
    USERPROFILE: "", HOME: "jayess-home",
    HOSTNAME: "", COMPUTERNAME: "jayess-host",
  },
});
