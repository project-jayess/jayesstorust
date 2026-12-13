import { join, mutable } from "jayess:array";
import { abiField, declareLayout } from "./native-abi-layouts.js";

export function abiCollectionLayout(layouts, name, element, input) {
  return declareLayout(layouts, name, mutable([
    abiField("data", join([input ? "*const " : "*mut ", element], "")), abiField("length", "usize"),
  ]));
}

export function copyAbiItems(source, convert) {
  return join(["unsafe { jayess_copy_items(", source, ".data, ", source, ".length, ", convert, ") }"], "");
}

export function stageAbiItems(rust, converted) {
  return join(["{ let converted = ", converted, "; let (data, length) = jayess_pending.stage_items(converted); ",
    rust, " { data, length } }"], "");
}

export function releaseAbiItems(owned, release) {
  return join(["jayess_release_items(", owned, ".data, ", owned, ".length, |abi_item| { ", release, " });"], "");
}

export function sequenceShape(layouts, name, child, source, owned, input, vector) {
  const rust = abiCollectionLayout(layouts, name, child.rust, input);
  const resizable = vector ? "true" : "false";
  const matches = join(["runtime::abi_matches_items(abi_value, ", resizable, ", |abi_value| ", child.matches, ")"], "");
  if (input) {
    const constructor = vector ? "V::resizable" : "V::sequence";
    const conversion = join([constructor, "(", copyAbiItems(source, join(["|abi_item| ", child.conversion], "")), ")"], "");
    return { rust, conversion, release: "", checked: child.checked, borrowed: true, aggregate: true, matches };
  }
  const converted = join(["runtime::abi_items(", source, ", ", resizable, ", |abi_item| ", child.conversion, ")"], "");
  return { rust, conversion: stageAbiItems(rust, converted), release: releaseAbiItems(owned, child.release),
    checked: child.checked, borrowed: false, aggregate: true, matches };
}
