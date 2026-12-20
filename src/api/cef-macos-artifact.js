import { execFile } from "node:child_process";
import { existsSync, realpathSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { isInside } from "../modules/source-file.js";
import { cefBundleBinary } from "../rust/cef-build.js";
import { artifactFilename } from "./versioned-artifact.js";

const execute = promisify(execFile);

export async function stageCefMacBundle(root, executable, buildOutput, version, name) {
  if (!buildOutput) throw new Error("Cargo did not report the CEF framework build output");
  const bundler = realpathSync(join(dirname(executable), cefBundleBinary));
  if (!isInside(root, bundler) || !statSync(bundler).isFile()) {
    throw new Error("Invalid CEF bundle tool output");
  }
  try {
    await execute(bundler, [root, executable, buildOutput, name ?? "", version]);
  } catch (error) {
    throw new Error(`Could not assemble the CEF app bundle\n${error.stderr?.trim() || error.message}`, { cause: error });
  }
  const filename = artifactFilename(executable, version);
  const bundlePath = join(root, `${filename}.app`);
  const contents = join(bundlePath, "Contents");
  const icon = join(contents, "Resources", "AppIcon.icns");
  return {
    bundlePath,
    executablePath: join(contents, "MacOS", filename),
    ...(existsSync(icon) ? { iconPath: icon } : {}),
  };
}
