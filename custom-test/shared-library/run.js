import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compileFile } from "jayesstorust";

const local = (name) => fileURLToPath(new URL(name, import.meta.url));
const outputRoot = local("../../temp/");
mkdirSync(outputRoot, { recursive: true });
const output = mkdtempSync(join(outputRoot, "run-"));
const { libraryPath, headerPath } = await compileFile(local("./src/library.js"), output, {
  projectKind: "shared-library", exportParameters: {
    setWhen: ["boolean", "number"], useOptional: ["number?", "boolean?"],
    summarize: [{ data: ["number", { enabled: "boolean" }], extra: "number?" }],
    optionalRecord: [{ $nullable: { number: "number", flag: "boolean" } }, "boolean"],
  },
});
const host = join(output, process.platform === "win32" ? "host.exe" : "host");
execFileSync("rustc", ["--edition", "2021", local("./src/host.rs"), "-o", host], { stdio: "inherit" });
execFileSync(host, [libraryPath], { stdio: "inherit" });
const dist = local("./dist/");
mkdirSync(dist, { recursive: true });
const hostCopy = join(dist, basename(host));
const libraryCopy = join(dist, basename(libraryPath));
copyFileSync(host, hostCopy);
copyFileSync(libraryPath, libraryCopy);
copyFileSync(headerPath, join(dist, basename(headerPath)));
console.log(`Host executable at ${hostCopy}`);
console.log(`Shared library at ${libraryCopy} (verified multiply(6, 7) returns 42).`);
console.log(`C header at ${join(dist, basename(headerPath))}`);
