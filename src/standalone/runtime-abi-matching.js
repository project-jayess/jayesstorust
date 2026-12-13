export function runtime_abi_matching() {
  return `
pub fn abi_matches_integer<T: TryFrom<i128>>(value: &V) -> bool {
    matches!(value, V::Number(n) if n.fract() == 0.0 && n.abs() <= MAX_SAFE_INTEGER as f64
        && T::try_from(*n as i128).is_ok())
}

pub fn abi_matches_record(
    value: &V, count: usize, matches: impl FnOnce(&BTreeMap<String, V>) -> bool,
) -> bool {
    let V::Record(fields) = value else { return false; };
    let fields = fields.borrow();
    fields.len() == count && matches(&fields)
}

pub fn abi_matches_tuple(value: &V, count: usize, matches: impl FnOnce(&[V]) -> bool) -> bool {
    let V::Array(items, false) = value else { return false; };
    let items = items.borrow();
    items.len() == count && matches(&items)
}

pub fn abi_matches_items(value: &V, vector: bool, matches: impl FnMut(&V) -> bool) -> bool {
    match (value, vector) {
        (V::Array(items, true), true) => items.borrow().iter().all(matches),
        (V::Sequence(items), false) => items.iter().all(matches),
        _ => false,
    }
}

pub fn abi_matches_dictionary(value: &V, matches: impl FnMut(&V) -> bool) -> bool {
    matches!(value, V::Dictionary(fields) if fields.borrow().values().all(matches))
}

pub fn abi_union_tag(choices: &[bool]) -> usize {
    let mut active = choices.iter().enumerate().filter_map(|(tag, matches)| matches.then_some(tag));
    let tag = active.next().unwrap_or_else(|| fault("Native union result matches no variant"));
    if active.next().is_some() { fault("Native union result matches multiple variants"); }
    tag
}
`;
}
