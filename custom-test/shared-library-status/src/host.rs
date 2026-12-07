#[path = "../../shared-library-loader.rs"]
mod loader;
mod tagged;
use loader::symbol;

#[repr(C)]
struct Buffer {
    data: *mut u8,
    length: usize,
}

#[repr(C)]
struct Record {
    total: f64,
    label: Buffer,
}

#[repr(C)]
struct Status {
    ok: u8,
    value: Record,
    error: Buffer,
}

#[repr(C)]
struct UnitStatus {
    ok: u8,
    error: Buffer,
}

fn main() {
    let path = std::env::args_os()
        .nth(1)
        .map(std::path::PathBuf::from)
        .unwrap_or_else(|| {
            let name = format!(
                "{}jayess_program{}",
                std::env::consts::DLL_PREFIX,
                std::env::consts::DLL_SUFFIX
            );
            std::env::current_exe().unwrap().with_file_name(name)
        });
    let guarded: unsafe extern "C" fn(u8) -> Status =
        unsafe { std::mem::transmute(symbol(&path, c"guarded")) };
    let notify: unsafe extern "C" fn(u8) -> UnitStatus =
        unsafe { std::mem::transmute(symbol(&path, c"notify")) };
    let free: unsafe extern "C" fn(Status) =
        unsafe { std::mem::transmute(symbol(&path, c"jayess_free_status_guarded")) };
    let free_unit: unsafe extern "C" fn(UnitStatus) =
        unsafe { std::mem::transmute(symbol(&path, c"jayess_free_status_notify")) };

    if std::env::args_os().nth(2).as_deref() == Some(std::ffi::OsStr::new("--init-failure")) {
        for expected in [
            "startup failed",
            "Jayess module initialization did not complete",
        ] {
            let failure = unsafe { guarded(1) };
            assert_eq!(failure.ok, 0);
            let message =
                unsafe { std::slice::from_raw_parts(failure.error.data, failure.error.length) };
            assert_eq!(message, expected.as_bytes());
            unsafe { free(failure) };
        }
        println!("42");
        return;
    }

    let failure = unsafe { guarded(0) };
    assert_eq!(failure.ok, 0);
    assert_eq!(failure.value.total, 0.0);
    assert!(failure.value.label.data.is_null());
    assert_eq!(
        unsafe { std::slice::from_raw_parts(failure.error.data, failure.error.length) },
        b"request declined"
    );
    unsafe {
        free(failure);
    }

    let success = unsafe { guarded(1) };
    assert_eq!(success.ok, 1);
    assert_eq!(success.value.total, 42.0);
    assert_eq!(
        unsafe { std::slice::from_raw_parts(success.value.label.data, success.value.label.length) },
        b"ready"
    );
    assert!(success.error.data.is_null());
    unsafe {
        free(success);
    }

    let unit_error = unsafe { notify(0) };
    assert_eq!(unit_error.ok, 0);
    assert_eq!(unit_error.error.length, 0);
    unsafe {
        free_unit(unit_error);
    }
    let unit_success = unsafe { notify(1) };
    assert_eq!(unit_success.ok, 1);
    unsafe { free_unit(unit_success) };
    tagged::verify(&path);
    println!("42");
}
