import { emitThrow } from "./emit-exceptions.js";

const ownedString = (value) => `std::rc::Rc::<str>::from(${value})`;

function fromOsString(value, operation) {
  const invalid = emitThrow(`"${operation}: value is not UTF-8"`);
  return ownedString(`${value}.into_string().unwrap_or_else(|_| { ${invalid} })`);
}

function environment(keys, operation) {
  return `${keys}.iter()
    .filter_map(|key| std::env::var_os(key))
    .find(|value| !value.is_empty())
    .map(|value| ${fromOsString("value", operation)})`;
}

export function emitOs(operation) {
  switch (operation) {
    case "os.platform":
      return ownedString(`match std::env::consts::OS {
        "macos" => "darwin",
        known @ ("linux" | "windows" | "freebsd") => known,
        _ if cfg!(unix) => "unix",
        _ => "unknown",
      }`);
    case "os.arch":
      return ownedString(`match std::env::consts::ARCH {
        "x86_64" => "x64",
        "aarch64" => "arm64",
        known @ ("x86" | "arm") => known,
        _ => "unknown",
      }`);
    case "os.homeDir":
      return environment('(if cfg!(windows) { &["USERPROFILE", "HOME"][..] } else { &["HOME"][..] })', operation);
    case "os.hostname":
      return environment('(if cfg!(windows) { ["COMPUTERNAME", "HOSTNAME"] } else { ["HOSTNAME", "COMPUTERNAME"] })', operation);
    case "os.tmpDir":
      return fromOsString("std::env::temp_dir().into_os_string()", operation);
    case "os.newline":
      return ownedString('if cfg!(windows) { "\\r\\n" } else { "\\n" }');
    default:
      throw new TypeError(`Unsupported OS intrinsic: ${operation}`);
  }
}
