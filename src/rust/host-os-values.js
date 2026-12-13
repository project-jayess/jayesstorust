export const hostPlatform = `match std::env::consts::OS {
  "macos" => "darwin",
  known @ ("linux" | "windows" | "freebsd") => known,
  _ if cfg!(unix) => "unix",
  _ => "unknown",
}`;

export const hostArchitecture = `match std::env::consts::ARCH {
  "x86_64" => "x64",
  "aarch64" => "arm64",
  known @ ("x86" | "arm") => known,
  _ => "unknown",
}`;

export const homeEnvironmentKeys = '(if cfg!(windows) { &["USERPROFILE", "HOME"][..] } else { &["HOME"][..] })';
export const hostnameEnvironmentKeys = '(if cfg!(windows) { &["COMPUTERNAME", "HOSTNAME"][..] } else { &["HOSTNAME", "COMPUTERNAME"][..] })';
export const hostNewline = 'if cfg!(windows) { "\\r\\n" } else { "\\n" }';
