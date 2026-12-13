import { tempPathRuntime } from "./filesystem-temp-runtime.js";
import { uuidDependency, uuidV4Runtime } from "./uuid-runtime.js";

export function emitFilesystemTemp(operation, [prefix, suffix], complete) {
  const directory = operation === "fs.tempDirectorySync";
  return `{
    let prefix = ${prefix};
    let suffix = ${suffix ?? '""'};
    ${uuidV4Runtime(uuidDependency.alias)}
    ${tempPathRuntime()}
    std::rc::Rc::<str>::from(${complete(`create_temp_path(&prefix, &suffix, ${directory})`)})
  }`;
}
