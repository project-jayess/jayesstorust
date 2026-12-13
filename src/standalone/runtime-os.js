import { homeEnvironmentKeys, hostArchitecture, hostnameEnvironmentKeys, hostNewline, hostPlatform } from "../rust/host-os-values.js";

export function runtime_os() {
  return `
fn os_environment(keys: &[&str], operation: &str) -> V {
    keys.iter().filter_map(std::env::var_os).find(|value| !value.is_empty())
        .map_or(V::Null, |value| native_text(value, operation))
}

pub fn os_platform(_args: Vec<V>) -> V { V::text(${hostPlatform}) }
pub fn os_arch(_args: Vec<V>) -> V { V::text(${hostArchitecture}) }
pub fn os_newline(_args: Vec<V>) -> V { V::text(${hostNewline}) }
pub fn os_tmpDir(_args: Vec<V>) -> V { native_text(std::env::temp_dir().into_os_string(), "os.tmpDir") }
pub fn os_homeDir(_args: Vec<V>) -> V { os_environment(${homeEnvironmentKeys}, "os.homeDir") }
pub fn os_hostname(_args: Vec<V>) -> V { os_environment(${hostnameEnvironmentKeys}, "os.hostname") }
`;
}
