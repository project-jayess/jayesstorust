import { emitThrow } from "./emit-exceptions.js";
import { homeEnvironmentKeys, hostArchitecture, hostnameEnvironmentKeys, hostNewline, hostPlatform } from "./host-os-values.js";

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
      return ownedString(hostPlatform);
    case "os.arch":
      return ownedString(hostArchitecture);
    case "os.homeDir":
      return environment(homeEnvironmentKeys, operation);
    case "os.hostname":
      return environment(hostnameEnvironmentKeys, operation);
    case "os.tmpDir":
      return fromOsString("std::env::temp_dir().into_os_string()", operation);
    case "os.newline":
      return ownedString(hostNewline);
    default:
      throw new TypeError(`Unsupported OS intrinsic: ${operation}`);
  }
}
