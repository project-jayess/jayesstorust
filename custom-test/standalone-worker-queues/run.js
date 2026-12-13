import { runSourceProbe } from "../standalone-compiler/run-source-probe.js";

await runSourceProbe(import.meta.url, "standalone_worker_queues");
