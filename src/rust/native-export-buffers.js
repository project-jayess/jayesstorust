import { isNullableType } from "../semantic/value-types.js";
import { disposeNativeValue } from "./native-export-release.js";
import { ownedNativeBuffer, readNativeBuffer } from "./native-abi-buffer-runtime.js";

export const bufferViewName = "JayessBufferView";
const view = { name: bufferViewName, fields: [["data", "*const u8"], ["length", "usize"]] };
const owned = { name: "JayessOwnedBuffer", fields: [["data", "*mut u8"], ["length", "usize"]] };
export const freeBufferName = "jayess_free_buffer";

export function nativeExportBuffer(type, source, input) {
  const optional = isNullableType(type);
  const valueType = optional ? type.inner : type;
  if (valueType !== "string" && valueType !== "bytes") return undefined;

  const layout = input ? view : owned;
  const convert = (value) => {
    if (input) {
      const code = `unsafe { jayess_read_buffer(&${value}) }`;
      return valueType === "string" ? `std::rc::Rc::<str>::from(String::from_utf8_lossy(${code}).as_ref())`
        : `std::rc::Rc::new(std::cell::RefCell::new((${code}).to_vec()))`;
    }
    return valueType === "string" ? `jayess_make_buffer((${value}).as_bytes())`
      : `{ let result = jayess_make_buffer(&(${value}).borrow()); result }`;
  };
  const name = optional ? `JayessOptional${layout.name.slice("Jayess".length)}` : layout.name;
  const declarations = optional ? [layout, { name, fields: [["present", "u8"], ["value", layout.name]] }] : [layout];
  if (input) {
    const value = optional
      ? `if ${source}.present != 0 { Some(${convert(`${source}.value`)}) } else { None }`
      : convert(source);
    return { abiType: name, parameter: `${source}: ${name}`, declarations, input: value };
  }
  const result = optional ? `match (${source}).as_ref() {
    Some(value) => ${name} { present: 1, value: ${convert("value")} },
    None => ${name}::default(),
  }` : convert(source);
  return { abiType: name, suffix: ` -> ${name}`, declarations, result,
    dispose: disposeNativeValue(freeBufferName, optional) };
}

export function nativeBufferSupport(declarations) {
  const rust = [];
  const signatures = [];
  if (declarations.has(view.name)) rust.push(readNativeBuffer);
  if (declarations.has(owned.name)) {
    rust.push(ownedNativeBuffer);
    signatures.push({ name: freeBufferName, parameters: [owned.name] });
  }
  return { rust, signatures };
}
