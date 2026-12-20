import { emitDeferredTask } from "./emit-async-task.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitJsonAccess } from "./emit-json-access.js";
import { emitJson } from "./emit-json.js";
import { kvStorage, kvWrite } from "./kv-storage.js";
import { kvDirectoryRuntime } from "./kv-directory-runtime.js";
import { borrowHandle, eraseHandle } from "./opaque-handle.js";

export function emitKv(operation, args, types) {
  if (operation.startsWith("deferred.")) {
    return emitDeferredTask(args, (values) => emitKv(operation.slice("deferred.".length), values, types));
  }
  const [input, key, value] = args;
  const failed = emitThrow(`format!("${operation}: {}", error)`);
  const complete = (code) => `${code}.unwrap_or_else(|error| { ${failed} })`;
  if (operation === "kv.open") return `{
    ${kvStorage} ${kvDirectoryRuntime}
    let path = ${input};
    ${key === undefined ? "" : `let _ = ${key};`}
    let dir = ${complete("kv_directory(&path)")};
    ${eraseHandle("dir")}
  }`;
  const action = {
    "kv.getSync": () => `${complete("kv_read(dir, &file)")}.map(|text| ${emitJsonAccess("json.parse", ["text"])})`,
    "kv.hasSync": () => complete("kv_has_file(dir, &file)"),
    "kv.deleteKeySync": () => complete("kv_delete(dir, &file)"),
    "kv.setSync": () => `${kvWrite}
      let text = ${emitJson("value", types[2])};
      ${complete("replace(dir, &file, text.as_bytes())")}`,
    "kv.keysSync": () => `std::rc::Rc::new(${complete("kv_list_keys(dir)")}.into_iter()
      .map(std::rc::Rc::<str>::from).collect::<Vec<_>>())`,
  }[operation];
  return `{
    let store = ${input};
    ${kvStorage} ${kvDirectoryRuntime}
    ${key === undefined ? "" : `let key = ${key};
      ${value === undefined ? "" : `let value = ${value};`}
      let file = ${complete("kv_filename(&key)")};`}
    let dir = ${borrowHandle("store", "jayess_cap_std::fs::Dir", "key-value store")};
    ${action()}
  }`;
}
