use std::ffi::{c_char, c_void, CStr, OsStr};
mod array_result;
mod optional_aggregate;

fn main() {
    let path = std::env::args_os().nth(1).unwrap_or_else(|| {
        let name = format!(
            "{}jayess_program{}",
            std::env::consts::DLL_PREFIX,
            std::env::consts::DLL_SUFFIX,
        );
        std::env::current_exe().expect("resolve the executable path").with_file_name(name).into_os_string()
    });
    let address = symbol(&path, c"multiply");
    assert!(!address.is_null(), "could not load multiply from the shared library");
    // The generated Jayess ABI declares this symbol with exactly this C signature.
    let multiply: unsafe extern "C" fn(f64, f64) -> f64 = unsafe { std::mem::transmute(address) };
    let result = unsafe { multiply(6.0, 7.0) };
    assert_eq!(result, 42.0);
    let save = symbol(&path, c"save");
    let is_ready = symbol(&path, c"isReady");
    assert!(!save.is_null() && !is_ready.is_null(), "could not load scalar exports");
    let save: unsafe extern "C" fn(f64) = unsafe { std::mem::transmute(save) };
    let is_ready: unsafe extern "C" fn() -> u8 = unsafe { std::mem::transmute(is_ready) };
    assert_eq!(unsafe { is_ready() }, 0);
    unsafe { save(result) };
    assert_eq!(unsafe { is_ready() }, 1);
    let set_when = symbol(&path, c"setWhen");
    assert!(!set_when.is_null(), "could not load setWhen");
    let set_when: unsafe extern "C" fn(u8, f64) = unsafe { std::mem::transmute(set_when) };
    unsafe { set_when(0, 0.0) };
    assert_eq!(unsafe { is_ready() }, 1);
    unsafe { set_when(2, 0.0) };
    assert_eq!(unsafe { is_ready() }, 0);
    verify_nullable_results(&path);
    array_result::verify(&path);
    optional_aggregate::verify(&path);
    println!("Jayess library result: {result}");
}

fn verify_nullable_results(path: &OsStr) {
    #[repr(C)]
    struct OptionalNumber { present: u8, value: f64 }
    #[repr(C)]
    struct OptionalBoolean { present: u8, value: u8 }
    let number = symbol(path, c"maybeNumber");
    let boolean = symbol(path, c"maybeBoolean");
    assert!(!number.is_null() && !boolean.is_null(), "could not load nullable exports");
    let number: unsafe extern "C" fn(f64) -> OptionalNumber = unsafe { std::mem::transmute(number) };
    let boolean: unsafe extern "C" fn(f64) -> OptionalBoolean = unsafe { std::mem::transmute(boolean) };
    for (input, present, expected) in [(-1.0, 0, 0.0), (0.0, 1, 0.0), (42.0, 1, 42.0)] {
        let value = unsafe { number(input) };
        assert_eq!((value.present, value.value), (present, expected));
        let value = unsafe { boolean(input) };
        assert_eq!((value.present, value.value), (present, u8::from(input == 42.0)));
    }
    let use_optional = symbol(path, c"useOptional");
    assert!(!use_optional.is_null(), "could not load useOptional");
    let use_optional: unsafe extern "C" fn(OptionalNumber, OptionalBoolean) -> f64 =
        unsafe { std::mem::transmute(use_optional) };
    assert_eq!(unsafe { use_optional(number(-1.0), boolean(42.0)) }, 42.0);
    assert_eq!(unsafe { use_optional(number(0.0), boolean(42.0)) }, 0.0);
    assert_eq!(unsafe { use_optional(number(42.0), boolean(0.0)) }, 2.0);
    let absent = OptionalBoolean { present: 0, value: 255 };
    assert_eq!(unsafe { use_optional(number(42.0), absent) }, 1.0);
}

#[cfg(windows)]
fn symbol(path: &OsStr, name: &CStr) -> *mut c_void {
    use std::os::windows::ffi::OsStrExt;

    #[link(name = "kernel32")]
    extern "system" {
        fn LoadLibraryW(path: *const u16) -> *mut c_void;
        fn GetProcAddress(module: *mut c_void, name: *const c_char) -> *mut c_void;
    }

    let wide: Vec<u16> = path.encode_wide().chain([0]).collect();
    let handle = unsafe { LoadLibraryW(wide.as_ptr()) };
    assert!(!handle.is_null(), "could not load the shared library");
    unsafe { GetProcAddress(handle, name.as_ptr()) }
}

#[cfg(unix)]
fn symbol(path: &OsStr, name: &CStr) -> *mut c_void {
    use std::ffi::CString;
    use std::os::unix::ffi::OsStrExt;

    #[cfg_attr(target_os = "linux", link(name = "dl"))]
    extern "C" {
        fn dlopen(path: *const c_char, flags: std::ffi::c_int) -> *mut c_void;
        fn dlsym(handle: *mut c_void, name: *const c_char) -> *mut c_void;
    }

    let path = CString::new(path.as_bytes()).expect("shared library path must contain no NUL");
    let handle = unsafe { dlopen(path.as_ptr(), 2) };
    assert!(!handle.is_null(), "could not load the shared library");
    unsafe { dlsym(handle, name.as_ptr()) }
}
