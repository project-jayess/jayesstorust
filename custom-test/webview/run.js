import { fork } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";
import { stageWebView } from "./stage.js";

const temp = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temp, { recursive: true });
const entry = stageWebView(mkdtempSync(join(temp, "webview-")));
const fixture = fork(fileURLToPath(new URL("localhost.js", import.meta.url)), { execArgv: [] });
try {
  const [url] = await Promise.race([
    once(fixture, "message"),
    once(fixture, "exit").then(([code]) => { throw new Error(`WebView fixture exited with status ${code}`); }),
  ]);
  const suffix = process.platform === "win32" ? ".exe" : "";
  await runProbe(import.meta.url, 42, {
    entry, project: true, scratch: true, args: [url], executableName: "webview" + suffix,
  });
} finally {
  if (fixture.connected) fixture.disconnect();
}
