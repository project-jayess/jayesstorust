import { runLibraryProbe } from "../run-library-probe.js";
import { options } from "./options.js";

await runLibraryProbe(import.meta.url, options);
