use std::fmt::Write;

pub fn identifier(label: &str) -> String {
    let name = label.to_ascii_lowercase();
    let parts: Vec<_> = name
        .split(|character: char| !character.is_ascii_alphanumeric() && character != '-')
        .filter(|part| !part.is_empty())
        .collect();
    if parts.is_empty() {
        "org.jayess.app".into()
    } else {
        format!("org.jayess.{}", parts.join("."))
    }
}

pub fn app(name: &str, label: &str, identifier: &str, helper: bool, icon: bool) -> String {
    let mut plist = String::from(concat!(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n",
        "<!DOCTYPE plist PUBLIC \"-//Apple//DTD PLIST 1.0//EN\" ",
        "\"http://www.apple.com/DTDs/PropertyList-1.0.dtd\">\n",
        "<plist version=\"1.0\"><dict>\n",
    ));
    for (key, value) in [
        ("CFBundleIdentifier", identifier),
        ("CFBundleName", name),
        ("CFBundleDisplayName", label),
        ("CFBundleExecutable", name),
        ("CFBundlePackageType", "APPL"),
        ("CFBundleInfoDictionaryVersion", "6.0"),
        ("CFBundleVersion", "1"),
    ] {
        let value = value
            .replace('&', "&amp;")
            .replace('<', "&lt;")
            .replace('>', "&gt;");
        let value: String = value
            .chars()
            .filter(|character| !character.is_control())
            .collect();
        writeln!(plist, "  <key>{key}</key><string>{value}</string>").unwrap();
    }
    if helper {
        plist.push_str("  <key>LSUIElement</key><true/>\n");
    }
    if icon {
        plist.push_str("  <key>CFBundleIconFile</key><string>AppIcon.icns</string>\n");
    }
    plist.push_str("</dict></plist>\n");
    plist
}
