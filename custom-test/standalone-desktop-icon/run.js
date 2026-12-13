import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";
import { prepareDesktopIcon, stageDesktopIcon } from "./stage.js";

const temp = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temp, { recursive: true });
const root = mkdtempSync(join(temp, "standalone-desktop-"));
const entry = stageDesktopIcon(root);
const fixture = join(root, "linux");
prepareDesktopIcon(fixture, "linux");
const suffix = process.platform === "win32" ? ".exe" : "";
await runProbe(import.meta.url, 42, {
  entry, project: true, scratch: true, args: [fixture], executableName: "standalone_desktop_icon" + suffix,
});
