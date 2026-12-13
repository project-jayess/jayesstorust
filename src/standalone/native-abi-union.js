import { join, length, mutable, pop, push } from "jayess:array";
import { asString, get, items, kind, stringify } from "jayess:json";
import { endsWith, slice, toUpper } from "jayess:string";
import { abiField, abiTags, declareLayout } from "./native-abi-layouts.js";
import { failExport } from "./native-abi-scalars.js";

export function unionVariants(descriptor, diagnostic) {
  if (kind(descriptor) !== "array") { failExport(diagnostic, "A native union requires an array of variants"); }
  const variants = mutable([descriptor]);
  const seen = mutable([""]);
  pop(variants);
  pop(seen);
  var nullable = false;
  for (const item of items(descriptor)) {
    const shape = asString(item) ?? "";
    const identity = stringify(item);
    for (const previous of seen) {
      if (previous === identity) { failExport(diagnostic, "Duplicate native union variant"); }
    }
    push(seen, identity);
    if (shape === "null") {
      nullable = true;
    } else {
      if (endsWith(shape, "?") || (kind(item) === "object" && get(item, "$nullable") !== null)) {
        failExport(diagnostic, "Use a separate 'null' variant for a nullable native union");
      }
      push(variants, item);
    }
  }
  if (length(variants) < 2) { failExport(diagnostic, "A native union requires at least two non-null variants"); }
  return { variants, nullable };
}

export function unionMember(tag) {
  return join(["variant_", tag], "");
}

function suffix(label, index) {
  if (label === "boolean" || label === "number" || label === "string" || label === "bytes") {
    return join([toUpper(slice(label, 0, 1)), slice(label, 1)], "");
  }
  return join(["Variant_", index], "");
}

export function unionShape(layouts, name, variants, source, owned, input, nullable) {
  const fields = mutable([abiField("tag", "usize")]);
  const tags = abiTags();
  const tests = mutable([nullable ? "matches!(abi_value, V::Null)" : "false"]);
  const arms = mutable([nullable ? (input ? "0 => V::Null, " : join(["0 => ", name, "::default(), "], "")) : ""]);
  const releases = mutable([""]);
  if (nullable) { push(tags, { suffix: "Null", index: 0 }); }
  var index = 1;
  var checked = false;
  var borrowed = false;
  for (const variant of variants) {
    const child = variant.shape;
    const field = unionMember(index);
    push(fields, abiField(field, child.rust));
    push(tags, { suffix: suffix(variant.label, index), index });
    push(tests, child.matches);
    push(arms, input ? join([index, " => ", child.conversion, ", "], "")
      : join([index, " => ", name, " { tag: ", index, ", ", field, ": ", child.conversion, ", ..Default::default() }, "], ""));
    if (child.release !== "") { push(releases, join([index, " => { ", child.release, " }, "], "")); }
    checked = checked || child.checked;
    borrowed = borrowed || child.borrowed;
    index = index + 1;
  }
  const rust = declareLayout(layouts, name, fields, tags);
  const release = length(releases) > 1 ? join(["match ", owned, ".tag { ", join(releases, ""), "_ => {} }"], "") : "";
  const conversion = input ? join(["match ", source, ".tag { ", join(arms, ""),
    "_ => runtime::fault(\"Invalid native union tag\") }"], "")
    : join(["{ let abi_value = ", source, "; match runtime::abi_union_tag(&[", join(tests, ", "), "]) { ",
      join(arms, ""), "_ => unreachable!(\"tag checked against the ABI variants\"), } }"], "");
  return { rust, conversion, release, checked, borrowed, aggregate: true, matches: join(["(", join(tests, " || "), ")"], "") };
}
