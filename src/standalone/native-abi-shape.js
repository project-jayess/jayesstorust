import { get, items, keys, kind, asString } from "jayess:json";
import { join, length, mutable, pop, push } from "jayess:array";
import { abiField, declareLayout } from "./native-abi-layouts.js";
import { abiArgument, abiBuffer, abiResult, abiScalarMatch, disposeAbiValue, failExport, readAbiScalar } from "./native-abi-scalars.js";
import { sequenceShape } from "./native-abi-sequence.js";
import { dictionaryShape } from "./native-abi-dictionary.js";
import { unionMember, unionShape, unionVariants } from "./native-abi-union.js";
import { quote } from "./rust-text.js";

export function abiShape(rust = "", conversion = "", release = "", checked = false, borrowed = false, aggregate = false,
  matches = "false") {
  return { rust, conversion, release, checked, borrowed, aggregate, matches };
}

function namePrefix(name) {
  var count = 0;
  for (const character of name) { count = count + 1; }
  return join([count, "_", name, "_"], "");
}

export function prepareAbiArgument(layouts, descriptor, name, index, diagnostic) {
  return readShape({ layouts, name, prefix: namePrefix(name), index, input: true, diagnostic }, descriptor, "",
    join(["arg_", index], ""), "");
}

export function prepareAbiReturn(layouts, descriptor, name, diagnostic) {
  return readShape({ layouts, name, prefix: namePrefix(name), index: 0, input: false, diagnostic }, descriptor, "", "&value", "value");
}

function layoutName(scope, path) {
  if (scope.input) {
    return join(["JayessArgument_", scope.prefix, scope.index, path === "" ? "" : "_", path], "");
  }
  if (path === "") { return join(["JayessReturn_", scope.name], ""); }
  return join(["JayessNested_", scope.prefix, path], "");
}

function childPath(path, name) {
  return path === "" ? name : join([path, "_", name], "");
}

function soleKey(descriptor) {
  var found = "";
  var first = true;
  for (const key of keys(descriptor)) {
    if (!first) { return ""; }
    found = key;
    first = false;
  }
  return found;
}

function nullableShape(scope, descriptor, path, source, owned) {
  if (soleKey(descriptor) === "$nullable") {
    failExport(scope.diagnostic, "$nullable requires a fixed record or tuple or a collection descriptor");
  }
  const payload = readShape(scope, descriptor, childPath(path, "value"),
    scope.input ? join([source, ".value"], "") : source, join([owned, ".value"], ""));
  if (!payload.aggregate) { failExport(scope.diagnostic, "$nullable requires a fixed record or tuple or a collection descriptor"); }
  const rust = declareLayout(scope.layouts, layoutName(scope, path), mutable([
    abiField("present", "u8"), abiField("value", payload.rust),
  ]));
  const conversion = scope.input ? join(["if ", source, ".present != 0 { ", payload.conversion, " } else { V::Null }"], "")
    : join(["if matches!(", source, ", V::Null) { ", rust, "::default() } else { ",
      rust, " { present: 1, value: ", payload.conversion, " } }"], "");
  const release = payload.release === "" ? "" : join(["if ", owned, ".present != 0 { ", payload.release, " }\n"], "");
  return abiShape(rust, conversion, release, payload.checked, payload.borrowed, true,
    join(["(matches!(abi_value, V::Null) || ", payload.matches, ")"], ""));
}

function fieldsFor(descriptor, record) {
  const fields = mutable([{ name: "", type: descriptor }]);
  pop(fields);
  if (record) {
    for (const name of keys(descriptor)) {
      const type = get(descriptor, name);
      if (type !== null) { push(fields, { name, type }); }
    }
  } else {
    for (const type of items(descriptor)) { push(fields, { name: "", type }); }
  }
  return fields;
}

