import { emitDeferredTask } from "./emit-async-task.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitJsonAccess } from "./emit-json-access.js";
import { emitJson } from "./emit-json.js";
import { kvStorage, kvWrite } from "./kv-storage.js";
import { borrowHandle, eraseHandle } from "./opaque-handle.js";

export function emitKv(operation, args, types) {
  if (operation.startsWith("deferred.")) {
    return emitDeferredTask(args, (values) => emitKv(operation.slice("deferred.".length), values, types));
  }
  const [input, key, value] = args;
  const failed = emitThrow(`format!("${operation}: {}", error)`);
  const complete = (code) => `${code}.unwrap_or_else(|error| { ${failed} })`;
  if (operation === "kv.open") return `{
    let path = ${input};
    ${key === undefined ? "" : `let _ = ${key};`}
    if path.is_empty() { ${emitThrow('"kv.open: expected a nonempty root path"')} }
    ${complete("std::fs::create_dir_all(path.as_ref())")};
    let dir = ${complete("jayess_cap_std::fs::Dir::open_ambient_dir(path.as_ref(), jayess_cap_std::ambient_authority())")};
    ${eraseHandle("dir")}
  }`;
  const missing = 'error.kind() == std::io::ErrorKind::NotFound';
  const action = {
    "kv.getSync": () => `match dir.read_to_string(&file) {
      Ok(text) => Some(${emitJsonAccess("json.parse", ["text"])}),
      Err(error) if ${missing} => None,
      Err(error) => { ${failed} }
    }`,
    "kv.hasSync": () => `match dir.symlink_metadata(&file) {
      Ok(info) => info.is_file(),
      Err(error) if ${missing} => false,
      Err(error) => { ${failed} }
    }`,
    "kv.deleteKeySync": () => `match dir.remove_file(&file) {
      Ok(()) => true,
      Err(error) if ${missing} => false,
      Err(error) => { ${failed} }
    }`,
    "kv.setSync": () => `${kvWrite}
      let text = ${emitJson("value", types[2])};
      ${complete("replace(dir, &file, text.as_bytes())")}`,
    "kv.keysSync": () => `
      let mut keys = Vec::new();
      for entry in ${complete("dir.entries()")} {
        let entry = ${complete("entry")};
        if !${complete("entry.file_type()")}.is_file() { continue; }
        if let Some(key) = entry.file_name().to_str().and_then(decode_key) {
          keys.push(std::rc::Rc::<str>::from(key));
        }
      }
      keys.sort_unstable();
      std::rc::Rc::new(keys)`,
  }[operation];
  return `{
    let store = ${input};
    ${kvStorage}
    ${key === undefined ? "" : `let key = ${key};
      ${value === undefined ? "" : `let value = ${value};`}
      if !valid_key(&key) { ${emitThrow(`"${operation}: invalid store key"`)} }
      let file = filename(&key);`}
    let dir = ${borrowHandle("store", "jayess_cap_std::fs::Dir", "key-value store")};
    ${action()}
  }`;
}
