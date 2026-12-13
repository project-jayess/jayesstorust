export function runtime_native_collections() {
  return `
pub fn native_vec<T>(value: &V, convert: impl Fn(&V) -> T) -> Vec<T> {
    with_items(value, |items| items.iter().map(convert).collect())
}

pub fn native_fixed<T, const N: usize>(value: &V, convert: impl Fn(&V) -> T) -> [T; N] {
    let V::Array(items, false) = value else { fault("Rust fixed array argument requires a fixed array"); };
    let items = items.borrow();
    if items.len() != N { fault(&format!("Rust fixed array argument requires {N} elements")); }
    let converted: Vec<_> = items.iter().map(convert).collect();
    converted.try_into().unwrap_or_else(|_| unreachable!("length checked before Rust array conversion"))
}
`;
}
