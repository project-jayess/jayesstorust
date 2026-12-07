use super::{symbol, Buffer};
use std::path::Path;

#[repr(C)]
struct View {
    data: *const u8,
    length: usize,
}

#[repr(C)]
struct Choice<T> {
    tag: usize,
    flag: u8,
    text: T,
}

#[repr(C)]
struct Status {
    ok: u8,
    value: Choice<Buffer>,
    error: Buffer,
}

pub(super) fn verify(path: &Path) {
    let relay: unsafe extern "C" fn(Choice<View>) -> Status =
        unsafe { std::mem::transmute(symbol(path, c"choice")) };
    let release: unsafe extern "C" fn(Status) =
        unsafe { std::mem::transmute(symbol(path, c"jayess_free_status_choice")) };
    let text = "é";
    for tag in [0, 1, 2, 99] {
        let result = unsafe {
            relay(Choice {
                tag,
                flag: 3,
                text: View {
                    data: text.as_ptr(),
                    length: text.len(),
                },
            })
        };
        if tag == 99 {
            assert_eq!(result.ok, 0);
            assert_eq!(
                unsafe { std::slice::from_raw_parts(result.error.data, result.error.length) },
                b"Invalid shared-library union tag"
            );
        } else {
            assert_eq!(result.ok, 1);
            assert_eq!(result.value.tag, tag);
            if tag == 1 {
                assert_eq!(result.value.flag, 1);
            }
            if tag == 2 {
                let buffer = &result.value.text;
                assert_eq!(
                    unsafe { std::slice::from_raw_parts(buffer.data, buffer.length) },
                    text.as_bytes()
                );
            }
        }
        unsafe { release(result) };
    }
}
