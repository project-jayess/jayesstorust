export function runtime_aggregates() {
  return `
pub fn iterate(value: V) -> Box<dyn Iterator<Item = V>> {
    match value {
        V::Array(values, true) => Box::new(values.borrow().clone().into_iter()),
        V::Array(values, false) => {
            let count = values.borrow().len();
            Box::new((0..count).map(move |i| values.borrow()[i].clone()))
        }
        V::Text(value) => Box::new(value.chars().map(|c| V::text(c.to_string()))
            .collect::<Vec<_>>().into_iter()),
        _ => fault("Expected an iterable value"),
    }
}

pub fn read(value: V, key: V) -> V {
    match &value {
        V::Record(fields) => fields.borrow().get(text(&key)).cloned().unwrap_or(V::Null),
        V::Array(items, _) => index(&key).and_then(|i| items.borrow().get(i).cloned()).unwrap_or(V::Null),
        _ => fault("Expected an array or object"),
    }
}

fn is_container(value: &V) -> bool {
    matches!(value, V::Array(_, _) | V::Record(_))
}

fn contains_container(candidate: &V, container: &V) -> bool {
    if !is_container(candidate) { return false; }
    if equals(candidate, container) { return true; }
    match candidate {
        V::Record(items) => items.borrow().values().any(|v| contains_container(v, container)),
        V::Array(items, _) => items.borrow().iter().any(|v| contains_container(v, container)),
        _ => false,
    }
}

fn check_write(receiver: &V, incoming: &V) {
    if contains_container(incoming, receiver) { fault("Cyclic container storage"); }
}

pub fn write(value: V, key: V, incoming: V) {
    check_write(&value, &incoming);
    match &value {
        V::Record(values) => {
            let mut values = values.borrow_mut();
            let slot = values.get_mut(text(&key)).unwrap_or_else(|| fault("Unknown object field"));
            *slot = incoming;
        }
        V::Array(values, _) => {
            let mut values = values.borrow_mut();
            let slot = index(&key).and_then(|i| values.get_mut(i))
                .unwrap_or_else(|| fault("Array index out of bounds"));
            *slot = incoming;
        }
        _ => fault("Expected an array or object"),
    }
}
`;
}
