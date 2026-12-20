import { join, length, mutable, pop, push } from "jayess:array";
import { split } from "jayess:string";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";
import { quote } from "./rust-text.js";

export function desktopOperation(name, rustPath, result, signature, minimum = -1) {
  return { name, rustPath, result, signature, minimum };
}

function kind(adapter) {
  if (adapter === "bounds" || adapter === "windowSettings"
      || adapter === "presentationStats" || adapter === "mediaStatus") { return "record"; }
  if (adapter === "window") { return "nativeWindow"; }
  if (adapter === "windowEvent" || adapter === "optionalVideoFrame") { return "record?"; }
  if (adapter === "windowEvents" || adapter === "webEvents") { return "sequence"; }
  if (adapter === "webview") { return "nativeWebView"; }
  if (adapter === "webguiOptions") { return "record?"; }
  if (adapter === "webguiWindow") { return "record"; }
  if (adapter === "optionalWebview") { return "nativeWebView?"; }
  if (adapter === "media") { return "nativeMedia"; }
  return adapter;
}

function parameterKinds(signature) {
  const parameters = mutable([""]);
  pop(parameters);
  if (signature !== "") {
    for (const name of split(signature, " ")) { push(parameters, name); }
  }
  return parameters;
}

export function desktopMembers(prefix, operations, crates) {
  const members = memberList();
  for (const op of operations) {
    const parameters = mutable([""]);
    pop(parameters);
    for (const parameter of parameterKinds(op.signature)) { push(parameters, kind(parameter)); }
    addTypedMember(members, prefix, op.name, kind(op.result), parameters,
      op.minimum < 0 ? length(parameters) : op.minimum, crates);
  }
  return members;
}

export function emitDesktopAdapters(prefix, operations) {
  const parts = mutable([""]);
  for (const op of operations) {
    if (op.rustPath === "") { continue; }
    const operation = quote(join([prefix, ".", op.name], ""));
    const inputs = mutable([""]);
    pop(inputs);
    var index = 0;
    for (const parameter of parameterKinds(op.signature)) {
      push(inputs, join(["desktop_", parameter, "(&arg(&args, ", index, "))"], ""));
      index = index + 1;
    }
    const invoke = join(["crate::jayess_", op.rustPath, "(", join(inputs, ", "), ")"], "");
    const output = join(["desktop_", op.result, "_value(", invoke, ")"], "");
    push(parts, join(["pub fn ", prefix, "_", op.name, "(args: Vec<V>) -> V {\n",
      "    desktop_call(", operation, ", || ", output, ")\n}\n"], ""));
  }
  return join(parts, "");
}
