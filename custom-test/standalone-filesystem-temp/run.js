import { runSourceProbe } from "../standalone-compiler/run-source-probe.js";

await runSourceProbe(import.meta.url, "standalone_filesystem_temp", undefined, "42", { useTemporaryDirectory: true });
