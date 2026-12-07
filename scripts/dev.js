import { watchProject } from "../src/dev/run.js";

const [entry, root = "."] = process.argv.slice(2);
if (!entry) {
  console.error("Usage: npm run dev -- <entry-file> [project-directory]");
  process.exitCode = 1;
} else {
  const stop = watchProject(entry, root);
  for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, stop);
}
