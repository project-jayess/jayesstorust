import { runSourceProbe } from "../standalone-compiler/run-source-probe.js";
import { schemaErrors } from "./expected-errors.js";

await runSourceProbe(import.meta.url, "schema_validation_standalone", undefined, schemaErrors.join("\n"), { exitStatus: 0 });
