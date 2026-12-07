use super::{Optional, Owned, View};
use std::path::Path;

pub(super) fn verify(path: &Path) {
    let labels: unsafe extern "C" fn(View<View<u8>>) -> Owned<Owned<u8>> =
        unsafe { std::mem::transmute(super::super::symbol(path, c"labels")) };
    let chunks: unsafe extern "C" fn(Optional<View<View<u8>>>) -> Optional<Owned<Owned<u8>>> =
        unsafe { std::mem::transmute(super::super::symbol(path, c"chunks")) };
    let free_labels: unsafe extern "C" fn(Owned<Owned<u8>>) =
        unsafe { std::mem::transmute(super::super::symbol(path, c"jayess_free_string_sequence")) };
    let free_chunks: unsafe extern "C" fn(Owned<Owned<u8>>) =
        unsafe { std::mem::transmute(super::super::symbol(path, c"jayess_free_bytes_sequence")) };

    let mut input = String::from("東京\0café").into_bytes();
    let views = [view(&input), view(b""), view(&[0xff])];
    let returned = unsafe { labels(view(&views)) };
    input.fill(0);
    assert_eq!(returned.length, 3);
    let items = unsafe { std::slice::from_raw_parts(returned.data, returned.length) };
    assert_eq!(
        unsafe { std::slice::from_raw_parts(items[0].data, items[0].length) },
        "東京\0café".as_bytes()
    );
    assert!(items[1].data.is_null());
    assert_eq!(
        unsafe { std::slice::from_raw_parts(items[2].data, items[2].length) },
        "�".as_bytes()
    );
    unsafe {
        free_labels(returned);
    }

    let views = [view(&[0, 255, 42]), view(b"")];
    let returned = unsafe {
        chunks(Optional {
            present: 1,
            value: view(&views),
        })
    };
    assert_eq!(returned.present, 1);
    assert_eq!(returned.value.length, 2);
    let items = unsafe { std::slice::from_raw_parts(returned.value.data, returned.value.length) };
    assert_eq!(
        unsafe { std::slice::from_raw_parts(items[0].data, items[0].length) },
        &[0, 255, 42]
    );
    assert!(items[1].data.is_null());
    unsafe {
        free_chunks(returned.value);
    }

    let absent = unsafe {
        chunks(Optional {
            present: 0,
            value: view(&[]),
        })
    };
    assert_eq!(absent.present, 0);
    assert!(absent.value.data.is_null());
    unsafe {
        free_chunks(absent.value);
    }
}

fn view<T>(items: &[T]) -> View<T> {
    View {
        data: items.as_ptr(),
        length: items.len(),
    }
}
