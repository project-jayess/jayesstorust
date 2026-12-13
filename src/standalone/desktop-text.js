import { join } from "jayess:array";
import { includes, replaceAll, slice, startsWith, toLower } from "jayess:string";

export function applicationName(name, fallback) {
  if (name === "") { return fallback; }
  for (const character of name) {
    if (!includes("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@/_.-", character)) {
      return fallback;
    }
  }
  return name;
}

function desktopValue(text) {
  const escaped = replaceAll(text, "\\", "\\\\");
  const lines = replaceAll(replaceAll(escaped, "\n", "\\n"), "\r", "\\r");
  return replaceAll(lines, "\t", "\\t");
}

function argument(text) {
  const escaped = replaceAll(text, "\\", "\\\\");
  const quotes = replaceAll(escaped, "\"", "\\\"");
  const substitutions = replaceAll(replaceAll(quotes, "$", "\\$"), "`", "\\`");
  return join(["\"", replaceAll(substitutions, "%", "%%"), "\""], "");
}

function command(executable) {
  const path = argument(executable);
  // GIO parses a command token containing '=' as an environment assignment.
  const value = includes(executable, "=") ? join(["/bin/sh -c ", argument('exec "$1"'), " jayess ", path], "") : path;
  return desktopValue(value);
}

export function desktopEntry(name, executable, icon) {
  return join(["[Desktop Entry]\nType=Application\nName=", desktopValue(name),
    "\nExec=", command(executable), "\nIcon=", desktopValue(icon), "\nTerminal=false\n"], "");
}

function xml(text) {
  const escaped = replaceAll(text, "&", "&amp;");
  return replaceAll(replaceAll(escaped, "<", "&lt;"), ">", "&gt;");
}

export function appInfo(name, executable) {
  const packageName = startsWith(name, "@") ? slice(name, 1) : name;
  const identifier = replaceAll(replaceAll(toLower(packageName), "/", "."), "_", "-");
  return join([
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n",
    "<!DOCTYPE plist PUBLIC \"-//Apple//DTD PLIST 1.0//EN\" \"http://www.apple.com/DTDs/PropertyList-1.0.dtd\">\n",
    "<plist version=\"1.0\">\n<dict>\n",
    "  <key>CFBundleIdentifier</key><string>org.jayess.", xml(identifier), "</string>\n",
    "  <key>CFBundleName</key><string>", xml(name), "</string>\n",
    "  <key>CFBundleExecutable</key><string>", xml(executable), "</string>\n",
    "  <key>CFBundleIconFile</key><string>AppIcon.icns</string>\n",
    "  <key>CFBundlePackageType</key><string>APPL</string>\n",
    "  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>\n",
    "</dict>\n</plist>\n",
  ], "");
}
