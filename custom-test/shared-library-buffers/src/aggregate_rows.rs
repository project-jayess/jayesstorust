use super::{symbol, Buffer, View};
use std::path::Path;

#[repr(C)]
struct Seq<P> {
    data: P,
    length: usize,
}

#[repr(C)]
struct Optional<T> {
    present: u8,
    value: T,
}

#[repr(C)]
struct Payload<T, P> {
    name: T,
    chunks: Seq<P>,
}

#[repr(C)]
struct Row<P> {
    score: f64,
    payload: P,
}

type InputRow = Optional<Row<Payload<View, *const View>>>;
type OwnedRow = Optional<Row<Payload<Buffer, *mut Buffer>>>;

#[repr(C)]
struct ResultRows {
    rows: Seq<*mut OwnedRow>,
}

pub(super) fn verify(path: &Path) {
    let records: unsafe extern "C" fn(Seq<*const InputRow>) -> ResultRows =
        unsafe { std::mem::transmute(symbol(path, c"records")) };
    let release: unsafe extern "C" fn(ResultRows) =
        unsafe { std::mem::transmute(symbol(path, c"jayess_free_return_records")) };
    let chunks = [View::new(&[0, 42, 255])];
    let row = |present| Optional {
        present,
        value: Row {
            score: 42.0,
            payload: Payload {
                name: View::new("é".as_bytes()),
                chunks: Seq {
                    data: chunks.as_ptr(),
                    length: chunks.len(),
                },
            },
        },
    };
    let input = [row(0), row(1)];
    let result = unsafe {
        records(Seq {
            data: input.as_ptr(),
            length: input.len(),
        })
    };
    assert_eq!(result.rows.length, 2);
    unsafe {
        let rows = std::slice::from_raw_parts(result.rows.data, result.rows.length);
        assert_eq!(rows[0].present, 0);
        assert_eq!(rows[1].present, 1);
        assert_eq!(rows[1].value.score, 42.0);
        let payload = &rows[1].value.payload;
        assert_eq!(payload.name.bytes(), "é".as_bytes());
        assert_eq!(payload.chunks.length, 1);
        assert_eq!((*payload.chunks.data).bytes(), &[0, 42, 255]);
        release(result);
    }
}
