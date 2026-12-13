#[path = "../../shared-library-loader.rs"]
mod loader;

use loader::symbol;
use std::path::{Path, PathBuf};

#[repr(C)]
struct Buffer<T> {
    data: *const T,
    length: usize,
}

impl Buffer<u8> {
    fn bytes(&self) -> &[u8] {
        if self.length == 0 {
            return &[];
        }
        unsafe { std::slice::from_raw_parts(self.data, self.length) }
    }
}

#[repr(C)]
struct Point {
    score: f64,
    enabled: u8,
}

#[repr(C)]
struct OptionalPoint {
    present: u8,
    value: Point,
}

#[repr(C)]
struct Input {
    point: OptionalPoint,
    title: Buffer<u8>,
}

#[repr(C)]
struct Output {
    point: OptionalPoint,
    title: Buffer<u8>,
    total: f64,
}

#[repr(C)]
struct Status<T> {
    ok: u8,
    value: T,
    error: Buffer<u8>,
}

#[repr(C)]
struct Invalid {
    text: Buffer<u8>,
    number: f64,
}

#[repr(C)]
struct Empty {
    reserved: u8,
}

fn input(present: bool) -> Input {
    let title = "résultat";
    Input {
        point: OptionalPoint {
            present: u8::from(present),
            value: Point {
                score: 23.0,
                enabled: 1,
            },
        },
        title: Buffer {
            data: title.as_ptr(),
            length: title.len(),
        },
    }
}

unsafe fn verify_checked(path: &Path) {
    let round_trip: unsafe extern "C" fn(Input, f64) -> Status<Output> =
        std::mem::transmute(symbol(path, c"round_trip"));
    let release: unsafe extern "C" fn(Status<Output>) =
        std::mem::transmute(symbol(path, c"jayess_free_status_round_trip"));
    let success = round_trip(input(true), 19.0);
    assert_eq!(success.ok, 1);
    assert_eq!(success.value.total, 42.0);
    assert_eq!(success.value.title.bytes(), "résultat 42".as_bytes());
    assert_eq!(
        (
            success.value.point.present,
            success.value.point.value.enabled
        ),
        (1, 1)
    );
    release(success);

    let invalid: unsafe extern "C" fn(u8) -> Status<Invalid> =
        std::mem::transmute(symbol(path, c"invalid_result"));
    let release_invalid: unsafe extern "C" fn(Status<Invalid>) =
        std::mem::transmute(symbol(path, c"jayess_free_status_invalid_result"));
    for (arg, message) in [
        (0, "Expected a number"),
        (1, "Expected 2 elements in the native result"),
    ] {
        let error = invalid(arg);
        assert_eq!(error.ok, 0);
        assert_eq!(error.error.bytes(), message.as_bytes());
        release_invalid(error);
    }

    let blank: unsafe extern "C" fn(Empty) -> Status<Empty> =
        std::mem::transmute(symbol(path, c"blank"));
    let release_blank: unsafe extern "C" fn(Status<Empty>) =
        std::mem::transmute(symbol(path, c"jayess_free_status_blank"));
    let empty = blank(Empty { reserved: 0 });
    assert_eq!((empty.ok, empty.value.reserved), (1, 0));
    release_blank(empty);
}

unsafe fn verify_plain(path: &Path) {
    let round_trip: unsafe extern "C" fn(Input, f64) -> Output =
        std::mem::transmute(symbol(path, c"round_trip"));
    let release: unsafe extern "C" fn(Output) =
        std::mem::transmute(symbol(path, c"jayess_free_return_round_trip"));
    let value = round_trip(input(false), 42.0);
    assert_eq!((value.total, value.point.present), (42.0, 0));
    assert_eq!(value.title.bytes(), "résultat 42".as_bytes());
    release(value);
}

fn main() {
    let bin = std::env::current_exe().unwrap();
    let library = |name| bin.with_file_name(format!("{name}{}", std::env::consts::DLL_SUFFIX));
    let mut args = std::env::args_os().skip(1).map(PathBuf::from);
    unsafe {
        verify_checked(&args.next().unwrap_or_else(|| library("checked")));
        verify_plain(&args.next().unwrap_or_else(|| library("plain")));
    }
    println!("42");
}
