import { fork, spawnSync } from "node:child_process";
import { once } from "node:events";
import { copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";
import { stageWorkbench } from "./stage.js";

const temp = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temp, { recursive: true });
const work = mkdtempSync(join(temp, "skia-gui-full-test-"));
const entry = stageWorkbench(work);
const media = join(dirname(entry), "media");
const shots = join(work, "screenshots");
mkdirSync(shots);
const server = fork(fileURLToPath(new URL("../webview/localhost.js", import.meta.url)), {
  execArgv: [], windowsHide: true,
});
const executableName = "skia-gui-full-test" + (process.platform === "win32" ? ".exe" : "");
try {
  const [url] = await Promise.race([
    once(server, "message"),
    once(server, "exit").then(([code]) => { throw new Error(`Local WebView fixture exited with status ${code}`); }),
  ]);
  await runProbe(import.meta.url, 42, {
    entry, project: true, scratch: true, args: ["--smoke", media, url, shots], executableName,
  });
} finally {
  if (server.connected) server.disconnect();
}

const dist = fileURLToPath(new URL("dist/", import.meta.url));
const assets = join(dist, "media");
mkdirSync(assets, { recursive: true });
for (const name of ["motion.gif", "motion.webp", "video.mp4", "audio.wav"]) {
  copyFileSync(join(media, name), join(assets, name));
}
console.log(`Skia snapshots at ${shots}`);
if (process.argv.includes("--open")) {
  const launch = spawnSync(join(dist, executableName), { stdio: "inherit" });
  if (launch.error) throw launch.error;
  if (launch.status !== 0) throw new Error(`Interactive workbench exited with status ${launch.status}`);
}
