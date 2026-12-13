import { iconCodecSource } from "./application-icon-codec.js";
import { iconCoffSource } from "./application-icon-coff.js";
import { iconDirectorySource } from "./application-icon-directory.js";
import { iconResourceSource } from "./application-icon-resource.js";
import { iconImageSource } from "./application-icon-image.js";
import { desktopIconSource } from "./application-icon-desktop.js";

function linkSource() {
  return `
#[path = "jayess_icon_codec.rs"]
mod codec;
#[path = "jayess_icon_resource.rs"]
mod resource;
#[path = "jayess_icon_directory.rs"]
mod directory;
#[path = "jayess_icon_coff.rs"]
mod coff;
#[path = "jayess_icon_image.rs"]
mod image;
#[path = "jayess_icon_desktop.rs"]
mod desktop;

pub fn embed(path: &str) {
    println!("cargo:rerun-if-changed={path}");
    let out_dir = std::env::var_os("OUT_DIR").expect("Cargo must set OUT_DIR");
    let directory = std::path::Path::new(&out_dir);
    match std::env::var("CARGO_CFG_TARGET_OS").as_deref() {
        Ok("windows") => link_windows(path, directory),
        Ok(os @ ("linux" | "macos")) => desktop::stage(path, os, directory)
            .unwrap_or_else(|error| panic!("Cannot generate application icon {path}: {error}")),
        _ => {}
    }
}

fn link_windows(path: &str, directory: &std::path::Path) {
    let icon = codec::load(path).unwrap_or_else(|error| panic!("Cannot load application icon {path}: {error}"));
    let icon = resource::parse(&icon)
        .unwrap_or_else(|error| panic!("Cannot parse application icon {path}: {error}"));
    let (filename, resource) = match std::env::var("CARGO_CFG_TARGET_ENV").as_deref() {
        Ok("msvc") => ("jayess_app_icon.res", resource::encode(&icon)),
        Ok("gnu") => {
            let arch = std::env::var("CARGO_CFG_TARGET_ARCH").expect("Cargo must set the target architecture");
            let object = coff::encode(&icon, &arch)
                .unwrap_or_else(|error| panic!("Cannot encode application icon {path}: {error}"));
            ("jayess_app_icon.o", object)
        }
        _ => panic!("Unsupported Windows toolchain for application icons"),
    };
    let output = directory.join(filename);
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
    { filename: "jayess_icon_directory.rs", source: iconDirectorySource() },
    { filename: "jayess_icon_coff.rs", source: iconCoffSource() },
    { filename: "jayess_icon_image.rs", source: iconImageSource() },
    { filename: "jayess_icon_desktop.rs", source: desktopIconSource() },
  ];
}
