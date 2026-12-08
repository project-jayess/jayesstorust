#[path = "../../shared-library-loader.rs"]
mod loader;
use loader::symbol;

#[repr(C)]
struct Base {
    item_0: f64,
}

#[repr(C)]
struct Pair {
    item_0: f64,
    item_1: f64,
}

#[repr(C)]
struct OptionalNumber {
    present: u8,
    value: f64,
}

fn main() {
    let path = std::env::args_os()
        .nth(1)
        .map(std::path::PathBuf::from)
        .unwrap_or_else(|| {
            let name = format!(
                "{}jayess_program{}",
                std::env::consts::DLL_PREFIX,
                std::env::consts::DLL_SUFFIX
            );
            std::env::current_exe().unwrap().with_file_name(name)
        });
    let default: unsafe extern "C" fn(Base, Pair) -> f64 =
        unsafe { std::mem::transmute(symbol(&path, c"scoreDefault")) };
    let with_extras: unsafe extern "C" fn(Base, Pair, OptionalNumber, f64, f64) -> f64 =
        unsafe { std::mem::transmute(symbol(&path, c"scoreWithExtras")) };
    let base = || Base { item_0: 10.0 };
    let pair = || Pair {
        item_0: 8.0,
        item_1: 14.0,
    };
    assert_eq!(unsafe { default(base(), pair()) }, 42.0);
    for (present, value, expected) in [(0, 99.0, 50.0), (1, 2.0, 42.0), (1, 0.0, 40.0)] {
        let bonus = OptionalNumber { present, value };
        assert_eq!(
            unsafe { with_extras(base(), pair(), bonus, 3.0, 5.0) },
            expected
        );
    }
    println!("42");
}
