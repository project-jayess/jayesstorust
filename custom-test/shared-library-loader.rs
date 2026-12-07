use std::{
    ffi::{c_char, c_void, CStr},
    path::Path,
};

#[cfg(windows)]
pub fn symbol(path: &Path, name: &CStr) -> *mut c_void {
    use std::os::windows::ffi::OsStrExt;
    #[link(name = "kernel32")]
    extern "system" {
        fn LoadLibraryW(path: *const u16) -> *mut c_void;
        fn GetProcAddress(module: *mut c_void, name: *const c_char) -> *mut c_void;
    }
    let wide: Vec<_> = path.as_os_str().encode_wide().chain([0]).collect();
    let handle = unsafe { LoadLibraryW(wide.as_ptr()) };
    assert!(!handle.is_null());
    let address = unsafe { GetProcAddress(handle, name.as_ptr()) };
    assert!(!address.is_null(), "missing {name:?}");
    address
}

#[cfg(unix)]
pub fn symbol(path: &Path, name: &CStr) -> *mut c_void {
    use std::{ffi::CString, os::unix::ffi::OsStrExt};
    #[cfg_attr(target_os = "linux", link(name = "dl"))]
    extern "C" {
        fn dlopen(path: *const c_char, flags: std::ffi::c_int) -> *mut c_void;
        fn dlsym(module: *mut c_void, name: *const c_char) -> *mut c_void;
    }
    let path = CString::new(path.as_os_str().as_bytes()).unwrap();
    let handle = unsafe { dlopen(path.as_ptr(), 2) };
    assert!(!handle.is_null());
    let address = unsafe { dlsym(handle, name.as_ptr()) };
    assert!(!address.is_null(), "missing {name:?}");
    address
}
