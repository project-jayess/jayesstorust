import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execute = promisify(execFile);
const temporary = fileURLToPath(new URL("../../temp/", import.meta.url));

export async function verifyCef(executable) {
  const directory = mkdtempSync(join(temporary, "cef-ready-"));
  const ready = join(directory, "ready.txt");
  const stop = join(directory, "stop.txt");
  const env = { ...process.env, JAYESS_CEF_PROBE_READY: ready, JAYESS_CEF_PROBE_STOP: stop };
  const child = spawn(executable, [], { stdio: ["ignore", "inherit", "inherit"], env, windowsHide: true });
  const exit = once(child, "close");
  try {
    let message = "";
    for (let attempt = 0; attempt < 150 && child.exitCode === null; attempt++) {
      if (existsSync(ready)) message = readFileSync(ready, "utf8");
      if (message === "Hello, CEF!") break;
      await setTimeout(100);
    }
    assert.equal(message, "Hello, CEF!", "The packaged page should finish a native request");
    if (process.platform === "win32") {
      const script = fileURLToPath(new URL("renderer-integrity.ps1", import.meta.url));
      const { stdout } = await execute("powershell.exe", ["-NoProfile", "-File", script, "-BrowserPid", String(child.pid)],
        { windowsHide: true, timeout: 10000 });
      console.log(stdout.trim());
    }
    writeFileSync(stop, "", { flag: "wx" });
    const [status] = await Promise.race([exit, setTimeout(10000, [], { ref: false })]);
    assert.equal(status, 0);
  } finally {
    if (child.exitCode === null) child.kill();
    await exit;
  }
}
