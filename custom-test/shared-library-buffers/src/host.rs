#[path = "../../shared-library-loader.rs"]
mod loader;
use loader::symbol;
mod sequences;
mod nullable_items;
mod nested_rows;
mod aggregate_rows;
mod mutable_sequence;
mod dictionaries;

#[repr(C)]
struct View {
    data: *const u8,
    length: usize,
}

impl View {
    fn new(data: &[u8]) -> Self {
        Self {
            data: data.as_ptr(),
            length: data.len(),
        }
    }
}

#[repr(C)]
struct Buffer {
    data: *mut u8,
    length: usize,
}

impl Buffer {
    fn bytes(&self) -> &[u8] {
        if self.length == 0 {
            return &[];
        }
        unsafe { std::slice::from_raw_parts(self.data, self.length) }
    }
}

#[repr(C)]
struct Relay {
    text: Buffer,
    bytes: Buffer,
    length: f64,
}
#[repr(C)]
struct OptionalView {
    present: u8,
    value: View,
}
#[repr(C)]
struct OptionalBuffer {
    present: u8,
    value: Buffer,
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
    let relay: unsafe extern "C" fn(View, View) -> Relay =
        unsafe { std::mem::transmute(symbol(&path, c"relay")) };
    let optional: unsafe extern "C" fn(OptionalView) -> OptionalBuffer =
        unsafe { std::mem::transmute(symbol(&path, c"optional")) };
    let free: unsafe extern "C" fn(Buffer) =
        unsafe { std::mem::transmute(symbol(&path, c"jayess_free_buffer")) };
    let free_relay: unsafe extern "C" fn(Relay) =
        unsafe { std::mem::transmute(symbol(&path, c"jayess_free_return_relay")) };

    let text = String::from("京都\0café");
    let mut bytes = vec![0, 42, 255];
    let result = unsafe { relay(View::new(text.as_bytes()), View::new(&bytes)) };
    drop(text);
    bytes.fill(0);
    assert_eq!(result.text.bytes(), "京都\0café".as_bytes());
    assert_eq!(result.bytes.bytes(), &[0, 42, 255]);
    assert_eq!(result.length, 3.0);
    unsafe {
        free_relay(result);
    }

    let absent = unsafe {
        optional(OptionalView {
            present: 0,
            value: View {
                data: std::ptr::null(),
                length: 99,
            },
        })
    };
    assert_eq!(absent.present, 0);
    assert!(absent.value.data.is_null());
    unsafe {
        free(absent.value);
    }
    let empty = unsafe {
        optional(OptionalView {
            present: 1,
            value: View::new(b""),
        })
    };
    assert_eq!(empty.present, 1);
    assert!(empty.value.bytes().is_empty());
    unsafe {
        free(empty.value);
    }
    let lossy = unsafe {
        optional(OptionalView {
            present: 1,
            value: View::new(&[0xff]),
        })
    };
    assert_eq!(lossy.value.bytes(), "�".as_bytes());
    unsafe {
        free(lossy.value);
    }
    sequences::verify(&path);
    nullable_items::verify(&path);
    nested_rows::verify(&path);
    aggregate_rows::verify(&path);
    mutable_sequence::verify(&path);
    dictionaries::verify(&path);
    println!("42");
}
