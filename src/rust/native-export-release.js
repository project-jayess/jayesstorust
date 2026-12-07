export function disposeNativeValue(release, optional) {
  return (value) => optional
    ? `if ${value}.present != 0 { ${release}(${value}.value); }`
    : `${release}(${value});`;
}

export function nativeRelease(name, layout) {
  if (!layout.dispose) return undefined;
  return {
    signature: { name, parameters: [layout.abiType] },
    rust: `#[no_mangle]
pub unsafe extern "C" fn ${name}(result: ${layout.abiType}) {
    unsafe { ${layout.dispose("result")} }
}`,
  };
}
