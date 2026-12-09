import { readField } from "./emit-object.js";

export function emitCallArguments(call, emit, invoke, snapshot = false) {
  if (!call.spreadArguments && !snapshot) return invoke(emit);
  const bindings = [];
  const locals = new Map();
  let index = 0;
  function bind(value) {
    const name = `_jayess_call_arg_${index}`;
    bindings.push(`let ${name} = ${value};`);
    locals.set(call.args[index++], name);
  }
  for (const [source, argument] of (call.spreadArguments ?? call.args).entries()) {
    if (argument.kind !== "argumentSpread") {
      bind(emit(argument, false));
      continue;
    }
    const name = `_jayess_call_source_${source}`;
    bindings.push(`let ${name} = ${emit(argument.value, false)};`);
    const valueType = argument.value.type;
    if (valueType.kind === "vector" || valueType.kind === "sequence") {
      bind(valueType.kind === "vector" ? `${name}.borrow().clone()` : `(*${name}).clone()`);
      continue;
    }
    for (const [slot, [, type]] of valueType.fields.entries()) {
      bind(readField(name, { index: slot, type }));
    }
  }
  const result = invoke((arg, grouped) => locals.get(arg) ?? emit(arg, grouped));
  return `{ ${bindings.join(" ")} ${result} }`;
}
