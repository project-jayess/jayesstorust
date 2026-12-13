#[path = "../../shared-library-loader.rs"]
mod loader;

use loader::symbol;
use std::path::{Path, PathBuf};

#[repr(C)]
struct Slice<T> {
    data: *const T,
    length: usize,
}

impl<T> Slice<T> {
    fn view(value: &[T]) -> Self {
        Self {
            data: value.as_ptr(),
            length: value.len(),
        }
    }

    fn items(&self) -> &[T] {
        if self.length == 0 {
            return &[];
        }
        unsafe { std::slice::from_raw_parts(self.data, self.length) }
    }
}

#[repr(C)]
struct Optional<T> {
    present: u8,
    value: T,
}

#[repr(C)]
struct Row {
    label: Slice<u8>,
    scores: Slice<f64>,
    tag: Slice<u8>,
}

#[repr(C)]
struct Status<T> {
    ok: u8,
    value: T,
    error: Slice<u8>,
}

#[repr(C)]
struct Attempt {
    words: Slice<Slice<u8>>,
    score: f64,
}

unsafe fn checked(path: &Path) {
    type Rows = Slice<Optional<Row>>;
    let copy_rows: unsafe extern "C" fn(Rows) -> Status<Rows> =
        std::mem::transmute(symbol(path, c"copy_rows"));
    let free: unsafe extern "C" fn(Status<Rows>) =
        std::mem::transmute(symbol(path, c"jayess_free_status_copy_rows"));
    let row = Row {
        label: Slice::view("café".as_bytes()),
        scores: Slice::view(&[19.0, 23.0]),
        tag: Slice::view(&[255, 0]),
    };
    let empty = Row {
        label: Slice::view(&[]),
        scores: Slice::view(&[]),
        tag: Slice::view(&[]),
    };
    let input = [
        Optional {
            present: 1,
            value: row,
        },
        Optional {
            present: 0,
            value: empty,
        },
    ];
    let result = copy_rows(Slice::view(&input));
    assert_eq!(result.ok, 1);
    let [first, second] = result.value.items() else {
        panic!("expected two rows");
    };
    assert_eq!((first.present, second.present), (1, 0));
    assert_eq!(first.value.label.items(), "café".as_bytes());
    assert_eq!(first.value.scores.items(), &[19.0, 23.0]);
    assert_eq!(first.value.tag.items(), &[255, 0]);
    assert_ne!(first.value.scores.data, input[0].value.scores.data);
    free(result);

    let broken: unsafe extern "C" fn() -> Status<Slice<Attempt>> =
        std::mem::transmute(symbol(path, c"broken"));
    let free_error: unsafe extern "C" fn(Status<Slice<Attempt>>) =
        std::mem::transmute(symbol(path, c"jayess_free_status_broken"));
    let error = broken();
    assert_eq!(error.ok, 0);
    assert_eq!(error.error.items(), b"Expected a number");
    free_error(error);
}

unsafe fn plain(path: &Path) {
    let append: unsafe extern "C" fn(Slice<f64>) -> Slice<f64> =
        std::mem::transmute(symbol(path, c"append"));
    let free: unsafe extern "C" fn(Slice<f64>) =
        std::mem::transmute(symbol(path, c"jayess_free_return_append"));
    let input = [19.0];
    let result = append(Slice::view(&input));
    assert_eq!(result.items(), &[19.0, 23.0]);
    assert_ne!(result.data, input.as_ptr());
    free(result);
}

fn main() {
    let binary = std::env::current_exe().unwrap();
    let library = |name| binary.with_file_name(format!("{name}{}", std::env::consts::DLL_SUFFIX));
    let mut args = std::env::args_os().skip(1).map(PathBuf::from);
    unsafe {
        checked(&args.next().unwrap_or_else(|| library("checked")));
        plain(&args.next().unwrap_or_else(|| library("plain")));
    }
    println!("42");
}
