import { join as textJoin } from "jayess:array";
import { realPathSync, statSync } from "jayess:fs";
import { join, parse } from "jayess:path";
import { runSync } from "jayess:subprocess";
import { cefBundleBinary } from "../rust/cef-build.js";
import { inside } from "./source-path.js";

export function stageCefMacBundle(root, executable, buildOutput, version, name) {
  if (buildOutput === "") { throw "Cargo did not report the CEF framework build output"; }
  const path = parse(executable);
  const bundler = realPathSync(join(path.dir, cefBundleBinary));
  if (!inside(root, bundler) || !statSync(bundler).isFile) { throw "Invalid CEF bundle tool output"; }
  const result = runSync(bundler, [root, executable, buildOutput, name, version]);
  if (result.exitCode !== 0) { throw textJoin(["Could not assemble the CEF app bundle\n", result.stderr], ""); }
  const filename = version === "" ? path.base : textJoin([path.base, "-", version], "");
  const bundlePath = join(root, textJoin([filename, ".app"], ""));
  const contents = join(bundlePath, "Contents");
  const icon = join(contents, "Resources", "AppIcon.icns");
  return { path: join(contents, "MacOS", filename), iconDirectory: "", bundlePath,
    iconPath: statSync(icon).isFile ? icon : "" };
}
