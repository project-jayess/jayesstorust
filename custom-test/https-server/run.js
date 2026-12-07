import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const args = ["server", "server-key", "ca"].map((file) =>
  fileURLToPath(new URL(`../https-client/fixtures/${file}.pem`, import.meta.url)));
await runProbe(import.meta.url, 42, { args, project: true, scratch: true });
