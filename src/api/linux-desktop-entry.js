const escapes = { "\\": "\\\\", "\n": "\\n", "\r": "\\r", "\t": "\\t" };

function value(text) {
  return text.replace(/[\\\n\r\t]/gu, (character) => escapes[character]);
}

function argument(text) {
  const escaped = text.replace(/[\\\x60"$]/gu, (character) => "\\" + character).replaceAll("%", "%%");
  return `"${escaped}"`;
}

export function desktopEntry(name, executable, icon) {
  const path = argument(executable);
  // GIO parses a command token containing '=' as an environment assignment.
  const command = executable.includes("=") ? `/bin/sh -c ${argument('exec "$1"')} jayess ${path}` : path;
  return [
    "[Desktop Entry]", "Type=Application", `Name=${value(name)}`,
    `Exec=${value(command)}`, `Icon=${value(icon)}`, "Terminal=false", "",
  ].join("\n");
}
