#![cfg(windows)]

use std::{cell::Cell, ffi::{c_char, c_void}, ptr};

thread_local! { static SANDBOX: Cell<*mut c_void> = const { Cell::new(ptr::null_mut()) }; }

pub(crate) fn sandbox() -> Result<*mut c_void, String> {
    let info = SANDBOX.with(Cell::get);
    if info.is_null() { return Err("Windows CEF requires the packaged sandbox bootstrap".into()); }
    Ok(info)
}

fn run(info: *mut c_void) -> i32 {
    if info.is_null() {
        eprintln!("Chromium did not provide its Windows sandbox context");
        return 1;
    }
    SANDBOX.with(|active| active.set(info));
    let result = std::panic::catch_unwind(|| crate::jayess_cef_process::execute_subprocess(info).unwrap_or_else(crate::jayess_cef_main));
    SANDBOX.with(|active| active.set(ptr::null_mut()));
    result.unwrap_or(1)
}

#[unsafe(no_mangle)]
pub extern "C" fn RunWinMain(_instance: *mut c_void, _command_line: *mut u16, _show: i32,
    info: *mut c_void, _version: *mut c_void) -> i32 {
    run(info)
}

#[unsafe(no_mangle)]
pub extern "C" fn RunConsoleMain(_argc: i32, _argv: *mut *mut c_char, info: *mut c_void, _version: *mut c_void) -> i32 {
    run(info)
}
