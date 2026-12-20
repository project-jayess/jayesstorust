import { copyFileSync, cpSync, readdirSync } from "node:fs";
import { join, parse } from "node:path";

export function stageRuntime(source, output, original, executable) {
  const client = process.platform === "win32" ? `${parse(original).name}.dll` : "";
  for (const item of readdirSync(source, { withFileTypes: true })) {
    if (item.isDirectory() && item.name === "locales") {
      cpSync(join(source, item.name), join(output, item.name), { recursive: true });
    } else if (item.isFile() && (/\.(dll|so(?:\.\d+)*|pak|bin|dat)$/u.test(item.name)
      || ["chrome-sandbox", "vk_swiftshader_icd.json", "CREDITS.html", "LICENSE.txt"].includes(item.name))) {
      if (item.name === client) copyFileSync(join(source, item.name), join(output, `${parse(executable).name}.dll`));
      else if (!item.name.startsWith("jayess_program")) copyFileSync(join(source, item.name), join(output, item.name));
    }
  }
}
