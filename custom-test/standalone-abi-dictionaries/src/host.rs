#[path = "../../standalone-abi-host.rs"]
mod abi;
#[path = "../../shared-library-loader.rs"]
mod loader;

use abi::{run_host, Optional, Slice, Status};
use loader::symbol;
use std::path::Path;

#[repr(C)]
struct Row {
    key: Slice<u8>,
    value: Optional<Slice<u8>>,
}

impl Row {
    fn entry(key: &str, value: &str) -> Self {
        Self {
            key: Slice::view(key.as_bytes()),
            value: Optional {
                present: 1,
                value: Slice::view(value.as_bytes()),
            },
        }
    }
}

type Dictionary = Optional<Slice<Row>>;

unsafe fn checked(path: &Path) {
    let update: unsafe extern "C" fn(Dictionary) -> Status<Dictionary> =
        std::mem::transmute(symbol(path, c"update"));
    let release: unsafe extern "C" fn(Status<Dictionary>) =
        std::mem::transmute(symbol(path, c"jayess_free_status_update"));
    let data = [
        Row::entry("z", "overridden"),
        Row::entry("remove", "value"),
        Row::entry("a", "café"),
        Row::entry("z", "before"),
    ];
    let result = update(Optional {
        present: 1,
        value: Slice::view(&data),
    });
    assert_eq!((result.ok, result.value.present), (1, 1));
    let [first, second, third] = result.value.value.items() else {
        panic!("expected three entries");
    };
    assert_eq!(
        (first.key.items(), first.value.value.items()),
        (b"a".as_slice(), "café".as_bytes())
    );
    assert_ne!(first.value.value.data, data[2].value.value.data);
    assert_eq!(
        (second.key.items(), second.value.present),
        (b"b".as_slice(), 0)
    );
    assert_eq!(
        (third.key.items(), third.value.value.items()),
        (b"z".as_slice(), b"after".as_slice())
    );
    assert_eq!(data[3].value.value.items(), b"before");
    release(result);
}

unsafe fn plain(path: &Path) {
    let update: unsafe extern "C" fn(Dictionary) -> Dictionary =
        std::mem::transmute(symbol(path, c"update"));
    let release: unsafe extern "C" fn(Dictionary) =
        std::mem::transmute(symbol(path, c"jayess_free_return_update"));
    for present in [0, 1] {
        let result = update(Optional {
            present,
            value: Slice::view(&[]),
        });
        assert_eq!(result.present, present);
        assert!(result.value.data.is_null());
        assert_eq!(result.value.length, 0);
        release(result);
    }
}

fn main() {
    run_host(checked, plain);
}
