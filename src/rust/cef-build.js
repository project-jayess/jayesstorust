export const cefBundleBinary = "jayess_cef_bundle";
export const cefBundleSources = ["jayess_cef_bundle.rs", "jayess_cef_framework.rs", "jayess_cef_plist.rs"];
export const cefClientManifest = `[lib]
path = "src/main.rs"
crate-type = ["cdylib"]

[[bin]]
name = "${cefBundleBinary}"
path = "src/${cefBundleBinary}.rs"`;
export const cefLauncherFile = "jayess_cef_launcher.exe";

export function cefLinkerSetup(consoleEnabled, iconFile = "") {
  const bootstrap = consoleEnabled ? "bootstrapc.exe" : "bootstrap.exe";
  const icon = iconFile === "" ? "" : `\n        jayess_icon_build::embed_bootstrap("src/${iconFile}", &launcher);`;
  return `    match std::env::var("CARGO_CFG_TARGET_OS").as_deref() {
    Ok("windows") => {
        let cef = std::env::var_os("DEP_CEF_DLL_WRAPPER_CEF_DIR").expect("Cargo must provide the Windows CEF distribution");
        let bootstrap = std::path::PathBuf::from(cef).join("${bootstrap}");
        let launcher = std::path::PathBuf::from(std::env::var_os("OUT_DIR").expect("Cargo must set OUT_DIR")).join("${cefLauncherFile}");
        println!("cargo:rerun-if-changed={}", bootstrap.display());
        std::fs::copy(&bootstrap, &launcher).unwrap_or_else(|error| panic!("Cannot stage {}: {error}", bootstrap.display()));${icon}
    }
    Ok("linux") => println!("cargo:rustc-link-arg=-Wl,-rpath,$ORIGIN"),
    Ok("macos") => {
        let cef = std::env::var_os("DEP_CEF_DLL_WRAPPER_CEF_DIR").expect("Cargo must provide the macOS CEF distribution");
        let framework = std::path::PathBuf::from(cef).join("Chromium Embedded Framework.framework");
        let out = std::path::PathBuf::from(std::env::var_os("OUT_DIR").expect("Cargo must set OUT_DIR"));
        println!("cargo:rerun-if-changed={}", framework.display());
        std::fs::write(out.join("jayess_cef_framework.txt"), framework.to_str().expect("CEF framework path must be UTF-8"))
            .expect("Cannot record the CEF framework path");
    }
    _ => (),
    }
`;
}
