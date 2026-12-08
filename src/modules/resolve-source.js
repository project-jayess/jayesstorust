import { dirname, resolve } from "node:path";
import { resolvePackage } from "./resolve-package.js";
import { isInside, sourceFile } from "./source-file.js";

export function resolveSource(importer, specifier, packageRoot) {
  if (!specifier.startsWith("./") && !specifier.startsWith("../")) return resolvePackage(importer, specifier);

  const filename = sourceFile(resolve(dirname(importer), specifier));
  if (!filename) throw new Error(`Cannot resolve Jayess module '${specifier}'`);
  return { filename, packageRoot: packageRoot && isInside(packageRoot, filename) ? packageRoot : undefined };
}
