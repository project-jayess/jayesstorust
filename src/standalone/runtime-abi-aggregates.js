export function runtime_abi_aggregates() {
  return `
pub fn abi_record<T>(
    value: &V, length: usize, convert: impl FnOnce(&BTreeMap<String, V>) -> T,
) -> T {
    let V::Record(fields) = value else { fault("Expected a fixed record native result"); };
    let fields = fields.borrow();
    if fields.len() != length {
        fault(&format!("Expected {length} fields in the native result"));
    }
    convert(&fields)
}

pub fn abi_field<'a>(fields: &'a BTreeMap<String, V>, name: &str) -> &'a V {
    fields.get(name).unwrap_or_else(|| fault(&format!("Missing native result field '{name}'")))
}

pub fn abi_tuple<T>(value: &V, length: usize, convert: impl FnOnce(&[V]) -> T) -> T {
    let V::Array(items, false) = value else { fault("Expected a fixed tuple native result"); };
    let items = items.borrow();
    if items.len() != length {
        fault(&format!("Expected {length} elements in the native result"));
    }
    convert(&items)
}

pub fn abi_items<T>(value: &V, vector: bool, convert: impl FnMut(&V) -> T) -> Vec<T> {
    match (value, vector) {
        (V::Array(items, true), true) => items.borrow().iter().map(convert).collect(),
        (V::Sequence(items), false) => items.iter().map(convert).collect(),
        (_, true) => fault("Expected a resizable array native result"),
        (_, false) => fault("Expected an immutable sequence native result"),
    }
}

pub fn abi_dictionary<T>(value: &V, mut convert: impl FnMut(&str, &V) -> T) -> Vec<T> {
    dictionary_fields(value).borrow().iter().map(|(key, value)| convert(key, value)).collect()
}
`;
}
