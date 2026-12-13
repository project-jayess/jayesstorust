import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";
import { emitExitStatus } from "./emit-exit-status.js";
import { invalidEnvironmentKey } from "./host-process-values.js";

export function emitProcess(operation, [arg]) {
  const invalidText = emitThrow(`"${operation}: value is not UTF-8"`);
  const string = (value) => `std::rc::Rc::<str>::from(${value}.into_string().unwrap_or_else(|_| { ${invalidText} }))`;
  const lookup = (result) => `{
    let key = ${arg};
    if ${invalidEnvironmentKey("key")} {
      ${emitThrow(`"${operation}: invalid environment key"`)}
    }
    let value = std::env::var_os(&*key);
    ${result}
  }`;
  const snapshot = (entry) => `{
    let mut values: Vec<_> = std::env::vars_os().collect();
    values.sort_unstable_by(|left, right| left.0.cmp(&right.0));
    std::rc::Rc::new(values.into_iter().map(${entry}).collect::<Vec<_>>())
  }`;
  switch (operation) {
    case "process.argv":
      return `std::rc::Rc::new(std::env::args_os().map(|value| ${string("value")}).collect::<Vec<_>>())`;
    case "process.cwd":
      return `{
        let path = std::env::current_dir().unwrap_or_else(|error| {
          ${emitThrow('format!("process.cwd: {}", error)')}
        });
        ${string("path.into_os_string()")}
      }`;
    case "process.getEnv":
      return lookup(`value.map(|value| ${string("value")})`);
    case "process.hasEnv":
      return lookup("value.is_some()");
    case "process.envKeys":
      return snapshot(`|(key, _)| ${string("key")}`);
    case "process.envEntries":
      return snapshot(`|(key, value)| ${emitAggregate([string("key"), string("value")])}`);
    case "process.exit":
      return emitExitStatus(arg, operation, "std::process::exit(code as i32)");
    default:
      throw new TypeError(`Unsupported process intrinsic: ${operation}`);
  }
}