function aggregateShape(scope, descriptor, record, path, source, owned) {
  const layout = mutable([abiField("reserved", "u8")]);
  const pieces = mutable([""]);
  const releases = mutable([""]);
  const tests = mutable(["true"]);
  const fields = fieldsFor(descriptor, record);
  if (length(fields) > 0) { pop(layout); }
  var index = 0;
  var checked = false;
  var borrowed = false;
  for (const field of fields) {
    const member = join(["item_", index], "");
    const value = scope.input ? join([source, ".", member], "")
      : record ? join(["runtime::abi_field(abi_fields, ", quote(field.name), ")"], "")
        : join(["&abi_fields[", index, "]"], "");
    const child = readShape(scope, field.type, childPath(path, join([index], "")),
      value, join([owned, ".", member], ""));
    push(tests, record ? join(["abi_fields.get(", quote(field.name), ").is_some_and(|abi_value| ", child.matches, ")"], "")
      : join(["{ let abi_value = &abi_fields[", index, "]; ", child.matches, " }"], ""));
    push(layout, abiField(member, child.rust));
    const part = scope.input
      ? (record ? join(["(", quote(field.name), ", ", child.conversion, "), "], "") : join([child.conversion, ", "], ""))
      : join([member, ": ", child.conversion, ", "], "");
    push(pieces, part);
    if (child.release !== "") { push(releases, child.release); }
    checked = checked || child.checked;
    borrowed = borrowed || child.borrowed;
    index = index + 1;
  }
  const rust = declareLayout(scope.layouts, layoutName(scope, path), layout);
  const built = join(pieces, "");
  const converted = scope.input ? join([record ? "V::record(vec![" : "V::array(vec![", built, "])"], "")
    : join([record ? "runtime::abi_record(" : "runtime::abi_tuple(", source, ", ", index, ", |abi_fields| ",
      index === 0 ? join([rust, "::default()"], "") : join([rust, " { ", built, "}"], ""), ")"], "");
  const matches = join([record ? "runtime::abi_matches_record(" : "runtime::abi_matches_tuple(",
    "abi_value, ", index, ", |abi_fields| ", join(tests, " && "), ")"], "");
  return abiShape(rust, converted, join(releases, "\n"), checked, borrowed, true, matches);
}

function taggedShape(scope, descriptor, path, source, owned) {
  const union = unionVariants(descriptor, scope.diagnostic);
  const variants = mutable([{ label: "", shape: abiShape() }]);
  pop(variants);
  var tag = 1;
  for (const variant of union.variants) {
    const member = unionMember(tag);
    const shape = readShape(scope, variant, childPath(path, member),
      scope.input ? join([source, ".", member], "") : "abi_value", join([owned, ".", member], ""));
    push(variants, { label: asString(variant) ?? "", shape });
    tag = tag + 1;
  }
  return unionShape(scope.layouts, layoutName(scope, path), variants, source, owned, scope.input, union.nullable);
}

function readShape(scope, descriptor, path, source, owned) {
  const type = kind(descriptor);
  if (type === "string") {
    const scalar = readAbiScalar(scope.layouts, asString(descriptor) ?? "", scope.input, scope.diagnostic, path !== "");
    if (scope.input) {
      return abiShape(scalar.rust, abiArgument(scalar, source), "",
        scalar.base === "i64" || scalar.base === "u64", abiBuffer(scalar.base), false, abiScalarMatch(scalar));
    }
    return abiShape(scalar.rust, abiResult(scalar, source), disposeAbiValue(scalar, owned), scalar.integer, false, false, abiScalarMatch(scalar));
  }
  if (type === "object") {
    const tag = soleKey(descriptor);
    if (tag === "$nullable") {
      const inner = get(descriptor, tag);
      if (inner !== null) { return nullableShape(scope, inner, path, source, owned); }
    }
    if (tag === "$sequence" || tag === "$vector") {
      const item = get(descriptor, tag);
      if (item !== null) {
        const child = readShape(scope, item, childPath(path, "item"),
          scope.input ? "(*abi_item)" : "abi_item", "abi_item");
        return sequenceShape(scope.layouts, layoutName(scope, path), child, source, owned, scope.input, tag === "$vector");
      }
    }
    if (tag === "$dictionary") {
      const item = get(descriptor, tag);
      if (item !== null) {
        const child = readShape(scope, item, childPath(path, "item_1"),
          scope.input ? "abi_row.item_1" : "abi_item", "abi_item.item_1");
        return dictionaryShape(scope.layouts, layoutName(scope, path), layoutName(scope, childPath(path, "item")),
          child, source, owned, scope.input);
      }
    }
    if (tag === "$union") {
      const inner = get(descriptor, tag);
      if (inner !== null) { return taggedShape(scope, inner, path, source, owned); }
    }
  }
  if (type === "array" || type === "object") { return aggregateShape(scope, descriptor, type === "object", path, source, owned); }
  failExport(scope.diagnostic, "Expected a native ABI descriptor for a scalar, aggregate, collection, or union");
  return abiShape();
}
