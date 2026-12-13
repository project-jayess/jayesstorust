import { get, items, keys, kind, parse } from "jayess:json";
import { includes, replaceAll, slice, startsWith } from "jayess:string";
import { join, length, mutable, pop, push } from "jayess:array";
import { cIdentifierStart, cReservedNames, nativeHeaderGuard } from "../rust/native-header-text.js";
import { abiLayouts, abiTagName, hasLayout } from "./native-abi-layouts.js";
import { failExport } from "./native-abi-scalars.js";
import { abiShape, prepareAbiArgument, prepareAbiReturn } from "./native-abi-shape.js";
import { findMember } from "./module-members.js";
import { edgeError } from "./module-graph.js";

function validName(name) {
  if (name === "" || name === nativeHeaderGuard || !includes(cIdentifierStart, slice(name, 0, 1))) { return false; }
  const chars = join([cIdentifierStart, "0123456789"], "");
  for (const char of name) { if (!includes(chars, char)) { return false; } }
  return !includes(replaceAll(cReservedNames, "\n", " "), join([" ", name, " "], ""));
}

function abiArguments() {
  const parameters = mutable([abiShape()]);
  pop(parameters);
  return parameters;
}

function argumentLayouts(layouts, member, declared, checked, context) {
  const parameters = abiArguments();
  const numeric = parse('"number"');
  if (declared === null) {
    if (member.minimum !== member.maximum) {
      failExport(context, "Defaults and rest parameters require explicit exportParameters");
    }
    for (var index = 0; index < member.minimum; index++) {
      push(parameters, prepareAbiArgument(layouts, numeric, member.name, index, context));
    }
  } else {
    if (kind(declared) !== "array") { failExport(context, "exportParameters must be an array of ABI types"); }
    var index = 0;
    for (const item of items(declared)) {
      const type = prepareAbiArgument(layouts, item, member.name, index, context);
      if (!checked && type.checked) {
        failExport(context, "64-bit integer parameters require catchExportErrors");
      }
      push(parameters, type);
      index = index + 1;
    }
    const count = length(parameters);
    if (count < member.minimum || (member.maximum >= 0 && count > member.maximum)) {
      failExport(context, "Wrong number of parameter types for the exported function");
    }
  }
  return parameters;
}

function checkConfiguredNames(module, exports, settings) {
  for (const mapping of [settings.parameters, settings.returns]) {
    for (const name of keys(mapping)) {
      if (findMember(exports, name).kind === "") {
        edgeError(module, 0, join(["Unknown shared-library export '", name, "'"], ""));
      }
    }
  }
}

export function nativeExportPlan(module, exports, settings) {
  if (length(exports) === 0) { edgeError(module, 0, "A shared library requires at least one function export"); }
  checkConfiguredNames(module, exports, settings);
  const layouts = abiLayouts();
  const entries = mutable([{ name: "", target: "", parameters: abiArguments(), result: abiShape() }]);
  pop(entries);
  for (const member of exports) {
    const name = member.name;
    const context = join([module.filename, ":1:1: Export '", name, "': "], "");
    if (!validName(name) || member.kind !== "function" || !startsWith(member.target, "jayess_fn_")) {
      failExport(context, "A native export requires a C identifier and a Jayess function");
    }
    if (member.types.result === "task") { failExport(context, "A native export must be synchronous"); }
    if (member.types.result === "iterator" || member.types.result === "asyncIterator") {
      failExport(context, "A native export cannot return a generator cursor");
    }
    const parameters = argumentLayouts(layouts, member, get(settings.parameters, name), settings.checked, context);
    const declared = get(settings.returns, name) ?? parse('"number"');
    const result = prepareAbiReturn(layouts, declared, name, context);
    if (result.checked && !settings.checked) { failExport(context, "Integer returns require catchExportErrors"); }
    if (settings.checked && findMember(exports, join(["jayess_free_status_", name], "")).kind !== "") {
      failExport(context, "Generated status release symbol conflicts with a function export");
    }
    if (!settings.checked && result.aggregate && result.release !== "" &&
        findMember(exports, join(["jayess_free_return_", name], "")).kind !== "") {
      failExport(context, "Generated result release symbol conflicts with a function export");
    }
    push(entries, { name, target: member.target, parameters, result });
  }
  if ((settings.checked || hasLayout(layouts, "JayessOwnedBuffer")) && findMember(exports, "jayess_free_buffer").kind !== "") {
    edgeError(module, 0, "Export 'jayess_free_buffer' is reserved when returning native buffers or statuses");
  }
  for (const layout of layouts) {
    for (const tag of layout.tags) {
      const name = abiTagName(layout.name, tag);
      if (findMember(exports, name).kind !== "") { edgeError(module, 0, join(["Export '", name, "' conflicts with a native union tag"], "")); }
    }
  }
  return { layouts, entries, checked: settings.checked };
}
