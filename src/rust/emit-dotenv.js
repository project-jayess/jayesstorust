import { emitThrow } from "./emit-exceptions.js";
import { emitStringPairs } from "./emit-string-pairs.js";
import { configPairsRuntime } from "./config-pairs-runtime.js";
import { dotenvRuntime } from "./dotenv-runtime.js";

export function emitDotenv(operation, input, type) {
  const helpers = configPairsRuntime + dotenvRuntime;
  const failed = emitThrow("error");
  if (operation === "dotenv.parse") {
    return `{
      let input = ${input};
      ${helpers}
      let parsed = parse_dotenv(&input).unwrap_or_else(|error| { ${failed} });
      let values = parsed.into_iter().map(|(key, value)| (std::rc::Rc::<str>::from(key), std::rc::Rc::<str>::from(value)))
        .collect::<std::collections::BTreeMap<_, _>>();
      std::rc::Rc::new(std::cell::RefCell::new(values))
    }`;
  }
  return `{
    let input = ${input};
    ${emitStringPairs(type)}
    ${helpers}
    std::rc::Rc::<str>::from(format_dotenv(&pairs).unwrap_or_else(|error| { ${failed} }))
  }`;
}
