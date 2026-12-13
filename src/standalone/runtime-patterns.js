export function runtime_patterns() {
  return `
pub fn bind_array(value: V) -> Rc<RefCell<Vec<V>>> {
    let V::Array(items, false) = value else { fault("Array binding requires a fixed array"); };
    items
}

pub fn bind_record(value: V) -> V {
    if !matches!(&value, V::Record(_) | V::Instance(_)) { fault("Object binding requires a fixed object"); }
    value
}

pub fn array_slot(items: &RefCell<Vec<V>>, index: usize) -> V {
    items.borrow().get(index).cloned().unwrap_or(V::Null)
}

pub fn record_slot(value: &V, key: &str) -> V {
    match value {
        V::Record(fields) => fields.borrow().get(key).cloned().unwrap_or(V::Null),
        V::Instance(instance) => instance.fields.read(key, None).unwrap_or(V::Null),
        _ => unreachable!("Binding expects a fixed object"),
    }
}

pub fn array_rest(items: &RefCell<Vec<V>>, start: usize) -> V {
    V::array(items.borrow().iter().skip(start).cloned().collect())
}

pub fn record_rest(value: &V, used: &[&str]) -> V {
    let mut remaining = ordered_record_entries(value);
    remaining.retain(|(key, _)| !used.contains(&key.as_str()));
    if matches!(value, V::Instance(instance) if has_unbounded_fields(instance.class)) {
        V::dictionary(remaining.into_iter().collect())
    } else {
        V::record_entries(remaining)
    }
}
`;
}
