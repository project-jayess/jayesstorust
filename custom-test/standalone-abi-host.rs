use std::path::{Path, PathBuf};

#[repr(C)]
pub struct Slice<T> {
    pub data: *const T,
    pub length: usize,
}

impl<T> Slice<T> {
    pub fn view(value: &[T]) -> Self {
        Self {
            data: value.as_ptr(),
            length: value.len(),
        }
    }

    pub fn items(&self) -> &[T] {
        if self.length == 0 {
            return &[];
        }
        unsafe { std::slice::from_raw_parts(self.data, self.length) }
    }
}

#[repr(C)]
pub struct Optional<T> {
    pub present: u8,
    pub value: T,
}

#[repr(C)]
pub struct Status<T> {
    pub ok: u8,
    pub value: T,
    pub error: Slice<u8>,
}

pub fn run_host(checked: unsafe fn(&Path), plain: unsafe fn(&Path)) {
    let binary = std::env::current_exe().unwrap();
    let library = |name| binary.with_file_name(format!("{name}{}", std::env::consts::DLL_SUFFIX));
    let mut args = std::env::args_os().skip(1).map(PathBuf::from);
    unsafe {
        checked(&args.next().unwrap_or_else(|| library("checked")));
        plain(&args.next().unwrap_or_else(|| library("plain")));
    }
    println!("42");
}
