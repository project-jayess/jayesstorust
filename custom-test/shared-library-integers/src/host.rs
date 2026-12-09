#[path = "../../shared-library-loader.rs"]
mod loader;
use loader::symbol;
use std::path::PathBuf;

#[repr(C)]
struct Buffer {
    data: *mut u8,
    length: usize,
}

#[repr(C)]
struct OptionalU16 {
    present: u8,
    value: u16,
}

#[repr(C)]
struct Status<T> {
    ok: u8,
    value: T,
    error: Buffer,
}

fn main() {
    let path = std::env::args_os().nth(1).map(PathBuf::from).unwrap_or_else(|| {
        let name = format!("{}jayess_program{}", std::env::consts::DLL_PREFIX, std::env::consts::DLL_SUFFIX);
        std::env::current_exe().unwrap().with_file_name(name)
    });
    unsafe {
        let score: extern "C" fn(i16, u64) -> Status<i16> = std::mem::transmute(symbol(&path, c"score"));
        let maybe: extern "C" fn(OptionalU16) -> Status<OptionalU16> =
            std::mem::transmute(symbol(&path, c"maybe"));
        let free_score: extern "C" fn(Status<i16>) =
            std::mem::transmute(symbol(&path, c"jayess_free_status_score"));
        let free_maybe: extern "C" fn(Status<OptionalU16>) =
            std::mem::transmute(symbol(&path, c"jayess_free_status_maybe"));

        let checked = score(19, 23);
        assert_eq!((checked.ok, checked.value), (1, 42));
        free_score(checked);
        for (result, expected) in [
            (score(i16::MAX, 1), "C int16_t result requires a whole number in range"),
            (score(0, 1 << 53), "C uint64_t parameter is outside the Jayess safe integer range"),
        ] {
            assert_eq!(result.ok, 0);
            assert!(!result.error.data.is_null());
            let error = std::slice::from_raw_parts(result.error.data, result.error.length);
            assert_eq!(std::str::from_utf8(error).unwrap(), expected);
            free_score(result);
        }
        let present = maybe(OptionalU16 { present: 7, value: 42 });
        assert_eq!((present.ok, present.value.present, present.value.value), (1, 1, 42));
        free_maybe(present);
        let absent = maybe(OptionalU16 { present: 0, value: 65535 });
        assert_eq!((absent.ok, absent.value.present, absent.value.value), (1, 0, 0));
        free_maybe(absent);
    }
    println!("42");
}
