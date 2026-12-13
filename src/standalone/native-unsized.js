import { join } from "jayess:array";
import { slice, startsWith } from "jayess:string";
import { nativePointer } from "./native-pointer.js";

export function unsizedText(type) {
  const name = startsWith(type, "::") ? slice(type, 2) : type;
  if (name === "str" || name === "std::primitive::str" || name === "core::primitive::str") { return "str"; }
  if (name === "Path" || name === "std::path::Path") { return "std::path::Path"; }
  if (name === "OsStr" || name === "std::ffi::OsStr") { return "std::ffi::OsStr"; }
  if (name === "CStr" || name === "std::ffi::CStr" || name === "core::ffi::CStr") { return "std::ffi::CStr"; }
  return "";
}

export function unsizedInput(target, value) {
  const text = join(["runtime::text(", value, ")"], "");
  if (target === "str") { return text; }
  if (target === "std::ffi::CStr") {
    return join(["std::ffi::CString::new(", text,
      ").unwrap_or_else(|_| runtime::fault(\"A Rust C string cannot contain NUL bytes\")).as_c_str()"], "");
  }
  return join([target, "::new(", text, ")"], "");
}

export function nativeOwner(form, item, value, pinned = false) {
  const pointer = nativePointer(form);
  const pointee = item.form === "slice" ? "[_]" : unsizedText(item.type);
  if (pointee !== "") {
    const owner = join([pointer, "::<", pointee, ">::from(", value, ")"], "");
    return pinned ? join(["std::pin::Pin::new(", owner, ")"], "") : owner;
  }
  return join([pointer, pinned ? "::pin(" : "::new(", value, ")"], "");
}
