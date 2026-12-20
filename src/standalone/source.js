import { length, mutable } from "jayess:array";
import { realPathSync, statSync } from "jayess:fs";
import { get, parse } from "jayess:json";
import { readModule } from "./module.js";
import { emit } from "./emitter.js";
import { nativePlan } from "./native-import-plan.js";
import { optionText } from "./compiler-options.js";
import { requestedPath } from "./project-settings.js";
import { readProjectPackage } from "./project-package.js";
import { partialSourceRoots } from "./partial-source-roots.js";
import { partialSourceCatalog } from "./partial-source-catalog.js";

export function transpile(source = "", options = parse("{}")) {
  const filename = optionText(get(options, "filename"), "filename", "<source>");
  const packageJson = requestedPath(options, "packageJson");
  const pkg = packageJson === "" ? { filename: "", manifest: parse("{}"), settings: parse("{}") }
    : readProjectPackage(filename, packageJson);
  const dirs = partialSourceRoots(options, pkg);
  const path = length(dirs) > 0 && filename !== "<source>" && statSync(filename).isFile ? realPathSync(filename) : "<source>";
  const modules = mutable([readModule(source, path, filename, partialSourceCatalog(path, dirs))]);
  return emit(modules, nativePlan()).rust;
}
