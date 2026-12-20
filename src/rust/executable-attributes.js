export function executableAttributes(executable = false, consoleEnabled = true) {
  return executable && !consoleEnabled ? '#![cfg_attr(windows, windows_subsystem = "windows")]\n' : "";
}
