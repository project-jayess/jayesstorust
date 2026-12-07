const slices = new Map([
  ["std::path::Path", { family: "path", slice: "std::path::Path", buffer: "std::path::PathBuf" }],
  ["std::ffi::OsStr", { family: "osString", slice: "std::ffi::OsStr", buffer: "std::ffi::OsString" }],
  ["std::ffi::CStr", { family: "cString", slice: "std::ffi::CStr", buffer: "std::ffi::CString" }],
]);
const buffers = new Map([...slices.values()].map((text) => [text.buffer, text]));

function standardPath(type) {
  return type?.replace(/^::/u, "");
}

export function rustNativeTextSlice(type) {
  return slices.get(standardPath(type));
}

export function rustNativeText(type) {
  const boxed = rustNativeTextSlice(/^Box<(.+)>$/u.exec(type)?.[1]);
  if (boxed) return { ...boxed, ownership: "boxedSlice" };
  const reference = /^&(?:'static )?(.+)$/u.exec(type)?.[1];
  const slice = rustNativeTextSlice(reference);
  if (slice) return { ...slice, ownership: "borrowedSlice" };
  const buffer = buffers.get(standardPath(reference ?? type));
  if (buffer) return { ...buffer, ownership: reference ? "borrowedBuffer" : "ownedBuffer" };
}

export function rustNativeTextResult(type) {
  const text = rustNativeText(type);
  if (text) return text.family;
  if (/^(?:::)?std::path::Component<(?:'static|'_)>$/u.test(type)) return "component";
}
