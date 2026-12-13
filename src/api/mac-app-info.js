const xmlEscapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;" };

export function appInfo(name, executable, icon) {
  const identifier = name.toLowerCase().match(/[a-z0-9-]+/gu)?.join(".") || "app";
  const fields = {
    CFBundleIdentifier: `org.jayess.${identifier}`,
    CFBundleName: name,
    CFBundleExecutable: executable,
    CFBundleIconFile: icon,
    CFBundlePackageType: "APPL",
    CFBundleInfoDictionaryVersion: "6.0",
  };
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
    '<plist version="1.0">', "<dict>",
    ...Object.entries(fields).map(([key, text]) =>
      `  <key>${key}</key><string>${text.replace(/[&<>]/gu, (character) => xmlEscapes[character])}</string>`),
    "</dict>", "</plist>", "",
  ].join("\n");
}
