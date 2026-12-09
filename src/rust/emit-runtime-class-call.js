import { classLookupInputs, classLookupMatch, classReceiver, missingClassMember } from "./emit-class-lookup.js";
import { emitCallArguments } from "./emit-call-arguments.js";
import { emitCallableArguments } from "./emit-callable-arguments.js";
import { readStatic } from "./emit-module-state.js";
import { readField } from "./emit-object.js";
import { convertValue } from "./emit-union.js";
import { rustType } from "./value-types.js";

export function emitRuntimeClassCall(call, emit, readBinding) {
  const { receiver, matches } = call.runtimeClassCall;
  const setup = classLookupInputs(receiver ? readBinding(call.callee) : undefined, call.callee.member, emit);
  const args = (emitArgument) => call.args.map((arg) => emitArgument(arg, false));
  const invokeMethod = ({ variant, result }, values) => {
    const inputs = receiver ? [classReceiver, ...values] : values;
    return convertValue(`${variant.rustPath}(${inputs.join(", ")})`, result, call.type);
  };
  if (!matches.some(({ callable }) => callable)) {
    const dispatch = emitCallArguments(call, emit, (argument) =>
      classLookupMatch(matches, (match) => invokeMethod(match, args(argument)), missingClassMember()), true);
    return `{ ${setup} ${dispatch} }`;
  }

  // Read a callable field before evaluating arguments that could replace it.
  const names = call.args.map((_, index) => `arg_${index}`);
  const types = call.args.map(({ type }) => rustType(type));
  const parameters = names.map((name, index) => `${name}: ${types[index]}`).join(", ");
  const invocation = `Box<dyn FnOnce(${types.join(", ")}) -> ${rustType(call.type)}>`;
  const select = (match) => {
    let prefix = "";
    let body;
    if (match.callable) {
      const value = match.slot ? readField(classReceiver, match.slot) : readStatic(match.staticBinding);
      prefix = `let member = ${value};`;
      const passed = emitCallableArguments(call.args, match.callable, (arg) => names[call.args.indexOf(arg)]);
      body = convertValue(`member(${passed})`, match.result, call.type);
    } else body = invokeMethod(match, names);
    return `{ ${prefix} Some(Box::new(move |${parameters}| ${body}) as ${invocation}) }`;
  };
  const chosen = classLookupMatch(matches, select, "None");
  const dispatch = emitCallArguments(call, emit, (argument) =>
    `selected.unwrap_or_else(|| { ${missingClassMember()} })(${args(argument).join(", ")})`, true);
  return `{ ${setup} let selected = ${chosen}; ${dispatch} }`;
}
