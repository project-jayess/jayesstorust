import { push } from "jayess:array";
import { inside } from "./source-path.js";

export function rememberPackage(roots, root) {
  if (root === "") { return; }
  for (const known of roots) { if (known === root) { return; } }
  push(roots, root);
}

export function assignPackageOwners(modules, roots) {
  for (const module of modules) {
    var owner = "";
    for (const root of roots) {
      if (inside(root, module.filename) && (owner === "" || inside(owner, root))) { owner = root; }
    }
    module.packageRoot = owner;
  }
}
