#[path = "../../shared-library-loader.rs"]
mod loader;

use loader::symbol;
use std::path::PathBuf;

#[repr(C)]
struct Buffer {
    data: *mut u8,
    length: usize,
}

impl Buffer {
    fn bytes(&self) -> &[u8] {
        if self.length == 0 {
            return &[];
        }
        unsafe { std::slice::from_raw_parts(self.data, self.length) }
    }
}

#[repr(C)]
struct View {
    data: *const u8,
    length: usize,
}

#[repr(C)]
struct Optional<T> {
    present: u8,
    value: T,
}

#[repr(C)]
struct Status<T> {
    ok: u8,
    value: T,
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
        .map(PathBuf::from)
        .unwrap_or_else(|| {
            let name = format!(
                "{}jayess_program-1.2.3{}",
                std::env::consts::DLL_PREFIX,
                std::env::consts::DLL_SUFFIX
            );
            std::env::current_exe().unwrap().with_file_name(name)
        });
    unsafe {
        verify(&path);
    }
    println!("42");
}

unsafe fn verify(path: &std::path::Path) {
    let guarded: unsafe extern "C" fn(u8, Optional<f64>) -> Status<f64> =
        std::mem::transmute(symbol(path, c"guarded"));
    let free_guarded: unsafe extern "C" fn(Status<f64>) =
        std::mem::transmute(symbol(path, c"jayess_free_status_guarded"));
    let store: unsafe extern "C" fn(f64) -> UnitStatus =
        std::mem::transmute(symbol(path, c"store"));
    let label: unsafe extern "C" fn(u8, View) -> Status<Optional<Buffer>> =
        std::mem::transmute(symbol(path, c"label"));
    let free_label: unsafe extern "C" fn(Status<Optional<Buffer>>) =
        std::mem::transmute(symbol(path, c"jayess_free_status_label"));
    let narrow: unsafe extern "C" fn(i16) -> Status<i16> =
        std::mem::transmute(symbol(path, c"narrow"));
    let wide: unsafe extern "C" fn(u64) -> Status<f64> = std::mem::transmute(symbol(path, c"wide"));
    let free: unsafe extern "C" fn(Buffer) =
        std::mem::transmute(symbol(path, c"jayess_free_buffer"));

    let error = guarded(
        0,
        Optional {
            present: 0,
            value: 0.0,
        },
    );
    assert_eq!(
        (error.ok, error.value, error.error.bytes()),
        (0, 0.0, &b"request declined"[..])
    );
    free_guarded(error);
    let first = guarded(
        1,
        Optional {
            present: 0,
            value: 100.0,
        },
    );
    assert_eq!((first.ok, first.value), (1, 42.0));
    assert_eq!(store(23.0).ok, 1);
    let next = guarded(
        1,
        Optional {
            present: 1,
            value: 19.0,
        },
    );
    assert_eq!((next.ok, next.value), (1, 42.0));

    let prefix = "résultat";
    let view = || View {
        data: prefix.as_ptr(),
        length: prefix.len(),
    };
    let absent = label(0, view());
    assert_eq!((absent.ok, absent.value.present), (1, 0));
    free_label(absent);
    let present = label(1, view());
    assert_eq!(
        (
            present.ok,
            present.value.present,
            present.value.value.bytes()
        ),
        (1, 1, "résultat 23".as_bytes())
    );
    free_label(present);

    let integer = narrow(41);
    assert_eq!((integer.ok, integer.value), (1, 42));
    for error in [narrow(i16::MAX).error, wide(u64::MAX).error] {
        assert!(!error.bytes().is_empty());
        free(error);
    }
}
