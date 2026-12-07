import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { dirname } from "node:path";
import { test } from "node:test";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = (message, wait = false) => `import { print, readLine } from "jayess:console";
  function main() { print("${message}"); ${wait ? 'readLine(); print("original survives");' : ""} return 0; }`;

test("dev mode rebuilds after edits and recovers from invalid source", { skip: !cargoAvailable, timeout: 45000 }, async (t) => {
  const { entry, write } = fixture(t, source("original build", true));
  const runner = spawn(process.execPath, ["scripts/dev.js", entry, dirname(entry)], {
    stdio: ["pipe", "pipe", "pipe"],
  });
  const closed = once(runner, "close");
  const transcript = [];
  let deadline;
  const phase = new Promise((resolve, reject) => {
    deadline = setTimeout(() => reject(new Error(transcript.join(""))), 35000);
    runner.on("error", reject);
    runner.on("exit", (code) => reject(new Error(`Dev runner exited with ${code}\n${transcript.join("")}`)));
    let original = false;
    let failed = false;
    let survived = false;
    function collect(chunk) {
      transcript.push(String(chunk));
      const combined = transcript.join("");
      if (combined.includes("Cargo build failed")) reject(new Error(combined));
      if (!original && combined.includes("original build")) {
        original = true;
        write("entry.js", "const broken = ;");
      } else if (original && !failed && combined.includes("Expected an expression")) {
        failed = true;
        runner.stdin.write("\n");
      } else if (failed && !survived && combined.includes("original survives")) {
        survived = true;
        write("entry.js", source("replacement build"));
      } else if (survived && /replacement build[\s\S]*\[jayess\] Exited/u.test(combined)) {
        resolve();
      }
    }
    runner.stdout.on("data", collect);
    runner.stderr.on("data", collect);
  });
  try {
    await phase;
  } finally {
    clearTimeout(deadline);
    runner.stdin.end();
    runner.kill();
    await closed;
  }
  assert.match(transcript.join(""), /original build[\s\S]*Expected an expression[\s\S]*original survives[\s\S]*replacement build/u);
});
