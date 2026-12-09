import { emitCallableArguments } from "./emit-callable-arguments.js";
import { rustType } from "./value-types.js";

export function emitVariadicCallback(expression, emit) {
  const { variadicCallback: source, type } = expression;
  const value = emit({ ...expression, type: source, variadicCallback: undefined }, false);
  const args = type.parameters.map((type, index) => ({ type, name: `arg_${index}` }));
  const parameters = args.map(({ type, name }) => `${name}: ${rustType(type)}`);
  const passed = emitCallableArguments(args, source, ({ name }) => name);
  return `{ let callable = ${value}; std::rc::Rc::new(move |${parameters.join(", ")}| callable(${passed})) as ${rustType(type)} }`;
}
