export function runtime_aggregates() {
  return `
pub fn iterate(value: V) -> Box<dyn Iterator<Item = V>> {
    observe_value(&value);
    match value {
        V::Array(values, true) => Box::new(values.borrow().clone().into_iter()),
        V::Array(values, false) => {
            let count = values.borrow().len();
            Box::new((0..count).map(move |i| values.borrow()[i].clone()))
        }
        V::Sequence(values) => Box::new((0..values.len()).map(move |index| values[index].clone())),
        V::Text(value) => Box::new(value.chars().map(|c| V::text(c.to_string()))
            .collect::<Vec<_>>().into_iter()),
        V::Cursor(cursor) => {
            if cursor.0.asynchronous { fault("Async iteration requires an awaited pull"); }
            Box::new(std::iter::from_fn(move || cursor.pull_sync(V::Null)))
        }
        _ => fault("Expected an iterable value"),
    }
}

pub fn read(value: V, key: V) -> V {
    match &value {
        V::Record(fields) => fields.borrow().get(text(&key)).cloned().unwrap_or(V::Null),
        V::Class(_) | V::Instance(_) => {
            let class = class_of(&value);
            read_class_member(value, class, text(&key), false)
        }
        V::Array(items, _) => index(&key).and_then(|i| items.borrow().get(i).cloned()).unwrap_or(V::Null),
        V::Sequence(items) => index(&key).and_then(|i| items.get(i).cloned()).unwrap_or(V::Null),
        V::Native(native) => native.retained.as_ref().and_then(|owner| owner.member(&value, text(&key)))
            .unwrap_or_else(|| fault("Unknown native member")),
        _ => fault("Expected an array or object"),
    }
}

pub fn spread_array(output: &mut Vec<V>, value: V) {
    let V::Array(items, false) = value else { fault("Array spread requires a fixed array"); };
    output.extend(items.borrow().iter().cloned());
}

pub fn spread_record(output: &mut Vec<(String, V)>, value: V) {
    let fixed = match &value {
        V::Record(_) => true,
        V::Instance(instance) => !has_unbounded_fields(instance.class),
        _ => false,
    };
    if !fixed { fault("Object spread requires a fixed object"); }
    output.extend(ordered_record_entries(&value));
}

fn public_record(value: &V) -> BTreeMap<String, V> {
    match value {
        V::Record(fields) => fields.borrow().clone(),
        V::Instance(instance) => instance.fields.public_values(),
        _ => fault("Expected a fixed object"),
    }
}

pub fn write(value: V, key: V, incoming: V) {
    check_write(&value, &incoming);
    match &value {
        V::Record(values) => {
            let mut values = values.borrow_mut();
            let slot = values.get_mut(text(&key)).unwrap_or_else(|| fault("Unknown object field"));
            *slot = incoming;
        }
        V::Class(_) | V::Instance(_) => write_class_member(&value, class_of(&value), text(&key), incoming, false),
        V::Array(values, _) => {
            let mut values = values.borrow_mut();
            let slot = index(&key).and_then(|i| values.get_mut(i))
                .unwrap_or_else(|| fault("Array index out of bounds"));
            *slot = incoming;
        }
        V::Sequence(_) => fault("Immutable sequence elements are read-only"),
        _ => fault("Expected an array or object"),
    }
}
`;
}
