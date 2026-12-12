import { iconCodecSource } from "./application-icon-codec.js";
import { iconResourceSource } from "./application-icon-resource.js";

function linkSource() {
  return `
#[path = "jayess_icon_codec.rs"]
mod codec;
#[path = "jayess_icon_resource.rs"]
mod resource;

pub fn embed(path: &str) {
    println!("cargo:rerun-if-changed={path}");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("windows") {
        return;
    }
    if std::env::var("CARGO_CFG_TARGET_ENV").as_deref() != Ok("msvc") {
        panic!("Application icon embedding requires a Windows MSVC target");
    }
    let icon = codec::load(path).unwrap_or_else(|error| panic!("Cannot load application icon {path}: {error}"));
    let resource = resource::encode(&icon)
        .unwrap_or_else(|error| panic!("Cannot encode application icon {path}: {error}"));
    let out_dir = std::env::var_os("OUT_DIR").expect("Cargo must set OUT_DIR");
    let output = std::path::PathBuf::from(out_dir).join("jayess_app_icon.res");
    std::fs::write(&output, resource).expect("Cannot write application icon resource");
    println!("cargo:rustc-link-arg-bins={}", output.display());
}
`;
}

export function iconBuildSources(ico) {
  return [
    { filename: "jayess_icon_build.rs", source: linkSource() },
    { filename: "jayess_icon_codec.rs", source: iconCodecSource(ico) },
    { filename: "jayess_icon_resource.rs", source: iconResourceSource() },
  ];
}
