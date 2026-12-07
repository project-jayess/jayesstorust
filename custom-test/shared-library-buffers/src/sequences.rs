use std::path::Path;
#[path = "buffer_sequences.rs"]
mod buffer_sequences;

#[repr(C)]
struct View<T> {
    data: *const T,
    length: usize,
}

#[repr(C)]
struct Owned<T> {
    data: *mut T,
    length: usize,
}

#[repr(C)]
struct Optional<T> {
    present: u8,
    value: T,
}

#[repr(C)]
struct Numbers {
    values: Owned<f64>,
}

pub(super) fn verify(path: &Path) {
    buffer_sequences::verify(path);
    let numbers: unsafe extern "C" fn(View<f64>) -> Numbers =
        unsafe { std::mem::transmute(super::symbol(path, c"numbers")) };
    let flags: unsafe extern "C" fn(Optional<View<u8>>) -> Optional<Owned<u8>> =
        unsafe { std::mem::transmute(super::symbol(path, c"flags")) };
    let free_numbers: unsafe extern "C" fn(Numbers) =
        unsafe { std::mem::transmute(super::symbol(path, c"jayess_free_return_numbers")) };
    let free_flags: unsafe extern "C" fn(Owned<u8>) =
        unsafe { std::mem::transmute(super::symbol(path, c"jayess_free_boolean_sequence")) };

    let mut input = [19.0, 23.0, f64::INFINITY];
    let returned = unsafe {
        numbers(View {
            data: input.as_ptr(),
            length: input.len(),
        })
    };
    input.fill(0.0);
    assert_eq!(returned.values.length, 3);
    assert_eq!(
        unsafe { std::slice::from_raw_parts(returned.values.data, returned.values.length) },
        &[19.0, 23.0, f64::INFINITY]
    );
    unsafe {
        free_numbers(returned);
    }

    let input = [2, 0, 255];
    let returned = unsafe {
        flags(Optional {
            present: 1,
            value: View {
                data: input.as_ptr(),
                length: input.len(),
            },
        })
    };
    assert_eq!(returned.present, 1);
    assert_eq!(returned.value.length, 3);
    assert_eq!(
        unsafe { std::slice::from_raw_parts(returned.value.data, returned.value.length) },
        &[1, 0, 1]
    );
    unsafe {
        free_flags(returned.value);
    }

    for present in [0, 1] {
        let empty = unsafe {
            flags(Optional {
                present,
                value: View {
                    data: std::ptr::null(),
                    length: 0,
                },
            })
        };
        assert_eq!(empty.present, present);
        assert!(empty.value.data.is_null());
        assert_eq!(empty.value.length, 0);
        unsafe {
            free_flags(empty.value);
        }
    }
}
