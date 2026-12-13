import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function stageDesktopIcon(root) {
  const source = new URL("../../src/standalone/", import.meta.url);
  const compiler = join(root, "compiler");
  mkdirSync(compiler, { recursive: true });
  for (const name of ["desktop-artifact.js", "desktop-text.js", "source-path.js"]) {
    copyFileSync(new URL(name, source), join(compiler, name));
  }
  const entry = join(root, "main.js");
  copyFileSync(new URL("src/main.js", import.meta.url), entry);
  return entry;
}

export function prepareDesktopIcon(root, target) {
  const dir = join(root, "icons");
  mkdirSync(dir, { recursive: true });
  const executable = join(root, "viewer-1.2.3");
  writeFileSync(executable, "sample executable bytes\n", { mode: 0o755 });
  const icon = join(dir, target === "mac" ? "jayess_app_icon.icns" : "jayess_app_icon.png");
  if (target === "mac") {
    writeFileSync(icon, Buffer.from("69636e7300000008", "hex"));
  } else {
    copyFileSync(new URL("../application-icon/assets/app.png", import.meta.url), icon);
  }
  return { executable, icon };
}
