import { emitAggregate } from "./emit-object.js";
import { emitNativeContainerArgument } from "./emit-native-container-argument.js";
import { emitProcess } from "./emit-process.js";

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
    let input = ${input};
    ${snapshot}
    let mut args = input.iter().skip(${skip}).peekable();
    let mut flags = Vec::<std::rc::Rc<str>>::new();
    let mut options = std::collections::BTreeMap::new();
    let mut positionals = Vec::new();
    while let Some(arg) = args.next() {
      if arg.as_ref() == "--" {
        positionals.extend(args.cloned());
        break;
      }
      if let Some(name) = arg.strip_prefix("--").filter(|name| !name.is_empty()) {
        if let Some((key, value)) = name.split_once('=') {
          if key.is_empty() { positionals.push(arg.clone()); }
          else { options.insert(std::rc::Rc::<str>::from(key), std::rc::Rc::<str>::from(value)); }
        } else if args.peek().is_some_and(|next| !next.starts_with('-') || next.as_ref() == "-") {
          options.insert(std::rc::Rc::<str>::from(name), args.next().unwrap().clone());
        } else if !flags.iter().any(|flag| flag.as_ref() == name) {
          flags.push(std::rc::Rc::<str>::from(name));
        }
      } else if let Some(name) = arg.strip_prefix('-').filter(|name| name.chars().count() == 1) {
        if !flags.iter().any(|flag| flag.as_ref() == name) {
          flags.push(std::rc::Rc::<str>::from(name));
        }
      } else {
        positionals.push(arg.clone());
      }
    }
    ${emitAggregate(["std::rc::Rc::new(flags)", "std::rc::Rc::new(std::cell::RefCell::new(options))", "std::rc::Rc::new(positionals)"])}
  }`;
}
