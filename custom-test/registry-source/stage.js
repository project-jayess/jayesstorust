import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function stageRegistryProbe(root) {
  const cargoHome = join(root, "cargo-home");
  const vendor = join(root, "vendor");
  const app = join(root, "app");
  const installed = join(app, "node_modules", "@jayess-probe", "registry-math");
  mkdirSync(cargoHome, { recursive: true });
  cpSync(new URL("./vendor/", import.meta.url), vendor, { recursive: true });
  cpSync(new URL("./src/", import.meta.url), app, { recursive: true });
  cpSync(new URL("./package/", import.meta.url), installed, { recursive: true });
  writeFileSync(join(cargoHome, "config.toml"), `
[source.crates-io]
replace-with = "fixture"
[source.fixture]
directory = ${JSON.stringify(vendor)}
[net]
offline = true
`);
  return { entry: join(app, "main.js"), cargoHome, installed };
}
