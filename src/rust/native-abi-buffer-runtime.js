export const readNativeBuffer = `
unsafe fn jayess_read_buffer(value: &JayessBufferView) -> &[u8] {
    if value.data.is_null() || value.length == 0 || value.length > isize::MAX as usize {
        return &[];
    }
    unsafe { std::slice::from_raw_parts(value.data, value.length) }
}`;

export const ownedNativeBuffer = `
fn jayess_make_buffer(bytes: &[u8]) -> JayessOwnedBuffer {
    if bytes.is_empty() {
        return JayessOwnedBuffer::default();
    }
    let length = bytes.len();
    let data = Box::into_raw(Box::<[u8]>::from(bytes)).cast::<u8>();
    JayessOwnedBuffer { data, length }
}

#[no_mangle]
pub unsafe extern "C" fn jayess_free_buffer(buffer: JayessOwnedBuffer) {
    if !buffer.data.is_null() {
        let bytes = std::ptr::slice_from_raw_parts_mut(buffer.data, buffer.length);
        unsafe { drop(Box::from_raw(bytes)) };
    }
}`;
