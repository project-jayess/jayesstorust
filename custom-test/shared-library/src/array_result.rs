use std::ffi::OsStr;
use super::symbol;

#[repr(C)]
struct OptionalNumber {
    present: u8,
    value: f64,
}

#[repr(C)]
struct ReturnedArray {
    item_0: f64,
    item_1: u8,
    item_2: OptionalNumber,
}

pub fn verify(path: &OsStr) {
    let address = symbol(path, c"pair");
    assert!(!address.is_null(), "could not load pair");
    let pair: unsafe extern "C" fn(f64) -> ReturnedArray = unsafe { std::mem::transmute(address) };
    let result = unsafe { pair(42.0) };
    assert_eq!((result.item_0, result.item_1, result.item_2.present, result.item_2.value), (42.0, 1, 1, 42.0));
    let result = unsafe { pair(-1.0) };
    assert_eq!((result.item_0, result.item_1, result.item_2.present, result.item_2.value), (-1.0, 0, 0, 0.0));
    verify_nested(path);
    verify_parameter(path);
}

fn verify_parameter(path: &OsStr) {
    #[repr(C)]
    struct Settings { item_0: u8 }
    #[repr(C)]
    struct Data { item_0: f64, item_1: Settings }
    #[repr(C)]
    struct Input { item_0: Data, item_1: OptionalNumber }
    let address = symbol(path, c"summarize");
    assert!(!address.is_null(), "could not load summarize");
    let summarize: unsafe extern "C" fn(Input) -> f64 = unsafe { std::mem::transmute(address) };
    let input = Input {
        item_0: Data { item_0: 40.0, item_1: Settings { item_0: 1 } },
        item_1: OptionalNumber { present: 0, value: 99.0 },
    };
    assert_eq!(unsafe { summarize(input) }, 42.0);
}

fn verify_nested(path: &OsStr) {
    #[repr(C)]
    struct Marker { item_0: u8 }
    #[repr(C)]
    struct Data { item_0: f64, item_1: Marker }
    #[repr(C)]
    struct Nested { item_0: Data, item_1: u8 }
    let address = symbol(path, c"nested");
    assert!(!address.is_null(), "could not load nested");
    let nested: unsafe extern "C" fn(f64) -> Nested = unsafe { std::mem::transmute(address) };
    let result = unsafe { nested(42.0) };
    assert_eq!((result.item_0.item_0, result.item_0.item_1.item_0, result.item_1), (42.0, 1, 1));
    let result = unsafe { nested(-1.0) };
    assert_eq!((result.item_0.item_0, result.item_0.item_1.item_0, result.item_1), (-1.0, 0, 0));
}
