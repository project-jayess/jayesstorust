export function win32Dependency(features, support = []) {
  return {
    name: "windows", alias: "jayess_windows",
    location: { version: "=0.62.2", features }, target: "cfg(windows)", support,
  };
}
