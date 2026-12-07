import { runProbe } from "../run-probe.js";
import { createLinkWorkspace } from "./fixture.js";

await runProbe(import.meta.url, 42, { project: true, scratch: true, cwd: createLinkWorkspace() });
