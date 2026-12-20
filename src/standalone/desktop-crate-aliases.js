import { join, mutable, push } from "jayess:array";
import { desktopCrateAlias } from "./desktop-crate-catalog.js";

export function desktopCrateAliases(native) {
  const parts = mutable([""]);
  for (const crate of native.crates) {
    const expected = desktopCrateAlias(crate.packageName, crate.target);
    if (expected === "" || expected === crate.alias) { continue; }
    if (crate.target !== "") { push(parts, join(["#[", crate.target, "]\n"], "")); }
    push(parts, join(["extern crate ", crate.alias, " as ", expected, ";\n"], ""));
  }
  return join(parts, "");
}
