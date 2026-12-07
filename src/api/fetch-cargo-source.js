import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readdir, realpath, rm, rmdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { cargoManifest } from "../rust/cargo-manifest.js";
import { cargoErrorMessage } from "./cargo-error.js";

const execute = promisify(execFile);

export async function fetchCargoSource(output, { packageName, version, location }) {
  await mkdir(output, { recursive: true });
  const root = await realpath(output);
  if ((await readdir(root)).length) throw new Error(`Output directory must be empty: ${root}`);
  const scratch = await mkdtemp(join(root, ".cargo-source-"));
  const manifestPath = join(scratch, "Cargo.toml");
  const sourcePath = join(scratch, "lib.rs");
  try {
    const dependencies = new Set([{ name: packageName, alias: "jayess_fetch_dependency", location }]);
    const manifest = cargoManifest({ dependencies, sharedLibrary: false }) + '\n[lib]\npath = "lib.rs"\n';
    await writeFile(manifestPath, manifest, { flag: "wx" });
    await writeFile(sourcePath, "", { flag: "wx" });
    let stdout;
    try {
      ({ stdout } = await execute("cargo", ["metadata", "--format-version", "1", "--manifest-path", manifestPath], {
        cwd: scratch, maxBuffer: 32 * 1024 * 1024,
      }));
    } catch (error) {
      throw new Error(cargoErrorMessage(error), { cause: error });
    }
    const { packages, resolve } = JSON.parse(stdout);
    const rootPackage = resolve.nodes.find(({ id }) => id === resolve.root);
    const id = rootPackage?.deps.find(({ name }) => name === "jayess_fetch_dependency")?.pkg;
    const found = packages.find((pkg) =>
      pkg.id === id && pkg.name === packageName && (version === undefined || pkg.version === version));
    if (!found) throw new Error(`Cargo did not report a source directory for '${packageName} ${location.version}'`);
    return { directory: dirname(found.manifest_path), version: found.version };
  } finally {
    for (const file of ["Cargo.toml", "Cargo.lock", "lib.rs"]) await rm(join(scratch, file), { force: true });
    await rmdir(scratch);
  }
}
