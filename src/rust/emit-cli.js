import { emitAggregate } from "./emit-object.js";
import { emitNativeContainerArgument } from "./emit-native-container-argument.js";
import { emitProcess } from "./emit-process.js";
import { cliRuntime } from "./cli-runtime.js";

export function emitCli(operation, [input, key, fallback], [type]) {
  switch (operation) {
    case "cli.parse":
      return parseArguments(input, 0, type);
    case "cli.parseArgv":
      return parseArguments(emitProcess("process.argv", []), 1);
    case "cli.flag":
      return `{ let parsed = ${input}; let name = ${key}; let found = parsed.borrow().0.contains(&name); found }`;
    case "cli.option":
      return lookup(input, key, fallback, "parsed.borrow().1.borrow().get(&key).cloned()");
    case "cli.positional":
      return lookup(input, key, fallback, `if key >= 0.0 && key.fract() == 0.0 {
        parsed.borrow().2.get(key as usize).cloned()
      } else { None }`);
    default:
      throw new TypeError(`Unsupported CLI intrinsic: ${operation}`);
  }
}

function lookup(input, key, fallback, expression) {
  return `{
    let parsed = ${input};
    let key = ${key};
    let fallback = ${fallback};
    let value = ${expression};
    value.unwrap_or(fallback)
  }`;
}

function parseArguments(input, skip, type) {
  const snapshot = type && type.kind !== "sequence"
    ? `let input = ${emitNativeContainerArgument("input", { source: type, kind: "sequence", element: "string" })};`
    : "";
  return `{
    ${cliRuntime}
    let input = ${input};
    ${snapshot}
    let CliArguments { flags, options, positionals } = parse_cli_args(input.iter().skip(${skip}).cloned());
    ${emitAggregate(["std::rc::Rc::new(flags)", "std::rc::Rc::new(std::cell::RefCell::new(options))", "std::rc::Rc::new(positionals)"])}
  }`;
}
