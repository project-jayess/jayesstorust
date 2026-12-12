import { join as textJoin } from "jayess:array";
import { realPathSync, statSync } from "jayess:fs";
import { parse, get } from "jayess:json";
import { join, parse as parsePath } from "jayess:path";
import { split, startsWith } from "jayess:string";
import { runSync } from "jayess:subprocess";
import { copySync } from "jayess:stream";
import { stringField } from "./json-fields.js";
import { inside } from "./source-path.js";

function artifactPath(messages, entryPath) {
  for (const line of split(messages, "\n")) {
    if (startsWith(line, "{")) {
      const message = parse(line);
      if (stringField(message, "reason") === "compiler-artifact") {
        const executable = stringField(message, "executable");
        const target = get(message, "target");
        if (executable !== null && target !== null) {
          const source = stringField(target, "src_path");
          if (source !== null && realPathSync(source) === entryPath) { return executable; }
        }
      }
    }
  }
  throw "Cargo completed without reporting a Jayess executable";
}

export function buildExecutable(project, root, version) {
  const target = join(root, "target");
  const output = runSync("cargo", ["build", "--manifest-path", project.manifestPath,
    "--target-dir", target, "--message-format=json-render-diagnostics"]);
  if (output.exitCode !== 0) { throw textJoin(["Cargo build failed\n", output.stderr], ""); }
  const executable = artifactPath(output.stdout, project.entryPath);
  if (!statSync(executable).isFile) { throw "Cargo reported a missing executable"; }
  const filename = realPathSync(executable);
  if (!inside(root, filename)) { throw "Cargo executable is outside the output directory"; }
  if (version === "") { return filename; }
  const path = parsePath(filename);
  const artifact = join(path.dir, textJoin([path.name, "-", version, path.ext], ""));
  copySync(filename, artifact, true);
  return artifact;
}
