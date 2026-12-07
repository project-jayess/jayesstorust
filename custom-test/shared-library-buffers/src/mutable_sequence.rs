use super::symbol;
use std::path::Path;

#[repr(C)]
struct Sequence<P> {
    data: P,
    length: usize,
}

pub(super) fn verify(path: &Path) {
    type View = Sequence<*const f64>;
    type Owned = Sequence<*mut f64>;
    let grow: unsafe extern "C" fn(View, f64) -> Owned =
        unsafe { std::mem::transmute(symbol(path, c"grow")) };
    let release: unsafe extern "C" fn(Owned) =
        unsafe { std::mem::transmute(symbol(path, c"jayess_free_number_sequence")) };
    let input = [19.0];
    let result = unsafe {
        grow(
            View {
                data: input.as_ptr(),
                length: input.len(),
            },
            23.0,
        )
    };
    assert_eq!(input, [19.0]);
    assert_eq!(result.length, 2);
    assert_ne!(result.data.cast_const(), input.as_ptr());
    unsafe {
        assert_eq!(
            std::slice::from_raw_parts(result.data, result.length),
            &[19.0, 23.0]
        );
        release(result);
    }
}
