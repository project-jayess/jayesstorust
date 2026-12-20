import { cpSync } from "node:fs";
import { join } from "node:path";

export function stageWebView(root) {
  const source = join(root, "src");
  cpSync(new URL("src/", import.meta.url), source, { recursive: true });
  return join(source, "main.js");
}
