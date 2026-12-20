use std::{
    ffi::OsStr,
    process::{Command, Stdio},
};

pub(crate) fn spawn(command: &mut Command) -> bool {
    let Ok(mut child) = command
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
    else {
        return false;
    };
    std::thread::spawn(move || {
        let _ = child.wait();
    });
    true
}

#[cfg(windows)]
pub(crate) fn open(item: &OsStr) -> bool {
    use std::{
        ffi::c_void,
        os::windows::ffi::OsStrExt,
        ptr::{null, null_mut},
    };

    #[link(name = "shell32")]
    unsafe extern "system" {
        fn ShellExecuteW(
            window: *mut c_void,
            verb: *const u16,
            file: *const u16,
            parameters: *const u16,
            directory: *const u16,
            show: i32,
        ) -> *mut c_void;
    }

    let verb: Vec<u16> = "open\0".encode_utf16().collect();
    let item: Vec<u16> = item.encode_wide().chain(std::iter::once(0)).collect();
    // Both NUL-terminated arguments stay alive for the system call.
    unsafe {
        ShellExecuteW(null_mut(), verb.as_ptr(), item.as_ptr(), null(), null(), 1) as isize > 32
    }
}

#[cfg(any(target_os = "linux", target_os = "macos"))]
pub(crate) fn open(item: &OsStr) -> bool {
    let opener = if cfg!(target_os = "macos") {
        "open"
    } else {
        "xdg-open"
    };
    spawn(Command::new(opener).arg(item))
}

#[cfg(not(any(windows, target_os = "linux", target_os = "macos")))]
pub(crate) fn open(_: &OsStr) -> bool {
    false
}
