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

type Input<T> = Sequence<*const T>;
type Output<T> = Sequence<*mut T>;

fn view<T>(items: &[T]) -> Input<T> {
    Sequence {
        data: items.as_ptr(),
        length: items.len(),
    }
}

pub(super) fn verify(path: &Path) {
    type RowsIn = Input<Optional<Input<Optional<View>>>>;
    type RowsOut = Output<Optional<Output<Optional<Buffer>>>>;

    let relay: unsafe extern "C" fn(RowsIn) -> RowsOut =
        unsafe { std::mem::transmute(symbol(path, c"nestedChunks")) };
    let release: unsafe extern "C" fn(RowsOut) = unsafe {
        std::mem::transmute(symbol(
            path,
            c"jayess_free_nullable_bytes_sequence_or_null_sequence",
        ))
    };
    let cells = [
        Optional {
            present: 0,
            value: View::new(b"ignored"),
        },
        Optional {
            present: 1,
            value: View::new(&[0xff, 42]),
        },
    ];
    let rows = [
        Optional {
            present: 0,
            value: view(&cells),
        },
        Optional {
            present: 1,
            value: view(&[]),
        },
        Optional {
            present: 1,
            value: view(&cells),
        },
    ];
    let result = unsafe { relay(view(&rows)) };
    assert_eq!(result.length, 3);
    unsafe {
        let rows = std::slice::from_raw_parts(result.data, result.length);
        assert_eq!(rows[0].present, 0);
        assert_eq!(rows[1].present, 1);
        assert_eq!(rows[1].value.length, 0);
        assert_eq!(rows[2].present, 1);
        assert_eq!(rows[2].value.length, 2);
        let cells = std::slice::from_raw_parts(rows[2].value.data, rows[2].value.length);
        assert_eq!(cells[0].present, 0);
        assert_eq!(cells[1].present, 1);
        assert_eq!(cells[1].value.bytes(), &[0xff, 42]);
        release(result);
    }
}
