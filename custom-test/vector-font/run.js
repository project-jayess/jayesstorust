import { findVectorFont } from "./fixture.js";
import { runProbe } from "../run-probe.js";

const path = process.argv[2] ?? findVectorFont();
if (!path) throw new Error("Pass a path to a TTF or OTF font.");
await runProbe(import.meta.url, 42, { project: true, scratch: true, args: [path] });
