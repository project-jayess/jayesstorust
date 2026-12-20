#![cfg(target_os = "macos")]

use crate::{jayess_cef_macos_app, jayess_cef_process};
use jayess_cef_native::{self as cef, args::Args, library_loader::LibraryLoader, sandbox::Sandbox};
use std::{path::Path, ptr};

const FRAMEWORK: &str = "Chromium Embedded Framework.framework";

pub(crate) fn launch(run: fn() -> i32) -> Result<i32, String> {
    let executable = std::env::current_exe().map_err(|error| error.to_string())?;
    let binaries = executable
        .parent()
        .ok_or("Cannot locate the CEF executable directory")?;
    let helper = binaries
        .ancestors()
        .nth(3)
        .and_then(Path::file_name)
        .is_some_and(|name| name == "Frameworks");
    let frameworks = if helper {
        binaries.join("../../..")
    } else {
        binaries.join("../Frameworks")
    };
    let framework = frameworks.join(FRAMEWORK);
    if !framework.join("Chromium Embedded Framework").is_file() {
        return Err("Start the CEF executable from its packaged macOS app bundle".into());
    }
    let _sandbox = if helper {
        if !framework.join("Libraries/libcef_sandbox.dylib").is_file() {
            return Err("The CEF bundle is missing libcef_sandbox.dylib".into());
        }
        let mut sandbox = Sandbox::new();
        sandbox.initialize(Args::new().as_main_args());
        Some(sandbox)
    } else {
        None
    };
    let loader = LibraryLoader::new(&executable, helper);
    if !loader.load() {
        return Err("Could not load the CEF framework from the app bundle".into());
    }
    if helper {
        return jayess_cef_process::execute_subprocess(ptr::null_mut())
            .ok_or_else(|| "CEF helper must be started by the browser process".into());
    }
    cef::api_hash(cef::sys::CEF_API_VERSION_LAST, 0);
    jayess_cef_macos_app::prepare()?;
    // Keep the framework loaded through process exit, including application errors.
    std::process::exit(run());
}
