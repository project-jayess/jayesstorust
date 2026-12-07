use super::{symbol, Buffer, View};
use std::path::Path;

#[repr(C)]
struct Optional<T> {
    present: u8,
    value: T,
}

#[repr(C)]
struct Sequence<P> {
    data: P,
    length: usize,
}

#[repr(C)]
struct Entry<T> {
    key: T,
    value: Optional<T>,
}

type Input = Optional<Sequence<*const Entry<View>>>;

#[repr(C)]
struct Result {
    entries: Optional<Sequence<*mut Entry<Buffer>>>,
}

pub(super) fn verify(path: &Path) {
    let dictionary: unsafe extern "C" fn(Input) -> Result =
        unsafe { std::mem::transmute(symbol(path, c"dictionary")) };
    let release: unsafe extern "C" fn(Result) =
        unsafe { std::mem::transmute(symbol(path, c"jayess_free_return_dictionary")) };
    let entry = |key, bytes, present| Entry {
        key: View::new(key),
        value: Optional {
            present,
            value: View::new(bytes),
        },
    };
    let rows = [
        entry(b"b", b"", 0),
        entry(b"a", &[19], 1),
        entry(b"a", &[42], 1),
    ];
    for present in [0, 1] {
        let result = unsafe {
            dictionary(Optional {
                present,
                value: Sequence {
                    data: rows.as_ptr(),
                    length: rows.len(),
                },
            })
        };
        assert_eq!(result.entries.present, present);
        if present == 1 {
            assert_eq!(result.entries.value.length, 3);
            let entries = unsafe {
                std::slice::from_raw_parts(result.entries.value.data, result.entries.value.length)
            };
            assert_eq!(entries[0].key.bytes(), b"a");
            assert_eq!(entries[0].value.present, 1);
            assert_eq!(entries[0].value.value.bytes(), &[42]);
            assert_eq!(entries[1].key.bytes(), b"b");
            assert_eq!(entries[1].value.present, 0);
            assert_eq!(entries[2].key.bytes(), b"z");
            assert_eq!(entries[2].value.present, 0);
        }
        unsafe { release(result) };
    }
}
