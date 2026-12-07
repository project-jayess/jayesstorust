#[path = "../../shared-library-loader.rs"]
mod loader;

use std::path::PathBuf;

#[repr(C)]
struct Placeholder {
    byte: u8,
}

#[repr(C)]
struct Optional {
    present: u8,
    value: Placeholder,
}

#[repr(C)]
struct EmptyShapes {
    items: Placeholder,
    record: Placeholder,
}

#[repr(C)]
struct View {
    data: *const u8,
    length: usize,
}

#[repr(C)]
struct Owned {
    data: *mut u8,
    length: usize,
}

fn main() {
    let path = std::env::args_os()
        .nth(1)
        .map(PathBuf::from)
        .unwrap_or_else(|| {
            let filename = format!(
                "{}jayess_program{}",
                std::env::consts::DLL_PREFIX,
                std::env::consts::DLL_SUFFIX
            );
            std::env::current_exe().unwrap().with_file_name(filename)
        });
    let notify: unsafe extern "C" fn(u8) =
        unsafe { std::mem::transmute(loader::symbol(&path, c"notify")) };
    let relay: unsafe extern "C" fn(Optional) -> Optional =
        unsafe { std::mem::transmute(loader::symbol(&path, c"relay")) };
    let empty_shapes: unsafe extern "C" fn(Placeholder, Placeholder) -> EmptyShapes =
        unsafe { std::mem::transmute(loader::symbol(&path, c"emptyShapes")) };
    let nulls: unsafe extern "C" fn(View) -> Owned =
        unsafe { std::mem::transmute(loader::symbol(&path, c"nulls")) };
    let free: unsafe extern "C" fn(Owned) =
        unsafe { std::mem::transmute(loader::symbol(&path, c"jayess_free_null_sequence")) };

    unsafe { notify(99) };
    for flag in [0, 5] {
        let result = unsafe {
            relay(Optional {
                present: flag,
                value: Placeholder { byte: 99 },
            })
        };
        assert_eq!(result.present, u8::from(flag != 0));
        assert_eq!(result.value.byte, 0);
    }
    let empty = unsafe { empty_shapes(Placeholder { byte: 1 }, Placeholder { byte: 2 }) };
    assert_eq!((empty.items.byte, empty.record.byte), (0, 0));

    let bytes = [9, 8, 7];
    let result = unsafe {
        nulls(View {
            data: bytes.as_ptr(),
            length: bytes.len(),
        })
    };
    assert_eq!(result.length, bytes.len());
    assert!(!result.data.is_null());
    assert_eq!(
        unsafe { std::slice::from_raw_parts(result.data, result.length) },
        [0, 0, 0]
    );
    unsafe { free(result) };
    println!("42");
}
