import { runProbe } from "../run-probe.js";
import { withTlsServer } from "./with-server.js";

await withTlsServer((args) => runProbe(import.meta.url, 42, { args, project: true, scratch: true }));
