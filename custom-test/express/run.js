import { copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { compileFile } from "jayesstorust";
import { stagePublic, verifyExpress } from "./probe.js";

const temporary = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temporary, { recursive: true });
const output = mkdtempSync(join(temporary, "express-"));
const source = fileURLToPath(new URL("./src/main.js", import.meta.url));
const { executablePath } = await compileFile(source, output);
await verifyExpress(executablePath);
const dist = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
const executable = join(dist, process.platform === "win32" ? "express-demo.exe" : "express-demo");
copyFileSync(executablePath, executable);
stagePublic(executable);
console.log(`Express demo verified at ${executable}`);
console.log("Run it and open http://127.0.0.1:3000/");
