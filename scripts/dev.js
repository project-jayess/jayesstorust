import { parseArgs } from "node:util";
import { watchProject } from "../src/dev/run.js";

try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      include: { type: "string", multiple: true },
      exclude: { type: "string", multiple: true },
    },
  });
  const [entry, root = "."] = positionals;
  if (!entry || positionals.length > 2) {
    throw new Error("Usage: npm run dev -- <entry-file> [project-directory] [--include <directory>] [--exclude <directory>]");
  }
  const stop = watchProject(entry, root, { watch: values });
  for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, stop);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
