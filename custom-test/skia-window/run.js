import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const native = fileURLToPath(new URL("./native/", import.meta.url));
const options = { rustCrates: { "jayess-skia-window-probe": { path: native, functions: { show_scene: 0 } } } };
await runProbe(import.meta.url, 42, { project: true, options, args: ["--smoke"] });
