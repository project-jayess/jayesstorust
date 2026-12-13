import { runSourceProbe } from "../standalone-compiler/run-source-probe.js";

await runSourceProbe(import.meta.url, "standalone_template_literals", undefined, "answer: 42");
