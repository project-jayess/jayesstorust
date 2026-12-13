export function runtime_dictionaries() {
  return `
impl V {
    pub fn dictionary(entries: BTreeMap<String, V>) -> Self {
        Self::Dictionary(Rc::new(RefCell::new(entries))).observed()
    }
}

fn dictionary_fields(value: &V) -> &RefCell<BTreeMap<String, V>> {
    let V::Dictionary(fields) = value else { fault("Expected a mutable object"); };
    fields
}

fn with_object_fields<T>(value: &V, read: impl FnOnce(&BTreeMap<String, V>) -> T) -> T {
    match value {
        V::Record(fields) => read(&fields.borrow()),
        V::Dictionary(fields) => read(&fields.borrow()),
        V::Instance(instance) => read(&instance.fields.public_values()),
        _ => fault("Expected a fixed or mutable object"),
    }
}

pub fn object_mutable(args: Vec<V>) -> V {
    let fields = public_record(&args[0]);
    if fields.is_empty() { fault("object.mutable requires a nonempty fixed object"); }
    V::dictionary(fields)
}

pub fn object_fromEntries(args: Vec<V>) -> V {
    let fields = with_items(&args[0], |items| items.iter().map(|item| {
        let V::Array(fields, false) = item else { fault("Object entry requires a fixed pair"); };
        let fields = fields.borrow();
        let [key, value] = fields.as_slice() else { fault("Object entry requires two elements"); };
        (text(key).to_owned(), value.clone())
    }).collect());
    V::dictionary(fields)
}

pub fn object_get(args: Vec<V>) -> V {
    dictionary_fields(&args[0]).borrow().get(text(&args[1])).cloned().unwrap_or(V::Null)
}

pub fn object_has(args: Vec<V>) -> V {
    V::Bool(dictionary_fields(&args[0]).borrow().contains_key(text(&args[1])))
}

pub fn object_set(args: Vec<V>) -> V {
    let target = &args[0];
    let value = &args[2];
    check_write(target, value);
    dictionary_fields(target).borrow_mut().insert(text(&args[1]).to_owned(), value.clone());
    V::Null
}

pub fn object_remove(args: Vec<V>) -> V {
    V::Bool(dictionary_fields(&args[0]).borrow_mut().remove(text(&args[1])).is_some())
}

pub fn object_keys(args: Vec<V>) -> V {
    with_object_fields(&args[0], |fields| V::sequence(fields.keys().map(V::text).collect()))
}

pub fn object_values(args: Vec<V>) -> V {
    with_object_fields(&args[0], |fields| V::sequence(fields.values().cloned().collect()))
}

pub fn object_entries(args: Vec<V>) -> V {
    with_object_fields(&args[0], |fields| V::sequence(fields.iter().map(|(key, value)| {
        V::array(vec![V::text(key), value.clone()])
    }).collect()))
}

pub fn object_assign(args: Vec<V>) -> V {
    let target = &args[0];
    let source = &args[1];
    let pending = with_object_fields(source, BTreeMap::clone);
    for value in pending.values() { check_write(target, value); }
    match (target, source) {
        (V::Dictionary(fields), _) => fields.borrow_mut().extend(pending),
        (V::Record(fields), V::Record(_) | V::Instance(_)) => {
            let mut fields = fields.borrow_mut();
            if pending.keys().any(|key| !fields.contains_key(key)) { fault("Unknown object field"); }
            fields.extend(pending);
        }
        _ => fault("object.assign requires a compatible target and source"),
    }
    target.clone()
}
`;
}
