import { emitThrow } from "./emit-exceptions.js";

export function prepareRustNativeText({ family, slice, buffer, ownership }, value, setup, lifted) {
  if (family === "cString") return prepareRustCString(ownership, value, setup, lifted);
  const fromText = (text) => {
    if (ownership === "borrowedSlice") return `${slice}::new(${text})`;
    if (ownership === "boxedSlice") return `Box::<${slice}>::from(${slice}::new(${text}))`;
    return `${buffer}::from(${text})`;
  };
  const converted = lifted ? `${value}.as_deref().map(|text| ${fromText("text")})` : fromText(`&*${value}`);
  if (ownership !== "borrowedBuffer") return converted;
  const storage = `${value}_text`;
  setup.push(`let ${storage} = ${converted};`);
  return lifted ? `${storage}.as_ref()` : `&${storage}`;
}

function prepareRustCString(ownership, value, setup, lifted) {
  const failure = emitThrow('"Rust C string input contains a NUL byte"');
  const boxed = ownership === "boxedSlice" ? ".into_boxed_c_str()" : "";
  const fromText = (text) => `std::ffi::CString::new((${text}).as_bytes()).unwrap_or_else(|_| { ${failure} })${boxed}`;
  const converted = lifted ? `${value}.as_deref().map(|text| ${fromText("text")})` : fromText(`&*${value}`);
  if (ownership !== "borrowedSlice" && ownership !== "borrowedBuffer") return converted;
  const storage = `${value}_c_string`;
  setup.push(`let ${storage} = ${converted};`);
  if (ownership === "borrowedBuffer") return lifted ? `${storage}.as_ref()` : `&${storage}`;
  return lifted ? `${storage}.as_ref().map(std::ffi::CString::as_c_str)` : `${storage}.as_c_str()`;
}

export function emitRustNativeTextResult(kind, value) {
  const source = kind === "component" ? `(${value}).as_os_str()` : `(${value})`;
  if (kind === "cString") {
    const failure = emitThrow('"Rust C string result is not UTF-8"');
    return `std::rc::Rc::<str>::from(${source}.to_str().unwrap_or_else(|_| { ${failure} }))`;
  }
  const name = kind === "osString" ? "OS string" : "path";
  const failure = emitThrow(JSON.stringify(`Rust ${name} result is not UTF-8`));
  return `std::rc::Rc::<str>::from(${source}.to_str().unwrap_or_else(|| { ${failure} }))`;
}
