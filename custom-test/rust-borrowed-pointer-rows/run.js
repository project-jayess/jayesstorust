import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const cargoManifest = fileURLToPath(new URL("Cargo.toml", import.meta.url));
await runProbe(import.meta.url, 42, { project: true, scratch: true, options: { cargoManifest } });
