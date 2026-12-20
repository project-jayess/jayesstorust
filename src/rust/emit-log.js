import { emitJson } from "./emit-json.js";
import { logOutputRuntime } from "./log-output-runtime.js";

export function emitLog(operation, [first, second], types) {
  if (operation === "log.formatJson") return emitJson(second, types[1], { level: first });
  const explicit = operation === "log.withLevel";
  const level = explicit ? `&(${first})` : `"${operation.slice("log.".length)}"`;
  return `{ ${logOutputRuntime} log_output(${level}, &(${explicit ? second : first})); }`;
}
