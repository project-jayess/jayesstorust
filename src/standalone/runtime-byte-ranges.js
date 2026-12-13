export function runtime_byte_ranges() {
  return `
pub fn bytes_slice(args: Vec<V>) -> V {
    let bytes = borrow_bytes(&args[0]);
    let bound = |value: &V| {
        let offset = number(value);
        if offset.fract() != 0.0 { fault("bytes.slice: bounds must be finite integers"); }
        (offset as usize).min(bytes.len())
    };
    let start = bound(&args[1]);
    let end = args.get(2).map_or(bytes.len(), bound).max(start);
    copied_bytes(&bytes[start..end])
}

fn byte_pair(args: &[V], compare: impl FnOnce(&[u8], &[u8]) -> V) -> V {
    compare(&borrow_bytes(&args[0]), &borrow_bytes(&args[1]))
}

pub fn bytes_concat(args: Vec<V>) -> V { byte_pair(&args, |a, b| V::bytes([a, b].concat())) }
pub fn bytes_equals(args: Vec<V>) -> V { byte_pair(&args, |a, b| V::Bool(a == b)) }
pub fn bytes_compare(args: Vec<V>) -> V { byte_pair(&args, |a, b| V::Number(a.cmp(b) as i8 as f64)) }
pub fn bytes_startsWith(args: Vec<V>) -> V { byte_pair(&args, |a, b| V::Bool(a.starts_with(b))) }
pub fn bytes_endsWith(args: Vec<V>) -> V { byte_pair(&args, |a, b| V::Bool(a.ends_with(b))) }
`;
}
