use super::{symbol, Buffer, View};
use std::path::Path;

#[repr(C)]
struct Optional<T> {
    present: u8,
    value: T,
}

#[repr(C)]
struct Sequence<T> {
    data: T,
    length: usize,
}

type Input<T> = Sequence<*const Optional<T>>;
type Output<T> = Sequence<*mut Optional<T>>;

fn input<T>(items: &[Optional<T>]) -> Input<T> {
    Sequence {
        data: items.as_ptr(),
        length: items.len(),
    }
}

unsafe fn check<T>(sequence: &Output<T>, expected: impl FnOnce(&T)) {
    assert_eq!(sequence.length, 2);
    let entries = unsafe { std::slice::from_raw_parts(sequence.data, sequence.length) };
    assert_eq!(entries[0].present, 0);
    assert_eq!(entries[1].present, 1);
    expected(&entries[1].value);
}

macro_rules! round_trip {
    ($path:expr, $relay:literal, $free:literal, $input:ty, $output:ty, $missing:expr, $value:expr, $check:expr) => {{
        let relay: unsafe extern "C" fn(Input<$input>) -> Output<$output> =
            unsafe { std::mem::transmute(symbol($path, $relay)) };
        let free: unsafe extern "C" fn(Output<$output>) =
            unsafe { std::mem::transmute(symbol($path, $free)) };
        let entries = [
            Optional {
                present: 0,
                value: $missing,
            },
            Optional {
                present: 1,
                value: $value,
            },
        ];
        let result = unsafe { relay(input(&entries)) };
        unsafe {
            check(&result, $check);
            free(result);
        }
    }};
}

pub(super) fn verify(path: &Path) {
    round_trip!(
        path,
        c"nullableNumbers",
        c"jayess_free_nullable_number_sequence",
        f64,
        f64,
        0.0,
        42.0,
        |value| assert_eq!(*value, 42.0)
    );
    round_trip!(
        path,
        c"nullableFlags",
        c"jayess_free_nullable_boolean_sequence",
        u8,
        u8,
        0,
        2,
        |value| assert_eq!(*value, 1)
    );
    round_trip!(
        path,
        c"nullableLabels",
        c"jayess_free_nullable_string_sequence",
        View,
        Buffer,
        View::new(b"ignored"),
        View::new("é".as_bytes()),
        |value| assert_eq!(value.bytes(), "é".as_bytes())
    );

    let relay: unsafe extern "C" fn(Optional<Input<View>>) -> Optional<Output<Buffer>> =
        unsafe { std::mem::transmute(symbol(path, c"nullableChunks")) };
    let free: unsafe extern "C" fn(Output<Buffer>) =
        unsafe { std::mem::transmute(symbol(path, c"jayess_free_nullable_bytes_sequence")) };
    let absent = unsafe {
        relay(Optional {
            present: 0,
            value: input(&[]),
        })
    };
    assert_eq!(absent.present, 0);
    let entries = [
        Optional {
            present: 0,
            value: View::new(b"ignored"),
        },
        Optional {
            present: 1,
            value: View::new(&[0xff, 0x00]),
        },
    ];
    let result = unsafe {
        relay(Optional {
            present: 1,
            value: input(&entries),
        })
    };
    assert_eq!(result.present, 1);
    unsafe {
        check(&result.value, |value| {
            assert_eq!(value.bytes(), &[0xff, 0x00])
        });
        free(result.value);
    }
}
