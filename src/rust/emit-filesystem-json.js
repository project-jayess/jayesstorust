import { emitAsyncTask, emitAsyncWait, emitDeferredTask } from "./emit-async-task.js";
import { emitBackgroundTask } from "./emit-background-task.js";
import { emitFilesystem } from "./emit-filesystem.js";
import { emitJsonAccess } from "./emit-json-access.js";
import { emitJson } from "./emit-json.js";

export function emitFilesystemJson(operation, args, types) {
  const [mode, name] = operation.startsWith("fs.") ? ["sync", operation] : operation.split(/\.(?=fs\.)/u);
  const read = name === "fs.readJsonSync";
  const diagnostic = mode === "sync" ? name : name.slice(0, -4);
  const parse = (text) => emitJsonAccess("json.parse", [text]);
  const readText = (values) => emitFilesystem("fs.readTextSync", values, diagnostic);
  const writeText = (values) => emitFilesystem("fs.writeTextSync", values, diagnostic);
  if (mode === "background") {
    if (!read) {
      return emitBackgroundTask([args[0], emitJson(args[1], types[1])], ["string", "string"], "null", writeText);
    }
    const task = emitBackgroundTask(args, ["string"], "string", readText);
    return `{ let text_task = ${task}; ${emitAsyncTask(parse(emitAsyncWait("text_task", diagnostic)))} }`;
  }
  const body = (values) => read ? parse(readText(values))
    : writeText([values[0], emitJson(values[1], types[1])]);
  return mode === "deferred" ? emitDeferredTask(args, body) : body(args);
}
