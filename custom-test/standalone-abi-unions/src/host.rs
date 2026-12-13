#[path = "../../standalone-abi-host.rs"]
mod abi;
#[path = "../../shared-library-loader.rs"]
mod loader;

use abi::{run_host, Optional, Slice, Status};
use loader::symbol;
use std::path::Path;

#[repr(C)]
struct Choice {
    tag: usize,
    flag: u8,
    text: Slice<u8>,
}

#[repr(C)]
struct Record {
    tag: usize,
    label: Slice<u8>,
    score: f64,
}

#[repr(C)]
struct Ambiguous {
    tag: usize,
    text: Optional<Slice<u8>>,
    number: Optional<f64>,
}

unsafe fn checked(path: &Path) {
    let choice: unsafe extern "C" fn(Choice) -> Status<Choice> =
        std::mem::transmute(symbol(path, c"choice"));
    let release: unsafe extern "C" fn(Status<Choice>) =
        std::mem::transmute(symbol(path, c"jayess_free_status_choice"));
    let original = "café".as_bytes();
    for tag in [0, 1, 2, 99] {
        let result = choice(Choice {
            tag,
            flag: 1,
            text: Slice::view(original),
        });
        match tag {
            0 => assert_eq!((result.ok, result.value.tag), (1, 0)),
            1 => assert_eq!((result.ok, result.value.tag, result.value.flag), (1, 1, 1)),
            2 => {
                assert_eq!((result.ok, result.value.tag), (1, 2));
                assert_eq!(result.value.text.items(), original);
                assert_ne!(result.value.text.data, original.as_ptr());
            }
            _ => {
                assert_eq!(result.ok, 0);
                assert_eq!(result.error.items(), b"Invalid native union tag");
            }
        }
        release(result);
    }
    let ambiguous: unsafe extern "C" fn() -> Status<Ambiguous> =
        std::mem::transmute(symbol(path, c"ambiguous"));
    let free: unsafe extern "C" fn(Status<Ambiguous>) =
        std::mem::transmute(symbol(path, c"jayess_free_status_ambiguous"));
    let result = ambiguous();
    assert_eq!(result.ok, 0);
    assert_eq!(
        result.error.items(),
        b"Native union result matches multiple variants"
    );
    free(result);
}

unsafe fn plain(path: &Path) {
    let record: unsafe extern "C" fn(u8) -> Record = std::mem::transmute(symbol(path, c"record"));
    let release: unsafe extern "C" fn(Record) =
        std::mem::transmute(symbol(path, c"jayess_free_return_record"));
    let label = record(1);
    assert_eq!(label.tag, 1);
    assert_eq!(label.label.items(), "café".as_bytes());
    release(label);
    let score = record(0);
    assert_eq!((score.tag, score.score), (2, 42.0));
    release(score);
}

fn main() {
    run_host(checked, plain);
}
