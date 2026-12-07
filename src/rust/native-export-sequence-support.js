export function nativeSequenceSupport(declarations) {
  const rust = [];
  const signatures = [];
  if ([...declarations.values()].some(({ sequence }) => sequence?.input)) {
    rust.push(`unsafe fn jayess_copy_sequence<T, U>(data: *const T, length: usize, convert: impl Fn(&T) -> U) -> Vec<U> {
    if data.is_null() || length == 0 || length > isize::MAX as usize / std::mem::size_of::<T>() {
        return Vec::new();
    }
    unsafe { std::slice::from_raw_parts(data, length) }.iter().map(convert).collect()
}`);
  }

  for (const { name: owned, sequence } of declarations.values()) {
    if (!sequence?.release) continue;
    const { release: name, releaseItem } = sequence;
    signatures.push({ name, parameters: [owned] });
    rust.push(`#[no_mangle]
pub unsafe extern "C" fn ${name}(sequence: ${owned}) {
    if !sequence.data.is_null() {
        let items = std::ptr::slice_from_raw_parts_mut(sequence.data, sequence.length);
        ${releaseItem ? `for item in unsafe { Box::from_raw(items) }.into_vec() {
            unsafe { ${releaseItem} };
        }` : "unsafe { drop(Box::from_raw(items)) };"}
    }
}`);
  }
  if (signatures.length) rust.unshift(`fn jayess_own_sequence<T>(items: impl Iterator<Item = T>) -> (*mut T, usize) {
    let items: Box<[T]> = items.collect();
    let length = items.len();
    let data = if length == 0 { std::ptr::null_mut() } else { Box::into_raw(items).cast::<T>() };
    (data, length)
}`);
  return { rust, signatures };
}
