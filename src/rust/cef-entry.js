export const cefMainWrapper = `
#[cfg(not(any(windows, target_os = "macos")))]
fn main() {
    std::process::exit(crate::jayess_cef_process::subprocess().unwrap_or_else(jayess_cef_main));
}

#[cfg(target_os = "macos")]
fn main() {
    match crate::jayess_cef_macos_launch::launch(jayess_cef_main) {
        Ok(status) => std::process::exit(status),
        Err(error) => {
            eprintln!("{error}");
            std::process::exit(1);
        }
    }
}

#[cfg(windows)]
fn main() {
    eprintln!("Start the packaged CEF bootstrap executable beside the Jayess client DLL.");
    std::process::exit(1);
}
`;
