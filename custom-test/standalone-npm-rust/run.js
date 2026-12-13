import { runSourceProbe } from "../standalone-compiler/run-source-probe.js";
import { stageNativePackages } from "./stage.js";

await runSourceProbe(import.meta.url, "standalone_npm_rust", stageNativePackages);
