export function runtime_records() {
  return `
pub struct Record {
    keys: Vec<String>,
    fields: RefCell<BTreeMap<String, V>>,
}

impl Record {
    fn borrow(&self) -> std::cell::Ref<'_, BTreeMap<String, V>> { self.fields.borrow() }

    fn borrow_mut(&self) -> std::cell::RefMut<'_, BTreeMap<String, V>> { self.fields.borrow_mut() }

    fn entries(&self) -> Vec<(String, V)> {
        let fields = self.borrow();
        self.keys.iter().map(|key| (key.clone(), fields[key].clone())).collect()
    }
}

impl V {
    pub fn record(entries: Vec<(&str, V)>) -> Self {
        Self::record_entries(entries.into_iter().map(|(key, value)| (key.to_owned(), value)).collect())
    }

    pub fn record_entries(entries: Vec<(String, V)>) -> Self {
        let mut keys = Vec::new();
        let mut fields = BTreeMap::new();
        for (key, value) in entries {
            if fields.insert(key.clone(), value).is_none() { keys.push(key); }
        }
        Self::Record(Rc::new(Record { keys, fields: RefCell::new(fields) })).observed()
    }
}

fn ordered_record_entries(value: &V) -> Vec<(String, V)> {
    match value {
        V::Record(record) => record.entries(),
        V::Instance(instance) => instance.fields.public_entries(),
        _ => fault("Expected a fixed object"),
    }
}

fn empty_options(value: Option<&V>, operation: &str) {
    match value {
        None | Some(V::Null) => (),
        Some(V::Record(fields)) if fields.keys.is_empty() => (),
        _ => fault(&format!("{operation} options must be null or an empty object")),
    }
}

pub fn iteration_keys(value: V) -> V {
    let keys = match value {
        V::Array(items, _) => (0..items.borrow().len()).map(|index| V::text(index.to_string())).collect(),
        V::Record(record) => record.keys.iter().map(V::text).collect(),
        V::Instance(instance) => instance.fields.public_keys(),
        V::Dictionary(items) => items.borrow().keys().map(V::text).collect(),
        _ => fault("For-in requires an array or object"),
    };
    V::sequence(keys)
}
`;
}
