import { readField } from "./emit-object.js";

export function emitCallArguments(call, emit, invoke) {
  if (!call.spreadArguments) return invoke(emit);
  const bindings = [];
  const locals = new Map();
  let index = 0;
  function bind(value) {
    const name = `_jayess_call_arg_${index}`;
    bindings.push(`let ${name} = ${value};`);
    locals.set(call.args[index++], name);
  }
  for (const [source, argument] of call.spreadArguments.entries()) {
    if (argument.kind !== "argumentSpread") {
      bind(emit(argument, false));
      continue;
    }
    const name = `_jayess_call_source_${source}`;
    bindings.push(`let ${name} = ${emit(argument.value, false)};`);
    for (const [slot, [, type]] of argument.value.type.fields.entries()) {
      bind(readField(name, { index: slot, type }));
    }
  }
  const result = invoke((arg, grouped) => locals.get(arg) ?? emit(arg, grouped));
  return `{ ${bindings.join(" ")} ${result} }`;
}
